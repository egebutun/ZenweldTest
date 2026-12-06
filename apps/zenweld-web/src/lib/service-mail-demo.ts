"use client";

import {
  CENTER_POINT,
  DEFAULT_EMAIL_ADDRESS,
  emailSettingOf,
  latestApproval,
  pointOf,
  serviceAssignedMail,
  serviceDoneMail,
  servicePriceMail,
  type ServiceMail,
  type ServiceRequest,
} from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { addEmailMessage, getEmailSettings, getSnapshot, servicePointsOf } from "@zenweld/store";

/**
 * SERVIS E-POSTALARI — DEMO MODU (5.3; KARARLAR K-116, K-117, K-134)
 *
 * Demo modunda e-posta gonderilmez; talebin yazismalarina "Gönderilmedi"
 * olarak yazilir (veritabani modunda sunucu gonderir:
 * lib/server/service-mail.ts). Gonderen: "servis" turunun adresi; yoksa
 * info@zenweld.com. Musteriye: ucret onayi ve tamamlandi; servise: "yeni
 * talebiniz var" (kod incelemesi 6.8).
 */
function record(request: ServiceRequest, mail: ServiceMail, sourcePath: string | undefined, to = request.email) {
  if (!to) return;
  addEmailMessage({
    type: "servis",
    direction: "out",
    from: emailSettingOf(getEmailSettings(getSnapshot()), "servis").sender ?? DEFAULT_EMAIL_ADDRESS,
    to: [to],
    subject: mail.subject,
    body: mail.body,
    status: "skipped",
    error: tr.panel.emailNotSent,
    entityType: "service_requests",
    entityId: request.id,
    sourcePath,
  });
}

const siteUrl = () => (typeof window === "undefined" ? "" : window.location.origin);

/** Liste onaya gonderildi: "ucret onayinizi bekliyor". */
export function recordPriceMail(request: ServiceRequest, sourcePath: string) {
  const approval = latestApproval(request);
  if (approval) record(request, servicePriceMail(request, approval, siteUrl()), sourcePath);
}

/** Is tamamlandi: "servis talebiniz tamamlandi". */
export function recordDoneMail(request: ServiceRequest, sourcePath: string) {
  record(request, serviceDoneMail(request, siteUrl()), sourcePath);
}

/**
 * Talep bir noktaya yeni atandiysa (site formu, ret sonrasi gecis, devir,
 * yoneticinin atamasi) o noktanin aktif servis hesaplarina "yeni talebiniz
 * var"; veritabani modundaki kuralla ayni (packages/db › assignedPoint):
 * durum "Servise atandı" olur ya da nokta degisir. before: islemden onceki hali.
 */
export function recordAssignedMail(next: ServiceRequest, before?: Pick<ServiceRequest, "status" | "serviceCenter" | "serviceDealerId">) {
  const point = pointOf(next);
  const changed = next.status === "assigned" && (!before || before.status !== "assigned" || pointOf(before) !== point);
  if (!changed || !point) return;
  const db = getSnapshot();
  const name = servicePointsOf(db).find((p) => p.id === point)?.name ?? point;
  const mail = serviceAssignedMail(next, { name }, `${siteUrl()}/teknik-servis/talepler/${next.id}`);
  const emails = new Set(
    db.serviceAccounts.filter((a) => a.status === "active" && (point === CENTER_POINT ? a.kind === "center" : a.dealerId === point)).map((a) => a.email),
  );
  for (const to of emails) record(next, mail, undefined, to);
}
