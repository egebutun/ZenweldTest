import { describe, expect, it } from "vitest";
import { isValidBusinessTaxNumber, isValidSellerTaxNumber, isValidTaxNumber, isValidTcKimlikNo, isValidVkn } from "@zenweld/data";

/*
 * VERGI KIMLIK NUMARASI (VKN) SAGLAMASI (packages/data/src/payment.ts;
 * kod incelemesi 4.1; IS-KURALLARI). Son hane ilk 9 haneden hesaplanir;
 * bir hane yanlis yazilinca tutmaz. Kurumsal fatura (odeme), garanti
 * kaydindaki satici ve paneldeki bayi bu kurali kullanir.
 */

// Gercek, herkese acik ornek VKN'ler (saglamasi tutan).
const REAL = ["3973535717", "2037637860", "2823097943", "2012460224"];

describe("VKN sağlaması", () => {
  it("gerçek VKN'ler geçer; herhangi bir hanesi değişince geçmez", () => {
    for (const vkn of REAL) {
      expect(isValidVkn(vkn)).toBe(true);
      for (let i = 0; i < 10; i++) {
        const wrong = vkn.slice(0, i) + String((Number(vkn[i]) + 1) % 10) + vkn.slice(i + 1);
        expect(isValidVkn(wrong), `${vkn} → ${wrong}`).toBe(false);
      }
    }
  });

  it("10 rakam olmayan ya da uydurma numara geçmez", () => {
    for (const value of ["", "123", "39000000AB", "39000000155", "0000000000", "1111111111"]) expect(isValidVkn(value)).toBe(false);
  });

  it("kurumsal fatura VKN ister; satıcı ve bayi VKN ya da şahıs firmasında T.C. kimlik no", () => {
    expect(isValidTaxNumber("3973535717")).toBe(true);
    expect(isValidTaxNumber("10000000146")).toBe(false);
    for (const check of [isValidBusinessTaxNumber, isValidSellerTaxNumber]) {
      expect(check("3973535717")).toBe(true);
      expect(check("10000000146")).toBe(true);
      expect(check("10000000147")).toBe(false);
      expect(check("3973535718")).toBe(false);
    }
  });
});

/* T.C. kimlik numarasi: 11 hane, ilk hane 0 olamaz; 10. ve 11. hane ilk hanelerden hesaplanir (kod incelemesi 11.3). */
describe("T.C. kimlik no sağlaması", () => {
  // Saglamasi tutan ornek numaralar (gercek kisiye ait degil).
  const VALID = ["10000000146", "12345678950"];

  it("sağlaması tutan numara geçer; herhangi bir hanesi değişince geçmez (10. ve 11. hane dahil)", () => {
    for (const tc of VALID) {
      expect(isValidTcKimlikNo(tc)).toBe(true);
      for (let i = 0; i < 11; i++) {
        const wrong = tc.slice(0, i) + String((Number(tc[i]) + 1) % 10) + tc.slice(i + 1);
        expect(isValidTcKimlikNo(wrong), `${tc} → ${wrong}`).toBe(false);
      }
    }
  });

  it("10. hanesi yanlış numara, 11. hanesi ona göre düzeltilse de geçmez", () => {
    // 10000000146 → 10. hane 4 yerine 5, 11. hane toplamı tutsun diye 7.
    expect(isValidTcKimlikNo("10000000157")).toBe(false);
  });

  it("11 haneli olmayan ya da 0 ile başlayan numara geçmez", () => {
    for (const value of ["", "1000000014", "100000001460", "1000000014A", "01234567890"]) expect(isValidTcKimlikNo(value)).toBe(false);
  });
});
