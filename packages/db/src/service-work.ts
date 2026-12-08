import { and, eq } from "drizzle-orm";
import {
  accountPoint,
  WORK_FINDING_MAX,
  chargeLine,
  chargeLineError,
  removeChargeError,
  serialWarranty,
  turkeyDateKey,
  workDraftError,
  workRecord,
  type ChargeInput,
  type ServiceRequest,
  type ServiceSessionAccount,
} from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { writeAudit, type AuditDb } from "./audit";
import { fail, newId, text, type PanelResult } from "./panel";
import { readServicePrices, readServiceRequests } from "./read";
import { readRequestWarranties } from "./service-flow";
import { lockServiceRequest, serviceActorOf } from "./spare-parts";
import * as s from "./schema";
import { single } from "./rows";

/**
 * IS KAYDI VE UCRET SATIRLARI SUNUCUDA (veritabani modu; 5.1; KARARLAR
 * K-135, K-146, K-153; kurallar packages/data › service-work.ts)
 *
 * Servis yalnizca kendisine atanmis ve ustlendigi (bitmemis) talepte is
 * kaydini degistirir, ucret satiri ekler ya da siler. Talep kilitlenir;
 * degisiklik islem kaydina yazilir. Ucretin birim tutarlari o anki fiyat
 * listesinden kopyalanir. "Garantili" karari makinenin garanti durumu ve
 * parcalarin degisim nedenleriyle denetlenir.
 */

type Result = PanelResult<{ request: ServiceRequest }>;

const minutesOf = (value: unknown): number | undefined => (value === undefined || value === null || value === "" ? undefined : typeof value === "number" ? value : Number.NaN);

async function reread(db: AuditDb, id: string): Promise<ServiceRequest> {
  const request = single(await readServiceRequests(db, eq(s.serviceRequests.id, id)));
  return request;
}

/** {id, technician, finding, laborMinutes?, coverage?}: is kaydinin tamami gelir, kayittakinin yerine yazilir. */
export async function saveServiceWork(db: AuditDb, account: ServiceSessionAccount, input: Record<string, unknown>, at: Date, ip?: string): Promise<Result> {
  const point = accountPoint(account);
  const current = await lockServiceRequest(db, text(input.id, 100));
  if (!current || !point) return fail(404, tr.panel.recordNotFound);
  const draft = {
    technician: text(input.technician, 120),
    finding: typeof input.finding === "string" ? input.finding.slice(0, WORK_FINDING_MAX + 50) : "",
    laborMinutes: minutesOf(input.laborMinutes),
    coverage: input.coverage === undefined || input.coverage === null || input.coverage === "" ? undefined : input.coverage,
  };
  const { state } = serialWarranty(current.serialNumber, await readRequestWarranties(db, [current]), turkeyDateKey(at));
  const problem = workDraftError(current, draft, { point, technicians: account.technicians, warrantyState: state });
  if (problem) return fail(400, problem);
  const next = workRecord(draft) ?? {};
  const before = current.work ?? {};
  const changes = Object.fromEntries(
    (["technician", "finding", "laborMinutes", "coverage"] as const)
      .filter((k) => before[k] !== next[k])
      .map((k) => [k, [before[k] ?? null, next[k] ?? null]]),
  );
  if (!Object.keys(changes).length) return { ok: true, request: current };
  await db
    .update(s.serviceRequests)
    .set({
      workTechnician: next.technician ?? null,
      workFinding: next.finding ?? null,
      workLaborMinutes: next.laborMinutes ?? null,
      workCoverage: next.coverage ?? null,
      updatedAt: at,
    })
    .where(eq(s.serviceRequests.id, current.id));
  const actor = await serviceActorOf(db, account, point);
  await writeAudit(db, { id: account.id, name: actor, ip }, { action: "update", entityType: "service_requests", entityId: current.id, entityLabel: current.code, changes }, at);
  return { ok: true, request: await reread(db, current.id) };
}

/** Ucret satirinin girdisi: {kind: operation, operationId, quantity} | {kind: installation} | {kind: travel, km}. */
function chargeInput(input: Record<string, unknown>): ChargeInput | null {
  const number = (v: unknown) => (typeof v === "number" ? v : Number(v));
  if (input.kind === "operation") return { kind: "operation", operationId: text(input.operationId, 100), quantity: number(input.quantity) };
  if (input.kind === "installation") return { kind: "installation" };
  if (input.kind === "travel") return { kind: "travel", km: number(input.km) };
  return null;
}

/** {id, kind, ...}: maliyet listesine ucret satiri. */
export async function addServiceCharge(db: AuditDb, account: ServiceSessionAccount, input: Record<string, unknown>, at: Date, ip?: string): Promise<Result> {
  const point = accountPoint(account);
  const current = await lockServiceRequest(db, text(input.id, 100));
  if (!current || !point) return fail(404, tr.panel.recordNotFound);
  const charge = chargeInput(input);
  if (!charge) return fail(400, tr.panel.invalidRequest);
  const prices = await readServicePrices(db);
  const problem = chargeLineError(current, charge, { point, prices });
  if (problem) return fail(400, problem);
  const actor = await serviceActorOf(db, account, point);
  const line = chargeLine(current, charge, prices, actor, at, newId("src"));
  await db.insert(s.serviceRequestCharges).values({
    id: line.id,
    requestId: current.id,
    kind: line.kind,
    operationId: line.operationId ?? null,
    name: line.name,
    customerUnit: line.customerUnit,
    serviceUnit: line.serviceUnit,
    quantity: line.quantity,
    at,
    actor,
  });
  await db.update(s.serviceRequests).set({ updatedAt: at }).where(eq(s.serviceRequests.id, current.id));
  await writeAudit(
    db,
    { id: account.id, name: actor, ip },
    { action: "create", entityType: "service_request_charges", entityId: line.id, entityLabel: current.code, changes: { name: [null, line.name], quantity: [null, line.quantity] } },
    at,
  );
  return { ok: true, request: await reread(db, current.id) };
}

/** {id, lineId} */
export async function removeServiceCharge(db: AuditDb, account: ServiceSessionAccount, input: Record<string, unknown>, at: Date, ip?: string): Promise<Result> {
  const point = accountPoint(account);
  const current = await lockServiceRequest(db, text(input.id, 100));
  if (!current || !point) return fail(404, tr.panel.recordNotFound);
  const lineId = text(input.lineId, 100);
  const problem = removeChargeError(current, lineId, point);
  if (problem) return fail(400, problem);
  const line = current.charges!.find((l) => l.id === lineId)!;
  await db.delete(s.serviceRequestCharges).where(and(eq(s.serviceRequestCharges.id, lineId), eq(s.serviceRequestCharges.requestId, current.id)));
  await db.update(s.serviceRequests).set({ updatedAt: at }).where(eq(s.serviceRequests.id, current.id));
  const actor = await serviceActorOf(db, account, point);
  await writeAudit(
    db,
    { id: account.id, name: actor, ip },
    { action: "delete", entityType: "service_request_charges", entityId: lineId, entityLabel: current.code, changes: { name: [line.name, null], quantity: [line.quantity, null] } },
    at,
  );
  return { ok: true, request: await reread(db, current.id) };
}
