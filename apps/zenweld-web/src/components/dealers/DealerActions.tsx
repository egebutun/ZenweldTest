"use client";

import { ExternalLink, Mail, MessageCircle, Phone } from "lucide-react";
import type { Dealer } from "@zenweld/data";
import { ProductImage } from "@zenweld/ui";
import { initials } from "@zenweld/utils";
import { useT } from "@/lib/i18n-client";

/**
 * Bir noktanin iletisim eylemleri: Ara / WhatsApp / Yol Tarifi.
 *
 * Bayi ve servis aginda listedeki kartta ve secili nokta kartinda, Force
 * sayfasinda bayi haritasinin yanindaki kartta kullanilir; ayni kodun
 * kopyalari durmasin. dark: koyu zeminde (Force sayfasi).
 */
export function DealerActions({ dealer, dark = false }: { dealer: Dealer; dark?: boolean }) {
  const t = useT();
  const stop = (e: React.MouseEvent) => e.stopPropagation();
  const cls = `inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-1.5 text-xs font-semibold ${
    dark ? "border-white/25 text-white hover:border-white" : "border-zw-grey-300 hover:border-zw-ink"
  }`;

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <a href={`tel:${dealer.phone.replace(/\s/g, "")}`} onClick={stop} className={cls}>
        <Phone size={13} /> {t.dealers.call}
      </a>
      {dealer.whatsapp && (
        <a
          href={`https://wa.me/${dealer.whatsapp.replace(/\D/g, "")}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={stop}
          className={cls}
        >
          <MessageCircle size={13} /> {t.dealers.whatsapp}
        </a>
      )}
      <a
        href={`https://www.google.com/maps/dir/?api=1&destination=${dealer.lat},${dealer.lng}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={stop}
        className={cls}
      >
        <ExternalLink size={13} /> {t.dealers.directions}
      </a>
    </div>
  );
}

/**
 * FORCE YETKILILERI (KARARLAR K-164): Force bayisinin kartinda, paneldeki
 * sirayla. Fotograf yoksa ad soyadin bas harfleri; telefon, WhatsApp ve
 * e-posta baglantidir. Force bayisi degilse ya da yetkilisi yoksa hicbir
 * sey gosterilmez. dark: koyu zeminde (Force sayfasi).
 */
export function ForceContacts({ dealer, dark = false }: { dealer: Dealer; dark?: boolean }) {
  const t = useT();
  const contacts = dealer.forceDealer ? (dealer.forceContacts ?? []) : [];
  if (!contacts.length) return null;
  const stop = (e: React.MouseEvent) => e.stopPropagation();
  const link = `inline-flex items-center gap-1 hover:underline ${dark ? "text-white/80" : "text-zw-ink"}`;
  return (
    <div data-force-yetkilileri className={`mt-3 border-t pt-3 text-left ${dark ? "border-white/10" : "border-zw-grey-200"}`}>
      <div className={`text-[11px] font-bold uppercase tracking-[0.14em] ${dark ? "text-zw-red-500" : "text-zw-red-600"}`}>
        {contacts.length > 1 ? t.dealers.forceContacts : t.dealers.forceContact}
      </div>
      <ul className="mt-2 space-y-2.5">
        {contacts.map((c) => (
          <li key={c.id} data-yetkili className="flex items-center gap-3">
            {c.photoUrl ? (
              <ProductImage src={c.photoUrl} alt={c.name} label={c.name} className="h-10 w-10 shrink-0 rounded-full object-cover" />
            ) : (
              <span
                aria-hidden
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold ${
                  dark ? "bg-white/10 text-white" : "bg-zw-ink text-white"
                }`}
              >
                {initials(c.name)}
              </span>
            )}
            <div className="min-w-0 text-sm">
              <div className={`font-semibold leading-tight ${dark ? "text-white" : "text-zw-ink"}`}>{c.name}</div>
              {c.title && <div className={`text-xs ${dark ? "text-white/55" : "text-zw-grey-500"}`}>{c.title}</div>}
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
                <a href={`tel:${c.phone.replace(/\s/g, "")}`} onClick={stop} className={link}>
                  <Phone size={12} /> {c.phone}
                </a>
                {c.whatsapp && (
                  <a href={`https://wa.me/${c.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" onClick={stop} className={link}>
                    <MessageCircle size={12} /> {t.dealers.whatsapp}
                  </a>
                )}
                {c.email && (
                  <a href={`mailto:${c.email}`} onClick={stop} className={link}>
                    <Mail size={12} /> {c.email}
                  </a>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
