"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, MapPin, X } from "lucide-react";
import { ZenweldLogo, buttonClasses, useDialogFocus } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { WelderAnimation } from "@/components/common/WelderAnimation";
import { useT } from "@/lib/i18n-client";
import { getCookieConsent, onCookieConsent } from "./CookieBanner";

/**
 * KARŞILAMA POP-UP'I
 *
 * Bir oturumda bir kez gösterilir; kapatıldıktan sonra o oturum boyunca
 * tekrar çıkmaz (sessionStorage). Sekme kapanıp yeniden açılırsa yeniden
 * gösterilir.
 *
 * Çerez bandıyla üst üste binmez: ziyaretçi çerez seçimini yapmadıysa
 * pencere seçim yapılana kadar bekler, sonra açılır.
 *
 * Kapatma yolları: buton, ESC, dışarı tıklama. Açılınca klavye odağı
 * pencereye geçer ve içinde kalır; kapanınca geri döner.
 * Yönetim paneli ve hesap sayfalarında gösterilmez.
 */

const STORAGE_KEY = "zenweld.welcome.seen";

export function WelcomeOverlay() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      /* gizli sekme vb. */
    }
    if (seen) return;

    // Sayfa yerleşsin, sonra açılsın; çerez seçimi bekleniyorsa seçimden sonra.
    let timer: number | undefined;
    const show = () => {
      timer = window.setTimeout(() => setOpen(true), 450);
    };
    let stopWaiting: (() => void) | undefined;
    if (getCookieConsent() === null) stopWaiting = onCookieConsent(show);
    else show();
    return () => {
      stopWaiting?.();
      window.clearTimeout(timer);
    };
  }, []);

  const close = useCallback(() => {
    setClosing(true);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      /* yok say */
    }
    window.setTimeout(() => setOpen(false), 260);
  }, []);

  useDialogFocus(panelRef, open && !closing, close);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-zw-welcome flex overflow-y-auto p-4 transition-opacity duration-250 ${
        closing ? "opacity-0" : "opacity-100"
      }`}
    >
      <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={close} aria-hidden />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="zw-welcome-title"
        aria-describedby="zw-welcome-text"
        tabIndex={-1}
        className={`relative m-auto w-full max-w-3xl overflow-hidden rounded-zw-lg bg-zw-ink shadow-2xl transition-all duration-300 focus:outline-none ${
          closing ? "translate-y-2 scale-[0.98]" : "translate-y-0 scale-100"
        }`}
      >
        <button
          type="button"
          onClick={close}
          aria-label={t.welcome.skip}
          className="absolute right-2 top-2 z-10 flex h-11 w-11 items-center justify-center rounded-full text-white/70 transition-colors hover:text-white zw-focus"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20">
            <X size={18} />
          </span>
        </button>

        {/* Animasyon sahnesi */}
        <div className="relative bg-[#0c0f13]" aria-hidden>
          <WelderAnimation className="mx-auto h-44 w-full max-w-lg min-[400px]:h-56 sm:h-64" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-zw-ink to-transparent" />
        </div>

        {/* Metin */}
        <div className="px-5 pb-6 pt-1 text-center sm:px-10 sm:pb-9">
          <ZenweldLogo variant="light" className="mx-auto h-7 w-auto" />

          <div className="mt-4 text-[11px] font-bold uppercase tracking-[0.22em] text-zw-red-500">
            {t.welcome.eyebrow}
          </div>

          <h2
            id="zw-welcome-title"
            className="mt-1.5 font-display text-3xl font-bold uppercase leading-tight text-white sm:text-4xl"
          >
            {t.welcome.title}
          </h2>

          <p id="zw-welcome-text" className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-zw-grey-300">
            {t.welcome.text}
          </p>

          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/ekipmanlar" onClick={close} className={buttonClasses({ size: "lg", className: "w-full sm:w-auto" })}>
              {t.welcome.cta}
              <ArrowRight size={18} aria-hidden />
            </Link>
            <Link
              href="/yetkili-bayi-ve-servis-agi"
              onClick={close}
              className={buttonClasses({
                size: "lg",
                variant: "outline",
                className: "w-full border-white/30 bg-transparent text-white hover:bg-white hover:text-zw-ink sm:w-auto",
              })}
            >
              <MapPin size={18} aria-hidden />
              {t.welcome.secondary}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
