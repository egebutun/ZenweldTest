"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { PRODUCTS_PER_PAGE, pageCount, pageItems, parsePageNumber } from "@zenweld/data";
import { findProductById, useDatabase } from "@zenweld/store";
import { Button, ProductImage } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { LinkTiles } from "@/components/common/LinkTiles";
import { SECTION_TITLES } from "@/lib/catalog";
import { ProductGrid } from "@/components/product/ProductGrid";
import { Pager } from "@/components/common/Pager";
import { useSearch } from "@/lib/search/use-search";
import { useT } from "@/lib/i18n-client";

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

  const { hits, suggestions } = useSearch(query, 60);

  const productHits = hits.filter((h) => h.type === "product");
  const otherHits = hits.filter((h) => h.type !== "product");

  const products = productHits
    .map((h) => findProductById(h.id.replace("product:", ""), db))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  // Urun sonuclari sayfa basina 24 (?sayfa=<n>; arama sayfasi Google'a kapali; K-124).
  const page = Math.min(parsePageNumber(params.get("sayfa")) ?? 1, pageCount(products.length, PRODUCTS_PER_PAGE));
  const pageHref = (n: number) => `/arama?q=${encodeURIComponent(query)}${n > 1 ? `&sayfa=${n}` : ""}`;

  return (
    <div className="zw-container py-10">
      <h1 className="font-display text-4xl font-bold uppercase">{t.search.title}</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(input);
          router.replace(`/arama?q=${encodeURIComponent(input)}`);
        }}
        className="mt-5 flex max-w-2xl gap-2"
      >
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-zw-grey-400"
          />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.search.placeholder}
            className="h-12 w-full rounded-[4px] border border-zw-grey-500 pl-10 pr-4 text-sm outline-none placeholder:text-zw-grey-500 focus:border-zw-ink focus:ring-1 focus:ring-zw-ink"
          />
        </div>
        <Button type="submit" size="lg">
          {t.common.search}
        </Button>
      </form>

      <p className="mt-3 text-xs text-zw-grey-500">{t.search.hint}</p>

      {query.trim().length >= 2 && (
        <p className="mt-6 text-sm text-zw-grey-600">
          {t.search.resultsFor
            .replace("{query}", query)
            .replace("{count}", String(hits.length))}
        </p>
      )}

      {hits.length === 0 && query.trim().length >= 2 && (
        <div className="mt-8 max-w-3xl" data-arama-bos>
          <h2 className="font-display text-2xl font-bold uppercase">{t.search.noResultsTitle}</h2>
          <p className="mt-2 text-zw-grey-600">{t.search.noResultsText}</p>
          {suggestions.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-sm text-zw-grey-600">{t.search.didYouMean}</span>
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setInput(s);
                    setQuery(s);
                  }}
                  className="rounded-full border border-zw-grey-300 px-3 py-1.5 text-sm hover:border-zw-red-600 hover:text-zw-red-600"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          <h3 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-zw-grey-600">{t.search.noResultsSections}</h3>
          <LinkTiles
            links={TOP_SECTIONS.map((s) => ({ href: `/${s}`, label: SECTION_TITLES[s] }))}
          />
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
      )}

      {products.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-4 font-display text-2xl font-bold uppercase">{t.search.products}</h2>
          <ProductGrid products={pageItems(products, page, PRODUCTS_PER_PAGE)} />
          <Pager page={page} pageCount={pageCount(products.length, PRODUCTS_PER_PAGE)} basePath="/arama" hrefFor={pageHref} />
        </div>
      )}

      {otherHits.length > 0 && (
        <div className="mt-12">
          <h2 className="mb-4 font-display text-2xl font-bold uppercase">{t.search.pages}</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {otherHits.map((hit) => (
              <Link
                key={hit.id}
                href={hit.href}
                className="flex items-center gap-3 rounded-[4px] border border-zw-grey-200 p-3 transition-colors hover:border-zw-ink"
              >
                {hit.image ? (
                  <ProductImage
                    src={hit.image}
                    alt={hit.title}
                    label={hit.title}
                    className="h-12 w-12 shrink-0 rounded-[3px] object-cover"
                  />
                ) : (
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[3px] bg-zw-grey-100 text-zw-grey-500">
                    <Search size={18} />
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{hit.title}</span>
                  <span className="block truncate text-xs text-zw-grey-500">{hit.subtitle}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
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
