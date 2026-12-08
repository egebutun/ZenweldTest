import { and, eq, sql } from "drizzle-orm";
import {
  accountPoint,
  applyApprovalDecision,
  applyCloseUnrepaired,
  applySendApproval,
  closeUnrepairedError,
  customerDecision,
  decideApprovalError,
  matchesStatusQuery,
  memberServiceRequest,
  sendApprovalError,
  serviceActor,
  type ApprovalDecision,
  type MemberServiceRequest,
  type ServiceRequest,
  type ServiceSessionAccount,
} from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { writeAudit, type AuditDb } from "./audit";
import { fail, newId, text, type PanelResult } from "./panel";
import { readServiceRequests } from "./read";
import { lockRequest, readServicePoints, writeServiceRequest } from "./service-flow";
import * as s from "./schema";
import { single } from "./rows";

/**
 * UCRET ONAYI SUNUCUDA (veritabani modu; 5.2; KARARLAR K-153; kurallar
 * packages/data › service-approval.ts)
 *
 * Servis garanti disi isin listesini onaya gonderir, musteri adina karari
 * isler ya da ucreti reddedilen isi onarmadan kapatir; musteri sitede
 * onaylar ya da reddeder (uye kendi talebinde, uye olmayan talep no ve
 * telefonun son 4 hanesiyle). Talep kilitlenir; durum, olay ve onay kaydi
 * yazilir; islem kaydina gecer.
 */

type Result = PanelResult<{ request: ServiceRequest }>;

async function serviceBy(db: AuditDb, account: ServiceSessionAccount, point: string) {
  const me = (await readServicePoints(db)).find((p) => p.id === point) ?? { name: account.serviceName };
  return { point, actor: serviceActor(me, account.contactName) };
}

async function reread(db: AuditDb, id: string): Promise<ServiceRequest> {
  const request = single(await readServiceRequests(db, eq(s.serviceRequests.id, id)));
  return request;
}

/** Son onayin kararini yazar. */
async function writeDecision(db: AuditDb, next: ServiceRequest) {
  const latest = next.approvals!.at(-1)!;
  await db
    .update(s.serviceRequestApprovals)
    .set({ decision: latest.decision!, decidedAt: new Date(latest.decidedAt!), decidedBy: latest.decidedBy!, channel: latest.channel! })
    .where(and(eq(s.serviceRequestApprovals.id, latest.id), eq(s.serviceRequestApprovals.requestId, next.id)));
}

/** {id}: garanti disi isin listesi musteriye onaya gider. */
export async function sendServiceApproval(db: AuditDb, account: ServiceSessionAccount, input: Record<string, unknown>, at: Date, ip?: string): Promise<Result> {
  const point = accountPoint(account);
  const current = await lockRequest(db, text(input.id, 100));
  if (!current || !point) return fail(404, tr.panel.recordNotFound);
  const problem = sendApprovalError(current, point);
  if (problem) return fail(400, problem);
  const by = await serviceBy(db, account, point);
  const next = applySendApproval(current, by, at, newId("sap"));
  const approval = next.approvals!.at(-1)!;
  await db.insert(s.serviceRequestApprovals).values({
    id: approval.id,
    requestId: current.id,
    sentAt: at,
    sentBy: approval.sentBy,
    lines: approval.lines,
    total: approval.total,
  });
  await writeServiceRequest(db, current, next, at);
  await writeAudit(
    db,
    { id: account.id, name: by.actor, ip },
    { action: "create", entityType: "service_request_approvals", entityId: approval.id, entityLabel: current.code, changes: { total: [null, approval.total], status: [current.status, next.status] } },
    at,
  );
  return { ok: true, request: await reread(db, current.id) };
}

/** {id, approvalId, decision: approved | rejected, channel: phone | in-person}: servis musteri adina. */
export async function decideServiceApprovalForCustomer(
  db: AuditDb,
  account: ServiceSessionAccount,
  input: Record<string, unknown>,
  at: Date,
  ip?: string,
): Promise<Result> {
  const point = accountPoint(account);
  const current = await lockRequest(db, text(input.id, 100));
  if (!current || !point) return fail(404, tr.panel.recordNotFound);
  const problem = decideApprovalError(current, text(input.approvalId, 100), input.decision, { point, channel: input.channel });
  if (problem) return fail(400, problem);
  const by = await serviceBy(db, account, point);
  const next = applyApprovalDecision(current, input.decision as ApprovalDecision, { actor: by.actor, channel: input.channel as "phone" | "in-person", point }, at);
  await writeDecision(db, next);
  await writeServiceRequest(db, current, next, at);
  await writeAudit(
    db,
    { id: account.id, name: by.actor, ip },
    {
      action: "update",
      entityType: "service_request_approvals",
      entityId: next.approvals!.at(-1)!.id,
      entityLabel: current.code,
      changes: { decision: [null, input.decision], channel: [null, input.channel], status: [current.status, next.status] },
    },
    at,
  );
  return { ok: true, request: await reread(db, current.id) };
}

/** {id}: ucreti reddedilen is onarilmadan kapanir ("İptal", neden kendiliginden). */
export async function closeServiceUnrepaired(db: AuditDb, account: ServiceSessionAccount, input: Record<string, unknown>, at: Date, ip?: string): Promise<Result> {
  const point = accountPoint(account);
  const current = await lockRequest(db, text(input.id, 100));
  if (!current || !point) return fail(404, tr.panel.recordNotFound);
  const problem = closeUnrepairedError(current, point);
  if (problem) return fail(400, problem);
  const by = await serviceBy(db, account, point);
  const next = applyCloseUnrepaired(current, by, at);
  await writeServiceRequest(db, current, next, at);
  await writeAudit(
    db,
    { id: account.id, name: by.actor, ip },
    { action: "update", entityType: "service_requests", entityId: current.id, entityLabel: current.code, changes: { status: [current.status, next.status], kapanis: "onarılmadan" } },
    at,
  );
  return { ok: true, request: await reread(db, current.id) };
}

/**
 * Musterinin karari (sitede): {code, approvalId, decision, last4?}. Uye
 * kendi talebinde (memberId) karar verir; uye olmayan ya da baska hesaptaki
 * talepte talep no ve telefonun son 4 hanesi gerekir. Eslesmezse 404.
 */
export async function decideServiceApprovalAsCustomer(
  db: AuditDb,
  memberId: string | null,
  input: Record<string, unknown>,
  at: Date,
  ip?: string,
): Promise<PanelResult<{ request: MemberServiceRequest }>> {
  const code = text(input.code, 40).toUpperCase();
  const [row] = code ? await db.select({ id: s.serviceRequests.id }).from(s.serviceRequests).where(sql`upper(${s.serviceRequests.code}) = ${code}`) : [];
  const current = row ? await lockRequest(db, row.id) : undefined;
  const own = Boolean(current && memberId && current.userId === memberId);
  if (!current || (!own && !matchesStatusQuery(current, code, text(input.last4, 8)))) return fail(404, tr.service.statusNotFound);
  const problem = decideApprovalError(current, text(input.approvalId, 100), input.decision, { customer: true });
  if (problem) return fail(400, problem);
  const next = customerDecision(current, input.decision as ApprovalDecision, at);
  await writeDecision(db, next);
  await writeServiceRequest(db, current, next, at);
  await writeAudit(
    db,
    { id: memberId ?? "musteri", name: "Müşteri", ip },
    {
      action: "update",
      entityType: "service_request_approvals",
      entityId: next.approvals!.at(-1)!.id,
      entityLabel: current.code,
      changes: { decision: [null, input.decision], channel: [null, "site"], status: [current.status, next.status] },
    },
    at,
  );
  return { ok: true, request: memberServiceRequest(await reread(db, current.id), await readServicePoints(db)) };
}
