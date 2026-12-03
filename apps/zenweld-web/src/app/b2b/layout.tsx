import type { Metadata, Viewport } from "next";
// Yazi tipleri ve stiller butun yerlesimlerde (site, yonetim, teknik servis)
// ayni sirayla: sira degisirse derlemede fonts.css paketlerin onune duser ve
// sitede buyuk latin-ext yazi tipi dosyalari iner (docs/SEO.md › 18, madde 10).
import "@fontsource-variable/inter";
import "@fontsource/barlow-condensed/400.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "../fonts.css";
import "../globals.css";
import { tr } from "@zenweld/i18n";

/**
 * B2B GIRISI (/b2b; KARARLAR K-165)
 *
 * Bayiler ve satis temsilcileri icin ayri B2B uygulamasinin kapisi. Asil B2B
 * modulu en sonda kurulacak; bugun yalnizca beyaz bir sayfa ve siteye donus
 * dugmesi. Ana sitenin cercevesini (ust menu, alt bilgi, sepet) kullanmaz.
 * Arama motorlarina her zaman kapalidir: bu meta etiketi ve next.config
 * icindeki X-Robots-Tag basligi.
 */
export const metadata: Metadata = {
  title: tr.b2b.title,
  robots: { index: false, follow: false, nocache: true },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default function B2bRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body className="min-h-screen bg-white text-zw-ink antialiased">{children}</body>
    </html>
  );
}
