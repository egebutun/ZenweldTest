/**
 * Girisden ya da kayittan sonra gidilecek adres yalnizca site iciyse kullanilir:
 * "/giris?next=https://sahte-site" ile gelen ziyaretci baska siteye gitmesin.
 * Adres tarayicinin kendi kuraliyla cozulur; "/\t/sahte-site" gibi gorunmez
 * karakterli hileler de yakalanir.
 */
export function siteInternal(next: string | null): string | null {
  if (!next) return null;
  try {
    const url = new URL(next, window.location.origin);
    return url.origin === window.location.origin ? url.pathname + url.search + url.hash : null;
  } catch {
    return null;
  }
}

/** Giris ve kayit sayfalarinin birbirine gectiginde "next"i tasimasi icin ek: "?next=/odeme" ya da bos. */
export function nextQuery(next: string | null): string {
  return next ? `?next=${encodeURIComponent(next)}` : "";
}
