"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import { ChevronRight } from "lucide-react";
import { ProductImage, focusables } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { MenuIcon } from "@/components/common/MenuIcons";
import { useT } from "@/lib/i18n-client";
import type { TopMenu } from "@/lib/menu";

/**
 * MENU PANELI (butun ust menuler)
 *
 * Acilinca panel basliklarin altindan asagi dogru acilir, icerik hafif
 * gecikmeyle belirir; menu degisince panelin yuksekligi yumusakca degisir
 * ve icerik yeniden belirir. Kapanirken yukari toplanir. Arkadaki sayfa
 * soluklasir (MegaBackdrop; bulaniklik yok). Efektler globals.css ›
 * zw-mega; hareket azaltma tercihinde aninda acilir.
 *
 * closing: kapanma efekti suruyor; bitince onClosed cagrilir.
 * Klavye sirasi (basliktan panele, panelden sonraki basliga) Header'da.
 */
export function MegaPanel({
  id,
  ref,
  onKeyDown,
  menu,
  closing,
  onClosed,
  onNavigate,
}: {
  id: string;
  ref: Ref<HTMLDivElement>;
  onKeyDown: (e: KeyboardEvent<HTMLElement>) => void;
  menu: TopMenu;
  closing: boolean;
  onClosed: () => void;
  onNavigate: () => void;
}) {
  const content = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();

  useEffect(() => {
    const el = content.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setHeight(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      id={id}
      ref={ref}
      onKeyDown={onKeyDown}
      className="zw-mega absolute left-0 right-0 top-full hidden overflow-hidden border-t border-zw-grey-200 bg-white shadow-xl lg:block"
      data-state={closing ? "closing" : "open"}
      style={{ height }}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget && closing) onClosed();
      }}
    >
      <div ref={content}>
        {/* key: menu degisince secili grup/kategori sifirlanir ve icerik yeniden belirir. */}
        <MegaMenu key={menu.id} menu={menu} onNavigate={onNavigate} />
      </div>
    </div>
  );
}

/** Menu acikken sayfanin uzerindeki soluk ortu; tiklayinca menu kapanir. */
export function MegaBackdrop({ closing, onClose }: { closing: boolean; onClose: () => void }) {
  return (
    <div
      aria-hidden="true"
      className="zw-mega-backdrop fixed inset-0 z-[90] hidden lg:block"
      data-state={closing ? "closing" : "open"}
      onClick={onClose}
    />
  );
}

/**
 * MEGA MENU
 *
 * Uc bolmeli: solda gruplar (tiklaninca grup sayfasi), ortada o grubun kategorileri (alt alta),
 * sagda secili kategorinin ilk 9 urunu 3x3 kart izgarasinda. Sag ustteki
 * baglanti kategorinin tum urunlerine goturur; urun sayisi 9'u asiyorsa
 * toplam sayi da gosterilir.
 *
 * Alt basligi olmayan menulerde (tek, basliksiz kolon) sol bolme gosterilmez.
 *
 * 1280 px'ten dar ekranda (1024 px tablet ve dizustu) ilk iki bolme daralir,
 * urunler 2 sutundur ve ozellik maddeleri gizlenir: urun adlari kelime
 * kelime alt alta kirilmaz (H16).
 *
 * Fareyle grup ve kategori, uzerinde kisa bir an durunca secilir (SWITCH_DELAY):
 * urunlere dogru capraz inen fare yoldaki kategoriyi degistirmez. Klavye ve
 * tiklama beklemez. Kategori sayisi 0 ise yazilmaz.
 *
 * Bolumde hic urun yoksa (bugun Guvenlik, Aksesuarlar, Dolgu Metalleri; K-102)
 * urun bolmesi ve sayilar yoktur: gruplar, secili grubun kategorileri
 * aciklamalariyla ve altta durumu dogru anlatan not: urunler yakinda;
 * Bayiden Sorun ve Ekipmanlara Goz At (bos kategori sayfasiyla ayni yollar).
 *
 * Klavye: Tab bir gruba gelince grubu secer; sonraki Tab o grubun
 * kategorilerine ve urunlerine, grubun son ogesinden sonraki Tab bir sonraki
 * gruba gider. Shift+Tab ilk kategoriden gruba doner.
 */
const SWITCH_DELAY = 120;

function MegaMenu({ menu, onNavigate }: { menu: TopMenu; onNavigate: () => void }) {
  const t = useT();
  const [activeColumn, setActiveColumn] = useState(0);
  const [activeLink, setActiveLink] = useState(0);
  const column = menu.columns[activeColumn];
  const link = column?.links[activeLink];
  const hasGroups = menu.columns.some((col) => col.label);
  // Urun menusu ama bolumde hic urun yok: urun bolmesi yerine not.
  const productMenu = menu.columns.some((col) => col.links.some((l) => l.productCount !== undefined));
  const sectionEmpty = productMenu && menu.columns.every((col) => col.links.every((l) => !l.productCount));
  const hasProducts = Boolean(link?.products) && !sectionEmpty;

  // Grup degisince kategori secimi basa doner.
  const selectColumn = (i: number) => {
    setActiveColumn(i);
    setActiveLink(0);
  };

  // Fareyle secim kisa bir an bekler; fare ayrilirsa iptal.
  const dwell = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(dwell.current), []);
  const cancelDwell = () => clearTimeout(dwell.current);
  const onDwell = (select: () => void) => (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(dwell.current);
    dwell.current = setTimeout(select, SWITCH_DELAY);
  };
  const now = (select: () => void) => () => {
    cancelDwell();
    select();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !hasGroups) return;
    const root = e.currentTarget;
    const groups = Array.from(root.querySelectorAll<HTMLElement>("[data-mega-group]"));
    const detail = Array.from(root.querySelectorAll<HTMLElement>("[data-mega-detail]")).flatMap(focusables);
    const active = document.activeElement as HTMLElement | null;
    const group = active ? groups.indexOf(active) : -1;
    if (!e.shiftKey && group !== -1 && detail.length) {
      e.preventDefault();
      detail[0].focus();
    } else if (!e.shiftKey && active === detail[detail.length - 1] && groups[activeColumn + 1]) {
      e.preventDefault();
      groups[activeColumn + 1].focus();
    } else if (e.shiftKey && active === detail[0] && groups[activeColumn]) {
      e.preventDefault();
      groups[activeColumn].focus();
    }
  };

  if (menu.intro) return <IntroMenu menu={menu} onNavigate={onNavigate} />;

  return (
    <div className="zw-mega-content" onKeyDown={onKeyDown}>
      <div
        className={`zw-container grid gap-6 py-8 xl:gap-8 ${
          hasProducts
            ? "grid-cols-[200px_220px_minmax(0,1fr)] xl:grid-cols-[230px_260px_minmax(0,1fr)]"
            : hasGroups
              ? "grid-cols-[200px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)]"
              : "grid-cols-1"
        }`}
        {...(sectionEmpty ? { "data-menu-bos": "" } : {})}
      >
        {/* 1. bolme — gruplar */}
        {hasGroups && (
          <div className="border-r border-zw-grey-200 pr-4">
            {/* Bolum sayfasi (dokunmatik ekranda baslik ilk dokunusta menuyu
                actigi icin bolum sayfasina buradan da gidilir). */}
            {menu.href && (
              <Link
                href={menu.href}
                onClick={onNavigate}
                aria-label={`${t.nav.seeAll}: ${menu.label}`}
                className="mb-1 flex min-h-11 items-center gap-1 rounded-[4px] px-4 text-sm font-semibold text-zw-red-600 hover:underline"
              >
                {t.nav.seeAll}
                <ChevronRight size={15} aria-hidden />
              </Link>
            )}
            {menu.columns.map((col, i) => {
              const className = `flex w-full items-center justify-between rounded-[4px] px-4 py-3 text-left text-[15px] font-semibold transition-colors ${
                i === activeColumn
                  ? "bg-zw-grey-100 text-zw-ink"
                  : "text-zw-grey-700 hover:text-zw-ink"
              }`;
              const content = (
                <>
                  {col.label}
                  {i === activeColumn && <ChevronRight size={16} />}
                </>
              );
              return col.href ? (
                <Link
                  key={col.label}
                  href={col.href}
                  data-mega-group=""
                  onClick={onNavigate}
                  onPointerEnter={onDwell(() => selectColumn(i))}
                  onPointerLeave={cancelDwell}
                  onFocus={now(() => selectColumn(i))}
                  className={className}
                >
                  {content}
                </Link>
              ) : (
                <button
                  key={col.label}
                  type="button"
                  data-mega-group=""
                  onPointerEnter={onDwell(() => selectColumn(i))}
                  onPointerLeave={cancelDwell}
                  onFocus={now(() => selectColumn(i))}
                  onClick={now(() => selectColumn(i))}
                  className={className}
                >
                  {content}
                </button>
              );
            })}
          </div>
        )}

        {/* 2. bolme — kategoriler (alt alta) */}
        <div
          data-mega-detail=""
          className={hasProducts ? "border-r border-zw-grey-200 pr-4" : "grid grid-cols-2 content-start gap-x-8 gap-y-6 pr-4 xl:grid-cols-3 xl:gap-x-10 xl:gap-y-7"}
        >
          {column?.links.map((item, i) =>
            hasProducts ? (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                onPointerEnter={onDwell(() => setActiveLink(i))}
                onPointerLeave={cancelDwell}
                onFocus={now(() => setActiveLink(i))}
                className={`flex items-center justify-between gap-2 rounded-[4px] px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
                  i === activeLink
                    ? "bg-zw-grey-100 text-zw-ink"
                    : "text-zw-grey-700 hover:text-zw-ink"
                }`}
              >
                <span>{item.label}</span>
                <span className="flex items-center gap-1 text-xs font-normal text-zw-grey-500">
                  {/* Bos kategoride "0" yazmaz. */}
                  {item.productCount ? item.productCount : null}
                  {i === activeLink && <ChevronRight size={14} />}
                </span>
              </Link>
            ) : (
              <Link key={item.href} href={item.href} onClick={onNavigate} className="group block">
                <div className="font-display text-lg font-semibold text-zw-ink group-hover:text-zw-red-600">
                  {item.label}
                </div>
                {item.description && (
                  <p className="mt-1 text-sm leading-snug text-zw-grey-500">
                    {item.description}
                  </p>
                )}
              </Link>
            ),
          )}
          {column && column.links.length === 0 && (
            <p className="px-3 py-2 text-sm text-zw-grey-500">{t.nav.menuEmptyGroup}</p>
          )}
        </div>

        {/* Bolumde urun yok: dogru anlatan not ve yollar (bos kategori sayfasindaki gibi). */}
        {sectionEmpty && (
          <div data-mega-detail="" className="col-span-full">
            <SoonNote
              title={t.nav.menuEmptySection}
              text={t.nav.menuEmptySectionText}
              browse
              onNavigate={onNavigate}
            />
          </div>
        )}

        {/* 3. bolme — secili kategorinin urunleri */}
        {hasProducts && link && (
          <div data-mega-detail="" className="min-w-0">
            <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-zw-grey-200 pb-3">
              <div className="min-w-0">
                <div className="truncate font-display text-lg font-bold uppercase text-zw-ink">
                  {link.label}
                </div>
                {link.description && (
                  <p className="mt-0.5 truncate text-sm text-zw-grey-500">{link.description}</p>
                )}
              </div>
              <Link
                href={link.href}
                onClick={onNavigate}
                className="flex shrink-0 items-center gap-1 text-sm font-semibold text-zw-red-600 hover:underline"
              >
                {(link.productCount ?? 0) > (link.products?.length ?? 0)
                  ? t.nav.seeAllCount.replace("{count}", String(link.productCount))
                  : t.nav.seeAll}
                <ChevronRight size={15} />
              </Link>
            </div>

            {link.products && link.products.length > 0 ? (
              /* 3 sutun x 2 satir; ozellikler fotografin altinda madde madde */
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 xl:grid-cols-3 xl:gap-x-6 xl:gap-y-5">
                {link.products.map((product) => (
                  <Link
                    key={product.id}
                    href={product.href}
                    onClick={onNavigate}
                    className="group rounded-[4px] p-2.5 transition-colors hover:bg-zw-grey-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[3px] border border-zw-grey-200 bg-white">
                        <ProductImage
                          src={product.imageUrl}
                          alt={product.name}
                          label={product.name}
                          className="max-h-12 max-w-12 object-contain"
                        />
                      </div>
                      <div className="min-w-0 text-sm font-semibold leading-snug text-zw-ink group-hover:text-zw-red-600">
                        {product.name}
                      </div>
                    </div>
                    {product.highlights.length > 0 && (
                      <ul className="mt-2.5 hidden space-y-1 xl:block">
                        {product.highlights.map((h, i) => (
                          <li key={i} className="flex gap-2 text-xs leading-snug text-zw-grey-600">
                            <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-zw-red-600" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Link>
                ))}
              </div>
            ) : (
              <SoonNote title={t.nextSteps.categoryEmptyTitle} onNavigate={onNavigate} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Bos bolum ya da kategori icin not: ne oldugunu soyler ve yol gosterir
 * (Bayiden Sorun; bolum bossa Ekipmanlara Goz At da). Metinler bos
 * kategori sayfasiyla ayni (tr › nextSteps).
 */
function SoonNote({
  title,
  text,
  browse = false,
  onNavigate,
}: {
  title: string;
  text?: string;
  browse?: boolean;
  onNavigate: () => void;
}) {
  const t = useT();
  const link = "inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-zw-ink underline-offset-4 hover:text-zw-red-700 hover:underline";
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-2 rounded-[4px] border border-zw-grey-200 bg-zw-grey-50 px-5 py-4" data-menu-yakinda>
      <div className="min-w-0 flex-1 basis-72">
        <p className="text-sm font-semibold text-zw-ink">{title}</p>
        {text && <p className="mt-1 text-sm leading-snug text-zw-grey-600">{text}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap gap-x-6">
        <Link href="/yetkili-bayi-ve-servis-agi" onClick={onNavigate} className={link}>
          {t.nextSteps.categoryAskDealer}
          <ChevronRight size={15} aria-hidden />
        </Link>
        {browse && (
          <Link href="/ekipmanlar" onClick={onNavigate} className={link}>
            {t.nextSteps.categoryBrowse}
            <ChevronRight size={15} aria-hidden />
          </Link>
        )}
      </div>
    </div>
  );
}

/**
 * DESTEK VE GARANTI ILE KESFET MENULERI
 *
 * Solda baslik, kisa aciklama ve (sayfasi olan menude) "Tumunu Gor"; sagda
 * kolonlarda sembollu baglantilar. Destek ve Garanti iki basliksiz kolon,
 * Kesfet uc baslikli kolondur (Kurumsal, Guncel, Diger).
 */
function IntroMenu({ menu, onNavigate }: { menu: TopMenu; onNavigate: () => void }) {
  const t = useT();
  const wide = menu.columns.length === 3;
  return (
    <div className="zw-mega-content">
      {/* Uc kolonlu menude dar ekranda soldaki tanitim daralir, kolonlara yer kalir. */}
      <div
        className={`zw-container grid py-10 xl:grid-cols-[minmax(220px,300px)_1fr] xl:gap-20 ${
          wide ? "grid-cols-[180px_1fr] gap-8" : "grid-cols-[minmax(220px,300px)_1fr] gap-12"
        }`}
      >
        <div>
          <div className="font-display text-[34px] font-bold leading-none text-zw-ink">{menu.label}</div>
          <p className="mt-4 max-w-[260px] text-sm leading-relaxed text-zw-grey-600">{menu.intro}</p>
          {menu.href && (
            <Link
              href={menu.href}
              onClick={onNavigate}
              className="group mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-zw-ink hover:text-zw-red-600"
            >
              {t.nav.seeAll}
              <ChevronRight size={16} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>

        <div className={`grid ${wide ? "grid-cols-3 gap-x-6 xl:gap-x-10" : "grid-cols-2 gap-x-10 xl:gap-x-14"}`}>
          {menu.columns.map((col, i) => (
            <div key={i}>
              {col.label && (
                <div className="border-b border-zw-grey-200 pb-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-zw-grey-500">
                  {col.label}
                </div>
              )}
              <ul>
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={onNavigate}
                      className="group flex items-center gap-4 border-b border-zw-grey-200 py-3.5"
                    >
                      {link.icon && (
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] bg-zw-grey-100 text-zw-red-600 transition-colors group-hover:bg-zw-red-600 group-hover:text-white">
                          <MenuIcon name={link.icon} size={22} />
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold text-zw-ink">{link.label}</span>
                        {link.description && (
                          <span className="mt-0.5 line-clamp-2 block text-xs leading-snug text-zw-grey-500">{link.description}</span>
                        )}
                      </span>
                      <ChevronRight
                        size={17}
                        className="shrink-0 text-zw-grey-400 transition-transform group-hover:translate-x-0.5 group-hover:text-zw-ink"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
