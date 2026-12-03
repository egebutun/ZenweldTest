"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Flame, Heart, ShoppingCart } from "lucide-react";
import {
  discountPercent,
  FLASH_DISCOUNT_THRESHOLD,
  productHighlights,
  productNameParts,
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
import { QuantityStepper } from "@/components/product/QuantityStepper";
// Hizli secim penceresi yalnizca acilinca yuklenir (kart sayfalari hafif kalsin).
const QuickAddPanel = dynamic(() => import("@/components/product/QuickAddPanel").then((m) => m.QuickAddPanel), { ssr: false });

export function ProductCard({
  product,
  /** Anasayfadaki kayan seritte kullanilan daha kucuk hal. */
  compact = false,
  /** Listenin ilk karti: fotograf oncelikli yuklenir (ilk ekranda). */
  priority = false,
  /**
   * Listelerde (kategori, arama, favoriler, Urun Secici, ilgili urunler)
   * telefonda yatay satir kart: solda kucuk fotograf, sagda kod, ad ve
   * fiyat, altta adet kutusu ve Sepete Ekle. Bir ekranda birden cok urun
   * gorunur ve urunler alt alta karsilastirilir. 640 px ve ustunde normal kart.
   */
  rowOnPhone = false,
}: {
  product: Product;
  compact?: boolean;
  priority?: boolean;
  rowOnPhone?: boolean;
}) {
  const t = useT();
  const favourites = useFavourites();

  const now = useNow();
  const db = useDatabase();
  // Zenweld deposunda (SAP) hicbir secenegi yoksa "STOKTA YOK" (KARARLAR K-82).
  const inStock = isProductInStock(product, undefined, db);

  const highlights = productHighlights(product);
  const name = productNameParts(product.name);
  // Fiyat ve kampanya kurallari tek yerden gelir (packages/data/src/discount.ts).
  // Kampanya tarihleri "now" ile degerlendirilir.
  const discount = discountPercent(product, now);
  const flash = discount >= FLASH_DISCOUNT_THRESHOLD;
  const hasOptions = Boolean(product.options?.variants.length);

  // Indirimli bir urun ayni zamanda yeni olabilir; ikisi de gosterilir.
  const badge = flash ? (
    <span className="inline-flex items-center gap-1 rounded-zw-sm bg-zw-red-600 px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow">
      <Flame size={12} />
      {t.product.flashDeal} %{discount}
    </span>
  ) : discount > 0 ? (
    <Badge tone="red">%{discount} {t.product.discount}</Badge>
  ) : null;

  const card = (
    <div
      className={`group relative flex h-full flex-col overflow-hidden rounded-zw border border-zw-grey-200 bg-white transition-shadow hover:shadow-lg ${
        rowOnPhone ? "max-sm:grid max-sm:grid-cols-[7rem_minmax(0,1fr)] max-sm:content-start max-sm:gap-x-3 max-sm:p-3" : ""
      }`}
    >
      <button
        onClick={() => favourites.toggle(product.id)}
        aria-label="Favori"
        aria-pressed={favourites.has(product.id)}
        // Dokunma alani 44 px; gorunen beyaz daire 29 px.
        className="absolute right-1 top-1 z-10 flex h-11 w-11 items-center justify-center rounded-full text-zw-grey-500 transition-colors hover:text-zw-red-600"
      >
        <span className="rounded-full bg-white/90 p-1.5">
          <Heart
            size={17}
            className={favourites.has(product.id) ? "fill-zw-red-600 text-zw-red-600" : ""}
          />
        </span>
      </button>

      {/* Fotograf ve ad ayni sayfaya gider: klavyede ve ekran okuyucuda
          kartin tek baglantisi addir (fotograf Tab duragi degil). */}
      <Link href={`/urun/${product.slug}`} className={`block ${rowOnPhone ? "max-sm:self-start" : ""}`} tabIndex={-1} aria-hidden>
        <div
          className={`relative overflow-hidden bg-zw-grey-50 ${compact ? "aspect-[4/3]" : "aspect-square"} ${rowOnPhone ? "max-sm:rounded-zw-sm" : ""}`}
        >
          <ProductImage
            src={product.images[0]?.url}
            alt={product.images[0]?.alt || product.name}
            label={product.name}
            priority={priority}
            className={`h-full w-full object-contain transition-transform duration-300 group-hover:scale-105 ${compact ? "p-2" : "p-3"} ${rowOnPhone ? "max-sm:p-1.5" : ""}`}
          />
          {badge && (
            // Satir kartta (telefon) rozet fotografin uzerinde degil, kodun yaninda durur.
            <div className={`absolute left-2 top-2 flex flex-col items-start gap-1 ${rowOnPhone ? "max-sm:hidden" : ""}`}>{badge}</div>
          )}
          {!inStock && (
            <span
              className={`absolute inset-x-0 bottom-0 bg-zw-ink/85 py-1.5 text-center text-xs font-bold uppercase tracking-wide text-white ${rowOnPhone ? "max-sm:py-1 max-sm:text-[11px]" : ""}`}
            >
              {t.product.outOfStock}
            </span>
          )}
        </div>
      </Link>

      <div className={`flex flex-1 flex-col ${compact ? "px-3 pt-3" : "px-4 pt-4"} ${rowOnPhone ? "max-sm:p-0" : ""}`}>
        {/* Kod ve ad, kalbin altina girmesin diye satir kartta sagdan bosluklu. */}
        <div className={rowOnPhone ? "max-sm:pr-8" : ""}>
          {/* Secenekli urunde kod secilen kombinasyona gore degisir; kartta yazmaz,
              urun sayfasinda gorunur. Bos satir kart basliklarini hizali tutar
              (satir kartta bos satir yoktur). */}
          <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold uppercase tracking-wide text-zw-grey-500">
            {hasOptions ? <span className={rowOnPhone ? "max-sm:hidden" : ""}>{"\u00a0"}</span> : <span>{product.sku}</span>}
            {rowOnPhone && badge && <span className="sm:hidden">{badge}</span>}
          </div>
          {/* Dokunmatik ekranda adin dokunma alani en az 44 px yuksekliginde. */}
          <Link href={`/urun/${product.slug}`} className="block pointer-coarse:min-h-11">
            {/* Ad iki seviyede: model buyuk, tur ("MIG Gazaltı Kaynak
                Makinesi") altinda kucuk; makineleri ayiran kisim one cikar. */}
            <h3
              className={`font-display font-semibold leading-tight text-zw-ink transition-colors group-hover:text-zw-red-600 ${compact ? "text-lg" : "text-xl"}`}
            >
              {name.model}
              {name.type && (
                <>
                  {" "}
                  <span className="mt-0.5 block font-sans text-xs font-medium leading-snug tracking-normal text-zw-grey-600">
                    {name.type}
                  </span>
                </>
              )}
            </h3>
          </Link>
        </div>
        {/* Satista one cikan ilk 3 ozellik (yonetim panelinden duzenlenir).
            Satir kartta yer yok: ozellikler urun sayfasinda. */}
        {highlights.length > 0 ? (
          <ul className={`mt-2 space-y-1 ${rowOnPhone ? "max-sm:hidden" : ""}`}>
            {highlights.map((h, i) => (
              <li key={i} className="flex gap-2 text-xs leading-snug text-zw-grey-600">
                <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-zw-red-600" />
                <span className="line-clamp-2">{h}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={`mt-1.5 line-clamp-2 text-sm text-zw-grey-500 ${rowOnPhone ? "max-sm:hidden" : ""}`}>
            {product.shortDescription}
          </p>
        )}

        <div className={`mt-auto ${compact ? "pt-3" : "pt-4"} ${rowOnPhone ? "max-sm:pt-2" : ""}`}>
          <ProductPrice product={product} compact={compact} rowOnPhone={rowOnPhone} />
        </div>
      </div>

      {/* Satir kartta adet kutusu ve Sepete Ekle iki kolonun altinda, tam genislikte. */}
      <div className={`${compact ? "px-3 pb-3" : "px-4 pb-4"} ${rowOnPhone ? "max-sm:col-span-2 max-sm:p-0" : ""}`}>
        <CardCartButton product={product} inStock={inStock} />
      </div>
    </div>
  );

  // Esigi asan urunler kirmizi cercevenin icine alinir.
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
  /** Telefondaki satir kartta kucuk boy (ProductCard › rowOnPhone). */
  rowOnPhone = false,
}: {
  product: Product;
  compact?: boolean;
  dark?: boolean;
  rowOnPhone?: boolean;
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
            className={`inline-block rounded-zw bg-zw-red-600 px-2.5 py-1 font-bold text-white ${
              compact ? "text-xl" : "text-2xl"
            } ${rowOnPhone ? "max-sm:px-2 max-sm:py-0.5 max-sm:text-xl" : ""}`}
          >
            {formatPrice(priceWithVat(sale, product.vatRate))}
          </span>
          <span
            className={`line-through ${dark ? "text-white/50" : "text-zw-grey-500"} ${compact ? "text-sm" : "text-base"} ${rowOnPhone ? "max-sm:text-sm" : ""}`}
          >
            {formatPrice(priceWithVat(product.priceExVat, product.vatRate))}
          </span>
        </div>
      ) : (
        <div className={`font-bold ${dark ? "text-white" : "text-zw-ink"} ${compact ? "text-xl" : "text-2xl"} ${rowOnPhone ? "max-sm:text-xl" : ""}`}>
          {formatPrice(priceWithVat(sale, product.vatRate))}
        </div>
      )}
      <div className={`mt-1 text-xs ${dark ? "text-white/55" : "text-zw-grey-500"}`}>
        {/* Dar kartta satir "KDV Dahil ·" ile tutarin arasindan kirilir, tutar ikiye bolunmez. */}
        <span className="whitespace-nowrap">{t.product.priceIncVat} ·</span>{" "}
        <span className="whitespace-nowrap">
          {formatPrice(sale)} {t.product.priceExVat}
        </span>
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
  /**
   * Adet kutusunun yanina konan kucuk dugme (Force tablosunda favori kalbi).
   * Dar yerde adet kutusuyla ayni satirda, genis yerde Sepete Ekle'nin saginda.
   */
  aside,
}: {
  product: Product;
  inStock: boolean;
  accent?: boolean;
  aside?: ReactNode;
}) {
  const t = useT();
  const cart = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const className =
    "flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-zw px-3 pointer-coarse:h-[46px] text-center text-xs font-bold uppercase tracking-wide transition-colors @max-[9rem]:px-1.5";
  const solid = accent ? "bg-zw-red-600 hover:bg-zw-red-700" : "bg-zw-ink hover:bg-zw-red-600";

  // Depoda yok: sepete eklenmez (KARARLAR K-82).
  if (!inStock) {
    return (
      <div className="mt-3 flex gap-2">
        <span aria-disabled="true" className={`${className} w-full min-w-0 cursor-not-allowed bg-zw-grey-300 text-zw-grey-700`}>
          {t.product.outOfStock}
        </span>
        {aside}
      </div>
    );
  }

  const done = () => {
    setChoosing(false);
    setQuantity(1);
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), ADDED_MS);
  };
  const add = () => {
    if (product.options?.variants.length) setChoosing(true);
    else {
      cart.add(product.id, undefined, quantity);
      done();
    }
  };

  return (
    <div className="@container mt-3">
      <div className="flex flex-col gap-2 @min-[16rem]:flex-row">
        {aside ? (
          <div className="flex gap-2 @min-[16rem]:contents">
            <div className="flex min-w-0 grow flex-col @min-[16rem]:grow-0">
              <QuantityStepper value={quantity} onChange={setQuantity} size="sm" />
            </div>
            <div className="shrink-0 @min-[16rem]:order-last">{aside}</div>
          </div>
        ) : (
          <QuantityStepper value={quantity} onChange={setQuantity} size="sm" />
        )}
        <button
          type="button"
          onClick={add}
          className={`${className} min-w-0 grow text-white ${added ? "bg-zw-success-600 hover:bg-zw-success-700" : solid}`}
        >
          {/* Cok dar kartta (telefonda video yanindaki kart) simge gizlenir; yazi tek satir. */}
          {added ? <Check size={15} className="shrink-0 @max-[9rem]:hidden" /> : <ShoppingCart size={15} className="shrink-0 @max-[9rem]:hidden" />}
          {added ? t.cart.added : t.cart.addToCart}
        </button>
      </div>
      <span aria-live="polite" className="sr-only">
        {added ? t.cart.added : ""}
      </span>
      {choosing && <QuickAddPanel product={product} quantity={quantity} onClose={() => setChoosing(false)} onAdded={done} />}
    </div>
  );
}
