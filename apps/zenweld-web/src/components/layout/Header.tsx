"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  LogOut,
  MapPin,
  Menu,
  Search,
  ShoppingCart,
  User as UserIcon,
} from "lucide-react";
import { ZenweldLogo } from "@zenweld/ui";
import { useAuth } from "@zenweld/auth";
import Link from "@/components/common/Link";
import { useT } from "@/lib/i18n-client";
import { useMainMenu } from "@/lib/menu";
import { useCart } from "@/lib/cart";
import type { MegaBackdrop, MegaPanel } from "./MegaMenu";
import { MobileDrawer } from "./MobileDrawer";

// Arama penceresi ve arama kutuphanesi yalnizca ilk acilista yuklenir.
const SearchOverlay = dynamic(
  () => import("@/components/search/SearchOverlay").then((m) => m.SearchOverlay),
  { ssr: false },
);

/**
 * Masaustu menu paneli (urun onizlemeleri ve menu simgeleriyle) ayri
 * parcadir: sayfa acilirken inmez, ziyaretci menuye yonelince (fare ust
 * menuye girince, odak ust menuye gelince ya da bir menu acilinca) bir kez
 * iner (docs/SEO.md › 18, madde 39). Parca inene kadar acilan menu, parca
 * inince acilir. Bolum, grup ve kategori baglantilari ise sayfanin HTML'inde
 * telefon menusunde durur (MobileDrawer; SEO.md › 16 › B8.3).
 */
type DesktopMenu = { MegaPanel: typeof MegaPanel; MegaBackdrop: typeof MegaBackdrop };

let desktopMenuLoad: Promise<DesktopMenu> | null = null;

function loadDesktopMenu(): Promise<DesktopMenu> {
  desktopMenuLoad ??= import("./MegaMenu").then(
    (m) => ({ MegaPanel: m.MegaPanel, MegaBackdrop: m.MegaBackdrop }),
    (error: unknown) => {
      // Parca inemedi (baglanti koptu): menu acilmaz, sonraki yonelimde yeniden denenir.
      desktopMenuLoad = null;
      throw error;
    },
  );
  return desktopMenuLoad;
}

/**
 * Arama kisayolunun yazisi: Mac'te "⌘K", digerlerinde "Ctrl K" (ikisinde de
 * calisir). Platform yalnizca tarayicida bilinir: sunucu HTML'inde yazilmaz,
 * sayfa acildiktan sonra gelir (uyusmazlik olmaz; kalan notlar 7.18).
 */
const noSubscribe = () => () => {};
function useSearchShortcut(): string | null {
  return useSyncExternalStore(
    noSubscribe,
    () => (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "⌘K" : "Ctrl K"),
    () => null,
  );
}

export function Header() {
  const t = useT();
  const pathname = usePathname();
  const router = useRouter();
  const menus = useMainMenu();
  const { user, logout } = useAuth();
  const cart = useCart();

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  // Panelde gosterilen menu: kapanma efekti bitene kadar son acilan menu kalir.
  const [shownMenu, setShownMenu] = useState<string | null>(null);
  const [desktopMenu, setDesktopMenu] = useState<DesktopMenu | null>(null);
  const prepareDesktopMenu = () => {
    if (!desktopMenu) loadDesktopMenu().then(setDesktopMenu, () => {});
  };
  const showMenu = (id: string | null) => {
    if (id) prepareDesktopMenu();
    setOpenMenu(id);
    if (id) setShownMenu(id);
  };
  // Parca inmeden fare menuden ciktiysa panel hic acilmamistir: inince
  // kapanma efektiyle belirmesin.
  const [readyMenu, setReadyMenu] = useState(desktopMenu);
  if (readyMenu !== desktopMenu) {
    setReadyMenu(desktopMenu);
    if (openMenu === null) setShownMenu(null);
  }
  const [searchOpen, setSearchOpen] = useState(false);
  const shortcut = useSearchShortcut();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const [accountOpen, setAccountOpen] = useState(false);

  // Sayfa degisince acik menu, cekmece ve hesap menusu kapanir. Ilk acilista
  // calismaz: fare sayfa yuklenirken menunun uzerine gelirse menu acik kalir.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpenMenu(null);
    setDrawerOpen(false);
    setAccountOpen(false);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === "Escape") {
        setOpenMenu(null);
        setAccountOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <header
        className="sticky top-0 z-[100] border-b border-zw-grey-200 bg-white"
        onMouseLeave={() => setOpenMenu(null)}
        // Fare ust menuye girince panelin parcasi iner (dokunmatik ekranda inmez).
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") prepareDesktopMenu();
        }}
      >
        {/* Dar telefonda (≤ 375px) tek satira sigsin diye bosluklar daralir. */}
        <div className="zw-container flex h-[72px] items-center gap-2 sm:gap-4">
          <button
            className="zw-tap relative -ml-1 rounded-[3px] p-2 text-zw-ink lg:hidden zw-focus"
            onClick={() => setDrawerOpen(true)}
            aria-label="Menü"
            aria-expanded={drawerOpen}
          >
            <Menu size={22} />
          </button>

          <Link href="/" className="shrink-0">
            <ZenweldLogo className="h-7 w-auto sm:h-8" />
          </Link>

          {/* Dar masaustunde (1024-1535px) yer acmak icin ok isareti gizlenir;
              1280px altinda basliklar sikisir, arama kutusu simgeye kuculur. */}
          <nav className="ml-2 hidden items-center lg:flex xl:ml-4 xl:gap-1" onFocus={prepareDesktopMenu}>
            {menus.map((menu) => {
              // FORCE: menusu olmayan tek baslik; kirmizi ve kalin, dogrudan /force'a gider.
              if (!menu.columns.length && menu.href) {
                return (
                  <Link
                    key={menu.id}
                    href={menu.href}
                    onMouseEnter={() => showMenu(null)}
                    className="whitespace-nowrap rounded-full px-2 py-2 font-display text-[17px] font-bold tracking-[0.08em] text-zw-red-600 transition-colors hover:text-zw-red-700 xl:px-3 zw-focus"
                  >
                    {menu.label}
                  </Link>
                );
              }
              const className = `flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-2 text-sm xl:px-3 font-semibold transition-colors zw-focus ${
                openMenu === menu.id
                  ? "bg-zw-grey-100 text-zw-ink"
                  : "text-zw-grey-700 hover:text-zw-ink"
              }`;
              const content = (
                <>
                  {menu.label}
                  <ChevronDown
                    size={16}
                    className={`hidden transition-transform 2xl:block ${openMenu === menu.id ? "rotate-180" : ""}`}
                  />
                </>
              );
              // Urun menulerinin basligi bolum sayfasina gider; ustune gelince menu acilir.
              return menu.href ? (
                <Link
                  key={menu.id}
                  href={menu.href}
                  onMouseEnter={() => showMenu(menu.id)}
                  onClick={() => setOpenMenu(null)}
                  className={className}
                >
                  {content}
                </Link>
              ) : (
                <button
                  key={menu.id}
                  onMouseEnter={() => showMenu(menu.id)}
                  onClick={() => showMenu(openMenu === menu.id ? null : menu.id)}
                  aria-expanded={openMenu === menu.id}
                  className={className}
                >
                  {content}
                </button>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => setSearchOpen(true)}
              className="flex h-10 items-center gap-2 rounded-[4px] border border-zw-grey-300 px-3 text-sm text-zw-grey-500 transition-colors hover:border-zw-ink md:w-44 lg:w-auto xl:w-44 2xl:w-60 zw-focus"
              aria-label={t.common.search}
            >
              <Search size={18} />
              <span className="hidden truncate md:inline lg:hidden xl:inline">{t.common.search}</span>
              {shortcut && (
                <kbd aria-hidden="true" className="ml-auto hidden rounded border border-zw-grey-300 px-1 text-[10px] text-zw-grey-400 xl:inline">
                  {shortcut}
                </kbd>
              )}
            </button>

            {/* 1024-1279px arasinda sepet simgesine, 360px'ten dar telefonda
                diger simgelere yer acmak icin gizlenir; bayi bulma Destek
                menusunde de var. */}
            <Link
              href="/yetkili-bayi-ve-servis-agi"
              className="zw-tap relative rounded-[4px] p-2 text-zw-ink transition-colors hover:bg-zw-grey-100 max-[359px]:hidden lg:hidden xl:block"
              aria-label={t.nav.findDealer}
              title={t.nav.findDealer}
            >
              <MapPin size={20} />
            </Link>

            <Link
              href="/sepet"
              className="zw-tap relative rounded-[4px] p-2 text-zw-ink transition-colors hover:bg-zw-grey-100"
              aria-label={t.cart.title}
              title={t.cart.title}
            >
              <ShoppingCart size={20} />
              {cart.count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-zw-red-600 px-1 text-[10px] font-bold leading-none text-white">
                  {cart.count > 99 ? "99+" : cart.count}
                </span>
              )}
            </Link>

            <div className="relative">
              <button
                onClick={() => setAccountOpen((v) => !v)}
                className="zw-tap relative flex items-center gap-1 rounded-[4px] p-2 text-zw-ink transition-colors hover:bg-zw-grey-100 zw-focus"
                aria-label={t.nav.account}
                aria-expanded={accountOpen}
              >
                <UserIcon size={20} />
                {user && (
                  <span className="hidden max-w-24 truncate text-sm font-semibold sm:inline lg:hidden 2xl:inline">
                    {user.firstName}
                  </span>
                )}
              </button>

              {accountOpen && (
                <div className="absolute right-0 top-full z-50 mt-1 w-60 rounded-[4px] border border-zw-grey-200 bg-white py-1 shadow-xl">
                  {user ? (
                    <>
                      <div className="border-b border-zw-grey-100 px-4 py-2.5">
                        <div className="text-sm font-semibold">
                          {user.firstName} {user.lastName}
                        </div>
                        <div className="truncate text-xs text-zw-grey-500">{user.email}</div>
                      </div>
                      <Link
                        href="/hesabim"
                        className="block px-4 py-2 text-sm hover:bg-zw-grey-50"
                      >
                        {t.account.title}
                      </Link>
                      <Link
                        href="/hesabim/siparislerim"
                        className="block px-4 py-2 text-sm hover:bg-zw-grey-50"
                      >
                        {t.account.myOrders}
                      </Link>
                      <button
                        onClick={async () => {
                          setAccountOpen(false);
                          await logout();
                          router.push("/");
                        }}
                        className="flex w-full items-center gap-2 border-t border-zw-grey-100 px-4 py-2 text-left text-sm text-zw-grey-700 hover:bg-zw-grey-50"
                      >
                        <LogOut size={15} />
                        {t.nav.logout}
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/giris"
                        className="block px-4 py-2 text-sm font-semibold hover:bg-zw-grey-50"
                      >
                        {t.nav.login}
                      </Link>
                      <Link
                        href="/kayit"
                        className="block px-4 py-2 text-sm hover:bg-zw-grey-50"
                      >
                        {t.nav.register}
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {shownMenu && desktopMenu && (
          <desktopMenu.MegaPanel
            menu={menus.find((m) => m.id === shownMenu)!}
            closing={openMenu === null}
            onClosed={() => setShownMenu(null)}
            onNavigate={() => setOpenMenu(null)}
          />
        )}
      </header>

      {shownMenu && desktopMenu && (
        <desktopMenu.MegaBackdrop closing={openMenu === null} onClose={() => setOpenMenu(null)} />
      )}

      {/* Telefon menusu her sayfada cizilir, kapaliyken gizlidir (baglantilari HTML'de; SEO.md › 16 › B8.3). */}
      <MobileDrawer menus={menus} open={drawerOpen} onClose={closeDrawer} />
      {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)} />}
    </>
  );
}
