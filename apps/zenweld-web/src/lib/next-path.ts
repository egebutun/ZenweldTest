/**
 * GIRISTEN VE UYELIKTEN SONRA DONULECEK ADRES (?next=)
 *
 * Adres yalnizca site iciyse kullanilir: "/giris?next=https://sahte-site"
 * ile gelen ziyaretci baska siteye gitmesin. Adres tarayicinin kendi
 * kuraliyla cozulur; "/\t/sahte-site" gibi gorunmez karakterli hileler de
 * yakalanir. Yalnizca tarayicida cagrilir (giris ve uyelik formlari).
 */
export function siteInternal(next: string | null): string | null {
  if (!next || typeof window === "undefined") return null;
  try {
    const url = new URL(next, window.location.origin);
    return url.origin === window.location.origin ? url.pathname + url.search + url.hash : null;
  } catch {
    return null;
  }
}

/** Giris ile Uye Ol arasinda gecerken donulecek adres korunur (kod incelemesi 8.10). */
export function withNext(href: string, next: string | null): string {
  const target = siteInternal(next);
  return target ? `${href}?next=${encodeURIComponent(target)}` : href;
}
