import { readServicePricesPanel } from "@zenweld/db";
import { PageData } from "@/components/common/PageData";
import { LoginRedirect } from "@/components/admin/LoginRedirect";
import { hasPanelSession, panelCatalog } from "@/lib/server/admin";
import { database, usesDatabase } from "@/lib/server/db";
import { PricesClient } from "./PricesClient";

/**
 * Teknik Servis › Fiyat Listeleri (KARARLAR K-146, K-150): işçilik (işlem
 * başına), kurulum (modele göre), km ücreti. Veritabanı modunda her
 * açılışta ve her kayıttan sonra sunucudan okunur; ürün adları sitenin
 * katalogundan.
 */
export default async function AdminPricesPage() {
  if (!usesDatabase()) return <PricesClient />;
  if (!(await hasPanelSession())) return <LoginRedirect />;
  const servicePrices = await readServicePricesPanel(database());
  return (
    <PageData data={{ ...(await panelCatalog()), servicePrices }}>
      <PricesClient />
    </PageData>
  );
}
