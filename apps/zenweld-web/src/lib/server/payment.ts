import { cardPaymentOpen as isCardOpen } from "@zenweld/data";
import { TEMSILI_ODEME, type PaymentProvider } from "@zenweld/db";
import { isNoIndex } from "@/lib/seo";

/**
 * KARTLA ODEMENIN SAGLAYICISI (yalnizca sunucu; KARARLAR K-97, K-108)
 *
 * Hangi odeme saglayicisinin kullanilacagini sunucudaki ODEME_SAGLAYICI
 * ayari belirler (bos: "temsili"). Odeme kurulusu secilince onun parcasi
 * packages/db/src/payment.ts'teki arayuzle yazilip asagidaki listeye
 * eklenir; kurulusun anahtarlari yalnizca sunucuda ortam degiskeni olur
 * (docs/SUNUCU.md › 8 › Kartla odeme).
 */
const PROVIDERS: Record<string, PaymentProvider> = {
  temsili: TEMSILI_ODEME,
};

const providerName = () => process.env.ODEME_SAGLAYICI || "temsili";

export function paymentProvider(): PaymentProvider {
  const name = providerName();
  const provider = PROVIDERS[name];
  if (!provider) throw new Error(`Bilinmeyen ödeme sağlayıcısı (ODEME_SAGLAYICI): ${name}`);
  return provider;
}

/**
 * Kartla odeme acik mi (KARARLAR K-182): canli adres (arama motorlarina acik
 * alan adi; lib/seo.ts › isNoIndex) ve saglayici temsiliyse kapali.
 */
export function cardPaymentOpen(): boolean {
  return isCardOpen({ live: !isNoIndex(), provider: providerName() });
}
