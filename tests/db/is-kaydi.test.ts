import { afterAll, describe, expect, it } from "vitest";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { PoolClient } from "pg";
import type { ServiceSessionAccount } from "@zenweld/data";
import { addServiceCharge, addServicePart, readServicePanel, removeServiceCharge, saveServiceWork } from "../../packages/db/src";
import * as schema from "../../packages/db/src/schema";
import { category, closePool, expectFailure, group, inTransaction, product } from "./ortak";

/*
 * IS KAYDI VE UCRET SATIRLARI SUNUCUDA (packages/db/src/service-work.ts;
 * KARARLAR K-135, K-146, K-153). Her test kendi isleminde calisir ve geri
 * alinir.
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
  technicians: ["Okan Demirtaş", "Tolga Polat"],
};
const other: ServiceSessionAccount = { ...konya, id: "sa-diger", username: "diger", dealerId: "d-diger", serviceName: "Diğer Servis" };

/** warranty: talepteki makinenin garanti kaydi (gecerli ya da suresi dolmus). */
async function withWork(run: (db: Db, client: PoolClient) => Promise<void>, warranty: "valid" | "expired" | "none" = "none") {
  await inTransaction(async (client) => {
    await group(client);
    await category(client, "c1", "g1", "mig");
    await product(client, "m1", "ZW-M1");
    await client.query(
      `INSERT INTO dealers (id, name, city, district, address, phone, lat, lng, badges, working_hours, active) VALUES
       ('d-konya', 'Konya Servis', 'Konya', 'Selçuklu', 'Adres', '0332', 37.9, 32.5, '{yetkili-servis}', '', true),
       ('d-diger', 'Diğer Servis', 'Ankara', 'Çankaya', 'Adres', '0312', 39.9, 32.8, '{yetkili-servis}', '', true)`,
    );
    await client.query("INSERT INTO spare_parts (id, code, name, price) VALUES ('p1', 'YP-0001', 'Dijital panel', 1000)");
    await client.query("INSERT INTO spare_part_models (part_id, product_id) VALUES ('p1', 'm1')");
    await client.query(
      "INSERT INTO service_operations (id, name, customer_price, service_pay, active) VALUES ('o1', 'Arıza tespiti', 750, 600, true), ('o2', 'Eski işlem', 100, 80, false)",
    );
    await client.query("INSERT INTO installation_prices (product_id, customer_price, service_pay) VALUES ('m1', 2000, 1600)");
    await client.query("INSERT INTO service_rates (key, price) VALUES ('km', 15)");
    if (warranty !== "none") {
      await client.query(
        `INSERT INTO warranties (id, serial_number, owner_name, email, phone, city, postal_code, address, seller_tax_number, registered_at, expires_at, extended, proof, check_status)
         VALUES ('w1', 'ZW-500', 'Sahip', 'a@ornek.com', '0555', 'Konya', '42000', 'Adres', '', $1, $2, false, 'sap', 'approved')`,
        [T0, warranty === "valid" ? "2028-12-01" : "2026-11-01"],
      );
    }
    await client.query(
      `INSERT INTO service_requests (id, code, status, service_dealer_id, product_id, product_name, reasons, complaint, serial_number,
                                     company_name, address, city, district, email, phone, contact_name, contact_gsm, created_at, updated_at)
       VALUES ('r1', 'SRV-2026-0001', 'in-progress', 'd-konya', 'm1', 'Ürün m1', '{onarim,kurulum}', 'Ekran yanmıyor', 'ZW-500',
               'Firma', 'Adres', 'Konya', 'Selçuklu', 'a@ornek.com', '0555', 'Yetkili', '0532', $1, $1)`,
      [T0],
    );
    await run(drizzle(client, { schema }), client);
  });
}

describe("iş kaydı", () => {
  it("talebi üstlenen servis kaydeder; değişen alanlar işlem kaydına; boş alanlar silinir", async () => {
    await withWork(async (db, client) => {
      const saved = await saveServiceWork(db, konya, { id: "r1", technician: "Okan Demirtaş", finding: " Kart yanmış ", laborMinutes: 90, coverage: "paid" }, T1, "1.2.3.4");
      if (!saved.ok) throw new Error(saved.error);
      expect(saved.request.work).toEqual({ technician: "Okan Demirtaş", finding: "Kart yanmış", laborMinutes: 90, coverage: "paid" });
      const [row] = (await client.query("SELECT work_technician, work_finding, work_labor_minutes, work_coverage, updated_at FROM service_requests WHERE id = 'r1'")).rows;
      expect(row).toEqual({ work_technician: "Okan Demirtaş", work_finding: "Kart yanmış", work_labor_minutes: 90, work_coverage: "paid", updated_at: T1 });
      const [audit] = (await client.query("SELECT actor_name, ip, entity_type, changes FROM audit_log WHERE entity_type = 'service_requests'")).rows;
      expect(audit).toEqual({
        actor_name: "Konya Servis · Usta",
        ip: "1.2.3.4",
        entity_type: "service_requests",
        changes: { technician: [null, "Okan Demirtaş"], finding: [null, "Kart yanmış"], laborMinutes: [null, 90], coverage: [null, "paid"] },
      });
      const cleared = await saveServiceWork(db, konya, { id: "r1", technician: "", finding: "", coverage: "" }, T1);
      expect(cleared.ok && cleared.request.work).toBeUndefined();
    });
  });

  it("kabul edilmeyenler: başka servis, listede olmayan teknisyen, süre, geçersiz karar; garantisi geçerli olmayan makinede “Garantili”", async () => {
    await withWork(async (db, client) => {
      const save = async (input: Record<string, unknown>, account = konya) => {
        const result = await saveServiceWork(db, account, { id: "r1", technician: "", finding: "", ...input }, T1);
        return result.ok ? "kaydedildi" : result.error;
      };
      expect(await save({}, other)).toMatch(/size atanmamış/);
      expect(await save({ technician: "Başkası" })).toBe("Teknisyeni listeden seçin.");
      expect(await save({ laborMinutes: 7000 })).toMatch(/İşçilik süresi/);
      expect(await save({ laborMinutes: "abc" })).toMatch(/İşçilik süresi/);
      expect(await save({ coverage: "yarim" })).toBe("Garanti kararını seçin.");
      expect(await save({ coverage: "warranty" })).toBe("Makinenin garantisi geçerli değil; iş garantili seçilemez.");
      await client.query("UPDATE service_requests SET status = 'done'");
      expect(await save({})).toMatch(/üstlendiğiniz ve bitmemiş/);
      // Tablo da gecersiz karari ve sureyi kabul etmez.
      expect((await expectFailure(client, "UPDATE service_requests SET work_coverage = 'yarim'")).code).toBe("23514");
      expect((await expectFailure(client, "UPDATE service_requests SET work_labor_minutes = -1")).code).toBe("23514");
    });
  });

  it("garantisi geçerli makine: kapsamdaki parçayla “Garantili” seçilir; sonra kapsam dışı nedenle parça eklenmez (K-153)", async () => {
    await withWork(async (db) => {
      const added = await addServicePart(db, konya, { id: "r1", partId: "p1", quantity: 1, reason: "uretim-hatasi" }, T1);
      expect(added.ok).toBe(true);
      const saved = await saveServiceWork(db, konya, { id: "r1", technician: "", finding: "", coverage: "warranty" }, T1);
      expect(saved.ok && saved.request.work).toEqual({ coverage: "warranty" });
      expect(await addServicePart(db, konya, { id: "r1", partId: "p1", quantity: 1, reason: "darbe" }, T1)).toMatchObject({
        ok: false,
        status: 400,
        error: expect.stringMatching(/^İş garantili seçili/),
      });
    }, "valid");
  });

  it("süresi dolmuş garantide “Garantili” seçilmez", async () => {
    await withWork(async (db) => {
      expect(await saveServiceWork(db, konya, { id: "r1", technician: "", finding: "", coverage: "warranty" }, T1)).toMatchObject({ ok: false, status: 400 });
    }, "expired");
  });
});

describe("ücret satırları", () => {
  it("işçilik, kurulum ve yol: tutarlar fiyat listesinden kopyalanır; yolda km gidiş-dönüş; servis paneli fiyat listelerini okur; satır silinir", async () => {
    await withWork(async (db, client) => {
      let second = 0;
      const add = async (input: Record<string, unknown>, account = konya) => {
        // Satirlar eklenme anina gore siralanir.
        const result = await addServiceCharge(db, account, { id: "r1", ...input }, new Date(T1.getTime() + ++second * 1000), "1.2.3.4");
        return result.ok ? result.request : result.error;
      };
      expect(await add({ kind: "operation", operationId: "o2", quantity: 1 })).toBe("İşlemi listeden seçin.");
      expect(await add({ kind: "operation", operationId: "o1", quantity: 0 })).toMatch(/Adet/);
      expect(await add({ kind: "travel", km: 0 })).toMatch(/Mesafe/);
      expect(await add({ kind: "uydurma" })).toMatch(/İstek geçersiz/);
      expect(await add({ kind: "installation" }, other)).toMatch(/size atanmamış/);
      await add({ kind: "operation", operationId: "o1", quantity: 2 });
      await add({ kind: "installation" });
      const last = await add({ kind: "travel", km: 35.5 });
      if (typeof last === "string") throw new Error(last);
      expect(last.charges?.map(({ kind, name, customerUnit, serviceUnit, quantity, actor }) => ({ kind, name, customerUnit, serviceUnit, quantity, actor }))).toEqual([
        { kind: "operation", name: "Arıza tespiti", customerUnit: 750, serviceUnit: 600, quantity: 2, actor: "Konya Servis · Usta" },
        { kind: "installation", name: "Kurulum", customerUnit: 2000, serviceUnit: 1600, quantity: 1, actor: "Konya Servis · Usta" },
        { kind: "travel", name: "Yol ücreti", customerUnit: 15, serviceUnit: 15, quantity: 71, actor: "Konya Servis · Usta" },
      ]);
      expect(await add({ kind: "installation" })).toBe("Kurulum ücreti zaten listede.");
      expect(await add({ kind: "travel", km: 10 })).toMatch(/Yol ücreti zaten listede/);
      // Fiyat listesi sonradan degisse de satir ayni kalir.
      await client.query("UPDATE service_operations SET customer_price = 900 WHERE id = 'o1'");
      const panel = await readServicePanel(db, konya);
      expect(panel.serviceRequests[0].charges?.[0].customerUnit).toBe(750);
      expect(panel.servicePrices).toMatchObject({ kmPrice: 15, installations: [{ productId: "m1", customerPrice: 2000, servicePay: 1600 }] });
      expect((await client.query("SELECT count(*)::int AS n FROM audit_log WHERE entity_type = 'service_request_charges' AND action = 'create'")).rows[0].n).toBe(3);

      const removed = await removeServiceCharge(db, konya, { id: "r1", lineId: last.charges![2].id }, T1);
      expect(removed.ok && removed.request.charges?.map((l) => l.kind)).toEqual(["operation", "installation"]);
      expect(await removeServiceCharge(db, konya, { id: "r1", lineId: "yok" }, T1)).toMatchObject({ ok: false, error: "Satır bulunamadı." });
      // Tablo kurallari.
      expect(
        (await expectFailure(client, "INSERT INTO service_request_charges (id, request_id, kind, name, customer_unit, service_unit, quantity, at, actor) VALUES ('x', 'r1', 'baska', 'n', 1, 1, 1, now(), 'a')")).code,
      ).toBe("23514");
      expect(
        (await expectFailure(client, "INSERT INTO service_request_charges (id, request_id, kind, name, customer_unit, service_unit, quantity, at, actor) VALUES ('x', 'r1', 'travel', 'n', 1, 1, 0, now(), 'a')")).code,
      ).toBe("23514");
    });
  });
});
