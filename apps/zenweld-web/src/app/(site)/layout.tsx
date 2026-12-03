import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource/barlow-condensed/400.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "../fonts.css";
import "../globals.css";

import { tr } from "@zenweld/i18n";
import { SITE_DESCRIPTION, SITE_NAME, getSiteUrl, isNoIndex, socialMetadata } from "@/lib/seo";
import { HOME_TITLE } from "@/lib/page-meta";
import { StaticPageSeoTitle } from "@/lib/page-seo-client";
import { getLayoutData } from "@/lib/server/catalog";
import { Providers } from "./providers";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { WelcomeGate } from "@/components/layout/WelcomeGate";
import { CookieBanner } from "@/components/layout/CookieBanner";

/** Android Chrome ve iOS Safari tarayıcı çubuğunu marka rengine boyar. */
export const viewport: Viewport = {
  themeColor: "#b82429",
  width: "device-width",
  initialScale: 1,
};

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(getSiteUrl()),
    title: { default: HOME_TITLE, template: `%s | ${SITE_NAME}` },
    description: SITE_DESCRIPTION,
    applicationName: SITE_NAME,
    // Asil adres (canonical) burada verilmez: verilseydi kendi adresini
    // bildirmeyen her sayfa "asil adresim ana sayfa" demis olurdu. Ana
    // sayfanin adresi (site)/page.tsx'te.
    robots: isNoIndex()
      ? { index: false, follow: false }
      : { index: true, follow: true },
    ...socialMetadata({ title: HOME_TITLE, description: SITE_DESCRIPTION, path: "/" }),
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  // Veri kaynagi veritabaniysa katalog sunucuda okunur (en fazla 60 saniye
  // eski) ve butun sayfalara verilir; demo modunda null.
  const data = await getLayoutData();
  return (
    // scroll-pt: baglantiyla ya da odakla gidilen yer yapiskan ust menunun
    // (72 px) altinda kalmaz. zw-site: sitenin klavye odak halkasi (theme.css).
    <html lang="tr" className="zw-site scroll-pt-[72px]">
      <body className="min-h-screen bg-white antialiased">
        <Providers data={data}>
          {/* Cerez bandi belgede en basta: klavyeyle ilk ulasilan odur. Ekranda
              sayfanin altinda durur. Karsilama penceresi secim yapilinca acilir. */}
          <CookieBanner />
          {/* Icerige atla: Tab'a basinca gorunur, ust menuyu atlayip ana icerige
              gider. Cerez bandi aciksa ondan sonra, degilse ilk Tab duragi. */}
          <a
            href="#icerik"
            className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-4 focus-visible:z-[700] focus-visible:rounded-[4px] focus-visible:bg-zw-ink focus-visible:px-4 focus-visible:py-3 focus-visible:text-sm focus-visible:font-semibold focus-visible:text-white"
          >
            {tr.common.skipToContent}
          </a>
          <WelcomeGate />
          <StaticPageSeoTitle />
          <Header />
          {/* Indirimli kartlarin alev susu bilerek kart disina tasar; ekranin
              kenarindaki kartta sayfayi yana kaydirmasin diye yatayda kirpilir.
              (clip, hidden'dan farkli olarak yapiskan basligi bozmaz.) */}
          <main id="icerik" tabIndex={-1} className="min-h-[60vh] overflow-x-clip">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
