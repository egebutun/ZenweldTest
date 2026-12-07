import { randomBytes } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";

/**
 * SIFRE OZETI (yalnizca sunucu; KARARLAR K-94, docs/SUNUCU.md › 7 ›
 * Sifre ve oturum)
 *
 * Sifreler argon2id ile ozetlenir (kutuphanenin varsayilani: 19 MB bellek,
 * 2 tur, 1 is parcacigi; guncel guvenlik onerisi). Ozet tuz ve ayarlari
 * icinde tasir; ayarlar ileride arttirilirsa eski ozetler yine dogrulanir.
 *
 * Demo modunun basit ozeti ("zw1$...") burada kabul edilmez: ornek veri
 * veritabanina guclu ozetle yuklenir (packages/db › seed.ts).
 */

export function hashPassword(plain: string): Promise<string> {
  return hash(plain);
}

export async function checkPassword(plain: string, stored: string): Promise<boolean> {
  try {
    return await verify(stored, plain);
  } catch {
    // Bozuk ya da taninmayan ozet (demo ozeti dahil): giris yapilamaz.
    return false;
  }
}

let dummyHash: Promise<string> | undefined;

/**
 * Hesap yokken (ya da bu bolume ait degilken) de ayni agirlikta bir sifre
 * denetimi: sabit bir sahte ozete karsi dogrulama yapilir, sonucu
 * kullanilmaz. Boylece yanit suresi hesap varken ve yokken ayni olur;
 * bir e-postanin uye olup olmadigi sureden anlasilmaz (kod incelemesi 2.2).
 */
export async function checkPasswordWithoutAccount(plain: string): Promise<void> {
  dummyHash ??= hashPassword(randomBytes(16).toString("hex"));
  try {
    await verify(await dummyHash, plain);
  } catch {
    /* sonuc kullanilmaz */
  }
}
