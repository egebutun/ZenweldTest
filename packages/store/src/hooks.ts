"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { ZenweldDatabase } from "@zenweld/data";
import { useRenderTime, useServerData } from "./server-data";
import { BUILD_TIME, getServerSnapshot, getSnapshot, getWriteFailed, subscribe, subscribeWriteFailed } from "./database";

/**
 * Canli veritabani. Admin panelde yapilan degisiklikler aninda yansir.
 * Veri kaynagi veritabaniysa sunucunun verdigi kayit turleri (katalog,
 * sayfaya ozel bayi, stok ve yorum verisi) sunucudan gelir
 * (ServerDataProvider); gerisi tarayicidaki kopyadan okunur.
 */
export function useDatabase(): ZenweldDatabase {
  const local = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const server = useServerData();
  return useMemo(() => (server ? { ...local, ...server } : local), [local, server]);
}

/** Son kayit tarayici deposuna yazilamadiysa true (yonetim paneli uyarisi). */
export function useWriteFailed(): boolean {
  return useSyncExternalStore(subscribeWriteFailed, getWriteFailed, () => false);
}

/* ------------------------------------------------------------------ */
/* Saat — kampanya tarihleri icin                                      */
/* ------------------------------------------------------------------ */

/** Saat bir dakikada bir ilerler; kampanya acik sayfada da zamaninda biter. */
const TICK_MS = 60_000;

let clientNow: Date | null = null;
const clockListeners = new Set<() => void>();
let clockTimer: ReturnType<typeof setInterval> | null = null;

function subscribeClock(listener: () => void): () => void {
  clockListeners.add(listener);
  if (!clockTimer) {
    // Saat bir sure durmus olabilir (dinleyen kalmamisti); hemen guncellenir.
    clientNow = new Date();
    clockTimer = setInterval(() => {
      clientNow = new Date();
      clockListeners.forEach((l) => l());
    }, TICK_MS);
  }
  return () => {
    clockListeners.delete(listener);
    if (clockListeners.size === 0 && clockTimer) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
  };
}

function getClientNow(): Date {
  if (!clientNow) clientNow = new Date();
  return clientNow;
}

/**
 * FIYAT HESABINDA KULLANILACAK "SIMDI"
 *
 * Sayfalar onceden HTML olarak uretilir. Kampanya tarihleri fiyati zamana
 * bagli yaptigi icin, sunucu ciktisi ile tarayicinin ilk cizimi farkli ana
 * gore hesaplanirsa React "hydration" hatasi verir. Bu yuzden:
 *
 *   - sunucuda ve tarayicinin ILK ciziminde sayfanin hazirlandigi an
 *     kullanilir: veritabani modunda sayfa cercevesinin verdigi an
 *     (RenderTimeProvider; sayfa 30 saniyede bir yeniden hazirlanir),
 *     demo modunda ve cercevesiz sayfalarda (panel) derleme ani,
 *   - hemen ardindan tarayicinin gercek saatine gecilir.
 *
 * Sonuc: kampanya yeniden derleme gerektirmeden tam zamaninda baslar
 * ve biter, konsolda hata olusmaz.
 */
export function useNow(): Date {
  const renderedAt = useRenderTime();
  const serverNow = useMemo(() => (renderedAt === null ? BUILD_TIME : new Date(renderedAt)), [renderedAt]);
  return useSyncExternalStore(subscribeClock, getClientNow, () => serverNow);
}
