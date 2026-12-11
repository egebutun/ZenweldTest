"use client";

import { memo, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import { ZenweldLogo, useDialog } from "@zenweld/ui";
import Link from "@/components/common/Link";
import type { GroupIcon as GroupIconComponent } from "@/components/common/MenuIcons";
import { useT } from "@/lib/i18n-client";
import type { TopMenu } from "@/lib/menu";

/**
 * TELEFON MENUSU
 *
 * Her sayfada cizilir; kapaliyken gizlidir (hidden: ekranda yok, ekran
 * okuyucu okumaz, Tab'da durulmaz). Urun bolumlerinin grup ve kategori
 * baglantilari boylece sayfanin sunucudan gelen HTML'inde bastan durur;
 * Google onlari menuyu acmadan gorur (docs/SEO.md › 16 › B8.3). Kapali
 * bolumun icerigi de gizlidir; menu acilinca ve bolume dokununca bugunku
 * gibi gorunur. Destek ve Garanti ile Kesfet'in baglantilari alt bilgide de
 * oldugu icin bugunku gibi yalnizca bolum acilinca cizilir. Masaustu menu
 * paneli (MegaMenu) ayni baglantilari gosterir ama yalnizca acilinca
 * cizilir: liste HTML'e iki kez girmez.
 *
 * Grup simgeleri (MenuIcons) ayri parcadir: menu ilk acilinca iner
 * (docs/SEO.md › 18, madde 39); inene kadar yerleri bos durur, yazi kaymaz.
 *
 * memo: ust menu fare her basliga geldiginde yeniden cizilir; menu ve
 * acik/kapali bilgisi degismedikce bu liste yeniden cizilmez (onClose sabit
 * verilir).
 */
export const MobileDrawer = memo(function MobileDrawer({
  menus,
  open,
  onClose,
}: {
  menus: TopMenu[];
  open: boolean;
  onClose: () => void;
}) {
  const t = useT();
  const [expanded, setExpanded] = useState<string | null>(null);
  // Kapaninca bolumler de kapanir: menu her acilista bugunku gibi kapali bolumlerle gelir.
  if (!open && expanded !== null) setExpanded(null);
  const [GroupIcon, setGroupIcon] = useState<typeof GroupIconComponent | null>(null);
  useEffect(() => {
    if (open && !GroupIcon) import("@/components/common/MenuIcons").then((m) => setGroupIcon(() => m.GroupIcon), () => {});
  }, [open, GroupIcon]);
  const box = useRef<HTMLDivElement>(null);
  // Pencere: Esc kapatir, odak icinde kalir, kapaninca Menu dugmesine doner (kalan notlar 7.6).
  useDialog(box, open, onClose);

  return (
    <div hidden={!open} className="fixed inset-0 z-[200] lg:hidden">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label="Menü"
        tabIndex={-1}
        className="absolute left-0 top-0 h-full w-[88%] max-w-sm overflow-y-auto bg-white outline-none"
      >
        <div className="flex items-center justify-between border-b border-zw-grey-200 px-4 py-4">
          <ZenweldLogo className="h-7 w-auto" />
          <button onClick={onClose} aria-label={t.common.close} className="zw-tap relative p-1">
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
                  onClick={() => setExpanded(expanded === menu.id ? null : menu.id)}
                  className="flex w-full items-center justify-between px-4 py-3.5 text-left font-semibold"
                >
                  {menu.label}
                  <ChevronDown
                    size={18}
                    className={`text-zw-grey-500 transition-transform ${expanded === menu.id ? "rotate-180" : ""}`}
                  />
                </button>
                {/* Urun bolumleri (tanitimi olmayan menuler) hep cizilir, kapaliyken gizli. */}
                {(expanded === menu.id || !menu.intro) && (
                  <div hidden={expanded !== menu.id} className="bg-zw-grey-50 pb-2">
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
                              {col.groupSlug &&
                                (GroupIcon ? (
                                  <GroupIcon slug={col.groupSlug} size={16} className="mr-1.5 shrink-0 text-zw-red-600" />
                                ) : (
                                  <span aria-hidden="true" className="mr-1.5 h-4 w-4 shrink-0" />
                                ))}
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
});
