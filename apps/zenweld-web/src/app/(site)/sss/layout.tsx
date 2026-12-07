import { JsonLd } from "@/components/common/JsonLd";
import { sssFaqJsonLd } from "@/lib/seo";
import { getServerContent } from "@/lib/server/content";
import { pageMetadataFor } from "@/lib/server/page-metadata";

export const generateMetadata = pageMetadataFor("/sss");

/**
 * Sitenin soru-cevaplari Google'a soru-cevap (FAQPage) olarak yalnizca bu
 * sayfadan gider; anasayfadan ve Hakkimizda'dan gitmez (KARARLAR K-123;
 * docs/SEO.md › 16 › 6).
 */
export default async function Layout({ children }: { children: React.ReactNode }) {
  const data = sssFaqJsonLd((await getServerContent()).faqs);
  return (
    <>
      {data && <JsonLd data={data} />}
      {children}
    </>
  );
}
