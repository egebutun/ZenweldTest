import type { CouponStatus, CouponView } from "@zenweld/data";
import type { Dictionary } from "@zenweld/i18n";
import { fill, formatDate, formatPrice } from "@zenweld/utils";

/** Panelde kuponun durumu: etiket ve rozet rengi (Kuponlar listesi ve duzenleme ekrani; Not 6.4). */
export const COUPON_STATUS: Record<CouponStatus, { label: string; tone: "green" | "amber" | "outline" | "grey" }> = {
  active: { label: "Geçerli", tone: "green" },
  scheduled: { label: "Planlandı", tone: "amber" },
  expired: { label: "Süresi doldu", tone: "outline" },
  exhausted: { label: "Sınır doldu", tone: "outline" },
  inactive: { label: "Pasif", tone: "grey" },
};

/** Kuponun neden uygulanmadigini musteriye anlatan metin (sepet, odeme ve sunucu). */
export function couponProblemText(result: CouponView, t: Dictionary): string {
  if (result.ok) return "";
  const texts = t.cart.couponProblems;
  switch (result.problem) {
    case "scheduled":
      return fill(texts.scheduled, { date: result.startsAt ? formatDate(result.startsAt) : "" });
    case "minTotal":
      return fill(texts.minTotal, { amount: formatPrice(result.minCartTotal ?? 0) });
    default:
      return texts[result.problem];
  }
}
