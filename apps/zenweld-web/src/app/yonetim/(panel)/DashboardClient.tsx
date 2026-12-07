"use client";

import { useEffect, useMemo, useState, useTransition, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { useDatabase, useNow } from "@zenweld/store";
import { AdminPageHeader } from "@/components/admin/AdminShell";
import { ServiceDashboard } from "@/components/admin/ServiceDashboard";
import { SiteDashboard } from "@/components/admin/SiteDashboard";
import { useDemoExpiredTransfers } from "@/lib/admin-sales";
import {
  DEFAULT_RANGE,
  RANGES,
  RANGE_COOKIE,
  SERVICE_TAB_VALUE,
  TAB_PARAM,
  parseRange,
  siteDashboard,
  type DashboardTab,
  type DateRange,
  type RangeKey,
  type SiteSummary,
} from "@/lib/admin-stats";
import { serviceDashboard, type ServiceSummary } from "@/lib/service-stats";

/** Donem secimi bu tarayicida hatirlanir (cerez; veritabani modunda sunucu da okur). */
function rememberRange(key: RangeKey) {
  document.cookie = `${RANGE_COOKIE}=${key}; path=/yonetim; max-age=31536000; samesite=lax`;
}

function savedRange(): RangeKey {
  const match = document.cookie.match(new RegExp(`(?:^|; )${RANGE_COOKIE}=([^;]*)`));
  return parseRange(match?.[1]);
}

const tabHref = (tab: DashboardTab) => (tab === "service" ? `/yonetim?${TAB_PARAM}=${SERVICE_TAB_VALUE}` : "/yonetim");

const TABS: { key: DashboardTab; label: string }[] = [
  { key: "site", label: "Ana site" },
  { key: "service", label: "Teknik Servis" },
];

/**
 * PANEL ANA SAYFASI (KARARLAR K-157): iki sekme, Ana site ve Teknik
 * Servis; ikisi de ayni donem seciminden (Gun, Hafta, Ay, Yil) beslenir.
 * Sekme adreste durur (?sekme=teknik-servis). Veritabani modunda yalnizca
 * acik sekmenin ozeti sunucuda hesaplanir (page.tsx) ve tarayiciya yalnizca
 * sonuc gelir; sekme ya da donem degisince sunucu yeniden hesaplar. Demo
 * modunda ayni hesap tarayicidaki veriyle yapilir.
 */
export function DashboardClient({ tab, site, service }: { tab: DashboardTab; site?: SiteSummary; service?: ServiceSummary }) {
  return site || service ? <ServerDashboard tab={tab} site={site} service={service} /> : <BrowserDashboard initialTab={tab} />;
}

function ServerDashboard({ tab, site, service }: { tab: DashboardTab; site?: SiteSummary; service?: ServiceSummary }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Secilen sekme hemen isaretlenir; ozeti sunucudan gelene kadar eskisi soluk gorunur.
  const [shown, setShown] = useState(tab);
  useEffect(() => setShown(tab), [tab]);
  const range = (site ?? service)!.range;
  return (
    <DashboardView
      tab={shown}
      range={range}
      pending={pending}
      onTab={(next) => {
        setShown(next);
        startTransition(() => router.replace(tabHref(next), { scroll: false }));
      }}
      onRange={(key) => {
        rememberRange(key);
        startTransition(() => router.refresh());
      }}
    >
      {site ? <SiteDashboard s={site} /> : <ServiceDashboard s={service!} />}
    </DashboardView>
  );
}

function BrowserDashboard({ initialTab }: { initialTab: DashboardTab }) {
  const db = useDatabase();
  const now = useNow();
  // Odeme suresi dolan havale siparisi ciroda ve "islem bekliyor"da sayilmasin
  // (veritabani modunda sunucu, veriyi okurken yapar).
  useDemoExpiredTransfers();
  const [rangeKey, setRangeKey] = useState<RangeKey>(DEFAULT_RANGE);
  const [tab, setTab] = useState(initialTab);
  useEffect(() => setRangeKey(savedRange()), []);
  const site = useMemo(
    () =>
      tab === "site"
        ? siteDashboard({ ...db, supportMessages: db.supportMessages ?? [], dealerApplications: db.dealerApplications ?? [] }, rangeKey, now)
        : undefined,
    [db, rangeKey, now, tab],
  );
  const service = useMemo(() => (tab === "service" ? serviceDashboard(db, rangeKey, now) : undefined), [db, rangeKey, now, tab]);
  return (
    <DashboardView
      tab={tab}
      range={(site ?? service)!.range}
      onTab={(next) => {
        setTab(next);
        window.history.replaceState(null, "", tabHref(next));
      }}
      onRange={(key) => {
        rememberRange(key);
        setRangeKey(key);
      }}
    >
      {site ? <SiteDashboard s={site} /> : <ServiceDashboard s={service!} />}
    </DashboardView>
  );
}

function DashboardView({
  tab,
  range,
  onTab,
  onRange,
  pending = false,
  children,
}: {
  tab: DashboardTab;
  range: DateRange;
  onTab: (tab: DashboardTab) => void;
  onRange: (key: RangeKey) => void;
  pending?: boolean;
  children: React.ReactNode;
}) {
  // Sekmeler arasinda sag/sol okla gecilir.
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = TABS.findIndex((t) => t.key === tab);
    const next = TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
    if (!next) return;
    onTab(next.key);
    document.getElementById(`pano-sekme-${next.key}`)?.focus();
  };

  return (
    <>
      <AdminPageHeader title="Panel" description="Ana sitenin ve teknik servisin özetleri." />

      <div className="flex flex-col gap-3 border-b border-zw-grey-200 sm:flex-row sm:items-end sm:justify-between">
        <div role="tablist" aria-label="Pano" className="-mb-px flex gap-6">
          {TABS.map((t) => (
            <button
              key={t.key}
              id={`pano-sekme-${t.key}`}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              aria-controls="pano"
              tabIndex={tab === t.key ? 0 : -1}
              onClick={() => onTab(t.key)}
              onKeyDown={onKey}
              className={`border-b-2 pb-3 font-display text-xl font-semibold transition-colors ${
                tab === t.key ? "border-zw-red-600 text-zw-ink" : "border-transparent text-zw-grey-500 hover:text-zw-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div role="radiogroup" aria-label="Dönem" className="mb-3 grid grid-cols-4 rounded-[4px] border border-zw-grey-300 bg-white p-0.5 sm:inline-flex">
          {RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              role="radio"
              aria-checked={range.key === r.key}
              title={r.title}
              onClick={() => onRange(r.key)}
              className={`rounded-[3px] px-3 py-1.5 text-sm font-semibold transition-colors sm:px-4 ${
                range.key === r.key ? "bg-zw-ink text-white" : "text-zw-grey-600 hover:bg-zw-grey-100 hover:text-zw-ink"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mb-5 mt-3 text-xs text-zw-grey-500" data-donem>
        <span className="font-semibold text-zw-grey-700">{range.name}:</span> {range.text}. Değişimler önceki dönemle, aynı ana kadar karşılaştırılır (
        {range.prevText}).
      </p>

      <div
        role="tabpanel"
        id="pano"
        aria-labelledby={`pano-sekme-${tab}`}
        aria-busy={pending}
        data-pano={tab}
        className={`transition-opacity ${pending ? "opacity-60" : ""}`}
      >
        {children}
      </div>
    </>
  );
}
