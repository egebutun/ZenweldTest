import { JsonLd } from "@/components/common/JsonLd";
import { PageData } from "@/components/common/PageData";
import { faqPageJsonLd } from "@/lib/seo";
import { getAboutPageData, getServerContent } from "@/lib/server/content";
import { pageMetadataFor } from "@/lib/server/page-metadata";

export const generateMetadata = pageMetadataFor("/hakkimizda");

/**
 * Hakkimizda icerigi yalnizca bu sayfaya gider (veritabani modu); demo
 * modunda null. Sayfanin sonundaki soru-cevap Google'a soru-cevap olarak
 * bildirilir (docs/SEO.md › 11; KARARLAR K-160).
 */
export default async function Layout({ children }: { children: React.ReactNode }) {
  const data = await getAboutPageData();
  const about = data?.about ?? (await getServerContent()).about;
  const faqs = about.faq.items.filter((q) => q.question && q.answer);
  return (
    <PageData data={data}>
      {faqs.length > 0 && <JsonLd data={faqPageJsonLd(faqs)} />}
      {children}
    </PageData>
  );
}
