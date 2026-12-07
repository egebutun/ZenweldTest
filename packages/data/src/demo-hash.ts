/**
 * DEMO MODUNUN SIFRE OZETI
 *
 * Demo modunda hesaplar tarayicidadir ve bu basit ozetle saklanir; gercek
 * bir sifre guvenligi saglamaz (demo modunda giris zaten gercek guvenlik
 * degildir). Veritabani modunda sifreler sunucuda argon2id ile ozetlenir
 * (packages/auth/src/server/password.ts); bu ozetle giris yapilamaz.
 * Ornek verinin hesaplari da bu ozetle yazilir; veritabanina yuklenirken
 * guclu ozete cevrilir (packages/db › seed.ts).
 */
export function demoHash(input: string): string {
  let h1 = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h1 ^= input.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193) >>> 0;
  }
  let h2 = 0x0;
  for (let i = input.length - 1; i >= 0; i--) {
    h2 ^= input.charCodeAt(i);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `zw1$${h1.toString(16)}${h2.toString(16)}`;
}
