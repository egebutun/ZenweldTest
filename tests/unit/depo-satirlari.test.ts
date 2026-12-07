import { describe, expect, it } from "vitest";
import { clampQuoteQuantity } from "@zenweld/data";
import { parseStoredLines } from "@/lib/stored-lines";

/**
 * TARAYICI DEPOSUNDAKI SATIRLAR: SEPET VE TEKLIF LISTESI (kod incelemesi 8.9)
 *
 * Bozuk kayit bos liste ya da eksik satir olarak okunur; site dusmez.
 */
describe("Depodaki ürün satırları", () => {
  it("dizi olmayan, bozuk ya da boş kayıt boş liste", () => {
    for (const raw of [null, "", "null", "{}", "42", '"metin"', "{bozuk"]) expect(parseStoredLines(raw), String(raw)).toEqual([]);
  });

  it("ürün kimliği olmayan satır atılır; sepette adet 1–99", () => {
    const raw = JSON.stringify([null, 5, { quantity: 2 }, { productId: "p1", quantity: 500 }, { productId: "p2", quantity: -3 }, { productId: "p3", quantity: "x" }]);
    expect(parseStoredLines(raw)).toEqual([
      { productId: "p1", variantId: undefined, quantity: 99 },
      { productId: "p2", variantId: undefined, quantity: 1 },
      { productId: "p3", variantId: undefined, quantity: 1 },
    ]);
  });

  it("eski sepet kaydındaki tek seçenekli seçim varyant kimliği sayılır", () => {
    expect(parseStoredLines(JSON.stringify([{ productId: "p1", selection: { sogutma: "v-su" }, quantity: 1 }]))[0].variantId).toBe("v-su");
  });

  it("teklif listesi: ürün adı okunur, adet 1–9.999 (sunucudaki sınır)", () => {
    const raw = JSON.stringify([{ productId: "p1", productName: "Makine", quantity: 150 }, { productId: "p2", productName: 7, quantity: 50000 }]);
    const lines = parseStoredLines(raw, (l) => ({ productName: typeof l.productName === "string" ? l.productName : "" }), clampQuoteQuantity);
    expect(lines).toEqual([
      { productId: "p1", variantId: undefined, quantity: 150, productName: "Makine" },
      { productId: "p2", variantId: undefined, quantity: 9999, productName: "" },
    ]);
  });
});
