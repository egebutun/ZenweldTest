import type { Product, Schematic, SparePart } from "../types";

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

export function createSampleSchematics(products: readonly Product[]): Schematic[] {
  return machines(products).map((p) => ({
    id: `sema-${p.id}`,
    productId: p.id,
    title: "Patlak şema (örnek)",
    imageUrl: SAMPLE_SCHEMATIC_IMAGE,
    // "1" numarasi cizimdeki okun ucunda.
    parts: [{ number: 1, partId: SAMPLE_PART_ID, x: 82, y: 20 }],
  }));
}
