import { and, eq, ne } from "drizzle-orm";
import { installationDraftError, kmPriceError, operationDraftError, OPERATION_NAME_MAX } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { changedFields, writeAudit, type Actor, type AuditDb } from "./audit";
import { checkRow, fail, isFailure, newId, saved, text, unchanged, type PanelResult, type Saved } from "./panel";
import { readServicePrices } from "./read";
import * as s from "./schema";

/**
 * PANEL › TEKNIK SERVIS › FIYAT LISTELERI SUNUCUDA (veritabani modu;
 * KARARLAR K-146, K-150; kurallar packages/data › service-prices.ts)
 *
 * Iscilik islemleri (ekle, duzenle, sil), modele gore kurulum fiyati ve km
 * ucreti. Ekran acildiktan sonra degismis kayit kaydedilmez (409); her
 * degisiklik islem kaydina yazilir. Tutarlar TL, KDV dahil.
 */

type Input = Record<string, unknown>;
const notFound = tr.panel.recordNotFound;
const stale = tr.panel.staleRecord;
const OPERATION_FIELDS = ["name", "customerPrice", "servicePay", "active"] as const;
const number = (value: unknown) => (typeof value === "number" ? value : Number.NaN);

/** Panelin verisi: son degisiklik anlariyla. */
export const readServicePricesPanel = (db: AuditDb) => readServicePrices(db, true);

/** Islem: {name, customerPrice, servicePay, active} (+ id, updatedAt duzenlemede). */
export async function adminSaveServiceOperation(db: AuditDb, actor: Actor, input: Input, at: Date): Promise<PanelResult<{ id: string } & Saved>> {
  if (typeof input.active !== "boolean") return fail(400, tr.panel.invalidRequest);
  const draft = { name: text(input.name, OPERATION_NAME_MAX + 10), customerPrice: number(input.customerPrice), servicePay: number(input.servicePay), active: input.active };
  const isNew = input.id === undefined || input.id === null || input.id === "";
  let row: typeof s.serviceOperations.$inferSelect | undefined;
  if (!isNew) {
    const id = text(input.id, 100);
    const [found] = id ? await db.select().from(s.serviceOperations).where(eq(s.serviceOperations.id, id)).for("update") : [];
    const checked = checkRow(found, input, notFound, stale);
    if (isFailure(checked)) return checked;
    row = checked;
  }
  const id = row?.id ?? newId("islem");
  const others = await db.select({ name: s.serviceOperations.name }).from(s.serviceOperations).where(ne(s.serviceOperations.id, id));
  const problem = operationDraftError(draft, others);
  if (problem) return fail(400, problem);
  const next = { ...draft, name: draft.name.trim() };
  const changes = row ? changedFields(row, { ...row, ...next }, OPERATION_FIELDS) : Object.fromEntries(OPERATION_FIELDS.map((k) => [k, next[k]]));
  if (row && !Object.keys(changes).length) return { ...unchanged(row), id };
  if (row) await db.update(s.serviceOperations).set({ ...next, updatedAt: at }).where(eq(s.serviceOperations.id, id));
  else await db.insert(s.serviceOperations).values({ id, ...next, createdAt: at, updatedAt: at });
  await writeAudit(db, actor, { action: row ? "update" : "create", entityType: "service_operations", entityId: id, entityLabel: next.name, changes }, at);
  return { ...saved(at), id };
}

/** {id, updatedAt} */
export async function adminDeleteServiceOperation(db: AuditDb, actor: Actor, input: Input, at: Date): Promise<PanelResult> {
  const id = text(input.id, 100);
  const [found] = id ? await db.select().from(s.serviceOperations).where(eq(s.serviceOperations.id, id)).for("update") : [];
  const row = checkRow(found, input, notFound, stale);
  if (isFailure(row)) return row;
  await db.delete(s.serviceOperations).where(eq(s.serviceOperations.id, row.id));
  await writeAudit(
    db,
    actor,
    { action: "delete", entityType: "service_operations", entityId: row.id, entityLabel: row.name, changes: { name: row.name, customerPrice: row.customerPrice, servicePay: row.servicePay } },
    at,
  );
  return { ok: true };
}

/** Kurulum: {productId, customerPrice, servicePay} (+ updatedAt kayitliysa). */
export async function adminSaveInstallationPrice(db: AuditDb, actor: Actor, input: Input, at: Date): Promise<PanelResult<{ id: string } & Saved>> {
  const productId = text(input.productId, 100);
  const [product] = productId ? await db.select({ id: s.products.id, name: s.products.name }).from(s.products).where(eq(s.products.id, productId)) : [];
  if (!product) return fail(404, notFound);
  const draft = { customerPrice: number(input.customerPrice), servicePay: number(input.servicePay) };
  const problem = installationDraftError(draft);
  if (problem) return fail(400, problem);
  const [found] = await db.select().from(s.installationPrices).where(eq(s.installationPrices.productId, productId)).for("update");
  if (found) {
    const checked = checkRow(found, input, notFound, stale);
    if (isFailure(checked)) return checked;
  }
  const changes = found ? changedFields(found, { ...found, ...draft }, ["customerPrice", "servicePay"]) : { customerPrice: [null, draft.customerPrice], servicePay: [null, draft.servicePay] };
  if (found && !Object.keys(changes).length) return { ...unchanged(found), id: productId };
  if (found) await db.update(s.installationPrices).set({ ...draft, updatedAt: at }).where(eq(s.installationPrices.productId, productId));
  else await db.insert(s.installationPrices).values({ productId, ...draft, updatedAt: at });
  await writeAudit(db, actor, { action: found ? "update" : "create", entityType: "installation_prices", entityId: productId, entityLabel: product.name, changes }, at);
  return { ...saved(at), id: productId };
}

/** Km ucreti: {price} (+ updatedAt kayitliysa). */
export async function adminSaveKmPrice(db: AuditDb, actor: Actor, input: Input, at: Date): Promise<PanelResult<{ id: string } & Saved>> {
  const price = number(input.price);
  const problem = kmPriceError(price);
  if (problem) return fail(400, problem);
  const [found] = await db.select().from(s.serviceRates).where(and(eq(s.serviceRates.key, "km"))).for("update");
  if (found) {
    const checked = checkRow(found, input, notFound, stale);
    if (isFailure(checked)) return checked;
    if (found.price === price) return { ...unchanged(found), id: "km" };
    await db.update(s.serviceRates).set({ price, updatedAt: at }).where(eq(s.serviceRates.key, "km"));
  } else {
    await db.insert(s.serviceRates).values({ key: "km", price, updatedAt: at });
  }
  await writeAudit(db, actor, { action: "update", entityType: "service_rates", entityId: "km", entityLabel: "Km ücreti", changes: { price: [found?.price ?? null, price] } }, at);
  return { ...saved(at), id: "km" };
}
