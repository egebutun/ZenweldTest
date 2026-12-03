"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, Search } from "lucide-react";
import { PRODUCTS_PER_PAGE, pageCount, pageItems, parsePageNumber } from "@zenweld/data";
import { findProductById, useDatabase } from "@zenweld/store";
import { Button, ProductImage } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { LinkTiles } from "@/components/common/LinkTiles";
import { SECTION_TITLES } from "@/lib/catalog";
import { ProductGrid } from "@/components/product/ProductGrid";
import { Pager } from "@/components/common/Pager";
import { useSearch } from "@/lib/search/use-search";
import type { SearchHit } from "@/lib/search/search-client";
import { useT } from "@/lib/i18n-client";

/**
 * ARAMA SAYFASI (/arama?q=...)
 *
 * Sonuclar ture gore gruplanir: once Urunler, sonra Kategoriler, Yazilar
 * (blog, haber, etkinlik) ve Sayfalar. Sonuc sayisinin altindaki satir her
 * grubun adini ve sayisini gosterir, gruba atlatir: telefonda uzun urun
 * listesinin altindaki gruplara kaydirmadan gidilir. Sonuc yoksa ya da kutu
 * bossa dort bolum ve sik aranan konular baglanti olarak gosterilir.
 */
type GroupId = "urunler" | "kategoriler" | "yazilar" | "sayfalar";

const TOP_SECTIONS = ["ekipmanlar", "guvenlik", "aksesuarlar", "dolgu-metalleri"] as const;

function SearchPageInner() {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const db = useDatabase();
  const initial = params.get("q") ?? "";
  const [input, setInput] = useState(initial);
  const [query, setQuery] = useState(initial);

  useEffect(() => {
    setInput(initial);
    setQuery(initial);
  }, [initial]);

  const run = (q: string) => {
    setInput(q);
    setQuery(q);
    router.replace(`/arama?q=${encodeURIComponent(q)}`);
  };

  const { hits, suggestions } = useSearch(query, 60);
  const searched = query.trim().length >= 2;

  const products = hits
    .filter((h) => h.type === "product")
    .map((h) => findProductById(h.id.replace("product:", ""), db))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  const categories = hits.filter((h) => h.type === "category");
  const articles = hits.filter((h) => h.type === "article");
  const pages = hits.filter((h) => h.type === "page");

  const groups: { id: GroupId; label: string; count: number }[] = [
    { id: "urunler" as const, label: t.search.products, count: products.length },
    { id: "kategoriler" as const, label: t.search.categories, count: categories.length },
    { id: "yazilar" as const, label: t.search.articles, count: articles.length },
    { id: "sayfalar" as const, label: t.search.pages, count: pages.length },
  ].filter((g) => g.count > 0);

  // Urun sonuclari sayfa basina 24 (?sayfa=<n>; arama sayfasi Google'a kapali; K-124).
  const page = Math.min(parsePageNumber(params.get("sayfa")) ?? 1, pageCount(products.length, PRODUCTS_PER_PAGE));
  const pageHref = (n: number) => `/arama?q=${encodeURIComponent(query)}${n > 1 ? `&sayfa=${n}` : ""}`;

  return (
    <div className="zw-container py-10">
      <h1 className="font-display text-4xl font-bold uppercase">{t.search.title}</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(input);
        }}
        className="mt-5 flex max-w-2xl gap-2"
        role="search"
      >
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-zw-grey-500"
          />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.search.placeholder}
            aria-label={t.search.placeholder}
            className="h-12 w-full rounded-[4px] border border-zw-grey-500 pl-10 pr-4 text-sm outline-none placeholder:text-zw-grey-500 focus:border-zw-ink focus:ring-1 focus:ring-zw-ink max-sm:text-base"
          />
        </div>
        <Button type="submit" size="lg">
          {t.common.search}
        </Button>
      </form>

      {(!searched || hits.length === 0) && <p className="mt-3 text-xs text-zw-grey-500">{t.search.hint}</p>}

      {searched && hits.length > 0 && (
        <>
          <p className="mt-6 text-sm text-zw-grey-600">
            {t.search.resultsFor.replace("{query}", query).replace("{count}", String(hits.length))}
          </p>
          {/* Gruplara atlama satiri: ad ve sayi; tek grup varsa gerek yok. */}
          {groups.length > 1 && (
            <nav aria-label={t.search.groupsLabel} className="mt-3">
              <ul className="flex flex-wrap gap-2">
                {groups.map((g) => (
                  <li key={g.id}>
                    <a
                      href={`#sonuc-${g.id}`}
                      className="inline-flex h-10 items-center gap-2 rounded-[4px] border border-zw-grey-300 bg-white pl-3 pr-2 text-sm font-semibold text-zw-ink transition-colors hover:border-zw-ink pointer-coarse:h-11"
                    >
                      {g.label}
                      <span className="rounded-full bg-zw-grey-100 px-2 py-0.5 text-xs font-semibold text-zw-grey-700">{g.count}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </>
      )}

      {(!searched || hits.length === 0) && <NextSteps searched={searched} suggestions={suggestions} onSuggest={run} />}

      {products.length > 0 && (
        <section id="sonuc-urunler" aria-labelledby="sonuc-urunler-baslik" className="mt-8 scroll-mt-6">
          <GroupHeading id="sonuc-urunler-baslik" label={t.search.products} count={products.length} />
          <ProductGrid products={pageItems(products, page, PRODUCTS_PER_PAGE)} />
          <Pager page={page} pageCount={pageCount(products.length, PRODUCTS_PER_PAGE)} basePath="/arama" hrefFor={pageHref} />
        </section>
      )}

      {categories.length > 0 && (
        <HitSection id="kategoriler" label={t.search.categories} hits={categories} />
      )}
      {articles.length > 0 && <HitSection id="yazilar" label={t.search.articles} hits={articles} />}
      {pages.length > 0 && <HitSection id="sayfalar" label={t.search.pages} hits={pages} />}
    </div>
  );
}

function GroupHeading({ id, label, count }: { id: string; label: string; count: number }) {
  return (
    <h2 id={id} className="mb-4 flex items-baseline gap-2 font-display text-2xl font-bold uppercase">
      {label}
      <span className="font-sans text-base font-semibold text-zw-grey-500">{count}</span>
    </h2>
  );
}

/** Kategori, yazi ve sayfa sonuclari: tek satirlik baglanti kutulari. */
function HitSection({ id, label, hits }: { id: GroupId; label: string; hits: SearchHit[] }) {
  const t = useT();
  // Yazilarin turu adresinden anlasilir (blog, haber, etkinlik).
  const kind = (href: string) =>
    href.startsWith("/blog/")
      ? t.search.kindBlog
      : href.startsWith("/haberler/")
        ? t.search.kindNews
        : href.startsWith("/etkinlikler/")
          ? t.search.kindEvent
          : undefined;
  return (
    <section id={`sonuc-${id}`} aria-labelledby={`sonuc-${id}-baslik`} className="mt-12 scroll-mt-6">
      <GroupHeading id={`sonuc-${id}-baslik`} label={label} count={hits.length} />
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {hits.map((hit) => (
          <li key={hit.id}>
            <Link
              href={hit.href}
              className="flex h-full min-h-16 items-center gap-3 rounded-[4px] border border-zw-grey-200 p-3 transition-colors hover:border-zw-ink"
            >
              {hit.image && (
                <ProductImage
                  src={hit.image}
                  alt=""
                  label={hit.title}
                  className="h-12 w-12 shrink-0 rounded-[3px] object-cover"
                />
              )}
              <span className="min-w-0 flex-1">
                {kind(hit.href) && (
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-zw-grey-500">{kind(hit.href)}</span>
                )}
                <span className="line-clamp-2 font-semibold leading-snug">{hit.title}</span>
                {hit.subtitle && <span className="mt-0.5 block truncate text-xs text-zw-grey-600">{hit.subtitle}</span>}
              </span>
              <ChevronRight size={18} className="shrink-0 text-zw-grey-500" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Sonuc yoksa: "Sonuc bulunamadi", varsa oneriler; kutu bossa yalnizca yol
 * gosteren kisim. Ikisinde de dort bolum ve sik aranan konular baglanti olur.
 */
function NextSteps({
  searched,
  suggestions,
  onSuggest,
}: {
  searched: boolean;
  suggestions: string[];
  onSuggest: (q: string) => void;
}) {
  const t = useT();
  return (
    <div className="mt-8 max-w-3xl" {...(searched ? { "data-arama-bos": "" } : { "data-arama-baslangic": "" })}>
      {searched && (
        <>
          <h2 className="font-display text-2xl font-bold uppercase">{t.search.noResultsTitle}</h2>
          <p className="mt-2 text-zw-grey-600">{t.search.noResultsText}</p>
          {suggestions.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-sm text-zw-grey-600">{t.search.didYouMean}</span>
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onSuggest(s)}
                  className="rounded-full border border-zw-grey-300 px-3 py-1.5 text-sm hover:border-zw-red-600 hover:text-zw-red-600"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      <h3 className={`mb-3 text-sm font-semibold uppercase tracking-wide text-zw-grey-600 ${searched ? "mt-8" : ""}`}>{t.search.noResultsSections}</h3>
      <LinkTiles links={TOP_SECTIONS.map((s) => ({ href: `/${s}`, label: SECTION_TITLES[s] }))} />
      <h3 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-zw-grey-600">{t.search.noResultsPopular}</h3>
      <div className="flex flex-wrap gap-2">
        {t.nextSteps.popularSearches.map((q) => (
          <Link
            key={q}
            href={`/arama?q=${encodeURIComponent(q)}`}
            className="inline-flex min-h-11 items-center rounded-full border border-zw-grey-300 px-4 text-sm font-semibold hover:border-zw-red-600 hover:text-zw-red-600"
          >
            {q}
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="zw-container py-20">…</div>}>
      <SearchPageInner />
    </Suspense>
  );
}
