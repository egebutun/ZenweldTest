/**
 * ORNEK HESAPLARIN SIFRELERI
 *
 * Ornek uyelerin ve teknik servis hesaplarinin sifresi (belgelerde yalnizca
 * README.md › Demo Hesaplar'da yazar). Demo modunda tarayicida demo
 * ozetiyle (demo-hash.ts), veritabani modunda ornek veri yuklenirken
 * argon2id ile ozetlenir (packages/db › seed.ts). Canli ve deneme
 * veritabanina hesap yuklenmez (KARARLAR K-91).
 */
export const SAMPLE_PASSWORDS = {
  admin: "admin123",
  member: "demo123",
  service: "servis123",
} as const;
