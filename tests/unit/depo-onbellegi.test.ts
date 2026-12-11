import { describe, expect, it, vi } from "vitest";
import * as data from "@zenweld/data";
import { isProductInStock, productWarehouseQuantity } from "@zenweld/store";

/*
 * DEMO DEPOSU: DEPO STOGU ONBELLEGI (packages/store/src/repo/warehouse.ts;
 * KARARLAR K-82). Stok satirlari ayni veri icin bir kez sozluge cevrilir;
 * satir yoksa da (eski tarayici verisi) her kartta yeniden hesaplanmaz.
 */

vi.mock("@zenweld/data", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@zenweld/data")>();
  return { ...actual, warehouseStockMap: vi.fn(actual.warehouseStockMap) };
});

const product = { sku: "ZW-1", options: undefined };

describe("Depo stoğu önbelleği (demo)", () => {
  it("stok satırı olmayan veride sözlük bir kez kurulur; stok 0", () => {
    const db = { warehouseStock: undefined } as unknown as data.ZenweldDatabase;
    const build = vi.mocked(data.warehouseStockMap);
    build.mockClear();
    expect(productWarehouseQuantity(product, undefined, db)).toBe(0);
    expect(isProductInStock(product, undefined, db)).toBe(false);
    expect(productWarehouseQuantity(product, undefined, { ...db })).toBe(0);
    expect(build).toHaveBeenCalledTimes(1);
  });

  it("aynı satırlar için sözlük bir kez kurulur; yeni satırlar yeniden okunur", () => {
    const rows = [{ sapItemCode: "ZW-1", quantity: 3, syncedAt: "2026-12-01T00:00:00Z" }];
    const db = { warehouseStock: rows } as unknown as data.ZenweldDatabase;
    const build = vi.mocked(data.warehouseStockMap);
    build.mockClear();
    expect(productWarehouseQuantity(product, undefined, db)).toBe(3);
    expect(isProductInStock(product, undefined, db)).toBe(true);
    expect(build).toHaveBeenCalledTimes(1);
    expect(productWarehouseQuantity(product, undefined, { warehouseStock: [{ ...rows[0]!, quantity: 0 }] } as unknown as data.ZenweldDatabase)).toBe(0);
    expect(build).toHaveBeenCalledTimes(2);
  });
});
