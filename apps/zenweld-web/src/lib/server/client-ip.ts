import { isIP } from "node:net";
import { warnEnvOnce } from "@zenweld/utils";

/**
 * ZIYARETCININ ADRESI (IP)
 *
 * Sitenin onundeki sunucu (canlida nginx, demoda Vercel) ziyaretcinin
 * adresini X-Forwarded-For basliginin SONUNA ekler. Basligin solundaki
 * degerleri ziyaretci kendisi yazabilir; bu yuzden sondan
 * VEKIL_SUNUCU_SAYISI'nci deger alinir:
 *
 * - Bos (varsayilan) ya da 1: onde tek sunucu (nginx ya da Vercel).
 * - 2: iki katman (or. Cloudflare + nginx). En cok 5.
 * - 0: onde sunucu yok; baslik okunmaz, adres bilinmez.
 * - Gecersiz (or. "iki", "6", "1.5"): null; adres bilinmez ve nedeni
 *   sunucu kaydina bir kez yazilir. Varsayilana (1) donulmez: sayi
 *   yanlissa ziyaretcinin yazdigi deger ya da ondeki sunucunun adresi
 *   ziyaretcinin adresi sanilabilir.
 *
 * Baslikta yeterli deger yoksa (istek ondeki sunuculardan gecmemis) ya da
 * deger gecerli bir adres degilse adres bilinmez (undefined).
 */
export function proxyCount(value = process.env.VEKIL_SUNUCU_SAYISI): number | null {
  const text = value?.trim();
  if (!text) return 1;
  if (/^\d+$/.test(text) && Number(text) <= 5) return Number(text);
  warnEnvOnce(`VEKIL_SUNUCU_SAYISI geçersiz: ${JSON.stringify(value)} (0-5 arası tam sayı olmalı); ziyaretçinin adresi (IP) okunmuyor, adres bilinmiyor sayılır.`);
  return null;
}

export function forwardedClientIp(forwardedFor: string | null | undefined, proxies = proxyCount()): string | undefined {
  if (!forwardedFor || !proxies) return undefined;
  const hops = forwardedFor.split(",").map((part) => part.trim());
  const ip = hops.length >= proxies ? hops[hops.length - proxies] : undefined;
  return ip && isIP(ip) ? ip : undefined;
}
