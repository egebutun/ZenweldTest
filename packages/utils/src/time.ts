/**
 * TURKIYE GUNU VE TARIH SIRALAMASI
 *
 * "Bugun" ve tarih-saat alanlari Turkiye saatiyle hesaplanir (UTC+3;
 * Turkiye 2016'dan beri yaz saatine gecmiyor). Tarayicinin saat dilimi
 * kullanilmaz: yurt disindaki ya da saati yanlis bir bilgisayar ekranda
 * kayittan farkli gun gostermesin.
 *
 * Kayit tarihleri farkli bicimlerde gelebilir: ornek veride Turkiye saatiyle
 * ("2026-11-13T00:33:00+03:00"), tarayicida ve veritabaninda UTC
 * ("2026-11-12T21:38:12.000Z"). Metin olarak karsilastirilinca ayni gunun
 * kayitlari yanlis siralanir (yeni bir kayit eski bir kaydin altina duser);
 * bu yuzden tarihler zamana cevrilerek karsilastirilir.
 */

/** Turkiye saatinin UTC'den farki (ms). */
export const TURKEY_OFFSET_MS = 3 * 60 * 60 * 1000;

/** Anin Turkiye gunu (YYYY-AA-GG); verilmezse bugun. */
export function turkeyDateKey(at: Date = new Date()): string {
  return new Date(at.getTime() + TURKEY_OFFSET_MS).toISOString().slice(0, 10);
}

/** Tarihin zamani (ms); okunamazsa NaN. */
const timeOf = (iso: string) => Date.parse(iso);

/** sort() icin: yeni tarih once. Okunamayan tarihler metin olarak karsilastirilir. */
export function newestFirst(a: string, b: string): number {
  const diff = timeOf(b) - timeOf(a);
  return Number.isNaN(diff) ? b.localeCompare(a) : diff;
}
