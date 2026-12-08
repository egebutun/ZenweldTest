import type { Product, Schematic, ServiceOperation, ServicePriceList, SparePart } from "../types";

/**
 * SEMBOLIK YEDEK PARCA VE PATLAK SEMA (KARARLAR K-147)
 *
 * Sahibinin istegiyle sistemi denemek icin: her makinede ayni "Dijital
 * panel" (1.000 TL, KDV dahil) ve her makineye ayni sembolik patlak sema
 * (panelden cikan ok, "1"). Gercek liste, fiyatlar ve semalar ileride
 * sahibinin Excel dosyasindan panelden yuklenir.
 */

export const SAMPLE_PART_ID = "yp-dijital-panel";
export const SAMPLE_SCHEMATIC_IMAGE = "/images/sema/ornek-patlak-sema.svg";

/** Yedek parcasi olan urunler: Ekipmanlar'daki makineler. */
const machines = (products: readonly Product[]) => products.filter((p) => p.section === "ekipmanlar");

export function createSampleSpareParts(products: readonly Product[]): SparePart[] {
  // Model listesi kimlik sirasiyla (veritabanindan da boyle okunur).
  return [{ id: SAMPLE_PART_ID, code: "YP-0001", name: "Dijital panel", price: 1000, productIds: machines(products).map((p) => p.id).sort() }];
}

/** Ornek patlak semanin modeli (merkez servisin suren ornek taleplerinin makinesi). */
const SAMPLE_SCHEMATIC_PRODUCT = "p-forcemig-200";

export function createSampleSchematics(products: readonly Product[]): Schematic[] {
  return machines(products)
    .filter((p) => p.id === SAMPLE_SCHEMATIC_PRODUCT)
    .map((p) => ({
    id: `sema-${p.id}`,
    productId: p.id,
    title: "Patlak şema (örnek)",
    imageUrl: SAMPLE_SCHEMATIC_IMAGE,
    // "1" numarasi cizimdeki okun ucunda.
    parts: [{ number: 1, partId: SAMPLE_PART_ID, x: 82, y: 20 }],
  }));
}

/**
 * ORNEK FIYAT LISTELERI (K-150): sahibi gercek fiyatlari panelden girene
 * kadar sistemi denemek icin. Tutarlar TL, KDV dahil.
 */
const SAMPLE_OPERATIONS: ServiceOperation[] = [
  { id: "islem-ariza-tespiti", name: "Arıza tespiti", customerPrice: 750, servicePay: 600, active: true },
  { id: "islem-kart-degisimi", name: "Kart değişimi işçiliği", customerPrice: 1500, servicePay: 1200, active: true },
  { id: "islem-periyodik-bakim", name: "Periyodik bakım", customerPrice: 1250, servicePay: 1000, active: true },
  { id: "islem-kullanim-egitimi", name: "Kullanım eğitimi", customerPrice: 1000, servicePay: 800, active: true },
];

export function createSampleServicePrices(products: readonly Product[]): ServicePriceList {
  return {
    operations: SAMPLE_OPERATIONS,
    installations: machines(products)
      .map((p) => ({ productId: p.id, customerPrice: 2000, servicePay: 1600 }))
      .sort((a, b) => a.productId.localeCompare(b.productId)),
    kmPrice: 15,
  };
}
