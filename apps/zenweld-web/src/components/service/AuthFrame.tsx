"use client";

import type { ReactNode } from "react";
import { ZenweldLogo } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { useT } from "@/lib/i18n-client";

/**
 * TEKNIK SERVIS: GIRIS, SIFREMI UNUTTUM VE YENI SIFRE SAYFALARININ CERCEVESI
 *
 * Solda (telefonda ustte) modulun adi, sagda form. Ana sitenin ust menusu
 * ve alt bilgisi burada yoktur; siteye tek bir baglantiyla donulur.
 */
export function ServiceAuthFrame({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const t = useT().servicePanel;
  return (
    <div className="flex min-h-screen flex-col bg-sv-sheet text-sv-ink">
      <div className="sv-tint" aria-hidden />
      <div className="grid flex-1 lg:grid-cols-[minmax(320px,2fr)_3fr]">
        <aside className="flex flex-col justify-between gap-8 bg-sv-ink px-6 py-8 text-white sm:px-10 lg:py-12">
          <div>
            <ZenweldLogo variant="light" className="h-7 w-auto" />
            <p className="mt-8 font-display text-4xl font-semibold leading-none sm:text-5xl lg:mt-16">{t.name}</p>
            <p className="mt-3 max-w-xs text-base text-white/70">{t.loginSubtitle}</p>
          </div>
          <Link href="/" className="w-fit text-sm font-semibold text-white/70 underline-offset-4 hover:text-white hover:underline">
            {t.backToSite}
          </Link>
        </aside>

        <main className="flex items-start justify-center px-4 py-10 sm:px-8 lg:items-center lg:py-12">
          <div className="w-full max-w-md">
            <h1 className="font-display text-3xl font-semibold">{title}</h1>
            {subtitle && <p className="mt-2 text-base text-sv-steel">{subtitle}</p>}
            <div className="mt-6">{children}</div>
          </div>
        </main>
      </div>
    </div>
  );
}
