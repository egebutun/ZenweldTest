import { Suspense } from "react";
import { readRequestWarranties, readServicePage, readServicePoints } from "@zenweld/db";
import { PageData } from "@/components/common/PageData";
import { pageParam, readerOf } from "@/lib/admin-lists";
import { LoginRedirect } from "@/components/admin/LoginRedirect";
import { hasPanelSession, panelCatalog } from "@/lib/server/admin";
import { database, usesDatabase } from "@/lib/server/db";
import { ServiceRequestsClient } from "./ServiceRequestsClient";

type Params = Promise<Record<string, string | string[] | undefined>>;

/**
 * Servis Kayitlari (KARARLAR K-134). Veritabani modunda adresteki sayfa,
 * kategori adlari, servis noktalari (atama; merkez dahil) ve sayfadaki
 * makinelerin garanti kayitlari sunucudan gelir (KARARLAR K-99); demo
 * modunda tarayicidaki veri.
 */
export default async function AdminServiceRequestsPage({ searchParams }: { searchParams: Params }) {
  if (!usesDatabase()) {
    return (
      <Suspense>
        <ServiceRequestsClient />
      </Suspense>
    );
  }
  if (!(await hasPanelSession())) return <LoginRedirect />;
  const db = database();
  const page = await readServicePage(db, pageParam(readerOf(await searchParams)));
  const [catalog, points, warranties] = await Promise.all([panelCatalog(), readServicePoints(db), readRequestWarranties(db, page.rows)]);
  return (
    <PageData data={{ ...catalog, warranties }}>
      <Suspense>
        <ServiceRequestsClient page={page} points={points} />
      </Suspense>
    </PageData>
  );
}
