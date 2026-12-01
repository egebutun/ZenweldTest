import { readSparePartsPanel } from "@zenweld/db";
import { PageData } from "@/components/common/PageData";
import { hasPanelSession, panelCatalog } from "@/lib/server/admin";
import { database, usesDatabase } from "@/lib/server/db";
import { SparePartsClient } from "./SparePartsClient";

/**
 * Teknik Servis › Yedek Parça ve Şemalar (KARARLAR K-140, K-147). Bugün
 * salt okunur; liste ileride sahibinin Excel dosyasıyla panelden yüklenir.
 * Veritabanı modunda parçalar, modelleri ve şemalar her açılışta sunucudan
 * okunur; ürün adları sitenin katalogundan.
 */
export default async function AdminSparePartsPage() {
  if (!usesDatabase()) return <SparePartsClient />;
  if (!(await hasPanelSession())) return null;
  const { spareParts, schematics } = await readSparePartsPanel(database());
  return (
    <PageData data={{ ...(await panelCatalog()), spareParts, schematics }}>
      <SparePartsClient />
    </PageData>
  );
}
