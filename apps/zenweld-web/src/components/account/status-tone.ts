import type { OrderStatus, ReturnRequest, ServiceRequestStatus, WarrantyCheckState } from "@zenweld/data";

/**
 * MUSTERININ GORDUGU DURUM ROZETLERI: TEK OLCEK
 *
 * Siparis, servis talebi, iade, teklif, mesaj ve garanti kaydi ayni dili
 * konusur; rengi gorunce sirada kimin oldugu anlasilir:
 * - amber: sizi bekliyor (havale, ucret onayi, fatura istendi, teklife yanit),
 * - cerceveli gri: bizde, ilerliyor,
 * - yesil: tamamlandi,
 * - kirmizi: reddedildi ya da iptal edildi.
 * Normal bir durum icin siyah rozet kullanilmaz. Yonetim ve servis
 * panelleri kendi renklerinde kalir (orada siradaki is panelindir).
 */
export type StatusTone = "amber" | "outline" | "green" | "red";

const yours = "amber" as const;
const ours = "outline" as const;
const done = "green" as const;
const stopped = "red" as const;

export const ORDER_TONE: Record<OrderStatus, StatusTone> = {
  awaiting_payment: yours,
  preparing: ours,
  shipped: ours,
  delivered: done,
  cancelled: stopped,
};

export const SERVICE_TONE: Record<ServiceRequestStatus, StatusTone> = {
  received: ours,
  assigned: ours,
  accepted: ours,
  inspecting: ours,
  "price-pending": yours,
  "in-progress": ours,
  done,
  cancelled: stopped,
};

export const RETURN_TONE: Record<ReturnRequest["status"], StatusTone> = {
  new: ours,
  reviewing: ours,
  approved: done,
  rejected: stopped,
};

export const QUOTE_TONE = {
  new: ours,
  reviewing: ours,
  sent: yours,
  won: done,
  lost: stopped,
} as const satisfies Record<string, StatusTone>;

/** Fatura Kontrol durumu (garanti kaydi). */
export const WARRANTY_CHECK_TONE: Record<WarrantyCheckState, StatusTone> = {
  approved: done,
  pending: ours,
  "invoice-requested": yours,
  rejected: stopped,
  legacy: ours,
};

/** Destek mesaji: yanit bekliyorsa bizde, yanitlandiysa tamam. */
export const messageTone = (answered: boolean): StatusTone => (answered ? done : ours);
