import type { ServiceOperation } from "./types";

/** Ad karsilastirmasi: bosluk ve Turkce buyuk/kucuk harf farki gozetilmez. */
const nameKey = (name: string) => name.trim().toLocaleLowerCase("tr");

/**
 * SERVIS FIYAT LISTELERI (teknik servis modulu 4. asama; KARARLAR K-135,
 * K-146, K-150; docs/IS-KURALLARI.md › 31)
 *
 * - Iscilik islem basinadir: her islemin musteri fiyati ve servis hakedisi.
 *   Ileride modele ve isleme gore degisebilir (sahibine sorulacak).
 * - Kurulum modele gore: musteri fiyati ve servis hakedisi.
 * - Yol ucreti tek bir km fiyatidir (gidis-donus km; butun servislerde
 *   ayni). Km'yi sistem Google Maps ile hesaplar (5. asama).
 * - Butun tutarlar TL, KDV dahil; kurus en cok iki hane.
 * - Fiyatlarin iste kullanimi (maliyet listesi, hakedis) 5. asamada.
 */

export const PRICE_MAX = 10_000_000;
export const OPERATION_NAME_MAX = 120;

export const SERVICE_PRICE_ERRORS = {
  name: "İşlemin adını yazın.",
  nameLength: `İşlemin adı en fazla ${OPERATION_NAME_MAX} karakter olabilir.`,
  duplicate: "Bu adla bir işlem var.",
  price: "Fiyatlar 0 ya da daha büyük bir tutar olmalı (en çok iki kuruş hanesi).",
  unknownProduct: "Model bulunamadı.",
};

/** Gecerli tutar: sonlu, 0 ile PRICE_MAX arasi, en cok iki ondalik. */
export function isValidPrice(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= PRICE_MAX && Math.abs(Math.round(value * 100) - value * 100) < 1e-6;
}

/**
 * Yazilan tutar: "1.250,50" -> 1250.5, "2.750" -> 2750 (Turkce yazim: nokta
 * binlik, virgul ondalik), "1250.5" -> 1250.5; okunamazsa NaN.
 */
export function parsePrice(text: string): number {
  const t = text.trim().replace(/\s|₺|TL/gi, "");
  if (!t) return Number.NaN;
  let normalized = t;
  if (t.includes(",")) normalized = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) normalized = t.replace(/\./g, "");
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : Number.NaN;
}

/** Islemin sorunu; yoksa null. others: ayni listedeki diger islemler. */
export function operationDraftError(draft: Pick<ServiceOperation, "name" | "customerPrice" | "servicePay">, others: readonly Pick<ServiceOperation, "name">[]): string | null {
  const name = draft.name.trim();
  if (!name) return SERVICE_PRICE_ERRORS.name;
  if (name.length > OPERATION_NAME_MAX) return SERVICE_PRICE_ERRORS.nameLength;
  if (!isValidPrice(draft.customerPrice) || !isValidPrice(draft.servicePay)) return SERVICE_PRICE_ERRORS.price;
  if (others.some((o) => nameKey(o.name) === nameKey(name))) return SERVICE_PRICE_ERRORS.duplicate;
  return null;
}

/** Kurulum fiyatinin sorunu; yoksa null. */
export const installationDraftError = (draft: { customerPrice: unknown; servicePay: unknown }): string | null =>
  isValidPrice(draft.customerPrice) && isValidPrice(draft.servicePay) ? null : SERVICE_PRICE_ERRORS.price;

/** Km fiyatinin sorunu; yoksa null. */
export const kmPriceError = (price: unknown): string | null => (isValidPrice(price) ? null : SERVICE_PRICE_ERRORS.price);
