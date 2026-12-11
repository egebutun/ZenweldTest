import { describe, expect, it } from "vitest";
import {
  SERVICE_ACCOUNT_ERRORS,
  categoryFiltersError,
  createSeedDatabase,
  eventDraftError,
  isValidPostalCode,
  optionDefinitionError,
  parseNumber,
  retailerDraftError,
  salesRepDraftError,
  serviceAccountDraftError,
  type OptionDefinition,
} from "@zenweld/data";

/*
 * PANEL KAYIT KURALLARI (docs/IS-KURALLARI.md › Panel; demo, veritabani modu
 * ve sunucu ayni kural): Secenek Tanimlari, kategori filtreleri, online
 * satici, satis temsilcisi, etkinlik ve servis hesabinin konumu. Ornek veri
 * de ayni kurallara uyar (panelde acilip kaydedilince hata vermez).
 */

const seed = createSeedDatabase();

describe("Seçenek Tanımları", () => {
  const def = (patch: Partial<OptionDefinition> = {}): OptionDefinition => ({
    id: "hortum",
    name: "Hortum Uzunluğu",
    values: [
      { id: "3m", label: "3 m" },
      { id: "5m", label: "5 m" },
    ],
    ...patch,
  });

  it("ad zorunlu ve tekil (büyük/küçük harf ve Türkçe İ önemsiz); en az bir değer", () => {
    expect(optionDefinitionError(def(), [def()])).toBeNull();
    expect(optionDefinitionError(def({ name: " " }), [])).toBe("Seçenek adı zorunludur.");
    expect(optionDefinitionError(def({ id: "yeni", name: "HORTUM UZUNLUĞU" }), [def()])).toBe('"HORTUM UZUNLUĞU" adında bir seçenek zaten var.');
    expect(optionDefinitionError(def({ id: "yeni", name: "İp" }), [def({ name: "ip" })])).toBe('"İp" adında bir seçenek zaten var.');
    expect(optionDefinitionError(def({ values: [] }), [])).toBe("En az bir değer ekleyin.");
  });

  it("değerler boş ve tekrarlı olamaz", () => {
    expect(optionDefinitionError(def({ values: [{ id: "a", label: " " }] }), [])).toBe("Boş değer var.");
    expect(optionDefinitionError(def({ values: [{ id: "a", label: "3 m" }, { id: "b", label: " 3 M " }] }), [])).toBe('"3 M" iki kez yazılmış.');
  });

  it("örnek verideki tanımlar kurala uyar", () => {
    expect(seed.optionDefinitions.length).toBeGreaterThan(0);
    for (const o of seed.optionDefinitions) expect([o.id, optionDefinitionError(o, seed.optionDefinitions)]).toEqual([o.id, null]);
  });
});

describe("Kategori filtreleri", () => {
  const filter = (name: string, ...labels: string[]) => ({ id: name, name, values: labels.map((label) => ({ id: label, label })) });

  it("filtre adı boş ve tekrarlı olamaz; değerleri de", () => {
    expect(categoryFiltersError([])).toBeNull();
    expect(categoryFiltersError([filter("Akım", "200 A", "300 A"), filter("Faz", "Monofaze")])).toBeNull();
    expect(categoryFiltersError([filter(" ", "x")])).toBe("Adı boş bir filtre var.");
    expect(categoryFiltersError([filter("Akım", "200 A"), filter("AKIM", "300 A")])).toBe('"AKIM" filtresi iki kez yazılmış.');
    expect(categoryFiltersError([filter("Akım", "200 A", " ")])).toBe('"Akım" filtresinde boş değer var.');
    expect(categoryFiltersError([filter("Akım", "200 A", "200 a")])).toBe('"Akım" filtresinde "200 a" iki kez yazılmış.');
  });

  it("örnek verideki kategorilerin filtreleri kurala uyar", () => {
    const withFilters = seed.categories.filter((c) => c.filters?.length);
    expect(withFilters.length).toBeGreaterThan(0);
    for (const c of withFilters) expect([c.slug, categoryFiltersError(c.filters ?? [])]).toEqual([c.slug, null]);
  });
});

describe("Online satıcı ve satış temsilcisi", () => {
  const rep = { name: "Ad Soyad", region: "Marmara", phone: "+90 532 000 00 00", email: "ad@zenweld.com" };

  it("online satıcıda ad ve site adresi zorunlu", () => {
    expect(retailerDraftError({ name: "Satıcı", websiteUrl: "https://satici.com" })).toBeNull();
    expect(retailerDraftError({ name: " ", websiteUrl: "https://satici.com" })).toBe("Satıcı adı ve site adresi zorunludur.");
    expect(retailerDraftError({ name: "Satıcı", websiteUrl: " " })).toBe("Satıcı adı ve site adresi zorunludur.");
  });

  it("temsilcide ad, bölge, telefon (en az 10 rakam) ve geçerli e-posta zorunlu", () => {
    expect(salesRepDraftError(rep)).toBeNull();
    for (const key of ["name", "region", "phone", "email"] as const) {
      expect(salesRepDraftError({ ...rep, [key]: " " }), key).toBe("Ad soyad, bölge / görev, telefon ve e-posta zorunludur.");
    }
    expect(salesRepDraftError({ ...rep, email: "ad@zenweld" })).toBe("E-posta adresi geçersiz görünüyor.");
    expect(salesRepDraftError({ ...rep, phone: "0532 000 00" })).toBe("Telefon numarası eksik görünüyor (ör. +90 532 000 00 00).");
  });

  it("örnek verideki satıcılar, temsilciler ve etkinlikler kurala uyar", () => {
    expect([seed.retailers.length, seed.salesReps.length, seed.events.length].every((n) => n > 0)).toBe(true);
    for (const r of seed.retailers) expect([r.id, retailerDraftError(r)]).toEqual([r.id, null]);
    for (const s of seed.salesReps) expect([s.id, salesRepDraftError(s)]).toEqual([s.id, null]);
    for (const e of seed.events) expect([e.id, eventDraftError(e)]).toEqual([e.id, null]);
  });

  it("etkinliğin bitişi başlangıçtan önce olamaz; ad zorunlu", () => {
    const event = { title: "Fuar", startDate: "2026-12-10", endDate: "2026-12-12" };
    expect(eventDraftError({ ...event, endDate: "2026-12-10" })).toBeNull();
    expect(eventDraftError({ ...event, endDate: "2026-12-09" })).toBe("Bitiş tarihi başlangıç tarihinden önce olamaz.");
    expect(eventDraftError({ ...event, title: " " })).toBe("Etkinlik adı zorunludur.");
  });
});

describe("Servis hesabının konumu (merkez servis; K-143)", () => {
  const draft = { username: "merkez2", kind: "center" as const, contactName: "Ad", email: "a@zenweld.com", status: "active" as const };
  const error = (lat?: number, lng?: number) => serviceAccountDraftError({ ...draft, lat, lng }, { usernameTaken: false });

  it("enlem -90..90, boylam -180..180; ikisi birlikte girilir ya da ikisi de boş kalır", () => {
    expect(error()).toBeNull();
    expect(error(41.07, 28.79)).toBeNull();
    expect(error(-90, 180)).toBeNull();
    for (const [lat, lng] of [[41.07, undefined], [undefined, 28.79], [90.1, 28], [41, -180.5], [Number.NaN, 28], [41, Number.POSITIVE_INFINITY]]) {
      expect(error(lat, lng), `${lat}, ${lng}`).toBe(SERVICE_ACCOUNT_ERRORS.location);
    }
  });

  it("örnek verideki servis hesapları kurala uyar", () => {
    for (const a of seed.serviceAccounts) {
      const dealer = seed.dealers.find((d) => d.id === a.dealerId);
      const taken = seed.serviceAccounts.some((o) => o.id !== a.id && o.username === a.username);
      expect([a.username, serviceAccountDraftError(a, { usernameTaken: taken, dealer })]).toEqual([a.username, null]);
    }
  });
});

describe("Küçük okuma kuralları", () => {
  it("posta kodu 5 rakam", () => {
    expect(isValidPostalCode("34000")).toBe(true);
    for (const value of ["", "3400", "340000", "34 00", "3400a", " 34000"]) expect(isValidPostalCode(value), value).toBe(false);
  });

  it("stok dosyasında noktadan sonra 3 rakam binliktir: 12.500 → 12500; 12.5 ondalık", () => {
    expect(parseNumber("12.500")).toBe(12500);
    expect(parseNumber("1.234.567")).toBe(1234567);
    expect(parseNumber("12.5")).toBe(12.5);
    expect(parseNumber("12,500")).toBe(12.5);
  });

  it("0 ile başlayan sayıda binlik ayıracı olmaz: 0.500 → 0,5 (500 değil)", () => {
    for (const value of ["0.500", "0,500", "00.500", ".500", "0.500 TL", "₺ 0.500"]) expect(parseNumber(value), value).toBe(0.5);
    expect(parseNumber("-0.500")).toBe(-0.5);
    expect(parseNumber("0.001")).toBe(0.001);
    expect(parseNumber("012.500")).toBe(12.5);
    // Degismeyenler: 0 olmayan rakamla baslayan sayida noktadan sonra 3 rakam binliktir.
    expect([parseNumber("0.5"), parseNumber("0.50"), parseNumber("0.5000"), parseNumber("1.500"), parseNumber("-1.500"), parseNumber("1.234,50"), parseNumber("1,234.50")]).toEqual([
      0.5, 0.5, 0.5, 1500, -1500, 1234.5, 1234.5,
    ]);
    // Iki ayiracli ya da cok noktali yazim 0 ile baslarsa okunamaz.
    for (const value of ["0.500.000", "0.500,25", "0,500.25", "-0.500,25"]) expect(parseNumber(value), value).toBeNull();
  });
});
