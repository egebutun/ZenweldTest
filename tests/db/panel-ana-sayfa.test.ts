import { afterAll, describe, expect, it } from "vitest";
import { drizzle } from "drizzle-orm/node-postgres";
import { readDashboardPanel, readServiceDashboard } from "../../packages/db/src";
import * as schema from "../../packages/db/src/schema";
import { category, closePool, group, inTransaction, product, user } from "./ortak";

/*
 * PANEL ANA SAYFASI SUNUCUDA (packages/db/src/admin-dashboard.ts; K-99,
 * K-157): Ana site sekmesinin verisi (once suresi dolan havale siparisleri
 * iptal edilir; uyelerin sifre ozeti ve adresleri gonderilmez; form
 * kayitlarindan yalnizca durum) ve Teknik Servis sekmesinin verisi. Test
 * kendi isleminde calisir ve geri alinir.
 */

afterAll(closePool);

describe("panel ana sayfası", () => {
  it("Ana site: özet verisi okunur; süresi dolan havale iptal edilir; şifre özeti gönderilmez", async () => {
    await inTransaction(async (client) => {
      await user(client, "ana-u1", "ana-u1@ornek.com");
      await client.query(
        `INSERT INTO orders (id, code, user_id, status, customer_name, email, phone, shipping_address, invoice,
                             subtotal, vat, shipping, total, payment_method, due_at, terms_accepted_at, created_at, updated_at)
         VALUES ('ana-o1', 'SIP-ANA-1', 'ana-u1', 'awaiting_payment', 'Ad', 'a@ornek.com', '0555', '{}', '{}', 0, 0, 0, 100,
                 'transfer', '2026-03-01T00:00:00Z', now(), '2026-02-27T09:00:00Z', '2026-02-27T09:00:00Z')`,
      );
      await client.query("INSERT INTO order_status_history (order_id, seq, status, at) VALUES ('ana-o1', 0, 'awaiting_payment', '2026-02-27T09:00:00Z')");
      const data = await readDashboardPanel(drizzle(client, { schema }), new Date("2026-03-05T09:00:00Z"));

      expect(Object.keys(data).sort()).toEqual(
        [
          "categories",
          "categoryGroups",
          "dealerApplications",
          "dealerStock",
          "dealers",
          "events",
          "news",
          "orders",
          "products",
          "quotes",
          "retailerStock",
          "retailers",
          "returnRequests",
          "reviews",
          "settings",
          "supportMessages",
          "users",
        ].sort(),
      );
      expect(data.orders?.find((o) => o.id === "ana-o1")?.status).toBe("cancelled");
      expect(data.users?.find((u) => u.id === "ana-u1")).toMatchObject({ email: "ana-u1@ornek.com", passwordHash: "" });
      expect(data.users?.every((u) => u.passwordHash === "")).toBe(true);
      expect(data).not.toHaveProperty("addresses");
      // Form kayitlarindan yalnizca "islem bekleyen" sayisi icin gereken alanlar.
      expect(Object.keys(data.reviews[0] ?? { approved: true })).toEqual(["approved"]);
      expect(data.supportMessages.every((m) => Object.keys(m).join() === "status")).toBe(true);
    });
  });

  it("Teknik Servis: talepler olayları, parçaları, ücretleri ve onaylarıyla; garanti ve seri numarasından yalnızca hesapta kullanılan alanlar", async () => {
    await inTransaction(async (client) => {
      await group(client);
      await category(client);
      await product(client, "m1", "ZW-M1");
      await client.query(
        "INSERT INTO dealers (id, name, city, district, address, phone, lat, lng, badges, working_hours, active) VALUES ('ana-d1', 'Konya Servis', 'Konya', 'Selçuklu', 'Adres', '0332', 37.9, 32.5, '{yetkili-servis}', '', true)",
      );
      await client.query(
        `INSERT INTO service_requests (id, code, status, service_dealer_id, product_id, product_name, reasons, complaint, serial_number,
                                       company_name, address, city, district, email, phone, contact_name, contact_gsm, created_at, updated_at,
                                       work_technician, work_labor_minutes, work_coverage)
         VALUES ('ana-r1', 'SRV-ANA-1', 'done', 'ana-d1', 'm1', 'Ürün m1', '{onarim}', 'Ekran yanmıyor', 'ZW-ANA-1',
                 'Firma', 'Adres', 'Konya', 'Selçuklu', 'gizli@ornek.com', '0555', 'Yetkili', '0532', '2026-11-02T09:00:00Z', '2026-11-03T09:00:00Z',
                 'Okan', 90, 'paid')`,
      );
      await client.query(
        `INSERT INTO service_request_events (request_id, at, actor, action, status, point) VALUES
         ('ana-r1', '2026-11-02T10:00:00Z', 'Sistem', 'assigned', 'assigned', 'ana-d1'),
         ('ana-r1', '2026-11-02T11:00:00Z', 'Konya Servis · Usta', 'accepted', 'accepted', 'ana-d1'),
         ('ana-r1', '2026-11-03T09:00:00Z', 'Konya Servis · Usta', 'status', 'done', 'ana-d1')`,
      );
      await client.query(
        "INSERT INTO service_request_parts (id, request_id, code, name, unit_price, quantity, reason, at, actor) VALUES ('ana-l1', 'ana-r1', 'YP-1', 'Dijital panel', 1000, 2, 'darbe', '2026-11-02T12:00:00Z', 'x')",
      );
      await client.query(
        "INSERT INTO service_request_charges (id, request_id, kind, name, customer_unit, service_unit, quantity, at, actor) VALUES ('ana-c1', 'ana-r1', 'operation', 'Arıza tespiti', 750, 600, 1, '2026-11-02T12:00:00Z', 'x')",
      );
      await client.query(
        `INSERT INTO service_request_approvals (id, request_id, sent_at, sent_by, lines, total, decision, decided_at, decided_by, channel)
         VALUES ('ana-a1', 'ana-r1', '2026-11-02T13:00:00Z', 'x', '[]', 2750, 'approved', '2026-11-02T15:00:00Z', 'Müşteri', 'site')`,
      );
      await client.query(
        `INSERT INTO warranties (id, serial_number, owner_name, email, phone, city, postal_code, address, seller_tax_number, registered_at, expires_at, extended, check_status, checked_at)
         VALUES ('ana-w1', 'ZW-ANA-1', 'Sahip', 'sahip@ornek.com', '0555', 'Konya', '42000', 'Adres', '', '2026-11-01T09:00:00Z', '2028-11-01', false, 'approved', '2026-11-02T09:00:00Z')`,
      );
      await client.query(
        "INSERT INTO machine_serials (id, serial_number, sap_item_code, product_id, buyer_kind, created_at) VALUES ('ana-s1', 'ZW-ANA-1', 'ZWM1', 'm1', 'dealer', now())",
      );

      const data = await readServiceDashboard(drizzle(client, { schema }));
      expect(Object.keys(data).sort()).toEqual(["dealers", "machineSerials", "serviceRequests", "warranties"]);
      expect(data.serviceRequests.find((r) => r.id === "ana-r1")).toMatchObject({
        work: { technician: "Okan", laborMinutes: 90, coverage: "paid" },
        parts: [{ code: "YP-1", quantity: 2, reason: "darbe" }],
        charges: [{ kind: "operation", customerUnit: 750, serviceUnit: 600 }],
        approvals: [{ decision: "approved", total: 2750 }],
      });
      expect(data.warranties.find((w) => w.checkedAt === "2026-11-02T09:00:00.000Z")).toEqual({
        registeredAt: "2026-11-01T09:00:00.000Z",
        check: "approved",
        checkedAt: "2026-11-02T09:00:00.000Z",
      });
      expect(data.machineSerials).toContainEqual({ productId: "m1" });
      expect(data.dealers).toContainEqual({ id: "ana-d1", name: "Konya Servis" });
      // Garanti kaydinin ve seri numarasinin kisisel alanlari okunmaz.
      expect(JSON.stringify([data.warranties, data.machineSerials, data.dealers])).not.toContain("sahip@ornek.com");
    });
  });
});
