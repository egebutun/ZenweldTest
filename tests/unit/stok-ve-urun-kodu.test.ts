import { describe, expect, it } from "vitest";
import {
  columnLetter,
  createSeedDatabase,
  diffStock,
  isInStock,
  looksTruncated,
  matchStockRows,
  normalizeCode,
  onlineStock,
  optionsError,
  productCodeError,
  parseNumber,
  readStockSheet,
  refreshSampleStockDates,
  stockSettingsOf,
  stockTemplateRows,
  type StockRow,
  type ZenweldDatabase,
} from "@zenweld/data";
import { dealersWithProduct } from "@zenweld/store";
import { cooling, hoseLength, options, product } from "./ornek";

const DAY = 86_400_000;
const now = new Date(2026, 9, 22, 12, 0).getTime();
const row = (overrides: Partial<StockRow> = {}): StockRow => ({
  productId: "p1",
  sku: "ZW-URUN",
  quantity: 1,
  updatedAt: new Date(now).toISOString(),
  ...overrides,
});

/* docs/IS-KURALLARI.md › 11. Bayi ve online satıcı stoğu, docs/STOK.md */
describe("Stokta sayılmak", () => {
  it("adet > 0 ve satır stok geçerlilik süresinden eski değil", () => {
    expect(isInStock(row({ quantity: 3 }), 3, now)).toBe(true);
    expect(isInStock(row({ quantity: 0 }), 3, now)).toBe(false);
    expect(isInStock(row({ updatedAt: new Date(now - 3 * DAY).toISOString() }), 3, now)).toBe(true);
    expect(isInStock(row({ updatedAt: new Date(now - 4 * DAY).toISOString() }), 3, now)).toBe(false);
  });

  it("süre 0 ise süre sınırı yok", () => {
    expect(isInStock(row({ updatedAt: new Date(now - 400 * DAY).toISOString() }), 0, now)).toBe(true);
  });

  it("seçenekli üründe: seçeneği belirtilmemiş satır bütün seçenekler için geçerli", () => {
    const db = {
      dealerStock: [
        { ...row({ variantId: "v5" }), dealerId: "bayi-5m" },
        { ...row(), dealerId: "bayi-tumu" },
        { ...row({ variantId: "v3" }), dealerId: "bayi-3m" },
        { ...row({ variantId: "v3", quantity: 0 }), dealerId: "bayi-bitmis" },
      ],
      settings: { stock: { staleDays: 3 } },
    } as unknown as ZenweldDatabase;
    expect([...dealersWithProduct("p1", db, "v5", now)].sort()).toEqual(["bayi-5m", "bayi-tumu"]);
    expect([...dealersWithProduct("p1", db, "v3", now)].sort()).toEqual(["bayi-3m", "bayi-tumu"]);
  });
});

/* docs/STOK.md › Örnek stok, docs/VERITABANI.md › 18 (demo modu; kod incelemesi 9.2) */
describe("Örnek stok tarayıcıdaki kayıtta bayatlamaz (demo modu)", () => {
  const seededAt = now;
  const later = now + 4 * DAY;
  // Sitede gorunen bayi ve online satici stogu: urun sayfasindaki ayni kurallar.
  const visibleDealers = (db: ZenweldDatabase, at: number) =>
    db.products.reduce((sum, p) => sum + dealersWithProduct(p.id, db, undefined, at).size, 0);
  const visibleOnline = (db: ZenweldDatabase, at: number) => onlineStock(db, at).length;
  const lastUpload = (db: ZenweldDatabase, type: "dealer" | "retailer", id: string) =>
    db.stockImports.find((i) => i.sourceType === type && i.sourceId === id)!.createdAt;

  it("4 gün sonra panelde dokunulmamış örnek stok bugüne kayar; sitede kurulduğu günkü kadar görünür", () => {
    const stored = createSeedDatabase(seededAt);
    expect(stockSettingsOf(stored).staleDays).toBe(3);
    expect(visibleDealers(stored, later)).toBe(0);
    expect(visibleOnline(stored, later)).toBe(0);

    const refreshed = refreshSampleStockDates(stored, later);
    expect(visibleDealers(refreshed, later)).toBe(visibleDealers(stored, seededAt));
    expect(visibleOnline(refreshed, later)).toBe(visibleOnline(stored, seededAt));
    expect(visibleDealers(refreshed, later)).toBeGreaterThan(0);
    expect(visibleOnline(refreshed, later)).toBeGreaterThan(0);
    // Verilen kayit degismez; ayni anda yeniden cagirmak bir sey degistirmez.
    expect(visibleDealers(stored, later)).toBe(0);
    expect(refreshSampleStockDates(refreshed, later)).toBe(refreshed);
    // Beklenmeyen sekildeki kayit hata vermeden aynen doner.
    const odd = { ...stored, stockImports: undefined } as unknown as ZenweldDatabase;
    expect(refreshSampleStockDates(odd, later)).toBe(odd);
  });

  it("bilerek 5 gün eski bırakılan bayi ve satıcı yine 5 gün eski: panelde uyarı, sitede gizli", () => {
    const stored = createSeedDatabase(seededAt);
    const old = stored.stockImports.filter((i) => seededAt - Date.parse(i.createdAt) > 3 * DAY);
    expect(old.map((i) => i.sourceType).sort()).toEqual(["dealer", "retailer"]);
    const refreshed = refreshSampleStockDates(stored, later);
    for (const i of old) {
      expect(later - Date.parse(lastUpload(refreshed, i.sourceType, i.sourceId))).toBe(seededAt - Date.parse(i.createdAt));
    }
    const staleDealer = old.find((i) => i.sourceType === "dealer")!.sourceId;
    const rows = refreshed.dealerStock.filter((r) => r.dealerId === staleDealer && r.quantity > 0);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => !isInStock(r, 3, later))).toBe(true);
  });

  it("panelden dosya yüklenmiş ya da elle değiştirilmiş kaynağa dokunulmaz", () => {
    const stored = createSeedDatabase(seededAt);
    const fresh = stored.stockImports.filter((i) => seededAt - Date.parse(i.createdAt) < DAY);
    const [uploaded, edited] = [fresh.find((i) => i.sourceType === "dealer")!, fresh.find((i) => i.sourceType === "retailer")!];
    const panelAt = new Date(seededAt + DAY).toISOString();
    const db: ZenweldDatabase = {
      ...stored,
      stockImports: [
        ...stored.stockImports,
        { ...uploaded, id: "si-panel-dosya", kind: "file", createdAt: panelAt },
        { ...edited, id: "si-panel-elle", kind: "manual", createdAt: panelAt },
      ],
    };
    const refreshed = refreshSampleStockDates(db, later);
    expect(lastUpload(refreshed, "dealer", uploaded.sourceId)).toBe(uploaded.createdAt);
    expect(lastUpload(refreshed, "retailer", edited.sourceId)).toBe(edited.createdAt);
    expect(refreshed.dealerStock.filter((r) => r.dealerId === uploaded.sourceId)).toEqual(
      db.dealerStock.filter((r) => r.dealerId === uploaded.sourceId),
    );
    expect(refreshed.retailerStock.filter((r) => r.retailerId === edited.sourceId)).toEqual(
      db.retailerStock.filter((r) => r.retailerId === edited.sourceId),
    );
    // Dokunulmamis bir kaynak yine kayar.
    const other = fresh.find((i) => i.sourceType === "dealer" && i.sourceId !== uploaded.sourceId)!;
    expect(Date.parse(lastUpload(refreshed, "dealer", other.sourceId))).toBeGreaterThan(Date.parse(other.createdAt));
  });
});

describe("Stok dosyası", () => {
  it("önizlemedeki sütun harfi Excel'deki gibi: Z'den sonra AA, AB", () => {
    expect([0, 1, 25, 26, 27, 51, 52, 701, 702].map(columnLetter)).toEqual([
      "A", "B", "Z", "AA", "AB", "AZ", "BA", "ZZ", "AAA",
    ]);
  });

  const products = [
    product({ id: "p1", sku: "ZW-TRC MB25" }),
    product({
      id: "p2",
      sku: "ZW-HORTUM",
      options: options([hoseLength.id], [[["v5"], "ZW-HORTUM-5"]]),
    }),
    product({
      id: "p3",
      sku: "ZW-405",
      options: options([cooling.id, hoseLength.id], [[["su", "v5"], "ZW-405-SU-5"]]),
    }),
  ];
  const read = (table: unknown[][]) => readStockSheet(table, { withUrl: true });
  const match = (table: unknown[][], aliases = [] as { sourceId: string; code: string; productId: string }[]) =>
    matchStockRows(read(table), { sourceId: "bayi-1", products, aliases, at: new Date(now).toISOString() });

  it("başlık satırı Türkçe adlarla tanınır; sayılar Türkçe biçimde okunur", () => {
    const sheet = read([
      ["Bayi stok listesi"],
      ["Ürün Kodu", "Ürün Adı", "Stok Adedi", "Fiyat"],
      ["ZW-1", "Torç", "1.234", "1.250,50"],
    ]);
    expect(sheet.columns).toMatchObject({ headerRow: 1, code: 0, quantity: 2, price: 3 });
    expect(sheet.rows[0]).toMatchObject({ code: "ZW-1", quantity: 1234, price: 1250.5 });
  });

  it("eksi adet 0 sayılır; kesirli adet ve boş kod hata verir", () => {
    const rows = read([
      ["SKU", "Adet"],
      ["ZW-1", "-5"],
      ["ZW-2", "12,5"],
      ["", "3"],
    ]).rows;
    expect(rows[0]).toMatchObject({ quantity: 0 });
    expect(rows[0].warning).toMatch(/Eksi adet/);
    expect(rows[1].error).toMatch(/tam sayı/);
    expect(rows[2].error).toMatch(/kodu boş/);
  });

  it("0 ile başlayan sayı binlikli okunmaz: adet 0.500 kesirli (500 değil), fiyat 0.500 → 0,5", () => {
    const rows = read([
      ["SKU", "Adet", "Fiyat"],
      ["ZW-1", "0.500", "0.500"],
      ["ZW-2", "1.500", "1.250"],
    ]).rows;
    expect(rows[0].error).toBe("Adet tam sayı olmalı (0.500)");
    expect(rows[0].price).toBe(0.5);
    expect(rows[1]).toMatchObject({ quantity: 1500, price: 1250 });
  });

  it("tarih biçimli hücre ve harf içeren metin okunamaz; adet en fazla 1.000.000 (kod incelemesi 7.10)", () => {
    const rows = read([
      ["SKU", "Adet", "Fiyat"],
      ["ZW-1", new Date(2026, 0, 3), "1E3"],
      ["ZW-2", "1E3", "₺ 1.250"],
      ["ZW-3", "12 adet", "1.250 TL"],
      ["ZW-4", "1.000.001", ""],
      ["ZW-5", 1_000_000, 1e12],
    ]).rows;
    expect(rows.map((r) => r.error ?? r.quantity)).toEqual([
      expect.stringMatching(/^Adet okunamadı/),
      "Adet okunamadı (1E3)",
      "Adet okunamadı (12 adet)",
      "Adet çok büyük (1.000.001; en fazla 1.000.000)",
      1_000_000,
    ]);
    expect(rows.map((r) => r.price)).toEqual([undefined, 1250, 1250, undefined, undefined]);
    expect([parseNumber(" 1 250 "), parseNumber("1.250 TRY"), parseNumber("-"), parseNumber("."), parseNumber(true), parseNumber("-5")]).toEqual([1250, 1250, null, null, null, -5]);
  });

  it("şablon: ürünün ana koduyla girilmiş adet tek satır; seçeneklere ayrıca yazılmaz (kod incelemesi 7.11)", () => {
    const at = new Date(now).toISOString();
    const withProductLevel = stockTemplateRows(products, [{ productId: "p2", sku: "ZW-HORTUM", quantity: 5, price: 900, updatedAt: at }], {
      withUrl: false,
      definitions: [hoseLength, cooling],
    });
    expect(withProductLevel.filter((r) => r[0].startsWith("ZW-HORTUM"))).toEqual([
      ["ZW-HORTUM", "Örnek Ürün", "5", "900"],
      ["ZW-HORTUM-5", "Örnek Ürün (5 m)", "0", ""],
    ]);
    // Sablon aynen geri yuklenince adet katlanmaz: ana kod 5, secenek 0.
    expect(match(withProductLevel).incoming.filter((r) => r.productId === "p2").map((r) => [r.variantId, r.quantity])).toEqual([
      [undefined, 5],
      ["v5", 0],
    ]);
    const variantOnly = stockTemplateRows(products, [{ productId: "p2", variantId: "v5", sku: "ZW-HORTUM-5", quantity: 3, updatedAt: at }], {
      withUrl: false,
      definitions: [hoseLength, cooling],
    });
    expect(variantOnly.filter((r) => r[0].startsWith("ZW-HORTUM"))).toEqual([["ZW-HORTUM-5", "Örnek Ürün (5 m)", "3", ""]]);
  });

  it("link yalnızca http(s) ile başlıyorsa alınır", () => {
    const rows = read([
      ["SKU", "Adet", "Link"],
      ["ZW-1", "1", "https://magaza.example/urun"],
      ["ZW-2", "1", "magaza.example/urun"],
    ]).rows;
    expect(rows[0].url).toBe("https://magaza.example/urun");
    expect(rows[1].url).toBeUndefined();
  });

  it("kod eşleşmesinde boşluklar atılır ve büyük harfe çevrilir; kombinasyon kodu o kombinasyona eşleşir", () => {
    const result = match([
      ["SKU", "Adet"],
      ["zw-trcmb25", "2"],
      ["ZW-HORTUM-5", "4"],
      ["ZW-405-SU-5", "1"],
      ["BILINMEYEN", "1"],
    ]);
    expect(result.incoming.map((r) => [r.productId, r.variantId, r.quantity])).toEqual([
      ["p1", undefined, 2],
      ["p2", "v5", 4],
      ["p3", "su_v5", 1],
    ]);
    expect(result.unmatched.map((r) => r.code)).toEqual(["BILINMEYEN"]);
  });

  it("eşleştirilen kod sonraki dosyalarda kendiliğinden tanınır (yalnızca o kaynakta)", () => {
    const table = [["SKU", "Adet"], ["BAYI-KOD-77", "3"]];
    expect(match(table, [{ sourceId: "bayi-1", code: "BAYI-KOD-77", productId: "p1" }]).incoming).toHaveLength(1);
    expect(match(table, [{ sourceId: "baska-bayi", code: "BAYI-KOD-77", productId: "p1" }]).incoming).toHaveLength(0);
  });

  it("aynı ürün dosyada birden çok kez geçerse son satır geçerlidir", () => {
    const result = match([
      ["SKU", "Adet"],
      ["ZW-TRCMB25", "5"],
      ["ZW-TRCMB25", "7"],
    ]);
    expect(result.incoming).toHaveLength(1);
    expect(result.incoming[0].quantity).toBe(7);
    expect(result.duplicates).toHaveLength(1);
  });

  it("her dosya kaynağın tam listesidir: dosyada olmayan ürün stoktan çıkar", () => {
    const current = [row({ productId: "a", quantity: 2 }), row({ productId: "b", quantity: 1 })];
    const diff = diffStock(current, [row({ productId: "a", quantity: 2 })]);
    expect(diff.zeroed.map((c) => c.productId)).toEqual(["b"]);
    expect(diff.unchanged).toBe(1);
  });

  it("önceki listede en az 10 stoklu ürün varken yeni dosya yarısından azını içeriyorsa onay istenir", () => {
    const ten = Array.from({ length: 10 }, (_, i) => row({ productId: `p${i}` }));
    expect(looksTruncated(ten, ten.slice(0, 4))).toBe(true);
    expect(looksTruncated(ten, ten.slice(0, 5))).toBe(false);
    expect(looksTruncated(ten.slice(0, 9), [])).toBe(false);
  });
});

/* docs/IS-KURALLARI.md › 12. Ürün kodları */
describe("Ürün kodları", () => {
  const other = product({
    id: "baska",
    name: "Başka Ürün",
    sku: "ZW-BASKA",
    options: options([hoseLength.id], [[["v3"], "ZW-BASKA-3"]]),
  });

  it("karşılaştırmada boşluklar atılır ve büyük harfe çevrilir", () => {
    expect(normalizeCode("zw-trc mb25")).toBe("ZW-TRCMB25");
  });

  it("ürün kodu başka bir ürünün ya da seçeneğin koduyla aynı olamaz", () => {
    expect(productCodeError(product({ sku: "zw-baska" }), [other])).not.toBeNull();
    expect(productCodeError(product({ sku: "ZW-BASKA-3" }), [other])).not.toBeNull();
    expect(productCodeError(product({ sku: "ZW-YENI" }), [other])).toBeNull();
    // Urunun kendisi listede olsa da kendi koduyla cakismaz.
    expect(productCodeError(other, [other])).toBeNull();
  });

  it("seçenek kodu zorunlu ve tek: ürünün kendi koduyla, aynı ürünün başka seçeneğiyle ya da başka üründen bir kodla aynı olamaz", () => {
    const withVariants = (variants: { valueId: string; sku: string }[]) =>
      product({
        sku: "ZW-TORC",
        options: options([hoseLength.id], variants.map((v) => [[v.valueId], v.sku] as [string[], string])),
      });
    expect(optionsError(withVariants([{ valueId: "v3", sku: "" }]), [hoseLength], [other])).toMatch(/zorunludur/);
    expect(optionsError(withVariants([{ valueId: "v3", sku: "zw-torc" }]), [hoseLength], [other])).not.toBeNull();
    expect(
      optionsError(
        withVariants([
          { valueId: "v3", sku: "ZW-TORC-X" },
          { valueId: "v5", sku: "ZW-TORC-X" },
        ]),
        [hoseLength],
        [other],
      ),
    ).not.toBeNull();
    expect(optionsError(withVariants([{ valueId: "v3", sku: "ZW-BASKA-3" }]), [hoseLength], [other])).not.toBeNull();
    expect(
      optionsError(
        withVariants([
          { valueId: "v3", sku: "ZW-TORC-3" },
          { valueId: "v5", sku: "ZW-TORC-5" },
        ]),
        [hoseLength],
        [other],
      ),
    ).toBeNull();
  });
});
