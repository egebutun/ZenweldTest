"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * TARAYICI DEPOSUNDAKI LISTE (sepet ve teklif listesi ortak; ek not 7.14)
 *
 * - Sayfa acilinca depodan okunur (read: denetleyerek okur, bozuk kayit
 *   bos liste olur; lib/stored-lines.ts). Depo kapaliysa liste bos baslar.
 * - Baska sekmede degisen liste buraya da alinir; yoksa bu sekmenin bir
 *   sonraki degisikligi oradaki eklemeyi silerdi.
 * - Her degisiklik en guncel listeye uygulanir ve depoya yazilir; ayni anda
 *   gelen iki degisiklik birbirini ezmez. Depoya yazilamazsa (dolu, kapali)
 *   liste bu sekmede yine degisir.
 * - ready: depo okundu mu (liste once bos gorunup sonra dolmasin diye).
 *
 * read sayfa boyunca ayni kalmali (modul duzeyinde tanimli fonksiyon).
 */
export function useStoredList<T>(key: string, read: (raw: string | null) => T[]) {
  const [items, setItems] = useState<T[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setItems(read(window.localStorage.getItem(key)));
    } catch {
      /* depo kapali: liste bos baslar */
    }
    setReady(true);
    const onStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) setItems(read(event.newValue));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key, read]);

  const update = useCallback(
    (next: (prev: T[]) => T[]) =>
      setItems((prev) => {
        const value = next(prev);
        try {
          window.localStorage.setItem(key, JSON.stringify(value));
        } catch {
          /* yok say */
        }
        return value;
      }),
    [key],
  );

  return { items, update, ready };
}
