"use client";

import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { ChevronUp } from "lucide-react";
import { Button } from "@zenweld/ui";
import { formatPrice } from "@zenweld/utils";
import { getCookieConsent, onCookieConsent } from "@/components/layout/CookieBanner";
import { useT } from "@/lib/i18n-client";

/** Yazi yazilan alanlar: telefonda odaklaninca klavye acilir. */
const TYPING =
  "input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=hidden]), textarea, select, [contenteditable=true]";

/**
 * ODEME SAYFASININ TUTAR CUBUGU (lg altinda: telefon ve tablet)
 *
 * Sayfanin altinda durur: odenecek toplam ve siparisi veren dugme. Toplama
 * basinca siparis ozeti cubugun ustunde acilir (children). Dugme ozetteki
 * asil dugmeyle ayni isi yapar (onPay); hatali alan varsa sayfa o alana
 * gider.
 *
 * Gorunmez oldugu durumlar:
 * - ozetteki asil dugme (anchor) ekrana girince ya da gecilince,
 * - yazi alanina odaklanilinca (telefonda klavye acikken alani ve hatasini
 *   ortmesin),
 * - cerez bandi acikken (ust uste binmesin).
 * Pencereler (sozlesme, menu, arama) cubugun ustunde acilir.
 *
 * Gorunurken sayfanin alt kaydirma payi cubugun yuksekligi kadardir: odakla
 * ya da baglantiyla gidilen yer cubugun altinda kalmaz.
 */
export function CheckoutBar({
  total,
  count,
  payLabel,
  onPay,
  disabled,
  anchor,
  children,
}: {
  /** Odenecek toplam (vade farki dahil); ozetteki Toplam ile aynidir. */
  total: number;
  /** Sepetteki urun adedi */
  count: number;
  payLabel: string;
  onPay: () => void;
  disabled?: boolean;
  /** Ozetteki asil odeme dugmesi */
  anchor: RefObject<HTMLElement | null>;
  /** Acilinca gosterilen siparis ozeti */
  children: ReactNode;
}) {
  const t = useT();
  const id = useId();
  const bar = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [below, setBelow] = useState(false);
  const [typing, setTyping] = useState(false);
  const [cookieOpen, setCookieOpen] = useState(true);
  const [open, setOpen] = useState(false);
  const shown = below && !typing && !cookieOpen;
  const expanded = open && shown;

  // Asil dugme ekranin altindaysa cubuk gorunur. Gozlem alani ekranin
  // ustune dogru sinirsiz uzatilir: dugme ekrandayken ya da gecildiginde
  // "kesisiyor", yalnizca ekranin altindayken "kesismiyor". Boylece en alttan
  // en uste bir atlayista da (dugme ekranin ustunden altina gecer) durum
  // degisir ve cubuk geri gelir.
  useEffect(() => {
    const el = anchor.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setBelow(!entry.isIntersecting);
      },
      { rootMargin: "1000000px 0px 0px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [anchor]);

  // Yazi alanina odaklaninca gizlenir. Alandan alana geciste odak bir an
  // bosta kalir; karar bir sonraki karede verilir.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const active = document.activeElement;
        setTyping(active instanceof Element && active.matches(TYPING));
      });
    };
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", update);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", update);
    };
  }, []);

  // Cerez bandi secim yapilana kadar sayfanin altindadir.
  useEffect(() => {
    if (getCookieConsent() !== null) {
      setCookieOpen(false);
      return;
    }
    return onCookieConsent(() => setCookieOpen(false));
  }, []);

  // Cubuk gizlenince acik ozet de kapanir; yeniden gorununce kapali gelir.
  useEffect(() => {
    if (!shown) setOpen(false);
  }, [shown]);

  // Alt kaydirma payi: cubuk gorunurken onun yuksekligi kadar.
  useEffect(() => {
    const el = bar.current;
    if (!shown || !el) return;
    const root = document.documentElement;
    const apply = () => {
      if (el.offsetHeight > 0) root.style.setProperty("scroll-padding-bottom", `${el.offsetHeight + 16}px`);
      else root.style.removeProperty("scroll-padding-bottom");
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty("scroll-padding-bottom");
    };
  }, [shown]);

  return (
    <div
      ref={bar}
      data-testid="checkout-bar"
      onKeyDown={(e) => {
        if (e.key === "Escape" && expanded) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
      className={`fixed inset-x-0 bottom-0 z-zw-float border-t border-zw-grey-200 bg-white shadow-zw-bar transition-[translate,visibility] duration-200 motion-reduce:transition-none lg:hidden ${
        shown ? "" : "invisible translate-y-full"
      }`}
    >
      <div
        id={id}
        role="region"
        aria-label={t.cart.summary}
        hidden={!expanded}
        className="max-h-[min(60vh,32rem)] overflow-y-auto overscroll-contain border-b border-zw-grey-200"
      >
        {/* Ozetin icerigi yalnizca acikken sayfada: asil ozetle ayni metinler iki kez bulunmasin. */}
        {expanded && <div className="zw-container space-y-4 py-4">{children}</div>}
      </div>
      <div className="zw-container flex flex-wrap items-center gap-x-4 gap-y-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
        <button
          ref={toggle}
          type="button"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
          className="flex min-h-11 grow basis-36 items-center gap-3 rounded-zw text-left"
        >
          <span className="flex flex-col">
            <span className="text-xs text-zw-grey-600">{t.checkout.barTotal.replace("{count}", String(count))}</span>
            <span data-testid="checkout-bar-total" className="font-display text-xl font-bold leading-tight">
              {formatPrice(total)}
            </span>
          </span>
          <ChevronUp size={20} aria-hidden className={`shrink-0 transition-transform motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`} />
        </button>
        <Button className="grow basis-auto sm:min-w-60 sm:grow-0" onClick={onPay} disabled={disabled}>
          {payLabel}
        </Button>
      </div>
    </div>
  );
}
