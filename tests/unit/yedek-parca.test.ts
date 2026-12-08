import { describe, expect, it } from "vitest";
import { deleteProduct, getSnapshot, mutate } from "@zenweld/store";
import {
  PART_CHANGE_REASONS,
  PART_CHANGE_REASON_LABELS,
  PART_REASON_WARRANTY,
  SAMPLE_PART_ID,
  applySparePartImport,
  createSeedDatabase,
  importRowsError,
  lineTotal,
  partLine,
  partLineError,
  partsForProduct,
  partsTotal,
  readSparePartTable,
  removeLineError,
  schematicsForProduct,
  sparePartTemplateCsv,
  type ServiceRequest,
  type SparePart,
} from "@zenweld/data";

/**
 * YEDEK PARCA, PATLAK SEMA VE MALIYET LISTESI (docs/IS-KURALLARI.md › 30;
 * KARARLAR K-140, K-141, K-147)
 */

const part: SparePart = { id: "p1", code: "YP-1", name: "Fan", price: 1250.5, productIds: ["m1", "m2"] };
const request = { status: "accepted", serviceCenter: false, serviceDealerId: "d1", productId: "m1", parts: [] } as unknown as ServiceRequest;
const input = { quantity: 1, reason: "asinma", note: "" };

describe("örnek veri (sembolik)", () => {
  const db = createSeedDatabase();
  const machines = db.products.filter((p) => p.section === "ekipmanlar");

  it("her makinede aynı “Dijital panel”: 1.000 ₺ (KDV dahil)", () => {
    expect(db.spareParts).toEqual([{ id: SAMPLE_PART_ID, code: "YP-0001", name: "Dijital panel", price: 1000, productIds: machines.map((p) => p.id).sort() }]);
    for (const p of machines) expect(partsForProduct(p.id, db.spareParts).map((x) => x.name)).toEqual(["Dijital panel"]);
  });

  it("bir patlak şema: merkez servisin süren örnek taleplerinin makinesinde; “1” numarası Dijital panele bağlı ve görselin içinde", () => {
    expect(db.schematics).toHaveLength(1);
    const working = db.serviceRequests.filter((r) => r.serviceCenter && ["accepted", "inspecting", "in-progress"].includes(r.status));
    expect(working.length).toBeGreaterThan(0);
    for (const r of working) {
      const [schematic] = schematicsForProduct(r.productId!, db.schematics);
      expect(schematic.parts).toEqual([{ number: 1, partId: SAMPLE_PART_ID, x: expect.any(Number), y: expect.any(Number) }]);
      expect(schematic.parts[0].x).toBeGreaterThan(0);
      expect(schematic.parts[0].x).toBeLessThan(100);
    }
  });
});

describe("değişim nedenleri (sabit liste, K-141)", () => {
  it("12 neden; her birinin adı var; “Diğer” en sonda", () => {
    expect(PART_CHANGE_REASONS).toHaveLength(12);
    for (const r of PART_CHANGE_REASONS) expect(PART_CHANGE_REASON_LABELS[r]).toBeTruthy();
    expect(PART_CHANGE_REASONS.at(-1)).toBe("diger");
  });

  it("her nedenin garantiye etkisi var (örnek, K-148): üretim hatası kapsamda, yetkisiz müdahale garantiyi bozar, aşınma kapsam dışı", () => {
    for (const r of PART_CHANGE_REASONS) expect(["covered", "not-covered", "voids"]).toContain(PART_REASON_WARRANTY[r]);
    expect(PART_REASON_WARRANTY["uretim-hatasi"]).toBe("covered");
    expect(PART_REASON_WARRANTY["yetkisiz-mudahale"]).toBe("voids");
    expect(PART_REASON_WARRANTY.asinma).toBe("not-covered");
  });
});

describe("maliyet listesine parça ekleme", () => {
  it("yalnızca talebi üstlenen servis, bitmemiş talepte", () => {
    expect(partLineError(request, part, input, "d1")).toBeNull();
    expect(partLineError(request, part, input, "d2")).toMatch(/size atanmamış/);
    expect(partLineError({ ...request, status: "assigned" }, part, input, "d1")).toMatch(/üstlendiğiniz/);
    expect(partLineError({ ...request, status: "done" }, part, input, "d1")).toMatch(/üstlendiğiniz/);
  });

  it("parça makinenin modelinde kullanılmalı", () => {
    expect(partLineError({ ...request, productId: "m3" }, part, input, "d1")).toMatch(/modelinde kullanılmıyor/);
    expect(partLineError(request, undefined, input, "d1")).toMatch(/bulunamadı/);
  });

  it("adet 1–99 tam sayı; neden zorunlu; “Diğer”de açıklama zorunlu; açıklama en fazla 300 karakter", () => {
    expect(partLineError(request, part, { ...input, quantity: 0 }, "d1")).toMatch(/Adet/);
    expect(partLineError(request, part, { ...input, quantity: 1.5 }, "d1")).toMatch(/Adet/);
    expect(partLineError(request, part, { ...input, quantity: 100 }, "d1")).toMatch(/Adet/);
    expect(partLineError(request, part, { ...input, reason: "" }, "d1")).toBe("Değişim nedenini seçin.");
    expect(partLineError(request, part, { ...input, reason: "uydurma" }, "d1")).toBe("Değişim nedenini seçin.");
    expect(partLineError(request, part, { ...input, reason: "diger", note: " " }, "d1")).toMatch(/Diğer/);
    expect(partLineError(request, part, { ...input, reason: "diger", note: "Fişi erimiş" }, "d1")).toBeNull();
    expect(partLineError(request, part, { ...input, note: "x".repeat(301) }, "d1")).toMatch(/300/);
  });

  it("satır parçanın kodunu, adını ve bugünkü fiyatını kopyalar; tutar ve toplam kuruşla", () => {
    const at = new Date("2026-12-01T10:00:00.000Z");
    const line = partLine(part, { partId: "p1", quantity: 3, reason: "asinma", note: " " }, "Servis · Ali", at, "l1");
    expect(line).toEqual({ id: "l1", partId: "p1", code: "YP-1", name: "Fan", unitPrice: 1250.5, quantity: 3, reason: "asinma", at: at.toISOString(), actor: "Servis · Ali" });
    expect(lineTotal(line)).toBe(3751.5);
    expect(partsTotal([line, { unitPrice: 1000, quantity: 1 }])).toBe(4751.5);
    expect(partsTotal(undefined)).toBe(0);
    // Kurusa yuvarlanir; asagi kesilseydi 66,14 olurdu (kod incelemesi 11.3).
    expect(lineTotal({ unitPrice: 7.35, quantity: 9 })).toBe(66.15);
    expect(partsTotal([{ unitPrice: 7.35, quantity: 9 }, { unitPrice: 1234.35, quantity: 3 }])).toBe(3769.2);
  });

  it("satır silme: yalnızca talebi üstlenen servis; satır talepte olmalı", () => {
    const withLine = { ...request, parts: [{ id: "l1" }] } as unknown as ServiceRequest;
    expect(removeLineError(withLine, "l1", "d1")).toBeNull();
    expect(removeLineError(withLine, "l2", "d1")).toMatch(/bulunamadı/);
    expect(removeLineError(withLine, "l1", "d2")).toMatch(/size atanmamış/);
    expect(removeLineError({ ...withLine, status: "done" }, "l1", "d1")).toMatch(/üstlendiğiniz/);
  });
});

describe("Excel'le yükleme (K-147)", () => {
  const products = [
    { id: "m1", sku: "ZW-M1", name: "Evomig 205" },
    { id: "m2", sku: "ZW-M2", name: "Ultimate 250" },
  ];
  const existing: SparePart[] = [{ id: "p1", code: "YP-0001", name: "Dijital panel", price: 1000, productIds: ["m1", "m2"] }];
  const header = ["Parça Kodu", "Parça Adı", "Fiyat (KDV dahil)", "Modeller"];

  it("başlık sırası ve yazımı önemsiz; model ürün kodu ya da adıyla; Excel sayısı ve Türkçe tutar okunur", () => {
    const table = [
      ["parca adi", "MODELLER", "Parça kodu", "fiyat"],
      ["Fan", "zw-m1; Ultimate 250", "YP-0002", "350,50"],
      ["Dijital panel", "ZW-M1, ZW-M2", "yp-0001", 1000],
      ["Ana kart", "Evomig 205", "YP-0003", "1.250"],
    ];
    const result = readSparePartTable(table, products, existing);
    expect(result.errors).toEqual([]);
    expect(result.rows).toEqual([
      { line: 2, code: "YP-0002", name: "Fan", price: 350.5, productIds: ["m1", "m2"] },
      { line: 3, code: "yp-0001", name: "Dijital panel", price: 1000, productIds: ["m1", "m2"] },
      { line: 4, code: "YP-0003", name: "Ana kart", price: 1250, productIds: ["m1"] },
    ]);
    expect([result.added, result.updated, result.unchanged]).toEqual([["YP-0002", "YP-0003"], [], ["yp-0001"]]);
  });

  it("kod karşılaştırması veritabanıyla aynı: i ve I aynı harf, Türkçe büyütme yok (kod incelemesi 3.6)", () => {
    const withI: SparePart[] = [{ id: "p9", code: "Kit-i1", name: "Kit", price: 10, productIds: ["m1"] }];
    const result = readSparePartTable([header, ["KIT-I1", "Kit", "10", "ZW-M1"]], products, withI);
    expect([result.errors, result.added, result.unchanged]).toEqual([[], [], ["KIT-I1"]]);
  });

  it("hatalı satırlar satır numarasıyla; başlık yoksa tek hata", () => {
    const result = readSparePartTable(
      [header, ["", "Ad", "10", "ZW-M1"], ["YP-9", "Fan", "on", "ZW-M1"], ["YP-8", "Kart", "5", "Yok Model"], ["YP-7", "A", "5", "ZW-M1"], ["yp-7", "B", "5", "ZW-M1"]],
      products,
      existing,
    );
    expect(result.errors).toEqual([
      { line: 2, message: "parça kodu boş" },
      { line: 3, message: "fiyat okunamadı (on)" },
      { line: 4, message: "model bulunamadı: “Yok Model”" },
      { line: 6, message: "aynı parça kodu 5. satırda da var" },
    ]);
    expect(readSparePartTable([["a", "b"], ["1", "2"]], products, existing).errors[0].message).toMatch(/Başlık bulunamadı/);
  });

  it("yükleme: kodla eşleşen güncellenir (kimliği korunur), yeni eklenir, dosyada olmayan kalır", () => {
    const list = applySparePartImport(
      [...existing, { id: "p9", code: "YP-0009", name: "Eski", price: 1, productIds: ["m1"] }],
      [
        { line: 2, code: "yp-0001", name: "Dijital panel v2", price: 1100, productIds: ["m1"] },
        { line: 3, code: "YP-0002", name: "Fan", price: 350.5, productIds: ["m2"] },
      ],
      () => "yeni",
    );
    expect(list).toEqual([
      { id: "p1", code: "yp-0001", name: "Dijital panel v2", price: 1100, productIds: ["m1"] },
      { id: "yeni", code: "YP-0002", name: "Fan", price: 350.5, productIds: ["m2"] },
      { id: "p9", code: "YP-0009", name: "Eski", price: 1, productIds: ["m1"] },
    ]);
  });

  it("sunucu denetimi ve şablon", () => {
    const ids = new Set(["m1"]);
    expect(importRowsError([{ code: "A", name: "B", price: 1, productIds: ["m1"] }], ids)).toBeNull();
    expect(importRowsError([], ids)).toMatch(/satırı yok/);
    expect(importRowsError([{ code: "A", name: "B", price: 1, productIds: ["m9"] }], ids)).toMatch(/Model bulunamadı/);
    expect(importRowsError([{ code: "A", name: "B", price: 1, productIds: ["m1"] }, { code: "a", name: "C", price: 2, productIds: ["m1"] }], ids)).toMatch(/iki kez/);
    expect(sparePartTemplateCsv({ code: "YP-0001", name: "Dijital panel", price: 1000.5, models: ["ZW-M1", "ZW-M2"] })).toBe(
      "﻿Parça Kodu;Parça Adı;Fiyat (KDV dahil);Modeller\r\nYP-0001;Dijital panel;1000,5;ZW-M1, ZW-M2\r\n",
    );
  });
});

describe("demo modunda ürün silme (kod incelemesi 9.4)", () => {
  it("modelin şeması ve kurulum fiyatı silinir; yedek parça kalır, model bağı kalkar; videonun ürün bağı boşalır", () => {
    // Veritabanindaki gibi: schematics ve installation_prices zincirle silinir,
    // spare_part_models'tan model kalkar, videos.product_id bosalir.
    const product = getSnapshot().products.find((p) => p.section === "ekipmanlar");
    if (!product) throw new Error("Örnek veride makine yok.");
    const id = product.id;
    mutate((db) => {
      db.schematics.push({ id: "s-silinen", productId: id, title: "Şema", parts: [] });
      db.servicePrices.installations.push({ productId: id, customerPrice: 500, servicePay: 300 });
      const video = db.videos[0];
      if (video) video.productId = id;
    });
    const videoId = getSnapshot().videos[0]?.id;
    expect(getSnapshot().spareParts.find((p) => p.id === SAMPLE_PART_ID)?.productIds).toContain(id);

    deleteProduct(id);
    const db = getSnapshot();
    expect(db.schematics.some((x) => x.productId === id)).toBe(false);
    expect(db.servicePrices.installations.some((x) => x.productId === id)).toBe(false);
    const part = db.spareParts.find((p) => p.id === SAMPLE_PART_ID);
    expect(part).toBeDefined();
    expect(part?.productIds).not.toContain(id);
    expect(db.videos.find((v) => v.id === videoId)?.productId).toBeUndefined();
  });
});
