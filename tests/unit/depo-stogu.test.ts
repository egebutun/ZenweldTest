import { describe, expect, it } from "vitest";
import {
  diffWarehouseStock,
  isInWarehouse,
  looksLikePartialSapRead,
  productSapCodes,
  readSapStock,
  sapItemCode,
  addableQuantity,
  priceCartLines,
  warehouseQuantity,
  warehouseStockMap,
  warehouseUnits,
  withStockLimits,
} from "@zenweld/data";
import { product } from "./ornek";

/* docs/IS-KURALLARI.md › 20. Zenweld depo stoğu (KARARLAR K-82) */

const stock = warehouseStockMap([
  { sapItemCode: "ZW30100000001", quantity: 4, syncedAt: "2026-11-02T09:00:00Z" },
  { sapItemCode: "ZW30100000027", quantity: 2, syncedAt: "2026-11-02T09:00:00Z" },
  { sapItemCode: "ZW30100000028", quantity: 0, syncedAt: "2026-11-02T09:00:00Z" },
]);

const variant = (id: string, sku: string) => ({ id, values: {}, sku, priceDeltaExVat: 0 });

describe("SAP kalem kodu", () => {
  it("seçenek kodundan torç ve ara paket ekleri atılır; boşluk ve küçük harf fark etmez", () => {
    expect(sapItemCode("ZW30100000027-3M-AP5M")).toBe("ZW30100000027");
    expect(sapItemCode("ZW30100000024-8M")).toBe("ZW30100000024");
    expect(sapItemCode("zw 30100000001")).toBe("ZW30100000001");
    expect(sapItemCode("ZW-GECICI-FORCEARC250")).toBe("ZW-GECICI-FORCEARC250");
  });
});

describe("depo stoğu", () => {
  it("seçeneksiz ürün kendi kodunun stoğunu gösterir; SAP'ta olmayan kod stokta değildir", () => {
    expect(warehouseQuantity(product({ sku: "ZW30100000001" }), stock)).toBe(4);
    expect(isInWarehouse(product({ sku: "ZW-GECICI-FORCEARC250" }), stock)).toBe(false);
  });

  it("aynı SAP kalemini paylaşan seçenekler aynı stoğu gösterir; toplamda bir kez sayılır", () => {
    const torch = product({
      sku: "ZW-ULTIMATE",
      options: {
        optionIds: ["sogutma", "torc-uzunlugu"],
        variants: [
          variant("hava_3-m", "ZW30100000027-3M"),
          variant("hava_5-m", "ZW30100000027-5M"),
          variant("su_3-m", "ZW30100000028-3M"),
        ],
      },
    });
    expect(productSapCodes(torch)).toEqual(["ZW30100000027", "ZW30100000028"]);
    expect(warehouseQuantity(torch, stock, "hava_5-m")).toBe(2);
    expect(warehouseQuantity(torch, stock)).toBe(2);
    // Su soğutmalı kalem stoksuz: o seçenek sepete eklenmez, ürün yine stokta.
    expect(isInWarehouse(torch, stock, "su_3-m")).toBe(false);
    expect(isInWarehouse(torch, stock)).toBe(true);
  });

  it("bütün seçenekleri stoksuz ürün stokta değildir", () => {
    const none = product({
      sku: "ZW-X",
      options: { optionIds: ["sogutma"], variants: [variant("su", "ZW30100000028")] },
    });
    expect(isInWarehouse(none, stock)).toBe(false);
  });

  it("satılabilecek adet stoğun tam kısmıdır; 1 adetten az stok stokta sayılmaz (K-181)", () => {
    const fractional = warehouseStockMap([
      { sapItemCode: "ZW-A", quantity: 2.5, syncedAt: "2026-11-02T09:00:00Z" },
      { sapItemCode: "ZW-B", quantity: 0.5, syncedAt: "2026-11-02T09:00:00Z" },
      { sapItemCode: "ZW-C", quantity: 2.9999999999, syncedAt: "2026-11-02T09:00:00Z" },
    ]);
    expect(warehouseUnits(product({ sku: "ZW-A" }), fractional)).toBe(2);
    expect(warehouseUnits(product({ sku: "ZW-B" }), fractional)).toBe(0);
    expect(isInWarehouse(product({ sku: "ZW-B" }), fractional)).toBe(false);
    // Kesir hatasi bir adet kaybettirmez.
    expect(warehouseUnits(product({ sku: "ZW-C" }), fractional)).toBe(3);
  });
});

/* docs/IS-KURALLARI.md › 4. Sepet ve kargo: adet stokla sınırlı (KARARLAR K-181) */
describe("Sepette adet stokla sınırlı", () => {
  const at = new Date("2026-11-02T12:00:00Z");
  const torch = product({
    id: "torc",
    sku: "ZW-ULTIMATE",
    options: {
      optionIds: ["sogutma"],
      variants: [variant("hava_3-m", "ZW30100000027-3M"), variant("hava_5-m", "ZW30100000027-5M")],
    },
  });
  const plain = product({ id: "duz", sku: "ZW30100000001" });
  const catalog = {
    products: [torch, plain],
    optionDefinitions: [],
    categories: [],
    warehouseStock: [
      { sapItemCode: "ZW30100000001", quantity: 3, syncedAt: "2026-11-02T09:00:00Z" },
      { sapItemCode: "ZW30100000027", quantity: 4, syncedAt: "2026-11-02T09:00:00Z" },
    ],
  };

  it("örnek: stokta 3 adet varken satırın en çok adedi 3; 4 adet stoktan fazladır, ödemeye geçilmez", () => {
    const [three] = priceCartLines([{ productId: "duz", quantity: 3 }], catalog, at);
    expect(three).toMatchObject({ stockUnits: 3, maxQuantity: 3, overStock: false });
    const [four] = priceCartLines([{ productId: "duz", quantity: 4 }], catalog, at);
    expect(four).toMatchObject({ stockUnits: 3, maxQuantity: 3, overStock: true });
  });

  it("aynı SAP kalemini paylaşan seçenekler (yalnız torç uzunluğu farklı) stoğu birlikte kullanır", () => {
    const lines = priceCartLines(
      [
        { productId: "torc", variantId: "hava_3-m", quantity: 3 },
        { productId: "torc", variantId: "hava_5-m", quantity: 2 },
      ],
      catalog,
      at,
    );
    // Stok 4: 3 m satiri en cok 4 - 2 = 2, 5 m satiri en cok 4 - 3 = 1; ikisi de fazla.
    expect(lines.map((l) => [l.maxQuantity, l.overStock])).toEqual([
      [2, true],
      [1, true],
    ]);
    expect(withStockLimits(lines.map((l) => ({ ...l, quantity: l.key.endsWith("3-m") ? 3 : 1 }))).map((l) => l.overStock)).toEqual([false, false]);
  });

  it("sepete daha kaç adet eklenebilir: stok − sepetteki; sınırı 99 koyuyorsa uyarı çıkmaz", () => {
    const lines = priceCartLines([{ productId: "duz", quantity: 2 }], catalog, at);
    expect(addableQuantity(lines, catalog, plain)).toEqual({ stock: 3, addable: 1, stockBound: true });
    expect(addableQuantity([], catalog, plain)).toEqual({ stock: 3, addable: 3, stockBound: true });
    // Ayni kalemdeki baska secenek sepetteyse onun adedi de sayilir.
    const torchLines = priceCartLines([{ productId: "torc", variantId: "hava_3-m", quantity: 3 }], catalog, at);
    expect(addableQuantity(torchLines, catalog, torch, "hava_5-m")).toEqual({ stock: 4, addable: 1, stockBound: true });
    // Stok bolken satirin siniri 99: uyari (stok) degil, sessiz sinir.
    const big = { ...catalog, warehouseStock: [{ sapItemCode: "ZW30100000001", quantity: 500, syncedAt: "2026-11-02T09:00:00Z" }] };
    const full = priceCartLines([{ productId: "duz", quantity: 99 }], big, at);
    expect(addableQuantity(full, big, plain)).toEqual({ stock: 500, addable: 0, stockBound: false });
  });
});

describe("SAP okuması (IS-KURALLARI › 20 › SAP okuması)", () => {
  it("kodlar sadeleşir; aynı kalemin satırları toplanır; toplam eksiyse 0; ondalık 3 basamak", () => {
    expect(
      readSapStock([
        { code: "zw 30100000001", name: "Ultimate 255", quantity: "4" },
        { code: "ZW30100000001", quantity: 2 },
        { code: "ZW30100000027", quantity: "3" },
        { code: "ZW30100000027", quantity: "-5" },
        { code: "ZW40100000001", name: " Tel ", quantity: "12.3456" },
      ]),
    ).toEqual([
      { sapItemCode: "ZW30100000001", itemName: "Ultimate 255", quantity: 6 },
      { sapItemCode: "ZW30100000027", quantity: 0 },
      { sapItemCode: "ZW40100000001", itemName: "Tel", quantity: 12.346 },
    ]);
  });

  it("boş okuma, kodu boş ya da miktarı okunamayan satır okumanın tamamını geçersiz kılar", () => {
    expect(() => readSapStock([])).toThrow("SAP'tan hiç kalem gelmedi.");
    expect(() => readSapStock([{ code: "A", quantity: 1 }, { code: " ", quantity: 1 }])).toThrow("2. satırda kalem kodu boş.");
    expect(() => readSapStock([{ code: "A", quantity: "yok" }])).toThrow("A: miktar okunamadı (yok).");
    expect(() => readSapStock([{ code: "A", quantity: "" }])).toThrow("A: miktar okunamadı (boş).");
  });

  it("SAP'ın miktarında nokta ondalık ayıracıdır; Türkçe yazım okunmaz (deneme dosyası kendisi çevirir)", () => {
    expect(
      readSapStock([
        { code: "A", quantity: "0.500" },
        { code: "B", quantity: " 1.250 " },
        { code: "C", quantity: 7.25 },
      ]).map((r) => r.quantity),
    ).toEqual([0.5, 1.25, 7.25]);
    expect(() => readSapStock([{ code: "A", quantity: "12,5" }])).toThrow("A: miktar okunamadı (12,5).");
    expect(() => readSapStock([{ code: "A", quantity: "1.234,50" }])).toThrow("A: miktar okunamadı (1.234,50).");
    expect(() => readSapStock([{ code: "A", quantity: Number.NaN }])).toThrow("A: miktar okunamadı (NaN).");
  });

  it("iki okuma arasındaki fark: yeni gelen, okumadan çıkan, miktarı değişen", () => {
    const before = [
      { sapItemCode: "A", quantity: 1 },
      { sapItemCode: "B", quantity: 2 },
      { sapItemCode: "C", quantity: 3 },
    ];
    const after = [
      { sapItemCode: "A", quantity: 1 },
      { sapItemCode: "B", quantity: 0 },
      { sapItemCode: "D", quantity: 5 },
    ];
    expect(diffWarehouseStock(before, after)).toEqual({ added: ["D"], removed: ["C"], changed: ["B"] });
    expect(diffWarehouseStock(after, after)).toEqual({ added: [], removed: [], changed: [] });
  });

  it("yarım okuma: önceki okumada en az 10 kalem stoktayken stoktaki kalem yarının altına düşerse (K-93)", () => {
    const rows = (inStock: number, out = 0) => [
      ...Array.from({ length: inStock }, () => ({ quantity: 3 })),
      ...Array.from({ length: out }, () => ({ quantity: 0 })),
    ];
    expect(looksLikePartialSapRead(rows(20), rows(9, 11))).toEqual({ before: 20, after: 9 });
    expect(looksLikePartialSapRead(rows(20), rows(10))).toBeNull();
    // Esik tam 10 kalemde baslar; 10'un yarisi 5, 4'e dusunce yarim sayilir (kod incelemesi 11.3).
    expect(looksLikePartialSapRead(rows(10), rows(4, 6))).toEqual({ before: 10, after: 4 });
    expect(looksLikePartialSapRead(rows(10), rows(5, 5))).toBeNull();
    // Az kalemli stokta (ilk okuma, deneme) koruma calismaz.
    expect(looksLikePartialSapRead(rows(9), rows(1))).toBeNull();
    expect(looksLikePartialSapRead([], rows(50))).toBeNull();
  });
});
