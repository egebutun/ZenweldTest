import { describe, expect, it } from "vitest";
import {
  ABOUT_LIMITS,
  TITLE_REQUIRED,
  aboutDraftError,
  createSeedDatabase,
  defaultSettings,
  documentAddressError,
  documentFileFromAddress,
  documentPageError,
  emptyAboutContent,
  isDocumentAddress,
  isSiteLink,
  legalDraftError,
  richTextStyleError,
} from "@zenweld/data";

/* docs/IS-KURALLARI.md › 22. Panelde kayıt düzenleme (Yasal Metinler, Belgeler, Görünüm) */

describe("yasal metin ve belge sayfası", () => {
  it("başlık zorunlu; yasal metinde metin de zorunlu", () => {
    expect(legalDraftError({ title: " ", body: "Metin" })).toBe(TITLE_REQUIRED);
    expect(legalDraftError({ title: "KVKK", body: " " })).toBe("Metin zorunludur.");
    expect(legalDraftError({ title: "KVKK", body: "Metin" })).toBeNull();
    expect(documentPageError({ title: "" })).toBe(TITLE_REQUIRED);
    expect(documentPageError({ title: "MSDS" })).toBeNull();
  });
});

describe("belge adresi (veritabanı modu, KARARLAR K-104)", () => {
  it("https://, http:// ya da / ile başlar, boşluk içermez", () => {
    expect(documentAddressError("")).toBe("Dosyanın adresini girin.");
    expect(documentAddressError("https://dosya.ornek/a.pdf")).toBeNull();
    expect(documentAddressError(" /belgeler/a.pdf ")).toBeNull();
    for (const bad of ["dosya.pdf", "ftp://a/b.pdf", "data:application/pdf;base64,AA", "https://a/b c.pdf", "javascript:alert(1)"]) {
      expect(documentAddressError(bad)).toBe("Dosya adresi https:// ile başlamalı ve boşluk içermemeli.");
    }
  });

  it("tarayıcıya yüklenen dosyanın anahtarı adres sayılmaz", () => {
    expect(isDocumentAddress("doc-abc-l2x9")).toBe(false);
    expect(isDocumentAddress("https://dosya.ornek/a.pdf")).toBe(true);
  });

  it("dosya adı ve türü adresin son parçasından; boyut bilinmez (0)", () => {
    expect(documentFileFromAddress("https://dosya.ornek/msds/ER70S-6%20Tel.pdf?v=2#s1", "Başlık")).toEqual({
      fileName: "ER70S-6 Tel.pdf",
      mimeType: "application/pdf",
      size: 0,
    });
    expect(documentFileFromAddress("https://dosya.ornek/Rehber.XLSX", "").mimeType).toBe(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    // Son parca yoksa baslik; uzantisi bilinmeyen dosya genel ikili dosya.
    expect(documentFileFromAddress("https://dosya.ornek/", "Kaynak Rehberi")).toEqual({
      fileName: "Kaynak Rehberi",
      mimeType: "application/octet-stream",
      size: 0,
    });
    expect(documentFileFromAddress("https://dosya.ornek/%E0%A4%A.pdf", "").fileName).toBe("%E0%A4%A.pdf");
  });
});

describe("Görünüm", () => {
  const style = { ...defaultSettings.richText };

  it("varsayılan ayarlar geçerli", () => {
    expect(richTextStyleError(style)).toBeNull();
  });

  it("renkler #RRGGBB", () => {
    expect(richTextStyleError({ ...style, bodyColor: "#fff" })).toBe("Gövde rengi #RRGGBB biçiminde olmalı (örnek: #141619).");
    expect(richTextStyleError({ ...style, accentColor: "red" })).toBe("Vurgu rengi #RRGGBB biçiminde olmalı (örnek: #141619).");
    expect(richTextStyleError({ ...style, strongColor: "#A1B2C3" })).toBeNull();
  });

  it("puntolar ve çizgi genişliği sınırlar içinde tam sayı", () => {
    expect(richTextStyleError({ ...style, headingSize: 33 })).toBe("Punto ve genişlik değerleri 14–32 arasında olmalı.");
    expect(richTextStyleError({ ...style, bodySize: 11 })).toBe("Punto ve genişlik değerleri 12–22 arasında olmalı.");
    expect(richTextStyleError({ ...style, leadSize: 15.5 })).toBe("Punto ve genişlik değerleri 14–26 arasında olmalı.");
    expect(richTextStyleError({ ...style, accentWidth: 0 })).toBeNull();
    expect(richTextStyleError({ ...style, accentWidth: 161 })).toBe("Punto ve genişlik değerleri 0–160 arasında olmalı.");
  });
});

/* docs/IS-KURALLARI.md › 22. Panelde kayıt düzenleme (Hakkımızda; KARARLAR K-160) */
describe("Hakkımızda", () => {
  const { about, faqs } = createSeedDatabase();

  it("başlık zorunlu; düğme ve kart adresleri sitenin içinde (“/” ile başlar) ya da boş", () => {
    expect(aboutDraftError(about)).toBeNull();
    expect(aboutDraftError({ ...about, hero: { ...about.hero, title: " " } })).toBe("Sayfa başlığı zorunludur.");
    const card = (href: string) => ({ ...about, offer: { ...about.offer, cards: [{ ...about.offer.cards[0], href }] } });
    expect(aboutDraftError(card("https://baska-site.com"))).toMatch(/sitenin içinde/);
    expect(aboutDraftError(card("//baska-site.com"))).toMatch(/sitenin içinde/);
    expect(aboutDraftError(card(""))).toBeNull();
    expect([isSiteLink("/guvenlik"), isSiteLink("/ara?q=lazer"), isSiteLink("guvenlik"), isSiteLink("/a b")]).toEqual([true, true, false, false]);
  });

  it("örnek içerik: bölümler dolu, kartların hepsi bağlantılı, listeler sınırın içinde; soru-cevap bölümü yok (sorular SSS'de)", () => {
    expect(about.stats).toHaveLength(5);
    expect(about.offer.cards.map((c) => c.href)).toEqual([
      "/ekipmanlar/kaynak-makineleri",
      "/ekipmanlar/lazer-makineleri/lazer-kaynak-makineleri",
      "/ekipmanlar/kaynak-makineleri/plazma-kesim-makineleri",
      "/iletisim",
      "/aksesuarlar",
      "/guvenlik",
    ]);
    expect([about.journey.items.length, about.partnership.items.length, about.values.items.length]).toEqual([8, 4, 5]);
    expect(about.stats.length).toBeLessThanOrEqual(ABOUT_LIMITS.stats);
    expect(about.journey.items.length).toBeLessThanOrEqual(ABOUT_LIMITS.journey);
    // Hakkimizda'da soru-cevap yok; "hangi ülkenin markası" sorusu SSS'de (KARARLAR K-160).
    expect(about).not.toHaveProperty("faq");
    expect(faqs.map((f) => f.question)).toContain("Zenweld hangi ülkenin markası?");
    // Bos icerikte butun bolumler bos: sitede hicbiri gosterilmez.
    expect(emptyAboutContent()).toMatchObject({ stats: [], offer: { cards: [] }, journey: { items: [] }, values: { items: [] } });
  });
});
