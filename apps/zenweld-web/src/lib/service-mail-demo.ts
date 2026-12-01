"use client";

import { DEFAULT_EMAIL_ADDRESS, emailSettingOf, latestApproval, serviceDoneMail, servicePriceMail, type ServiceMail, type ServiceRequest } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { addEmailMessage, getEmailSettings, getSnapshot } from "@zenweld/store";

/**
 * MUSTERIYE SERVIS E-POSTALARI — DEMO MODU (5.3; KARARLAR K-116, K-117)
 *
 * Demo modunda e-posta gonderilmez; talebin yazismalarina "Gönderilmedi"
 * olarak yazilir (veritabani modunda sunucu gonderir:
 * lib/server/service-mail.ts). Gonderen: "servis" turunun adresi; yoksa
 * info@zenweld.com.
 */
function record(request: ServiceRequest, mail: ServiceMail, sourcePath: string) {
  if (!request.email) return;
  addEmailMessage({
    type: "servis",
    direction: "out",
    from: emailSettingOf(getEmailSettings(getSnapshot()), "servis").sender ?? DEFAULT_EMAIL_ADDRESS,
    to: [request.email],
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
