import { readServiceAccountsPanel } from "@zenweld/db";
import { PageData } from "@/components/common/PageData";
import { hasPanelSession } from "@/lib/server/admin";
import { database, usesDatabase } from "@/lib/server/db";
import { ServiceAccountsClient } from "./ServiceAccountsClient";

/** Teknik Servis › Servis Hesapları. Veritabani modunda her acilista ve her kayittan sonra sunucudan okunur (KARARLAR K-99). */
export default async function AdminServiceAccountsPage() {
  if (!usesDatabase()) return <ServiceAccountsClient />;
  if (!(await hasPanelSession())) return null;
  return (
    <PageData data={await readServiceAccountsPanel(database())}>
      <ServiceAccountsClient />
    </PageData>
  );
}
