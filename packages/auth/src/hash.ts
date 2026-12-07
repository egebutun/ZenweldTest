import { demoHash } from "@zenweld/data";

/**
 * DEMO MODUNUN SIFRE DENETIMI
 *
 * Demo modunda hesaplar tarayicidadir; ozet @zenweld/data › demo-hash.ts
 * (ornek veri de ayni ozeti kullanir). Gercek guvenlik degildir.
 * Veritabani modunda sifreler sunucuda argon2id ile ozetlenir ve denetlenir
 * (server/password.ts).
 */
export { demoHash };

export function verifyPassword(plain: string, hash: string): boolean {
  return demoHash(plain) === hash;
}
