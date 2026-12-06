import { describe, expect, it } from "vitest";
import { isValidBusinessTaxNumber, isValidSellerTaxNumber, isValidTaxNumber, isValidVkn } from "@zenweld/data";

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
