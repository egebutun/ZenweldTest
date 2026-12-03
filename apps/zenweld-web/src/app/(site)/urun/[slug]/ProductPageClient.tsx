"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { productOptionsView, productVideos } from "@zenweld/data";
import { findProductBySlug, isProductInStock, listProducts, listVideos, movedProductPath, useDatabase } from "@zenweld/store";
import { Accordion, Tabs } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { OnlineRetailers } from "@/components/product/OnlineRetailers";
import {
  AddToCart,
  AskSupport,
  InTheBoxList,
  OutOfStockNote,
  PriceBlock,
  ProductGallery,
  ProductHighlights,
  ProductMeta,
  ProductTitle,
  PurchaseFacts,
  SpecTable,
  StockedDealersModal,
  WhereToBuy,
} from "@/components/product/ProductDetailParts";
import { ProductBuyBar } from "@/components/product/ProductBuyBar";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductSupportChat } from "@/components/support/ProductSupportChat";
import { VariantPicker } from "@/components/product/VariantPicker";
import { ProductReviewsSection } from "@/components/product/ProductReviewsSection";
import { resolveVariant } from "@/lib/variants";
import { useT } from "@/lib/i18n-client";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { catalogTrail } from "@/lib/catalog";
import { productSeo } from "@/lib/seo";
import { useMovedRedirect, useSeoTitle } from "@/lib/page-seo-client";

export function ProductPageClient({ slug }: { slug: string }) {
  const t = useT();
  const db = useDatabase();
  const [tab, setTab] = useState("specs");
  const [variantId, setVariantId] = useState<string>();
  const [dealersOpen, setDealersOpen] = useState(false);

  const product = useMemo(() => findProductBySlug(slug, db), [slug, db]);
  const moved = useMemo(() => (product ? undefined : movedProductPath(slug, db)), [product, slug, db]);
  useMovedRedirect(moved);
  useSeoTitle(product && productSeo(product).title);

  const view = useMemo(
    () => (product ? productOptionsView(product, db.optionDefinitions) : undefined),
    [product, db],
  );

  // ?secenek=su-sogutmali_8-m ile gelen link o varyantla acilir. Google'a
  // sayfa tek adresle gider (canonical: /urun/...). Ilk cizimde ornek veri
  // kullanilir; panelde eklenen varyant tarayicidaki veri yuklenince
  // bulunur, bu yuzden link varyant bulunana ya da ziyaretci secim yapana
  // kadar yeniden denenir.
  const linkPending = useRef(true);
  useEffect(() => {
    if (!linkPending.current || !view) return;
    const wanted = new URLSearchParams(window.location.search).get("secenek");
    if (!wanted) {
      linkPending.current = false;
    } else if (view.variants.some((v) => v.id === wanted)) {
      linkPending.current = false;
      setVariantId(wanted);
    }
  }, [view]);

  // Secim adrese de yazilir; kopyalanan link bu varyantla acilir.
  const choose = (id: string) => {
    linkPending.current = false;
    setVariantId(id);
    const url = new URL(window.location.href);
    url.searchParams.set("secenek", id);
    window.history.replaceState(null, "", url);
  };

  const related = useMemo(() => {
    if (!product) return [];
    return listProducts(db)
      .filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug)
      .slice(0, 4);
  }, [product, db]);

  // Satin alma bolumu ekranda mi; Sepete Ekle satiri ekranin ustunden (ustte
  // sabit duran 72 px'lik basligin altina) ciktiysa telefonda alt cubuk
  // gosterilir. Ogeler state'te tutulur: yeniden cizilen oge de izlenir.
  const [column, setColumn] = useState<HTMLDivElement | null>(null);
  const [buy, setBuy] = useState<HTMLDivElement | null>(null);
  const [columnInView, setColumnInView] = useState(true);
  const [buyAbove, setBuyAbove] = useState(false);
  useEffect(() => {
    if (!column || !buy) return;
    // Kaydirma olayiyla olculur: hizli ya da atlayarak kaydirmada da
    // (IntersectionObserver ara durumu kacirabilir) dogru sonuc verir.
    let frame = 0;
    const measure = () => {
      frame = 0;
      const c = column.getBoundingClientRect();
      setColumnInView(c.bottom > 0 && c.top < window.innerHeight);
      setBuyAbove(buy.getBoundingClientRect().bottom < 72);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [column, buy]);

  if (!product) {
    if (moved) return null;
    notFound();
  }

  // Secilen secenek fiyati, urun kodunu, teknik ozellikleri, kutu
  // icerigini ve fotografi degistirir. Alt bilesenlerin imzasini
  // degistirmemek icin secimi uygulanmis bir urun nesnesi turetiyoruz.
  // priceExVat secenegin NORMAL fiyatidir; kampanya indirimi gosterimde
  // uygulanir. Yorumlar urunun tumu icindir; secimle degismez.
  const variant = resolveVariant(product, view, variantId);
  const shown: typeof product = {
    ...product,
    priceExVat: variant.priceExVat,
    specs: variant.specs,
    sku: variant.sku,
    inTheBox: variant.inTheBox,
  };

  const inStock = isProductInStock(product, variant.variantId, db);

  const tabs = [
    { id: "specs", label: t.product.specs },
    { id: "description", label: t.product.description },
    ...(shown.inTheBox.length > 0 ? [{ id: "box", label: t.product.inTheBox }] : []),
    { id: "warranty", label: t.product.warranty },
    { id: "faq", label: t.product.faqShort },
  ];

  return (
    <>
      {/* Breadcrumb */}
      <div className="border-b border-zw-grey-200 bg-zw-grey-50">
        <div className="zw-container py-3">
          <Breadcrumbs
            trail={catalogTrail(
              product.section,
              { categorySlug: product.categorySlug },
              { categories: db.categories, groups: db.categoryGroups },
            )}
            current={product.name}
          />
        </div>
      </div>

      <div className="zw-container py-6 lg:py-10">
        {/* Ust kisim: solda fotograf (masaustunde sayfayla birlikte kayar ve
            satin alma kolonu bitene kadar ekranda kalir), sagda satin alma.
            Altta tam genislikte sekmeler, online magazalar, yorumlar ve
            benzer urunler. Telefonda sira ayni: teknik ozellikler online
            magaza kutularindan once gelir. */}
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-x-12">
          <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
            {/* Secenegin fotografi degisince galeri o fotografla yeniden acilir */}
            <ProductGallery key={variant.image ?? ""} product={product} initialImage={variant.image} videos={productVideos(listVideos(db), product.id)} />
          </div>

          <div ref={setColumn} className="min-w-0">
            <ProductTitle name={product.name} />
            <p className="mt-3 text-sm leading-relaxed text-zw-grey-600 sm:text-base">
              {product.shortDescription}
            </p>

            <div className="mt-3">
              <ProductMeta product={shown} />
            </div>

            <VariantPicker view={view} active={variant.variant} onChange={choose} />

            <PriceBlock product={shown} />

            <div ref={setBuy} className="mt-5">
              <AddToCart product={product} variantId={variant.variantId} inStock={inStock} />
            </div>

            <div className="mt-5 space-y-5">
              {!inStock && <OutOfStockNote productId={product.id} variantId={variant.variantId} />}
              {inStock && <PurchaseFacts product={shown} />}
              <WhereToBuy product={shown} variantId={variant.variantId} inStock={inStock} onOpenDealers={() => setDealersOpen(true)} />
              {!inStock && <PurchaseFacts product={shown} warrantyOnly />}
              <ProductHighlights product={product} />
              <AskSupport />
            </div>
          </div>
        </div>

        {/* Sekmeler: Teknik Ozellikler, Aciklama, Kutu Icerigi, Garanti, SSS */}
        <div className="mt-10 min-w-0 lg:mt-14">
          <Tabs tabs={tabs} active={tab} onChange={setTab} size="sm" />
          <div className="py-6">
            {tab === "specs" && <SpecTable product={shown} />}

            {tab === "box" && (
              <div className="max-w-3xl">
                <InTheBoxList product={shown} />
              </div>
            )}

            {tab === "description" && (
              <div className="max-w-3xl space-y-4 text-sm leading-relaxed text-zw-grey-700">
                <p>{product.description}</p>
                {product.manualUrl && (
                  <a
                    href={product.manualUrl}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-zw-red-600 hover:underline"
                  >
                    <FileText size={16} />
                    {t.product.manual} (PDF)
                  </a>
                )}
              </div>
            )}

            {tab === "warranty" && (
              <div className="max-w-3xl space-y-4 text-sm leading-relaxed text-zw-grey-700">
                <p>
                  <strong>
                    {t.product.warrantyMonths.replace(
                      "{months}",
                      String(product.warrantyMonths),
                    )}
                  </strong>
                </p>
                <p>
                  Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor
                  incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis
                  nostrud exercitation ullamco laboris.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/garanti/kayit"
                    className="text-sm font-semibold text-zw-red-600 hover:underline"
                  >
                    {t.explore.registerWarranty} →
                  </Link>
                  <Link
                    href="/garanti/sorgulama"
                    className="text-sm font-semibold text-zw-red-600 hover:underline"
                  >
                    {t.explore.checkWarranty} →
                  </Link>
                </div>
              </div>
            )}

            {tab === "faq" && (
              <div className="max-w-3xl">
                <Accordion
                  // Tum sorular gosteriliyor; onceden ilk 6 ile sinirliydi.
                  items={db.faqs.map((f) => ({
                    id: f.id,
                    title: f.question,
                    content: f.answer,
                  }))}
                />
              </div>
            )}
          </div>
        </div>

        <OnlineRetailers product={shown} variantId={variant.variantId} />

        <div className="mt-12">
          <ProductReviewsSection product={product} />
        </div>

        {related.length > 0 && (
          <div className="mt-12">
            <h2 className="mb-5 font-display text-2xl font-bold uppercase">
              {t.product.related}
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} rowOnPhone />
              ))}
            </div>
          </div>
        )}
      </div>

      <StockedDealersModal
        open={dealersOpen}
        onClose={() => setDealersOpen(false)}
        product={shown}
        variantId={variant.variantId}
        variantLabel={variant.variant?.label}
      />

      {buyAbove && (
        <ProductBuyBar
          product={shown}
          variantId={variant.variantId}
          inStock={inStock}
          onOpenDealers={() => setDealersOpen(true)}
        />
      )}

      {/* Destek sohbeti yalnizca urun sayfalarinda gosteriliyor. */}
      <ProductSupportChat product={shown} hideLauncher={columnInView} />
    </>
  );
}
