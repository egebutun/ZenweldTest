"use client";

import { ExternalLink, MessageCircle, Phone } from "lucide-react";
import type { Dealer } from "@zenweld/data";
import { useT } from "@/lib/i18n-client";

/**
 * Bir noktanin iletisim eylemleri: Ara / WhatsApp / Yol Tarifi.
 *
 * Bayi ve servis aginda listedeki kartta ve secili nokta kartinda, Force
 * sayfasinda bayi haritasinin yanindaki kartta kullanilir; ayni kodun
 * kopyalari durmasin. dark: koyu zeminde (Force sayfasi).
 *
 * Uc baglanti satiri esit paylasir, her biri en az 44 px yuksekliktedir
 * (telefonda parmakla rahat basilsin); Ara dolu, digerleri cerceveli.
 */
export function DealerActions({ dealer, dark = false }: { dealer: Dealer; dark?: boolean }) {
  const t = useT();
  const base =
    "inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[4px] border px-2 text-sm font-semibold transition-colors zw-focus @max-[17rem]:px-1";
  // Dar kartta (telefonda, pencere icinde) simgeler gizlenir; yazi tek satir kalir.
  const icon = "shrink-0 @max-[21rem]:hidden";
  const primary = `${base} border-transparent bg-zw-red-600 text-white hover:bg-zw-red-700`;
  const secondary = `${base} ${
    dark ? "border-white/25 text-white hover:border-white" : "border-zw-grey-300 bg-white text-zw-ink hover:border-zw-ink"
  }`;

  return (
    <div className="@container mt-3">
      <div className="flex gap-2">
        <a href={`tel:${dealer.phone.replace(/\s/g, "")}`} className={primary}>
          <Phone size={15} aria-hidden className={icon} /> {t.dealers.call}
        </a>
        {dealer.whatsapp && (
          <a
            href={`https://wa.me/${dealer.whatsapp.replace(/\D/g, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className={secondary}
          >
            <MessageCircle size={15} aria-hidden className={icon} /> {t.dealers.whatsapp}
          </a>
        )}
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${dealer.lat},${dealer.lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className={secondary}
        >
          <ExternalLink size={15} aria-hidden className={icon} /> {t.dealers.directions}
        </a>
      </div>
    </div>
  );
}
