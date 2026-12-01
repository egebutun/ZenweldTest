import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool, type PoolClient } from "pg";
import { DEALER_TAX_NUMBER_INVALID, SERIAL_ERRORS, type SerialDraft } from "@zenweld/data";
import {
  adminSaveDealer,
  fileSerialSource,
  importSerials,
  readDealersPanel,
  serialSourceFromEnv,
  syncMachineSerials,
  type Actor,
} from "../../packages/db/src";
import * as schema from "../../packages/db/src/schema";
import { category, closePool, expectFailure, group, inTransaction, optionDefinition, product, testDatabaseUrl, user, variant } from "./ortak";

/*
 * TEKNIK SERVIS MODULU, ADIM 2.1: MAKINE SERI NUMARALARI (KARARLAR K-132;
 * IS-KURALLARI › 29; packages/db/src/serials.ts). SAP satis kayitlarindan
 * okuma, urun / bayi / site siparisi eslesmesi, paneldeki Seri Numaralari
 * ekraninin sunucu tarafi ve bayilerde VKN. Her test kendi isleminde
 * calisir ve geri alinir (SAP okuma isi kendi baglantisiyla calistigi icin
 * o testler arkasini temizler).
 */

afterAll(closePool);

type Db = NodePgDatabase<typeof schema>;

const admin: Actor = { id: "u-yonetici", name: "Servis Yöneticisi" };
const T0 = new Date("2026-11-30T09:00:00.000Z");
const T1 = new Date("2026-11-30T10:00:00.000Z");
const T2 = new Date("2026-11-30T11:00:00.000Z");
const ref = (id: string, at = T0) => ({ id, updatedAt: at.toISOString() });

/**
 * Ornek kayitlar: urun p1 (ZW-P1), secenekli urun p2 (3 m / 5 m ayni SAP
 * kalemi ZW-P2); bayi d1 (VKN 3900000001), d2 (VKN yok); site siparisi
 * SIP-O1.
 */
async function fixtures(client: PoolClient) {
  await group(client);
  await category(client);
  await product(client, "p1", "ZW-P1");
  await product(client, "p2", "ZW-P2");
  await optionDefinition(client);
  await variant(client, "p2", "3-m", "ZW-P2-3M");
  await variant(client, "p2", "5-m", "ZW-P2-5M");
  await client.query(
    `INSERT INTO dealers (id, name, city, district, address, phone, lat, lng, badges, working_hours, tax_number, updated_at)
     VALUES ('d1', 'Bayi Bir', 'Konya', 'Selçuklu', 'Adres', '0555', 37.9, 32.5, '{yetkili-satici}', '09-18', '3900000001', $1),
            ('d2', 'Bayi İki', 'Ankara', 'Çankaya', 'Adres', '0555', 39.9, 32.8, '{yetkili-servis}', '09-18', NULL, $1)`,
    [T0],
  );
  await user(client, "u-a", "uye@ornek.com");
  await client.query(
    `INSERT INTO orders (id, code, user_id, status, customer_name, email, phone, shipping_address, invoice,
                         subtotal, vat, shipping, total, payment_method, terms_accepted_at, created_at, updated_at)
     VALUES ('o1', 'SIP-O1', 'u-a', 'preparing', 'Ad Soyad', 'a@ornek.com', '0555', '{}', '{}', 1000, 167, 0, 1000, 'transfer', $1, $1, $1)`,
    [T0],
  );
}

async function withSerials(run: (db: Db, client: PoolClient) => Promise<void>) {
  await inTransaction(async (client) => {
    await fixtures(client);
    await run(drizzle(client, { schema }), client);
  });
}

const draft = (serialNumber: string, patch: Partial<SerialDraft> = {}): SerialDraft => ({ serialNumber, sapItemCode: "ZW-P1", buyerKind: "dealer", ...patch });
const rows = async (client: PoolClient) =>
  (await client.query("SELECT serial_number, product_id, variant_id, buyer_kind, dealer_id, sold_at::text AS sold_at FROM machine_serials ORDER BY serial_number")).rows;

describe("okunan satırların tabloya uygulanması", () => {
  it("ürün koddan, bayi VKN'den bulunur; alıcının türü okunandır (online ya da fiziki satış)", async () => {
    await withSerials(async (db, client) => {
      const counts = await importSerials(
        db,
        [
          draft("ZW-1", { buyerTaxNumber: "3900000001", soldAt: "2026-11-01" }),
          // Sitede satilan makine (site siparis numarasiyla).
          draft("ZW-2", { sapItemCode: "ZW-P2", orderCode: "SIP-O1", buyerKind: "customer" }),
          // Bayiler'de kayitli olmayan bayiye satis; urunu sitede yok.
          draft("ZW-3", { sapItemCode: "ZW-YOK", buyerTaxNumber: "4800000011" }),
          // Fiziki satisla dogrudan son kullaniciya (site siparisi yok).
          draft("ZW-4", { buyerTaxNumber: "4800000012", buyerKind: "customer" }),
          // Son kullanicinin VKN'si bir bayininkiyle ayni olsa da bayiye baglanmaz.
          draft("ZW-5", { buyerTaxNumber: "3900000001", buyerKind: "customer" }),
        ],
        T0,
      );
      expect(counts).toEqual({ added: 5, updated: 0, unchanged: 0 });
      expect(await rows(client)).toEqual([
        { serial_number: "ZW-1", product_id: "p1", variant_id: null, buyer_kind: "dealer", dealer_id: "d1", sold_at: "2026-11-01" },
        // 3 m ve 5 m ayni SAP kalemini paylasir: secenek belli degil.
        { serial_number: "ZW-2", product_id: "p2", variant_id: null, buyer_kind: "customer", dealer_id: null, sold_at: null },
        { serial_number: "ZW-3", product_id: null, variant_id: null, buyer_kind: "dealer", dealer_id: null, sold_at: null },
        { serial_number: "ZW-4", product_id: "p1", variant_id: null, buyer_kind: "customer", dealer_id: null, sold_at: null },
        { serial_number: "ZW-5", product_id: "p1", variant_id: null, buyer_kind: "customer", dealer_id: null, sold_at: null },
      ]);
    });
  });

  it("ikinci okuma: yeni eklenir, değişen güncellenir, değişmeyen yazılmaz, okumada olmayan silinmez", async () => {
    await withSerials(async (db, client) => {
      await importSerials(db, [draft("ZW-1", { buyerTaxNumber: "3900000001" }), draft("ZW-2")], T0);
      const counts = await importSerials(db, [draft("ZW-1", { buyerTaxNumber: "3900000001" }), draft("ZW-9", { soldAt: "2026-11-20" })], T1);
      expect(counts).toEqual({ added: 1, updated: 0, unchanged: 1 });
      expect((await rows(client)).map((r) => r.serial_number)).toEqual(["ZW-1", "ZW-2", "ZW-9"]);
      const [unchanged] = (await client.query("SELECT updated_at FROM machine_serials WHERE serial_number = 'ZW-1'")).rows;
      expect(unchanged.updated_at).toEqual(T0);
      const changed = await importSerials(db, [draft("ZW-2", { soldAt: "2026-11-25", buyerName: "Yeni Alıcı" })], T2);
      expect(changed).toEqual({ added: 0, updated: 1, unchanged: 0 });
      expect((await rows(client)).find((r) => r.serial_number === "ZW-2")?.sold_at).toBe("2026-11-25");
    });
  });

  it("seri numarası tekildir (büyük/küçük harf farkı gözetilmez); alıcı türü bayi ya da son kullanıcıdır", async () => {
    await withSerials(async (db, client) => {
      await importSerials(db, [draft("ZW-1")], T0);
      const insert = (serial: string, kind: string) =>
        expectFailure(client, "INSERT INTO machine_serials (id, serial_number, sap_item_code, buyer_kind) VALUES ('x', $1, 'ZW-P1', $2)", [serial, kind]);
      expect((await insert("zw-1", "dealer")).message).toContain("machine_serials_serial");
      // "Belirsiz" tur yoktur.
      expect((await insert("ZW-2", "unknown")).message).toContain("machine_serials_buyer_kind");
    });
  });
});

describe("SAP okuma işi", () => {
  /** Is kendi baglantisi ve islemiyle calisir: test verisi gercekten yazilir, sonunda silinir. */
  async function withSync(run: (db: Db, pool: Pool) => Promise<void>) {
    const pool = new Pool({ connectionString: testDatabaseUrl() });
    try {
      await pool.query("INSERT INTO category_groups (id, section, slug, name, position) VALUES ('g-seri', 'ekipmanlar', 'seri-testi', 'Grup', 99)");
      await pool.query("INSERT INTO categories (id, group_id, slug, name, description, position) VALUES ('c-seri', 'g-seri', 'seri-testi', 'Kategori', '', 99)");
      await pool.query(
        "INSERT INTO products (id, slug, sku, name, category_id, price_ex_vat, vat_rate, warranty_months) VALUES ('p-seri', 'p-seri', 'ZW-SERI-1', 'Ürün', 'c-seri', 1000, 20, 12)",
      );
      await run(drizzle(pool, { schema }), pool);
    } finally {
      await pool.query("DELETE FROM machine_serials WHERE serial_number LIKE 'SYNC-%'");
      await pool.query("DELETE FROM sap_sync_runs WHERE kind = 'serials'");
      await pool.query("DELETE FROM products WHERE id = 'p-seri'");
      await pool.query("DELETE FROM categories WHERE id = 'c-seri'");
      await pool.query("DELETE FROM category_groups WHERE id = 'g-seri'");
      await pool.end();
    }
  }

  it("deneme dosyası okunur; okuma kaydı tutulur", async () => {
    await withSync(async (db, pool) => {
      const file = join(mkdtempSync(join(tmpdir(), "zenweld-seri-")), "seri.csv");
      writeFileSync(file, "seri;kod;ad;tarih;belge;alici;vkn;siparis;tur\nsync-1;ZW-SERI-1;Ürün;30.11.2026;SF-1;Alıcı A.Ş.;4800000011;;son kullanıcı\nsync-2;ZW-SERI-1;;;;;;;bayi\n");
      expect(serialSourceFromEnv({})).toBeNull();
      const source = serialSourceFromEnv({ SAP_SERI_DOSYASI: file })!;
      const result = await syncMachineSerials(db, source);
      expect(result).toMatchObject({ status: "success", rowsRead: 2, added: 2, updated: 0 });
      const stored = (await pool.query("SELECT serial_number, product_id, buyer_kind, sold_at::text AS sold_at, sync_run_id FROM machine_serials WHERE serial_number LIKE 'SYNC-%' ORDER BY 1")).rows;
      expect(stored).toEqual([
        { serial_number: "SYNC-1", product_id: "p-seri", buyer_kind: "customer", sold_at: "2026-11-30", sync_run_id: String(result.runId) },
        { serial_number: "SYNC-2", product_id: "p-seri", buyer_kind: "dealer", sold_at: null, sync_run_id: String(result.runId) },
      ].map((r) => ({ ...r, sync_run_id: expect.anything() })));
      const [run] = (await pool.query("SELECT kind, status, rows_read FROM sap_sync_runs WHERE id = $1", [result.runId])).rows;
      expect(run).toEqual({ kind: "serials", status: "success", rows_read: 2 });

      // Ikinci okuma ayni dosyayla: degisiklik yok.
      expect(await syncMachineSerials(db, source)).toMatchObject({ status: "success", added: 0, updated: 0 });
      const runs = (await pool.query("SELECT status, rows_read FROM sap_sync_runs WHERE kind = 'serials' ORDER BY id")).rows;
      expect(runs).toEqual([{ status: "success", rows_read: 2 }, { status: "success", rows_read: 2 }]);
    });
  });

  it("geçersiz okumada ya da dosya yoksa tabloya dokunulmaz; hata okuma kaydına yazılır", async () => {
    await withSync(async (db, pool) => {
      const dir = mkdtempSync(join(tmpdir(), "zenweld-seri-"));
      const good = join(dir, "iyi.csv");
      writeFileSync(good, "seri;kod;tur\nSYNC-1;ZW-SERI-1;bayi\n");
      await syncMachineSerials(db, fileSerialSource(good));

      const bad = join(dir, "bozuk.csv");
      writeFileSync(bad, "seri;kod;tarih;tur\nSYNC-1;ZW-SERI-1;31.02.2026;bayi\nSYNC-2;ZW-SERI-1;;bayi\n");
      const failed = await syncMachineSerials(db, fileSerialSource(bad));
      expect(failed).toMatchObject({ status: "failed", error: "SYNC-1: tarih okunamadı (31.02.2026)." });
      // Alici turu yazmayan satir: okumanin tamami reddedilir.
      const untyped = join(dir, "tursuz.csv");
      writeFileSync(untyped, "seri;kod;tur\nSYNC-1;ZW-SERI-1;bayi\nSYNC-3;ZW-SERI-1;\n");
      expect(await syncMachineSerials(db, fileSerialSource(untyped))).toMatchObject({ status: "failed", error: "SYNC-3: alıcı türü boş (bayi ya da son kullanıcı)." });
      const missing = await syncMachineSerials(db, fileSerialSource(join(dir, "yok.csv")));
      expect(missing).toMatchObject({ status: "failed", error: expect.stringContaining("Seri numarası dosyası okunamadı") });
      const empty = join(dir, "bos.csv");
      writeFileSync(empty, "seri;kod;tur\n");
      expect(await syncMachineSerials(db, fileSerialSource(empty))).toMatchObject({ status: "failed", error: SERIAL_ERRORS.empty });

      expect((await pool.query("SELECT count(*)::int AS n FROM machine_serials WHERE serial_number LIKE 'SYNC-%'")).rows[0].n).toBe(1);
      expect((await pool.query("SELECT count(*)::int AS n FROM sap_sync_runs WHERE kind = 'serials' AND status = 'failed'")).rows[0].n).toBe(4);
      const [last] = (await pool.query("SELECT status, error FROM sap_sync_runs WHERE kind = 'serials' ORDER BY id DESC LIMIT 1")).rows;
      expect(last).toEqual({ status: "failed", error: SERIAL_ERRORS.empty });
    });
  });
});

describe("eşleşmenin yenilenmesi", () => {
  it("her okumada okumada gelmeyen kayıtların eşleşmesi de yenilenir: Bayiler'e sonradan girilen VKN, siteye sonradan eklenen ürün", async () => {
    await withSerials(async (db, client) => {
      await importSerials(
        db,
        [draft("ZW-1", { buyerTaxNumber: "3900000002" }), draft("ZW-2", { sapItemCode: "ZW-P9", buyerKind: "customer" }), draft("ZW-3", { buyerTaxNumber: "3900000001" })],
        T0,
      );
      expect((await rows(client)).map((r) => [r.serial_number, r.product_id, r.dealer_id])).toEqual([
        ["ZW-1", "p1", null],
        ["ZW-2", null, null],
        ["ZW-3", "p1", "d1"],
      ]);
      await client.query("UPDATE dealers SET tax_number = '3900000002' WHERE id = 'd2'");
      await product(client, "p9", "ZW-P9");
      // Yeni okumada yalnizca baska bir makine var; eski kayitlarin eslesmesi de tamamlanir.
      expect(await importSerials(db, [draft("ZW-9", { buyerKind: "customer" })], T1)).toEqual({ added: 1, updated: 2, unchanged: 0 });
      expect((await rows(client)).map((r) => [r.serial_number, r.product_id, r.buyer_kind, r.dealer_id])).toEqual([
        ["ZW-1", "p1", "dealer", "d2"],
        ["ZW-2", "p9", "customer", null],
        ["ZW-3", "p1", "dealer", "d1"],
        ["ZW-9", "p1", "customer", null],
      ]);
      // Degisiklik yoksa hicbir kayit yazilmaz.
      expect(await importSerials(db, [draft("ZW-9", { buyerKind: "customer" })], T2)).toEqual({ added: 0, updated: 0, unchanged: 1 });
    });
  });

  it("ürün ya da bayi silinince seri numarası kalır, bağı boşalır", async () => {
    await withSerials(async (db, client) => {
      await importSerials(db, [draft("ZW-1", { buyerTaxNumber: "3900000001" })], T0);
      await client.query("DELETE FROM dealers WHERE id = 'd1'");
      await client.query("DELETE FROM products WHERE id = 'p1'");
      expect(await rows(client)).toEqual([{ serial_number: "ZW-1", product_id: null, variant_id: null, buyer_kind: "dealer", dealer_id: null, sold_at: null }]);
    });
  });
});

describe("bayilerde VKN", () => {
  it("panelden girilir; geçersiz numara kaydedilmez; ekran okur", async () => {
    await withSerials(async (db) => {
      const dealer = (taxNumber: string) => ({
        ...ref("d2"),
        name: "Bayi İki",
        city: "Ankara",
        district: "Çankaya",
        address: "Adres",
        phone: "0555",
        lat: 39.9,
        lng: 32.8,
        badges: ["yetkili-servis"],
        workingHours: "09-18",
        forceDealer: false,
        active: true,
        taxNumber,
      });
      expect(await adminSaveDealer(db, admin, dealer("12345"), T1)).toEqual({ ok: false, status: 400, error: DEALER_TAX_NUMBER_INVALID });
      expect((await adminSaveDealer(db, admin, dealer("39 0000 0002"), T1)).ok).toBe(true);
      const panel = await readDealersPanel(db);
      expect(panel.dealers.map((d) => [d.id, d.taxNumber])).toEqual([
        ["d1", "3900000001"],
        ["d2", "3900000002"],
      ]);
    });
  });
});
