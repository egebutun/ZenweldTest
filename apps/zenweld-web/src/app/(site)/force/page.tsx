import { PageData } from "@/components/common/PageData";
import { ForcePage } from "@/components/force/ForcePage";
import { pageMetadataFor } from "@/lib/server/page-metadata";
import { getDealerPageData } from "@/lib/server/catalog";
import { FORCE_SHOWCASE } from "@/lib/force";

export const generateMetadata = pageMetadataFor("/force");

export default async function Page() {
  // Veritabani modunda bayiler (Force bayileri haritasi) ve dort makinenin bayi stogu
  // (Bayi Bul) sunucudan; demo modunda null.
  return (
    <PageData data={await getDealerPageData(FORCE_SHOWCASE.map((m) => m.slug))}>
      <ForcePage />
    </PageData>
  );
}
