import { and, eq, sql } from "drizzle-orm";
import {
  PART_NOTE_MAX,
  importRowsError,
  partCodeKey,
  type SparePartImportRow,
  isPartChangeReason,
  partLine,
  partLineError,
  removeLineError,
  serviceActor,
  type ServiceRequest,
  type ServiceSessionAccount,
} from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { writeAudit, type Actor, type AuditDb } from "./audit";
import { fail, newId, text, type PanelResult } from "./panel";
import { readSchematics, readServiceRequests, readSpareParts } from "./read";
import { accountPoint, readServicePoints } from "./service-flow";
import * as s from "./schema";

/**
 * MALIYET LISTESI VE PARCA DEGISIM KAYDI SUNUCUDA (veritabani modu;
 * KARARLAR K-140, K-141, K-147; kurallar packages/data › spare-parts.ts)
 *
 * Servis yalnizca kendisine atanmis ve ustlendigi talebe parca ekler ya da
 * satir siler. Talep kilitlenir; satir ve islem kaydi yazilir. Parcanin
 * kodu, adi ve o anki fiyati satira kopyalanir.
 */

type PartResult = PanelResult<{ request: ServiceRequest }>;

/** Ayni anda gelen iki yukleme sirayla yapilir (veritabani kilidi). */
const serialize = (db: AuditDb, name: string) => db.execute(sql`select pg_advisory_xact_lock(hashtext(${name}))`);

async function lockRequest(db: AuditDb, id: string): Promise<ServiceRequest | undefined> {
  const [row] = id ? await db.select({ id: s.serviceRequests.id }).from(s.serviceRequests).where(eq(s.serviceRequests.id, id)).for("update") : [];
  if (!row) return undefined;
  const [request] = await readServiceRequests(db, eq(s.serviceRequests.id, id));
  return request;
}

async function actorOf(db: AuditDb, account: ServiceSessionAccount, point: string): Promise<string> {
  const me = (await readServicePoints(db)).find((p) => p.id === point) ?? { name: account.serviceName };
  return serviceActor(me, account.contactName);
}

/** {id, partId, quantity, reason, note} */
export async function addServicePart(db: AuditDb, account: ServiceSessionAccount, input: Record<string, unknown>, at: Date, ip?: string): Promise<PartResult> {
  const point = accountPoint(account);
  const current = await lockRequest(db, text(input.id, 100));
  if (!current || !point) return fail(404, tr.panel.recordNotFound);
  const partId = text(input.partId, 100);
  const [part] = partId ? (await readSpareParts(db)).filter((p) => p.id === partId) : [];
  const quantity = typeof input.quantity === "number" ? input.quantity : Number(input.quantity);
  const note = text(input.note, PART_NOTE_MAX + 50);
  const problem = partLineError(current, part, { quantity, reason: input.reason, note }, point);
  if (problem || !part || !isPartChangeReason(input.reason)) return fail(400, problem ?? tr.panel.invalidRequest);
  const actor = await actorOf(db, account, point);
  const line = partLine(part, { partId, quantity, reason: input.reason, note }, actor, at, newId("srp"));
  await db.insert(s.serviceRequestParts).values({
    id: line.id,
    requestId: current.id,
    partId: part.id,
    code: line.code,
    name: line.name,
    unitPrice: line.unitPrice,
    quantity: line.quantity,
    reason: line.reason,
    note: line.note ?? null,
    at,
    actor,
  });
  await db.update(s.serviceRequests).set({ updatedAt: at }).where(eq(s.serviceRequests.id, current.id));
  await writeAudit(
    db,
    { id: account.id, name: actor, ip },
    { action: "create", entityType: "service_request_parts", entityId: line.id, entityLabel: current.code, changes: { code: [null, line.code], quantity: [null, line.quantity], reason: [null, line.reason] } },
    at,
  );
  const [request] = await readServiceRequests(db, eq(s.serviceRequests.id, current.id));
  return { ok: true, request };
}

/** {id, lineId} */
export async function removeServicePart(db: AuditDb, account: ServiceSessionAccount, input: Record<string, unknown>, at: Date, ip?: string): Promise<PartResult> {
  const point = accountPoint(account);
  const current = await lockRequest(db, text(input.id, 100));
  if (!current || !point) return fail(404, tr.panel.recordNotFound);
  const lineId = text(input.lineId, 100);
  const problem = removeLineError(current, lineId, point);
  if (problem) return fail(400, problem);
  const line = current.parts!.find((l) => l.id === lineId)!;
  await db.delete(s.serviceRequestParts).where(and(eq(s.serviceRequestParts.id, lineId), eq(s.serviceRequestParts.requestId, current.id)));
  await db.update(s.serviceRequests).set({ updatedAt: at }).where(eq(s.serviceRequests.id, current.id));
  const actor = await actorOf(db, account, point);
  await writeAudit(
    db,
    { id: account.id, name: actor, ip },
    { action: "delete", entityType: "service_request_parts", entityId: lineId, entityLabel: current.code, changes: { code: [line.code, null], quantity: [line.quantity, null] } },
    at,
  );
  const [request] = await readServiceRequests(db, eq(s.serviceRequests.id, current.id));
  return { ok: true, request };
}

/** Panel › Yedek Parca ve Semalar: butun parcalar ve semalar (salt okunur; Excel yuklemesi sonra). */
export async function readSparePartsPanel(db: AuditDb) {
  return { spareParts: await readSpareParts(db), schematics: await readSchematics(db) };
}

/**
 * Panel › Yedek Parca ve Semalar › Excel'le yukleme: {rows: [{code, name,
 * price, productIds}]}. Tarayici dosyayi okur; sunucu satirlari yeniden
 * denetler. Parca koduyla eslesir (buyuk/kucuk harf duyarsiz): yeni kod
 * eklenir, var olanin adi, fiyati ve modelleri guncellenir; dosyada olmayan
 * parca silinmez. Hata varsa hicbir satir yazilmaz.
 */
export async function adminImportSpareParts(
  db: AuditDb,
  actor: Actor,
  input: Record<string, unknown>,
  at: Date,
): Promise<PanelResult<{ added: number; updated: number; unchanged: number }>> {
  const rows = Array.isArray(input.rows) ? input.rows : [];
  const productIds = new Set((await db.select({ id: s.products.id }).from(s.products)).map((p) => p.id));
  const problem = importRowsError(rows, productIds);
  if (problem) return fail(400, problem);
  await serialize(db, "service.spare-parts");
  const existing = await readSpareParts(db);
  const counts = { added: 0, updated: 0, unchanged: 0 };
  for (const raw of rows as SparePartImportRow[]) {
    const row = { code: raw.code.trim(), name: raw.name.trim(), price: raw.price, productIds: [...new Set(raw.productIds)].sort() };
    const found = existing.find((p) => partCodeKey(p.code) === partCodeKey(row.code));
    if (found && found.name === row.name && found.price === row.price && found.productIds.join() === row.productIds.join()) {
      counts.unchanged++;
      continue;
    }
    const id = found?.id ?? newId("yp");
    if (found) {
      await db.update(s.spareParts).set({ code: row.code, name: row.name, price: row.price, updatedAt: at }).where(eq(s.spareParts.id, id));
      await db.delete(s.sparePartModels).where(eq(s.sparePartModels.partId, id));
      counts.updated++;
    } else {
      await db.insert(s.spareParts).values({ id, code: row.code, name: row.name, price: row.price, createdAt: at, updatedAt: at });
      counts.added++;
    }
    await db.insert(s.sparePartModels).values(row.productIds.map((productId) => ({ partId: id, productId })));
  }
  await writeAudit(
    db,
    actor,
    { action: "update", entityType: "spare_parts", entityId: "excel", entityLabel: "Excel yüklemesi", changes: { eklenen: counts.added, guncellenen: counts.updated, degismeyen: counts.unchanged } },
    at,
  );
  return { ok: true, ...counts };
}
