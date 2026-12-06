import { readSparePartsPanel } from "@zenweld/db";
import { PageData } from "@/components/common/PageData";
import { LoginRedirect } from "@/components/admin/LoginRedirect";
import { hasPanelSession, panelCatalog } from "@/lib/server/admin";
import { database, usesDatabase } from "@/lib/server/db";
import { SparePartsClient } from "./SparePartsClient";

/**
 * Teknik Servis › Yedek Parça ve Şemalar (KARARLAR K-140, K-147, K-151).
 * Parça listesi ve şema numaraları Excel'le yüklenir; şema görseli ve
 * numaraların yeri panelde girilir. Veritabanı modunda parçalar, modelleri
 * ve şemalar her açılışta sunucudan okunur; ürün adları sitenin katalogundan.
 */
export default async function AdminSparePartsPage() {
  if (!usesDatabase()) return <SparePartsClient />;
  if (!(await hasPanelSession())) return <LoginRedirect />;
  const { spareParts, schematics } = await readSparePartsPanel(database());
  return (
    <PageData data={{ ...(await panelCatalog()), spareParts, schematics }}>
      <SparePartsClient />
    </PageData>
  );
}
