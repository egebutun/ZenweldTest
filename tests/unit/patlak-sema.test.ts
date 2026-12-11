import { describe, expect, it } from "vitest";
import {
  SAMPLE_SCHEMATIC_IMAGE,
  SCHEMATIC_ERRORS,
  addSchematicNumber,
  applySchematicImport,
  cleanSchematicParts,
  isSchematicImage,
  nextSchematicNumber,
  parseSchematicParts,
  placeSchematicNumber,
  pointOnImage,
  readSchematicTable,
  removeSchematicNumber,
  schematicDraftError,
  schematicRowsError,
  schematicTemplateCsv,
  schematicsForService,
  type Schematic,
  type SparePart,
} from "@zenweld/data";

/**
 * PATLAK SEMALARIN YUKLENMESI (docs/IS-KURALLARI.md › 30; KARARLAR K-151)
 *
 * Gorsel panelden dosyayla; numaralar ve parca kodlari Excel'le ya da
 * panelde; numaranin yeri panelde gorsele tiklanarak.
 */

const products = [
  { id: "m1", sku: "ZW-M1", name: "Kaynak Makinesi 1" },
  { id: "m2", sku: "ZW-M2", name: "Kaynak Makinesi 2" },
];
const parts: SparePart[] = [
  { id: "p1", code: "YP-0001", name: "Dijital panel", price: 1000, productIds: ["m1", "m2"] },
  { id: "p2", code: "YP-0002", name: "Fan", price: 350, productIds: ["m2"] },
];
const govde: Schematic = { id: "s1", productId: "m1", title: "Gövde", imageUrl: "/dosya/gorsel/2026/12/0123456789abcdef.webp", parts: [{ number: 1, partId: "p1", x: 82, y: 20 }] };
const context = { productExists: true, spareParts: parts, others: [govde], allowDataUrl: false };

describe("şemanın görseli", () => {
  it("panelden yüklenen görsel, sitenin şema görseli; data: adresi yalnızca demo modunda", () => {
    expect(isSchematicImage("/dosya/gorsel/2026/12/0123456789abcdef.png", false)).toBe(true);
    expect(isSchematicImage(SAMPLE_SCHEMATIC_IMAGE, false)).toBe(true);
    expect(isSchematicImage("data:image/png;base64,iVBORw0KGgo=", true)).toBe(true);
    expect(isSchematicImage("data:image/png;base64,iVBORw0KGgo=", false)).toBe(false);
    // Belge, dis adres, baska klasor ya da HTML kabul edilmez.
    expect(isSchematicImage("/dosya/belge/2026/12/0123456789abcdef/sema.pdf", false)).toBe(false);
    expect(isSchematicImage("https://ornek.com/sema.png", false)).toBe(false);
    expect(isSchematicImage("/images/urunler/x.png", false)).toBe(false);
    expect(isSchematicImage("data:text/html;base64,PGh0bWw+", true)).toBe(false);
  });

  it("servis yalnızca görseli yüklenmiş şemaları görür", () => {
    const empty: Schematic = { id: "s2", productId: "m1", title: "Ön panel", parts: [{ number: 1, partId: "p1" }] };
    expect(schematicsForService("m1", [govde, empty]).map((s) => s.id)).toEqual(["s1"]);
  });
});

describe("şemanın denetimi", () => {
  const draft = { productId: "m1", title: "Ön panel", parts: [{ number: 2, partId: "p1" }, { number: 1, partId: "p1", x: 10, y: 90 }] };

  it("uygun şema; numaranın yeri isteğe bağlı", () => {
    expect(schematicDraftError(draft, context)).toBeNull();
    expect(schematicDraftError({ ...draft, imageUrl: SAMPLE_SCHEMATIC_IMAGE }, context)).toBeNull();
  });

  it("kabul edilmeyenler", () => {
    const error = (change: object, ctx: object = {}) => schematicDraftError({ ...draft, ...change }, { ...context, ...ctx });
    expect(error({}, { productExists: false })).toBe(SCHEMATIC_ERRORS.model);
    expect(error({ title: "  " })).toBe(SCHEMATIC_ERRORS.title);
    expect(error({ title: "x".repeat(121) })).toBe(SCHEMATIC_ERRORS.titleLength);
    // Ayni modelde ayni ad (buyuk/kucuk harf ve bosluk gozetilmez); baska modelde olabilir.
    expect(error({ title: " gÖvde " })).toBe(SCHEMATIC_ERRORS.titleTaken);
    expect(error({ title: "Gövde", productId: "m2" })).toBeNull();
    expect(error({ imageUrl: "https://ornek.com/a.png" })).toBe(SCHEMATIC_ERRORS.image);
    expect(error({ parts: [{ number: 0, partId: "p1" }] })).toBe(SCHEMATIC_ERRORS.number);
    expect(error({ parts: [{ number: 1.5, partId: "p1" }] })).toBe(SCHEMATIC_ERRORS.number);
    expect(error({ parts: [{ number: 1000, partId: "p1" }] })).toBe(SCHEMATIC_ERRORS.number);
    expect(error({ parts: [{ number: 3, partId: "p1" }, { number: 3, partId: "p1" }] })).toBe("3 numarası bu şemada zaten var.");
    expect(error({ parts: [{ number: 1, partId: "yok" }] })).toBe(SCHEMATIC_ERRORS.part);
    expect(error({ parts: [{ number: 1, partId: "p2" }] })).toMatch(/^YP-0002 bu modelin parça listesinde yok/);
    expect(error({ parts: [{ number: 1, partId: "p1", x: 10 }] })).toBe(SCHEMATIC_ERRORS.place);
    expect(error({ parts: [{ number: 1, partId: "p1", x: 101, y: 5 }] })).toBe(SCHEMATIC_ERRORS.place);
    expect(error({ parts: Array.from({ length: 301 }, (_, i) => ({ number: i + 1, partId: "p1" })) })).toBe(SCHEMATIC_ERRORS.tooMany);
  });

  it("sunucuya gelen numaraların biçimi", () => {
    expect(parseSchematicParts([{ number: 1, partId: "p1", x: 1, y: 2 }, { number: 2, partId: "p1", x: null, y: null }])).toEqual([
      { number: 1, partId: "p1", x: 1, y: 2 },
      { number: 2, partId: "p1" },
    ]);
    expect(parseSchematicParts("x")).toBeNull();
    expect(parseSchematicParts([{ number: "1", partId: "p1" }])).toBeNull();
    expect(parseSchematicParts([{ number: 1, partId: "p1", x: 5 }])).toBeNull();
    expect(parseSchematicParts([{ number: 1, partId: "p1", x: "5", y: 5 }])).toBeNull();
  });
});

describe("panelde numara ve yer", () => {
  it("numara eklenir (sıralı, yeri işaretlenmemiş), yeri işaretlenir, silinir", () => {
    const added = addSchematicNumber(govde.parts, 3, "p1");
    expect(added).toEqual([{ number: 1, partId: "p1", x: 82, y: 20 }, { number: 3, partId: "p1" }]);
    expect(nextSchematicNumber(added)).toBe(4);
    expect(nextSchematicNumber([])).toBe(1);
    expect(placeSchematicNumber(added, 3, 33.333, 120)).toEqual([{ number: 1, partId: "p1", x: 82, y: 20 }, { number: 3, partId: "p1", x: 33.33, y: 100 }]);
    expect(removeSchematicNumber(added, 1)).toEqual([{ number: 3, partId: "p1" }]);
    expect(cleanSchematicParts([{ number: 2, partId: "p1", x: 1.006, y: 2 }, { number: 1, partId: "p1" }])).toEqual([{ number: 1, partId: "p1" }, { number: 2, partId: "p1", x: 1.01, y: 2 }]);
  });

  it("tıklanan nokta görselin yüzdesi; dışarı taşmaz", () => {
    const box = { left: 100, top: 50, width: 400, height: 300 };
    expect(pointOnImage(box, 300, 125)).toEqual({ x: 50, y: 25 });
    expect(pointOnImage(box, 50, 400)).toEqual({ x: 0, y: 100 });
  });
});

describe("Excel'le numara yükleme", () => {
  const header = ["Model", "Şema Adı", "Numara", "Parça Kodu"];

  it("şablon başlığı; ürün kodu ya da adıyla model; yeni şema açılır, numara eklenir ya da parçası değişir", () => {
    expect(schematicTemplateCsv({ model: "ZW-M1", title: "Gövde", number: 1, code: "YP-0001" })).toBe("﻿Model;Şema Adı;Numara;Parça Kodu\r\nZW-M1;Gövde;1;YP-0001\r\n");
    const result = readSchematicTable(
      [["Patlak şemalar"], header, ["zw-m1", "gövde", 1, "yp-0001"], ["ZW-M1", "Gövde", "2", "YP-0001"], ["Kaynak Makinesi 2", "Ön panel", 1, "YP-0002"], ["", "", "", ""]],
      products,
      parts,
      [govde],
    );
    expect(result.errors).toEqual([]);
    expect(result.rows).toEqual([
      { line: 3, productId: "m1", title: "gövde", number: 1, partId: "p1" },
      { line: 4, productId: "m1", title: "Gövde", number: 2, partId: "p1" },
      { line: 5, productId: "m2", title: "Ön panel", number: 1, partId: "p2" },
    ]);
    expect(result.newSchematics).toEqual(["Kaynak Makinesi 2 · Ön panel"]);
    expect([result.added, result.updated, result.unchanged]).toEqual([2, 0, 1]);

    // Yukleme: var olan semanin numarasinin yeri korunur; yeni sema gorselsiz acilir.
    const next = applySchematicImport([govde], [...result.rows, { productId: "m1", title: "Gövde", number: 1, partId: "p1" }], (i) => `yeni-${i}`);
    expect(next).toEqual([
      { ...govde, parts: [{ number: 1, partId: "p1", x: 82, y: 20 }, { number: 2, partId: "p1" }] },
      { id: "yeni-0", productId: "m2", title: "Ön panel", parts: [{ number: 1, partId: "p2" }] },
    ]);
  });

  it("hatalı satırlar satır numarasıyla; başlık yoksa tek hata", () => {
    const result = readSchematicTable(
      [
        header,
        ["Yok Model", "Gövde", 1, "YP-0001"],
        ["ZW-M1", "", 0, ""],
        ["ZW-M1", "Gövde", 5, "YP-9999"],
        ["ZW-M1", "Gövde", 6, "YP-0002"],
        ["ZW-M1", "Gövde", 7, "YP-0001"],
        ["ZW-M1", "GÖVDE", 7, "YP-0001"],
      ],
      products,
      parts,
      [],
    );
    expect(result.errors).toEqual([
      { line: 2, message: "model bulunamadı: “Yok Model”" },
      { line: 3, message: "şema adı boş; numara 1 ile 999 arasında tam sayı olmalı (0); parça kodu boş" },
      { line: 4, message: "parça bulunamadı: YP-9999 (önce yedek parça listesine ekleyin)" },
      { line: 5, message: "YP-0002 bu modelin parça listesinde yok" },
      { line: 7, message: "aynı şemada aynı numara 6. satırda da var" },
    ]);
    // Metin hucresindeki numara yalnizca rakam ("0x10" 16, "1e2" 100 sayilmaz).
    expect(
      readSchematicTable([header, ["ZW-M1", "Gövde", "0x10", "YP-0001"], ["ZW-M1", "Gövde", "1e2", "YP-0001"], ["ZW-M1", "Gövde", " 12 ", "YP-0001"]], products, parts, []).errors,
    ).toEqual([
      { line: 2, message: "numara 1 ile 999 arasında tam sayı olmalı (0x10)" },
      { line: 3, message: "numara 1 ile 999 arasında tam sayı olmalı (1e2)" },
    ]);
    expect(readSchematicTable([["Kod", "Ad"]], products, parts, []).errors).toEqual([
      { line: 1, message: "Başlık bulunamadı. İlk satırda şu sütunlar olmalı: Model, Şema Adı, Numara, Parça Kodu." },
    ]);
  });

  it("sunucu satırları yeniden denetler", () => {
    const ids = new Set(["m1", "m2"]);
    const row = { productId: "m1", title: "Gövde", number: 1, partId: "p1" };
    expect(schematicRowsError([row], ids, parts)).toBeNull();
    expect(schematicRowsError([], ids, parts)).toBe("Dosyada numara satırı yok.");
    expect(schematicRowsError([{ ...row, productId: "yok" }], ids, parts)).toBe(SCHEMATIC_ERRORS.model);
    expect(schematicRowsError([{ ...row, number: 0 }], ids, parts)).toBe(SCHEMATIC_ERRORS.number);
    expect(schematicRowsError([{ ...row, partId: "p2" }], ids, parts)).toMatch(/^YP-0002 bu modelin/);
    expect(schematicRowsError([row, { ...row, title: "gövde " }], ids, parts)).toBe("gövde: 1 numarası bu şemada zaten var.");
  });
});
