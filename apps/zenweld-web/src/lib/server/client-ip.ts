import { isIP } from "node:net";

/**
 * ZIYARETCININ ADRESI (IP)
 *
 * Sitenin onundeki sunucu (canlida nginx, demoda Vercel) ziyaretcinin
 * adresini X-Forwarded-For basliginin SONUNA ekler. Basligin solundaki
 * degerleri ziyaretci kendisi yazabilir; bu yuzden sondan
 * VEKIL_SUNUCU_SAYISI'nci deger alinir:
 *
 * - 1 (varsayilan): onde tek sunucu (nginx ya da Vercel).
 * - 2: iki katman (or. Cloudflare + nginx).
 * - 0: onde sunucu yok; baslik okunmaz, adres bilinmez.
 *
 * Baslikta yeterli deger yoksa (istek ondeki sunuculardan gecmemis) ya da
 * deger gecerli bir adres degilse adres bilinmez (undefined).
 */
export function proxyCount(value = process.env.VEKIL_SUNUCU_SAYISI): number {
  const count = Number(value ?? "");
  return value?.trim() && Number.isInteger(count) && count >= 0 && count <= 5 ? count : 1;
}

export function forwardedClientIp(forwardedFor: string | null | undefined, proxies = proxyCount()): string | undefined {
  if (!forwardedFor || proxies === 0) return undefined;
  const hops = forwardedFor.split(",").map((part) => part.trim());
  const ip = hops.length >= proxies ? hops[hops.length - proxies] : undefined;
  return ip && isIP(ip) ? ip : undefined;
}
