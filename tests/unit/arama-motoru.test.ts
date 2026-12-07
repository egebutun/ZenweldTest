import { afterEach, describe, expect, it, vi } from "vitest";
import { createSeedDatabase, defaultSettings, productBrand } from "@zenweld/data";
import { blogPostingJsonLd, countryCode, getSiteUrl, isNoIndex, sssFaqJsonLd, videoJsonLd, eventJsonLd, organizationJsonLd, productJsonLd, productSeo, websiteJsonLd } from "@/lib/seo";
import { cooling, options, product } from "./ornek";

const AT = { now: new Date("2026-11-02T09:00:00Z"), inStock: true };

/* docs/IS-KURALLARI.md › 13. Linkler, yönlendirme ve arama motorları */
describe("Ürün sayfası başlığı ve marka", () => {
  const machine = product({ name: "Ultimate 405 THP TIG Argon Kaynak Makinesi", shortDescription: "Kısa açıklama" });

  it('başlık boşsa "<Ürün adı> | ZENWELD"; kategori adı eklenmez', () => {
    expect(productSeo(machine).title).toBe("Ultimate 405 THP TIG Argon Kaynak Makinesi | ZENWELD");
    expect(productSeo(machine).description).toBe("Kısa açıklama");
  });

  it("panelde yazılan başlık olduğu gibi kullanılır", () => {
    expect(productSeo({ ...machine, seo: { title: "Özel Başlık" } }).title).toBe("Özel Başlık");
  });

  it("marka boşsa Zenweld; yazılmışsa arama motoruna o marka gider", () => {
    expect(productBrand(product())).toBe("Zenweld");
    expect(productBrand(product({ brand: "  " }))).toBe("Zenweld");
    expect(productJsonLd(product({ brand: "Jasic" }), undefined, AT).brand).toEqual({ "@type": "Brand", name: "Jasic" });
  });
});

describe("Ürünün yapısal verisi: stok durumu (K-82)", () => {
  const offer = (inStock: boolean) =>
    productJsonLd(product(), undefined, { ...AT, inStock }).offers as Record<string, unknown>;

  it("Zenweld deposunda stok varsa arama motoruna stokta bildirilir", () => {
    expect(offer(true).availability).toBe("https://schema.org/InStock");
  });

  it("depoda stok yoksa stokta yok bildirilir (sitede de sepete eklenmez)", () => {
    expect(offer(false).availability).toBe("https://schema.org/OutOfStock");
  });
});

/* docs/IS-KURALLARI.md › 13 › Yapısal veri (KARARLAR K-123) */
describe("Ürünün yapısal verisi: kargo, iade, yıldız", () => {
  // Ornek urun: 1.000 TL + %20 KDV = 1.200 TL
  const offer = (shop: { shippingFee: number; freeShippingThreshold: number }) =>
    productJsonLd(product(), undefined, { ...AT, shop }).offers as Record<string, Record<string, unknown>>;

  it("kargo: fiyat ücretsiz kargo sınırının altındaysa Mağaza Ayarları'ndaki ücret, sınıra ulaşıyorsa 0; Türkiye'ye", () => {
    expect(offer({ shippingFee: 250, freeShippingThreshold: 5000 }).shippingDetails).toEqual({
      "@type": "OfferShippingDetails",
      shippingRate: { "@type": "MonetaryAmount", value: 250, currency: "TRY" },
      shippingDestination: { "@type": "DefinedRegion", addressCountry: "TR" },
    });
    expect((offer({ shippingFee: 250, freeShippingThreshold: 1200 }).shippingDetails.shippingRate as { value: number }).value).toBe(0);
  });

  it("iade: Türkiye, teslimden itibaren 14 gün, kargoyla", () => {
    expect(offer({ shippingFee: 250, freeShippingThreshold: 5000 }).hasMerchantReturnPolicy).toEqual({
      "@type": "MerchantReturnPolicy",
      applicableCountry: "TR",
      returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
      merchantReturnDays: 14,
      returnMethod: "https://schema.org/ReturnByMail",
    });
  });

  it("yıldız: onaylı yorumların ortalaması (bir ondalık) ve sayısı; yorum yoksa gönderilmez", () => {
    expect(productJsonLd(product(), undefined, { ...AT, ratings: [5, 4, 4] }).aggregateRating).toEqual({
      "@type": "AggregateRating",
      ratingValue: 4.3,
      reviewCount: 3,
      bestRating: 5,
      worstRating: 1,
    });
    expect(productJsonLd(product(), undefined, AT).aggregateRating).toBeUndefined();
  });
});

describe("Blog yazısının yapısal verisi (BlogPosting)", () => {
  const post = {
    id: "b1",
    slug: "gaz-secimi",
    title: "MIG Kaynağında Doğru Gaz Seçimi",
    excerpt: "Özet",
    body: "Metin",
    coverUrl: "/images/blog/gaz.webp",
    category: "Rehber",
    author: "Zenweld Teknik Ekip",
    publishedAt: "2026-01-10T09:00:00+03:00",
  };

  it("başlık, özet, tarih, görsel, yazar ve yayıncı (Zenweld, logosuyla) gider; değişmediyse güncelleme tarihi yayın tarihidir", () => {
    const data = blogPostingJsonLd(post);
    expect(data).toMatchObject({
      "@type": "BlogPosting",
      headline: "MIG Kaynağında Doğru Gaz Seçimi",
      description: "Özet",
      datePublished: "2026-01-10T09:00:00+03:00",
      dateModified: "2026-01-10T09:00:00+03:00",
      author: { "@type": "Organization", name: "Zenweld Teknik Ekip" },
      publisher: { "@type": "Organization", name: "ZENWELD" },
    });
    expect((data.image as string[])[0]).toMatch(/\/images\/blog\/gaz\.webp$/);
    expect(blogPostingJsonLd({ ...post, updatedAt: "2026-02-01T10:00:00Z" }).dateModified).toBe("2026-02-01T10:00:00Z");
  });
});

describe("Seçenekli ürün: her seçenek kendi kodu, fiyatı, stoğu ve linkiyle (ProductGroup)", () => {
  const machine = product({
    slug: "ultimate-300-thp",
    sku: "ZW-300",
    options: options([cooling.id], [
      [["hava"], "ZW-300-H"],
      [["su"], "ZW-300-S", { priceDeltaExVat: 500 }],
    ]),
  });
  const stock = new Map([["ZW-300-S", 2]]);
  const data = productJsonLd(machine, undefined, { ...AT, stock, definitions: [cooling] });
  const variants = data.hasVariant as Record<string, Record<string, unknown>>[];

  it("ürün grubu; seçenek adı, kodu ve seçenekli linki", () => {
    expect([data["@type"], data.productGroupID]).toEqual(["ProductGroup", "ZW-300"]);
    expect(variants.map((v) => [v.name, v.sku, v.offers.url])).toEqual([
      ["Örnek Ürün — Hava Soğutmalı", "ZW-300-H", expect.stringMatching(/\/urun\/ultimate-300-thp\?secenek=hava$/)],
      ["Örnek Ürün — Su Soğutmalı", "ZW-300-S", expect.stringMatching(/\/urun\/ultimate-300-thp\?secenek=su$/)],
    ]);
  });

  it("seçeneğin fiyatı (fiyat farkıyla, KDV dahil) ve kendi stoğu", () => {
    expect(variants.map((v) => [v.offers.price, v.offers.availability])).toEqual([
      [1200, "https://schema.org/OutOfStock"],
      [1800, "https://schema.org/InStock"],
    ]);
  });

  it("seçeneksiz ürün tek ürün olarak gider", () => {
    expect(productJsonLd(product(), undefined, AT)["@type"]).toBe("Product");
  });
});

describe("Ürün açıklaması: kısa açıklama, öne çıkanlar ve uzun açıklama (biçim temizlenir)", () => {
  it("üçü sırayla birleşir; HTML ve biçim işaretleri gitmez", () => {
    const data = productJsonLd(
      product({ shortDescription: "Kısa.", highlights: ["200 A", "3,5 kg"], description: "<p>## Başlık</p><p>**Uzun** metin.</p>" }),
      undefined,
      AT,
    );
    expect(data.description).toBe("Kısa. 200 A. 3,5 kg Başlık Uzun metin.");
  });
});

describe("Site adı ve etkinlik", () => {
  it("site adı ZENWELD (WebSite)", () => {
    expect(websiteJsonLd()).toMatchObject({ "@type": "WebSite", name: "ZENWELD" });
  });

  const event = {
    id: "e1",
    slug: "fuar-2026",
    title: "Fuar",
    summary: "Özet",
    description: "",
    startDate: "2026-06-10",
    endDate: "2026-06-13",
    venue: "İstanbul Fuar Merkezi",
    city: "İstanbul",
    country: "Türkiye",
    logoUrl: "/images/events/fuar.png",
    images: ["/images/events/fuar/1.webp"],
    active: true,
  };

  it("ülke kodla gider; düzenleyen verilmez (Zenweld katılımcı); görsel etkinliğin fotoğrafları, yoksa logo", () => {
    const data = eventJsonLd(event);
    expect((data.location as { address: { addressCountry: string } }).address.addressCountry).toBe("TR");
    expect(data.organizer).toBeUndefined();
    expect((data.image as string[]).map((u) => u.replace(/^https?:\/\/[^/]+/, ""))).toEqual(["/images/events/fuar/1.webp"]);
    // Fotograf yoksa logo
    expect((eventJsonLd({ ...event, images: [] }).image as string[])[0]).toMatch(/\/images\/events\/fuar\.png$/);
    expect([countryCode("Birleşik Arap Emirlikleri"), countryCode("Suudi Arabistan")]).toEqual(["AE", "SA"]);
  });
});

describe("Şirket bilgisi: marka adı ve ticari unvan", () => {
  it("ad ZENWELD; ticari unvan Mağaza Ayarları'ndan legalName olarak; boşsa gönderilmez", () => {
    const company = { ...defaultSettings.company, legalName: "Zenweld Kaynak ve Kesme Ekip İnş San Tic A.Ş." };
    expect(organizationJsonLd(company)).toMatchObject({ name: "ZENWELD", legalName: "Zenweld Kaynak ve Kesme Ekip İnş San Tic A.Ş." });
    expect(organizationJsonLd({ ...company, legalName: " " }).legalName).toBeUndefined();
  });
});

describe("SSS sayfasinin soru-cevap bilgisi (FAQPage; KARARLAR K-123)", () => {
  const names = (data: Record<string, unknown> | null) => (data?.mainEntity as { name: string }[]).map((q) => q.name);

  it("SSS'nin butun sorulari sirasiyla gider; bos soru ya da cevap gitmez; soru kalmazsa veri gitmez", () => {
    const { faqs } = createSeedDatabase(Date.now());
    expect(names(sssFaqJsonLd(faqs))).toEqual(faqs.map((f) => f.question));
    expect(names(sssFaqJsonLd(faqs))).toContain("Zenweld hangi ülkenin markası?");
    const blank = [
      { id: "a", question: "Garanti ne kadar?", answer: "24 ay.", topic: "garanti" as const },
      { id: "b", question: "Boş cevap?", answer: " ", topic: "genel" as const },
      { id: "c", question: " ", answer: "Sorusuz cevap.", topic: "genel" as const },
    ];
    expect(names(sssFaqJsonLd(blank))).toEqual(["Garanti ne kadar?"]);
    expect(sssFaqJsonLd(blank.slice(1))).toBeNull();
    expect(sssFaqJsonLd([])).toBeNull();
  });
});

describe("videonun yapısal verisi (VideoObject; K-123, K-125)", () => {
  const base = { id: "v1", showOnHome: true, showOnProduct: true, active: true, createdAt: "2026-11-23T09:00:00.000Z" };
  it("YouTube: çerezsiz gömme adresi ve YouTube kapağı", () => {
    const data = videoJsonLd({ ...base, source: "youtube", youtubeId: "QtZ7JdNzFVo", title: "Sahada" }, product({ name: "ForceMIG 200" }));
    expect(data).toMatchObject({
      "@type": "VideoObject",
      name: "Sahada",
      description: "Sahada. ForceMIG 200 — Zenweld.",
      uploadDate: base.createdAt,
      embedUrl: "https://www.youtube-nocookie.com/embed/QtZ7JdNzFVo",
      thumbnailUrl: ["https://i.ytimg.com/vi/QtZ7JdNzFVo/hqdefault.jpg"],
    });
    expect(data.contentUrl).toBeUndefined();
  });
  it("kendi videomuz: dosyanın adresi, süresi ve kapak karesi", () => {
    const data = videoJsonLd({
      ...base,
      source: "file",
      file: { status: "ready", hd: "/dosya/video/2026/11/0123456789abcdef/1080.mp4", poster: "/dosya/video/2026/11/0123456789abcdef/kapak.webp", durationSeconds: 65 },
    });
    expect(data.contentUrl).toMatch(/\/dosya\/video\/2026\/11\/0123456789abcdef\/1080\.mp4$/);
    expect(data.duration).toBe("PT1M5S");
    expect((data.thumbnailUrl as string[])[0]).toMatch(/kapak\.webp$/);
    expect(data.embedUrl).toBeUndefined();
  });
});

describe("Sitenin adresi (NEXT_PUBLIC_SITE_URL; kod incelemesi 12.9)", () => {
  afterEach(() => vi.unstubAllEnvs());
  const site = (url: string) => {
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", url);
    return { url: getSiteUrl(), noIndex: isNoIndex() };
  };

  it("gerçek adres her zaman https; sondaki / atılır; zenweld.com aramaya açık", () => {
    expect(site("http://zenweld.com/")).toEqual({ url: "https://zenweld.com", noIndex: false });
    expect(site(" https://zenweld.com ")).toEqual({ url: "https://zenweld.com", noIndex: false });
  });

  it("kendi bilgisayardaki adres http kalır ve aramaya kapalı (veritabanı moduyla yerel derleme, tarayıcı testleri)", () => {
    expect(site("http://localhost:3100")).toEqual({ url: "http://localhost:3100", noIndex: true });
    expect(site("http://127.0.0.1:3000/")).toEqual({ url: "http://127.0.0.1:3000", noIndex: true });
  });
});
