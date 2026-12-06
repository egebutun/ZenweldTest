import { cookies } from "next/headers";
import { readDashboardPanel, readServiceDashboard } from "@zenweld/db";
import { RANGE_COOKIE, TAB_PARAM, parseRange, parseTab, siteDashboard } from "@/lib/admin-stats";
import { serviceDashboard } from "@/lib/service-stats";
import { LoginRedirect } from "@/components/admin/LoginRedirect";
import { hasPanelSession } from "@/lib/server/admin";
import { database, usesDatabase } from "@/lib/server/db";
import { DashboardClient } from "./DashboardClient";

type Params = Promise<Record<string, string | string[] | undefined>>;

/**
 * Panel ana sayfasi: Ana site ve Teknik Servis sekmeleri (KARARLAR K-157).
 * Veritabani modunda acik sekmenin kayitlari her acilista sunucuda okunur
 * ve ozet sunucuda hesaplanir; tarayiciya yalnizca sonuc gider
 * (siparislerin, uyelerin, servis taleplerinin kendileri gitmez). Donem
 * cerezden, sekme adresten okunur. Demo modunda ayni hesap tarayicida
 * yapilir (lib/admin-stats.ts, lib/service-stats.ts).
 */
export default async function AdminDashboardPage({ searchParams }: { searchParams: Params }) {
  const tab = parseTab((await searchParams)[TAB_PARAM]);
  if (!usesDatabase()) return <DashboardClient tab={tab} />;
  if (!(await hasPanelSession())) return <LoginRedirect />;
  const now = new Date();
  const range = parseRange((await cookies()).get(RANGE_COOKIE)?.value);
  if (tab === "service") {
    return <DashboardClient tab={tab} service={serviceDashboard(await readServiceDashboard(database()), range, now)} />;
  }
  // Once suresi dolan havaleler iptal edilir: siparis sayfalari gibi islem icinde.
  const records = await database().transaction((tx) => readDashboardPanel(tx, now));
  return <DashboardClient tab={tab} site={siteDashboard(records, range, now)} />;
}
