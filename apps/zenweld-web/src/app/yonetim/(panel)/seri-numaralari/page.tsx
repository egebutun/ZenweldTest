import { Suspense } from "react";
import { readDealers, readSerialsPage } from "@zenweld/db";
import { PageData } from "@/components/common/PageData";
import { readerOf, serialListFilter } from "@/lib/admin-lists";
import { hasPanelSession, panelCatalog } from "@/lib/server/admin";
import { database, usesDatabase } from "@/lib/server/db";
import { SerialsClient } from "./SerialsClient";

type Params = Promise<Record<string, string | string[] | undefined>>;

/**
 * Teknik Servis › Seri Numaraları (KARARLAR K-132). Veritabani modunda
 * adresteki suzgeclerle (arama, durum, sayfa) yalnizca bir sayfa ve sayilar
 * sunucudan gelir; urun adlari sitenin katalogundan, bayiler ayrica okunur.
 */
export default async function AdminSerialsPage({ searchParams }: { searchParams: Params }) {
  if (!usesDatabase()) {
    return (
      <Suspense>
        <SerialsClient />
      </Suspense>
    );
  }
  if (!(await hasPanelSession())) return null;
  const page = await readSerialsPage(database(), serialListFilter(readerOf(await searchParams)));
  return (
    <PageData data={{ ...(await panelCatalog()), dealers: await readDealers(database()) }}>
      <Suspense>
        <SerialsClient page={page} />
      </Suspense>
    </PageData>
  );
}
