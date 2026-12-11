import { afterAll, describe, expect, it, vi } from "vitest";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { PAYMENT_EXPIRED_NOTE } from "@zenweld/data";
import { loadDashboardPanel } from "../../packages/db/src";
import * as schema from "../../packages/db/src/schema";
import { closePool, testDatabaseUrl, user } from "./ortak";

/*
 * PANEL ANA SAYFASI SITEDEKI GIBI (packages/db/src/admin-dashboard.ts ›
 * loadDashboardPanel; kod incelemesi 3.3). Oteki testler kendi islemlerinde
 * calisip geri alindigi icin sayfanin islem acip acmadigini goremez. Burada
 * test isleminin disinda, gercek bir havuzla calisilir: iptalden sonraki
 * okuma hata verirse iptal de geri alinir (yarim kayit kalmaz).
 */
let failRead = false;
vi.mock("../../packages/db/src/admin-network", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../packages/db/src/admin-network")>();
  return {
    ...real,
    readRetailersPanel: vi.fn(async (...args: Parameters<typeof real.readRetailersPanel>) => {
      if (failRead) throw new Error("deneme: okuma yarida kaldi");
      return real.readRetailersPanel(...args);
    }),
  };
});

afterAll(closePool);

describe("panel ana sayfası işlemin dışında (sitedeki gibi)", () => {
  it("okuma yarıda kalırsa havale iptali de geri alınır; sonraki açılışta üç parça birlikte yazılır", async () => {
    const pool = new Pool({ connectionString: testDatabaseUrl(), max: 2 });
    const db = drizzle(pool, { schema });
    const p = `adi${Date.now()}`;
    const order = `${p}-o`;
    const row = async () => ({
      status: (await pool.query("SELECT status FROM orders WHERE id = $1", [order])).rows[0]?.status,
      history: (await pool.query("SELECT status, note FROM order_status_history WHERE order_id = $1 ORDER BY seq", [order])).rows,
      released: (await pool.query("SELECT released_at FROM coupon_redemptions WHERE order_id = $1", [order])).rows[0]?.released_at,
    });
    try {
      const client = await pool.connect();
      try {
        await user(client, `${p}-u`, `${p}@ornek.com`);
      } finally {
        client.release();
      }
      await pool.query(
        `INSERT INTO orders (id, code, user_id, status, customer_name, email, phone, shipping_address, invoice,
                             subtotal, vat, shipping, total, payment_method, due_at, terms_accepted_at)
         VALUES ($1, $2, $3, 'awaiting_payment', 'Ad', 'a@ornek.com', '0555', '{}', '{}', 0, 0, 0, 100, 'transfer', '2026-03-01T00:00:00Z', now())`,
        [order, `SIP-${p}`, `${p}-u`],
      );
      await pool.query("INSERT INTO order_status_history (order_id, seq, status, at) VALUES ($1, 0, 'awaiting_payment', now())", [order]);
      await pool.query("INSERT INTO coupons (id, code, discount_type, discount_value) VALUES ($1, $2, 'amount', 10)", [`${p}-k`, p.toUpperCase()]);
      await pool.query(
        "INSERT INTO coupon_redemptions (coupon_id, coupon_code, user_id, order_id, discount_amount, created_at) VALUES ($1, $2, $3, $4, 10, now())",
        [`${p}-k`, p.toUpperCase(), `${p}-u`, order],
      );
      const at = new Date("2026-03-05T09:00:00Z");

      failRead = true;
      await expect(loadDashboardPanel(db, at)).rejects.toThrow("okuma yarida kaldi");
      expect(await row()).toEqual({ status: "awaiting_payment", history: [{ status: "awaiting_payment", note: null }], released: null });

      failRead = false;
      const data = await loadDashboardPanel(db, at);
      expect(data.orders?.find((o) => o.id === order)?.status).toBe("cancelled");
      expect(await row()).toEqual({
        status: "cancelled",
        history: [
          { status: "awaiting_payment", note: null },
          { status: "cancelled", note: PAYMENT_EXPIRED_NOTE },
        ],
        released: at,
      });
    } finally {
      failRead = false;
      await pool.query("DELETE FROM coupon_redemptions WHERE order_id = $1", [order]);
      await pool.query("DELETE FROM coupons WHERE id = $1", [`${p}-k`]);
      await pool.query("DELETE FROM orders WHERE id = $1", [order]);
      await pool.query("DELETE FROM users WHERE id = $1", [`${p}-u`]);
      await pool.end();
    }
  });
});
