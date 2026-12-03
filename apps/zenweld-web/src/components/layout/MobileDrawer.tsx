"use client";

import { useRef, useState } from "react";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import { ZenweldLogo, useDialogFocus } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { useT } from "@/lib/i18n-client";
import type { CurrentPlace, TopMenu } from "@/lib/menu";

/**
 * TELEFON MENUSU (CEKMECE)
 *
 * Soldan acilan pencere; davranisi sitenin diger pencereleriyle ayni
 * (useDialogFocus): odak cekmeceye gecer ve icinde doner, Esc kapatir,
 * arkadaki sayfa kaymaz ve etkisizdir, kapaninca odak Menu dugmesine doner.
 *
 * Bulunulan bolum (place) acik gelir; bolumun basligi ve sayfanin
 * menudeki baglantisi isaretlidir (aria-current; murekkep, kalin, solda cizgi).
 */
export function MobileDrawer({ menus, place, onClose }: { menus: TopMenu[]; place: CurrentPlace | null; onClose: () => void }) {
  const t = useT();
  const [expanded, setExpanded] = useState<string | null>(() =>
    place && menus.find((m) => m.id === place.menuId)?.columns.length ? place.menuId : null,
  );
  /** Menudeki baglanti bulunulan sayfanin yeri mi. */
  const isHere = (href: string) => place?.href === href;
  /** aria-current: sayfanin kendisi "page", altindaki sayfa (ör. urun) "true". */
  const here = (href: string) => (isHere(href) ? (place!.exact ? "page" : "true") : undefined);
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocus(panelRef, true, onClose);

  return (
    <div className="fixed inset-0 z-zw-dialog lg:hidden">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.nav.mobileMenu}
        tabIndex={-1}
        className="absolute left-0 top-0 h-full w-[88%] max-w-sm overflow-y-auto bg-white"
      >
        <div className="flex items-center justify-between border-b border-zw-grey-200 px-4 py-4">
          <ZenweldLogo className="h-7 w-auto" />
          {/* Kapat: 44 px dokunma alani (simge 22 px). */}
          <button onClick={onClose} aria-label={t.common.close} className="-mr-2.5 flex h-11 w-11 items-center justify-center rounded-zw">
            <X size={22} />
          </button>
        </div>

        <nav className="py-2">
          {menus.map((menu) => (
            <div key={menu.id} className="border-b border-zw-grey-100">
              {/* FORCE: menusu yok, dogrudan sayfaya gider. */}
              {!menu.columns.length && menu.href ? (
                <Link
                  href={menu.href}
                  onClick={onClose}
                  aria-current={menu.href ? here(menu.href) : undefined}
                  className={`block px-4 py-3.5 font-display text-lg font-bold tracking-[0.08em] text-zw-red-600 ${
                    place?.menuId === menu.id ? "shadow-[inset_3px_0_0_currentColor]" : ""
                  }`}
                >
                  {menu.label}
                </Link>
              ) : (
              <>
                <button
                  type="button"
                  aria-expanded={expanded === menu.id}
                  aria-controls={`zw-drawer-${menu.id}`}
                  onClick={() => setExpanded(expanded === menu.id ? null : menu.id)}
                  className={`flex w-full items-center justify-between px-4 py-3.5 text-left font-semibold ${
                    place?.menuId === menu.id ? "text-zw-ink shadow-[inset_3px_0_0_var(--color-zw-ink)]" : ""
                  }`}
                >
                  <span>
                    {menu.label}
                    {place?.menuId === menu.id && <span className="sr-only"> ({t.nav.currentSection})</span>}
                  </span>
                  <ChevronDown
                    size={18}
                    aria-hidden
                    className={`text-zw-grey-500 transition-transform ${expanded === menu.id ? "rotate-180" : ""}`}
                  />
                </button>
                {expanded === menu.id && (
                  <div id={`zw-drawer-${menu.id}`} className="bg-zw-grey-50 pb-2">
                    {menu.href && (
                      <Link
                        href={menu.href}
                        onClick={onClose}
                        aria-current={here(menu.href)}
                        className="flex min-h-11 items-center px-4 pt-1 text-sm font-semibold text-zw-red-600"
                      >
                        {t.nav.seeAll}
                      </Link>
                    )}
                    {/* Destek ve Garanti'nin kolonlari basliksizdir; yalniz Kesfet ve urun menulerinde baslik var. */}
                    {menu.columns.map((col, i) => (
                      <div key={i} className="px-4 py-1">
                        {col.label &&
                          (col.href ? (
                            <Link
                              href={col.href}
                              onClick={onClose}
                              aria-current={here(col.href)}
                              className={`flex min-h-11 items-center gap-0.5 text-[11px] font-bold uppercase tracking-wider ${
                                isHere(col.href) ? "text-zw-ink" : "text-zw-grey-600"
                              }`}
                            >
                              {col.label}
                              <ChevronRight size={13} />
                            </Link>
                          ) : (
                            <div className="flex min-h-11 items-center text-[11px] font-bold uppercase tracking-wider text-zw-grey-500">
                              {col.label}
                            </div>
                          ))}
                        {col.links.map((link) => (
                          <Link
                            key={link.href}
                            href={link.href}
                            onClick={onClose}
                            aria-current={here(link.href)}
                            className={`flex min-h-11 items-center py-1 text-sm ${
                              isHere(link.href)
                                ? "-ml-4 border-l-[3px] border-zw-ink pl-[13px] font-semibold text-zw-ink"
                                : "text-zw-grey-700"
                            }`}
                          >
                            {link.label}
                          </Link>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </>
              )}
            </div>
          ))}
        </nav>
      </div>
    </div>
  );
}
