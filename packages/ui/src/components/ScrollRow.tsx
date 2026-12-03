"use client";

import { Children, isValidElement, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * ELLE KAYDIRILAN SERIT (anasayfadaki urun ve yorum seritleri)
 *
 * Serit kendiliginden kaymaz. Ziyaretci parmakla ya da izleme yuzeyiyle
 * yana kaydirir veya alttaki Onceki / Sonraki dugmeleriyle bir ekran
 * ilerler; kartlar her duruste kapsayicinin sol kenarina oturur. Her kart
 * yalnizca bir kez basilir (ekran okuyucu ve klavye her urunu bir kez
 * bulur). Klavyeyle karta gelinince tarayici o karti gorunur alana getirir;
 * kart kendiliginden kayip gitmez.
 *
 * Kac kartin yan yana sigacagi ekran genisligine gore sabittir (PRESETS).
 * Bu yuzden dugmelerin gerekip gerekmedigi sunucuda, kart sayisindan
 * bilinir: kartlar sigiyorsa serit sabit bir sira olur, dugme ve cizgi
 * hic gorunmez (sayfa yuklenince yerlesim kaymaz). Siginan sirada kartlar
 * genisligi esit paylasir (sagda bos yuva kalmaz); bir kart en fazla iki
 * yuva genisligine buyur.
 *
 * lead: siranin basindaki ozet kutusu (Kampanyali Urunler). 768 px'ten
 * genis ekranda ilk yuvada durur ve kart gibi sayilir; telefonda gizlidir.
 *
 * Alttaki ince cizgi seridin ne kadarinin gorundugunu ve nerede
 * olundugunu gosterir. Hareket azaltma tercihinde dugmeler yumusak
 * kaydirma yerine dogrudan atlar.
 */
type Breakpoint = "base" | "sm" | "md" | "lg" | "xl";
interface Preset {
  /** Her genislikte yan yana sigan kart sayisi (telefonda 1: yanindakinin ucu gorunur). */
  slots: Record<Breakpoint, number>;
  /** Kayan sirada kartin genisligi; [kayan, siginan] (Tailwind siniflari burada acikca yazili olmali). */
  width: Record<Breakpoint, [string, string]>;
}

const PRESETS: Record<"product" | "series" | "review", Preset> = {
  /** Urun karti: telefonda bir kart ve yanindakinin ucu; 768'den 3, 1024'ten 4, 1280'den 5 kart. */
  product: {
    slots: { base: 1, sm: 2, md: 3, lg: 4, xl: 5 },
    width: {
      base: ["w-[78%]", "w-full"],
      sm: ["sm:w-[calc((100%-16px)/2.4)] sm:flex-none sm:max-w-none", "sm:w-auto sm:flex-1 sm:max-w-none"],
      md: ["md:w-[calc((100%-32px)/3)] md:flex-none md:max-w-none", "md:w-auto md:flex-1 md:max-w-[calc((100%-32px)/3*2+16px)]"],
      lg: ["lg:w-[calc((100%-48px)/4)] lg:flex-none lg:max-w-none", "lg:w-auto lg:flex-1 lg:max-w-[calc((100%-48px)/4*2+16px)]"],
      xl: ["xl:w-[calc((100%-64px)/5)] xl:flex-none xl:max-w-none", "xl:w-auto xl:flex-1 xl:max-w-[calc((100%-64px)/5*2+16px)]"],
    },
  },
  /** Seri vitrini (Force): urun karti gibi; 1280'den yan sutunun yaninda 3 kart. */
  series: {
    slots: { base: 1, sm: 2, md: 3, lg: 4, xl: 3 },
    width: {
      base: ["w-[78%]", "w-full"],
      sm: ["sm:w-[calc((100%-16px)/2.4)] sm:flex-none sm:max-w-none", "sm:w-auto sm:flex-1 sm:max-w-none"],
      md: ["md:w-[calc((100%-32px)/3)] md:flex-none md:max-w-none", "md:w-auto md:flex-1 md:max-w-[calc((100%-32px)/3*2+16px)]"],
      lg: ["lg:w-[calc((100%-48px)/4)] lg:flex-none lg:max-w-none", "lg:w-auto lg:flex-1 lg:max-w-[calc((100%-48px)/4*2+16px)]"],
      xl: ["xl:w-[calc((100%-32px)/3)] xl:flex-none xl:max-w-none", "xl:w-auto xl:flex-1 xl:max-w-[calc((100%-32px)/3*2+16px)]"],
    },
  },
  /** Yorum karti: telefonda bir kart ve yanindakinin ucu; 640'tan 2, 1024'ten 3, 1280'den 4 kart. */
  review: {
    slots: { base: 1, sm: 2, md: 2, lg: 3, xl: 4 },
    width: {
      base: ["w-[85%]", "w-full"],
      sm: ["sm:w-[calc((100%-16px)/2)] sm:flex-none sm:max-w-none", "sm:w-auto sm:flex-1 sm:max-w-none"],
      md: ["", ""],
      lg: ["lg:w-[calc((100%-32px)/3)] lg:flex-none lg:max-w-none", "lg:w-auto lg:flex-1 lg:max-w-[calc((100%-32px)/3*2+16px)]"],
      xl: ["xl:w-[calc((100%-48px)/4)] xl:flex-none xl:max-w-none", "xl:w-auto xl:flex-1 xl:max-w-[calc((100%-48px)/4*2+16px)]"],
    },
  },
};

const CONTROLS: Record<Breakpoint, [string, string]> = {
  base: ["flex", "hidden"],
  sm: ["sm:flex", "sm:hidden"],
  md: ["md:flex", "md:hidden"],
  lg: ["lg:flex", "lg:hidden"],
  xl: ["xl:flex", "xl:hidden"],
};
const BREAKPOINTS: Breakpoint[] = ["base", "sm", "md", "lg", "xl"];

/** Her genislikte kartlar sigiyor mu (lead 768 px'ten itibaren bir yuva tutar). */
function layout(preset: Preset, count: number, lead: boolean) {
  const fits = (bp: Breakpoint) => count + (lead && (bp === "md" || bp === "lg" || bp === "xl") ? 1 : 0) <= preset.slots[bp];
  return {
    item: BREAKPOINTS.map((bp) => preset.width[bp][fits(bp) ? 1 : 0]).join(" "),
    controls: BREAKPOINTS.map((bp) => CONTROLS[bp][fits(bp) ? 1 : 0]).join(" "),
  };
}

export function ScrollRow({
  children,
  preset,
  label,
  previousLabel,
  nextLabel,
  tone = "light",
  lead,
}: {
  children: ReactNode;
  preset: keyof typeof PRESETS;
  /** Siranin basindaki ozet kutusu; 768 px'ten genis ekranda ilk yuvada. */
  lead?: ReactNode;
  /** Listenin ekran okuyucudaki adi (genellikle bolum basligi). */
  label: string;
  previousLabel: string;
  nextLabel: string;
  tone?: "light" | "dark";
}) {
  const items = Children.toArray(children);
  const scrollerRef = useRef<HTMLUListElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  // Konum yalnizca ziyaretci kaydirinca ya da boyut degisince okunur;
  // serit dururken hicbir is yapilmaz.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = el.scrollWidth - el.clientWidth;
      setAtStart(el.scrollLeft <= 1);
      setAtEnd(el.scrollLeft >= max - 1);
      const thumb = thumbRef.current;
      if (thumb && el.scrollWidth > 0) {
        thumb.style.width = `${(el.clientWidth / el.scrollWidth) * 100}%`;
        thumb.style.transform = `translateX(${(el.scrollLeft / el.clientWidth) * 100}%)`;
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    el.addEventListener("scroll", schedule, { passive: true });
    const resize = new ResizeObserver(schedule);
    resize.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", schedule);
      resize.disconnect();
    };
  }, [items.length]);

  /** Bir ekran ileri ya da geri; kart sol kenara oturur. */
  const step = useCallback((dir: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    // Telefonda gizli ozet kutusu (lead) sayilmaz.
    const cards = ([...el.children] as HTMLElement[]).filter((c) => c.offsetWidth > 0);
    if (cards.length === 0) return;
    const base = cards[0].offsetLeft;
    const left = el.scrollLeft;
    const style = getComputedStyle(el);
    // Gorunen kart alani: seridin genisligi eksi kenar bosluklari.
    const view = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const max = el.scrollWidth - el.clientWidth;
    let target: number;
    if (dir > 0) {
      // Tam gorunmeyen ilk kart sola gelir.
      const next = cards.find((c) => c.offsetLeft - base + c.offsetWidth > left + view + 1);
      target = next ? next.offsetLeft - base : max;
    } else {
      // Bir ekran (ve bir ara bosluk) geride baslayan ilk kart sola gelir.
      const gap = parseFloat(style.columnGap) || 0;
      const prev = cards.find((c) => c.offsetLeft - base >= left - view - gap - 1);
      target = prev && prev.offsetLeft - base < left ? prev.offsetLeft - base : Math.max(0, left - view);
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: Math.min(Math.max(target, 0), max), behavior: reduced ? "auto" : "smooth" });
  }, []);

  const { item, controls } = layout(PRESETS[preset], items.length, Boolean(lead));
  const dark = tone === "dark";
  const button = `flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors zw-focus aria-disabled:cursor-default aria-disabled:opacity-35 ${
    dark
      ? "border-white/30 text-white hover:border-white hover:bg-white hover:text-zw-ink aria-disabled:hover:border-white/30 aria-disabled:hover:bg-transparent aria-disabled:hover:text-white"
      : "border-zw-grey-300 text-zw-ink hover:border-zw-ink hover:bg-zw-ink hover:text-white aria-disabled:hover:border-zw-grey-300 aria-disabled:hover:bg-transparent aria-disabled:hover:text-zw-ink"
  }`;

  return (
    <div>
      {/* Telefonda serit ekranin kenarina kadar uzanir (yandaki kartin ucu
          kenarda kesilmeden gorunur); genis ekranda kenarda birkac piksel
          birakilir ki odak ve flas indirim cercevesi kesilmesin. Iki durumda
          da kartlarin sol kenari kapsayicinin kenarina oturur. */}
      <ul
        ref={scrollerRef}
        aria-label={label}
        className="zw-no-scrollbar relative -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto overscroll-x-contain px-4 pb-3 pt-1 md:-mx-1 md:scroll-px-1 md:px-1"
        style={{ scrollbarWidth: "none" }}
      >
        {lead && (
          <li className={`hidden shrink-0 snap-start md:flex ${item}`}>
            <div className="w-full">{lead}</div>
          </li>
        )}
        {items.map((child, i) => (
          <li key={isValidElement(child) && child.key != null ? child.key : i} className={`flex shrink-0 snap-start ${item}`}>
            <div className="w-full">{child}</div>
          </li>
        ))}
      </ul>
      <div className={`mt-3 items-center gap-4 ${controls}`}>
        <span aria-hidden="true" className={`relative h-[2px] flex-1 overflow-hidden ${dark ? "bg-white/15" : "bg-zw-grey-200"}`}>
          <span ref={thumbRef} className="absolute inset-y-0 left-0 w-0 bg-zw-red-600" />
        </span>
        <button
          type="button"
          aria-label={previousLabel}
          aria-disabled={atStart}
          onClick={() => !atStart && step(-1)}
          className={button}
        >
          <ChevronLeft size={20} />
        </button>
        <button
          type="button"
          aria-label={nextLabel}
          aria-disabled={atEnd}
          onClick={() => !atEnd && step(1)}
          className={button}
        >
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
}
