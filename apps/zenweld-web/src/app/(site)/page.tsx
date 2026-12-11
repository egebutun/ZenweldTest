import { JsonLd } from "@/components/common/JsonLd";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo";
import { ReviewMarquee } from "@/components/home/ReviewMarquee";
import { WelcomeGate } from "@/components/layout/WelcomeGate";
import { PageData } from "@/components/common/PageData";
import { defaultSettings } from "@zenweld/data";
import { getHomePageData, getServerCatalog } from "@/lib/server/catalog";
import { pageMetadataFor } from "@/lib/server/page-metadata";
import { CategoryShowcase } from "@/components/home/CategoryShowcase";
import { HomeHeroSection } from "@/components/home/HomeHero";
import { TrustStrip } from "@/components/home/TrustStrip";
import { HomeVideos } from "@/components/home/HomeVideos";
import {
  CtaCards,
  DealerStrip,
  FaqAndBlog,
  FinderBand,
  MultiprocessStrip,
  SeriesStrips,
  WhyZenweld,
} from "@/components/home/HomeSections";

/**
 * Ana sayfanin basligi, aciklamasi, asil adresi ve onizlemesi; panelde
 * Sayfa SEO'dan degistirilen deger veritabani modunda buradan gelir.
 */
export const generateMetadata = pageMetadataFor("/");

export default async function HomePage() {
  // Veritabani modunda bayi bulucunun bayileri ve one cikan yorumlar
  // sunucudan; demo modunda null.
  const pageData = await getHomePageData();
  // Sirket satiri yoksa baslangic degerleri (Magaza Ayarlari > Sirket ve Iletisim).
  const { settings } = await getServerCatalog();
  const company = { ...defaultSettings.company, ...settings.company };

  return (
    <PageData data={pageData}>
      {/* Karsilama penceresi yalnizca anasayfada; kodu yalnizca acilacaksa iner. */}
      <WelcomeGate />
      <JsonLd data={websiteJsonLd()} />
      <JsonLd data={organizationJsonLd(company)} />
      <HomeHeroSection />
      <TrustStrip />
      <CategoryShowcase />
      <SeriesStrips />
      <MultiprocessStrip />
      <FinderBand />
      <DealerStrip />
      <HomeVideos />
      <WhyZenweld />
      <ReviewMarquee />
      <CtaCards />
      <FaqAndBlog />
    </PageData>
  );
}
