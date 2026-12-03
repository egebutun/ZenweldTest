"use client";

import MiniSearch, { type SearchResult as MiniSearchResult } from "minisearch";
import { salePriceExVat, type ZenweldDatabase } from "@zenweld/data";
import { listBlogPosts, listEvents, listNews, listProducts } from "@zenweld/store";
import { priceWithVat } from "@zenweld/utils";
import { tr } from "@zenweld/i18n";
import { trNormalize, trTokenize } from "./tr-normalize";
import { expandQuery } from "./synonyms";
import { categoryHref } from "@/lib/catalog";

/**
 * ARAMA MOTORU
 *
 * Gercek Elasticsearch bir sunucu gerektirdigi icin (bu projede backend yok)
 * tarayicida calisan MiniSearch kullaniyoruz. MiniSearch, Elasticsearch ile
 * ayni BM25 skorlama algoritmasini uygular; ustune:
 *   - yazim hatasi toleransi (fuzzy / edit distance)
 *   - on-ek eslesmesi (prefix)
 *   - alan agirliklandirma (urun adi > kategori > aciklama)
 *   - Turkce karakter normalizasyonu
 *   - esanlamli sozlugu ile sorgu genisletme
 * ekliyoruz.
 *
 * ILERIDE: Bu dosyadaki search() imzasini koruyarak govdeyi gercek bir
 * Elasticsearch/Typesense/Algolia cagrisiyla degistirmek yeterlidir.
 */

export type SearchDocType = "product" | "category" | "page" | "article";

export interface SearchDoc {
  id: string;
  type: SearchDocType;
  title: string;
  subtitle: string;
  body: string;
  sku: string;
  href: string;
  image?: string;
  /** Urunlerde KDV dahil satis fiyati (urunun kendi KDV orani ile) */
  price?: number;
}

export interface SearchHit extends SearchDoc {
  score: number;
  /**
   * Basligin sorguyla iliskisi: "exact" ad aynen yazildi (ya da tam urun
   * kodu), "prefix" ad yazilanla basliyor. Boyle sonuclar en ustte durur.
   */
  match?: "exact" | "prefix";
}

/**
 * Sabit sayfalar: menudeki adi ve kisa aciklamasi (tr) ile; anahtar
 * kelimeler yalnizca bulunmak icin aranir, gorunmez.
 */
const STATIC_PAGES: { id: string; title: string; description: string; keywords: string; href: string }[] = [
  { id: "page-teklif", title: tr.quote.title, description: "Kurumsal alımda vadeli ödeme ve çek ile ödeme seçenekleri", keywords: "kurumsal vadeli çek ödeme", href: "/teklif-al" },
  { id: "page-bayi", title: tr.nav.findDealer, description: tr.support.dealerCardText, keywords: "nereden alabilirim bayi bul harita satış noktası servis", href: "/yetkili-bayi-ve-servis-agi" },
  { id: "page-garanti-sorgula", title: tr.nav.warrantyCheck, description: tr.explore.checkWarrantyDesc, keywords: "garanti sorgula seri numarası", href: "/garanti/sorgulama" },
  { id: "page-garanti-kayit", title: tr.nav.warrantyRegister, description: tr.explore.registerWarrantyDesc, keywords: "uzatma kayıt", href: "/garanti/kayit" },
  { id: "page-garanti-kosullar", title: tr.nav.warrantyTerms, description: tr.nav.warrantyTermsDesc, keywords: "garanti süresi kapsam şartlar", href: "/garanti/kosullar" },
  { id: "page-servis", title: tr.service.title, description: tr.service.menuText, keywords: "servis tamir arıza bakım onarım", href: "/servis-talebi" },
  { id: "page-msds", title: tr.explore.msds, description: tr.explore.msdsDesc, keywords: "malzeme güvenlik bilgi formu", href: "/msds" },
  { id: "page-sertifika", title: tr.explore.batchCertificates, description: tr.explore.batchCertificatesDesc, keywords: "uygunluk belgesi", href: "/parti-sertifikalari" },
  { id: "page-secici", title: tr.explore.productSelector, description: tr.explore.productSelectorDesc, keywords: "hangi makine bana uygun", href: "/urun-secici" },
  { id: "page-iletisim", title: tr.support.contactTitle, description: tr.support.contactCardText, keywords: "destek yardım telefon adres", href: "/iletisim" },
  { id: "page-sss", title: tr.support.faqTitle, description: tr.support.faqCardText, keywords: "sss", href: "/sss" },
  { id: "page-hakkimizda", title: tr.explore.about, description: tr.explore.aboutDesc, keywords: "kurumsal şirket", href: "/hakkimizda" },
  { id: "page-blog", title: tr.explore.blog, description: tr.explore.blogDesc, keywords: "yazılar rehber ipuçları", href: "/blog" },
  { id: "page-etkinlikler", title: tr.explore.events, description: tr.explore.eventsDesc, keywords: "etkinlik takvimi fuar fuarlar", href: "/etkinlikler" },
  { id: "page-haberler", title: tr.explore.news, description: tr.explore.newsDesc, keywords: "duyurular basın", href: "/haberler" },
];

export function buildDocuments(db: ZenweldDatabase): SearchDoc[] {
  const docs: SearchDoc[] = [];

  // Yalnizca yayindaki icerik aranir.
  listProducts(db).forEach((p) => {
    const category = db.categories.find((c) => c.slug === p.categorySlug);
    docs.push({
      id: `product:${p.id}`,
      type: "product",
      title: p.name,
      subtitle: category ? category.name : "",
      body: [
        p.shortDescription,
        p.description,
        p.processes.join(" "),
        p.modelCode ?? "",
        p.specs.map((s) => `${s.label} ${s.value}`).join(" "),
        // Paneldeki SEO sekmesinin anahtar kelimeleri
        p.seo?.keywords?.join(" ") ?? "",
      ].join(" "),
      // Seçenekli urun kombinasyon kodlariyla da bulunur (SAP kodu, ör. ZW30100000012).
      sku: [p.sku, ...(p.options?.variants.map((v) => v.sku) ?? [])].join(" "),
      href: `/urun/${p.slug}`,
      image: p.images[0]?.url,
      // Sonuclarda musterinin odeyecegi (kampanyali, KDV dahil) fiyat gorunur.
      // Arama yalnizca kullanici acinca cizildigi icin anlik saat kullanilir.
      price: priceWithVat(salePriceExVat(p), p.vatRate),
    });
  });

  db.categories.forEach((c) => {
    docs.push({
      id: `category:${c.id}`,
      type: "category",
      title: c.name,
      subtitle: c.description,
      body: `${c.name} ${c.description} ${c.group} ${c.seo?.keywords?.join(" ") ?? ""}`,
      sku: "",
      href: categoryHref(c),
    });
  });

  listEvents(db).forEach((e) => {
    docs.push({
      id: `article:event-${e.id}`,
      type: "article",
      title: e.title,
      subtitle: `${e.venue} · ${e.city}`,
      body: `${e.summary} ${e.description} ${e.city} ${e.country} ${e.seo?.keywords?.join(" ") ?? ""}`,
      sku: "",
      href: `/etkinlikler/${e.slug}`,
      image: e.logoUrl,
    });
  });

  listNews(db).forEach((n) => {
    docs.push({
      id: `article:news-${n.id}`,
      type: "article",
      title: n.title,
      subtitle: n.summary,
      body: `${n.summary} ${n.body} ${n.seo?.keywords?.join(" ") ?? ""}`,
      sku: "",
      href: `/haberler/${n.slug}`,
      image: n.coverUrl,
    });
  });

  listBlogPosts(db).forEach((b) => {
    docs.push({
      id: `article:${b.id}`,
      type: "article",
      title: b.title,
      subtitle: b.category,
      body: `${b.excerpt} ${b.seo?.keywords?.join(" ") ?? ""}`,
      sku: "",
      href: `/blog/${b.slug}`,
      image: b.coverUrl,
    });
  });

  STATIC_PAGES.forEach((p) => {
    docs.push({
      id: p.id,
      type: "page",
      title: p.title,
      subtitle: p.description,
      body: `${p.title} ${p.description} ${p.keywords}`,
      sku: "",
      href: p.href,
    });
  });

  return docs;
}

export function createIndex(docs: SearchDoc[]): MiniSearch<SearchDoc> {
  const mini = new MiniSearch<SearchDoc>({
    idField: "id",
    fields: ["title", "sku", "subtitle", "body"],
    storeFields: ["id", "type", "title", "subtitle", "href", "image", "price", "sku"],
    processTerm: (term) => {
      const normalized = trNormalize(term);
      return normalized.length > 1 || /\d/.test(normalized) ? normalized : null;
    },
    tokenize: (text) => trTokenize(text),
    searchOptions: {
      boost: { title: 4, sku: 3, subtitle: 2, body: 1 },
      prefix: true,
      fuzzy: 0.2,
      combineWith: "OR",
    },
  });
  mini.addAll(docs);
  return mini;
}

export interface SearchOptions {
  limit?: number;
  types?: SearchDocType[];
}

export function search(
  index: MiniSearch<SearchDoc>,
  rawQuery: string,
  options: SearchOptions = {},
): SearchHit[] {
  const normalized = trNormalize(rawQuery);
  if (normalized.length === 0) return [];

  const expanded = expandQuery(normalized).join(" ");

  const results = index.search(expanded, {
    prefix: true,
    fuzzy: (term) => (term.length <= 3 ? 0 : 0.25),
    boost: { title: 4, sku: 3, subtitle: 2, body: 1 },
    combineWith: "OR",
  }) as (MiniSearchResult & SearchDoc)[];

  const filtered = options.types
    ? results.filter((r) => options.types!.includes(r.type))
    : results;

  // Adi aynen yazilan (ya da tam urun kodu) en ustte, adi yazilanla baslayan
  // hemen altinda; gerisi puan sirasinda (H26). Ör. "garanti kaydi" Garanti
  // Kaydi sayfasini, "forcearc 200" ForceArc 200 MMA'yi ilk siraya getirir.
  const matchOf = (r: SearchDoc): SearchHit["match"] => {
    const title = trNormalize(r.title);
    if (title === normalized || r.sku.split(" ").some((code) => trNormalize(code) === normalized)) return "exact";
    if (title.startsWith(`${normalized} `) || (normalized.length >= 3 && title.startsWith(normalized))) return "prefix";
    return undefined;
  };
  const RANK = { exact: 0, prefix: 1 } as const;
  const ranked = filtered
    .map((r) => ({ r, match: matchOf(r) }))
    .sort((a, b) => (a.match ? RANK[a.match] : 2) - (b.match ? RANK[b.match] : 2) || b.r.score - a.r.score);

  return ranked.slice(0, options.limit ?? 50).map(({ r, match }) => ({
    id: r.id,
    type: r.type,
    title: r.title,
    subtitle: r.subtitle,
    body: "",
    sku: r.sku,
    href: r.href,
    image: r.image,
    price: r.price,
    score: r.score,
    ...(match ? { match } : {}),
  }));
}

/** "Bunu mu demek istediniz?" onerileri. */
export function suggest(index: MiniSearch<SearchDoc>, rawQuery: string, limit = 5): string[] {
  const normalized = trNormalize(rawQuery);
  if (normalized.length < 2) return [];
  return index
    .autoSuggest(normalized, { fuzzy: 0.3, prefix: true })
    .slice(0, limit)
    .map((s) => s.suggestion);
}
