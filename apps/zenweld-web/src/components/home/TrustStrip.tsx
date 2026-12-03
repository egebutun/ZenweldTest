"use client";

import { useT } from "@/lib/i18n-client";

/**
 * GUVEN SERIDI (tanitim alaninin hemen alti)
 *
 * Yazilar sabittir (packages/i18n › home.trust.items); hicbir veriye ya da
 * panel ayarina bagli degildir (KARARLAR K-47). Serit kaymaz: sekiz bilgi
 * birlikte gorunur (telefonda iki, 1024 px'ten dort sutun), ziyaretci
 * beklemeden okur.
 */
export function TrustStrip() {
  const t = useT();
  const s = t.home.trust;

  return (
    <section aria-label={s.label} className="border-b border-white/5 bg-zw-grey-900">
      <div className="zw-container">
        {/* Hucreler arasindaki ince cizgiler: zemin gap-px'ten gorunur. */}
        <ul className="grid grid-cols-2 gap-px bg-white/10 lg:grid-cols-4">
          {s.items.map((item) => (
            <li key={item.label} className="flex flex-col justify-center bg-zw-grey-900 px-3 py-3.5 sm:px-6 sm:py-4 lg:py-5 [&:nth-child(2n+1)]:pl-0 lg:[&:nth-child(2n+1)]:pl-6 lg:[&:nth-child(4n+1)]:pl-0">
              <span className="font-display text-[22px] font-bold leading-[1.05] text-white sm:text-[26px]">{item.value}</span>
              <span className="mt-1.5 text-xs leading-snug text-white/60">{item.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
