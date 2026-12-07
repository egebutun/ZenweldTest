"use client";

import { DEFAULT_WARRANTY_MONTHS, type Product, type ZenweldDatabase } from "@zenweld/data";
import { getSnapshot, mutate, uid } from "../database";
import { findMoved, nowIso, withPreviousSlugs } from "./shared";

/* ------------------------------------------------------------------ */
/* Urunler                                                             */
/* ------------------------------------------------------------------ */

/** Sitede gorunen urunler (yayinda olanlar). */
export function listProducts(db: ZenweldDatabase = getSnapshot()): Product[] {
  return db.products.filter((p) => p.active);
}

/** Sitedeki urun sayfasi icin: yalnizca yayindaki urun. */
export function findProductBySlug(
  slug: string,
  db: ZenweldDatabase = getSnapshot(),
): Product | undefined {
  return db.products.find((p) => p.active && p.slug === slug);
}

/**
 * Kimlikleri verilen urunlerden yayinda olanlar, verilen sirayla. Favoriler
 * ve teklif listesi gibi tarayicida saklanan listeler icin: urun sonradan
 * yayindan kaldirilirsa listede gorunmez.
 */
export function visibleProducts(
  ids: string[],
  db: ZenweldDatabase = getSnapshot(),
): Product[] {
  return ids
    .map((id) => db.products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p?.active));
}

/**
 * Eski urun linkinin yeni adresi: linki degisen urun ya da bir urunun
 * secenegine donusen eski urun (orn. /urun/torc-4m ->
 * /urun/torc?secenek=4-m). Eski link yoksa undefined.
 */
export function movedProductPath(slug: string, db: ZenweldDatabase = getSnapshot()): string | undefined {
  const products = listProducts(db);
  const moved = findMoved(products, slug);
  if (moved) return `/urun/${moved.slug}`;
  for (const p of products) {
    const variant = p.options?.variants.find((v) => v.previousSlugs?.includes(slug));
    if (variant) return `/urun/${p.slug}?secenek=${encodeURIComponent(variant.id)}`;
  }
  return undefined;
}

export function findProductById(
  id: string,
  db: ZenweldDatabase = getSnapshot(),
): Product | undefined {
  return db.products.find((p) => p.id === id);
}

/** Linki degisen urunun eski adresi yenisine yonlenir (withPreviousSlugs). */
export function saveProduct(product: Product): void {
  mutate((db) => {
    const idx = db.products.findIndex((p) => p.id === product.id);
    const before = db.products[idx]?.options;
    const next = { ...withPreviousSlugs(db.products, product), updatedAt: nowIso() };
    if (idx >= 0) db.products[idx] = next;
    else db.products.unshift({ ...next, createdAt: nowIso() });
    // Urunden kaldirilan varyantlarin stok satirlari ve kod eslestirmeleri de
    // silinir. Secenek listesi degistiyse hepsi silinir: iki tanimda ayni
    // kimlikli deger ("3-m") olabilir, eski stok yeni varyantin sanilmasin.
    const sameOptions = (before?.optionIds ?? []).join("|") === (product.options?.optionIds ?? []).join("|");
    const kept = new Set(sameOptions ? product.options?.variants.map((v) => v.id) : []);
    const live = (r: { productId: string; variantId?: string }) =>
      r.productId !== product.id || !r.variantId || kept.has(r.variantId);
    db.dealerStock = db.dealerStock.filter(live);
    db.retailerStock = db.retailerStock.filter(live);
    db.skuAliases = db.skuAliases.filter(live);
  });
}

/** Kategorideki en buyuk Sıra numarasinin bir fazlasi. */
function nextProductOrder(categorySlug: string, db: ZenweldDatabase = getSnapshot()): number {
  return Math.max(0, ...db.products.filter((p) => p.categorySlug === categorySlug).map((p) => p.order ?? 0)) + 1;
}

export function createProduct(partial: Partial<Product>): Product {
  // Panel formlari yeni kayitta id: "" gonderir; bos metin de "id yok"
  // sayilir (?? kullanilsaydi kayit bos id ile yazilirdi).
  const id = partial.id || uid("p");
  const categorySlug = partial.categorySlug ?? "cok-fonksiyonlu-kaynak-makineleri";
  const product: Product = {
    id,
    slug: partial.slug ?? id,
    sku: partial.sku ?? "ZW-YENI",
    name: partial.name ?? "Yeni Ürün",
    section: partial.section ?? "ekipmanlar",
    categorySlug,
    processes: partial.processes ?? [],
    shortDescription: partial.shortDescription ?? "",
    description: partial.description ?? "",
    priceExVat: partial.priceExVat ?? 0,
    // Yeni urun olustururken girilen kampanya kaybolmasin.
    discount: partial.discount,
    vatRate: partial.vatRate ?? 20,
    currency: "TRY",
    images: partial.images ?? [],
    specs: partial.specs ?? [],
    inTheBox: partial.inTheBox ?? [],
    highlights: partial.highlights ?? [],
    // Sira verilmediyse kategorisinin sonuna eklenir.
    order: partial.order ?? nextProductOrder(categorySlug),
    warrantyMonths: partial.warrantyMonths ?? DEFAULT_WARRANTY_MONTHS,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    active: partial.active ?? true,
    options: partial.options,
    filterValues: partial.filterValues,
    modelCode: partial.modelCode,
    brand: partial.brand,
    manualUrl: partial.manualUrl,
    seo: partial.seo,
  };
  mutate((db) => {
    // Yeni link baska bir kaydin eski linkiyse o yonlendirme kalkar.
    db.products.unshift(withPreviousSlugs(db.products, product));
  });
  return product;
}

export function deleteProduct(id: string): void {
  mutate((db) => {
    db.products = db.products.filter((p) => p.id !== id);
    db.dealerStock = db.dealerStock.filter((l) => l.productId !== id);
    db.retailerStock = db.retailerStock.filter((l) => l.productId !== id);
    db.skuAliases = db.skuAliases.filter((a) => a.productId !== id);
    db.documents.forEach((d) => {
      if (d.productId === id) delete d.productId;
    });
    db.coupons.forEach((c) => {
      c.productIds = c.productIds.filter((p) => p !== id);
    });
    // Seri numarasi kalir, urun bagi bosalir: kayit panelde "Eşleşmeyen" olur.
    db.machineSerials.forEach((m) => {
      if (m.productId !== id) return;
      delete m.productId;
      delete m.variantId;
    });
    // Veritabanindaki gibi (kod incelemesi 9.4): modelin semalari ve kurulum
    // fiyati silinir; yedek parca kalir, model bagi kalkar; videonun urun
    // bagi bosalir.
    db.schematics = db.schematics.filter((s) => s.productId !== id);
    db.servicePrices.installations = db.servicePrices.installations.filter((p) => p.productId !== id);
    db.spareParts.forEach((part) => {
      part.productIds = part.productIds.filter((p) => p !== id);
    });
    db.videos.forEach((v) => {
      if (v.productId === id) delete v.productId;
    });
  });
}
