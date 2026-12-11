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
import { useAuth } from "@zenweld/auth";
import {
  addableQuantity,
  cartLineKey as lineKey,
  cartTotals,
  clampQuantity,
  couponCartLines,
  couponView,
  MAX_LINE_QUANTITY,
  normalizeCouponCode,
  priceCartLines,
  productOptionsView,
  type CartStoredLine,
  type CartTotals,
  type CouponView,
  type PricedCartLine,
} from "@zenweld/data";
import { checkCoupon, getShopSettings, isProductInStock, useDatabase, useNow } from "@zenweld/store";
import { parseStoredLines } from "./stored-lines";
import { useStoredList } from "./use-stored-list";
import { activeVariant } from "./variants";

export { MAX_LINE_QUANTITY };

/**
 * ALISVERIS SEPETI
 *
 * Sepette yalnizca urun, varyant ve adet saklanir; fiyat her zaman o anki
 * urun kaydindan (kampanya dahil) hesaplanir. Boylece yonetim panelinde
 * fiyat degisirse sepet de guncel fiyati gosterir. Yayindan kaldirilan
 * urun ve secilen varyanti artik bulunmayan satir sepette gorunmez.
 *
 * Sepet tarayicida saklanir; uye girisi yalnizca odeme adiminda istenir.
 *
 * Zenweld deposunda (SAP) olmayan urun ya da secenek sepete eklenmez; sepete
 * eklendikten sonra stogu biten satir isaretlenir ve odemeye gecilemez
 * (KARARLAR K-82).
 *
 * Kupon: sepete bir kupon kodu yazilabilir (KARARLAR K-85). Kod tarayicida
 * saklanir; indirim her seferinde guncel sepete gore yeniden hesaplanir.
 * Sonradan uygulanamaz hale gelen kupon (sure doldu, sepet degisti)
 * isaretlenir ve kaldirilana kadar odemeye gecilemez. Veritabani modunda
 * kupon sunucuda degerlendirilir (/api/siparis/kupon; Asama 5.2): kuponlar
 * ve kullanimlari tarayiciya gelmez.
 *
 * Fiyat hesabi: packages/data/src/cart.ts (siparisi kaydeden sunucu da ayni
 * fonksiyonu kullanir).
 */

type StoredLine = CartStoredLine;
export type CartLine = PricedCartLine;

/** Sepete eklemenin sonucu: eklenen adet; stok yetmediyse depodaki adet (limit). */
export interface AddResult {
  added: number;
  limit?: number;
}

/** Sepete daha kac adet eklenebilir: stockBound ise siniri stok koyuyor (uyari gosterilir). */
export type CartRoom = ReturnType<typeof addableQuantity>;

/** Sepete yazilmis kupon ve guncel sepete gore sonucu. */
interface CartCoupon {
  code: string;
  result: CouponView;
}

interface CartValue {
  /** Sepet tarayicidan okundu mu (once bos gorunup sonra dolmasin diye) */
  ready: boolean;
  lines: CartLine[];
  /** Toplam urun adedi (baslikta gosterilir) */
  count: number;
  totals: CartTotals;
  /** Stokta olmayan satir var mi (varsa odemeye gecilemez) */
  hasOutOfStock: boolean;
  /** Adedi stoktan fazla satir var mi (stok sonradan azaldi; varsa odemeye gecilemez; K-181) */
  hasOverStock: boolean;
  /** Sepete yazilmis kupon; uygulanamiyorsa result.ok false (odemeye gecilemez) */
  coupon: CartCoupon | null;
  /** Veritabani modunda kupon sunucuda yeniden degerlendiriliyor (sonuc henuz guncel degil) */
  couponPending: boolean;
  /** Kodu dener; uygulanabiliyorsa sepete yazar. Sonucu dondurur. */
  applyCoupon: (code: string) => Promise<CouponView>;
  removeCoupon: () => void;
  /**
   * Secenekli urunde varyant verilmezse ilk varyant eklenir. Stokta olmayan
   * eklenmez; adet stokla sinirlidir (K-181). Eklenen adet doner; stok
   * yetmediyse depodaki adet de (uyari: "stokta yalnizca N adet").
   */
  add: (productId: string, variantId?: string, quantity?: number) => AddResult;
  /** Adedi degistirir; stok yetmezse stoga cekilir ve depodaki adet doner (uyari icin). */
  setQuantity: (key: string, quantity: number) => number | undefined;
  /** Bu urunden (secenekten) en cok kac adet daha eklenebilir; depoda kac adet var (K-181). */
  room: (productId: string, variantId?: string) => CartRoom;
  remove: (key: string) => void;
  clear: () => void;
}

const STORAGE_KEY = "zenweld.cart.v1";
const readStoredLines = (raw: string | null): StoredLine[] => parseStoredLines(raw);
const COUPON_KEY = "zenweld.cart.coupon.v1";
/** Sunucuda dogrulanamayan kuponun yeniden sorulma araligi (kod incelemesi 1.6). */
const COUPON_RETRY_MS = 5_000;

const CartContext = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const db = useDatabase();
  const now = useNow();
  const { user, api } = useAuth();
  // Veritabani modu: kupon sunucuda degerlendirilir.
  const server = api !== null;
  // Satirlar: depodan okunur, baska sekmedeki degisiklik alinir (teklif listesiyle ortak: lib/use-stored-list.ts).
  const { items: stored, update, ready } = useStoredList<StoredLine>(STORAGE_KEY, readStoredLines);
  const [couponCode, setCouponCode] = useState<string | null>(null);

  useEffect(() => {
    try {
      setCouponCode(window.localStorage.getItem(COUPON_KEY) || null);
    } catch {
      /* yok say */
    }
    // Baska sekmede degisen kupon buraya da alinir.
    const onStorage = (event: StorageEvent) => {
      if (event.key === COUPON_KEY || event.key === null) setCouponCode(event.newValue || null);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const lines = useMemo<CartLine[]>(() => priceCartLines(stored, db, now), [stored, db, now]);

  const room = useCallback<CartValue["room"]>(
    (productId, variantId) => {
      const product = db.products.find((p) => p.id === productId);
      if (!product) return { stock: 0, addable: 0, stockBound: true };
      const chosen = activeVariant(productOptionsView(product, db.optionDefinitions), variantId)?.id;
      return addableQuantity(lines, db, product, chosen);
    },
    [db, lines],
  );

  const add = useCallback<CartValue["add"]>(
    (productId, variantId, quantity = 1) => {
      const product = db.products.find((p) => p.id === productId);
      if (!product) return { added: 0 };
      const chosen = activeVariant(productOptionsView(product, db.optionDefinitions), variantId)?.id;
      if (!isProductInStock(product, chosen, db)) return { added: 0 };
      // Adet stokla sinirli (K-181): ayni SAP kalemindeki satirlar da sayilir.
      const { stock, addable, stockBound } = addableQuantity(lines, db, product, chosen);
      const wanted = clampQuantity(quantity);
      const added = Math.min(wanted, addable);
      const key = lineKey(productId, chosen);
      if (added > 0) {
        update((prev) =>
          prev.some((l) => lineKey(l.productId, l.variantId) === key)
            ? prev.map((l) =>
                lineKey(l.productId, l.variantId) === key
                  ? { ...l, quantity: clampQuantity(l.quantity + added) }
                  : l,
              )
            : [...prev, { productId, variantId: chosen, quantity: added }],
        );
      }
      return added < wanted && stockBound ? { added, limit: stock } : { added };
    },
    [db, lines, update],
  );

  const setQuantity = useCallback<CartValue["setQuantity"]>(
    (key, quantity) => {
      const line = lines.find((l) => l.key === key);
      const wanted = clampQuantity(quantity);
      // Stok siniri (K-181): satirin en cok adedi stoktan ve ayni kalemdeki diger satirlardan.
      const limited = line !== undefined && line.maxQuantity < MAX_LINE_QUANTITY && wanted > line.maxQuantity;
      const next = limited ? Math.max(1, line.maxQuantity) : wanted;
      update((prev) =>
        prev.map((l) =>
          lineKey(l.productId, l.variantId) === key
            ? { ...l, quantity: next }
            : l,
        ),
      );
      return limited ? line.stockUnits : undefined;
    },
    [lines, update],
  );

  const remove = useCallback<CartValue["remove"]>(
    (key) => update((prev) => prev.filter((l) => lineKey(l.productId, l.variantId) !== key)),
    [update],
  );

  const storeCoupon = useCallback((code: string | null) => {
    setCouponCode(code);
    try {
      if (code) window.localStorage.setItem(COUPON_KEY, code);
      else window.localStorage.removeItem(COUPON_KEY);
    } catch {
      /* yok say */
    }
  }, []);

  const clear = useCallback(() => {
    update(() => []);
    storeCoupon(null);
  }, [update, storeCoupon]);

  // Kupon her seferinde guncel sepet, uye ve ana gore yeniden hesaplanir.
  const evaluate = useCallback(
    (code: string) =>
      couponView(checkCoupon(code, couponCartLines(lines), { userId: user?.id, userEmail: user?.email, at: now }, db)),
    [lines, user, now, db],
  );

  // Veritabani modu: sonucun hangi sepet, kod ve uye icin oldugu (key) da saklanir.
  // Fiyat da anahtarda: fiyat degisip katalog yenilenince (odeme sayfasi,
  // kod incelemesi 8.1) kupon yeni fiyatla yeniden hesaplanir.
  const requestKey = useCallback(
    (code: string) => JSON.stringify([code, user?.id ?? null, lines.map((l) => [l.key, l.quantity, l.unitIncVat])]),
    [lines, user],
  );
  const [remote, setRemote] = useState<{ key: string; code: string; result: CouponView } | null>(null);
  const askServer = useCallback(
    async (code: string): Promise<CouponView> => {
      try {
        const response = await fetch("/api/siparis/kupon", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code,
            lines: lines.map((l) => ({ productId: l.product.id, variantId: l.variantId, quantity: l.quantity })),
          }),
        });
        const answer = (await response.json()) as { ok?: boolean; result?: CouponView };
        if (answer.ok && answer.result) return answer.result;
      } catch {
        /* asagida */
      }
      // Baglanti ya da sunucu hatasi: kupon "gecersiz" sayilmaz, gecici
      // olarak "dogrulanamadi"dir ve yeniden sorulur (kod incelemesi 1.6).
      return { ok: false, problem: "unavailable" };
    },
    [lines],
  );

  useEffect(() => {
    if (!server || !couponCode) return;
    const key = requestKey(couponCode);
    const retry = remote?.key === key && !remote.result.ok && remote.result.problem === "unavailable";
    if (remote?.key === key && !retry) return;
    let active = true;
    const ask = () =>
      void askServer(couponCode).then((result) => {
        if (active) setRemote({ key, code: couponCode, result });
      });
    // Dogrulanamayan kupon birkac saniye sonra yeniden sorulur (her seferinde tek istek).
    const timer = retry ? setTimeout(ask, COUPON_RETRY_MS) : undefined;
    if (!retry) ask();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [server, couponCode, requestKey, remote, askServer]);

  const couponPending = server && couponCode !== null && remote?.key !== requestKey(couponCode);
  const coupon = useMemo<CartCoupon | null>(() => {
    if (!couponCode) return null;
    if (!server) return { code: couponCode, result: evaluate(couponCode) };
    // Sunucunun yaniti gelene kadar ayni kodun son sonucu gosterilir.
    return remote?.code === couponCode ? { code: couponCode, result: remote.result } : null;
  }, [couponCode, server, evaluate, remote]);

  const applyCoupon = useCallback<CartValue["applyCoupon"]>(
    async (code) => {
      const normalized = normalizeCouponCode(code);
      const result = server ? await askServer(normalized) : evaluate(normalized);
      // Dogrulanamayan kupon da saklanir: birkac saniye sonra yeniden sorulur (kod incelemesi 1.6).
      if (result.ok || result.problem === "unavailable") {
        if (server) setRemote({ key: requestKey(normalized), code: normalized, result });
        storeCoupon(normalized);
      }
      return result;
    },
    [server, askServer, evaluate, requestKey, storeCoupon],
  );

  const removeCoupon = useCallback(() => storeCoupon(null), [storeCoupon]);

  const value = useMemo<CartValue>(
    () => ({
      // Veritabani modunda sepete yazili kuponun ilk sonucu gelene kadar hazir degil.
      ready: ready && (!server || !couponCode || remote?.code === couponCode),
      lines,
      count: lines.reduce((sum, l) => sum + l.quantity, 0),
      totals: cartTotals(
        { lines, lineDiscounts: coupon?.result.ok ? coupon.result.lineDiscounts : undefined },
        getShopSettings(db),
      ),
      hasOutOfStock: lines.some((l) => !l.inStock),
      hasOverStock: lines.some((l) => l.overStock),
      coupon,
      couponPending,
      applyCoupon,
      removeCoupon,
      add,
      setQuantity,
      room,
      remove,
      clear,
    }),
    [ready, server, couponCode, remote, lines, db, coupon, couponPending, applyCoupon, removeCoupon, add, setQuantity, room, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart, CartProvider içinde kullanılmalıdır.");
  return ctx;
}
