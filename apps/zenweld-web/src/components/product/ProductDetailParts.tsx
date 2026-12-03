"use client";

import { useMemo, useState } from "react";
import {
  Check,
  CreditCard,
  Flame,
  Heart,
  MapPin,
  MessageCircle,
  Play,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Store,
  Truck,
} from "lucide-react";
import {
  discountPercent,
  FLASH_DISCOUNT_THRESHOLD,
  maxCardInstallments,
  productNameParts,
  RETURN_WINDOW_DAYS,
  salePriceExVat,
  videoPoster,
  videoTitle,
  WARRANTY_EXTENSION_MONTHS,
  type Product,
  type SiteVideo,
} from "@zenweld/data";
import {
  dealersWithProduct,
  getShopSettings,
  lastDealerStockUpdate,
  lastStockUpdate,
  listDealers,
  retailersInStockFor,
  useDatabase,
  useNow,
} from "@zenweld/store";
import { Button, Modal, ProductImage } from "@zenweld/ui";
import { DealerFinder } from "@/components/dealers/DealerFinder";
import Link from "@/components/common/Link";
import { useT } from "@/lib/i18n-client";
import { openSupportChat } from "@/lib/support-chat";
import { VideoCover } from "@/components/home/VideoCover";
import { VideoPlayer } from "@/components/home/VideoPlayer";
import { useCart } from "@/lib/cart";
// Adet kutusu kendi dosyasinda: urun kartlari bu buyuk dosyayi yuklemesin.
import { QuantityStepper } from "./QuantityStepper";
import { useFavourites } from "@/lib/favourites";
import { formatDate, formatDateTime, formatPrice, priceWithVat } from "@zenweld/utils";

/* ---------------------------------------------------------------- */

export function ProductGallery({
  product,
  /** Secili secenegin fotografi; galeri bu fotografla acilir */
  initialImage,
  /** Urune bagli videolar (KARARLAR K-125): fotograflarin ardindan, kucuk resimde oynat isaretiyle */
  videos = [],
}: {
  product: Product;
  initialImage?: string;
  videos?: SiteVideo[];
}) {
  const t = useT();
  const images = product.images.length > 0 ? product.images : [{ url: "", alt: product.name }];
  const [active, setActive] = useState(() => Math.max(0, images.findIndex((img) => img.url === initialImage)));
  const [playing, setPlaying] = useState(false);
  const total = images.length + videos.length;
  const video = active >= images.length ? videos[active - images.length] : undefined;
  const select = (i: number) => {
    setActive(i);
    setPlaying(false);
  };

  return (
    <div className="grid gap-3">
      <div className="aspect-[5/4] overflow-hidden rounded-[4px] bg-zw-grey-50">
        {video ? (
          // Dik video: kutunun ortasinda 9:16; once kapak, Oynat'a basinca oynatici.
          <div className="flex h-full items-center justify-center bg-zw-ink">
            <div className="relative aspect-[9/16] h-full">
              {playing ? (
                <VideoPlayer video={video} title={videoTitle(video, product)} className="absolute inset-0 h-full w-full" />
              ) : (
                <button
                  type="button"
                  aria-label={t.home.videos.playVideo(active - images.length + 1)}
                  onClick={() => setPlaying(true)}
                  className="group absolute inset-0 h-full w-full zw-focus"
                >
                  <VideoCover youtubeId={video.youtubeId ?? ""} cover={videoPoster(video)} className="h-full w-full object-cover" />
                  <span className="absolute bottom-1/2 left-1/2 flex h-16 w-16 -translate-x-1/2 translate-y-1/2 items-center justify-center rounded-full bg-zw-red-600 text-white shadow-lg transition-transform group-hover:scale-105">
                    <Play size={28} fill="currentColor" className="ml-0.5" aria-hidden="true" />
                  </span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <ProductImage
            src={images[active]?.url}
            alt={images[active]?.alt || product.name}
            label={product.name}
            priority
            className="h-full w-full object-contain p-4"
          />
        )}
      </div>

      {total > 1 && (
        <div className="grid grid-cols-5 gap-2">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => select(i)}
              className={`aspect-square overflow-hidden rounded-[4px] border-2 bg-zw-grey-50 transition-colors ${
                i === active ? "border-zw-red-600" : "border-transparent hover:border-zw-grey-300"
              }`}
            >
              <ProductImage
                src={img.url}
                alt={img.alt || product.name}
                label={product.name}
                className="h-full w-full object-contain p-2"
              />
            </button>
          ))}
          {videos.map((v, n) => {
            const i = images.length + n;
            return (
              <button
                key={v.id}
                type="button"
                aria-label={t.home.videos.showVideo(n + 1)}
                onClick={() => select(i)}
                className={`relative aspect-square overflow-hidden rounded-[4px] border-2 bg-zw-ink transition-colors ${
                  i === active ? "border-zw-red-600" : "border-transparent hover:border-zw-grey-300"
                }`}
              >
                <VideoCover youtubeId={v.youtubeId ?? ""} cover={videoPoster(v)} className="h-full w-full object-cover" />
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-zw-red-600 text-white">
                    <Play size={14} fill="currentColor" className="ml-0.5" aria-hidden="true" />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- */

/**
 * Urun adi iki satirda: model buyuk (aranan, makineyi ayiran kisim), tur
 * altinda kucuk ("MIG Gazaltı Kaynak Makinesi"). Ad tek parca kalir:
 * ekran okuyucu ve arama motoru tam adi okur (KARARLAR K-71).
 */
export function ProductTitle({ name }: { name: string }) {
  const { model, type } = productNameParts(name);
  // Urun adi ozel isim: CSS uppercase Turkce yerelde i -> İ cevirir.
  return (
    <h1 className="font-display text-[2rem] font-bold leading-[1.05] sm:text-[2.5rem]">
      {model}
      {type && (
        <>
          {" "}
          <span className="mt-1.5 block font-sans text-base font-medium leading-snug tracking-normal text-zw-grey-600 sm:text-lg">
            {type}
          </span>
        </>
      )}
    </h1>
  );
}

/* ---------------------------------------------------------------- */

/**
 * Urun sayfasindaki fiyat. Kampanya gecerliyse indirimli fiyat kirmizi
 * kutuda, normal fiyat ustu cizili, oran rozetle ve (varsa) bitis tarihi
 * gosterilir — kartlardaki gorunumle ayni dil. Onceden urun sayfasi
 * indirimi hic gostermiyordu.
 */
export function PriceBlock({ product }: { product: Product }) {
  const t = useT();
  const now = useNow();

  const percent = discountPercent(product, now);
  const sale = salePriceExVat(product, now);
  const incVat = priceWithVat(sale, product.vatRate);
  const endsAt = percent > 0 ? product.discount?.endsAt : undefined;

  return (
    <div className="mt-4 border-y border-zw-grey-200 py-4">
      {percent > 0 && (
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-[3px] bg-zw-red-600 px-2 py-1 text-xs font-bold uppercase tracking-wide text-white">
            {percent >= FLASH_DISCOUNT_THRESHOLD && <Flame size={13} />}
            {percent >= FLASH_DISCOUNT_THRESHOLD ? `${t.product.flashDeal} ` : ""}%{percent}{" "}
            {t.product.discount}
          </span>
          <span className="text-sm text-zw-grey-500">
            {t.product.normalPrice}{" "}
            <span className="line-through">
              {formatPrice(priceWithVat(product.priceExVat, product.vatRate))}
            </span>
          </span>
        </div>
      )}
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span
          className={`text-3xl font-bold tracking-tight tabular-nums sm:text-[2rem] ${
            percent > 0 ? "rounded-[4px] bg-zw-red-600 px-3 py-1 text-white" : ""
          }`}
        >
          {formatPrice(incVat)}
        </span>
        <span className="text-sm font-medium text-zw-grey-500">{t.product.priceIncVat}</span>
      </div>
      <div className="mt-1 text-sm text-zw-grey-500">
        {formatPrice(sale)} <span>{t.product.priceExVat}</span>
        <span aria-hidden="true" className="mx-2">·</span>
        KDV %{product.vatRate}
      </div>
      {endsAt && (
        <p className="mt-2 text-sm font-semibold text-zw-red-700">
          {t.product.campaignEnds.replace("{date}", formatDateTime(endsAt))}
        </p>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- */

/**
 * Adet secimi + Sepete Ekle + Favorilere ekle. Secili varyantiyla birlikte
 * eklenir; favori urun bazindadir (Hesabim > Favorilerim).
 */
export function AddToCart({
  product,
  variantId,
  inStock = true,
}: {
  product: Product;
  variantId?: string;
  /** Secili secenek Zenweld deposunda (SAP) var mi; yoksa sepete eklenmez (K-82) */
  inStock?: boolean;
}) {
  const t = useT();
  const cart = useCart();
  const favourites = useFavourites();
  const favourite = favourites.has(product.id);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  return (
    <div>
      <div className="flex gap-2 sm:gap-3">
        {inStock ? (
          <>
            <QuantityStepper value={quantity} onChange={setQuantity} size="lg" />
            <Button
              size="lg"
              fullWidth
              // Telefonda adet kutusu ve favori butonuyla ayni satira sigsin:
              // yazi kuculur, 420 px altinda sepet simgesi gizlenir (yazi tek satir).
              className="whitespace-nowrap max-sm:px-2 max-sm:text-sm"
              leftIcon={<ShoppingCart size={20} className="max-[419px]:hidden" />}
              onClick={() => {
                cart.add(product.id, variantId, quantity);
                setAdded(true);
              }}
            >
              {t.cart.addToCart}
            </Button>
          </>
        ) : (
          // Depoda yok (K-82): notr, devre disi; kirmizi vurgu alttaki
          // stoktaki bayiler dugmesinde.
          <Button variant="outline" size="lg" fullWidth disabled className="disabled:opacity-100 disabled:bg-zw-grey-100 disabled:text-zw-grey-700">
            {t.product.outOfStock}
          </Button>
        )}
        <button
          type="button"
          onClick={() => favourites.toggle(product.id)}
          aria-pressed={favourite}
          aria-label={favourite ? t.product.removeFavourite : t.product.addFavourite}
          title={favourite ? t.product.removeFavourite : t.product.addFavourite}
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-[4px] border bg-white transition-colors max-[389px]:w-12 ${
            favourite ? "border-zw-red-600 text-zw-red-600" : "border-zw-grey-300 text-zw-grey-700 hover:border-zw-ink"
          }`}
        >
          <Heart size={22} className={favourite ? "fill-zw-red-600" : ""} />
        </button>
      </div>
      {added && inStock && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-[4px] border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800">
          <span className="flex items-center gap-2">
            <Check size={16} />
            {t.cart.added}
          </span>
          <Link href="/sepet" className="underline underline-offset-2 hover:text-emerald-950">
            {t.cart.goToCart} →
          </Link>
        </div>
      )}
    </div>
  );
}


/* ---------------------------------------------------------------- */

/**
 * Urunu (secenekli urunde secili secenegi) stokta tutan bayi ve online
 * magaza sayilari. Bayiler yalnizca haritada gosterilir (K-29); burada
 * yalnizca sayi ve iller yazar.
 */
export function useStockSummary(productId: string, variantId?: string) {
  const db = useDatabase();
  const now = useNow();
  return useMemo(() => {
    const ids = dealersWithProduct(productId, db, variantId, now.getTime());
    const dealers = listDealers(db).filter((d) => ids.has(d.id));
    // Iller: en cok bayisi olan once, esitse ada gore.
    const byCity = new Map<string, number>();
    for (const d of dealers) byCity.set(d.city, (byCity.get(d.city) ?? 0) + 1);
    const cities = [...byCity.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "tr"))
      .map(([city]) => city);
    const retailers = retailersInStockFor(productId, db, now.getTime(), variantId).length;
    const updatedAt = [lastDealerStockUpdate(productId, db, variantId, now.getTime()), lastStockUpdate(productId, db, now.getTime(), variantId)]
      .filter((d): d is string => Boolean(d))
      .sort()
      .pop();
    return { dealers: dealers.length, cities, retailers, updatedAt };
  }, [productId, variantId, db, now]);
}

/**
 * Satin alma bolumundeki "nereden alinir" kutusu: kac bayide stokta (ilk
 * uc il), haritayi acan dugme, kac online magazada stokta (asagidaki
 * listeye atlar) ve stok bilgisinin tarihi. Urun depoda yoksa bayi
 * dugmesi birincil (kirmizi) olur: alternatif one cikar.
 */
export function WhereToBuy({
  product,
  variantId,
  inStock,
  onOpenDealers,
}: {
  product: Product;
  variantId?: string;
  inStock: boolean;
  onOpenDealers: () => void;
}) {
  const t = useT();
  const summary = useStockSummary(product.id, variantId);
  const shownCities = summary.cities.slice(0, 3).join(", ");
  const moreCities = summary.cities.length - 3;

  return (
    <section aria-label={t.product.whereToBuyLabel} className="rounded-[4px] border border-zw-grey-200 p-4">
      {summary.dealers > 0 ? (
        <>
          <div className="flex items-start gap-3">
            <MapPin size={20} className="mt-0.5 shrink-0 text-zw-red-600" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-semibold text-zw-ink">
                {t.product.dealersInStock.replace("{count}", String(summary.dealers))}
              </p>
              <p className="mt-0.5 text-sm text-zw-grey-600">
                {moreCities > 0
                  ? t.product.dealerCitiesMore.replace("{cities}", shownCities).replace("{count}", String(moreCities))
                  : shownCities}
              </p>
            </div>
          </div>
          <Button
            variant={inStock ? "outline" : "primary"}
            size="lg"
            fullWidth
            className="mt-3"
            onClick={onOpenDealers}
            leftIcon={<MapPin size={20} />}
          >
            {t.product.whereToBuy}
          </Button>
        </>
      ) : (
        <div className="flex items-start gap-3">
          <MapPin size={20} className="mt-0.5 shrink-0 text-zw-grey-500" aria-hidden="true" />
          <p className="text-sm text-zw-grey-700">
            {t.product.noDealerStock}{" "}
            <Link href="/yetkili-bayi-ve-servis-agi" className="font-semibold text-zw-ink underline underline-offset-2 hover:text-zw-red-600">
              {t.product.allDealers}
            </Link>
          </p>
        </div>
      )}

      {summary.retailers > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-zw-grey-200 pt-3">
          <p className="flex items-center gap-3 text-sm font-semibold text-zw-ink">
            <Store size={20} className="shrink-0 text-zw-grey-600" aria-hidden="true" />
            {t.product.retailersInStock.replace("{count}", String(summary.retailers))}
          </p>
          <a
            href="#online-saticilar"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-zw-ink underline underline-offset-2 hover:text-zw-red-600"
          >
            {t.product.seeRetailers}
          </a>
        </div>
      )}

      {summary.updatedAt && (summary.dealers > 0 || summary.retailers > 0) && (
        <p className="mt-2 text-xs text-zw-grey-500">
          {t.product.stockUpdated.replace("{date}", formatDate(summary.updatedAt))}
        </p>
      )}
    </section>
  );
}

/** Stoktaki bayiler haritasi (pencere). Satin alma kutusu ve telefondaki alt cubuk acar. */
export function StockedDealersModal({
  open,
  onClose,
  product,
  variantId,
  variantLabel,
}: {
  open: boolean;
  onClose: () => void;
  product: Product;
  variantId?: string;
  /** Secili varyantin kisa adi (orn. "Su Soğutmalı · 8 m"); urun adinin yaninda */
  variantLabel?: string;
}) {
  const t = useT();
  return (
    <Modal open={open} onClose={onClose} title={t.product.stockedDealersTitle} size="full">
      <DealerFinder
        productId={product.id}
        productName={variantLabel ? `${product.name} (${variantLabel})` : product.name}
        variantId={variantId}
        compact
      />
    </Modal>
  );
}

/** Depoda olmayan urunde alternatifi soyleyen satir. */
export function OutOfStockNote({ productId, variantId }: { productId: string; variantId?: string }) {
  const t = useT();
  const { dealers, retailers } = useStockSummary(productId, variantId);
  const next =
    dealers > 0 && retailers > 0
      ? t.product.outOfStockBoth
      : dealers > 0
        ? t.product.outOfStockDealers
        : retailers > 0
          ? t.product.outOfStockRetailers
          : t.product.outOfStockNone;
  return (
    <p className="text-sm text-zw-grey-700">
      <strong className="font-semibold text-zw-ink">{t.product.outOfStockNote}</strong> {next}
    </p>
  );
}

/**
 * Satin alma bilgileri: taksit, kargo, iade, garanti. Hepsi kurallardan
 * hesaplanir (docs/IS-KURALLARI.md): taksit bu fiyata ve paneldeki POS
 * taksitlerine, kargo ucretsiz kargo sinirina gore; iade 14 gun; garanti
 * urunun suresi ve online kayitla uzatma.
 */
export function PurchaseFacts({
  product,
  /** Depoda yokken: Zenweld'den satin almaya ait satirlar (taksit, kargo, iade) gizlenir; garanti kalir. */
  warrantyOnly = false,
}: {
  product: Product;
  warrantyOnly?: boolean;
}) {
  const t = useT();
  const db = useDatabase();
  const now = useNow();
  const shop = getShopSettings(db);
  const price = priceWithVat(salePriceExVat(product, now), product.vatRate);
  const installments = maxCardInstallments(price, shop);
  const rows = warrantyOnly ? [] : [
    {
      Icon: CreditCard,
      text: installments > 1 ? t.product.factInstallments.replace("{count}", String(installments)) : t.product.factPayment,
    },
    {
      Icon: Truck,
      text:
        price >= shop.freeShippingThreshold
          ? t.product.factFreeShipping
          : t.product.factFreeShippingOver.replace("{amount}", formatPrice(shop.freeShippingThreshold)),
    },
    { Icon: RotateCcw, text: t.product.factReturns.replace("{days}", String(RETURN_WINDOW_DAYS)) },
  ];
  return (
    <ul aria-label={t.product.factsLabel} className="grid gap-2.5 text-sm text-zw-grey-700">
      {rows.map(({ Icon, text }) => (
        <li key={text} className="flex items-start gap-3">
          <Icon size={18} className="mt-px shrink-0 text-zw-grey-600" aria-hidden="true" />
          {text}
        </li>
      ))}
      <li className="flex items-start gap-3">
        <ShieldCheck size={18} className="mt-px shrink-0 text-zw-grey-600" aria-hidden="true" />
        <span>
          {t.product.factWarranty.replace("{months}", String(product.warrantyMonths))}
          <span aria-hidden="true" className="mx-1.5 text-zw-grey-400">·</span>
          <Link href="/garanti/kayit" className="font-semibold text-zw-ink underline underline-offset-2 hover:text-zw-red-600">
            {t.product.factWarrantyExtend.replace("{months}", String(WARRANTY_EXTENSION_MONTHS))}
          </Link>
        </span>
      </li>
    </ul>
  );
}

/** Satin alma bolumunun sonundaki destek satiri: sag alttaki destek sohbetini acar. */
export function AskSupport() {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-zw-grey-200 pt-4">
      <p className="text-sm text-zw-grey-700">{t.product.askLead}</p>
      <Button variant="outline" onClick={openSupportChat} leftIcon={<MessageCircle size={18} />}>
        {t.support.chatButton}
      </Button>
    </div>
  );
}

/* ---------------------------------------------------------------- */

/** Urun sayfasindaki "Kutu Icerigi" sekmesi. */
export function InTheBoxList({ product }: { product: Product }) {

  return (
    <div>
      <ul className="space-y-1.5 text-sm text-zw-grey-700">
        {product.inTheBox.map((item, i) => (
          <li key={i} className="flex gap-2">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-zw-grey-400" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------------------------------------------------------- */

/**
 * Teknik ozellikler. Genis ekranda satirlar iki kolona bolunur (once sol
 * kolon yukaridan asagi, sonra sag); telefonda tek tablo gibi alt alta.
 */
export function SpecTable({ product }: { product: Product }) {
  const half = Math.ceil(product.specs.length / 2);
  const parts = [product.specs.slice(0, half), product.specs.slice(half)].filter((rows) => rows.length > 0);
  return (
    <div className="grid lg:grid-cols-2 lg:gap-x-12">
      {parts.map((rows, n) => (
        <table key={n} className="w-full text-sm">
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-b border-zw-grey-200">
                <th className="w-2/5 py-3 pr-4 text-left align-top font-semibold text-zw-grey-700">
                  {row.label}
                </th>
                <td className="py-3 text-zw-grey-600">{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- */

export function ProductHighlights({ product }: { product: Product }) {
  const t = useT();
  if (product.highlights.length === 0) return null;

  return (
    <div>
      <h2 className="mb-3 font-sans text-sm font-semibold text-zw-ink">{t.product.highlights}</h2>
      <div className="grid gap-2 sm:grid-cols-2">
        {product.highlights.map((h, i) => (
          <div key={i} className="flex items-start gap-2 text-sm text-zw-grey-700">
            <Check size={16} className="mt-0.5 shrink-0 text-zw-red-600" />
            {h}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */

export function ProductMeta({ product }: { product: Product }) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <span className="text-xs text-zw-grey-500">
        {t.product.sku}: <strong className="text-zw-grey-700">{product.sku}</strong>
      </span>
      {product.modelCode && (
        <span className="text-xs text-zw-grey-500">
          {t.product.model}: <strong className="text-zw-grey-700">{product.modelCode}</strong>
        </span>
      )}
    </div>
  );
}
