import type { CouponView } from "@zenweld/data";
import type { Dictionary } from "@zenweld/i18n";
import { fill, formatDate, formatPrice } from "@zenweld/utils";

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
