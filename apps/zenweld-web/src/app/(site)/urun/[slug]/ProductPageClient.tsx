"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { productOptionsView, productVideos } from "@zenweld/data";
import { findProductBySlug, isProductInStock, listProducts, listVideos, movedProductPath, useDatabase } from "@zenweld/store";
import { Accordion, Tabs, tabId, tabPanelId } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { OnlineRetailers } from "@/components/product/OnlineRetailers";
import {
  AddToCart,
  InTheBoxList,
  PriceBlock,
  ProductGallery,
  ProductHighlights,
  ProductMeta,
  SpecTable,
  SupportCta,
  TrustBadges,
} from "@/components/product/ProductDetailParts";
import { WhereToBuyButton } from "@/components/dealers/DealerFinder";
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

/** Urun sayfasindaki sekmelerin kimlik on eki (tabId / tabPanelId). */
const TABS_ID = "urun";

export function ProductPageClient({ slug }: { slug: string }) {
  const t = useT();
  const db = useDatabase();
  const [tab, setTab] = useState("specs");
  const [variantId, setVariantId] = useState<string>();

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

  const tabs = [
    { id: "specs", label: t.product.specs },
    { id: "description", label: t.product.description },
    ...(shown.inTheBox.length > 0 ? [{ id: "box", label: t.product.inTheBox }] : []),
    { id: "warranty", label: t.product.warranty },
    { id: "faq", label: t.product.faqShort },
  ];
  // Secilen sekme bu kombinasyonda yoksa (orn. kutu icerigi olmayan secenek) ilk sekme.
  const activeTab = tabs.some((x) => x.id === tab) ? tab : "specs";
  // Butun sekmelerin icerigi sayfada (HTML'de) durur, secili olmayan gizlenir:
  // arama motorlari aciklamayi, kutu icerigini, garantiyi ve SSS'yi tiklamadan
  // okur (kod incelemesi 8.3; docs/SEO.md › 16 › 3).
  const panel = (id: string) => ({
    role: "tabpanel" as const,
    id: tabPanelId(TABS_ID, id),
    "aria-labelledby": tabId(TABS_ID, id),
    hidden: activeTab !== id,
  });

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
        {/* Masaustunde: solda fotograf ve altinda sekmeler, sagda urun bilgisi.
            Telefonda sira: fotograf, urun bilgisi, sekmeler. Ikinci satir (1fr)
            sag kolon uzun oldugunda fotografin altinda bosluk kalmasini onler. */}
        <div className="grid gap-8 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-8">
          <div className="lg:col-start-1 lg:row-start-1">
            {/* Secenegin fotografi degisince galeri o fotografla yeniden acilir */}
            <ProductGallery key={variant.image ?? ""} product={product} initialImage={variant.image} videos={productVideos(listVideos(db), product.id)} />
          </div>

          <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            {/* Urun adi ozel isim: CSS uppercase Turkce yerelde i -> İ cevirir */}
            <h1 className="font-display text-2xl font-bold leading-tight sm:text-3xl">
              {product.name}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-zw-grey-600 sm:text-base">
              {product.shortDescription}
            </p>

            <div className="mt-4">
              <ProductMeta product={shown} />
            </div>

            <VariantPicker view={view} active={variant.variant} onChange={choose} />

            <PriceBlock product={shown} />
            <ProductHighlights product={product} />

            <div className="mt-6 space-y-3">
              <AddToCart
                product={product}
                variantId={variant.variantId}
                inStock={isProductInStock(product, variant.variantId, db)}
              />
              <WhereToBuyButton product={shown} variantId={variant.variantId} variantLabel={variant.variant?.label} />
            </div>

            <OnlineRetailers product={shown} variantId={variant.variantId} />
            <TrustBadges />
            <SupportCta />
          </div>

          {/* Sekmeler: Teknik Ozellikler, Aciklama, Kutu Icerigi, Garanti, SSS */}
          <div className="min-w-0 lg:col-start-1 lg:row-start-2">
          <Tabs tabs={tabs} active={activeTab} onChange={setTab} size="sm" idPrefix={TABS_ID} />
          <div className="py-6">
            <div {...panel("specs")}>
              <SpecTable product={shown} />
            </div>

            {shown.inTheBox.length > 0 && (
              <div {...panel("box")}>
                <InTheBoxList product={shown} />
              </div>
            )}

            <div {...panel("description")}>
              <div className="space-y-4 text-sm leading-relaxed text-zw-grey-700">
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
            </div>

            <div {...panel("warranty")}>
              <div className="space-y-4 text-sm leading-relaxed text-zw-grey-700">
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
            </div>

            <div {...panel("faq")}>
              <Accordion
                // Tum sorular gosteriliyor; onceden ilk 6 ile sinirliydi.
                items={db.faqs.map((f) => ({
                  id: f.id,
                  title: f.question,
                  content: f.answer,
                }))}
              />
            </div>
          </div>
          </div>
        </div>

        <div className="mt-12">
          <ProductReviewsSection product={product} />
        </div>

        {related.length > 0 && (
          <div className="mt-8">
            <h2 className="mb-6 font-display text-3xl font-bold uppercase">
              {t.product.related}
            </h2>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Destek sohbeti yalnizca urun sayfalarinda gosteriliyor. */}
      <ProductSupportChat product={shown} />
    </>
  );
}
