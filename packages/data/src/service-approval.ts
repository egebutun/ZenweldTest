import { formatAmount, round2 } from "@zenweld/utils";
import { pointOf, type ServiceMail, type ServicePoint } from "./service";
import { CUSTOMER_ACTOR, event, isWorking, serviceActionError, type ServiceAction, type ServiceActor } from "./service-flow";
import { chargeCustomerTotal, serviceCosts } from "./service-work";
import { lineTotal } from "./spare-parts";
import type { ApprovalChannel, ServiceApproval, ServiceApprovalLine, ServiceRequest } from "./types";

/**
 * UCRET ONAYI (teknik servis 5.2; KARARLAR K-153; docs/IS-KURALLARI.md › 32)
 *
 * - Garanti disi iste servis maliyet listesini musteriye onaya gonderir;
 *   talep "Ücret onayı bekleniyor" olur, liste o sirada degismez. Gonderilen
 *   liste (musteri tutarlariyla) kopyalanir ve kayitta kalir.
 * - Musteri sitede (Hesabim ya da durum sorgulama) onaylar ya da reddeder;
 *   servis musteri adina (telefonla ya da yuz yuze) isleyebilir.
 * - Onay: talep "İşlemde". Ret: talep "İnceleniyor"; servis listeyi
 *   degistirip yeniden gonderir ya da isi onarmadan kapatir ("İptal",
 *   nedeni kendiliginden yazilir, musteri gorur). Tespit ucreti alinmaz.
 * - Garanti disi is, son gonderilen liste onaylanmadan ya da liste onaydan
 *   sonra degistiyse tamamlanamaz.
 */

export const UNREPAIRED_NOTE = "Müşteri ücreti reddetti; makine onarılmadan iade edildi.";

export const APPROVAL_CHANNEL_LABELS: Record<ApprovalChannel, string> = {
  site: "Müşteri sitede",
  phone: "Müşteri adına: telefonla",
  "in-person": "Müşteri adına: yüz yüze",
};

/** Onaydaki satirin turu (musteriye yazilir). */
export const APPROVAL_LINE_LABELS: Record<ServiceApprovalLine["kind"], string> = {
  part: "Parça",
  operation: "İşçilik",
  installation: "Kurulum",
  travel: "Yol",
};

export const SERVICE_APPROVAL_ERRORS = {
  notYours: "Bu talep size atanmamış.",
  notWorking: "Liste yalnızca üstlendiğiniz ve bitmemiş talepte onaya gönderilir.",
  notPaid: "Ücret onayı yalnızca garanti dışı işte istenir; iş kaydında garanti kararını “Garanti dışı” yapın.",
  empty: "Maliyet listesi boş; önce parça ya da ücret ekleyin.",
  notPending: "Bu talepte onay bekleyen liste yok.",
  stale: "Bu liste artık geçerli değil; sayfayı yenileyin.",
  decision: "Onayla ya da reddet seçin.",
  channel: "Müşterinin kararını nasıl bildirdiğini seçin.",
  closeNotRejected: "Onarmadan kapatma yalnızca müşteri ücreti reddettikten sonra yapılır.",
  completeNoCoverage: "Tamamlamadan önce iş kaydında garanti kararını verin.",
  completeNotApproved: "Garanti dışı işte liste müşteriye onaylatılmadan iş tamamlanamaz.",
  completeChanged: "Liste onaydan sonra değişti; tamamlamadan önce yeniden onaya gönderin.",
};

export type ApprovalDecision = "approved" | "rejected";

/** Onaya gidecek satirlar: parcalar ve ucretler, musteri tutarlariyla. */
export function approvalLines(r: Pick<ServiceRequest, "parts" | "charges">): ServiceApprovalLine[] {
  return [
    ...(r.parts ?? []).map((l) => ({ ref: l.id, kind: "part" as const, name: l.name, quantity: l.quantity, amount: lineTotal(l) })),
    ...(r.charges ?? []).map((l) => ({ ref: l.id, kind: l.kind, name: l.name, quantity: l.quantity, amount: chargeCustomerTotal(l) })),
  ];
}

/** Son gonderilen liste. */
export const latestApproval = (r: Pick<ServiceRequest, "approvals">): ServiceApproval | undefined => r.approvals?.at(-1);

type Approvable = Pick<ServiceRequest, "status" | "serviceCenter" | "serviceDealerId" | "parts" | "charges" | "work" | "approvals" | "events">;

/** Listeyi onaya gondermenin sorunu; yoksa null. */
export function sendApprovalError(r: Approvable, point: string | undefined): string | null {
  if (!point || pointOf(r) !== point) return SERVICE_APPROVAL_ERRORS.notYours;
  if (!isWorking(r)) return SERVICE_APPROVAL_ERRORS.notWorking;
  if (r.work?.coverage !== "paid") return SERVICE_APPROVAL_ERRORS.notPaid;
  return approvalLines(r).length ? null : SERVICE_APPROVAL_ERRORS.empty;
}

/** Onaya gonderme: liste kopyalanir, talep "Ücret onayı bekleniyor". Once sendApprovalError denetlenmis olmali. */
export function applySendApproval<T extends Approvable>(r: T, by: { point: string; actor: string }, at: Date, id: string): T {
  const approval: ServiceApproval = { id, sentAt: at.toISOString(), sentBy: by.actor, lines: approvalLines(r), total: serviceCosts(r).customerPays ?? 0 };
  return {
    ...r,
    status: "price-pending",
    approvals: [...(r.approvals ?? []), approval],
    events: [...(r.events ?? []), event(at, by.actor, "price-sent", "price-pending", { point: by.point })],
  };
}

/**
 * Kararin sorunu; yoksa null. Karar yalnizca bekleyen son listeye verilir.
 * Servis musteri adina isliyorsa (by.point) talep onun olmali ve kanal
 * (telefonla / yuz yuze) secilmeli.
 */
export function decideApprovalError(
  r: Approvable,
  approvalId: string,
  decision: unknown,
  by: { customer: true } | { point: string | undefined; channel: unknown },
): string | null {
  if (!("customer" in by) && (!by.point || pointOf(r) !== by.point)) return SERVICE_APPROVAL_ERRORS.notYours;
  if (r.status !== "price-pending") return SERVICE_APPROVAL_ERRORS.notPending;
  const latest = latestApproval(r);
  if (!latest || latest.id !== approvalId || latest.decision) return SERVICE_APPROVAL_ERRORS.stale;
  if (decision !== "approved" && decision !== "rejected") return SERVICE_APPROVAL_ERRORS.decision;
  if (!("customer" in by) && by.channel !== "phone" && by.channel !== "in-person") return SERVICE_APPROVAL_ERRORS.channel;
  return null;
}

/**
 * Kararin sonucu: onayda "İşlemde", retde "İnceleniyor". actor: "Müşteri"
 * ya da servis (musteri adina; kanal olay notunda). Once decideApprovalError
 * denetlenmis olmali.
 */
export function applyApprovalDecision<T extends Approvable>(
  r: T,
  decision: ApprovalDecision,
  by: { actor: string; channel: ApprovalChannel; point?: string },
  at: Date,
): T {
  const approvals = [...(r.approvals ?? [])];
  const last = approvals.at(-1);
  // decideApprovalError bekleyen listeyi denetler; liste yoksa karar yazilacak yer de yok.
  if (!last) return r;
  approvals[approvals.length - 1] = { ...last, decision, decidedAt: at.toISOString(), decidedBy: by.actor, channel: by.channel };
  const status = decision === "approved" ? "in-progress" : "inspecting";
  const extra = { ...(by.point ? { point: by.point } : {}), ...(by.channel !== "site" ? { note: APPROVAL_CHANNEL_LABELS[by.channel] } : {}) };
  return {
    ...r,
    status,
    approvals,
    events: [...(r.events ?? []), event(at, by.actor, decision === "approved" ? "price-approved" : "price-rejected", status, extra)],
  };
}

/** Musterinin karari (sitede). */
export const customerDecision = <T extends Approvable>(r: T, decision: ApprovalDecision, at: Date): T =>
  applyApprovalDecision(r, decision, { actor: CUSTOMER_ACTOR, channel: "site" }, at);

/** Onarmadan kapatmanin sorunu: yalnizca ucreti reddedilmis, servisin suren isinde. */
export function closeUnrepairedError(r: Approvable, point: string | undefined): string | null {
  if (!point || pointOf(r) !== point) return SERVICE_APPROVAL_ERRORS.notYours;
  if (!isWorking(r) || latestApproval(r)?.decision !== "rejected") return SERVICE_APPROVAL_ERRORS.closeNotRejected;
  return null;
}

/** Onarmadan kapatma: "İptal", nedeni kendiliginden (musteri gorur; analizde ayri sayilir). */
export function applyCloseUnrepaired<T extends Approvable>(r: T, by: { point: string; actor: string }, at: Date): T {
  return { ...r, status: "cancelled", events: [...(r.events ?? []), event(at, by.actor, "closed-unrepaired", "cancelled", { point: by.point, note: UNREPAIRED_NOTE })] };
}

/**
 * "Tamamlandı"nin ek sorunu (K-153): listesi olan iste garanti karari
 * verilmeli; garanti disi iste son liste onaylanmis ve onaydan sonra
 * degismemis olmali. Liste bossa is, garanti karari ne olursa olsun,
 * ucretsiz tamamlanir (K-167). Sorun yoksa null.
 */
export function completionError(r: Pick<ServiceRequest, "parts" | "charges" | "work" | "approvals">): string | null {
  const lines = approvalLines(r);
  if (!lines.length) return null;
  const coverage = r.work?.coverage;
  if (!coverage) return SERVICE_APPROVAL_ERRORS.completeNoCoverage;
  if (coverage !== "paid") return null;
  const latest = latestApproval(r);
  if (!latest || latest.decision !== "approved") return SERVICE_APPROVAL_ERRORS.completeNotApproved;
  return sameAsList(r, latest) ? null : SERVICE_APPROVAL_ERRORS.completeChanged;
}

/**
 * Servisin isleminin sorunu (demo ve sunucu ayni): islem kurali, "Tamamlandı"da
 * ayrica onay ve garanti karari (5.2; K-153). Sorun yoksa null.
 */
export function serviceActionProblem(
  r: Parameters<typeof serviceActionError>[0] & Parameters<typeof completionError>[0],
  action: ServiceAction,
  by: Pick<ServiceActor, "point">,
  points: readonly Pick<ServicePoint, "id" | "retired">[],
): string | null {
  return serviceActionError(r, action, by, points) ?? (action.type === "status" && action.status === "done" ? completionError(r) : null);
}

/** Onaya gonderilen liste bugunku maliyet listesiyle ayni mi (satirlar, adetler, tutarlar ve toplam). */
function sameAsList(r: Pick<ServiceRequest, "parts" | "charges" | "work">, approval: Pick<ServiceApproval, "lines" | "total">): boolean {
  const key = (list: readonly ServiceApprovalLine[]) =>
    list
      .map((l) => `${l.ref}:${l.quantity}:${l.amount}`)
      .sort()
      .join("|");
  return key(approval.lines) === key(approvalLines(r)) && round2(approval.total) === round2(serviceCosts(r).customerPays ?? 0);
}

/**
 * Son liste onaylandi ve onaydan sonra degismedi mi: "tamamlandi"
 * e-postasi tutari yalnizca bu durumda yazar (kod incelemesi 6.4; yonetici
 * onaysiz ya da liste degistikten sonra tamamlamis olabilir, K-154).
 */
export function approvedListUnchanged(r: Pick<ServiceRequest, "parts" | "charges" | "work" | "approvals">): boolean {
  const latest = latestApproval(r);
  return latest?.decision === "approved" && approvalLines(r).length > 0 && sameAsList(r, latest);
}

/**
 * Listenin durumu (servis ve yonetim panelindeki onay gecmisi): karar
 * verilmemis liste yalnizca talep "Ücret onayı bekleniyor"dayken ve son
 * listeyse bekler; yoksa geri cekilmistir (servis yeni liste gonderdi ya da
 * yonetici talebi kapatti ya da baska noktaya atadi; kod incelemesi 6.4).
 */
export function approvalState(
  r: Pick<ServiceRequest, "status" | "approvals">,
  approval: Pick<ServiceApproval, "id" | "decision">,
): "approved" | "rejected" | "pending" | "withdrawn" {
  if (approval.decision) return approval.decision;
  return r.status === "price-pending" && latestApproval(r)?.id === approval.id ? "pending" : "withdrawn";
}

/* ------------------------------ Musteriye e-postalar (5.3) ------------------------------ */

type MailRequest = Pick<ServiceRequest, "code" | "contactName" | "productName">;

const followUp = (siteUrl: string) =>
  `Talebinizi ${siteUrl}/servis-talebi/durum adresinden talep numaranız ve telefonunuzun son 4 hanesiyle görebilirsiniz; üyeyseniz Hesabım › Servis Taleplerim'den izleyebilirsiniz. Bu e-postayı yanıtlayarak bize ulaşabilirsiniz.`;

/**
 * Musteriye "ucret onayinizi bekliyor" (garanti disi is; K-153): onaya
 * gonderilen liste (musteri tutarlari) ve toplam; onay ya da ret sitede
 * verilir. Hakedis yok.
 */
export function servicePriceMail(r: MailRequest, approval: Pick<ServiceApproval, "lines" | "total">, siteUrl: string): ServiceMail {
  return {
    subject: `Servis ücreti onayınızı bekliyor — ${r.code}`,
    body: [
      `Merhaba ${r.contactName},`,
      "",
      `${r.productName} makinenizin garanti dışı onarımı için servisimizin hazırladığı ücret aşağıdadır. Onarım onayınızdan sonra yapılır; reddederseniz sizden ücret alınmaz.`,
      "",
      `Talep no: ${r.code}`,
      ...approval.lines.map((l) => `- ${APPROVAL_LINE_LABELS[l.kind]}: ${l.name} × ${l.quantity}${l.kind === "travel" ? " km" : ""} — ${formatAmount(l.amount)}`),
      `Toplam (KDV dahil): ${formatAmount(approval.total)}`,
      "",
      `Onaylamak ya da reddetmek için: ${siteUrl}/servis-talebi/durum (talep numaranız ve telefonunuzun son 4 hanesiyle); üyeyseniz Hesabım › Servis Taleplerim.`,
      "",
      "Bu e-postayı yanıtlayarak bize ulaşabilirsiniz.",
      "",
      "Zenweld",
    ].join("\n"),
  };
}

/**
 * Musteriye "servis talebiniz tamamlandi": garantili iste ucret yok; garanti
 * disinda onaylanan tutar, yalnizca onaylanan liste sonradan degismediyse
 * (approvedListUnchanged). Liste bos tamamlanan iste (K-167) tutar yazilmaz.
 */
export function serviceDoneMail(r: MailRequest & Pick<ServiceRequest, "work" | "approvals" | "parts" | "charges">, siteUrl: string): ServiceMail {
  const approved = latestApproval(r);
  const cost =
    r.work?.coverage === "warranty"
      ? "İş garanti kapsamında yapıldı; sizden ücret alınmaz."
      : r.work?.coverage === "paid" && approved && approvedListUnchanged(r)
        ? `Onayladığınız tutar: ${formatAmount(approved.total)} (KDV dahil).`
        : undefined;
  return {
    subject: `Servis talebiniz tamamlandı — ${r.code}`,
    body: [
      `Merhaba ${r.contactName},`,
      "",
      `${r.productName} makinenizle ilgili servis işi tamamlandı.`,
      "",
      `Talep no: ${r.code}`,
      ...(cost ? [cost] : []),
      "",
      followUp(siteUrl),
      "",
      "Zenweld",
    ].join("\n"),
  };
}
