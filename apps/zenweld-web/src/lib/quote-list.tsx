"use client";

import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { clampQuoteQuantity, findVariant, isQuotable, productOptionsView } from "@zenweld/data";
import { useDatabase } from "@zenweld/store";
import { parseStoredLines } from "./stored-lines";
import { useStoredList } from "./use-stored-list";
import { resolveVariant } from "./variants";

/**
 * "Teklif Listesi" — alisveris sepetinden (lib/cart.tsx) ayridir.
 *
 * Vadeli odeme veya cekle almak isteyen kurumsal musteri urunleri Teklif Al
 * sayfasinda bu listeye ekler; satis ekibi teklifi ayrica hazirlar.
 *
 * Liste tarayicida saklanir. Icindeki bir urun sonradan yayindan
 * kaldirilir ya da Ekipmanlar disina tasinirsa (isQuotable, KARARLAR K-79)
 * listede gorunmez ve teklife eklenmez. Secenekli urunde
 * varyant da saklanir; ayni urunun farkli varyantlari ayri satirdir.
 * Varyanti artik bulunmayan satir da (sepetteki gibi) gorunmez.
 * Depodaki kayit sepetteki gibi denetlenerek okunur (bozuk kayit siteyi
 * dusurmez), baska sekmedeki degisiklik alinir (ikisi ayni depo kancasini
 * kullanir: lib/use-stored-list.ts), adet 1–9.999 (sunucudaki sinirla ayni;
 * kod incelemesi 8.9).
 */

interface QuoteLineItem {
  productId: string;
  /** Secenekli urunde secilen varyantin kimligi */
  variantId?: string;
  productName: string;
  quantity: number;
}

/** Listedeki satir: kayitli bilgiler ve urunden okunan kod ve secenek adi. */
interface QuoteListLine extends QuoteLineItem {
  key: string;
  sku: string;
  /** "Soğutma: Su Soğutmalı · Torç Uzunluğu: 8 m" */
  variantLabel?: string;
}

const lineKey = (i: { productId: string; variantId?: string }) => `${i.productId}|${i.variantId ?? ""}`;

interface QuoteListValue {
  items: QuoteListLine[];
  add: (item: Omit<QuoteLineItem, "quantity">, quantity?: number) => void;
  remove: (key: string) => void;
  setQuantity: (key: string, quantity: number) => void;
  clear: () => void;
  count: number;
  has: (productId: string) => boolean;
}

const STORAGE_KEY = "zenweld.quotelist.v1";
const readStored = (raw: string | null): QuoteLineItem[] =>
  parseStoredLines(raw, (l) => ({ productName: typeof l.productName === "string" ? l.productName : "" }), clampQuoteQuantity);
const QuoteListContext = createContext<QuoteListValue | null>(null);

export function QuoteListProvider({ children }: { children: ReactNode }) {
  const db = useDatabase();
  const { items: stored, update } = useStoredList(STORAGE_KEY, readStored);
  const items = useMemo(
    () =>
      stored.flatMap((i): QuoteListLine[] => {
        const product = db.products.find((p) => p.id === i.productId && isQuotable(p));
        if (!product) return [];
        const view = productOptionsView(product, db.optionDefinitions);
        if (view && !findVariant(view, i.variantId)) return [];
        const variant = resolveVariant(product, view, i.variantId);
        return [
          {
            ...i,
            key: lineKey(i),
            sku: variant.sku,
            variantLabel: variant.variant?.fullLabel,
          },
        ];
      }),
    [stored, db],
  );

  const add = useCallback<QuoteListValue["add"]>(
    (item, quantity = 1) => {
      const key = lineKey(item);
      update((prev) =>
        prev.some((i) => lineKey(i) === key)
          ? prev.map((i) => (lineKey(i) === key ? { ...i, quantity: clampQuoteQuantity(i.quantity + quantity) } : i))
          : [...prev, { ...item, quantity: clampQuoteQuantity(quantity) }],
      );
    },
    [update],
  );

  const remove = useCallback((key: string) => update((prev) => prev.filter((i) => lineKey(i) !== key)), [update]);

  const setQuantity = useCallback(
    (key: string, quantity: number) =>
      update((prev) => prev.map((i) => (lineKey(i) === key ? { ...i, quantity: clampQuoteQuantity(quantity) } : i))),
    [update],
  );

  const clear = useCallback(() => update(() => []), [update]);

  const value = useMemo<QuoteListValue>(
    () => ({
      items,
      add,
      remove,
      setQuantity,
      clear,
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      has: (productId: string) => items.some((i) => i.productId === productId),
    }),
    [items, add, remove, setQuantity, clear],
  );

  return <QuoteListContext.Provider value={value}>{children}</QuoteListContext.Provider>;
}

export function useQuoteList(): QuoteListValue {
  const ctx = useContext(QuoteListContext);
  if (!ctx) throw new Error("useQuoteList, QuoteListProvider içinde kullanılmalıdır.");
  return ctx;
}
