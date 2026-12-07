"use client";

import { byProductOrder, salePriceExVat, type FilterFacet, type Product } from "@zenweld/data";
import { useT } from "@/lib/i18n-client";
import { FormRow, Select } from "@zenweld/ui";
import { newestFirst } from "@zenweld/utils";

export type SortKey = "featured" | "priceAsc" | "priceDesc" | "nameAsc" | "newest";

/**
 * Siralama da filtreler gibi adreste durur (?siralama=fiyat-artan): sayfa
 * degisince, link paylasilinca ve geri donulunce korunur (kod incelemesi
 * 8.5). "Onerilen" (varsayilan) adrese yazilmaz.
 */
export const SORT_PARAM = "siralama";
const SORT_SLUGS: Record<Exclude<SortKey, "featured">, string> = {
  priceAsc: "fiyat-artan",
  priceDesc: "fiyat-azalan",
  nameAsc: "ad",
  newest: "yeni",
};

/** Adresteki siralama; tanimadigi deger "Onerilen" sayilir. */
export function sortFromQuery(params: URLSearchParams): SortKey {
  const slug = params.get(SORT_PARAM);
  const hit = (Object.entries(SORT_SLUGS) as [SortKey, string][]).find(([, s]) => s === slug);
  return hit ? hit[0] : "featured";
}

/** Siralamayi adres parametrelerine yazar; diger parametreler korunur. */
export function writeSortToQuery(params: URLSearchParams, sort: SortKey): URLSearchParams {
  const next = new URLSearchParams(params);
  if (sort === "featured") next.delete(SORT_PARAM);
  else next.set(SORT_PARAM, SORT_SLUGS[sort]);
  return next;
}

/**
 * Kategori sayfasinin sol sutunu (telefonda Filtreler penceresi): siralama
 * ve kategorinin filtreleri. Filtrelerin kurallari: packages/data/src/filters.ts.
 */
export function ProductFilters({
  sort,
  onSortChange,
  resultCount,
  facets,
  onToggleValue,
  onClear,
  showTitle = true,
}: {
  sort: SortKey;
  onSortChange: (next: SortKey) => void;
  resultCount: number;
  /** Kategorinin filtreleri (filterFacets); filtresiz kategoride bos */
  facets: FilterFacet[];
  onToggleValue: (filterId: string, valueId: string) => void;
  /** Siralamayi ve filtre secimini sifirlar */
  onClear: () => void;
  /** Telefondaki pencerede baslik pencerenin kendisinde; burada tekrar yazilmaz */
  showTitle?: boolean;
}) {
  const t = useT();

  return (
    <div className="space-y-6">
      <div className={`flex items-center ${showTitle ? "justify-between" : "justify-end"}`}>
        {showTitle && <h3 className="font-display text-lg font-semibold uppercase">{t.filters.title}</h3>}
        <button
          onClick={onClear}
          className="text-xs font-semibold uppercase text-zw-red-600 hover:underline"
        >
          {t.filters.clear}
        </button>
      </div>

      <FormRow label={t.filters.sort}>
        <Select value={sort} onChange={(e) => onSortChange(e.target.value as SortKey)}>
          <option value="featured">{t.filters.sortFeatured}</option>
          <option value="priceAsc">{t.filters.sortPriceAsc}</option>
          <option value="priceDesc">{t.filters.sortPriceDesc}</option>
          <option value="nameAsc">{t.filters.sortNameAsc}</option>
          <option value="newest">{t.filters.sortNewest}</option>
        </Select>
      </FormRow>

      {facets.map((f) => (
        <fieldset key={f.id}>
          <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-zw-grey-600">{f.name}</legend>
          <div className="space-y-1.5">
            {f.values.map((v) => {
              // Secilirse hic urun kalmayacak deger soluk; secili olan her zaman kaldirilabilir.
              const disabled = v.count === 0 && !v.selected;
              return (
                <label
                  key={v.id}
                  className={`flex items-center gap-2 text-sm ${
                    disabled ? "cursor-not-allowed text-zw-grey-400" : "cursor-pointer text-zw-ink"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-zw-red-600"
                    checked={v.selected}
                    disabled={disabled}
                    onChange={() => onToggleValue(f.id, v.id)}
                  />
                  <span>{v.label}</span>
                  {v.count !== null && <span className="text-xs text-zw-grey-500">({v.count})</span>}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}


      <div className="rounded-[4px] bg-zw-grey-50 px-3 py-2 text-sm text-zw-grey-600">
        {t.filters.productCount.replace("{count}", String(resultCount))}
      </div>
    </div>
  );
}

/**
 * Siralama. Fiyata gore siralama musterinin GORDUGU fiyatla (kampanya
 * uygulanmis) yapilir; aksi halde "fiyata gore artan" listede indirimli urun
 * yanlis sirada durur.
 */
export function sortProducts(items: Product[], sort: SortKey, now?: Date): Product[] {
  const price = (p: Product) => salePriceExVat(p, now);
  const sorted = [...items];
  switch (sort) {
    case "priceAsc":
      sorted.sort((a, b) => price(a) - price(b));
      break;
    case "priceDesc":
      sorted.sort((a, b) => price(b) - price(a));
      break;
    case "nameAsc":
      sorted.sort((a, b) => a.name.localeCompare(b.name, "tr"));
      break;
    case "newest":
      sorted.sort((a, b) => newestFirst(a.createdAt, b.createdAt));
      break;
    default:
      // "Önerilen": panelde verilen Sıra numarasi.
      sorted.sort(byProductOrder);
      break;
  }
  return sorted;
}
