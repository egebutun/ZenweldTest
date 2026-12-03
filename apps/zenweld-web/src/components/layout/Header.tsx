"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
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
import { ZenweldLogo, focusables } from "@zenweld/ui";
import { useAuth } from "@zenweld/auth";
import Link from "@/components/common/Link";
import { useT } from "@/lib/i18n-client";
import { useCurrentPlace, useMainMenu } from "@/lib/menu";
import { useCart } from "@/lib/cart";
import { MegaBackdrop, MegaPanel } from "./MegaMenu";
import { MobileDrawer } from "./MobileDrawer";

// Arama penceresi ve arama kutuphanesi yalnizca ilk acilista yuklenir.
/** Acik menunun paneli; basliktaki dugmeler aria-controls ile buna baglanir. */
const PANEL_ID = "zw-mega-panel";
const ACCOUNT_MENU_ID = "zw-account-menu";

/** Menuyu acan dugme (bolumlerde baslik yanindaki ok, Kesfet'te basligin kendisi). */
const triggerOf = (id: string) =>
  document.querySelector<HTMLElement>(`[data-menu="${id}"] button, button[data-menu="${id}"]`);

/**
 * Fareyle menu acma niyeti (H10): fare bir basligin uzerinde kisa bir an
 * durunca menu acilir ya da degisir; ustunden gecip giden fare menu acmaz,
 * acik menuyu de degistirmez (basliktan panele inerken yandaki basliga
 * degmek menuyu degistirmez). Fare ust bardan ve panelden cikinca menu
 * biraz bekleyip kapanir; geri gelirse kapanmaz. Dokunus ve klavye
 * beklemeden calisir.
 */
const OPEN_DELAY = 120;
const CLOSE_DELAY = 250;

const SearchOverlay = dynamic(
  () => import("@/components/search/SearchOverlay").then((m) => m.SearchOverlay),
  { ssr: false },
);

/** Bulunulan bolumun basliginin altindaki 2 px cizgi (yazi renginde). */
const UNDERLINE =
  "after:pointer-events-none after:absolute after:inset-x-2 after:bottom-0.5 after:h-0.5 after:rounded-full after:bg-current xl:after:inset-x-3";

export function Header() {
  const t = useT();
  const pathname = usePathname();
  const router = useRouter();
  const menus = useMainMenu();
  const place = useCurrentPlace(menus, pathname);
  const { user, logout } = useAuth();
  const cart = useCart();

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  // Panelde gosterilen menu: kapanma efekti bitene kadar son acilan menu kalir.
  const [shownMenu, setShownMenu] = useState<string | null>(null);
  const showMenu = (id: string | null) => {
    clearIntent();
    setOpenMenu(id);
    if (id) setShownMenu(id);
  };

  // Bekleyen fare niyeti: "open" bir basligin menusunu (FORCE'ta null:
  // kapatmayi), "close" ust bardan cikinca kapatmayi bekler.
  const intent = useRef<{ timer?: ReturnType<typeof setTimeout>; kind?: "open" | "close"; target?: string | null }>({});
  function clearIntent() {
    clearTimeout(intent.current.timer);
    intent.current = {};
  }
  const later = (kind: "open" | "close", target: string | null, delay: number) => {
    clearTimeout(intent.current.timer);
    intent.current = { kind, target, timer: setTimeout(() => showMenu(target), delay) };
  };
  useEffect(() => () => clearTimeout(intent.current.timer), []);
  const isMouse = (e: ReactPointerEvent) => e.pointerType === "mouse";
  /** Fare basliga girdi: acik menu buysa bekleyen kapanma iptal; degilse kisa bir an sonra acilir. */
  const onTitleEnter = (id: string | null) => (e: ReactPointerEvent) => {
    if (!isMouse(e)) return;
    if (openMenu === id) clearIntent();
    else if (id !== null || openMenu) later("open", id, OPEN_DELAY);
  };
  /** Fare basliktan, menusu acilmadan cikti: bekleyen acma iptal. */
  const onTitleLeave = (id: string | null) => (e: ReactPointerEvent) => {
    if (isMouse(e) && intent.current.kind === "open" && intent.current.target === id) clearIntent();
  };
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const rowRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  // Sayfa degisince acik menuler kapanir. Ilk cizimde calismaz: sayfa
  // hazirlanirken farenin actigi menu (React olayi sonradan isler) hemen
  // kapanmasin.
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    clearTimeout(intent.current.timer);
    intent.current = {};
    setOpenMenu(null);
    setDrawerOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key !== "Escape") return;
      // Esc menuyu kapatir; odak menunun icindeyse acan dugmeye doner.
      const active = document.activeElement;
      if (openMenu) {
        clearTimeout(intent.current.timer);
        intent.current = {};
        setOpenMenu(null);
        if (panelRef.current?.contains(active)) triggerOf(openMenu)?.focus();
      }
      if (accountOpen) {
        setAccountOpen(false);
        if (accountRef.current?.contains(active)) accountRef.current.querySelector("button")?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openMenu, accountOpen]);

  // Klavye odagi menunun basligindan ve panelinden cikinca menu kapanir.
  useEffect(() => {
    if (!openMenu) return;
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (document.querySelector(`[data-menu="${openMenu}"]`)?.contains(target)) return;
      setOpenMenu(null);
    };
    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, [openMenu]);

  /**
   * Panel ust menunun altinda cizilir ama klavyede basligin hemen ardindan
   * gelir: acik menunun dugmesinden Tab panelin ilk baglantisina, panelin
   * sonundan Tab bir sonraki basliga, panelin basindan Shift+Tab dugmeye gider.
   */
  const onTriggerKey = (id: string) => (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key !== "Tab" || e.shiftKey || openMenu !== id || !panelRef.current) return;
    const first = focusables(panelRef.current)[0];
    if (!first) return;
    e.preventDefault();
    first.focus();
  };
  /**
   * Dokunmatik ekranda (1024 px ve genis tablet, dokunmatik dizustu) ilk
   * dokunus menuyu acar, bolum sayfasina gitmez; acik menunun basligina
   * ikinci dokunus sayfayi acar. Bolum sayfasinin baglantisi panelde de
   * vardir (Tumunu Gor). Dokunusta tarayici once "fare girdi" der ve menu
   * acilir; bu yuzden menunun dokunustan ONCEKI hali (pointerdown) saklanir.
   */
  const tap = useRef<{ id: string; wasOpen: boolean; at: number } | null>(null);
  const onTitlePointerDown = (id: string) => (e: ReactPointerEvent) => {
    tap.current = e.pointerType === "mouse" ? null : { id, wasOpen: openMenu === id, at: e.timeStamp };
  };
  /** Bu basliga az once (1 sn) yapilan dokunus; yoksa null (fare, klavye). */
  const takeTap = (id: string, e: { timeStamp: number }) => {
    const t = tap.current;
    tap.current = null;
    return t && t.id === id && e.timeStamp - t.at < 1000 ? t : null;
  };
  /** Ok dugmesi ve Kesfet: ac / kapat (dokunusta dokunmadan onceki hale gore). */
  const toggleMenu = (id: string, e: { timeStamp: number }) => {
    const t = takeTap(id, e);
    const wasOpen = t ? t.wasOpen : openMenu === id;
    showMenu(wasOpen ? null : id);
  };

  /** Basligin bulunulan sayfayla iliskisi: kendi sayfasi "page", altindaki sayfa "true". */
  const currentOf = (menu: { id: string; href?: string }): "page" | "true" | false =>
    place?.menuId === menu.id ? (menu.href === pathname ? "page" : "true") : false;

  const onPanelKey = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key !== "Tab" || e.defaultPrevented || !openMenu || !panelRef.current || !rowRef.current) return;
    const items = focusables(panelRef.current);
    const trigger = triggerOf(openMenu);
    if (!trigger) return;
    if (e.shiftKey && document.activeElement === items[0]) {
      e.preventDefault();
      trigger.focus();
    } else if (!e.shiftKey && document.activeElement === items[items.length - 1]) {
      const row = focusables(rowRef.current);
      const next = row[row.indexOf(trigger) + 1];
      if (next) {
        e.preventDefault();
        next.focus();
      }
    }
  };

  return (
    <>
      <header
        className="sticky top-0 z-[100] border-b border-zw-grey-200 bg-white"
        onPointerEnter={(e) => {
          if (isMouse(e) && intent.current.kind === "close") clearIntent();
        }}
        onPointerLeave={(e) => {
          if (!isMouse(e)) return;
          if (openMenu) later("close", null, CLOSE_DELAY);
          else clearIntent();
        }}
      >
        {/* Dar telefonda (≤ 375px) tek satira sigsin diye bosluklar daralir. */}
        {/* Dokunmatik telefonda simgeler 44 px: aralar kapanir, Menu ve hesap
            dugmesinin dokunma alani kenar boslugunu kullanir (simgeler yerinde). */}
        <div ref={rowRef} className="zw-container flex h-[72px] items-center gap-2 sm:gap-4 max-sm:pointer-coarse:gap-0">
          <button
            className="-ml-1 rounded-[3px] p-2 text-zw-ink pointer-coarse:-ml-[11px] pointer-coarse:p-[11px] lg:hidden zw-focus"
            onClick={() => setDrawerOpen(true)}
            aria-label={t.nav.mobileMenu}
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
          >
            <Menu size={22} />
          </button>

          {/* 360 px'ten dar telefonda logo biraz kuculur: Ara kutusuyla arasinda bosluk kalsin. */}
          <Link href="/" className="shrink-0 pointer-coarse:flex pointer-coarse:h-11 pointer-coarse:items-center">
            <ZenweldLogo className="h-6 w-auto min-[360px]:h-7 sm:h-8" />
          </Link>

          {/* Dar masaustunde (1024-1535px) yer acmak icin ok isareti gizlenir;
              1280px altinda basliklar sikisir, arama kutusu simgeye kuculur. */}
          <nav className="ml-2 hidden items-center lg:flex xl:ml-4 xl:gap-1">
            {menus.map((menu) => {
              // FORCE: menusu olmayan tek baslik; kirmizi ve kalin, dogrudan /force'a gider.
              if (!menu.columns.length && menu.href) {
                return (
                  <Link
                    key={menu.id}
                    href={menu.href}
                    onPointerEnter={onTitleEnter(null)}
                    onPointerLeave={onTitleLeave(null)}
                    aria-current={currentOf(menu) || undefined}
                    className={`relative whitespace-nowrap rounded-full px-2 py-2 font-display text-[17px] font-bold tracking-[0.08em] text-zw-red-600 transition-colors hover:text-zw-red-700 xl:px-3 zw-focus ${
                      currentOf(menu) ? UNDERLINE : ""
                    }`}
                  >
                    {menu.label}
                  </Link>
                );
              }
              const open = openMenu === menu.id;
              const current = currentOf(menu);
              // Bulunulan bolum (H12): murekkep yazi ve altinda 2 px cizgi.
              const className = `relative flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-2 text-sm xl:px-3 font-semibold transition-colors zw-focus ${
                open ? "bg-zw-grey-100 text-zw-ink" : current ? "text-zw-ink" : "text-zw-grey-700 hover:text-zw-ink"
              } ${current ? UNDERLINE : ""}`;
              const chevron = (
                <ChevronDown size={16} aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`} />
              );
              // Kesfet: basligin kendisi menuyu acan dugmedir; bir sayfa acmaz.
              if (!menu.href) {
                return (
                  <button
                    key={menu.id}
                    type="button"
                    data-menu={menu.id}
                    aria-expanded={open}
                    aria-controls={PANEL_ID}
                    aria-current={current || undefined}
                    onPointerEnter={onTitleEnter(menu.id)}
                    onPointerLeave={onTitleLeave(menu.id)}
                    onPointerDown={onTitlePointerDown(menu.id)}
                    onClick={(e) => toggleMenu(menu.id, e)}
                    onKeyDown={onTriggerKey(menu.id)}
                    className={className}
                  >
                    {menu.label}
                    <span className="hidden 2xl:block">{chevron}</span>
                  </button>
                );
              }
              // Urun bolumleri ve Destek ve Garanti: baslik bolum sayfasina gider,
              // ustune gelince (dokunmatik ekranda ilk dokunusta) menu acilir. Yanindaki ok dugmesi menuyu klavyeyle
              // acar; 1536 px'ten dar ekranda yer kaplamaz, klavyeyle gelince
              // basligin altinda gorunur.
              return (
                <div
                  key={menu.id}
                  data-menu={menu.id}
                  className="relative flex items-center"
                  onPointerEnter={onTitleEnter(menu.id)}
                  onPointerLeave={onTitleLeave(menu.id)}
                  onPointerDown={onTitlePointerDown(menu.id)}
                >
                  <Link
                    href={menu.href}
                    aria-current={current || undefined}
                    onClick={(e) => {
                      const t = takeTap(menu.id, e);
                      if (t && !t.wasOpen) {
                        // Dokunmatik: ilk dokunus menuyu acar.
                        e.preventDefault();
                        showMenu(menu.id);
                        return;
                      }
                      showMenu(null);
                    }}
                    className={`${className} 2xl:pr-1`}
                  >
                    {menu.label}
                  </Link>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={PANEL_ID}
                    aria-label={t.nav.menuOf.replace("{label}", menu.label)}
                    onClick={(e) => toggleMenu(menu.id, e)}
                    onKeyDown={onTriggerKey(menu.id)}
                    className="flex h-5 w-7 items-center justify-center rounded-[3px] text-zw-grey-700 hover:text-zw-ink max-2xl:pointer-events-none max-2xl:absolute max-2xl:left-1/2 max-2xl:top-[calc(100%-6px)] max-2xl:h-4 max-2xl:-translate-x-1/2 max-2xl:bg-white max-2xl:opacity-0 max-2xl:focus-visible:pointer-events-auto max-2xl:focus-visible:opacity-100 2xl:-ml-1 2xl:h-9 2xl:w-6"
                  >
                    {chevron}
                  </button>
                </div>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1 sm:gap-2 max-sm:pointer-coarse:gap-0">
            <button
              onClick={() => setSearchOpen(true)}
              className="flex h-10 items-center gap-2 rounded-[4px] border pointer-coarse:h-11 border-zw-grey-300 px-3 text-sm text-zw-grey-500 transition-colors hover:border-zw-ink md:w-44 lg:w-auto xl:w-44 2xl:w-60 zw-focus"
              aria-label={t.common.search}
            >
              <Search size={18} />
              <span className="hidden truncate md:inline lg:hidden xl:inline">{t.common.search}</span>
              <kbd aria-hidden="true" className="ml-auto hidden rounded border border-zw-grey-300 px-1 text-[10px] text-zw-grey-500 xl:inline">
                ⌘K
              </kbd>
            </button>

            {/* 1024-1279px arasinda sepet simgesine, 375px'ten dar telefonda
                logo ile Ara kutusu arasinda bosluk kalsin diye gizlenir; bayi
                bulma Destek ve Garanti menusunde de var. */}
            <Link
              href="/yetkili-bayi-ve-servis-agi"
              className="rounded-[4px] p-2 text-zw-ink transition-colors hover:bg-zw-grey-100 pointer-coarse:p-3 max-[374px]:hidden lg:hidden xl:block"
              aria-label={t.nav.findDealer}
              title={t.nav.findDealer}
            >
              <MapPin size={20} />
            </Link>

            <Link
              href="/sepet"
              className="relative rounded-[4px] p-2 text-zw-ink transition-colors hover:bg-zw-grey-100 pointer-coarse:p-3"
              aria-label={t.cart.title}
              title={t.cart.title}
            >
              <ShoppingCart size={20} />
              {cart.count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 pointer-coarse:right-0.5 pointer-coarse:top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-zw-red-600 px-1 text-[10px] font-bold leading-none text-white">
                  {cart.count > 99 ? "99+" : cart.count}
                </span>
              )}
            </Link>

            <div ref={accountRef} className="relative">
              <button
                onClick={() => setAccountOpen((v) => !v)}
                className="flex items-center gap-1 rounded-[4px] p-2 text-zw-ink transition-colors hover:bg-zw-grey-100 pointer-coarse:-mr-3 pointer-coarse:p-3 zw-focus"
                // Gorunen ad (uyenin adi) okunan adin icinde de gecer.
                aria-label={user ? t.nav.accountOf.replace("{name}", user.firstName) : t.nav.account}
                aria-expanded={accountOpen}
                aria-controls={ACCOUNT_MENU_ID}
              >
                <UserIcon size={20} />
                {user && (
                  <span className="hidden max-w-24 truncate text-sm font-semibold sm:inline lg:hidden 2xl:inline">
                    {user.firstName}
                  </span>
                )}
              </button>

              {accountOpen && (
                <div id={ACCOUNT_MENU_ID} className="absolute right-0 top-full z-50 mt-1 w-60 rounded-[4px] border border-zw-grey-200 bg-white py-1 shadow-xl">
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

        {shownMenu && (
          <MegaPanel
            id={PANEL_ID}
            ref={panelRef}
            onKeyDown={onPanelKey}
            menu={menus.find((m) => m.id === shownMenu)!}
            closing={openMenu === null}
            onClosed={() => setShownMenu(null)}
            onNavigate={() => showMenu(null)}
          />
        )}
      </header>

      {shownMenu && <MegaBackdrop closing={openMenu === null} onClose={() => showMenu(null)} />}

      {drawerOpen && <MobileDrawer menus={menus} place={place} onClose={() => setDrawerOpen(false)} />}
      {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)} />}
    </>
  );
}
