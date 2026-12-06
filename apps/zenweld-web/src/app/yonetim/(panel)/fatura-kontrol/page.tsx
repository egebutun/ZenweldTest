import { readInvoiceChecks } from "@zenweld/db";
import { PageData } from "@/components/common/PageData";
import { LoginRedirect } from "@/components/admin/LoginRedirect";
import { hasPanelSession, panelCatalog } from "@/lib/server/admin";
import { database, usesDatabase } from "@/lib/server/db";
import { InvoiceCheckClient } from "./InvoiceCheckClient";

/**
 * Teknik Servis › Fatura Kontrol (adim 2.3; KARARLAR K-142). Veritabani
 * modunda faturali kayitlar ve makinelerinin satis kayitlari her acilista ve
 * her karardan sonra sunucudan okunur.
 */
export default async function AdminInvoiceCheckPage() {
  if (!usesDatabase()) return <InvoiceCheckClient />;
  if (!(await hasPanelSession())) return <LoginRedirect />;
  const { warranties, serials, openSerials, forceSellers } = await readInvoiceChecks(database());
  return (
    <PageData data={{ ...(await panelCatalog()), warranties, machineSerials: serials }}>
      <InvoiceCheckClient openSerials={openSerials} forceSellers={forceSellers} />
    </PageData>
  );
}
