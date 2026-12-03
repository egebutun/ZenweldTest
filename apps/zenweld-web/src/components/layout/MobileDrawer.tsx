"use client";

import { useRef, useState } from "react";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import { ZenweldLogo, useDialogFocus } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { useT } from "@/lib/i18n-client";
import type { TopMenu } from "@/lib/menu";

/**
 * TELEFON MENUSU (CEKMECE)
 *
 * Soldan acilan pencere; davranisi sitenin diger pencereleriyle ayni
 * (useDialogFocus): odak cekmeceye gecer ve icinde doner, Esc kapatir,
 * arkadaki sayfa kaymaz ve etkisizdir, kapaninca odak Menu dugmesine doner.
 */
export function MobileDrawer({ menus, onClose }: { menus: TopMenu[]; onClose: () => void }) {
  const t = useT();
  const [expanded, setExpanded] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocus(panelRef, true, onClose);

  return (
    <div className="fixed inset-0 z-[200] lg:hidden">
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
          <button onClick={onClose} aria-label={t.common.close} className="p-1">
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
                  className="block px-4 py-3.5 font-display text-lg font-bold tracking-[0.08em] text-zw-red-600"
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
                  className="flex w-full items-center justify-between px-4 py-3.5 text-left font-semibold"
                >
                  {menu.label}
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
                        className="block px-4 pb-1 pt-3 text-sm font-semibold text-zw-red-600"
                      >
                        {t.nav.seeAll}
                      </Link>
                    )}
                    {/* Destek ve Garanti'nin kolonlari basliksizdir; yalniz Kesfet ve urun menulerinde baslik var. */}
                    {menu.columns.map((col, i) => (
                      <div key={i} className="px-4 py-2">
                        {col.label &&
                          (col.href ? (
                            <Link
                              href={col.href}
                              onClick={onClose}
                              className="mb-1 flex items-center gap-0.5 text-[11px] font-bold uppercase tracking-wider text-zw-grey-600"
                            >
                              {col.label}
                              <ChevronRight size={13} />
                            </Link>
                          ) : (
                            <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-zw-grey-500">
                              {col.label}
                            </div>
                          ))}
                        {col.links.map((link) => (
                          <Link
                            key={link.href}
                            href={link.href}
                            onClick={onClose}
                            className="block py-1.5 text-sm text-zw-grey-700"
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
