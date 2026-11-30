import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool, type PoolClient } from "pg";
import { DEALER_TAX_NUMBER_INVALID, SERIAL_ERRORS } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import {
  adminDeleteSerial,
  adminImportSerials,
  adminRematchSerials,
  adminSaveDealer,
  adminSaveSerial,
  fileSerialSource,
  importSerials,
  readDealersPanel,
  readSerialsPage,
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

const draft = (serialNumber: string, patch: Record<string, unknown> = {}) => ({ serialNumber, sapItemCode: "ZW-P1", ...patch });
const rows = async (client: PoolClient) =>
  (await client.query("SELECT serial_number, product_id, variant_id, buyer_kind, dealer_id, source, sold_at::text AS sold_at FROM machine_serials ORDER BY serial_number")).rows;

describe("okunan satırların tabloya uygulanması", () => {
  it("ürün koddan, bayi VKN'den, son kullanıcı site sipariş numarasından bulunur; eşleşmeyen belirsiz kalır", async () => {
    await withSerials(async (db, client) => {
      const counts = await importSerials(
        db,
        [
          draft("ZW-1", { buyerTaxNumber: "3900000001", soldAt: "2026-11-01" }),
          draft("ZW-2", { sapItemCode: "ZW-P2", orderCode: "SIP-O1" }),
          draft("ZW-3", { sapItemCode: "ZW-YOK", buyerTaxNumber: "4800000011" }),
          draft("ZW-4", { orderCode: "SIP-yok", buyerKind: "customer" }),
        ],
        "sap",
        T0,
      );
      expect(counts).toEqual({ added: 4, updated: 0, unchanged: 0 });
      expect(await rows(client)).toEqual([
        { serial_number: "ZW-1", product_id: "p1", variant_id: null, buyer_kind: "dealer", dealer_id: "d1", source: "sap", sold_at: "2026-11-01" },
        // 3 m ve 5 m ayni SAP kalemini paylasir: secenek belli degil.
        { serial_number: "ZW-2", product_id: "p2", variant_id: null, buyer_kind: "customer", dealer_id: null, source: "sap", sold_at: null },
        { serial_number: "ZW-3", product_id: null, variant_id: null, buyer_kind: "unknown", dealer_id: null, source: "sap", sold_at: null },
        { serial_number: "ZW-4", product_id: "p1", variant_id: null, buyer_kind: "customer", dealer_id: null, source: "sap", sold_at: null },
      ]);
    });
  });

  it("ikinci okuma: yeni eklenir, değişen güncellenir, değişmeyen yazılmaz, okumada olmayan silinmez", async () => {
    await withSerials(async (db, client) => {
      await importSerials(db, [draft("ZW-1", { buyerTaxNumber: "3900000001" }), draft("ZW-2")], "sap", T0);
      const counts = await importSerials(db, [draft("ZW-1", { buyerTaxNumber: "3900000001" }), draft("ZW-9", { soldAt: "2026-11-20" })], "sap", T1);
      expect(counts).toEqual({ added: 1, updated: 0, unchanged: 1 });
      expect((await rows(client)).map((r) => r.serial_number)).toEqual(["ZW-1", "ZW-2", "ZW-9"]);
      const [unchanged] = (await client.query("SELECT updated_at FROM machine_serials WHERE serial_number = 'ZW-1'")).rows;
      expect(unchanged.updated_at).toEqual(T0);
      const changed = await importSerials(db, [draft("ZW-2", { soldAt: "2026-11-25", buyerName: "Yeni Alıcı" })], "sap", T2);
      expect(changed).toEqual({ added: 0, updated: 1, unchanged: 0 });
      expect((await rows(client)).find((r) => r.serial_number === "ZW-2")?.sold_at).toBe("2026-11-25");
    });
  });

  it("seri numarası tekildir (büyük/küçük harf farkı gözetilmez)", async () => {
    await withSerials(async (db, client) => {
      await importSerials(db, [draft("ZW-1")], "sap", T0);
      const failure = await expectFailure(client, "INSERT INTO machine_serials (id, serial_number, sap_item_code, source) VALUES ('x', 'zw-1', 'ZW-P1', 'panel')");
      expect(failure.message).toContain("machine_serials_serial");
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

  it("deneme dosyası okunur; okuma kaydı tutulur; kayıtlar SAP kaynaklıdır", async () => {
    await withSync(async (db, pool) => {
      const file = join(mkdtempSync(join(tmpdir(), "zenweld-seri-")), "seri.csv");
      writeFileSync(file, "seri;kod;ad;tarih;belge;alici;vkn;siparis;tur\nsync-1;ZW-SERI-1;Ürün;30.11.2026;SF-1;Alıcı A.Ş.;4800000011;;son kullanıcı\nsync-2;ZW-SERI-1;;;;;;;\n");
      expect(serialSourceFromEnv({})).toBeNull();
      const source = serialSourceFromEnv({ SAP_SERI_DOSYASI: file })!;
      const result = await syncMachineSerials(db, source);
      expect(result).toMatchObject({ status: "success", rowsRead: 2, added: 2, updated: 0 });
      const stored = (await pool.query("SELECT serial_number, product_id, buyer_kind, source, sold_at::text AS sold_at, sync_run_id FROM machine_serials WHERE serial_number LIKE 'SYNC-%' ORDER BY 1")).rows;
      expect(stored).toEqual([
        { serial_number: "SYNC-1", product_id: "p-seri", buyer_kind: "customer", source: "sap", sold_at: "2026-11-30", sync_run_id: String(result.runId) },
        { serial_number: "SYNC-2", product_id: "p-seri", buyer_kind: "unknown", source: "sap", sold_at: null, sync_run_id: String(result.runId) },
      ].map((r) => ({ ...r, sync_run_id: expect.anything() })));
      const [run] = (await pool.query("SELECT kind, status, rows_read FROM sap_sync_runs WHERE id = $1", [result.runId])).rows;
      expect(run).toEqual({ kind: "serials", status: "success", rows_read: 2 });

      // Ikinci okuma ayni dosyayla: degisiklik yok.
      expect(await syncMachineSerials(db, source)).toMatchObject({ status: "success", added: 0, updated: 0 });
      // Ekran son okumayi gosterir.
      expect((await readSerialsPage(db, { page: 1 })).lastRead).toMatchObject({ status: "success", rowsRead: 2 });
    });
  });

  it("geçersiz okumada ya da dosya yoksa tabloya dokunulmaz; hata okuma kaydına yazılır", async () => {
    await withSync(async (db, pool) => {
      const dir = mkdtempSync(join(tmpdir(), "zenweld-seri-"));
      const good = join(dir, "iyi.csv");
      writeFileSync(good, "seri;kod\nSYNC-1;ZW-SERI-1\n");
      await syncMachineSerials(db, fileSerialSource(good));

      const bad = join(dir, "bozuk.csv");
      writeFileSync(bad, "seri;kod;tarih\nSYNC-1;ZW-SERI-1;31.02.2026\nSYNC-2;ZW-SERI-1;\n");
      const failed = await syncMachineSerials(db, fileSerialSource(bad));
      expect(failed).toMatchObject({ status: "failed", error: "SYNC-1: tarih okunamadı (31.02.2026)." });
      const missing = await syncMachineSerials(db, fileSerialSource(join(dir, "yok.csv")));
      expect(missing).toMatchObject({ status: "failed", error: expect.stringContaining("Seri numarası dosyası okunamadı") });
      const empty = join(dir, "bos.csv");
      writeFileSync(empty, "seri;kod\n");
      expect(await syncMachineSerials(db, fileSerialSource(empty))).toMatchObject({ status: "failed", error: SERIAL_ERRORS.empty });

      expect((await pool.query("SELECT count(*)::int AS n FROM machine_serials WHERE serial_number LIKE 'SYNC-%'")).rows[0].n).toBe(1);
      expect((await pool.query("SELECT count(*)::int AS n FROM sap_sync_runs WHERE kind = 'serials' AND status = 'failed'")).rows[0].n).toBe(3);
      expect((await readSerialsPage(db, { page: 1 })).lastRead).toMatchObject({ status: "failed", error: SERIAL_ERRORS.empty });
    });
  });
});

describe("panel › Seri Numaraları", () => {
  const CSV = "seri;kod;ad;tarih;belge;alici;vkn;siparis;tur\nZW-1;ZW-P1;Ürün Bir;01.11.2026;SF-1;Bayi Bir;3900000001;;\nZW-2;ZW-YOK;Bilinmeyen Makine;02.11.2026;SF-2;Örnek A.Ş.;4800000011;;\nZW-3;ZW-P2;Ürün İki;03.11.2026;SF-3;Ad Soyad;;SIP-O1;\n";

  it("dosya yükleme: bütün olarak kabul ya da red; kayıtlar panel kaynaklıdır; işlem kaydına yazılır", async () => {
    await withSerials(async (db, client) => {
      const error = (message: string) => ({ ok: false, status: 400, error: message });
      expect(await adminImportSerials(db, admin, { text: "ad;tarih\nx;y" }, T0)).toEqual(error(SERIAL_ERRORS.header));
      expect(await adminImportSerials(db, admin, { text: "seri;kod\n" }, T0)).toEqual(error(SERIAL_ERRORS.empty));
      expect(await adminImportSerials(db, admin, { text: "seri;kod\nZW-1;\n" }, T0)).toEqual(error("ZW-1: kalem kodu boş."));
      expect(await adminImportSerials(db, admin, { text: 5 }, T0)).toEqual(error(tr.panel.invalidRequest));
      expect(await adminImportSerials(db, admin, { text: "x".repeat(5 * 1024 * 1024 + 1) }, T0)).toEqual(error(SERIAL_ERRORS.tooLarge));
      expect(await rows(client)).toEqual([]);

      expect(await adminImportSerials(db, admin, { text: CSV, fileName: "sap-seri.csv" }, T0)).toEqual({ ok: true, added: 3, updated: 0, unchanged: 0 });
      expect((await rows(client)).map((r) => [r.serial_number, r.product_id, r.buyer_kind, r.dealer_id, r.source])).toEqual([
        ["ZW-1", "p1", "dealer", "d1", "panel"],
        ["ZW-2", null, "unknown", null, "panel"],
        ["ZW-3", "p2", "customer", null, "panel"],
      ]);
      expect(await adminImportSerials(db, admin, { text: CSV, fileName: "sap-seri.csv" }, T1)).toEqual({ ok: true, added: 0, updated: 0, unchanged: 3 });
      const audits = (await client.query("SELECT action, entity_label, changes FROM audit_log WHERE entity_type = 'machine_serials' ORDER BY id")).rows;
      expect(audits[0]).toEqual({ action: "create", entity_label: "sap-seri.csv", changes: { added: 3, updated: 0, unchanged: 0 } });
    });
  });

  it("ekran: süzgeç, arama, sayılar; kayıtlar son değişiklik anıyla, yeniden eskiye", async () => {
    await withSerials(async (db) => {
      await adminImportSerials(db, admin, { text: CSV }, T0);
      const all = await readSerialsPage(db, { page: 1 });
      expect([all.total, all.all, all.unmatched, all.lastRead]).toEqual([3, 3, 1, undefined]);
      expect(all.rows.map((r) => [r.serialNumber, r.updatedAt])).toEqual([
        ["ZW-3", T0.toISOString()],
        ["ZW-2", T0.toISOString()],
        ["ZW-1", T0.toISOString()],
      ]);
      const serialsOf = async (filter: Parameters<typeof readSerialsPage>[1]) => (await readSerialsPage(db, filter)).rows.map((r) => r.serialNumber);
      expect(await serialsOf({ state: "unmatched", page: 1 })).toEqual(["ZW-2"]);
      expect(await serialsOf({ state: "dealer", page: 1 })).toEqual(["ZW-1"]);
      expect(await serialsOf({ state: "customer", page: 1 })).toEqual(["ZW-3"]);
      expect(await serialsOf({ q: "zw-yok", page: 1 })).toEqual(["ZW-2"]);
      expect(await serialsOf({ q: "ÖRNEK", page: 1 })).toEqual(["ZW-2"]);
      expect(await serialsOf({ q: "3900000001", page: 1 })).toEqual(["ZW-1"]);
      expect(await serialsOf({ q: "sf-3", page: 1 })).toEqual(["ZW-3"]);
    });
  });

  it("elle ekleme ve düzeltme: seri no tekil, ürün zorunlu; ekran açıldıktan sonra değişen kayıt kaydedilmez", async () => {
    await withSerials(async (db, client) => {
      const form = (patch: Record<string, unknown> = {}) => ({ serialNumber: " el-1 ", productId: "p1", buyerKind: "dealer", dealerId: "d2", soldAt: "2026-11-10", ...patch });
      const error = (message: string) => ({ ok: false, status: 400, error: message });
      expect(await adminSaveSerial(db, admin, form({ productId: "yok" }), T0)).toEqual(error(SERIAL_ERRORS.productRequired));
      expect(await adminSaveSerial(db, admin, form({ serialNumber: "" }), T0)).toEqual(error(SERIAL_ERRORS.serialRequired));
      expect(await adminSaveSerial(db, admin, form({ soldAt: "2026-02-31" }), T0)).toEqual(error(SERIAL_ERRORS.date));
      expect(await adminSaveSerial(db, admin, form({ dealerId: "yok" }), T0)).toEqual(error(SERIAL_ERRORS.dealerRequired));
      expect(await adminSaveSerial(db, admin, form({ buyerKind: "baska" }), T0)).toEqual(error(tr.panel.invalidRequest));

      const added = await adminSaveSerial(db, admin, form(), T0);
      if (!added.ok) throw new Error(added.error);
      expect((await rows(client))[0]).toEqual({ serial_number: "EL-1", product_id: "p1", variant_id: null, buyer_kind: "dealer", dealer_id: "d2", source: "panel", sold_at: "2026-11-10" });
      expect(await adminSaveSerial(db, admin, form({ serialNumber: "EL-1" }), T1)).toEqual(error(SERIAL_ERRORS.serialTaken));

      expect(await adminSaveSerial(db, admin, { ...form({ soldAt: "2026-11-12" }), ...ref(added.id, T1) }, T1)).toEqual({ ok: false, status: 409, error: tr.panel.staleRecord });
      const edited = await adminSaveSerial(db, admin, { ...form({ soldAt: "2026-11-12", buyerKind: "customer" }), ...ref(added.id) }, T1);
      expect(edited).toMatchObject({ ok: true, updatedAt: T1.toISOString() });
      expect((await rows(client))[0]).toMatchObject({ buyer_kind: "customer", dealer_id: null, sold_at: "2026-11-12" });
      const audits = (await client.query("SELECT action, changes FROM audit_log WHERE entity_id = $1 ORDER BY id", [added.id])).rows;
      expect(audits.map((a) => a.action)).toEqual(["create", "update"]);
      expect(audits[1].changes).toEqual({ soldAt: ["2026-11-10", "2026-11-12"], buyerKind: ["dealer", "customer"], dealerId: ["d2", null] });

      // Panelden eklenen kayit silinir.
      expect(await adminDeleteSerial(db, admin, ref(added.id, T1), T2)).toEqual({ ok: true });
      expect(await rows(client)).toEqual([]);
    });
  });

  it("SAP'tan gelen kayıt: yalnızca ürün ve alıcı türü değişir; silinemez; elle belirlenen tür sonraki okumada korunur", async () => {
    await withSerials(async (db, client) => {
      await importSerials(db, [draft("ZW-7", { sapItemCode: "ZW-YOK", soldAt: "2026-11-05", buyerName: "Örnek A.Ş.", buyerTaxNumber: "4800000011" })], "sap", T0);
      const [{ id }] = (await client.query("SELECT id FROM machine_serials")).rows;
      const saved = await adminSaveSerial(
        db,
        admin,
        // Tarayicidan gelen SAP alanlari yok sayilir.
        { ...ref(id), serialNumber: "BASKA", productId: "p1", buyerKind: "customer", soldAt: "2020-01-01", buyerName: "Uydurma" },
        T1,
      );
      expect(saved.ok).toBe(true);
      const [row] = (await client.query("SELECT serial_number, sap_item_code, product_id, buyer_kind, buyer_kind_manual, buyer_name, sold_at::text AS sold_at, source FROM machine_serials")).rows;
      expect(row).toEqual({
        serial_number: "ZW-7",
        sap_item_code: "ZW-YOK",
        product_id: "p1",
        buyer_kind: "customer",
        buyer_kind_manual: true,
        buyer_name: "Örnek A.Ş.",
        sold_at: "2026-11-05",
        source: "sap",
      });
      expect(await adminDeleteSerial(db, admin, ref(id, T1), T2)).toEqual({ ok: false, status: 400, error: SERIAL_ERRORS.sapNotDeletable });

      // Sonraki okuma: SAP alanlari guncellenir; elle secilen urun (kod eslesmiyor) ve alici turu kalir.
      await importSerials(db, [draft("ZW-7", { sapItemCode: "ZW-YOK", soldAt: "2026-11-06", buyerTaxNumber: "3900000001" })], "sap", T2);
      const [after] = (await client.query("SELECT product_id, buyer_kind, dealer_id, sold_at::text AS sold_at FROM machine_serials")).rows;
      expect(after).toEqual({ product_id: "p1", buyer_kind: "customer", dealer_id: null, sold_at: "2026-11-06" });
    });
  });

  it("SAP kaydında kod sitede bir ürünle eşleşiyorsa tarayıcıdan gelen ürün yok sayılır", async () => {
    await withSerials(async (db, client) => {
      await importSerials(db, [draft("ZW-8", { sapItemCode: "ZW-P1" })], "sap", T0);
      const [{ id }] = (await client.query("SELECT id FROM machine_serials")).rows;
      // Urunsuz gonderilse de kaydedilir: urun koddan gelir.
      expect((await adminSaveSerial(db, admin, { ...ref(id), productId: "p2", buyerKind: "customer" }, T1)).ok).toBe(true);
      expect((await adminSaveSerial(db, admin, { ...ref(id, T1), buyerKind: "dealer", dealerId: "d1" }, T2)).ok).toBe(true);
      expect((await client.query("SELECT product_id, buyer_kind, dealer_id FROM machine_serials")).rows).toEqual([
        { product_id: "p1", buyer_kind: "dealer", dealer_id: "d1" },
      ]);
    });
  });

  it("eşleşmeleri yenile: bayinin VKN'si ve ürün sonradan girilince eksik eşleşmeler tamamlanır", async () => {
    await withSerials(async (db, client) => {
      await importSerials(db, [draft("ZW-1", { buyerTaxNumber: "3900000002" }), draft("ZW-2", { sapItemCode: "ZW-P9" }), draft("ZW-3", { buyerTaxNumber: "3900000001" })], "sap", T0);
      expect(await adminRematchSerials(db, admin, {}, T1)).toEqual({ ok: true, updated: 0 });
      await client.query("UPDATE dealers SET tax_number = '3900000002' WHERE id = 'd2'");
      await product(client, "p9", "ZW-P9");
      expect(await adminRematchSerials(db, admin, {}, T1)).toEqual({ ok: true, updated: 2 });
      expect((await rows(client)).map((r) => [r.serial_number, r.product_id, r.buyer_kind, r.dealer_id])).toEqual([
        ["ZW-1", "p1", "dealer", "d2"],
        ["ZW-2", "p9", "unknown", null],
        ["ZW-3", "p1", "dealer", "d1"],
      ]);
    });
  });

  it("ürün ya da bayi silinince seri numarası kalır, bağı boşalır", async () => {
    await withSerials(async (db, client) => {
      await importSerials(db, [draft("ZW-1", { buyerTaxNumber: "3900000001" })], "sap", T0);
      await client.query("DELETE FROM dealers WHERE id = 'd1'");
      await client.query("DELETE FROM products WHERE id = 'p1'");
      expect(await rows(client)).toEqual([{ serial_number: "ZW-1", product_id: null, variant_id: null, buyer_kind: "dealer", dealer_id: null, source: "sap", sold_at: null }]);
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
