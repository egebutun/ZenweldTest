import { describe, expect, it } from "vitest";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool, type PoolClient } from "pg";
import { serviceCodePrefix } from "@zenweld/data";
import { adminSaveProduct, createServiceRequest, pgErrorCode, readCatalog, retryOnDeadlock, type Actor } from "../../packages/db/src";
import { login } from "../../packages/auth/src/server";
import * as schema from "../../packages/db/src/schema";
import { category, group, optionDefinition, product, testDatabaseUrl, variant } from "./ortak";

/*
 * AYNI ANDA GELEN ISTEKLER: iki baglantiyla (ek not 8.8). Kupon siniri ve
 * ayni siparis istegi siparis.test'te denenir.
 *
 * GERCEK KILITLENME (deadlock, 40P01; kod incelemesi 3.10)
 *
 * Urun kaydi urunu kilitler (FOR UPDATE), sonra kaldirilan kombinasyonlarin
 * stok satirlarini siler. Stok dosyasi once stok satirlarini yazar; ayni
 * urune yeni satir eklerken yabanci anahtar urunu paylasimli kilitler. Ikisi
 * ayni anda calisinca birbirini bekler; PostgreSQL birini durdurur. Urun
 * kaydinin ucu (/api/yonetim/katalog/urun) bu durumda bir kez yeniden dener
 * (retryOnDeadlock). Birim testi (tests/unit/kilitlenme.test.ts) sahte hatayla
 * dener; burada iki baglantiyla gercek kilitlenme olusturulur.
 *
 * Kayitlar test boyunca iki baglantinin gormesi icin kaydedilir (commit) ve
 * sonunda silinir; kimlikler teste ozel onekle baslar.
 */

const admin: Actor = { id: "u-kilitlenme", name: "Kilitlenme Testi" };

describe("kilitlenme (deadlock)", () => {
  it("ürün kaydı stok dosyasıyla aynı anda çalışıp kilitlenirse veritabanı onu durdurur; bir kez yeniden denenir ve kaydedilir", async () => {
    const pool = new Pool({ connectionString: testDatabaseUrl(), max: 3 });
    const [stock, watch] = [await pool.connect(), await pool.connect()];
    const p = `kl${Date.now()}`;
    const id = { group: `${p}-g`, category: `${p}-c`, product: `${p}-p`, option: `${p}-uz`, dealer: `${p}-d` };
    try {
      await group(stock, id.group, `${p}-grup`);
      await category(stock, id.category, id.group, `${p}-kategori`);
      await product(stock, id.product, `${p}-SKU`, id.category);
      await optionDefinition(stock, id.option, `${p} Uzunluk`);
      await variant(stock, id.product, "3-m", `${p}-SKU-3`, id.option);
      await stock.query(
        `INSERT INTO dealers (id, name, city, district, address, phone, lat, lng, badges, working_hours, active)
         VALUES ($1, 'Kilit Bayi', 'Konya', 'Selçuklu', 'Adres', '0555', 37.9, 32.5, '{yetkili-satici}', '09-18', true)`,
        [id.dealer],
      );
      await stock.query(
        "INSERT INTO dealer_stock (dealer_id, product_id, variant_id, sku, quantity, updated_at) VALUES ($1, $2, '3-m', $3, 4, now())",
        [id.dealer, id.product, `${p}-SKU-3`],
      );
      const stamp = (await stock.query("SELECT updated_at FROM products WHERE id = $1", [id.product])).rows[0].updated_at as Date;
      const stockPid = (await stock.query("SELECT pg_backend_pid() AS pid")).rows[0].pid as number;

      // 1. Stok dosyasi: mevcut stok satirini gunceller (satir kilidi).
      await stock.query("BEGIN");
      await stock.query("UPDATE dealer_stock SET quantity = 7 WHERE dealer_id = $1 AND product_id = $2 AND variant_id = '3-m'", [
        id.dealer,
        id.product,
      ]);

      // 2. Urun kaydi seceneksiz kaydedilir: urunu kilitler, kombinasyonun stok satirini silmek icin stok dosyasini bekler.
      const input = {
        id: id.product,
        updatedAt: stamp.toISOString(),
        name: `Ürün ${id.product}`,
        slug: id.product,
        sku: `${p}-SKU`,
        categorySlug: `${p}-kategori`,
        processes: [],
        shortDescription: "",
        description: "",
        priceExVat: 1000,
        vatRate: 20,
        images: [],
        specs: [],
        inTheBox: [],
        highlights: [],
        warrantyMonths: 24,
        active: true,
      };
      const db = drizzle(pool, { schema });
      const failures: (string | undefined)[] = [];
      let attempts = 0;
      const saving = retryOnDeadlock(async () => {
        attempts += 1;
        try {
          return await db.transaction((tx) => adminSaveProduct(tx, admin, input, new Date()));
        } catch (error) {
          failures.push(pgErrorCode(error));
          throw error;
        }
      });
      const waiting = async () =>
        Number(
          (
            await watch.query(
              "SELECT count(*)::int AS n FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock' AND pid <> $1",
              [stockPid],
            )
          ).rows[0].n,
        );
      for (let i = 0; (await waiting()) === 0; i += 1) {
        if (i > 100) throw new Error("Ürün kaydı stok satırını beklemeye geçmedi.");
        await new Promise((resolve) => setTimeout(resolve, 50));
      }

      // 3. Stok dosyasi ayni urune yeni satir ekler: yabanci anahtar urunu paylasimli kilitler, urun kaydini bekler.
      //    Iki islem birbirini bekler; once bekleyen urun kaydi durdurulur, stok dosyasi devam eder.
      await stock.query("INSERT INTO dealer_stock (dealer_id, product_id, variant_id, sku, quantity, updated_at) VALUES ($1, $2, '', $3, 2, now())", [
        id.dealer,
        id.product,
        `${p}-SKU`,
      ]);
      await stock.query("COMMIT");

      // Ikinci deneme stok dosyasinin bitmesini bekleyip kaydeder; kaldirilan kombinasyonun stok satiri silinir.
      expect(await saving).toMatchObject({ ok: true });
      expect(attempts).toBe(2);
      expect(failures).toEqual(["40P01"]);
      const rows = await watch.query("SELECT variant_id, quantity FROM dealer_stock WHERE product_id = $1 ORDER BY variant_id", [id.product]);
      expect(rows.rows).toEqual([{ variant_id: "", quantity: 2 }]);
      expect((await watch.query("SELECT count(*)::int AS n FROM product_variants WHERE product_id = $1", [id.product])).rows[0].n).toBe(0);
    } finally {
      await stock.query("ROLLBACK").catch(() => {});
      await stock.query("DELETE FROM dealers WHERE id = $1", [id.dealer]);
      await stock.query("DELETE FROM products WHERE id = $1", [id.product]);
      await stock.query("DELETE FROM redirects WHERE target_id = $1", [id.product]);
      await stock.query("DELETE FROM option_definitions WHERE id = $1", [id.option]);
      await stock.query("DELETE FROM categories WHERE id = $1", [id.category]);
      await stock.query("DELETE FROM category_groups WHERE id = $1", [id.group]);
      stock.release();
      watch.release();
      await pool.end();
    }
  });
});

/* ------------------------- Ayni anda servis talebi ------------------------- */

describe("aynı anda gelen servis talepleri", () => {
  /** Iki baglanti, kaydedilmis ornek katalog; test bitince silinir. */
  async function withTwoConnections(run: (a: PoolClient, b: PoolClient, p: string) => Promise<void>) {
    const pool = new Pool({ connectionString: testDatabaseUrl(), max: 2 });
    const [a, b] = [await pool.connect(), await pool.connect()];
    const p = `st${Date.now()}`;
    const at = new Date();
    try {
      await group(a, `${p}-g`, `${p}-grup`);
      await category(a, `${p}-c`, `${p}-g`, `${p}-mig`);
      await product(a, `${p}-p`, `${p}-SKU`, `${p}-c`);
      await run(a, b, p);
    } finally {
      await a.query("ROLLBACK").catch(() => {});
      await b.query("ROLLBACK").catch(() => {});
      await a.query("DELETE FROM service_requests WHERE serial_number LIKE $1", [`${p.toUpperCase()}-%`]);
      await a.query("DELETE FROM record_counters WHERE prefix = $1", [serviceCodePrefix(at)]);
      await a.query("DELETE FROM products WHERE id = $1", [`${p}-p`]);
      await a.query("DELETE FROM categories WHERE id = $1", [`${p}-c`]);
      await a.query("DELETE FROM category_groups WHERE id = $1", [`${p}-g`]);
      a.release();
      b.release();
      await pool.end();
    }
  }

  const requestFor = (p: string, serialNumber: string) => ({
    serialNumber,
    categorySlug: `${p}-mig`,
    productId: `${p}-p`,
    complaint: "Çalışmıyor",
    companyName: "Firma",
    address: "Adres",
    city: "Konya",
    district: "Selçuklu",
    email: "firma@ornek.com",
    phone: "0555",
    contactName: "Yetkili",
    contactGsm: "0532",
    reasons: ["onarim"],
    consent: true,
  });

  /** Ilk talep a'da acilir (islem acik kalir); ikincisi b'de baslar. Ikincisi birinci bitmeden donmemeli. */
  async function sideBySide(a: PoolClient, b: PoolClient, first: Record<string, unknown>, second: Record<string, unknown>) {
    const at = new Date();
    const dbA = drizzle(a, { schema });
    const dbB = drizzle(b, { schema });
    const catalog = await readCatalog(dbA);
    await a.query("BEGIN");
    const one = await createServiceRequest(dbA, null, first, at, catalog);
    await b.query("BEGIN");
    let done = false;
    const pending = createServiceRequest(dbB, null, second, at, catalog).then((r) => ((done = true), r));
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(done).toBe(false);
    await a.query("COMMIT");
    const two = await pending;
    await b.query("COMMIT");
    return [one, two] as const;
  }

  it("aynı makine için aynı anda iki talep: ikincisi birincinin bitmesini bekler, açık talebi görür ve açılmaz (K-159)", async () => {
    await withTwoConnections(async (a, b, p) => {
      const serial = `${p.toUpperCase()}-500`;
      // Yazilisi farkli olsa da ayni makine.
      const [one, two] = await sideBySide(a, b, requestFor(p, serial), requestFor(p, ` ${serial.toLowerCase()} `));
      expect(one).toMatchObject({ ok: true });
      expect(two).toMatchObject({ ok: false, status: 409, error: expect.stringMatching(/^Bu makine için açık bir servis talebi var/) });
      expect((await a.query("SELECT count(*)::int AS n FROM service_requests WHERE serial_number = $1", [serial])).rows[0].n).toBe(1);
    });
  });

  it("farklı makineler için aynı anda iki talep farklı numara alır: ikincisi numarayı birincinin bitmesini bekleyerek alır", async () => {
    await withTwoConnections(async (a, b, p) => {
      const [one, two] = await sideBySide(a, b, requestFor(p, `${p.toUpperCase()}-501`), requestFor(p, `${p.toUpperCase()}-502`));
      if (!one.ok || !two.ok) throw new Error(`Talep açılamadı: ${JSON.stringify([one, two])}`);
      const numberOf = (code: string) => Number(code.slice(serviceCodePrefix(new Date()).length));
      expect(numberOf(two.request.code)).toBe(numberOf(one.request.code) + 1);
    });
  });
});

/* ---------------------- Ayni anda yanlis sifre denemesi ---------------------- */

describe("aynı anda gelen yanlış şifre denemeleri (K-94)", () => {
  it("aynı e-posta ve adresten aynı anda gelen 10 yanlış deneme doğru sayılır: biri 429 alır, o adres kilitlenir", async () => {
    const pool = new Pool({ connectionString: testDatabaseUrl(), max: 10 });
    // Hesap gerekmez: olmayan hesapta da ayni sayilir.
    const email = `ayni-anda-${Date.now()}@ornek.com`;
    const db = drizzle(pool, { schema });
    try {
      const answers = await Promise.all(
        Array.from({ length: 10 }, () => db.transaction((tx) => login(tx, { email, password: "yanlis" }, "site", { ip: "203.0.113.30" }))),
      );
      expect(answers.map((a) => (a.ok ? 200 : a.status)).sort((x, y) => x - y)).toEqual([...Array<number>(9).fill(401), 429]);
      const rows = (await pool.query("SELECT ip, failed_count, locked_until FROM login_attempts WHERE login = $1 ORDER BY ip", [email])).rows;
      // Adresin sayaci kilitlendi (sayac sifirlanir); hesabin toplami (K-183) 10 yanlisi da saydi.
      expect(rows.map((r) => [r.ip, r.failed_count, r.locked_until !== null])).toEqual([
        ["*", 10, false],
        ["203.0.113.30", 0, true],
      ]);
    } finally {
      await pool.query("DELETE FROM login_attempts WHERE login = $1", [email]);
      await pool.end();
    }
  });
});
