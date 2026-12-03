"use client";

import { useEffect, useState } from "react";
import { Cookie } from "lucide-react";
import { Button, Modal } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { useT } from "@/lib/i18n-client";

/**
 * CEREZ (TANIMLAMA BILGISI) BANDI
 *
 * Ilk ziyarette sayfanin altinda cikar: Tumunu Reddet / Tumunu Kabul Et
 * (esit agirlikta) ve Tanimlama Bilgisi Ayarlari. Secim ziyaretcinin
 * TARAYICISINA kaydedilir (IP ya da cihaz tanima yok): ayni tarayicida bir
 * daha sorulmaz; baska cihaz/tarayicida, gizli sekmede veya tarayici
 * verileri silinince yeniden sorulur. Tarayicinin deposu kapaliysa secim
 * yalnizca o sayfa acikken hatirlanir.
 *
 * Karsilama penceresi secim yapilana kadar acilmaz (onCookieConsent): ikisi
 * ust uste binmez.
 *
 * Analiz veya reklam kodu (Google Analytics, Meta Pixel ...) eklendiginde
 * yalnizca getCookieConsent() === "all" iken yuklenmelidir.
 */

const STORAGE_KEY = "zenweld.cookie-consent.v1";
const CHOICE_EVENT = "zenweld:cookie-consent";

export type CookieChoice = "all" | "necessary";

/** Depo kapaliysa secim bu sayfa acikken burada tutulur. */
let memoryChoice: CookieChoice | null = null;

/** Ziyaretcinin secimi; henuz secmediyse null. */
export function getCookieConsent(): CookieChoice | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return (JSON.parse(raw) as { choice: CookieChoice }).choice;
  } catch {
    /* depo kapali */
  }
  return memoryChoice;
}

/** Secim yapilinca bir kez cagrilir; dinlemeyi birakan fonksiyonu dondurur. */
export function onCookieConsent(listener: () => void): () => void {
  window.addEventListener(CHOICE_EVENT, listener, { once: true });
  return () => window.removeEventListener(CHOICE_EVENT, listener);
}

function saveCookieConsent(choice: CookieChoice) {
  memoryChoice = choice;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ choice, at: new Date().toISOString() }));
  } catch {
    /* depo kapali: secim bu sayfa acikken hatirlanir */
  }
  window.dispatchEvent(new Event(CHOICE_EVENT));
}

export function CookieBanner() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);

  useEffect(() => {
    setOpen(getCookieConsent() === null);
  }, []);

  const choose = (choice: CookieChoice) => {
    setOpen(false);
    saveCookieConsent(choice);
  };

  if (!open) return null;

  return (
    <>
      <div
        role="region"
        aria-label={t.cookies.title}
        className="fixed inset-x-0 bottom-0 z-[500] border-t border-zw-grey-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgba(0,0,0,0.12)]"
      >
        <div className="zw-container flex flex-col gap-3 pb-1 pt-3 sm:py-4 lg:flex-row lg:items-center lg:gap-8">
          <div className="flex gap-3 lg:flex-1">
            <Cookie size={22} aria-hidden className="mt-0.5 hidden shrink-0 text-zw-red-600 sm:block" />
            <p className="text-sm leading-snug text-zw-grey-700 sm:leading-relaxed">
              <strong className="text-zw-ink">{t.cookies.title}:</strong> {t.cookies.text}{" "}
              <Link
                href="/yasal/cerez-politikasi"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-zw-ink underline underline-offset-2 hover:text-zw-red-600"
              >
                {t.cookies.policyLink}
              </Link>
            </p>
          </div>
          {/* Telefonda Reddet ve Kabul Et yan yana, esit boyda; Ayarlar altta
              yazi baglantisi gibi. Genis ekranda uculu tek sirada. */}
          <div className="grid shrink-0 grid-cols-2 gap-x-2 sm:flex sm:items-center sm:justify-end sm:gap-2">
            <Button variant="dark" className="whitespace-nowrap max-sm:px-2 max-sm:text-xs sm:order-2 sm:w-48" onClick={() => choose("necessary")}>
              {t.cookies.rejectAll}
            </Button>
            <Button variant="dark" className="whitespace-nowrap max-sm:px-2 max-sm:text-xs sm:order-3 sm:w-48" onClick={() => choose("all")}>
              {t.cookies.acceptAll}
            </Button>
            <button
              type="button"
              onClick={() => setSettings(true)}
              className="col-span-2 min-h-10 rounded-[4px] px-2 text-sm font-semibold text-zw-ink underline underline-offset-2 transition-colors hover:text-zw-red-600 zw-focus sm:order-1 sm:min-h-11 sm:px-3"
            >
              {t.cookies.settings}
            </button>
          </div>
        </div>
      </div>

      {/* Ayarlar simdilik bos (K-49); kategoriler (analiz, pazarlama) sonra
          eklenecek. Bandin ustunde acilir. */}
      <Modal open={settings} onClose={() => setSettings(false)} title={t.cookies.settings} size="md" layer="top">
        <p className="text-sm text-zw-grey-600">{t.cookies.settingsEmpty}</p>
      </Modal>
    </>
  );
}
