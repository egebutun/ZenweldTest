"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { clampQuoteQuantity, findVariant, isQuotable, productOptionsView } from "@zenweld/data";
import { useDatabase } from "@zenweld/store";
import { parseStoredLines } from "./stored-lines";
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
 * dusurmez), baska sekmedeki degisiklik alinir, adet 1–9.999 (sunucudaki
 * sinirla ayni; kod incelemesi 8.9).
 */

export interface QuoteLineItem {
  productId: string;
  /** Secenekli urunde secilen varyantin kimligi */
  variantId?: string;
  productName: string;
  quantity: number;
}

/** Listedeki satir: kayitli bilgiler ve urunden okunan kod ve secenek adi. */
export interface QuoteListLine extends QuoteLineItem {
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
  const [stored, setItems] = useState<QuoteLineItem[]>([]);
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

  useEffect(() => {
    try {
      setItems(readStored(window.localStorage.getItem(STORAGE_KEY)));
    } catch {
      /* depo kapali: liste bos baslar */
    }
    // Baska sekmede degisen liste buraya da alinir; yoksa bu sekmenin bir
    // sonraki degisikligi oradaki eklemeyi silerdi.
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) setItems(readStored(event.newValue));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const persist = useCallback((next: QuoteLineItem[]) => {
    setItems(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* yok say */
    }
  }, []);

  const add = useCallback<QuoteListValue["add"]>(
    (item, quantity = 1) => {
      setItems((prev) => {
        const key = lineKey(item);
        const existing = prev.find((i) => lineKey(i) === key);
        const next = existing
          ? prev.map((i) =>
              lineKey(i) === key
                ? { ...i, quantity: clampQuoteQuantity(i.quantity + quantity) }
                : i,
            )
          : [...prev, { ...item, quantity: clampQuoteQuantity(quantity) }];
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          /* yok say */
        }
        return next;
      });
    },
    [],
  );

  const remove = useCallback(
    (key: string) => {
      persist(stored.filter((i) => lineKey(i) !== key));
    },
    [stored, persist],
  );

  const setQuantity = useCallback(
    (key: string, quantity: number) => {
      persist(
        stored.map((i) =>
          lineKey(i) === key ? { ...i, quantity: clampQuoteQuantity(quantity) } : i,
        ),
      );
    },
    [stored, persist],
  );

  const clear = useCallback(() => persist([]), [persist]);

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
