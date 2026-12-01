/**
 * SERVIS TALEBI DURUM SORGUSU: YANLIS DENEME SINIRI (KARARLAR K-134)
 *
 * Uye olmayan musteri talebini talep no ve telefonunun son 4 hanesiyle
 * sorgular. Ayni adresten 15 dakikada 10 yanlis denemeden sonra sorgu 15
 * dakika kapanir (talep numarasi ve 4 hane tahmin edilmesin). Sayac bu
 * sunucunun belleginde tutulur; birden cok sunucu calisirsa her biri ayri
 * sayar (canlidan once web sunucusunun istek siniri da acilacak:
 * docs/SUNUCU.md › 9).
 */

const WINDOW_MS = 15 * 60_000;
const LIMIT = 10;
const failures = new Map<string, { count: number; since: number }>();

export function statusQueryBlocked(ip: string, now = Date.now()): boolean {
  const entry = failures.get(ip);
  if (!entry) return false;
  if (now - entry.since > WINDOW_MS) {
    failures.delete(ip);
    return false;
  }
  return entry.count >= LIMIT;
}

export function statusQueryFailed(ip: string, now = Date.now()): void {
  const entry = failures.get(ip);
  if (!entry || now - entry.since > WINDOW_MS) failures.set(ip, { count: 1, since: now });
  else entry.count += 1;
  // Bellek buyumesin: suresi dolanlar temizlenir.
  if (failures.size > 5_000) for (const [key, value] of failures) if (now - value.since > WINDOW_MS) failures.delete(key);
}
