import { PageData } from "@/components/common/PageData";
import { CardPaymentProvider } from "@/lib/card-payment";
import { getContractPageData } from "@/lib/server/content";
import { pageMetadataFor } from "@/lib/server/page-metadata";
import { cardPaymentOpen } from "@/lib/server/payment";

export const generateMetadata = pageMetadataFor("/odeme");

/**
 * Siparis sozlesmelerinin metni yalnizca bu sayfaya gider (veritabani modu);
 * demo modunda null. Kartla odemenin acik olup olmadigini sunucu soyler (K-182).
 */
export default async function Layout({ children }: { children: React.ReactNode }) {
  return (
    <CardPaymentProvider open={cardPaymentOpen()}>
      <PageData data={await getContractPageData()}>{children}</PageData>
    </CardPaymentProvider>
  );
}
