"use client";

import { useEffect, useState } from "react";
import type { WelcomeOverlay } from "./WelcomeOverlay";

/**
 * KARŞILAMA PENCERESİ: YALNIZCA ANASAYFADA ((site)/page.tsx)
 *
 * Siteye başka bir sayfadan girilirse pencere çıkmaz. Anasayfa açılınca,
 * pencere o oturumda kapatılmadıysa yaklaşık yarım saniye sonra açılır
 * (siteye başka sayfadan girip sonra anasayfaya gelen ziyaretçi dahil).
 * Kapatıldıktan sonra o sekme açık kaldıkça yeniden çıkmaz
 * (sessionStorage); sekme kapanıp yeniden açılırsa yine çıkar.
 *
 * Pencerenin ve kaynakçı animasyonunun kodu ayrı parçadır: yalnızca pencere
 * açılacaksa iner (docs/SEO.md › 18, madde 38). İndirme yarım saniyelik
 * beklemeyle birlikte başlar; parça inemezse pencere çıkmaz, sayfa
 * etkilenmez.
 */

const STORAGE_KEY = "zenweld.welcome.seen";

/** Pencere kapatıldı: bu oturumda yeniden çıkmaz. */
function markSeen() {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, "1");
  } catch {
    /* yok say */
  }
}

export function WelcomeGate() {
  const [Overlay, setOverlay] = useState<typeof WelcomeOverlay | null>(null);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) === "1") return;
    } catch {
      /* gizli sekme, depo kapali vb.: pencere her acilista cikar */
    }

    let active = true;
    let timer = 0;
    // Sayfa yerlessin, sonra acilsin
    const settle = new Promise<void>((done) => {
      timer = window.setTimeout(done, 450);
    });
    Promise.all([import("./WelcomeOverlay"), settle]).then(
      ([module]) => {
        if (active) setOverlay(() => module.WelcomeOverlay);
      },
      () => {
        /* parca inemedi: pencere cikmaz */
      },
    );
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  if (!Overlay) return null;
  return <Overlay onClose={markSeen} />;
}
