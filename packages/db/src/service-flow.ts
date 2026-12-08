import { and, eq, inArray, ne, notInArray, sql } from "drizzle-orm";
import {
  accountPoint,
  CENTER_POINT,
  SERVICE_FLOW_ERRORS,
  normalizeSerial,
  reopensRequest,
  adminActor,
  adminServiceActionError,
  applyAdminServiceAction,
  applyServiceAction,
  completionError,
  matchesStatusQuery,
  memberServiceRequest,
  pointOf,
  seesInvoice,
  serviceActionError,
  serviceActor,
  servicePoints,
  serviceView,
  serviceWarrantyView,
  type AdminServiceAction,
  type MemberServiceRequest,
  type ServiceAction,
  type ServicePoint,
  type ServiceRequest,
  type ServiceRequestEvent,
  type Schematic,
  type ServiceSessionAccount,
  type SparePart,
  type WarrantyRecord,
  type ZenweldDatabase,
} from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { changedFields, writeAudit, type Actor, type AuditDb } from "./audit";
import { checkRow, fail, isFailure, saved, text, type PanelResult } from "./panel";
import { readDealers, readSchematics, readServicePrices, readServiceRequests, readSpareParts, readWarranties, serviceAccountRecord } from "./read";
import * as s from "./schema";
import { single } from "./rows";
import { fill } from "@zenweld/utils";
import { lockName } from "./lock";

/**
 * SERVIS TALEBININ AKISI SUNUCUDA (veritabani modu; 3. asama; KARARLAR
 * K-134, K-143; kurallar packages/data › service-flow.ts)
 *
 * - Servis noktalari: yayindaki yetkili servisler ve merkez servis.
 * - Servisin islemi (teknik servis paneli) ve yoneticinin islemi (panel)
 *   kaydi kilitler, ortak kurali uygular, talebi ve degisiklik kaydini
 *   (service_request_events) yazar, islem kaydina (audit_log) duser.
 * - Talep baska bir noktaya atandiysa o noktanin e-posta adresleri doner
 *   (cagiran "yeni talebiniz var" e-postasini gonderir).
 * - Servise musterinin iletisim bilgileri ve faturanin baglantisi yalnizca
 *   talebi ustlendiyse gider (merkez Fatura Kontrol icin her faturayi acar).
 */

type Request = ServiceRequest;

/**
 * Servis noktalari (atama, en yakin servis siralamasi ve gosterim). Hesaplar
 * acilis sirasiyla okunur: birden cok merkez hesabinda merkezin adresi hep
 * ilk acilan aktif hesaptan gelir (kod incelemesi 6.7).
 */
export async function readServicePoints(db: AuditDb): Promise<ServicePoint[]> {
  const [dealers, accounts] = [await readDealers(db), await db.select().from(s.serviceAccounts).orderBy(s.serviceAccounts.createdAt, s.serviceAccounts.id)];
  return servicePoints(dealers, accounts.map(serviceAccountRecord));
}

/** Noktanin aktif servis hesaplarinin e-postalari (yeni talep bildirimi). */
async function pointEmails(db: AuditDb, point: string): Promise<string[]> {
  const t = s.serviceAccounts;
  const rows = await db
    .select({ email: t.email })
    .from(t)
    .where(and(eq(t.status, "active"), point === CENTER_POINT ? eq(t.kind, "center") : eq(t.dealerId, point)));
  return [...new Set(rows.map((r) => r.email))];
}

/** Talebin yeni halini ve yeni olaylarini yazar (onceki olaylar degismez). */
export async function writeServiceRequest(db: AuditDb, before: Pick<Request, "events">, next: Request, at: Date): Promise<void> {
  await db
    .update(s.serviceRequests)
    .set({
      status: next.status,
      serviceDealerId: next.serviceCenter ? null : (next.serviceDealerId ?? null),
      serviceCenter: Boolean(next.serviceCenter),
      assignedAt: next.assignedAt ? new Date(next.assignedAt) : null,
      updatedAt: at,
    })
    .where(eq(s.serviceRequests.id, next.id));
  await insertEvents(db, next.id, (next.events ?? []).slice((before.events ?? []).length));
}

export async function insertEvents(db: AuditDb, requestId: string, events: ServiceRequestEvent[]): Promise<void> {
  if (!events.length) return;
  await db.insert(s.serviceRequestEvents).values(
    events.map((e) => ({ requestId, at: new Date(e.at), actor: e.actor, action: e.action, status: e.status, point: e.point ?? null, note: e.note ?? null })),
  );
}

export async function lockRequest(db: AuditDb, id: string): Promise<Request | undefined> {
  const [row] = id ? await db.select({ id: s.serviceRequests.id }).from(s.serviceRequests).where(eq(s.serviceRequests.id, id)).for("update") : [];
  if (!row) return undefined;
  const [request] = await readServiceRequests(db, eq(s.serviceRequests.id, id));
  return request;
}

/** Talebi yazildiktan sonra yeniden okur (yanit guncel talep olur). */
export async function rereadRequest(db: AuditDb, id: string): Promise<Request> {
  return single(await readServiceRequests(db, eq(s.serviceRequests.id, id)));
}

/** Islemi yapan: "<servis noktasi> · <yetkili kisi>" (talep gecmisi ve islem kaydi). */
export async function serviceActorOf(db: AuditDb, account: ServiceSessionAccount, point: string): Promise<string> {
  const me = (await readServicePoints(db)).find((p) => p.id === point) ?? { name: account.serviceName };
  return serviceActor(me, account.contactName);
}

/** Talebin atandigi nokta: "yeni talebiniz var" e-postasi icin adi ve hesaplarinin adresleri. */
export interface AssignedPoint {
  point: string;
  name: string;
  emails: string[];
}

/** Talep su anda atanmis noktaya bildirim (atama degistiyse; before yoksa yeni talep). */
export async function assignedPoint(db: AuditDb, next: Request, points: ServicePoint[], before?: Request): Promise<AssignedPoint | undefined> {
  const point = pointOf(next);
  const changed = next.status === "assigned" && (!before || before.status !== "assigned" || pointOf(before) !== point);
  if (!changed || !point) return undefined;
  return { point, name: points.find((p) => p.id === point)?.name ?? point, emails: await pointEmails(db, point) };
}

type ServiceActResult = PanelResult<{ request: Request; assigned?: AssignedPoint; updatedAt?: string; completed?: boolean }>;

/* ------------------------------ Servisin islemi ------------------------------ */

/** Hesabin servis noktasi: yetkili serviste bayi, merkez serviste "merkez". */

function parseServiceAction(input: Record<string, unknown>): ServiceAction | null {
  const note = text(input.note, 600);
  switch (input.action) {
    case "accept":
      return { type: "accept" };
    case "reject":
      return { type: "reject", note };
    case "cancel":
      return { type: "cancel", note };
    case "transfer":
      return { type: "transfer", note };
    case "status":
      return input.status === "inspecting" || input.status === "in-progress" || input.status === "done" ? { type: "status", status: input.status } : null;
    default:
      return null;
  }
}

/**
 * Teknik servis panelinden islem: {id, action: accept | reject | status |
 * cancel | transfer, status?, note?}. Servis yalnizca kendisine atanmis
 * talepte islem yapar.
 */
export async function serviceRequestAct(
  db: AuditDb,
  account: ServiceSessionAccount,
  input: Record<string, unknown>,
  at: Date,
  ip?: string,
): Promise<ServiceActResult> {
  const action = parseServiceAction(input);
  if (!action) return fail(400, tr.panel.invalidRequest);
  const point = accountPoint(account);
  const current = await lockRequest(db, text(input.id, 100));
  if (!current || !point) return fail(404, tr.panel.recordNotFound);
  const points = await readServicePoints(db);
  // Garanti disi is onaylanmadan tamamlanmaz (5.2; K-153); merkez yoksa devir yok.
  const problem = serviceActionError(current, action, { point }, points) ?? (action.type === "status" && action.status === "done" ? completionError(current) : null);
  if (problem) return fail(400, problem);
  const me = points.find((p) => p.id === point) ?? { name: account.serviceName };
  const by = { point, actor: serviceActor(me, account.contactName) };
  const next = applyServiceAction(current, action, by, points, at);
  await writeServiceRequest(db, current, next, at);
  await writeAudit(
    db,
    { id: account.id, name: by.actor, ip },
    { action: "update", entityType: "service_requests", entityId: current.id, entityLabel: current.code, changes: changedFields(current, next, ["status", "serviceDealerId", "serviceCenter"]) },
    at,
  );
  const request = single(await readServiceRequests(db, eq(s.serviceRequests.id, current.id)));
  return { ok: true, request, assigned: await assignedPoint(db, next, points, current) };
}

/* ------------------------------ Yoneticinin islemi ------------------------------ */

/**
 * Panelden: {id, updatedAt, action: assign | status, point?, status?, note?}
 * ya da yalnizca ic not {id, updatedAt, adminNote}. Ekran acildiktan sonra
 * talep degistiyse kaydedilmez (409).
 */
export async function adminServiceRequestAct(db: AuditDb, actor: Actor, input: Record<string, unknown>, at: Date): Promise<ServiceActResult> {
  const id = text(input.id, 100);
  const [row] = id ? await db.select().from(s.serviceRequests).where(eq(s.serviceRequests.id, id)).for("update") : [];
  const checked = checkRow(row, input, tr.panel.recordNotFound, tr.panel.staleRecord);
  if (isFailure(checked)) return checked;
  const current = single(await readServiceRequests(db, eq(s.serviceRequests.id, id)));
  if (input.action === undefined && typeof input.adminNote === "string") {
    const adminNote = text(input.adminNote, 2000) || null;
    if ((current.adminNote ?? null) === adminNote) return { ok: true, request: current, updatedAt: checked.updatedAt.toISOString() };
    await db.update(s.serviceRequests).set({ adminNote, updatedAt: at }).where(eq(s.serviceRequests.id, id));
    await writeAudit(db, actor, { action: "update", entityType: "service_requests", entityId: id, entityLabel: current.code, changes: { adminNote: [current.adminNote ?? null, adminNote] } }, at);
    return { ...saved(at), request: { ...current, adminNote: adminNote ?? undefined } };
  }
  const action: AdminServiceAction | null =
    input.action === "assign"
      ? { type: "assign", point: text(input.point, 100) }
      : input.action === "status"
        ? { type: "status", status: text(input.status, 20) as Request["status"], note: text(input.note, 600) }
        : null;
  if (!action) return fail(400, tr.panel.invalidRequest);
  const points = await readServicePoints(db);
  const problem = adminServiceActionError(current, action, points);
  if (problem) return fail(400, problem);
  // Kapanmis talep, makinenin baska acik talebi varken yeniden acilmaz (K-159).
  // Yeni talep acilisiyla ayni kilit: ayni anda gelen istekler siraya girer.
  if (reopensRequest(current, action) && current.serialNumber) {
    const serial = normalizeSerial(current.serialNumber);
    await lockName(db, `servis-seri:${serial}`);
    const [other] = await db
      .select({ code: s.serviceRequests.code })
      .from(s.serviceRequests)
      .where(and(sql`upper(${s.serviceRequests.serialNumber}) = ${serial}`, ne(s.serviceRequests.id, id), notInArray(s.serviceRequests.status, ["done", "cancelled"])))
      .limit(1);
    if (other) return fail(409, fill(SERVICE_FLOW_ERRORS.reopenOpenRequest, { code: other.code }));
  }
  const next = applyAdminServiceAction(current, action, adminActor(actor.name), at);
  await writeServiceRequest(db, current, next, at);
  await writeAudit(
    db,
    actor,
    { action: "update", entityType: "service_requests", entityId: id, entityLabel: current.code, changes: changedFields(current, next, ["status", "serviceDealerId", "serviceCenter"]) },
    at,
  );
  const request = single(await readServiceRequests(db, eq(s.serviceRequests.id, id)));
  // completed: yonetici talebi simdi "Tamamlandı" yaptı (musteriye bilgi e-postasi; 5.3).
  return { ...saved(at), request, assigned: await assignedPoint(db, next, points, current), ...(next.status === "done" && current.status !== "done" ? { completed: true } : {}) };
}

/* ------------------------------ Servis paneli ------------------------------ */

export interface ServicePanelData {
  serviceRequests: Request[];
  /** Taleplerin makinelerinin garanti kayitlari (garanti durumu; fatura baglantisi merkeze ve talebi ustlenen servise, K-133, K-134) */
  warranties: WarrantyRecord[];
  points: ServicePoint[];
  /** Taleplerdeki modellerin yedek parcalari ve patlak semalari (maliyet listesi; K-140) */
  spareParts: SparePart[];
  schematics: Schematic[];
  /** Fiyat listeleri: is kaydinda iscilik, kurulum ve yol ucreti (K-146, K-153) */
  servicePrices: ZenweldDatabase["servicePrices"];
}

/**
 * Teknik servis panelinin talepleri: yetkili servise kendisine atanmis
 * olanlar; merkez servise butun talepler (yalnizca kendisininkinde islem
 * yapar ve iletisim bilgisini gorur). Fatura baglantisi yetkili servise
 * yalnizca ustlendigi talebin makinesinde gider (K-134).
 */
export async function readServicePanel(db: AuditDb, account: Pick<ServiceSessionAccount, "kind" | "dealerId">): Promise<ServicePanelData> {
  const point = accountPoint(account);
  const where = account.kind === "center" ? undefined : eq(s.serviceRequests.serviceDealerId, point ?? "");
  const requests = await readServiceRequests(db, where);
  return {
    serviceRequests: requests.map((r) => serviceView(r, point)),
    // Garanti sahibinin kisisel bilgileri servise gitmez (yalnizca durum ve fatura).
    warranties: (await readRequestWarranties(db, requests)).map((w) => {
      const view = serviceWarrantyView(w);
      return seesInvoice(point, w.serialNumber, requests) ? view : { ...view, invoiceFile: undefined };
    }),
    points: await readServicePoints(db),
    ...(await requestParts(db, requests)),
    servicePrices: await readServicePrices(db),
  };
}

/** Taleplerdeki modellerin yedek parcalari ve semalari. */
async function requestParts(db: AuditDb, requests: readonly Pick<Request, "productId">[]): Promise<Pick<ServicePanelData, "spareParts" | "schematics">> {
  const productIds = [...new Set(requests.map((r) => r.productId).filter(Boolean))];
  return { spareParts: await readSpareParts(db, productIds), schematics: await readSchematics(db, productIds) };
}

/**
 * Servis hesabi garanti kaydinin faturasini acabilir mi (GET
 * /api/garanti/fatura/<kimlik>; K-133, K-134): merkez servis her faturayi;
 * yetkili servis yalnizca o seri numarasinda kendisine atanmis ve
 * ustlendigi talep varsa (kural: packages/data › seesInvoice).
 */
export async function serviceSeesInvoice(db: AuditDb, account: Pick<ServiceSessionAccount, "kind" | "dealerId">, warrantyId: string): Promise<boolean> {
  const point = accountPoint(account);
  if (!point || !warrantyId) return false;
  if (point === CENTER_POINT) return true;
  const [warranty] = await db.select({ serialNumber: s.warranties.serialNumber }).from(s.warranties).where(eq(s.warranties.id, warrantyId));
  if (!warranty) return false;
  const serial = normalizeSerial(warranty.serialNumber);
  const requests = await readServiceRequests(db, and(eq(s.serviceRequests.serviceDealerId, point), sql`upper(${s.serviceRequests.serialNumber}) = ${serial}`));
  return seesInvoice(point, warranty.serialNumber, requests);
}

/** Taleplerin makinelerinin garanti kayitlari (seri numarasina gore; garanti durumu). */
export async function readRequestWarranties(db: AuditDb, requests: readonly Pick<Request, "serialNumber">[]): Promise<WarrantyRecord[]> {
  const serials = [...new Set(requests.map((r) => r.serialNumber?.toUpperCase()).filter((x): x is string => Boolean(x)))];
  return serials.length ? readWarranties(db, inArray(sql`upper(${s.warranties.serialNumber})`, serials)) : [];
}

/* ------------------------------ Musteri ------------------------------ */

/** Uyenin servis talepleri (Hesabim › Servis Taleplerim): ic not yok; servis ustlenince servis bilgisi. */
export async function memberServiceRequests(db: AuditDb, userId: string): Promise<MemberServiceRequest[]> {
  const points = await readServicePoints(db);
  return (await readServiceRequests(db, eq(s.serviceRequests.userId, userId))).map((r) => memberServiceRequest(r, points));
}

/** Uye olmayan musterinin durum sorgusu: talep no ve telefonun son 4 hanesi; eslesmezse null. */
export async function findServiceRequestStatus(db: AuditDb, code: unknown, last4: unknown): Promise<MemberServiceRequest | null> {
  const wanted = text(code, 40).toUpperCase();
  if (!wanted) return null;
  const [found] = await readServiceRequests(db, sql`upper(${s.serviceRequests.code}) = ${wanted}`);
  if (!found || !matchesStatusQuery(found, wanted, text(last4, 8))) return null;
  return memberServiceRequest(found, await readServicePoints(db));
}
