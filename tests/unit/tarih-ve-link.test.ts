import { afterEach, describe, expect, it } from "vitest";
import { addMonthsToDate, fromDateTimeLocal, parseDigits, round2, slugify, slugifyDraft, toDateTimeLocal, turkeyDateKey } from "@zenweld/utils";

/**
 * "Bugun" ve panelin tarih-saat alanlari Turkiye saatiyle (UTC+3) calisir;
 * tarayicinin saat dilimi sonucu degistirmez (IS-KURALLARI › Tarihler).
 * Link (slug) uretici harfleri isaretlerinden ayirip sadelestirir.
 */

const originalTz = process.env.TZ;
afterEach(() => {
  if (originalTz === undefined) delete process.env.TZ;
  else process.env.TZ = originalTz;
});

describe("Türkiye günü", () => {
  it("UTC 21:00'den sonrası Türkiye'de ertesi gündür", () => {
    expect(turkeyDateKey(new Date("2026-03-14T20:59:00Z"))).toBe("2026-03-14");
    expect(turkeyDateKey(new Date("2026-03-14T21:00:00Z"))).toBe("2026-03-15");
    expect(turkeyDateKey(new Date("2026-03-15T00:30:00+03:00"))).toBe("2026-03-15");
  });

  it("bilgisayarın saat dilimi sonucu değiştirmez", () => {
    const at = new Date("2026-12-31T22:30:00Z");
    for (const tz of ["America/New_York", "Asia/Tokyo", "UTC", "Europe/Istanbul"]) {
      process.env.TZ = tz;
      expect(turkeyDateKey(at)).toBe("2027-01-01");
      expect(toDateTimeLocal(at.toISOString())).toBe("2027-01-01T01:30");
      expect(fromDateTimeLocal("2027-01-01T01:30")).toBe(at.toISOString());
    }
  });

  it("verilmezse bugün", () => {
    expect(turkeyDateKey()).toBe(turkeyDateKey(new Date()));
  });
});

describe("panelin tarih-saat alanı (kampanya, kupon, yayın tarihi)", () => {
  it("kayıt UTC, alan Türkiye saati", () => {
    expect(toDateTimeLocal("2026-08-12T06:00:00.000Z")).toBe("2026-08-12T09:00");
    expect(toDateTimeLocal("2026-08-12T09:00:00+03:00")).toBe("2026-08-12T09:00");
    expect(fromDateTimeLocal("2026-08-12T09:00")).toBe("2026-08-12T06:00:00.000Z");
    expect(fromDateTimeLocal("2026-08-12T09:00:30")).toBe("2026-08-12T06:00:30.000Z");
    expect(fromDateTimeLocal(toDateTimeLocal("2026-11-30T20:59:00.000Z"))).toBe("2026-11-30T20:59:00.000Z");
  });

  it("boş ya da okunamayan değer", () => {
    expect(toDateTimeLocal(undefined)).toBe("");
    expect(toDateTimeLocal("")).toBe("");
    expect(toDateTimeLocal("tarih")).toBe("");
    expect(fromDateTimeLocal("")).toBeUndefined();
    expect(fromDateTimeLocal("2026-13-40T99:00")).toBeUndefined();
  });
});

describe("tarihe ay ekleme", () => {
  it("ay ekler ve çıkarır; gün o ayda varsa değişmez", () => {
    expect(addMonthsToDate("2026-11-25", 24)).toBe("2028-11-25");
    expect(addMonthsToDate("2027-03-01", -12)).toBe("2026-03-01");
    expect(addMonthsToDate("2026-05-15", 6)).toBe("2026-11-15");
    expect(addMonthsToDate("2026-01-31", 0)).toBe("2026-01-31");
    process.env.TZ = "America/Los_Angeles";
    expect(addMonthsToDate("2026-03-08", 12)).toBe("2027-03-08");
  });

  it("gün o ayda yoksa ayın son günü alınır; sonraki aya taşmaz (K-192)", () => {
    expect(addMonthsToDate("2026-08-31", 6)).toBe("2027-02-28");
    expect(addMonthsToDate("2027-01-31", 1)).toBe("2027-02-28");
    // Artık yıl: Şubat 29 gün.
    expect(addMonthsToDate("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonthsToDate("2026-03-31", 6)).toBe("2026-09-30");
    expect(addMonthsToDate("2028-02-29", 12)).toBe("2029-02-28");
    // Yıl geçişi ve 30 çeken ay.
    expect(addMonthsToDate("2026-12-31", 2)).toBe("2027-02-28");
    expect(addMonthsToDate("2026-10-31", 1)).toBe("2026-11-30");
    expect(addMonthsToDate("2026-01-30", 1)).toBe("2026-02-28");
    // Ay sonu olmayan gün ay sonuna çekilmez: 28.02 + 1 ay = 28.03.
    expect(addMonthsToDate("2027-02-28", 1)).toBe("2027-03-28");
  });

  it("ay çıkarınca da gün o ayda yoksa ayın son günü alınır", () => {
    expect(addMonthsToDate("2027-03-31", -1)).toBe("2027-02-28");
    expect(addMonthsToDate("2028-03-31", -1)).toBe("2028-02-29");
    expect(addMonthsToDate("2028-02-29", -12)).toBe("2027-02-28");
    expect(addMonthsToDate("2027-02-28", -12)).toBe("2026-02-28");
    expect(addMonthsToDate("2027-01-31", -2)).toBe("2026-11-30");
  });

  it("okunamayan tarih ya da ay sayısı hata verir (\"NaN-NaN-NaN\" dönmez)", () => {
    expect(() => addMonthsToDate("", 12)).toThrow();
    expect(() => addMonthsToDate("tarih", 12)).toThrow();
    expect(() => addMonthsToDate("2026-03", 12)).toThrow();
    expect(() => addMonthsToDate("2026-03-15", Number.NaN)).toThrow();
  });
});

describe("sayı yardımcıları", () => {
  it("yalnızca rakam: başka yazım NaN", () => {
    expect(parseDigits("42")).toBe(42);
    expect(parseDigits(" 007 ")).toBe(7);
    for (const text of ["", " ", "1e2", "0x10", "1.5", "1,5", "-3", "+3", "12a"]) expect(parseDigits(text), text).toBeNaN();
  });

  it("iki ondalığa (kuruşa) yuvarlama", () => {
    expect(round2(1.005 * 1000)).toBe(1005);
    expect(round2(10.456)).toBe(10.46);
    expect(round2(0.1 + 0.2)).toBe(0.3);
  });
});

describe("link (slug) üretici", () => {
  it("Türkçe harfler sadeleşir", () => {
    expect(slugify("İmatech 2026 Fuarı")).toBe("imatech-2026-fuari");
    expect(slugify("IŞIK ÖĞÜÇ")).toBe("isik-oguc");
  });

  it("şapkalı harfler ve Mac'ten gelen ayrık yazılmış harfler bozulmaz", () => {
    expect(slugify("Hakkâri Kâğıt")).toBe("hakkari-kagit");
    expect(slugify("şema çelik".normalize("NFD"))).toBe("sema-celik");
    expect(slugify("ARC 200 İ".normalize("NFD"))).toBe("arc-200-i");
  });

  it("geri kalan her şey tek tireye döner; baştaki ve sondaki tire atılır", () => {
    expect(slugify("  Zenweld® TIG-200 / Pro  ")).toBe("zenweld-tig-200-pro");
    expect(slugifyDraft("arc-")).toBe("arc-");
    expect(slugifyDraft("-arc 200 ")).toBe("arc-200-");
  });
});
