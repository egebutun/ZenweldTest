import { afterAll, describe, expect, it } from "vitest";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { PoolClient } from "pg";
import type { ServiceSessionAccount } from "@zenweld/data";
import {
  addServiceCharge,
  closeServiceUnrepaired,
  decideServiceApprovalAsCustomer,
  decideServiceApprovalForCustomer,
  memberServiceRequests,
  readServicePanel,
  removeServiceCharge,
  sendServiceApproval,
  serviceRequestAct,
} from "../../packages/db/src";
import * as schema from "../../packages/db/src/schema";
import { category, closePool, expectFailure, group, inTransaction, product } from "./ortak";

/*
 * UCRET ONAYI SUNUCUDA (packages/db/src/service-approval.ts; teknik servis
 * 5.2; KARARLAR K-153). Her test kendi isleminde calisir ve geri alinir.
 */

afterAll(closePool);

type Db = NodePgDatabase<typeof schema>;

const T0 = new Date("2026-12-01T09:00:00.000Z");
const T1 = new Date("2026-12-01T10:00:00.000Z");
const T2 = new Date("2026-12-01T11:00:00.000Z");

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

async function withPaidJob(run: (db: Db, client: PoolClient) => Promise<void>) {
  await inTransaction(async (client) => {
    await group(client);
    await category(client, "c1", "g1", "mig");
    await product(client, "m1", "ZW-M1");
    await client.query(
      `INSERT INTO dealers (id, name, city, district, address, phone, lat, lng, badges, working_hours, active)
       VALUES ('d-konya', 'Konya Servis', 'Konya', 'Selçuklu', 'Adres', '0332', 37.9, 32.5, '{yetkili-servis}', '', true)`,
    );
    await client.query("INSERT INTO service_operations (id, name, customer_price, service_pay, active) VALUES ('o1', 'Arıza tespiti', 750, 600, true)");
    await client.query("INSERT INTO service_rates (key, price) VALUES ('km', 15)");
    await client.query("INSERT INTO users (id, role, email, password_hash, first_name, last_name, phone) VALUES ('u1', 'individual', 'uye@ornek.com', 'x', 'Ü', 'Y', '1')");
    await client.query(
      `INSERT INTO service_requests (id, code, status, service_dealer_id, product_id, product_name, reasons, complaint, serial_number, user_id,
                                     company_name, address, city, district, email, phone, contact_name, contact_gsm, work_coverage, created_at, updated_at)
       VALUES ('r1', 'SRV-2026-0001', 'in-progress', 'd-konya', 'm1', 'Ürün m1', '{onarim}', 'Ark yok', 'ZW-500', 'u1',
               'Firma', 'Adres', 'Konya', 'Selçuklu', 'uye@ornek.com', '0555 111 22 33', 'Yetkili', '0532 444 55 66', 'paid', $1, $1)`,
      [T0],
    );
    const db = drizzle(client, { schema });
    const added = await addServiceCharge(db, konya, { id: "r1", kind: "operation", operationId: "o1", quantity: 1 }, T0);
    if (!added.ok) throw new Error(added.error);
    await run(db, client);
  });
}

describe("ücret onayı", () => {
  it("onaya gönderme: liste kopyalanır, durum ve olay yazılır; onay beklerken liste değişmez, tamamlanmaz", async () => {
    await withPaidJob(async (db, client) => {
      // Onaysiz tamamlanmaz.
      expect(await serviceRequestAct(db, konya, { id: "r1", action: "status", status: "done" }, T1)).toMatchObject({
        ok: false,
        error: "Garanti dışı işte liste müşteriye onaylatılmadan iş tamamlanamaz.",
      });
      const sent = await sendServiceApproval(db, konya, { id: "r1" }, T1, "1.2.3.4");
      if (!sent.ok) throw new Error(sent.error);
      expect(sent.request.status).toBe("price-pending");
      expect(sent.request.approvals).toEqual([
        {
          id: expect.stringMatching(/^sap-/),
          sentAt: T1.toISOString(),
          sentBy: "Konya Servis · Usta",
          lines: [{ ref: expect.any(String), kind: "operation", name: "Arıza tespiti", quantity: 1, amount: 750 }],
          total: 750,
        },
      ]);
      expect(sent.request.events?.at(-1)).toMatchObject({ action: "price-sent", status: "price-pending" });
      expect((await client.query("SELECT entity_type, action FROM audit_log WHERE entity_type = 'service_request_approvals'")).rows).toEqual([
        { entity_type: "service_request_approvals", action: "create" },
      ]);
      expect(await addServiceCharge(db, konya, { id: "r1", kind: "travel", km: 10 }, T1)).toMatchObject({ ok: false, error: "Liste müşterinin onayını bekliyor; bu sırada değiştirilemez." });
      expect(await sendServiceApproval(db, konya, { id: "r1" }, T1)).toMatchObject({ ok: false, status: 400 });
    });
  });

  it("liste boşsa garanti dışı iş onaysız ve ücretsiz tamamlanır (K-167)", async () => {
    await withPaidJob(async (db) => {
      const [line] = (await readServicePanel(db, konya)).serviceRequests[0].charges ?? [];
      const removed = await removeServiceCharge(db, konya, { id: "r1", lineId: line.id }, T1);
      if (!removed.ok) throw new Error(removed.error);
      const done = await serviceRequestAct(db, konya, { id: "r1", action: "status", status: "done" }, T1);
      if (!done.ok) throw new Error(done.error);
      expect(done.request).toMatchObject({ status: "done", work: { coverage: "paid" } });
      expect(done.request.approvals ?? []).toEqual([]);
    });
  });

  it("müşteri (üye kendi talebinde, üye olmayan talep no + son 4 hane) onaylar; servis tamamlar", async () => {
    await withPaidJob(async (db) => {
      const sent = await sendServiceApproval(db, konya, { id: "r1" }, T1);
      if (!sent.ok) throw new Error(sent.error);
      const approvalId = sent.request.approvals![0].id;
      // Yanlis son 4 hane ya da baska uye: 404.
      expect(await decideServiceApprovalAsCustomer(db, null, { code: "srv-2026-0001", last4: "0000", approvalId, decision: "approved" }, T2)).toMatchObject({ ok: false, status: 404 });
      expect(await decideServiceApprovalAsCustomer(db, "u-baska", { code: "SRV-2026-0001", approvalId, decision: "approved" }, T2)).toMatchObject({ ok: false, status: 404 });
      expect(await decideServiceApprovalAsCustomer(db, null, { code: "SRV-2026-0001", last4: "2233", approvalId: "eski", decision: "approved" }, T2)).toMatchObject({
        ok: false,
        status: 400,
      });
      const decided = await decideServiceApprovalAsCustomer(db, null, { code: "srv-2026-0001", last4: "5566", approvalId, decision: "approved" }, T2, "5.6.7.8");
      if (!decided.ok) throw new Error(decided.error);
      expect(decided.request).toMatchObject({ status: "in-progress", approval: { id: approvalId, decision: "approved", channel: "site", pending: false, total: 750 } });
      expect(JSON.stringify(decided.request)).not.toContain("600");
      const [member] = await memberServiceRequests(db, "u1");
      expect(member.approval?.decision).toBe("approved");
      const done = await serviceRequestAct(db, konya, { id: "r1", action: "status", status: "done" }, T2);
      expect(done.ok && done.request.status).toBe("done");
    });
  });

  it("servis müşteri adına reddeder; ret sonrası onarmadan kapatır: İptal, neden müşteride; tablo kuralları", async () => {
    await withPaidJob(async (db, client) => {
      const sent = await sendServiceApproval(db, konya, { id: "r1" }, T1);
      if (!sent.ok) throw new Error(sent.error);
      const approvalId = sent.request.approvals![0].id;
      expect(await decideServiceApprovalForCustomer(db, konya, { id: "r1", approvalId, decision: "rejected" }, T2)).toMatchObject({
        ok: false,
        error: "Müşterinin kararını nasıl bildirdiğini seçin.",
      });
      expect(await closeServiceUnrepaired(db, konya, { id: "r1" }, T2)).toMatchObject({ ok: false, status: 400 });
      const rejected = await decideServiceApprovalForCustomer(db, konya, { id: "r1", approvalId, decision: "rejected", channel: "phone" }, T2);
      if (!rejected.ok) throw new Error(rejected.error);
      expect(rejected.request.status).toBe("inspecting");
      expect(rejected.request.approvals![0]).toMatchObject({ decision: "rejected", decidedBy: "Konya Servis · Usta", channel: "phone" });
      expect(rejected.request.events?.at(-1)).toMatchObject({ action: "price-rejected", note: "Müşteri adına: telefonla" });

      const closed = await closeServiceUnrepaired(db, konya, { id: "r1" }, T2);
      if (!closed.ok) throw new Error(closed.error);
      expect(closed.request.status).toBe("cancelled");
      const [member] = await memberServiceRequests(db, "u1");
      expect(member).toMatchObject({ status: "cancelled", closedReason: "Müşteri ücreti reddetti; makine onarılmadan iade edildi." });
      // Reddedilen liste kayitta kalir; servis panelinde okunur.
      expect((await readServicePanel(db, konya)).serviceRequests[0].approvals?.map((a) => a.decision)).toEqual(["rejected"]);
      // Tablo: karar yarim yazilamaz; yeni durum ve olaylar kabul edilir.
      expect((await expectFailure(client, `UPDATE service_request_approvals SET decided_by = NULL WHERE id = '${approvalId}'`)).code).toBe("23514");
      expect((await expectFailure(client, `UPDATE service_request_approvals SET channel = 'faks' WHERE id = '${approvalId}'`)).code).toBe("23514");
      await client.query("UPDATE service_requests SET status = 'price-pending' WHERE id = 'r1'");
    });
  });
});
