import { describe, expect, it } from "vitest";
import { createSeedDatabase, installationDraftError, isValidPrice, kmPriceError, operationDraftError, parsePrice } from "@zenweld/data";

/** SERVIS FIYAT LISTELERI (docs/IS-KURALLARI.md › 31; KARARLAR K-146, K-150) */

describe("tutar", () => {
  it("Türkçe yazım okunur: binlik nokta, ondalık virgül; ₺ ve boşluk önemsiz", () => {
    expect(parsePrice("1.250,50")).toBe(1250.5);
    expect(parsePrice("1250,5 ₺")).toBe(1250.5);
    expect(parsePrice("1250.5")).toBe(1250.5);
    expect(parsePrice("750")).toBe(750);
    expect(parsePrice("2.750")).toBe(2750);
    expect(parsePrice("1.000.000")).toBe(1000000);
    expect(parsePrice("12.5")).toBe(12.5);
    expect(parsePrice("")).toBeNaN();
    expect(parsePrice("on beş")).toBeNaN();
  });

  it("geçerli tutar: 0 ya da daha büyük, en çok iki kuruş hanesi", () => {
    expect(isValidPrice(0)).toBe(true);
    expect(isValidPrice(1250.5)).toBe(true);
    expect(isValidPrice(12.345)).toBe(false);
    expect(isValidPrice(-1)).toBe(false);
    expect(isValidPrice(Number.NaN)).toBe(false);
  });
});

describe("işçilik, kurulum, km", () => {
  const others = [{ name: "Arıza Tespiti" }];

  it("işlem: ad zorunlu, aynı ad (büyük/küçük harf farkıyla) iki kez olmaz, fiyatlar geçerli", () => {
    expect(operationDraftError({ name: "Kart değişimi", customerPrice: 1500, servicePay: 1200 }, others)).toBeNull();
    expect(operationDraftError({ name: " ", customerPrice: 1, servicePay: 1 }, others)).toBe("İşlemin adını yazın.");
    expect(operationDraftError({ name: "arıza tespiti", customerPrice: 1, servicePay: 1 }, others)).toBe("Bu adla bir işlem var.");
    expect(operationDraftError({ name: "Bakım", customerPrice: -5, servicePay: 1 }, others)).toMatch(/Fiyatlar/);
    expect(operationDraftError({ name: "Bakım", customerPrice: 5, servicePay: Number.NaN }, others)).toMatch(/Fiyatlar/);
  });

  it("kurulum ve km: geçerli tutar", () => {
    expect(installationDraftError({ customerPrice: 2000, servicePay: 1600 })).toBeNull();
    expect(installationDraftError({ customerPrice: "2000", servicePay: 1600 })).toMatch(/Fiyatlar/);
    expect(kmPriceError(15)).toBeNull();
    expect(kmPriceError(-1)).toMatch(/Fiyatlar/);
  });

  it("örnek veri: 4 işlem, her makineye kurulum fiyatı, km 15 ₺", () => {
    const db = createSeedDatabase();
    const machines = db.products.filter((p) => p.section === "ekipmanlar");
    expect(db.servicePrices.operations.map((o) => o.name)).toEqual(["Arıza tespiti", "Kart değişimi işçiliği", "Periyodik bakım", "Kullanım eğitimi"]);
    expect(db.servicePrices.operations.every((o) => o.active && o.servicePay < o.customerPrice)).toBe(true);
    expect(db.servicePrices.installations).toHaveLength(machines.length);
    expect(db.servicePrices.kmPrice).toBe(15);
  });
});
