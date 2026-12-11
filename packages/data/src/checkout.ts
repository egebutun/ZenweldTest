import { round2 } from "@zenweld/utils";
import type { InstallmentOption, PaymentPos, ShopSettings } from "./types";

/**
 * SEPET VE ODEME HESAPLARI
 *
 * Tutarlarin hepsi KDV dahil TL'dir. Ayni kurallar sepet sayfasi, odeme
 * sayfasi ve siparis kaydinda kullanilir; boylece musterinin gordugu
 * tutar ile kaydedilen tutar hep aynidir.
 */

interface CartTotalsInput {
  /** Satir bazinda KDV dahil ve KDV haric tutarlar */
  lines: { totalIncVat: number; totalExVat: number }[];
  /** Kupon indiriminin satirlara dusen payi (KDV dahil; lines ile ayni sirada) */
  lineDiscounts?: number[];
}

export interface CartTotals {
  /** Urunler toplami (kampanyali, kupon oncesi) */
  subtotal: number;
  /** Kupon indirimi (KDV dahil); kupon yoksa 0 */
  couponDiscount: number;
  /** Urunlere odenen tutar (subtotal - kupon) icindeki KDV; kurusa yuvarlanir */
  vat: number;
  shipping: number;
  /** Kargo bedava olana kadar kalan tutar (0 = bedava) */
  remainingForFreeShipping: number;
  total: number;
}

/**
 * Sepet toplamlari. Kupon kargoya uygulanmaz; ucretsiz kargo siniri kupon
 * dusulduktan sonraki urun tutarina bakar (KARARLAR K-85). Kupon KDV
 * matrahini dusurur: her satirin KDV'si indirimli tutara gore azalir.
 */
export function cartTotals({ lines, lineDiscounts = [] }: CartTotalsInput, shop: ShopSettings): CartTotals {
  // Tutarlar kurusuyla (K-180); toplamadaki kesir hatasi her adimda kurusa cekilir.
  const subtotal = round2(lines.reduce((sum, l) => sum + l.totalIncVat, 0));
  const couponDiscount = round2(lineDiscounts.reduce((sum, d) => sum + d, 0));
  const vat = lines.reduce((sum, l, i) => {
    const lineVat = l.totalIncVat - l.totalExVat;
    const d = lineDiscounts[i] ?? 0;
    return sum + (d > 0 && l.totalIncVat > 0 ? (lineVat * (l.totalIncVat - d)) / l.totalIncVat : lineVat);
  }, 0);
  const goods = round2(subtotal - couponDiscount);
  const free = goods >= shop.freeShippingThreshold;
  const shipping = subtotal === 0 || free ? 0 : shop.shippingFee;
  return {
    subtotal,
    couponDiscount,
    vat: round2(vat),
    shipping,
    remainingForFreeShipping: free ? 0 : round2(shop.freeShippingThreshold - goods),
    total: round2(goods + shipping),
  };
}

/** Turkiye'deki taksitli kart programlari (kartin BIN'inden bulunur). */
export const CARD_PROGRAMS = [
  "Bonus",
  "World",
  "Maximum",
  "Axess",
  "CardFinans",
  "Paraf",
  "Advantage",
  "BankkartCombo",
] as const;
export type CardProgram = (typeof CARD_PROGRAMS)[number];

/** Panelde sunulabilecek taksit sayilari */
export const INSTALLMENT_COUNTS = [2, 3, 6, 9, 12];

/**
 * Kartin cekilecegi POS: kart programi eslesen ilk aktif banka POS'u
 * (listedeki sira onceliktir); eslesen yoksa ya da program bilinmiyorsa
 * varsayilan POS. matched false ise yalnizca tek cekim yapilir.
 */
export function posForCard(program: string | undefined, shop: ShopSettings): { pos?: PaymentPos; matched: boolean } {
  const matched = program ? shop.pos.find((p) => p.active && p.program === program) : undefined;
  if (matched) return { pos: matched, matched: true };
  return { pos: shop.pos.find((p) => p.active && p.isDefault), matched: false };
}

/**
 * Musteriye sunulan taksit secenekleri (tek cekim her zaman ilk sirada):
 * kartin bankasinin (POS) taksitleri. Odeme alinabilecek POS yoksa bos.
 */
export function cardInstallments(
  total: number,
  program: string | undefined,
  shop: ShopSettings,
): { pos?: PaymentPos; options: InstallmentOption[] } {
  const { pos, matched } = posForCard(program, shop);
  if (!pos) return { options: [] };
  const single: InstallmentOption = { count: 1, ratePercent: 0, enabled: true };
  if (!matched || total < shop.minInstallmentAmount) return { pos, options: [single] };
  return {
    pos,
    options: [single, ...pos.installments.filter((o) => o.enabled && o.count > 1).sort((a, b) => a.count - b.count)],
  };
}

/** Bankanin bu taksit sayisinda Zenweld'den kestigi komisyon (%); girilmemisse undefined. */
/**
 * Siteye (ziyaretcinin tarayicisina) giden POS: bankanin magaza numarasi,
 * POS'un adi ve firma komisyonlari gitmez (IS-KURALLARI › 5: komisyon
 * musteriye gosterilmez). Taksit secenekleri ve vade farki kalir; komisyon
 * siparis verilirken sunucuda hesaplanir.
 */
export const publicPos = (pos: PaymentPos): PaymentPos => ({ ...pos, merchantNo: "", posName: "", commissions: [] });

export const posCommission = (pos: PaymentPos, count: number) =>
  pos.commissions.find((c) => c.count === count)?.ratePercent;

/**
 * Panelde siparisin tahmini banka komisyonu ve net tahsilati: toplam (vade
 * farki dahil) x oran / 100, kurusuyla (K-180). Kesin tutar ekstrededir.
 */
export function estimatedCommission(total: number, ratePercent: number) {
  const fee = round2((total * ratePercent) / 100);
  return { fee, net: round2(total - fee) };
}

/**
 * Kartla odeme acik mi (KARARLAR K-182): canli adreste (arama motorlarina
 * acik alan adi) odeme saglayicisi hala "temsili" ise kart kapalidir; para
 * cekilmeden siparis "odendi" sayilmasin. Yalnizca havale kalir. Kurulus
 * baglaninca (ODEME_SAGLAYICI) kendiliginden acilir. Demo ve deneme
 * adreslerinde temsili saglayiciyla kart acik kalir.
 */
export const cardPaymentOpen = ({ live, provider }: { live: boolean; provider: string }): boolean => !(live && provider === "temsili");

/** Vade farki dahil toplam ve aylik taksit tutari (kurusuyla; K-180). */
export function installmentQuote(total: number, option: InstallmentOption) {
  const fee = round2((total * option.ratePercent) / 100);
  const grandTotal = round2(total + fee);
  return { fee, grandTotal, monthly: grandTotal / option.count };
}
