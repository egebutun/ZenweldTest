import { afterAll, describe, expect, it } from "vitest";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { PoolClient } from "pg";
import { tr } from "@zenweld/i18n";
import {
  adminDeleteServiceOperation,
  adminSaveInstallationPrice,
  adminSaveKmPrice,
  adminSaveServiceOperation,
  readServicePricesPanel,
  type Actor,
} from "../../packages/db/src";
import * as schema from "../../packages/db/src/schema";
import { category, closePool, group, inTransaction, product } from "./ortak";

/*
 * SERVIS FIYAT LISTELERI SUNUCUDA (packages/db/src/admin-prices.ts;
 * KARARLAR K-146, K-150). Her test kendi isleminde calisir ve geri alinir.
 */

afterAll(closePool);

type Db = NodePgDatabase<typeof schema>;
const admin: Actor = { id: "u-yonetici-fiyat", name: "Yönetici Bir" };
const T1 = new Date("2026-12-01T10:00:00.000Z");
const T2 = new Date("2026-12-01T11:00:00.000Z");

async function withPrices(run: (db: Db, client: PoolClient) => Promise<void>) {
  await inTransaction(async (client) => {
    await group(client);
    await category(client);
    await product(client, "m1", "ZW-M1");
    await run(drizzle(client, { schema }), client);
  });
}

const audit = async (client: PoolClient) =>
  (await client.query("SELECT action, entity_type, entity_label FROM audit_log WHERE actor_user_id = $1 ORDER BY id", [admin.id])).rows;

describe("işçilik işlemleri", () => {
  it("eklenir, düzenlenir (ekran eskiyse kaydedilmez), silinir; aynı ad iki kez olmaz; işlem kaydına yazılır", async () => {
    await withPrices(async (db, client) => {
      const added = await adminSaveServiceOperation(db, admin, { name: " Arıza tespiti ", customerPrice: 750, servicePay: 600, active: true }, T1);
      if (!added.ok) throw new Error(added.error);
      expect(await adminSaveServiceOperation(db, admin, { name: "ARIZA TESPİTİ", customerPrice: 1, servicePay: 1, active: true }, T1)).toMatchObject({
        ok: false,
        error: "Bu adla bir işlem var.",
      });
      expect(await adminSaveServiceOperation(db, admin, { name: "Bakım", customerPrice: -1, servicePay: 1, active: true }, T1)).toMatchObject({ ok: false, status: 400 });
      const edited = await adminSaveServiceOperation(db, admin, { id: added.id, updatedAt: T1.toISOString(), name: "Arıza tespiti", customerPrice: 800, servicePay: 600, active: false }, T2);
      expect(edited.ok).toBe(true);
      expect(await adminSaveServiceOperation(db, admin, { id: added.id, updatedAt: T1.toISOString(), name: "Arıza tespiti", customerPrice: 900, servicePay: 600, active: false }, T2)).toEqual({
        ok: false,
        status: 409,
        error: tr.panel.staleRecord,
      });
      const prices = await readServicePricesPanel(db);
      expect(prices.operations).toEqual([{ id: added.id, name: "Arıza tespiti", customerPrice: 800, servicePay: 600, active: false, updatedAt: T2.toISOString() }]);
      expect(await adminDeleteServiceOperation(db, admin, { id: added.id, updatedAt: T2.toISOString() }, T2)).toEqual({ ok: true });
      expect((await readServicePricesPanel(db)).operations).toEqual([]);
      expect((await audit(client)).map((r) => [r.action, r.entity_type, r.entity_label])).toEqual([
        ["create", "service_operations", "Arıza tespiti"],
        ["update", "service_operations", "Arıza tespiti"],
        ["delete", "service_operations", "Arıza tespiti"],
      ]);
    });
  });
});

describe("kurulum ve km", () => {
  it("modelin kurulum fiyatı eklenir ve güncellenir; olmayan model 404; km ücreti yazılır", async () => {
    await withPrices(async (db, client) => {
      expect(await adminSaveInstallationPrice(db, admin, { productId: "yok", customerPrice: 1, servicePay: 1 }, T1)).toMatchObject({ ok: false, status: 404 });
      expect((await adminSaveInstallationPrice(db, admin, { productId: "m1", customerPrice: 2000, servicePay: 1600 }, T1)).ok).toBe(true);
      expect(await adminSaveInstallationPrice(db, admin, { productId: "m1", customerPrice: 2500, servicePay: 1600, updatedAt: "2020-01-01T00:00:00.000Z" }, T2)).toMatchObject({ status: 409 });
      expect((await adminSaveInstallationPrice(db, admin, { productId: "m1", customerPrice: 2500, servicePay: 1600, updatedAt: T1.toISOString() }, T2)).ok).toBe(true);
      expect(await adminSaveKmPrice(db, admin, { price: -2 }, T1)).toMatchObject({ ok: false, status: 400 });
      expect((await adminSaveKmPrice(db, admin, { price: 17.5 }, T1)).ok).toBe(true);
      const prices = await readServicePricesPanel(db);
      expect(prices.installations).toEqual([{ productId: "m1", customerPrice: 2500, servicePay: 1600, updatedAt: T2.toISOString() }]);
      expect(prices.kmPrice).toBe(17.5);
      expect((await audit(client)).map((r) => r.entity_type)).toEqual(["installation_prices", "installation_prices", "service_rates"]);
    });
  });
});
