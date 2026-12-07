import { describe, expect, it } from "vitest";
import {
  EVENT_WEBSITE_INVALID,
  PRODUCT_MANUAL_INVALID,
  coordinatesError,
  dealerDraftError,
  eventDraftError,
  parseCoordinates,
  productManualError,
  productNumbersError,
  tidyProductLists,
} from "@zenweld/data";

/*
 * PANELIN SAYI ALANLARI (kod incelemesi 7.7, 4.12; docs/IS-KURALLARI.md ›
 * Panel): urunun fiyati, KDV'si ve garantisi, bayinin konumu iki modda ve
 * sunucuda ayni kuralla denetlenir. Bos kutu 0 sayilmaz (panel NaN yazar);
 * hata metni alanin adini soyler.
 */

describe("Ürünün fiyatı, KDV'si ve garantisi", () => {
  const ok = { priceExVat: 1000, vatRate: 20, warrantyMonths: 24 };

  it("geçerli değerler; 0 fiyat ve 0 KDV kabul edilir", () => {
    expect(productNumbersError(ok)).toBeNull();
    expect(productNumbersError({ ...ok, priceExVat: 0, vatRate: 0, warrantyMonths: 0 })).toBeNull();
    expect(productNumbersError({ ...ok, priceExVat: 1250.5 })).toBeNull();
  });

  it("boş kutu 0 sayılmaz: alanın adıyla uyarı", () => {
    expect(productNumbersError({ ...ok, priceExVat: Number.NaN })).toBe("Normal fiyatı (KDV hariç, ₺) yazın.");
    expect(productNumbersError({ ...ok, vatRate: Number.NaN })).toBe("KDV oranını (%) yazın (ör. 20).");
    expect(productNumbersError({ ...ok, warrantyMonths: Number.NaN })).toBe("Garanti süresini (ay) yazın (ör. 24).");
  });

  it("eksi fiyat, 100'den büyük KDV, kesirli ya da eksi garanti kabul edilmez", () => {
    expect(productNumbersError({ ...ok, priceExVat: -1 })).toMatch(/^Normal fiyat/);
    expect(productNumbersError({ ...ok, priceExVat: 1e10 })).toMatch(/^Normal fiyat/);
    expect(productNumbersError({ ...ok, vatRate: 150 })).toBe("KDV (%) 0 ile 100 arasında olmalı.");
    expect(productNumbersError({ ...ok, vatRate: -5 })).toBe("KDV (%) 0 ile 100 arasında olmalı.");
    expect(productNumbersError({ ...ok, warrantyMonths: 12.5 })).toMatch(/^Garanti \(ay\)/);
    expect(productNumbersError({ ...ok, warrantyMonths: -12 })).toMatch(/^Garanti \(ay\)/);
  });
});

describe("Bayinin konumu", () => {
  const dealer = { name: "Bayi", city: "İstanbul", badges: ["yetkili-satici" as const], lat: 41.0082, lng: 28.9784 };

  it("enlem -90..90, boylam -180..180; boş kutu 0 sayılmaz", () => {
    expect(coordinatesError(41.0082, 28.9784)).toBeNull();
    expect(coordinatesError(-90, 180)).toBeNull();
    expect(coordinatesError(95, 28)).toBe("Enlem (lat) -90 ile 90 arasında olmalı.");
    expect(coordinatesError(41, -181)).toBe("Boylam (lng) -180 ile 180 arasında olmalı.");
    expect(coordinatesError(Number.NaN, 28)).toBe("Enlemi (lat) yazın (ör. 41.0082).");
    expect(coordinatesError(41, Number.NaN)).toBe("Boylamı (lng) yazın (ör. 28.9784).");
  });

  it("bayi kaydının denetimi konumu da kapsar (panel ve sunucu aynı işlev)", () => {
    expect(dealerDraftError(dealer)).toBeNull();
    expect(dealerDraftError({ ...dealer, lat: 95 })).toBe("Enlem (lat) -90 ile 90 arasında olmalı.");
  });

  it("Google Maps'ten kopyalanan 'enlem, boylam' ikiye ayrılır", () => {
    expect(parseCoordinates("41.0082, 28.9784")).toEqual({ lat: 41.0082, lng: 28.9784 });
    expect(parseCoordinates(" (39.9334,32.8597) ")).toEqual({ lat: 39.9334, lng: 32.8597 });
    expect(parseCoordinates("-33.86 151.21")).toEqual({ lat: -33.86, lng: 151.21 });
    expect(parseCoordinates("41.0082")).toBeNull();
    expect(parseCoordinates("Kadıköy, İstanbul")).toBeNull();
  });
});

/* Panel formlarinin liste ve adres alanlari (kod incelemesi 7.12, 7.13) */
describe("ürün ve etkinlik formu: boş satır ve adresler", () => {
  it("boş bırakılan öne çıkan özellik, kutu içeriği ve teknik özellik satırı kaydedilmez", () => {
    expect(
      tidyProductLists({
        highlights: ["  Hafif gövde ", "", "   "],
        inTheBox: ["1 x Torç", " "],
        specs: [
          { label: " Güç ", value: " 5 kW " },
          { label: " ", value: "" },
          { label: "Ağırlık", value: "" },
        ],
      }),
    ).toEqual({
      highlights: ["Hafif gövde"],
      inTheBox: ["1 x Torç"],
      specs: [
        { label: "Güç", value: "5 kW" },
        { label: "Ağırlık", value: "" },
      ],
    });
  });

  it("kullanım kılavuzu: https://, site içi adres ya da örnek ürünlerin '#' yer tutucusu (K-73); şemasız adres olmaz", () => {
    for (const manualUrl of [undefined, "", " ", "#", "https://zenweld.com/kilavuz.pdf", "/belgeler/kilavuz"]) {
      expect(productManualError({ manualUrl })).toBeNull();
    }
    for (const manualUrl of ["www.zenweld.com/kilavuz.pdf", "kilavuz.pdf", "http://zenweld.com/k.pdf", "//baska.site/k.pdf"]) {
      expect(productManualError({ manualUrl })).toBe(PRODUCT_MANUAL_INVALID);
    }
  });

  it("etkinlik web sitesi https:// ile başlar ya da boş kalır", () => {
    const event = { title: "Fuar", startDate: "2026-12-10", endDate: "2026-12-12" };
    expect(eventDraftError(event)).toBeNull();
    expect(eventDraftError({ ...event, websiteUrl: " https://fuar.com " })).toBeNull();
    expect(eventDraftError({ ...event, websiteUrl: "www.fuar.com" })).toBe(EVENT_WEBSITE_INVALID);
  });
});
