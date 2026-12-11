"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Flame, Heart, ShoppingCart } from "lucide-react";
import {
  discountPercent,
  FLASH_DISCOUNT_THRESHOLD,
  productHighlights,
  salePriceExVat,
  type Product,
} from "@zenweld/data";
import { isProductInStock, useDatabase, useNow } from "@zenweld/store";
import { Badge, FlashFrame, ProductImage } from "@zenweld/ui";
import Link from "@/components/common/Link";
import dynamic from "next/dynamic";
import { useT } from "@/lib/i18n-client";
import { formatPrice, priceWithVat } from "@zenweld/utils";
import { useFavourites } from "@/lib/favourites";
import { useCart } from "@/lib/cart";
import { QuantityStepper, StockLimitNote } from "@/components/product/QuantityStepper";
// Hizli secim penceresi yalnizca acilinca yuklenir (kart sayfalari hafif kalsin).
const QuickAddPanel = dynamic(() => import("@/components/product/QuickAddPanel").then((m) => m.QuickAddPanel), { ssr: false });

export function ProductCard({
  product,
  /** Anasayfadaki kayan seritte kullanilan daha kucuk hal. */
  compact = false,
  /** Listenin ilk karti: fotograf oncelikli yuklenir (ilk ekranda). */
  priority = false,
}: {
  product: Product;
  compact?: boolean;
  priority?: boolean;
}) {
  const t = useT();
  const favourites = useFavourites();

  const now = useNow();
  const db = useDatabase();
  // Zenweld deposunda (SAP) hicbir secenegi yoksa "STOKTA YOK" (KARARLAR K-82).
  const inStock = isProductInStock(product, undefined, db);

  const highlights = productHighlights(product);
  // Fiyat ve kampanya kurallari tek yerden gelir (packages/data/src/discount.ts).
  // Kampanya tarihleri "now" ile degerlendirilir.
  const discount = discountPercent(product, now);
  const flash = discount >= FLASH_DISCOUNT_THRESHOLD;

  const card = (
    <div className="group relative flex h-full flex-col overflow-hidden rounded-[4px] border border-zw-grey-200 bg-white transition-shadow hover:shadow-lg">
      <button
        type="button"
        onClick={() => favourites.toggle(product.id)}
        // Ad sabit; favoride olup olmadigi aria-pressed ile okunur (kalan notlar 7.9).
        aria-label={t.product.favourite}
        aria-pressed={favourites.has(product.id)}
        title={favourites.has(product.id) ? t.product.removeFavourite : t.product.addFavourite}
        className="zw-tap absolute right-2 top-2 z-10 rounded-full bg-white/90 p-1.5 text-zw-grey-500 transition-colors hover:text-zw-red-600"
      >
        <Heart
          size={17}
          className={favourites.has(product.id) ? "fill-zw-red-600 text-zw-red-600" : ""}
        />
      </button>

      <Link href={`/urun/${product.slug}`} className="block">
        <div
          className={`relative overflow-hidden bg-zw-grey-50 ${compact ? "aspect-[4/3]" : "aspect-square"}`}
        >
          <ProductImage
            src={product.images[0]?.url}
            alt={product.images[0]?.alt || product.name}
            label={product.name}
            priority={priority}
            className={`h-full w-full object-contain transition-transform duration-300 group-hover:scale-105 ${compact ? "p-2" : "p-3"}`}
          />
          {/* Indirimli bir urun ayni zamanda yeni olabilir; ikisi de gosterilir.
              Onceden indirim varken "Yeni" etiketi gizleniyordu. */}
          <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
            {flash ? (
              <span className="inline-flex items-center gap-1 rounded-[3px] bg-zw-red-600 px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow">
                <Flame size={12} />
                {t.product.flashDeal} %{discount}
              </span>
            ) : (
              discount > 0 && <Badge tone="red">%{discount} {t.product.discount}</Badge>
            )}
          </div>
          {!inStock && (
            <span className="absolute inset-x-0 bottom-0 bg-zw-ink/85 py-1.5 text-center text-xs font-bold uppercase tracking-wide text-white">
              {t.product.outOfStock}
            </span>
          )}
        </div>
      </Link>

      <div className={`flex flex-1 flex-col ${compact ? "p-3" : "p-4"}`}>
        {/* Secenekli urunde kod secilen kombinasyona gore degisir; kartta yazmaz,
            urun sayfasinda gorunur. Bos satir kart basliklarini hizali tutar. */}
        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zw-grey-500">
          {product.options?.variants.length ? "\u00a0" : product.sku}
        </div>
        <Link href={`/urun/${product.slug}`}>
          <h3
            className={`font-display font-semibold leading-tight text-zw-ink transition-colors group-hover:text-zw-red-600 ${compact ? "text-base" : "text-lg"}`}
          >
            {product.name}
          </h3>
        </Link>
        {/* Satista one cikan ilk 3 ozellik (yonetim panelinden duzenlenir) */}
        {highlights.length > 0 ? (
          <ul className="mt-2 space-y-1">
            {highlights.map((h, i) => (
              <li key={i} className="flex gap-2 text-xs leading-snug text-zw-grey-600">
                <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-zw-red-600" />
                <span className="line-clamp-2">{h}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1.5 line-clamp-2 text-sm text-zw-grey-500">
            {product.shortDescription}
          </p>
        )}

        <div className={compact ? "mt-auto pt-3" : "mt-auto pt-4"}>
          <ProductPrice product={product} compact={compact} />
          <CardCartButton product={product} inStock={inStock} />
        </div>
      </div>
    </div>
  );

  // Esigi asan urunler alevli cercevenin icine alinir. Alev dilleri
  // kartin arkasinda, farkli gecikmelerle yukselir.
  if (!flash) return card;

  return <FlashFrame>{card}</FlashFrame>;
}

/**
 * Kartin fiyati: indirimli fiyat kirmizi kutuda beyaz ve kalin, eski fiyat
 * ustu cizili; altinda KDV dahil/haric. Force sayfasinin tablosu da bunu
 * kullanir. Kampanya tarihleri "now" ile degerlendirilir.
 */
export function ProductPrice({
  product,
  compact = false,
  /** Koyu zeminde (Force sayfasi): beyaz fiyat, acik gri satirlar. */
  dark = false,
}: {
  product: Product;
  compact?: boolean;
  dark?: boolean;
}) {
  const t = useT();
  const now = useNow();
  const discount = discountPercent(product, now);
  const sale = salePriceExVat(product, now);
  return (
    <>
      {/* Indirimli fiyat kirmizi kutuda beyaz ve kalin; indirimsizler
          de eskisinden belirgin sekilde buyuk. */}
      {discount > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-block rounded-[4px] bg-zw-red-600 px-2.5 py-1 font-bold text-white ${
              compact ? "text-xl" : "text-2xl"
            }`}
          >
            {formatPrice(priceWithVat(sale, product.vatRate))}
          </span>
          <span
            className={`line-through ${dark ? "text-white/50" : "text-zw-grey-500"} ${compact ? "text-sm" : "text-base"}`}
          >
            {formatPrice(priceWithVat(product.priceExVat, product.vatRate))}
          </span>
        </div>
      ) : (
        <div className={`font-bold ${dark ? "text-white" : "text-zw-ink"} ${compact ? "text-xl" : "text-2xl"}`}>
          {formatPrice(priceWithVat(sale, product.vatRate))}
        </div>
      )}
      <div className={`mt-1 text-xs ${dark ? "text-white/55" : "text-zw-grey-500"}`}>
        {t.product.priceIncVat} · {formatPrice(sale)} {t.product.priceExVat}
      </div>
    </>
  );
}

/** "Sepete eklendi" onayinin suresi; sonra dugme yeniden "Sepete Ekle". */
const ADDED_MS = 2000;

/**
 * Kartin altindaki adet kutusu ve "Sepete Ekle" (KARARLAR K-126). Dugme her
 * urunde "Sepete Ekle"dir; depoda yoksa yalnizca pasif "STOKTA YOK" (K-82).
 *
 * - Seceneksiz urun: kutudaki adet (1-99) dogrudan sepete eklenir.
 * - Secenekli urun (3 m / 5 m torc gibi): hizli secim penceresi acilir
 *   (QuickAddPanel); secenek ve adet orada secilip eklenir, pencere kapanir.
 *
 * Eklenince dugme 2 saniye yesil "Sepete eklendi" yazar, sonra yeniden
 * "Sepete Ekle" olur (ayni urunden baska secenek de eklenebilsin); kutudaki
 * adet 1'e doner. Sepete ustteki sepet simgesinden gidilir.
 *
 * Genis kartta adet kutusu ve dugme yan yana, dar kartta (telefon, video
 * yanindaki kart, Force tablosu) alt alta durur.
 */
export function CardCartButton({
  product,
  inStock,
  /** Kirmizi dugme (Force sayfasinin koyu bolumleri). */
  accent = false,
}: {
  product: Product;
  inStock: boolean;
  accent?: boolean;
}) {
  const t = useT();
  const cart = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [limited, setLimited] = useState(false);
  // Stok siniri (K-181): seceneksiz urunde kartta; secenekli urunde secenek penceresinde.
  const hasOptions = Boolean(product.options?.variants.length);
  const room = cart.room(product.id);
  const stockBound = !hasOptions && room.stockBound;
  const max = stockBound ? Math.max(1, room.addable) : undefined;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const className =
    "flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-[4px] px-3 text-center text-xs font-bold uppercase tracking-wide transition-colors @max-[9rem]:px-1.5";
  const solid = accent ? "bg-zw-red-600 hover:bg-zw-red-700" : "bg-zw-ink hover:bg-zw-red-600";

  // Depoda yok: sepete eklenmez (KARARLAR K-82).
  if (!inStock) {
    return (
      <span aria-disabled="true" className={`${className} mt-3 w-full cursor-not-allowed bg-zw-grey-300 text-zw-grey-700`}>
        {t.product.outOfStock}
      </span>
    );
  }

  const done = () => {
    setChoosing(false);
    setQuantity(1);
    setLimited(false);
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), ADDED_MS);
  };
  const add = () => {
    if (hasOptions) setChoosing(true);
    else {
      const result = cart.add(product.id, undefined, max === undefined ? quantity : Math.min(quantity, max));
      if (result.added > 0) done();
      if (result.limit !== undefined) setLimited(true);
    }
  };

  return (
    <div className="@container mt-3">
      <div className="flex flex-col gap-2 @min-[16rem]:flex-row">
        <QuantityStepper
          value={max === undefined ? quantity : Math.min(quantity, max)}
          onChange={(q) => {
            setQuantity(q);
            setLimited(false);
          }}
          size="sm"
          max={max}
          onLimit={stockBound ? () => setLimited(true) : undefined}
        />
        <button
          type="button"
          onClick={add}
          className={`${className} min-w-0 grow text-white ${added ? "bg-emerald-600 hover:bg-emerald-700" : solid}`}
        >
          {/* Cok dar kartta (telefonda video yanindaki kart) simge gizlenir; yazi tek satir. */}
          {added ? <Check size={15} className="shrink-0 @max-[9rem]:hidden" /> : <ShoppingCart size={15} className="shrink-0 @max-[9rem]:hidden" />}
          {added ? t.cart.added : t.cart.addToCart}
        </button>
      </div>
      {limited && <StockLimitNote count={room.stock} className="mt-2 text-xs" />}
      <span aria-live="polite" className="sr-only">
        {added ? t.cart.added : ""}
      </span>
      {choosing && <QuickAddPanel product={product} quantity={quantity} onClose={() => setChoosing(false)} onAdded={done} />}
    </div>
  );
}
