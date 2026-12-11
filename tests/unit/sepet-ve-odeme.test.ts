import { describe, expect, it } from "vitest";
import type { OrderPayment } from "@zenweld/data";
import { cardInstallments, cardPaymentOpen, cartTotals, estimatedCommission, installmentQuote, orderItemsFromLines, posCommission, posForCard, priceCartLines } from "@zenweld/data";
import { cardBrand, isValidCardNumber, isValidExpiry } from "@/lib/payment";
import { hoseLength, options, pos, product, shop, withLuhn } from "./ornek";

/* docs/IS-KURALLARI.md › 4. Sepet ve kargo */
describe("Sepet ve kargo", () => {
  const settings = shop({ freeShippingThreshold: 5000, shippingFee: 250 });

  it("örnek: ara toplam 4.800 ₺ → kargo 250 ₺, toplam 5.050 ₺, ücretsiz kargoya 200 ₺ kaldı", () => {
    expect(cartTotals({ lines: [{ totalIncVat: 4800, totalExVat: 4000 }] }, settings)).toEqual({
      subtotal: 4800,
      couponDiscount: 0,
      vat: 800,
      shipping: 250,
      remainingForFreeShipping: 200,
      total: 5050,
    });
  });

  it("ara toplam sınıra eşitse kargo ücretsiz", () => {
    const totals = cartTotals({ lines: [{ totalIncVat: 5000, totalExVat: 4167 }] }, settings);
    expect(totals.shipping).toBe(0);
    expect(totals.remainingForFreeShipping).toBe(0);
    expect(totals.total).toBe(5000);
  });

  it("ara toplam ve KDV satırların toplamıdır", () => {
    const totals = cartTotals(
      {
        lines: [
          { totalIncVat: 1200, totalExVat: 1000 },
          { totalIncVat: 2400, totalExVat: 2000 },
        ],
      },
      settings,
    );
    expect(totals.subtotal).toBe(3600);
    expect(totals.vat).toBe(600);
  });

  it("sepet boşsa kargo 0", () => {
    const totals = cartTotals({ lines: [] }, settings);
    expect(totals.shipping).toBe(0);
    expect(totals.total).toBe(0);
  });

  it("kuruşlu tutarlar kuruşuyla toplanır; kesir hatası birikmez (K-180)", () => {
    // 0,10 + 0,20 bilgisayarda 0,30000000000000004 olur; toplam kurusa cekilir.
    const totals = cartTotals({ lines: [{ totalIncVat: 0.1, totalExVat: 0.08 }, { totalIncVat: 0.2, totalExVat: 0.17 }] }, settings);
    expect([totals.subtotal, totals.total, totals.remainingForFreeShipping]).toEqual([0.3, 250.3, 4999.7]);
    // Uc satir 1.199,99 ₺ = 3.599,97 ₺; kupon 100,01 ₺ → 3.499,96 ₺ + kargo 250 ₺.
    const three = Array.from({ length: 3 }, () => ({ totalIncVat: 1199.99, totalExVat: 999.99 }));
    const couponed = cartTotals({ lines: three, lineDiscounts: [33.33, 33.34, 33.34] }, settings);
    expect([couponed.subtotal, couponed.couponDiscount, couponed.total]).toEqual([3599.97, 100.01, 3749.96]);
  });
});

/* docs/IS-KURALLARI.md › 5. Kartla ödeme, taksit ve banka komisyonu */
describe("Kart kontrolleri", () => {
  const visa = withLuhn("400000000000123");

  it("kart numarası 15–19 hane ve Luhn kontrolünden geçmeli", () => {
    expect(isValidCardNumber(visa)).toBe(true);
    expect(isValidCardNumber(visa.replace(/(\d{4})/g, "$1 "))).toBe(true);
    expect(isValidCardNumber(visa.slice(0, -1) + ((Number(visa.at(-1)) + 1) % 10))).toBe(false);
    expect(isValidCardNumber(withLuhn("4000000000123"))).toBe(false); // 14 hane
    expect(isValidCardNumber(withLuhn("4000000000000000123"))).toBe(false); // 20 hane
  });

  it("kart markası numaranın başından anlaşılır", () => {
    expect(cardBrand("4000")).toBe("Visa");
    expect(cardBrand("5100")).toBe("Mastercard");
    expect(cardBrand("5500")).toBe("Mastercard");
    expect(cardBrand("2200")).toBe("Mastercard");
    expect(cardBrand("2700")).toBe("Mastercard");
    expect(cardBrand("9792")).toBe("Troy");
    expect(cardBrand("3400")).toBe("American Express");
    expect(cardBrand("3700")).toBe("American Express");
    expect(cardBrand("6000")).toBeUndefined();
  });

  it("kart son kullanma ayının sonuna kadar geçerlidir", () => {
    expect(isValidExpiry("10/26", new Date(2026, 9, 1))).toBe(true);
    expect(isValidExpiry("10/26", new Date(2026, 9, 31, 23, 59))).toBe(true);
    expect(isValidExpiry("10/26", new Date(2026, 10, 1))).toBe(false);
    expect(isValidExpiry("13/26", new Date(2026, 0, 1))).toBe(false);
    expect(isValidExpiry("1026", new Date(2026, 0, 1))).toBe(false);
  });
});

describe("Kartın çekileceği POS", () => {
  const bonus1 = pos({ id: "bonus1", program: "Bonus" });
  const bonus2 = pos({ id: "bonus2", program: "Bonus" });
  const world = pos({ id: "world", program: "World", active: false });
  const fallback = pos({ id: "varsayilan", isDefault: true });
  const settings = shop({ pos: [bonus1, bonus2, world, fallback] });

  it("programı eşleşen ilk aktif POS; listedeki sıra önceliktir", () => {
    expect(posForCard("Bonus", settings)).toEqual({ pos: bonus1, matched: true });
  });

  it("eşleşen aktif POS yoksa ya da program bilinmiyorsa varsayılan POS", () => {
    expect(posForCard("World", settings)).toEqual({ pos: fallback, matched: false });
    expect(posForCard(undefined, settings)).toEqual({ pos: fallback, matched: false });
  });

  it("varsayılan aktif POS da yoksa kartla ödeme alınamaz", () => {
    const noDefault = shop({ pos: [bonus1, pos({ id: "kapali", isDefault: true, active: false })] });
    expect(posForCard("World", noDefault).pos).toBeUndefined();
    expect(cardInstallments(10000, "World", noDefault).options).toEqual([]);
  });
});

describe("Sunulan taksitler ve vade farkı", () => {
  const bonus = pos({
    id: "bonus",
    program: "Bonus",
    installments: [
      { count: 6, ratePercent: 4.5, enabled: true },
      { count: 2, ratePercent: 0, enabled: true },
      { count: 3, ratePercent: 1.5, enabled: false },
    ],
    commissions: [
      { count: 1, ratePercent: 1.8 },
      { count: 6, ratePercent: 5.2 },
    ],
  });
  const fallback = pos({ id: "varsayilan", isDefault: true });
  const settings = shop({ pos: [bonus, fallback], minInstallmentAmount: 1000 });

  it("tek çekim ilk sırada; sunulan taksitler küçükten büyüğe", () => {
    expect(cardInstallments(10000, "Bonus", settings).options.map((o) => o.count)).toEqual([1, 2, 6]);
  });

  it("toplam taksit için en düşük tutarın altındaysa yalnızca tek çekim", () => {
    expect(cardInstallments(999, "Bonus", settings).options.map((o) => o.count)).toEqual([1]);
    expect(cardInstallments(999.99, "Bonus", settings).options.map((o) => o.count)).toEqual([1]);
    // Tam sınır değerinde taksit sunulur (kod incelemesi 11.3).
    expect(cardInstallments(1000, "Bonus", settings).options.map((o) => o.count)).toEqual([1, 2, 6]);
  });

  it("varsayılan POS'tan yalnızca tek çekim yapılır", () => {
    const result = cardInstallments(10000, "Axess", settings);
    expect(result.pos).toBe(fallback);
    expect(result.options.map((o) => o.count)).toEqual([1]);
  });

  it("örnek: 10.000 ₺, 6 taksit, %4,5 → vade farkı 450 ₺, ödenecek 10.450 ₺, ayda 1.741,67 ₺", () => {
    const quote = installmentQuote(10000, { count: 6, ratePercent: 4.5, enabled: true });
    expect(quote.fee).toBe(450);
    expect(quote.grandTotal).toBe(10450);
    expect(quote.monthly).toBeCloseTo(1741.67, 2);
  });

  it("vade farkı kuruşuyla, tam liraya yuvarlanmaz (K-180); oran %0 ise peşin fiyatına taksit", () => {
    // 9.999 ₺ × %4,5 = 449,955 → kurusa 449,96 ₺.
    expect(installmentQuote(9999, { count: 6, ratePercent: 4.5, enabled: true })).toMatchObject({ fee: 449.96, grandTotal: 10448.96 });
    // Kuruslu toplam: 1.500,60 ₺ × %3 = 45,018 → 45,02 ₺.
    expect(installmentQuote(1500.6, { count: 3, ratePercent: 3, enabled: true })).toMatchObject({ fee: 45.02, grandTotal: 1545.62 });
    expect(installmentQuote(9999, { count: 2, ratePercent: 0, enabled: true }).grandTotal).toBe(9999);
  });

  it("kart kapalı yalnızca canlı adreste sağlayıcı temsiliyse (K-182); kuruluş bağlanınca ya da demo/deneme adresinde açık", () => {
    expect(cardPaymentOpen({ live: true, provider: "temsili" })).toBe(false);
    expect(cardPaymentOpen({ live: true, provider: "iyzico" })).toBe(true);
    expect(cardPaymentOpen({ live: false, provider: "temsili" })).toBe(true);
  });

  it("banka komisyonu taksit sayısına göre okunur (tek çekim dahil)", () => {
    expect(posCommission(bonus, 1)).toBe(1.8);
    expect(posCommission(bonus, 6)).toBe(5.2);
    expect(posCommission(bonus, 9)).toBeUndefined();
  });

  it("panelde tahmini komisyon: toplam × oran / 100, kuruşuyla (K-180); net = toplam − komisyon", () => {
    expect(estimatedCommission(10450, 5.2)).toEqual({ fee: 543.4, net: 9906.6 });
    expect(estimatedCommission(9999, 1.8)).toEqual({ fee: 179.98, net: 9819.02 }); // 179,982
    expect(estimatedCommission(5000, 0)).toEqual({ fee: 0, net: 5000 });
  });
});

/* docs/IS-KURALLARI.md › 4. Sepet ve kargo (sepet ve sunucu ayni hesap; Asama 5.2) */
describe("Sepet satırlarının fiyatı", () => {
  const at = new Date("2026-11-02T12:00:00Z");
  const torch = product({
    id: "torc",
    sku: "ZW-TORC",
    options: options([hoseLength.id], [[["v3"], "ZW-TORC-3M"], [["v5"], "ZW-TORC-5M", { priceDeltaExVat: 500 }]]),
    discount: { percent: 10 },
  });
  const catalog = {
    products: [torch, product({ id: "pasif", sku: "ZW-PASIF", active: false })],
    optionDefinitions: [hoseLength],
    categories: [],
    warehouseStock: [{ sapItemCode: "ZW-TORC", quantity: 3, syncedAt: at.toISOString() }],
  };

  it("kuruşlu fiyat: kampanya ve KDV kuruşuyla, satır toplamı kuruşa çekilir (K-180)", () => {
    const kurus = product({ id: "kurus", sku: "ZW-KURUS", priceExVat: 999.99, discount: { percent: 15 } });
    const [line] = priceCartLines([{ productId: "kurus", quantity: 3 }], { ...catalog, products: [kurus] }, at);
    // 999,99 × %85 = 849,9915 → 849,99; + %20 = 1.019,988 → 1.019,99; × 3 = 3.059,97.
    expect(line).toMatchObject({ unitExVat: 849.99, unitIncVat: 1019.99, totalExVat: 2549.97, totalIncVat: 3059.97 });
  });

  it("seçeneğin fiyat farkı ve kampanya uygulanır; KDV dahil fiyat hesaplanır; adet 1–99", () => {
    const [line] = priceCartLines([{ productId: "torc", variantId: "v5", quantity: 120 }], catalog, at);
    // (1.000 + 500) × %90 = 1.350 + %20 KDV = 1.620
    expect(line).toMatchObject({
      sku: "ZW-TORC-5M",
      variantLabel: "Hortum Uzunluğu: 5 m",
      quantity: 99,
      unitExVat: 1350,
      unitIncVat: 1620,
      totalIncVat: 1620 * 99,
      inStock: true,
      // Depoda 3 adet: 99 adet stoktan fazla, odemeye gecilmez (K-181).
      stockUnits: 3,
      maxQuantity: 3,
      overStock: true,
    });
  });

  it("yayında olmayan ürün ve artık olmayan seçenek düşer; stokta olmayan işaretlenir", () => {
    const lines = priceCartLines(
      [
        { productId: "pasif", quantity: 1 },
        { productId: "torc", variantId: "v4", quantity: 1 },
        { productId: "torc", variantId: "v3", quantity: 1 },
      ],
      { ...catalog, warehouseStock: [] },
      at,
    );
    expect(lines.map((l) => [l.sku, l.inStock])).toEqual([["ZW-TORC-3M", false]]);
  });

  it("sipariş satırları: sipariş anındaki ad, kod, seçenek ve fiyat kopyalanır; kupon payı yalnızca olan satırda", () => {
    const lines = priceCartLines(
      [
        { productId: "torc", variantId: "v5", quantity: 2 },
        { productId: "torc", variantId: "v3", quantity: 1 },
      ],
      catalog,
      at,
    );
    const items = orderItemsFromLines(lines, [324, 0]);
    expect(items[0]).toEqual({
      productId: "torc",
      productName: torch.name,
      sku: "ZW-TORC-5M",
      variantLabel: "Hortum Uzunluğu: 5 m",
      quantity: 2,
      unitPriceExVat: 1350,
      vatRate: torch.vatRate,
      unitPrice: 1620,
      couponDiscount: 324,
    });
    expect(items[1]).toMatchObject({ sku: "ZW-TORC-3M", quantity: 1, unitPrice: 1080 });
    expect("couponDiscount" in items[1]!).toBe(false);
    expect(orderItemsFromLines(lines).every((i) => !("couponDiscount" in i))).toBe(true);
  });
});

/* Kod incelemesi 4. parca: siparisin odemesi ya kart ya havale; iki yontemin alanlari birlikte olamaz. */
describe("siparişin ödeme tipi", () => {
  it("kartta kart alanları, havalede son ödeme tarihi; ikisi birlikte tipte reddedilir", () => {
    const card: OrderPayment = { method: "card", installments: 3, cardLast4: "4417", paidAt: "2026-12-11T10:00:00+03:00" };
    const transfer: OrderPayment = { method: "transfer", dueAt: "2026-12-14T10:00:00+03:00" };
    // @ts-expect-error havalede kart alani olamaz
    const mixedTransfer: OrderPayment = { method: "transfer", dueAt: "2026-12-14T10:00:00+03:00", installments: 3 };
    // @ts-expect-error kartta havalenin son odeme tarihi olamaz
    const mixedCard: OrderPayment = { method: "card", installments: 1, dueAt: "2026-12-14T10:00:00+03:00" };
    expect([card.method, transfer.method, mixedTransfer.method, mixedCard.method]).toEqual(["card", "transfer", "transfer", "card"]);
  });
});
