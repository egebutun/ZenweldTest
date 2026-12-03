"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, Package, FolderOpen, FileText, File, ChevronRight } from "lucide-react";
import { useSearch } from "@/lib/search/use-search";
import { useT } from "@/lib/i18n-client";
import { formatPrice } from "@zenweld/utils";
import { ProductImage, useDialogFocus } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { SECTION_TITLES } from "@/lib/catalog";
import type { SearchDocType, SearchHit } from "@/lib/search/search-client";

const ICONS: Record<SearchDocType, typeof Package> = {
  product: Package,
  category: FolderOpen,
  article: FileText,
  page: File,
};

/**
 * ARAMA PENCERESI
 *
 * Yalnizca acikken ekranda bulunur (Header, ilk acilista bu dosyayi ve
 * arama kutuphanesini ayrica yukler). Boylece arama dizini her sayfa
 * acilisinda degil, yalnizca kullanici aramaya basladiginda kurulur.
 *
 * Pencere davranisi sitenin diger pencereleriyle ayni (useDialogFocus):
 * odak arama kutusuna gelir ve pencerede doner, Esc kapatir, arkadaki sayfa
 * kaymaz ve etkisizdir, kapaninca odak Ara dugmesine doner.
 *
 * Sonuclar (H26): adi aynen ya da yazilanla baslayan ilk sonuc en ustte
 * "En iyi eslesme" olarak durur; gruplar en iyi sonuclarinin sirasiyla
 * dizilir (garanti yazinca Sayfalar urunlerden once gelir).
 *
 * Kutu bosken ve sonuc yokken (H27) arama sayfasindaki gibi sik aranan
 * konular ve dort bolum, ayrica Garanti Kaydi, Servis Talebi ve bayi bulucu
 * kisayollari durur. Telefonda pencere ekranin tamamidir; Tumunu Gor
 * sonuclar kaysa da pencerenin altinda kalir.
 */
export function SearchOverlay({ onClose }: { onClose: () => void }) {
  const t = useT();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocus(panelRef, true, onClose, { initialFocus: inputRef });

  const { hits, suggestions } = useSearch(query, 24);

  // En iyi eslesme (varsa) ve kalanlar ture gore; gruplar ilk sonuclarinin sirasiyla.
  const { best, groups, flat } = useMemo(() => {
    const best = hits[0]?.match ? hits[0] : undefined;
    const groups: { type: SearchDocType; items: SearchHit[] }[] = [];
    for (const hit of best ? hits.slice(1) : hits) {
      const group = groups.find((g) => g.type === hit.type);
      if (group) group.items.push(hit);
      else groups.push({ type: hit.type, items: [hit] });
    }
    return { best, groups, flat: [...(best ? [best] : []), ...groups.flatMap((g) => g.items)] };
  }, [hits]);

  useEffect(() => setActiveIndex(0), [query]);

  const go = (path: string) => {
    onClose();
    router.push(path);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, flat.length - 1));
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (flat[activeIndex]) go(flat[activeIndex].href);
      else if (query.trim()) go(`/arama?q=${encodeURIComponent(query)}`);
    }
  };

  const sectionTitles: Record<SearchDocType, string> = {
    product: t.search.products,
    category: t.search.categories,
    article: t.search.articles,
    page: t.search.pages,
  };

  const row = (hit: SearchHit) => {
    const index = flat.indexOf(hit);
    const Icon = ICONS[hit.type];
    return (
      <button
        key={hit.id}
        onClick={() => go(hit.href)}
        onMouseEnter={() => setActiveIndex(index)}
        className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${
          index === activeIndex ? "bg-zw-grey-100" : "hover:bg-zw-grey-50"
        }`}
      >
        {hit.type === "product" ? (
          <ProductImage
            src={hit.image}
            alt={hit.title}
            label={hit.title}
            className="h-11 w-11 shrink-0 rounded-zw-sm border border-zw-grey-200 object-cover"
          />
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-zw-sm bg-zw-grey-100 text-zw-grey-500">
            <Icon size={18} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-zw-ink">{hit.title}</span>
          <span className="block truncate text-xs text-zw-grey-500">{hit.subtitle}</span>
        </span>
        {hit.type === "product" && hit.price != null && (
          <span className="shrink-0 text-sm font-semibold text-zw-ink">{formatPrice(hit.price)}</span>
        )}
      </button>
    );
  };
  const groupTitle = (title: string) => (
    <div className="bg-zw-grey-50 px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider text-zw-grey-600">{title}</div>
  );
  const searched = query.trim().length >= 2;

  return (
    <div className="fixed inset-0 z-zw-search bg-black/50" onClick={onClose}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.common.search}
        tabIndex={-1}
        className="mx-auto flex h-dvh w-full max-w-3xl flex-col bg-white shadow-2xl outline-none sm:mt-20 sm:h-auto sm:max-h-[calc(100dvh-10rem)] sm:rounded-zw"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Arama kutusu odaktayken altinda koyu cizgi (kutunun odak gorunumu). */}
        <div className="flex shrink-0 items-center gap-3 border-b border-zw-grey-200 px-4 py-3 has-[input:focus-visible]:shadow-[inset_0_-2px_0_var(--color-zw-ink)]">
          <Search size={20} aria-hidden className="shrink-0 text-zw-grey-500" />
          <input
            ref={inputRef}
            aria-label={t.search.placeholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={t.search.placeholder}
            className="h-10 w-full border-0 text-base outline-none placeholder:text-zw-grey-500"
          />
          <button
            onClick={onClose}
            aria-label={t.common.close}
            className="-mr-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-zw-sm text-zw-grey-500 hover:bg-zw-grey-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {searched && flat.length === 0 && (
            <div className="px-4 pt-8 text-center" data-arama-sonucsuz>
              <p className="font-display text-lg font-semibold uppercase">{t.search.noResultsTitle}</p>
              <p className="mt-1 text-sm text-zw-grey-600">{t.search.noResultsText}</p>
              {suggestions.length > 0 && (
                <div className="mt-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zw-grey-600">{t.search.didYouMean}</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {suggestions.map((s) => (
                      <button
                        key={s}
                        onClick={() => setQuery(s)}
                        className="min-h-11 rounded-full border border-zw-grey-300 px-4 text-sm hover:border-zw-red-600 hover:text-zw-red-600"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {(!searched || flat.length === 0) && (
            <NextSteps hint={!searched} onSearch={setQuery} onNavigate={onClose} />
          )}

          {best && (
            <div className="border-b border-zw-grey-100" data-arama-en-iyi>
              {groupTitle(t.search.bestMatch)}
              {row(best)}
            </div>
          )}
          {groups.map(({ type, items }) => (
            <div key={type} className="border-b border-zw-grey-100 last:border-0">
              {groupTitle(sectionTitles[type])}
              {items.map(row)}
            </div>
          ))}
        </div>

        {flat.length > 0 && (
          <button
            onClick={() => go(`/arama?q=${encodeURIComponent(query)}`)}
            className="w-full shrink-0 border-t border-zw-grey-200 bg-zw-grey-50 px-4 py-3 text-sm font-semibold uppercase tracking-wide text-zw-red-700 hover:bg-zw-grey-100 pointer-coarse:min-h-11"
          >
            {t.common.viewAll} ({hits.length})
          </button>
        )}
      </div>
    </div>
  );
}

const SECTIONS = ["ekipmanlar", "guvenlik", "aksesuarlar", "dolgu-metalleri"] as const;

/**
 * Kutu bosken ya da sonuc yokken yol gosteren kisim: arama sayfasiyla ayni
 * sik aranan konular (basinca aranir) ve dort bolum; ayrica en cok aranan
 * uc sayfa (Garanti Kaydi, Servis Talebi, bayi bulucu).
 */
function NextSteps({ hint, onSearch, onNavigate }: { hint: boolean; onSearch: (q: string) => void; onNavigate: () => void }) {
  const t = useT();
  const heading = "mb-2 text-[11px] font-bold uppercase tracking-wider text-zw-grey-600";
  const chip = "inline-flex min-h-11 items-center rounded-full border border-zw-grey-300 px-4 text-sm font-semibold text-zw-ink transition-colors hover:border-zw-red-600 hover:text-zw-red-600";
  const rowLink = "flex min-h-11 items-center justify-between gap-2 border-b border-zw-grey-100 text-sm font-semibold text-zw-ink hover:text-zw-red-700";
  const shortcuts = [
    { href: "/garanti/kayit", label: t.nav.warrantyRegister },
    { href: "/servis-talebi", label: t.service.title },
    { href: "/yetkili-bayi-ve-servis-agi", label: t.nav.findDealerService },
  ];
  return (
    <div className="space-y-6 px-4 py-6" data-arama-yollar>
      {hint && <p className="text-sm text-zw-grey-600">{t.search.hint}</p>}
      <div>
        <p className={heading}>{t.search.noResultsPopular}</p>
        <div className="flex flex-wrap gap-2">
          {t.nextSteps.popularSearches.map((q) => (
            <button key={q} type="button" onClick={() => onSearch(q)} className={chip}>
              {q}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <p className={heading}>{t.search.noResultsSections}</p>
          {SECTIONS.map((s) => (
            <Link key={s} href={`/${s}`} onClick={onNavigate} className={rowLink}>
              {SECTION_TITLES[s]}
              <ChevronRight size={16} aria-hidden className="shrink-0 text-zw-grey-500" />
            </Link>
          ))}
        </div>
        <div>
          <p className={heading}>{t.search.quickLinks}</p>
          {shortcuts.map((l) => (
            <Link key={l.href} href={l.href} onClick={onNavigate} className={rowLink}>
              {l.label}
              <ChevronRight size={16} aria-hidden className="shrink-0 text-zw-grey-500" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
