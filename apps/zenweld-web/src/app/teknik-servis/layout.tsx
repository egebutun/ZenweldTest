import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource/barlow-condensed/400.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "../fonts.css";
import "../globals.css";

import { usesDatabase } from "@/lib/server/db";
import { Providers } from "./providers";

/**
 * TEKNIK SERVIS PANELI (/teknik-servis; KARARLAR K-131)
 *
 * Yetkili servislerin ve merkez servisin girdigi bolum. Ana sitenin
 * cercevesini (ust menu, alt bilgi, sepet) kullanmaz; kendi html/body'si,
 * kendi giris ekrani ve kendi oturumu vardir. Arama motorlarina her zaman
 * kapalidir: bu meta etiketi ve next.config icindeki X-Robots-Tag basligi.
 */
export const metadata: Metadata = {
  title: { default: "Zenweld Teknik Servis", template: "%s | Zenweld Teknik Servis" },
  robots: { index: false, follow: false, nocache: true },
};

export const viewport: Viewport = {
  themeColor: "#16212a",
  width: "device-width",
  initialScale: 1,
};

export default function ServiceRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body className="min-h-screen bg-sv-sheet text-sv-ink antialiased">
        {/* Veritabani modunda giris sunucudadir. */}
        <Providers sessionApi={usesDatabase() ? "/api/teknik-servis/oturum" : undefined}>{children}</Providers>
      </body>
    </html>
  );
}
