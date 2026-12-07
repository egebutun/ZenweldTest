import { PageData } from "@/components/common/PageData";
import { getAboutPageData } from "@/lib/server/content";
import { pageMetadataFor } from "@/lib/server/page-metadata";

export const generateMetadata = pageMetadataFor("/hakkimizda");

/**
 * Hakkimizda icerigi yalnizca bu sayfaya gider (veritabani modu); demo
 * modunda null. Sayfada soru-cevap bolumu yoktur; sorular ve Google'a
 * giden soru-cevap bilgisi SSS sayfasindadir (KARARLAR K-160, K-123).
 */
export default async function Layout({ children }: { children: React.ReactNode }) {
  return <PageData data={await getAboutPageData()}>{children}</PageData>;
}
