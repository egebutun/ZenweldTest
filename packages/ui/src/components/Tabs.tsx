"use client";

import type { ReactNode } from "react";

/** Sekmenin ve icerik alaninin kimlikleri (aria-controls / aria-labelledby). */
export const tabId = (prefix: string, id: string) => `${prefix}-sekme-${id}`;
export const tabPanelId = (prefix: string, id: string) => `${prefix}-icerik-${id}`;

/**
 * Sekme cubugu. Ekran okuyucular icin sekme olarak isaretlidir (tablist,
 * tab, aria-selected). idPrefix verilirse her sekme kendi icerik alanina
 * baglanir (aria-controls); icerik alanlari tabPanelId ile ayni kimligi
 * ve role="tabpanel" alir (orn. urun sayfasi).
 */
export function Tabs({
  tabs,
  active,
  onChange,
  className = "",
  size = "md",
  idPrefix,
}: {
  tabs: { id: string; label: ReactNode; badge?: ReactNode }[];
  active: string;
  onChange: (id: string) => void;
  className?: string;
  /** sm: dar alanlar icin (urun sayfasindaki sekmeler) */
  size?: "sm" | "md";
  idPrefix?: string;
}) {
  // Sigmayan sekmeler alt satira gecer: dar ekranda hicbir sekme gizli kalmaz.
  return (
    <div data-sekmeler role="tablist" className={`flex flex-wrap gap-x-1 border-b border-zw-grey-200 ${className}`}>
      {tabs.map((t) => (
        <button
          key={t.id}
          // Form icinde type verilmezse tarayici bunu "submit" sayar; sekmeye
          // her tiklamada form kaydediliyordu (yeni kayit sayfasinda da
          // form doldurulmadan kayit olusuyordu).
          type="button"
          role="tab"
          aria-selected={active === t.id}
          id={idPrefix ? tabId(idPrefix, t.id) : undefined}
          aria-controls={idPrefix ? tabPanelId(idPrefix, t.id) : undefined}
          onClick={() => onChange(t.id)}
          className={[
            "shrink-0 border-b-2 font-semibold transition-colors zw-focus",
            size === "sm" ? "px-2 py-2.5 text-[13px] xl:px-3" : "px-4 py-3 text-sm uppercase tracking-wide",
            active === t.id
              ? "border-zw-red-600 text-zw-ink"
              : "border-transparent text-zw-grey-500 hover:text-zw-ink",
          ].join(" ")}
        >
          {t.label}
          {t.badge != null && (
            <span className="ml-2 rounded-full bg-zw-grey-100 px-2 py-0.5 text-[11px] text-zw-grey-600">
              {t.badge}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
