"use client";

import { useServiceAuth } from "@zenweld/auth";
import { SERVICE_KIND_LABELS } from "@zenweld/data";
import { ServicePanel } from "@/components/service/ui";
import { useT } from "@/lib/i18n-client";
import { fill } from "@zenweld/utils";

/**
 * TEKNIK SERVIS › GENEL BAKIS (KARARLAR K-131)
 *
 * Giris yapan hesabin servis noktasi, hesap bilgileri ve teknisyen listesi.
 * Bilgileri Zenweld yonetim panelinden gunceller; servis burada yalnizca
 * gorur. Servis talepleri ve is kayitlari sonraki asamalarda bu ekrana
 * eklenir (docs/TEKNIK-SERVIS.md › 7).
 */
export default function ServiceOverviewPage() {
  const t = useT().servicePanel;
  const { account } = useServiceAuth();
  if (!account) return null;

  const facts: [string, string][] = [
    [t.overview.servicePoint, [account.serviceName, account.serviceLocation].filter(Boolean).join(", ")],
    [t.overview.kind, SERVICE_KIND_LABELS[account.kind]],
    [t.overview.username, account.username],
    [t.overview.email, account.email],
  ];

  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="font-display text-4xl font-semibold leading-tight">{fill(t.overview.welcome, { name: account.contactName })}</h1>

      <div className="grid gap-6 md:grid-cols-[3fr_2fr]">
        <ServicePanel>
          <dl className="divide-y divide-sv-line">
            {facts.map(([label, value]) => (
              <div key={label} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[150px_1fr]">
                <dt className="text-sm text-sv-steel">{label}</dt>
                <dd className="break-words font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-sv-steel">{t.overview.emailHint}</p>
        </ServicePanel>

        <ServicePanel title={t.overview.technicians}>
          {account.technicians.length > 0 ? (
            <ul data-teknisyenler className="space-y-2">
              {account.technicians.map((name) => (
                <li key={name} className="font-semibold">
                  {name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sv-steel">{t.overview.noTechnicians}</p>
          )}
        </ServicePanel>
      </div>

      <p className="text-sm text-sv-steel">{t.overview.managedByZenweld}</p>
    </div>
  );
}
