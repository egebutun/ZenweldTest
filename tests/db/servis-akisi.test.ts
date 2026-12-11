import { afterAll, describe, expect, it } from "vitest";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { PoolClient } from "pg";
import { SERVICE_FLOW_ERRORS, centerOpen, type ServiceSessionAccount } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import {
  adminServiceRequestAct,
  createServiceWalkIn,
  findServiceRequestStatus,
  readCatalog,
  readServicePanel,
  readServicePoints,
  serviceRequestAct,
  serviceSeesInvoice,
  type Actor,
} from "../../packages/db/src";
import * as schema from "../../packages/db/src/schema";
import { category, closePool, group, inTransaction, product } from "./ortak";

/*
 * SERVIS TALEBININ AKISI SUNUCUDA (packages/db/src/service-flow.ts; teknik
 * servis modulu 3. asama; KARARLAR K-134, K-143): servisin ustlenmesi,
 * reddi, durum, devir; yoneticinin atamasi; servisin gordugu; durum sorgusu;
 * elden kayit. Her test kendi isleminde calisir ve geri alinir.
 */

afterAll(closePool);

type Db = NodePgDatabase<typeof schema>;

const T0 = new Date("2026-03-10T09:00:00.000Z");
const T1 = new Date("2026-03-10T10:00:00.000Z");
const T2 = new Date("2026-03-10T11:00:00.000Z");
const admin: Actor = { id: "u-yonetici", name: "Yönetici Bir" };

const account = (id: string, kind: "authorized" | "center", dealerId?: string): ServiceSessionAccount => ({
  id,
  username: id,
  kind,
  dealerId,
  contactName: "Usta",
  email: `${id}@ornek.com`,
  serviceName: kind === "center" ? "Zenweld Merkez Servis" : `Servis ${dealerId}`,
  technicians: [],
});
const konya = account("sa-konya", "authorized", "d-konya");
const ankara = account("sa-ankara", "authorized", "d-ankara");
const merkez = account("sa-merkez", "center");

async function withFlow(run: (db: Db, client: PoolClient) => Promise<void>) {
  await inTransaction(async (client) => {
    await client.query(
      `INSERT INTO dealers (id, name, city, district, address, phone, lat, lng, badges, working_hours, active) VALUES
       ('d-konya', 'Servis d-konya', 'Konya', 'Selçuklu', 'Konya adresi', '0332', 37.9, 32.5, '{yetkili-servis}', '', true),
       ('d-ankara', 'Servis d-ankara', 'Ankara', 'Yenimahalle', 'Ankara adresi', '0312', 39.97, 32.75, '{yetkili-servis}', '', true)`,
    );
    await client.query(
      `INSERT INTO service_accounts (id, username, password_hash, kind, dealer_id, contact_name, email, city, district, lat, lng) VALUES
       ('sa-konya', 'sa-konya', 'ozet', 'authorized', 'd-konya', 'Usta', 'sa-konya@ornek.com', NULL, NULL, NULL, NULL),
       ('sa-ankara', 'sa-ankara', 'ozet', 'authorized', 'd-ankara', 'Usta', 'sa-ankara@ornek.com', NULL, NULL, NULL, NULL),
       ('sa-merkez', 'sa-merkez', 'ozet', 'center', NULL, 'Usta', 'sa-merkez@ornek.com', 'İstanbul', 'Başakşehir', 41.07, 28.8)`,
    );
    await client.query(
      `INSERT INTO service_requests (id, code, status, service_dealer_id, assigned_at, serial_number, product_name, reasons, complaint,
                                     company_name, address, city, district, email, phone, contact_name, contact_gsm, admin_note, created_at, updated_at)
       VALUES ('s1', 'SRV-2026-0001', 'assigned', 'd-konya', $1, 'ZW-1', 'Makine', '{onarim}', 'Çalışmıyor',
               'Firma', 'Müşteri adresi', 'Konya', 'Selçuklu', 'musteri@ornek.com', '+90 555 000 12 34', 'Yetkili', '+90 532 000 56 78', 'İç not', $1, $1)`,
      [T0],
    );
    await client.query(
      "INSERT INTO service_request_events (request_id, at, actor, action, status, point) VALUES ('s1', $1, 'Müşteri', 'created', 'received', NULL), ('s1', $1, 'Sistem', 'assigned', 'assigned', 'd-konya')",
      [T0],
    );
    await run(drizzle(client, { schema }), client);
  });
}

const row = async (client: PoolClient) =>
  (await client.query("SELECT status, service_dealer_id, service_center FROM service_requests WHERE id = 's1'")).rows[0];

describe("servis noktaları", () => {
  it("yayındaki yetkili servisler ve merkez servis (konumuyla)", async () => {
    await withFlow(async (db) => {
      const points = await readServicePoints(db);
      expect(points.filter((p) => !p.retired).map((p) => p.id).sort()).toEqual(["d-ankara", "d-konya", "merkez"]);
      expect(points.find((p) => p.id === "merkez")).toMatchObject({ center: true, city: "İstanbul", lat: 41.07 });
    });
  });

  it("birden çok aktif merkez hesabında merkezin adresi hep ilk açılan hesaptan (kod incelemesi 6.7)", async () => {
    await withFlow(async (db, client) => {
      // Sonradan acilan ikinci merkez hesabi (Ankara) ilkinin yerine gecmez; satir sirasi ne olursa olsun.
      await client.query("UPDATE service_accounts SET created_at = '2026-01-01T00:00:00Z' WHERE kind = 'center'");
      await client.query(
        "INSERT INTO service_accounts (id, username, password_hash, kind, contact_name, email, city, district, created_at) VALUES ('sa-merkez-0', 'sa-merkez-0', 'ozet', 'center', 'Usta', 'merkez0@ornek.com', 'Ankara', 'Çankaya', '2026-06-01T00:00:00Z')",
      );
      // Ilk hesap guncellenince tablo sirasinda yeni hesabin arkasina duser (siralama olmadan Ankara gelirdi).
      await client.query("UPDATE service_accounts SET updated_at = now() WHERE id = 'sa-merkez'");
      for (let i = 0; i < 3; i++) expect((await readServicePoints(db)).find((p) => p.id === "merkez")).toMatchObject({ city: "İstanbul" });
    });
  });

  it("yayından kalkan bayi: süren işinin adı görünür, yeni talep almaz (kod incelemesi 6.6)", async () => {
    await withFlow(async (db, client) => {
      await serviceRequestAct(db, konya, { id: "s1", action: "accept" }, T1);
      await client.query("UPDATE dealers SET active = false WHERE id = 'd-konya'");
      const points = await readServicePoints(db);
      expect(points.find((p) => p.id === "d-konya")).toMatchObject({ retired: true });
      expect(await findServiceRequestStatus(db, "SRV-2026-0001", "1234")).toMatchObject({ service: { name: expect.any(String) } });
      expect(await adminServiceRequestAct(db, admin, { id: "s1", updatedAt: T1.toISOString(), action: "assign", point: "d-konya" }, T2)).toMatchObject({ ok: false, status: 400 });
    });
  });
});

describe("servisin işlemleri", () => {
  it("başka servis işlem yapamaz; üstlenen servis müşteri bilgilerini görür, öncesinde görmez", async () => {
    await withFlow(async (db, client) => {
      expect(await serviceRequestAct(db, ankara, { id: "s1", action: "accept" }, T1)).toMatchObject({ ok: false, status: 400, error: expect.stringMatching(/size atanmamış/) });
      expect((await readServicePanel(db, ankara)).serviceRequests).toEqual([]);

      const before = (await readServicePanel(db, konya)).serviceRequests[0];
      expect(before).toMatchObject({ code: "SRV-2026-0001", email: "", phone: "", contactName: "", address: "" });
      expect(before.adminNote).toBeUndefined();

      const accepted = await serviceRequestAct(db, konya, { id: "s1", action: "accept" }, T1, "1.2.3.4");
      expect(accepted.ok).toBe(true);
      expect(await row(client)).toEqual({ status: "accepted", service_dealer_id: "d-konya", service_center: false });
      const after = (await readServicePanel(db, konya)).serviceRequests[0];
      expect(after).toMatchObject({ email: "musteri@ornek.com", contactName: "Yetkili", address: "Müşteri adresi" });
      expect(after.adminNote).toBeUndefined();
      expect(after.events?.at(-1)).toMatchObject({ actor: "Servis d-konya · Usta", action: "accepted", point: "d-konya" });

      // Makinenin garanti kaydi servise yalnizca durum ve faturayla gider; sahibinin bilgileri gitmez.
      await client.query(
        `INSERT INTO warranties (id, serial_number, owner_name, email, phone, city, postal_code, address, seller_tax_number, registered_at, expires_at, updated_at)
         VALUES ('w1', 'ZW-1', 'Sahip', 'sahip@ornek.com', '0555 111', 'Konya', '42000', 'Sahip adresi', '1234567890', $1, '2028-03-10', $1)`,
        [T0],
      );
      const [warranty] = (await readServicePanel(db, konya)).warranties;
      expect(warranty).toMatchObject({ serialNumber: "ZW-1", expiresAt: "2028-03-10", ownerName: "", email: "", phone: "", address: "", postalCode: "", sellerTaxNumber: "" });

      // Merkez servis butun talepleri gorur ama baskasinin talebinde iletisim bilgisini gormez.
      expect((await readServicePanel(db, merkez)).serviceRequests[0]).toMatchObject({ code: "SRV-2026-0001", email: "" });

      const [audit] = (await client.query("SELECT actor_name, ip, entity_type, changes FROM audit_log WHERE entity_id = 's1'")).rows;
      expect(audit).toMatchObject({ actor_name: "Servis d-konya · Usta", ip: "1.2.3.4", entity_type: "service_requests", changes: { status: ["assigned", "accepted"] } });
    });
  });

  it("ret nedensiz kaydedilmez; reddedilen talep sıradaki noktaya geçer ve o noktanın e-postası döner", async () => {
    await withFlow(async (db, client) => {
      expect(await serviceRequestAct(db, konya, { id: "s1", action: "reject", note: " " }, T1)).toMatchObject({ status: 400, error: expect.stringMatching(/nedenini yazın/) });
      const rejected = await serviceRequestAct(db, konya, { id: "s1", action: "reject", note: "Ekip dolu" }, T1);
      if (!rejected.ok) throw new Error(rejected.error);
      expect(rejected.assigned).toEqual({ point: "d-ankara", name: "Servis d-ankara", emails: ["sa-ankara@ornek.com"] });
      expect(await row(client)).toEqual({ status: "assigned", service_dealer_id: "d-ankara", service_center: false });
      const events = (await client.query("SELECT actor, action, status, point, note FROM service_request_events WHERE request_id = 's1' ORDER BY at, id")).rows;
      expect(events.slice(2)).toEqual([
        { actor: "Servis d-konya · Usta", action: "rejected", status: "assigned", point: "d-konya", note: "Ekip dolu" },
        { actor: "Sistem", action: "assigned", status: "assigned", point: "d-ankara", note: null },
      ]);
      // Ankara da reddederse merkez servise; merkez de reddederse "Talep alındı".
      await serviceRequestAct(db, ankara, { id: "s1", action: "reject", note: "Uzak" }, T2);
      expect(await row(client)).toEqual({ status: "assigned", service_dealer_id: null, service_center: true });
      const last = await serviceRequestAct(db, merkez, { id: "s1", action: "reject", note: "Parça yok" }, T2);
      expect(last.ok && last.assigned).toBeUndefined();
      expect(await row(client)).toEqual({ status: "received", service_dealer_id: null, service_center: false });
    });
  });

  it("durum ilerler; yetkili servis merkez servise devreder (merkezin e-postası döner); kapanmış talepte işlem yok", async () => {
    await withFlow(async (db, client) => {
      expect(await serviceRequestAct(db, konya, { id: "s1", action: "status", status: "inspecting" }, T1)).toMatchObject({ status: 400 });
      await serviceRequestAct(db, konya, { id: "s1", action: "accept" }, T1);
      expect(await serviceRequestAct(db, konya, { id: "s1", action: "status", status: "uydurma" }, T1)).toMatchObject({ status: 400 });
      expect((await serviceRequestAct(db, konya, { id: "s1", action: "status", status: "inspecting" }, T1)).ok).toBe(true);
      const moved = await serviceRequestAct(db, konya, { id: "s1", action: "transfer", note: "Ana kart" }, T2);
      expect(moved.ok && moved.assigned).toEqual({ point: "merkez", name: "Zenweld Merkez Servis", emails: ["sa-merkez@ornek.com"] });
      expect(await row(client)).toEqual({ status: "assigned", service_dealer_id: null, service_center: true });
      expect((await readServicePanel(db, konya)).serviceRequests).toEqual([]);
      await serviceRequestAct(db, merkez, { id: "s1", action: "accept" }, T2);
      expect(await serviceRequestAct(db, merkez, { id: "s1", action: "transfer", note: "x" }, T2)).toMatchObject({ status: 400 });
      await serviceRequestAct(db, merkez, { id: "s1", action: "status", status: "done" }, T2);
      expect(await serviceRequestAct(db, merkez, { id: "s1", action: "cancel", note: "x" }, T2)).toMatchObject({ status: 400 });
    });
  });
});

describe("merkez servis hesabı yokken devir", () => {
  it("merkez hesabı askıdaysa ya da yoksa devir hata verir, talep yetkili serviste kalır; hesap açılınca devredilir", async () => {
    await withFlow(async (db, client) => {
      await serviceRequestAct(db, konya, { id: "s1", action: "accept" }, T1);
      await client.query("UPDATE service_accounts SET status = 'suspended' WHERE id = 'sa-merkez'");
      // Askidaki merkez yalnizca gosterim icin listede (adi gorunur); devir yok (6.6).
      expect(centerOpen((await readServicePanel(db, konya)).points)).toBe(false);
      expect(await serviceRequestAct(db, konya, { id: "s1", action: "transfer", note: "Ana kart" }, T2)).toEqual({ ok: false, status: 400, error: SERVICE_FLOW_ERRORS.noCenter });
      await client.query("DELETE FROM service_accounts WHERE id = 'sa-merkez'");
      expect(await serviceRequestAct(db, konya, { id: "s1", action: "transfer", note: "Ana kart" }, T2)).toEqual({ ok: false, status: 400, error: SERVICE_FLOW_ERRORS.noCenter });
      expect(await row(client)).toEqual({ status: "accepted", service_dealer_id: "d-konya", service_center: false });
      await client.query(
        "INSERT INTO service_accounts (id, username, password_hash, kind, contact_name, email, city, district) VALUES ('sa-merkez-2', 'sa-merkez-2', 'ozet', 'center', 'Usta', 'merkez2@ornek.com', 'İstanbul', 'Başakşehir')",
      );
      expect((await serviceRequestAct(db, konya, { id: "s1", action: "transfer", note: "Ana kart" }, T2)).ok).toBe(true);
      expect(await row(client)).toEqual({ status: "assigned", service_dealer_id: null, service_center: true });
    });
  });
});

describe("üstlenmeden müşteri bilgisi ve fatura yok (K-134)", () => {
  const ref = (at = T0) => ({ id: "s1", updatedAt: at.toISOString() });
  const warranty = (client: PoolClient) =>
    client.query(
      `INSERT INTO warranties (id, serial_number, owner_name, email, phone, city, postal_code, address, seller_tax_number, registered_at, expires_at, updated_at,
                               proof, invoice_file_key, invoice_file_name, invoice_file_size)
       VALUES ('w1', 'zw-1', 'Sahip', 'sahip@ornek.com', '0555 111', 'Konya', '42000', 'Sahip adresi', '1234567890', $1, '2028-03-10', $1,
               'invoice', 'fatura/2026/03/w1.pdf', 'fatura.pdf', 10)`,
      [T0],
    );

  it("yönetici üstlenilmemiş talebi kapatınca servis müşteri bilgisini ve faturayı, müşteri servis bilgisini görmez", async () => {
    await withFlow(async (db, client) => {
      await warranty(client);
      const closed = await adminServiceRequestAct(db, admin, { ...ref(), action: "status", status: "done" }, T1);
      expect(closed.ok).toBe(true);
      const panel = await readServicePanel(db, konya);
      expect(panel.serviceRequests[0]).toMatchObject({ status: "done", email: "", phone: "", contactName: "", address: "" });
      expect(panel.warranties[0]).toMatchObject({ serialNumber: "zw-1" });
      expect(panel.warranties[0].invoiceFile).toBeUndefined();
      expect(await serviceSeesInvoice(db, konya, "w1")).toBe(false);
      expect(await findServiceRequestStatus(db, "SRV-2026-0001", "1234")).not.toHaveProperty("service");
    });
  });

  it("yönetici durumu doğrudan “İşlemde” yapınca servis adına üstlenme sayılır: müşteri bilgisi ve fatura servise, servis bilgisi müşteriye görünür", async () => {
    await withFlow(async (db, client) => {
      await warranty(client);
      const moved = await adminServiceRequestAct(db, admin, { ...ref(), action: "status", status: "in-progress" }, T1);
      expect(moved.ok).toBe(true);
      const panel = await readServicePanel(db, konya);
      expect(panel.serviceRequests[0]).toMatchObject({ status: "in-progress" });
      expect(panel.serviceRequests[0].email).not.toBe("");
      expect(panel.warranties[0].invoiceFile).toMatchObject({ name: "fatura.pdf" });
      expect(await serviceSeesInvoice(db, konya, "w1")).toBe(true);
      expect(await findServiceRequestStatus(db, "SRV-2026-0001", "1234")).toHaveProperty("service");
    });
  });

  it("fatura: üstlenmeden yetkili servise gitmez, açılmaz; üstlenince açılır; başka servis açamaz; merkez her faturayı açar", async () => {
    await withFlow(async (db, client) => {
      await warranty(client);
      expect((await readServicePanel(db, konya)).warranties[0].invoiceFile).toBeUndefined();
      expect(await serviceSeesInvoice(db, konya, "w1")).toBe(false);
      expect(await serviceSeesInvoice(db, merkez, "w1")).toBe(true);
      expect((await readServicePanel(db, merkez)).warranties[0].invoiceFile).toMatchObject({ name: "fatura.pdf" });

      await serviceRequestAct(db, konya, { id: "s1", action: "accept" }, T1);
      expect((await readServicePanel(db, konya)).warranties[0].invoiceFile).toMatchObject({ name: "fatura.pdf" });
      expect(await serviceSeesInvoice(db, konya, "w1")).toBe(true);
      expect(await serviceSeesInvoice(db, ankara, "w1")).toBe(false);
      expect(await serviceSeesInvoice(db, konya, "yok")).toBe(false);

      // Merkeze devredince devreden servis faturayi artik acamaz.
      await serviceRequestAct(db, konya, { id: "s1", action: "transfer", note: "Ana kart" }, T2);
      expect(await serviceSeesInvoice(db, konya, "w1")).toBe(false);
    });
  });
});

describe("yöneticinin işlemleri", () => {
  const ref = (at = T0) => ({ id: "s1", updatedAt: at.toISOString() });

  it("kapanmış talep, makinenin başka açık talebi varken yeniden açılmaz (409); diğer talep kapanınca açılır (K-159)", async () => {
    await withFlow(async (db, client) => {
      await client.query("UPDATE service_requests SET status = 'cancelled' WHERE id = 's1'");
      await client.query(
        `INSERT INTO service_requests (id, code, status, service_center, serial_number, product_name, reasons, complaint,
                                       company_name, address, city, district, email, phone, contact_name, contact_gsm, created_at, updated_at)
         VALUES ('s2', 'SRV-2026-0002', 'accepted', true, 'zw-1', 'Makine', '{onarim}', 'Yine', 'F', 'A', 'Konya', 'Selçuklu', 'b@ornek.com', '0555', 'Y', '0532', $1, $1)`,
        [T1],
      );
      const blocked = "Bu makinenin açık bir servis talebi daha var (SRV-2026-0002); bu talep yeniden açılamaz. Önce o talep tamamlanmalı ya da iptal edilmeli.";
      expect(await adminServiceRequestAct(db, admin, { ...ref(), action: "status", status: "assigned" }, T2)).toEqual({ ok: false, status: 409, error: blocked });
      expect(await adminServiceRequestAct(db, admin, { ...ref(), action: "assign", point: "merkez" }, T2)).toEqual({ ok: false, status: 409, error: blocked });
      expect((await row(client)).status).toBe("cancelled");
      // Kapali durumlar arasinda gecis serbest.
      const done = await adminServiceRequestAct(db, admin, { ...ref(), action: "status", status: "done" }, T2);
      expect(done.ok).toBe(true);
      await client.query("UPDATE service_requests SET status = 'done' WHERE id = 's2'");
      const reopened = await adminServiceRequestAct(db, admin, { ...ref(T2), action: "status", status: "assigned" }, T2);
      expect(reopened.ok && reopened.request.status).toBe("assigned");
    });
  });

  it("üstlenilmiş talepte yönetici yalnızca Tamamlandı ya da İptal yapar; başka noktaya atayabilir (K-134, kod incelemesi 6.4)", async () => {
    await withFlow(async (db, client) => {
      const accepted = await serviceRequestAct(db, konya, { id: "s1", action: "accept" }, T1);
      expect(accepted.ok).toBe(true);
      const at = (await client.query("SELECT updated_at FROM service_requests WHERE id = 's1'")).rows[0].updated_at as Date;
      for (const status of ["inspecting", "in-progress", "assigned", "received"]) {
        expect(await adminServiceRequestAct(db, admin, { ...ref(at), action: "status", status }, T2)).toEqual({
          ok: false,
          status: 400,
          error: SERVICE_FLOW_ERRORS.adminTaken,
        });
      }
      expect((await row(client)).status).toBe("accepted");
      // Servis birakmak isterse baska noktaya atanir.
      const moved = await adminServiceRequestAct(db, admin, { ...ref(at), action: "assign", point: "merkez" }, T2);
      expect(moved.ok && moved.request.status).toBe("assigned");
    });
  });

  it("herhangi bir noktaya atar (e-posta döner); ekran eskiyse kaydedilmez; durum notla değişir; iç not ayrı kaydedilir", async () => {
    await withFlow(async (db, client) => {
      expect(await adminServiceRequestAct(db, admin, { ...ref(), action: "assign", point: "yok" }, T1)).toMatchObject({ status: 400 });
      const assigned = await adminServiceRequestAct(db, admin, { ...ref(), action: "assign", point: "merkez" }, T1);
      expect(assigned.ok && assigned.assigned).toEqual({ point: "merkez", name: "Zenweld Merkez Servis", emails: ["sa-merkez@ornek.com"] });
      expect(await adminServiceRequestAct(db, admin, { ...ref(), action: "status", status: "cancelled" }, T2)).toEqual({ ok: false, status: 409, error: tr.panel.staleRecord });
      const cancelled = await adminServiceRequestAct(db, admin, { ...ref(T1), action: "status", status: "cancelled", note: "Mükerrer" }, T2);
      expect(cancelled.ok && cancelled.request.events?.at(-1)).toMatchObject({ actor: "Yönetici · Yönetici Bir", action: "cancelled", note: "Mükerrer" });
      expect(await row(client)).toEqual({ status: "cancelled", service_dealer_id: null, service_center: true });
      const note = await adminServiceRequestAct(db, admin, { ...ref(T2), adminNote: " Arandı " }, T2);
      expect(note.ok && note.request.adminNote).toBe("Arandı");
      const audit = (await client.query("SELECT changes FROM audit_log WHERE actor_user_id = $1 AND entity_id = 's1' ORDER BY id", [admin.id])).rows;
      // Atanmis talep baska noktaya atandi: durum ayni, yalnizca nokta degisti.
      expect(audit.map((r) => Object.keys(r.changes).sort())).toEqual([["serviceCenter", "serviceDealerId"], ["status"], ["adminNote"]]);
    });
  });
});

describe("müşterinin durum sorgusu", () => {
  it("talep no ve telefonun son 4 hanesi; servis ve iç not yalnızca izin verilen kadar", async () => {
    await withFlow(async (db, client) => {
      expect(await findServiceRequestStatus(db, "srv-2026-0001", "1234")).toMatchObject({ code: "SRV-2026-0001", status: "assigned", serialNumber: "ZW-1" });
      expect(await findServiceRequestStatus(db, "SRV-2026-0001", "5678")).not.toBeNull();
      // Bosluk ve Turkce ı/İ onemsiz; tire korunur (K-178).
      expect(await findServiceRequestStatus(db, " srv-2026- 0001 ", "1234")).toMatchObject({ code: "SRV-2026-0001" });
      expect(await findServiceRequestStatus(db, "SRV 2026 0001", "1234")).toBeNull();
      expect(await findServiceRequestStatus(db, "SRV-2026-0001", "0000")).toBeNull();
      expect(await findServiceRequestStatus(db, "SRV-2026-9999", "1234")).toBeNull();
      const found = await findServiceRequestStatus(db, "SRV-2026-0001", "1234");
      for (const key of ["adminNote", "email", "phone", "events", "service"]) expect(found).not.toHaveProperty(key);
      // Yonetici durumu degistirince servis bilgisi gelmez; servis ustlenince gelir (K-134).
      await client.query("UPDATE service_requests SET status = 'accepted'");
      expect(await findServiceRequestStatus(db, "SRV-2026-0001", "1234")).not.toHaveProperty("service");
      await client.query("UPDATE service_requests SET status = 'assigned'");
      await serviceRequestAct(db, konya, { id: "s1", action: "accept" }, T1);
      expect((await findServiceRequestStatus(db, "SRV-2026-0001", "1234"))?.service).toMatchObject({ name: "Servis d-konya", address: "Konya adresi" });
    });
  });
});

describe("servisin elden kaydı", () => {
  it("servisin üstlendiği iş olarak başlar; atama yok; müşteri bilgilerini servis görür", async () => {
    await withFlow(async (db, client) => {
      await group(client);
      await category(client, "c1", "g1", "mig");
      await product(client, "p1", "ZW-P1");
      const catalog = await readCatalog(db);
      const input = {
        serialNumber: "zw-elden-1",
        categorySlug: "mig",
        productId: "p1",
        reasons: ["onarim"],
        complaint: "Kablo kopuk",
        companyName: "Elden Firma",
        address: "Adres",
        city: "Konya",
        district: "Meram",
        email: "elden@ornek.com",
        phone: "0555",
        contactName: "Ad",
        contactGsm: "0532",
      };
      const created = await createServiceWalkIn(db, konya, input, T1, catalog, "203.0.113.9");
      if (!created.ok) throw new Error(created.error);
      expect(created.request).toMatchObject({ status: "accepted", serviceDealerId: "d-konya", origin: "service", serialNumber: "ZW-ELDEN-1" });
      // Islem kaydina yazilir: kim, hangi IP (Not 5.4).
      expect(
        (await client.query("SELECT action, actor_user_id, actor_name, ip, entity_label, changes FROM audit_log WHERE entity_id = $1", [created.request.id])).rows,
      ).toEqual([
        {
          action: "create",
          actor_user_id: konya.id,
          actor_name: "Servis d-konya · Usta",
          ip: "203.0.113.9",
          entity_label: created.request.code,
          changes: { serialNumber: "ZW-ELDEN-1", productId: "p1", status: "accepted", origin: "service" },
        },
      ]);
      expect(created.request.events).toEqual([{ at: T1.toISOString(), actor: "Servis d-konya · Usta", action: "created", status: "accepted", point: "d-konya" }]);
      const mine = (await readServicePanel(db, konya)).serviceRequests.find((r) => r.id === created.request.id);
      expect(mine).toMatchObject({ email: "elden@ornek.com" });
      expect(await createServiceWalkIn(db, konya, { ...input, serialNumber: "" }, T1, catalog)).toMatchObject({ ok: false, status: 400 });
      // Ayni makinede acik talep varken servis de yeni kayit acamaz (K-159).
      expect(await createServiceWalkIn(db, konya, { ...input, serialNumber: " zw-elden-1 " }, T1, catalog)).toMatchObject({
        ok: false,
        status: 409,
        error: expect.stringMatching(/^Bu makine için açık bir servis talebi var; aynı makine için yeni kayıt açılamaz/),
      });
    });
  });
});
