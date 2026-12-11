"use client";

import {
  CUSTOMER_ACTOR,
  adminServiceActionError,
  applyAdminServiceAction,
  applyServiceAction,
  autoAssign,
  applyApprovalDecision,
  applyCloseUnrepaired,
  applySendApproval,
  chargeLine,
  chargeLineError,
  closeUnrepairedError,
  customerDecision,
  decideApprovalError,
  isPartChangeReason,
  matchesStatusQuery,
  normalizeRequestCode,
  memberServiceRequest,
  openRequestFor,
  reopenConflictError,
  partLine,
  partLineError,
  removeChargeError,
  removeLineError,
  pointFields,
  serviceActionProblem,
  sendApprovalError,
  serialWarranty,
  servicePoints,
  turkeyDateKey,
  workDraftError,
  workRecord,
  type AdminServiceAction,
  type ApprovalDecision,
  type ChargeInput,
  type MemberServiceRequest,
  type PartInput,
  type ServiceAction,
  type ServiceActor,
  type ServicePoint,
  type ServiceRequest,
  type WorkInput,
  type ZenweldDatabase,
  FORM_CODE_DIGITS,
  serviceCodePrefix,
} from "@zenweld/data";
import { getSnapshot, mutate, uid } from "../database";
import { nextCode, nowIso } from "./shared";
import { newestFirst } from "@zenweld/utils";

/* ------------------------------------------------------------------ */
/* Servis talepleri (demo modu; kurallar packages/data › service-flow.ts) */
/* ------------------------------------------------------------------ */

export function listServiceRequests(db: ZenweldDatabase = getSnapshot()): ServiceRequest[] {
  return [...db.serviceRequests].sort((a, b) => newestFirst(a.createdAt, b.createdAt));
}

/** Servis noktalari: yayindaki yetkili servisler ve merkez servis (K-134). */
export const servicePointsOf = (db: ZenweldDatabase = getSnapshot()): ServicePoint[] => servicePoints(db.dealers, db.serviceAccounts);

/** Uyenin talepleri (Hesabim › Servis Taleplerim): ic not yok; servis ustlendikten sonra servis bilgisi. */
export function serviceRequestsForUser(userId: string, db: ZenweldDatabase = getSnapshot()): MemberServiceRequest[] {
  const points = servicePointsOf(db);
  return listServiceRequests(db)
    .filter((r) => r.userId === userId)
    .map((r) => memberServiceRequest(r, points));
}

type NewRequest = Omit<ServiceRequest, "id" | "code" | "status" | "createdAt" | "updatedAt" | "events" | "serviceDealerId" | "serviceCenter" | "assignedAt" | "origin">;

/**
 * Yeni talep. Siteden gelen talep en yakin servis noktasina kendiliginden
 * atanir; servisin kendi actigi kayit (elden getirilen makine) o servisin
 * ustlendigi is olarak baslar. Ayni makinede acik talep varsa acilmaz
 * ("open"; K-159). Tarayici deposuna yazilamazsa null.
 */
export function createServiceRequest(request: NewRequest, by?: ServiceActor): ServiceRequest | "open" | null {
  const at = new Date();
  const db = getSnapshot();
  if (openRequestFor(request.serialNumber, db.serviceRequests)) return "open";
  const base: ServiceRequest = {
    ...request,
    id: uid("srv"),
    code: "",
    status: "received",
    origin: by ? "service" : "site",
    createdAt: at.toISOString(),
    updatedAt: at.toISOString(),
    events: [{ at: at.toISOString(), actor: by?.actor ?? CUSTOMER_ACTOR, action: "created", status: by ? "accepted" : "received", ...(by ? { point: by.point } : {}) }],
  };
  const record: ServiceRequest = by
    ? { ...base, ...pointFields(by.point), status: "accepted", assignedAt: at.toISOString() }
    : autoAssign(base, servicePointsOf(db), at);
  const saved = mutate((draft) => {
    // Numara kayit aninda en guncel listeden verilir.
    record.code = nextCode(draft, draft.serviceRequests.map((r) => r.code), serviceCodePrefix(new Date()), FORM_CODE_DIGITS);
    draft.serviceRequests.unshift({ ...record });
  });
  return saved ? record : null;
}

function replace(next: ServiceRequest): boolean {
  return mutate((db) => {
    const idx = db.serviceRequests.findIndex((r) => r.id === next.id);
    if (idx >= 0) db.serviceRequests[idx] = { ...next, updatedAt: nowIso() };
  });
}

/** Servisin islemi (ustlen, reddet, durum, iptal, devir). Sonuc: guncel talep ya da hata metni. */
export function runServiceAction(id: string, action: ServiceAction, by: ServiceActor, db: ZenweldDatabase = getSnapshot()): ServiceRequest | string {
  const current = db.serviceRequests.find((r) => r.id === id);
  if (!current) return "Talep bulunamadı.";
  const points = servicePointsOf(db);
  // Garanti disi is onaylanmadan tamamlanmaz (5.2; K-153).
  const problem = serviceActionProblem(current, action, by, points);
  if (problem) return problem;
  const next = applyServiceAction(current, action, by, points, new Date());
  return replace(next) ? next : "Kaydedilemedi: tarayıcının deposu dolu.";
}

/** Maliyet listesine parca (K-140): servis yalnizca kendi ustlendigi talebe ekler. */
export function addServicePartLine(id: string, input: PartInput, by: ServiceActor, db: ZenweldDatabase = getSnapshot()): ServiceRequest | string {
  const current = db.serviceRequests.find((r) => r.id === id);
  if (!current) return "Talep bulunamadı.";
  const part = db.spareParts.find((p) => p.id === input.partId);
  const problem = partLineError(current, part, input, by.point);
  if (problem || !part || !isPartChangeReason(input.reason)) return problem ?? "Değişim nedenini seçin.";
  const line = partLine(part, { ...input, reason: input.reason }, by.actor, new Date(), uid("srp"));
  const next = { ...current, parts: [...(current.parts ?? []), line], updatedAt: nowIso() };
  return replace(next) ? next : "Kaydedilemedi: tarayıcının deposu dolu.";
}

/** Maliyet listesinden satir silme. */
export function removeServicePartLine(id: string, lineId: string, by: ServiceActor, db: ZenweldDatabase = getSnapshot()): ServiceRequest | string {
  const current = db.serviceRequests.find((r) => r.id === id);
  if (!current) return "Talep bulunamadı.";
  const problem = removeLineError(current, lineId, by.point);
  if (problem) return problem;
  const parts = (current.parts ?? []).filter((l) => l.id !== lineId);
  const next = { ...current, parts: parts.length ? parts : undefined, updatedAt: nowIso() };
  return replace(next) ? next : "Kaydedilemedi: tarayıcının deposu dolu.";
}

/**
 * Is kaydi (5.1; K-153): teknisyen, tespit, iscilik suresi, garanti karari.
 * technicians: servis noktasinin aktif teknisyenleri (oturumdan).
 */
export function saveServiceWorkRecord(id: string, input: WorkInput, by: ServiceActor, technicians: readonly string[], db: ZenweldDatabase = getSnapshot()): ServiceRequest | string {
  const current = db.serviceRequests.find((r) => r.id === id);
  if (!current) return "Talep bulunamadı.";
  const { state } = serialWarranty(current.serialNumber, db.warranties, turkeyDateKey(new Date()));
  const problem = workDraftError(current, input, { point: by.point, technicians, warrantyState: state });
  if (problem) return problem;
  const next = { ...current, work: workRecord(input), updatedAt: nowIso() };
  return replace(next) ? next : "Kaydedilemedi: tarayıcının deposu dolu.";
}

/** Maliyet listesine ucret satiri: iscilik islemi, kurulum ya da yol (fiyat listesinden; K-146). */
export function addServiceChargeLine(id: string, input: ChargeInput, by: ServiceActor, db: ZenweldDatabase = getSnapshot()): ServiceRequest | string {
  const current = db.serviceRequests.find((r) => r.id === id);
  if (!current) return "Talep bulunamadı.";
  const problem = chargeLineError(current, input, { point: by.point, prices: db.servicePrices });
  if (problem) return problem;
  const line = chargeLine(current, input, db.servicePrices, by.actor, new Date(), uid("src"));
  const next = { ...current, charges: [...(current.charges ?? []), line], updatedAt: nowIso() };
  return replace(next) ? next : "Kaydedilemedi: tarayıcının deposu dolu.";
}

export function removeServiceChargeLine(id: string, lineId: string, by: ServiceActor, db: ZenweldDatabase = getSnapshot()): ServiceRequest | string {
  const current = db.serviceRequests.find((r) => r.id === id);
  if (!current) return "Talep bulunamadı.";
  const problem = removeChargeError(current, lineId, by.point);
  if (problem) return problem;
  const charges = (current.charges ?? []).filter((l) => l.id !== lineId);
  const next = { ...current, charges: charges.length ? charges : undefined, updatedAt: nowIso() };
  return replace(next) ? next : "Kaydedilemedi: tarayıcının deposu dolu.";
}

/* ------------------------------ Ucret onayi (5.2; K-153) ------------------------------ */

/** Servis garanti disi isin listesini musteriye onaya gonderir. */
export function sendServiceApproval(id: string, by: ServiceActor, db: ZenweldDatabase = getSnapshot()): ServiceRequest | string {
  const current = db.serviceRequests.find((r) => r.id === id);
  if (!current) return "Talep bulunamadı.";
  const problem = sendApprovalError(current, by.point);
  if (problem) return problem;
  const next = applySendApproval(current, by, new Date(), uid("sap"));
  return replace(next) ? next : "Kaydedilemedi: tarayıcının deposu dolu.";
}

/** Servis musteri adina (telefonla ya da yuz yuze) onay ya da ret isler. */
export function decideServiceApprovalForCustomer(
  id: string,
  approvalId: string,
  decision: ApprovalDecision,
  channel: "phone" | "in-person",
  by: ServiceActor,
  db: ZenweldDatabase = getSnapshot(),
): ServiceRequest | string {
  const current = db.serviceRequests.find((r) => r.id === id);
  if (!current) return "Talep bulunamadı.";
  const problem = decideApprovalError(current, approvalId, decision, { point: by.point, channel });
  if (problem) return problem;
  const next = applyApprovalDecision(current, decision, { actor: by.actor, channel, point: by.point }, new Date());
  return replace(next) ? next : "Kaydedilemedi: tarayıcının deposu dolu.";
}

/** Ucreti reddedilen isi servis onarmadan kapatir ("İptal", neden kendiliginden). */
export function closeServiceUnrepaired(id: string, by: ServiceActor, db: ZenweldDatabase = getSnapshot()): ServiceRequest | string {
  const current = db.serviceRequests.find((r) => r.id === id);
  if (!current) return "Talep bulunamadı.";
  const problem = closeUnrepairedError(current, by.point);
  if (problem) return problem;
  const next = applyCloseUnrepaired(current, by, new Date());
  return replace(next) ? next : "Kaydedilemedi: tarayıcının deposu dolu.";
}

/**
 * Musterinin karari (sitede): uye kendi talebinde (userId) ya da uye
 * olmayan talep no ve telefonunun son 4 hanesiyle. Sonuc: musterinin
 * gordugu guncel talep ya da hata metni.
 */
export function decideServiceApprovalAsCustomer(
  who: { userId: string } | { code: string; last4: string },
  requestCode: string,
  approvalId: string,
  decision: unknown,
  db: ZenweldDatabase = getSnapshot(),
): MemberServiceRequest | string {
  const current = db.serviceRequests.find((r) =>
    "userId" in who ? normalizeRequestCode(r.code) === normalizeRequestCode(requestCode) && r.userId === who.userId : matchesStatusQuery(r, who.code, who.last4),
  );
  if (!current) return "Talep bulunamadı.";
  const problem = decideApprovalError(current, approvalId, decision, { customer: true });
  if (problem) return problem;
  const next = customerDecision(current, decision as ApprovalDecision, new Date());
  return replace(next) ? memberServiceRequest(next, servicePointsOf(db)) : "Kaydedilemedi: tarayıcının deposu dolu.";
}

/** Yoneticinin islemi (atama, durum). actor: "Yönetici · Ad". */
export function runAdminServiceAction(id: string, action: AdminServiceAction, actor: string, db: ZenweldDatabase = getSnapshot()): ServiceRequest | string {
  const current = db.serviceRequests.find((r) => r.id === id);
  if (!current) return "Talep bulunamadı.";
  const problem = adminServiceActionError(current, action, servicePointsOf(db)) ?? reopenConflictError(current, action, db.serviceRequests);
  if (problem) return problem;
  const next = applyAdminServiceAction(current, action, actor, new Date());
  return replace(next) ? next : "Kaydedilemedi: tarayıcının deposu dolu.";
}

/** Yoneticinin ic notu (musteri ve servis gormez). Tarayici deposuna yazilamazsa false. */
export function saveServiceAdminNote(id: string, adminNote: string): boolean {
  const current = getSnapshot().serviceRequests.find((r) => r.id === id);
  return current ? replace({ ...current, adminNote: adminNote.trim() || undefined }) : false;
}

/** Uye olmayan musterinin durum sorgusu: talep no ve telefonun son 4 hanesi. */
export function findServiceRequestStatus(code: string, last4: string, db: ZenweldDatabase = getSnapshot()): MemberServiceRequest | null {
  const found = db.serviceRequests.find((r) => matchesStatusQuery(r, code, last4));
  return found ? memberServiceRequest(found, servicePointsOf(db)) : null;
}
