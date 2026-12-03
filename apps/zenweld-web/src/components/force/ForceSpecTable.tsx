"use client";

import { useState } from "react";
import { Check, Heart, X } from "lucide-react";
import type { Product } from "@zenweld/data";
import { isProductInStock, useDatabase } from "@zenweld/store";
import { ProductImage } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { CardCartButton, ProductPrice } from "@/components/product/ProductCard";
import { useFavourites } from "@/lib/favourites";
import { FORCE_SHOWCASE, FORCE_SPEC_ROWS, type ForceMachine, type ForceMachineKey } from "@/lib/force";
import { useT } from "@/lib/i18n-client";

/**
 * FORCE TEKNIK OZELLIKLER (sayfanin en alti)
 *
 * Tanitilan dort makinenin katalogdaki teknik tablosu (degerler i18n ›
 * forcePage.machines[].specs; urun kayitlarindaki teknik ozellikler
 * kullanilmaz). Ustte makineler isaretlenir; tablo yalnizca isaretlenenleri
 * sayfadaki sirayla yan yana gosterir (acilista dordu de secili). Her
 * kolonun ustunde fotograf, tur ve ad (kolonu cikaran carpi), altinda urun
 * kaydindan fiyat, Sepete Ekle ve favori kalbi; urun yayinda degilse "—".
 *
 * Telefonda (640 px alti) satir adlari kolon kaplamaz: her ozellik tam
 * genislikte, altinda makinelerin degerleri yan yana; makine adlari sayfa
 * kayarken ustte sabit (yana kaydirma yok). Fiyat, Sepete Ekle ve kalp
 * tablonun altinda makine makine. 640 px'ten itibaren tablo; satir adlari
 * solda sabit, dar ekranda tablo yana kayar.
 */
export function ForceSpecTable({ products }: { products: Record<ForceMachineKey, Product | undefined> }) {
  const f = useT().forcePage;
  const [picked, setPicked] = useState<ForceMachineKey[]>(() => FORCE_SHOWCASE.map((m) => m.key));

  const selected = FORCE_SHOWCASE.filter((m) => picked.includes(m.key));
  const toggle = (key: ForceMachineKey) =>
    setPicked((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));

  return (
    <div className="flex flex-col gap-6">
      {/* Makine secimi */}
      <div className="rounded-[6px] border border-zw-grey-200 bg-white p-4 shadow-[0_20px_60px_-40px_rgb(20_22_25/0.35)] sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h3 className="font-display text-xl font-bold uppercase text-zw-ink">{f.tablePick}</h3>
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => setPicked([])}
              className="text-sm font-semibold text-zw-grey-600 underline-offset-4 hover:text-zw-ink hover:underline"
            >
              {f.tableClear}
            </button>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {FORCE_SHOWCASE.map((m) => {
            const on = picked.includes(m.key);
            return (
              <label
                key={m.key}
                className={`inline-flex cursor-pointer select-none items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-zw-red-600 ${
                  on ? "border-zw-ink bg-zw-ink text-white" : "border-zw-grey-300 text-zw-grey-800 hover:border-zw-ink"
                }`}
              >
                <input type="checkbox" checked={on} onChange={() => toggle(m.key)} className="sr-only" />
                <span
                  aria-hidden="true"
                  className={`flex h-4 w-4 items-center justify-center rounded-full border ${on ? "border-zw-red-500 bg-zw-red-600" : "border-current"}`}
                >
                  {on && <Check size={11} strokeWidth={3} />}
                </span>
                {m.name}
              </label>
            );
          })}
        </div>
      </div>

      {selected.length === 0 ? (
        <p className="rounded-[6px] border border-dashed border-zw-grey-300 bg-white px-6 py-12 text-center text-zw-grey-600">{f.tableEmpty}</p>
      ) : (
        <>
          <div className="sm:hidden">
            <SpecList machines={selected} products={products} />
          </div>
          <div className="hidden sm:block">
            <Table machines={selected} products={products} onRemove={toggle} />
          </div>
        </>
      )}
    </div>
  );
}

function Table({
  machines,
  products,
  onRemove,
}: {
  machines: ForceMachine[];
  products: Record<ForceMachineKey, Product | undefined>;
  onRemove: (key: ForceMachineKey) => void;
}) {
  const f = useT().forcePage;

  const labelCell =
    "sticky left-0 z-10 w-[128px] border-r border-zw-grey-200 px-3 py-3.5 text-left align-top text-xs font-semibold uppercase tracking-[0.06em] text-zw-grey-500 lg:w-[210px] lg:px-6";
  const cell = "border-l border-zw-grey-100 px-3 py-3.5 align-top text-sm font-medium leading-snug text-zw-ink lg:px-6";

  return (
    <div className="overflow-x-auto overscroll-x-contain rounded-[6px] border border-zw-grey-200 bg-white shadow-[0_30px_80px_-40px_rgb(20_22_25/0.35)]">
      {/* Kolonlar esit ve en az 150 px: fiyat, adet ve Sepete Ekle sigar;
          daha dar ekranda tablo yana kayar (yazilar kesilmez). */}
      <table className="w-full table-fixed border-separate border-spacing-0 text-left" style={{ minWidth: 128 + machines.length * 150 }}>
        <thead>
          <tr>
            <th scope="col" className={`${labelCell} bg-white align-bottom`}>
              {f.tableModel}
            </th>
            {machines.map((m) => {
              const product = products[m.key];
              const head = (
                <>
                  <div className="flex h-28 items-end justify-center sm:h-36">
                    <ProductImage
                      src={m.image}
                      alt={m.name}
                      label={m.name}
                      className="max-h-28 max-w-[85%] object-contain transition-transform duration-300 group-hover:scale-105 sm:max-h-36"
                    />
                  </div>
                  <span className="mt-4 block text-[11px] font-bold uppercase tracking-[0.16em] text-zw-red-600">{f.machines[m.key].method}</span>
                  <span data-model className="mt-1 block font-display text-xl font-bold leading-tight text-zw-ink group-hover:text-zw-red-600 sm:text-2xl">
                    {m.name}
                  </span>
                </>
              );
              return (
                <th key={m.key} scope="col" className={`${cell} relative bg-white pb-5 pt-4 text-left`}>
                  <button
                    type="button"
                    onClick={() => onRemove(m.key)}
                    aria-label={`${m.name}: ${f.tableRemove}`}
                    title={f.tableRemove}
                    className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-zw-grey-400 transition-colors hover:bg-zw-grey-100 hover:text-zw-ink"
                  >
                    <X size={16} />
                  </button>
                  {product ? (
                    <Link href={`/urun/${product.slug}`} className="group block">
                      {head}
                    </Link>
                  ) : (
                    <div>{head}</div>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>

        <tbody>
          {FORCE_SPEC_ROWS.map((row, i) => (
            <tr key={row} className={i % 2 ? "bg-white" : "bg-zw-grey-50"}>
              <th scope="row" className={`${labelCell} bg-inherit`}>
                {f.specLabels[row]}
              </th>
              {machines.map((m) => (
                <td key={m.key} className={cell}>
                  {f.machines[m.key].specs[row]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>

        <tfoot>
          <tr>
            <th scope="row" className={`${labelCell} border-t-2 border-t-zw-ink bg-white`}>
              {f.tablePrice}
            </th>
            {machines.map((m) => {
              const product = products[m.key];
              return (
                <td key={m.key} className={`${cell} border-t-2 border-t-zw-ink bg-white pb-6 pt-4`}>
                  {product ? <PriceAndActions product={product} /> : <span className="text-zw-grey-300">—</span>}
                </td>
              );
            })}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/**
 * Fiyat; altinda adet, Sepete Ekle (urun kartindaki kurallarla) ve favori
 * kalbi. Dar kolonda kalp adet kutusunun yaninda durur, Sepete Ekle
 * kolonun butun genisligini alir: yazisi kesilmez.
 */
function PriceAndActions({ product }: { product: Product }) {
  const favourites = useFavourites();
  const inStock = isProductInStock(product, undefined, useDatabase());
  const liked = favourites.has(product.id);
  const heart = (
    <button
      type="button"
      onClick={() => favourites.toggle(product.id)}
      aria-label="Favori"
      aria-pressed={liked}
      className="flex h-9 w-10 items-center justify-center rounded-[4px] border border-zw-grey-300 text-zw-grey-500 transition-colors hover:border-zw-red-600 hover:text-zw-red-600 zw-focus"
    >
      <Heart size={17} className={liked ? "fill-zw-red-600 text-zw-red-600" : ""} />
    </button>
  );
  return (
    <>
      <ProductPrice product={product} compact />
      <CardCartButton product={product} inStock={inStock} aside={heart} />
    </>
  );
}

/**
 * Telefondaki tablo: makine adlari ustte ve sayfa kaydirilirken basligin
 * altinda sabit; her teknik ozellik kendi satirinda tam genislikte, altinda
 * secili makinelerin degerleri yan yana (yana kaydirma yok, satir adi
 * kolon kaplamaz). Altta her makine icin fotograf, ad (urun sayfasina),
 * fiyat, Sepete Ekle ve kalp.
 */
function SpecList({
  machines,
  products,
}: {
  machines: ForceMachine[];
  products: Record<ForceMachineKey, Product | undefined>;
}) {
  const f = useT().forcePage;
  const heading = "bg-zw-grey-50 px-3 py-1.5 text-left text-xs font-semibold uppercase tracking-[0.06em] text-zw-grey-500";
  return (
    <div className="flex flex-col gap-4">
      {/* Sarmalayicida overflow yok: yoksa yapiskan baslik calismaz. */}
      <table className="w-full table-fixed border-separate border-spacing-0 rounded-[6px] border border-zw-grey-200 bg-white text-left">
        <thead>
          <tr>
            {machines.map((m, i) => (
              <th
                key={m.key}
                scope="col"
                data-machine
                className={`sticky top-[73px] z-10 border-b-2 border-b-zw-ink bg-white px-1.5 py-2.5 text-center font-display text-base font-bold leading-tight text-zw-ink ${
                  i ? "" : "rounded-tl-[6px]"
                } ${i === machines.length - 1 ? "rounded-tr-[6px]" : ""}`}
              >
                {m.name}
              </th>
            ))}
          </tr>
        </thead>
        {FORCE_SPEC_ROWS.map((row) => (
          <tbody key={row}>
            <tr>
              <th scope="colgroup" colSpan={machines.length} className={heading}>
                {f.specLabels[row]}
              </th>
            </tr>
            <tr>
              {machines.map((m, i) => (
                <td
                  key={m.key}
                  className={`px-1.5 py-2.5 text-center text-sm font-semibold leading-snug text-zw-ink [overflow-wrap:anywhere] ${
                    i ? "border-l border-zw-grey-100" : ""
                  }`}
                >
                  {f.machines[m.key].specs[row]}
                </td>
              ))}
            </tr>
          </tbody>
        ))}
      </table>

      <div className="overflow-hidden rounded-[6px] border border-zw-grey-200 bg-white">
        <div className={`${heading} border-b-2 border-b-zw-ink bg-white`}>{f.tablePrice}</div>
        <ul className="divide-y divide-zw-grey-200">
          {machines.map((m) => {
            const product = products[m.key];
            const name = (
              <>
                <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-zw-red-600">{f.machines[m.key].method}</span>
                <span data-name className="mt-0.5 block font-display text-xl font-bold leading-tight text-zw-ink">
                  {m.name}
                </span>
              </>
            );
            return (
              <li key={m.key} className="p-4">
                <div className="mb-3 flex items-center gap-3">
                  <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-[4px] bg-zw-grey-50">
                    <ProductImage src={m.image} alt={m.name} label={m.name} className="max-h-14 max-w-[90%] object-contain" />
                  </div>
                  {product ? (
                    <Link href={`/urun/${product.slug}`} className="min-w-0 hover:[&_[data-name]]:text-zw-red-600">
                      {name}
                    </Link>
                  ) : (
                    <div className="min-w-0">{name}</div>
                  )}
                </div>
                {product ? <PriceAndActions product={product} /> : <span className="text-zw-grey-300">—</span>}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
