import { describe, expect, it } from "vitest";
import type { ZenweldDatabase } from "@zenweld/data";
import { dealersWithProduct, lastStockUpdate, onlineProductCount, retailersInStockFor } from "@zenweld/store";

/*
 * DEMO DEPOSU: STOGUN ZAMANLA GORUNURLUGU (docs/IS-KURALLARI.md › 11;
 * KARARLAR K-28). Bayi ve satici stogu, son guncellemesinden "kac gunden
 * eski" ayarı kadar gun sonra sitede gizlenir. Testler ileri bir tarihte
 * ("now") siteyi acmayi taklit eder.
 */

const DAY = 86_400_000;
const UPDATED = "2026-12-01T10:00:00.000Z";
const T = Date.parse(UPDATED);

function db(staleDays: number, updatedAt = UPDATED): ZenweldDatabase {
  return {
    settings: { stock: { staleDays } },
    dealers: [{ id: "d1", name: "Bayi", active: true, retailerId: "r-bayi" }],
    retailers: [
      { id: "r1", name: "Satıcı", active: true, isOwnStore: false },
      { id: "r-bayi", name: "Bayinin mağazası", active: true, isOwnStore: false },
    ],
    dealerStock: [{ dealerId: "d1", productId: "p1", quantity: 2, updatedAt, url: "https://bayi.ornek.com/p1" }],
    retailerStock: [{ retailerId: "r1", productId: "p1", quantity: 5, updatedAt, url: "https://satici.ornek.com/p1" }],
  } as unknown as ZenweldDatabase;
}

const visible = (data: ZenweldDatabase, now: number) => ({
  dealers: [...dealersWithProduct("p1", data, undefined, now)],
  retailers: retailersInStockFor("p1", data, now).map((r) => r.retailer.id).sort(),
});

describe("Stoğun zamanla görünürlüğü (demo)", () => {
  it("son güncellemeden 3 gün geçene kadar görünür; tam sınırda hâlâ görünür; sonrasında gizlenir", () => {
    const data = db(3);
    expect(visible(data, T)).toEqual({ dealers: ["d1"], retailers: ["r-bayi", "r1"] });
    expect(visible(data, T + 3 * DAY)).toEqual({ dealers: ["d1"], retailers: ["r-bayi", "r1"] });
    expect(visible(data, T + 3 * DAY + 1)).toEqual({ dealers: [], retailers: [] });
    expect(onlineProductCount("r1", data, T + 3 * DAY + 1)).toBe(0);
    expect(lastStockUpdate("p1", data, T + 10 * DAY)).toBeUndefined();
  });

  it("süre sınırı 0 ise stok hiç eskimez", () => {
    expect(visible(db(0), T + 365 * DAY)).toEqual({ dealers: ["d1"], retailers: ["r-bayi", "r1"] });
  });

  it("ileri tarihli güncelleme (saati ileri bilgisayar) görünür; o tarihten itibaren süre işler", () => {
    const future = new Date(T + 2 * DAY).toISOString();
    const data = db(3, future);
    expect(visible(data, T)).toEqual({ dealers: ["d1"], retailers: ["r-bayi", "r1"] });
    expect(visible(data, T + 5 * DAY)).toEqual({ dealers: ["d1"], retailers: ["r-bayi", "r1"] });
    expect(visible(data, T + 5 * DAY + 1)).toEqual({ dealers: [], retailers: [] });
  });
});
