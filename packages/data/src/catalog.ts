import type { Category, CategoryGroup, Product } from "./types";

/**
 * KATALOG ADRESLERI
 *
 * Katalog adresi menudeki yolu izler; adresin her basamagi kendi sayfasidir:
 *   Grup      /ekipmanlar/kaynak-makineleri
 *   Kategori  /ekipmanlar/kaynak-makineleri/mma-ortulu-elektrod-kaynak-makineleri
 * Adresler yalnizca bu iki fonksiyonla uretilir (site, panel, site haritasi).
 */

export function groupHref(group: Pick<CategoryGroup, "section" | "slug">): string {
  return `/${group.section}/${group.slug}`;
}

export function categoryHref(category: Pick<Category, "section" | "group" | "slug">): string {
  return `/${category.section}/${category.group}/${category.slug}`;
}

/**
 * Teklif yalnizca Ekipmanlar'daki urunler icin istenir (KARARLAR K-79):
 * Teklif Al listesinde Ekipmanlar'daki yayindaki urunlerin hepsi cikar.
 */
export function isQuotable(product: Pick<Product, "active" | "section">): boolean {
  return product.active && product.section === "ekipmanlar";
}

/** Urun turunun ilk kelimesi olabilecek kelimeler (KARARLAR K-71: ad "model + tur"). */
const PRODUCT_TYPE_START = new Set(["MIG", "TIG", "MMA", "Çok", "Plazma", "Lazer", "Portatif"]);

/**
 * Urun adini model ve ture ayirir (yalnizca gosterim; ad tek parca saklanir):
 * "Evomig 405 P MIG Gazaltı Kaynak Makinesi" -> model "Evomig 405 P",
 * tur "MIG Gazaltı Kaynak Makinesi". Tur, ilk tur kelimesinden baslar ve
 * "Makinesi" ile biter; boyle bir parca yoksa butun ad modeldir, tur bostur.
 */
export function productNameParts(name: string): { model: string; type: string } {
  const words = name.trim().split(/\s+/);
  if (words[words.length - 1] !== "Makinesi") return { model: name, type: "" };
  const start = words.findIndex((w, i) => i > 0 && PRODUCT_TYPE_START.has(w));
  if (start < 1) return { model: name, type: "" };
  return { model: words.slice(0, start).join(" "), type: words.slice(start).join(" ") };
}

/** Markasi yazilmamis urunun markasi. */
export const DEFAULT_BRAND = "Zenweld";

/** Urunun markasi: panelde yazilan, bossa Zenweld. */
export function productBrand(product: Pick<Product, "brand">): string {
  return product.brand?.trim() || DEFAULT_BRAND;
}

/** Kategori icindeki "Önerilen" sira: Sıra numarasi kucuk olan once, esitse ada gore. */
export function byProductOrder(a: Pick<Product, "order" | "name">, b: Pick<Product, "order" | "name">): number {
  return (a.order ?? Infinity) - (b.order ?? Infinity) || a.name.localeCompare(b.name, "tr");
}
