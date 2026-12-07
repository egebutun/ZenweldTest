import { afterAll, describe, expect, it } from "vitest";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { PoolClient } from "pg";
import type { ServiceSessionAccount } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import {
  addServicePart,
  adminDeleteSchematic,
  adminImportSchematicNumbers,
  adminImportSpareParts,
  adminSaveSchematic,
  readServicePanel,
  readSparePartsPanel,
  removeServicePart,
} from "../../packages/db/src";
import * as schema from "../../packages/db/src/schema";
import { category, closePool, expectFailure, group, inTransaction, product } from "./ortak";

/*
 * YEDEK PARCA, PATLAK SEMA VE MALIYET LISTESI SUNUCUDA
 * (packages/db/src/spare-parts.ts, admin-schematics.ts; KARARLAR K-140,
 * K-141, K-147, K-151). Her test
 * kendi isleminde calisir ve geri alinir.
 */

afterAll(closePool);

type Db = NodePgDatabase<typeof schema>;

const T0 = new Date("2026-12-01T09:00:00.000Z");
const T1 = new Date("2026-12-01T10:00:00.000Z");

const konya: ServiceSessionAccount = {
  id: "sa-konya",
  username: "konya",
  kind: "authorized",
  dealerId: "d-konya",
  contactName: "Usta",
  email: "konya@ornek.com",
  serviceName: "Konya Servis",
  technicians: [],
};
const other: ServiceSessionAccount = { ...konya, id: "sa-diger", username: "diger", dealerId: "d-diger", serviceName: "Diğer Servis" };

async function withParts(run: (db: Db, client: PoolClient) => Promise<void>) {
  await inTransaction(async (client) => {
    await group(client);
    await category(client, "c1", "g1", "mig");
    await product(client, "m1", "ZW-M1");
    await product(client, "m2", "ZW-M2");
    await client.query(
      `INSERT INTO dealers (id, name, city, district, address, phone, lat, lng, badges, working_hours, active) VALUES
       ('d-konya', 'Konya Servis', 'Konya', 'Selçuklu', 'Adres', '0332', 37.9, 32.5, '{yetkili-servis}', '', true),
       ('d-diger', 'Diğer Servis', 'Ankara', 'Çankaya', 'Adres', '0312', 39.9, 32.8, '{yetkili-servis}', '', true)`,
    );
    await client.query("INSERT INTO spare_parts (id, code, name, price) VALUES ('p1', 'YP-0001', 'Dijital panel', 1000), ('p2', 'YP-0002', 'Fan', 350.5)");
    await client.query("INSERT INTO spare_part_models (part_id, product_id) VALUES ('p1', 'm1'), ('p1', 'm2'), ('p2', 'm2')");
    await client.query("INSERT INTO schematics (id, product_id, title, image_url) VALUES ('s1', 'm1', 'Gövde', '/images/sema/ornek-patlak-sema.svg')");
    await client.query("INSERT INTO schematic_parts (schematic_id, number, part_id, x, y) VALUES ('s1', 1, 'p1', 82, 20)");
    await client.query(
      `INSERT INTO service_requests (id, code, status, service_dealer_id, product_id, product_name, reasons, complaint,
                                     company_name, address, city, district, email, phone, contact_name, contact_gsm, created_at, updated_at)
       VALUES ('r1', 'SRV-2026-0001', 'accepted', 'd-konya', 'm1', 'Ürün m1', '{onarim}', 'Ekran yanmıyor',
               'Firma', 'Adres', 'Konya', 'Selçuklu', 'a@ornek.com', '0555', 'Yetkili', '0532', $1, $1)`,
      [T0],
    );
    await run(drizzle(client, { schema }), client);
  });
}

describe("parçalar ve şemalar", () => {
  it("panel bütün parçaları modelleriyle ve şemaları numaralarıyla okur; servis yalnızca taleplerindeki modellerinkini", async () => {
    await withParts(async (db) => {
      const panel = await readSparePartsPanel(db);
      expect(panel.spareParts).toEqual([
        { id: "p1", code: "YP-0001", name: "Dijital panel", price: 1000, productIds: ["m1", "m2"] },
        { id: "p2", code: "YP-0002", name: "Fan", price: 350.5, productIds: ["m2"] },
      ]);
      expect(panel.schematics).toEqual([
        { id: "s1", productId: "m1", title: "Gövde", imageUrl: "/images/sema/ornek-patlak-sema.svg", parts: [{ number: 1, partId: "p1", x: 82, y: 20 }], updatedAt: expect.any(String) },
      ]);
      const service = await readServicePanel(db, konya);
      expect(service.spareParts.map((p) => p.code)).toEqual(["YP-0001"]);
      expect(service.schematics.map((s) => s.id)).toEqual(["s1"]);
    });
  });

  it("tablo kuralları: parça kodu büyük/küçük harf farkıyla da tekrar edemez; şema numarası görselin içinde", async () => {
    await withParts(async (_db, client) => {
      expect((await expectFailure(client, "INSERT INTO spare_parts (id, code, name, price) VALUES ('p3', 'yp-0001', 'x', 1)")).code).toBe("23505");
      expect((await expectFailure(client, "INSERT INTO schematic_parts (schematic_id, number, part_id, x, y) VALUES ('s1', 2, 'p1', 120, 20)")).code).toBe("23514");
      // Yer ya ikisiyle birden isaretli ya da hic isaretli degil; numara 1-999.
      expect((await expectFailure(client, "INSERT INTO schematic_parts (schematic_id, number, part_id, x, y) VALUES ('s1', 2, 'p1', 10, NULL)")).code).toBe("23514");
      expect((await expectFailure(client, "INSERT INTO schematic_parts (schematic_id, number, part_id) VALUES ('s1', 1000, 'p1')")).code).toBe("23514");
      await client.query("INSERT INTO schematic_parts (schematic_id, number, part_id) VALUES ('s1', 2, 'p1')");
      await client.query("INSERT INTO schematics (id, product_id, title) VALUES ('s9', 'm1', 'Görselsiz')");
    });
  });
});

describe("maliyet listesi", () => {
  it("talebi üstlenen servis parçayı ekler: kod, ad ve o anki fiyat kopyalanır; işlem kaydına yazılır; satır silinir", async () => {
    await withParts(async (db, client) => {
      const added = await addServicePart(db, konya, { id: "r1", partId: "p1", quantity: 2, reason: "asinma", note: " Ekran soluk " }, T1, "1.2.3.4");
      if (!added.ok) throw new Error(added.error);
      expect(added.request.parts).toEqual([
        { id: expect.any(String), partId: "p1", code: "YP-0001", name: "Dijital panel", unitPrice: 1000, quantity: 2, reason: "asinma", note: "Ekran soluk", at: T1.toISOString(), actor: "Konya Servis · Usta" },
      ]);
      // Fiyat sonradan degisse de satirdaki fiyat ayni kalir.
      await client.query("UPDATE spare_parts SET price = 1500 WHERE id = 'p1'");
      expect((await readServicePanel(db, konya)).serviceRequests[0].parts?.[0].unitPrice).toBe(1000);
      const [audit] = (await client.query("SELECT actor_name, ip, action, entity_type, entity_label FROM audit_log WHERE entity_type = 'service_request_parts'")).rows;
      expect(audit).toEqual({ actor_name: "Konya Servis · Usta", ip: "1.2.3.4", action: "create", entity_type: "service_request_parts", entity_label: "SRV-2026-0001" });

      const lineId = added.request.parts![0].id;
      expect(await removeServicePart(db, other, { id: "r1", lineId }, T1)).toMatchObject({ ok: false, status: 400 });
      const removed = await removeServicePart(db, konya, { id: "r1", lineId }, T1);
      expect(removed.ok && removed.request.parts).toBeUndefined();
      expect((await client.query("SELECT count(*)::int AS n FROM service_request_parts")).rows[0].n).toBe(0);
    });
  });

  it("kabul edilmeyenler: başka servis, üstlenilmemiş talep, modelde olmayan parça, neden yok, “Diğer”de açıklama yok, adet", async () => {
    await withParts(async (db, client) => {
      const add = async (input: Record<string, unknown>, account = konya) => {
        const result = await addServicePart(db, account, { id: "r1", partId: "p1", quantity: 1, reason: "asinma", ...input }, T1);
        return result.ok ? "eklendi" : result.error;
      };
      expect(await add({}, other)).toMatch(/size atanmamış/);
      expect(await add({ partId: "p2" })).toMatch(/modelinde kullanılmıyor/);
      expect(await add({ partId: "yok" })).toMatch(/bulunamadı/);
      expect(await add({ reason: "" })).toBe("Değişim nedenini seçin.");
      expect(await add({ reason: "diger" })).toMatch(/Diğer/);
      expect(await add({ quantity: 0 })).toMatch(/Adet/);
      expect(await add({ quantity: "abc" })).toMatch(/Adet/);
      await client.query("UPDATE service_requests SET status = 'assigned'");
      expect(await add({})).toMatch(/üstlendiğiniz/);
      expect((await client.query("SELECT count(*)::int AS n FROM service_request_parts")).rows[0].n).toBe(0);
      // Tablo da gecersiz nedeni ve adedi kabul etmez.
      expect(
        (await expectFailure(client, "INSERT INTO service_request_parts (id, request_id, code, name, unit_price, quantity, reason, at, actor) VALUES ('x', 'r1', 'c', 'n', 1, 1, 'uydurma', now(), 'a')")).code,
      ).toBe("23514");
    });
  });
});

describe("Excel'le yükleme", () => {
  const admin = { id: "u-yonetici-yp", name: "Yönetici Bir" };

  it("kodla eşleşen güncellenir, yeni eklenir, dosyada olmayan kalır; modeller yenilenir; hatalı satırda hiçbiri yazılmaz", async () => {
    await withParts(async (db, client) => {
      expect(
        await adminImportSpareParts(db, admin, { rows: [{ code: "YP-9", name: "X", price: 1, productIds: ["yok"] }] }, T1),
      ).toMatchObject({ ok: false, status: 400, error: "Model bulunamadı: YP-9" });
      const result = await adminImportSpareParts(
        db,
        admin,
        {
          rows: [
            { code: "yp-0001", name: "Dijital panel v2", price: 1100, productIds: ["m1"] },
            { code: "YP-0003", name: "Ana kart", price: 2500.5, productIds: ["m1", "m2"] },
            { code: "YP-0002", name: "Fan", price: 350.5, productIds: ["m2"] },
          ],
        },
        T1,
      );
      expect(result).toEqual({ ok: true, added: 1, updated: 1, unchanged: 1 });
      const { spareParts } = await readSparePartsPanel(db);
      expect(spareParts).toEqual([
        { id: "p1", code: "yp-0001", name: "Dijital panel v2", price: 1100, productIds: ["m1"] },
        { id: "p2", code: "YP-0002", name: "Fan", price: 350.5, productIds: ["m2"] },
        { id: expect.stringMatching(/^yp/), code: "YP-0003", name: "Ana kart", price: 2500.5, productIds: ["m1", "m2"] },
      ]);
      // Kayitli kodun i harfi dosyada I gelince ayni parca sayilir; veritabani
      // dizini (upper) da ayni kurali kullanir (kod incelemesi 3.6).
      await client.query("UPDATE spare_parts SET code = 'Kit-i1' WHERE id = 'p2'");
      expect(
        await adminImportSpareParts(db, admin, { rows: [{ code: "KIT-I1", name: "Fan", price: 350.5, productIds: ["m2"] }] }, T1),
      ).toEqual({ ok: true, added: 0, updated: 0, unchanged: 1 });
      // Semadaki numara parcaya bagli kalir.
      expect((await readSparePartsPanel(db)).schematics[0].parts).toEqual([{ number: 1, partId: "p1", x: 82, y: 20 }]);
      const [audit] = (await client.query("SELECT entity_type, entity_label, changes FROM audit_log WHERE actor_user_id = $1", [admin.id])).rows;
      expect(audit).toEqual({ entity_type: "spare_parts", entity_label: "Excel yüklemesi", changes: { eklenen: 1, guncellenen: 1, degismeyen: 1 } });
    });
  });
});

describe("patlak şemanın panelden yüklenmesi (K-151)", () => {
  const admin = { id: "u-yonetici-sema", name: "Yönetici Bir" };
  const image = "/dosya/gorsel/2026/12/0123456789abcdef.webp";
  const audits = async (client: PoolClient) =>
    (await client.query("SELECT action, entity_label, changes FROM audit_log WHERE actor_user_id = $1 ORDER BY id", [admin.id])).rows;

  it("şema eklenir; görseli ve numaraları kaydedilir; değişmeyen yazılmaz; eski ekrandan gelen 409; silinir", async () => {
    await withParts(async (db, client) => {
      const created = await adminSaveSchematic(db, admin, { productId: "m1", title: "  Ön   panel ", parts: [] }, T0);
      if (!created.ok) throw new Error(created.error);
      const saved = await adminSaveSchematic(
        db,
        admin,
        { id: created.id, updatedAt: created.updatedAt, productId: "m2", title: "Ön panel", imageUrl: image, parts: [{ number: 2, partId: "p1", x: 10.555, y: 20 }, { number: 1, partId: "p1" }] },
        T1,
      );
      if (!saved.ok) throw new Error(saved.error);
      const panel = await readSparePartsPanel(db);
      // Model degismez; numaralar sirali, yer iki haneye yuvarlanir; yeri isaretlenmemis numarada x ve y yok.
      expect(panel.schematics.find((s) => s.id === created.id)).toEqual({
        id: created.id,
        productId: "m1",
        title: "Ön panel",
        imageUrl: image,
        parts: [{ number: 1, partId: "p1" }, { number: 2, partId: "p1", x: 10.56, y: 20 }],
        updatedAt: T1.toISOString(),
      });
      // Servis gorselsiz semayi da okur; ekranda gosterilmez (schematicsForService).
      expect((await readServicePanel(db, konya)).schematics.map((s) => s.id)).toEqual(["s1", created.id]);

      const again = { id: created.id, updatedAt: T1.toISOString(), productId: "m1", title: "Ön panel", imageUrl: image, parts: [{ number: 1, partId: "p1" }, { number: 2, partId: "p1", x: 10.56, y: 20 }] };
      expect(await adminSaveSchematic(db, admin, again, new Date("2026-12-01T11:00:00Z"))).toEqual({ ok: true, updatedAt: T1.toISOString(), id: created.id });
      expect(await adminSaveSchematic(db, admin, { ...again, updatedAt: T0.toISOString(), title: "X" }, T1)).toMatchObject({ ok: false, status: 409 });

      expect(await audits(client)).toEqual([
        { action: "create", entity_label: "Ürün m1 · Ön panel", changes: { title: "Ön panel" } },
        { action: "update", entity_label: "Ürün m1 · Ön panel", changes: { eklenen: [1, 2], imageUrl: [null, image] } },
      ]);

      expect(await adminDeleteSchematic(db, admin, { id: created.id, updatedAt: T0.toISOString() }, T1)).toMatchObject({ ok: false, status: 409 });
      expect(await adminDeleteSchematic(db, admin, { id: created.id, updatedAt: T1.toISOString() }, T1)).toEqual({ ok: true });
      expect((await client.query("SELECT count(*)::int AS n FROM schematic_parts WHERE schematic_id = $1", [created.id])).rows[0].n).toBe(0);
    });
  });

  it("kabul edilmeyenler: aynı ad, tarayıcı deposundaki görsel, modelde olmayan parça, yarım yer, olmayan model", async () => {
    await withParts(async (db, client) => {
      const save = async (input: Record<string, unknown>) => {
        const result = await adminSaveSchematic(db, admin, { productId: "m1", title: "Yeni", parts: [], ...input }, T1);
        return result.ok ? "kaydedildi" : result.error;
      };
      expect(await save({ title: "gövde" })).toBe("Bu modelde aynı adla bir şema var.");
      expect(await save({ imageUrl: "data:image/png;base64,iVBORw0KGgo=" })).toMatch(/görseli yüklenemedi/);
      expect(await save({ imageUrl: "/dosya/belge/2026/12/0123456789abcdef/a.pdf" })).toMatch(/görseli yüklenemedi/);
      expect(await save({ parts: [{ number: 1, partId: "p2" }] })).toMatch(/YP-0002 bu modelin parça listesinde yok/);
      expect(await save({ parts: [{ number: 1, partId: "p1", x: 5 }] })).toBe(tr.panel.invalidRequest);
      expect(await save({ parts: "x" })).toBe(tr.panel.invalidRequest);
      expect(await save({ productId: "yok" })).toBe("Model bulunamadı.");
      expect((await client.query("SELECT count(*)::int AS n FROM schematics")).rows[0].n).toBe(1);
    });
  });

  it("numaralar Excel'le: yeni şema görselsiz açılır, var olan numaranın yeri korunur; hatalı satırda hiçbiri yazılmaz", async () => {
    await withParts(async (db, client) => {
      expect(await adminImportSchematicNumbers(db, admin, { rows: [{ productId: "m1", title: "Gövde", number: 3, partId: "p2" }] }, T1)).toMatchObject({
        ok: false,
        status: 400,
      });
      const result = await adminImportSchematicNumbers(
        db,
        admin,
        {
          rows: [
            { productId: "m1", title: "Gövde", number: 1, partId: "p1" },
            { productId: "m1", title: "GÖVDE", number: 2, partId: "p1" },
            { productId: "m2", title: "Ön panel", number: 1, partId: "p2" },
            { productId: "m2", title: "Ön panel", number: 4, partId: "p1" },
          ],
        },
        T1,
      );
      expect(result).toEqual({ ok: true, schematics: 1, added: 3, updated: 0, unchanged: 1 });
      const { schematics } = await readSparePartsPanel(db);
      expect(schematics.map(({ productId, title, imageUrl, parts }) => ({ productId, title, imageUrl, parts }))).toEqual([
        { productId: "m1", title: "Gövde", imageUrl: "/images/sema/ornek-patlak-sema.svg", parts: [{ number: 1, partId: "p1", x: 82, y: 20 }, { number: 2, partId: "p1" }] },
        { productId: "m2", title: "Ön panel", imageUrl: undefined, parts: [{ number: 1, partId: "p2" }, { number: 4, partId: "p1" }] },
      ]);
      expect(schematics[0].updatedAt).toBe(T1.toISOString());
      const [audit] = await audits(client);
      expect(audit).toEqual({ action: "update", entity_label: "Excel yüklemesi", changes: { yeni_sema: 1, eklenen: 3, guncellenen: 0, degismeyen: 1 } });
    });
  });
});
