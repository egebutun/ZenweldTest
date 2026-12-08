import { describe, expect, it } from "vitest";
import { isValidEmail } from "@zenweld/data";

/*
 * E-posta adresinin bicimi (packages/data › email-address.ts; ek not 9.2):
 * site formlari, panel, sunucu, uyelik ve yonetici:olustur ayni kurali kullanir.
 */
describe("e-posta adresinin biçimi", () => {
  it("boşluksuz, tek @ ve @'den sonra nokta olan adres geçerli", () => {
    for (const email of ["a@ornek.com", "ad.soyad+etiket@alt.ornek.com.tr", "İŞ@örnek.com"]) {
      expect(isValidEmail(email), email).toBe(true);
    }
  });

  it("boş, boşluklu, @'siz, iki @'li ya da noktasız adres geçersiz", () => {
    for (const email of ["", "ornek.com", "a@ornek", "a @ornek.com", "a@ornek .com", "a@@ornek.com", "a@b@ornek.com", " a@ornek.com", "a@ornek.com\n"]) {
      expect(isValidEmail(email), JSON.stringify(email)).toBe(false);
    }
  });
});
