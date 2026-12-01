import { describe, expect, it } from "vitest";
import {
  PART_CHANGE_REASONS,
  PART_CHANGE_REASON_LABELS,
  PART_REASON_WARRANTY,
  SAMPLE_PART_ID,
  createSeedDatabase,
  lineTotal,
  partLine,
  partLineError,
  partsForProduct,
  partsTotal,
  removeLineError,
  schematicsForProduct,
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

  it("her makineye bir patlak şema; “1” numarası Dijital panele bağlı ve görselin içinde", () => {
    expect(db.schematics).toHaveLength(machines.length);
    for (const p of machines) {
      const [schematic] = schematicsForProduct(p.id, db.schematics);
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
  });

  it("satır silme: yalnızca talebi üstlenen servis; satır talepte olmalı", () => {
    const withLine = { ...request, parts: [{ id: "l1" }] } as unknown as ServiceRequest;
    expect(removeLineError(withLine, "l1", "d1")).toBeNull();
    expect(removeLineError(withLine, "l2", "d1")).toMatch(/bulunamadı/);
    expect(removeLineError(withLine, "l1", "d2")).toMatch(/size atanmamış/);
    expect(removeLineError({ ...withLine, status: "done" }, "l1", "d1")).toMatch(/üstlendiğiniz/);
  });
});
