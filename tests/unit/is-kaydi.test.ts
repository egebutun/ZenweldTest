import { describe, expect, it } from "vitest";
import {
  SERVICE_WORK_ERRORS,
  SPARE_PART_ERRORS,
  chargeLine,
  chargeLineError,
  completionError,
  createSeedDatabase,
  formatMinutes,
  laborMinutesOf,
  partLineError,
  removeChargeError,
  requestDurations,
  serialWarranty,
  serviceCosts,
  turkeyDateKey,
  warrantyBlockers,
  workDraftError,
  workRecord,
  type ServicePartLine,
  type ServicePriceList,
  type ServiceRequest,
  type SparePart,
} from "@zenweld/data";

/* docs/IS-KURALLARI.md › 32. Is kaydi ve tutarlar (KARARLAR K-135, K-146, K-149, K-153) */

const at = new Date("2026-12-01T10:00:00.000Z");
const prices: ServicePriceList = {
  operations: [
    { id: "o1", name: "Arıza tespiti", customerPrice: 750, servicePay: 600, active: true },
    { id: "o2", name: "Eski işlem", customerPrice: 100, servicePay: 80, active: false },
  ],
  installations: [{ productId: "m1", customerPrice: 2000, servicePay: 1600 }],
  kmPrice: 15,
};
const part = (reason: ServicePartLine["reason"], name = "Dijital panel"): ServicePartLine => ({
  id: `l-${reason}`,
  code: "YP-0001",
  name,
  unitPrice: 1000,
  quantity: 2,
  reason,
  at: at.toISOString(),
  actor: "Konya Servis · Usta",
});
const request = (patch: Partial<ServiceRequest> = {}) =>
  ({ status: "in-progress", serviceCenter: false, serviceDealerId: "d1", productId: "m1", createdAt: "2026-12-01T08:00:00.000Z", events: [], ...patch }) as ServiceRequest;
const ctx = { point: "d1", technicians: ["Okan Demirtaş"], warrantyState: "valid" as const };
const work = (patch: Record<string, unknown> = {}) => ({ technician: "Okan Demirtaş", finding: "Kart yanmış", laborMinutes: 90, coverage: "paid", ...patch });

describe("iş kaydı", () => {
  it("talebi üstlenen servis, iş bitene kadar; teknisyen noktanın listesinden; süre 0–100 saat", () => {
    expect(workDraftError(request(), work(), ctx)).toBeNull();
    expect(workDraftError(request(), work(), { ...ctx, point: "d2" })).toBe(SERVICE_WORK_ERRORS.notYours);
    expect(workDraftError(request({ status: "done" }), work(), ctx)).toBe(SERVICE_WORK_ERRORS.notWorking);
    expect(workDraftError(request(), work({ technician: "Başkası" }), ctx)).toBe(SERVICE_WORK_ERRORS.technician);
    // Sonradan pasif olan teknisyen kayitta kalabilir.
    expect(workDraftError(request({ work: { technician: "Eski Usta" } }), work({ technician: "Eski Usta" }), ctx)).toBeNull();
    expect(workDraftError(request(), work({ laborMinutes: 6001 }), ctx)).toBe(SERVICE_WORK_ERRORS.laborMinutes);
    expect(workDraftError(request(), work({ laborMinutes: Number.NaN }), ctx)).toBe(SERVICE_WORK_ERRORS.laborMinutes);
    expect(workDraftError(request(), work({ coverage: "yarim" }), ctx)).toBe(SERVICE_WORK_ERRORS.coverage);
    expect(workDraftError(request(), work({ finding: "x".repeat(1001) }), ctx)).toBe(SERVICE_WORK_ERRORS.finding);
    expect(workRecord(work({ technician: " ", finding: " ", laborMinutes: undefined, coverage: undefined }))).toBeUndefined();
    expect(workRecord(work({ finding: " Kart yanmış " }))).toEqual({ technician: "Okan Demirtaş", finding: "Kart yanmış", laborMinutes: 90, coverage: "paid" });
  });

  it("“Garantili”: makinenin garantisi geçerli ve bütün parçaların nedeni garanti kapsamında olmalı (K-153)", () => {
    expect(workDraftError(request({ parts: [part("uretim-hatasi")] }), work({ coverage: "warranty" }), ctx)).toBeNull();
    expect(workDraftError(request(), work({ coverage: "warranty" }), { ...ctx, warrantyState: "checking" })).toBe(SERVICE_WORK_ERRORS.warrantyNotValid);
    expect(workDraftError(request({ parts: [part("asinma")] }), work({ coverage: "warranty" }), ctx)).toBe(
      "Dijital panel (Normal aşınma (kullanım ömrü doldu)): garanti kapsamı dışında; iş garantili seçilemez.",
    );
    expect(warrantyBlockers(request({ parts: [part("yetkisiz-mudahale", "Fan"), part("uretim-hatasi")] }), "expired")).toEqual([
      SERVICE_WORK_ERRORS.warrantyNotValid,
      "Fan (Yetkisiz müdahale): garantiyi bozar; iş garantili seçilemez.",
    ]);
    // Garantili iste kapsam disi nedenle parca eklenmez.
    const spare: SparePart = { id: "p1", code: "YP-0001", name: "Dijital panel", price: 1000, productIds: ["m1"] };
    const warranted = request({ work: { coverage: "warranty" } });
    expect(partLineError(warranted, spare, { quantity: 1, reason: "darbe" }, "d1")).toBe(SPARE_PART_ERRORS.notCoveredInWarranty);
    expect(partLineError(warranted, spare, { quantity: 1, reason: "uretim-hatasi" }, "d1")).toBeNull();
  });

  it("işçilik süresi saat ve dakikadan; yazımı", () => {
    expect(laborMinutesOf("2", "30")).toBe(150);
    expect(laborMinutesOf("", "45")).toBe(45);
    expect(laborMinutesOf("", "")).toBeUndefined();
    expect(laborMinutesOf("1", "75")).toBeNaN();
    // Yalnizca rakam: "1e2" 100 saat (6000 dk), "0x10" 16 sayilmaz.
    expect(laborMinutesOf("1e2", "")).toBeNaN();
    expect(laborMinutesOf("", "0x10")).toBeNaN();
    expect(laborMinutesOf("1.5", "")).toBeNaN();
    expect(laborMinutesOf(" 2 ", " 05 ")).toBe(125);
    expect([formatMinutes(150), formatMinutes(45), formatMinutes(180)]).toEqual(["2 sa 30 dk", "45 dk", "3 sa"]);
  });

  it("adımların süresi geçmişten: ilk üstlenme ve tamamlanma", () => {
    const events = [
      { at: "2026-12-01T08:00:00.000Z", actor: "Müşteri", action: "created" as const, status: "received" as const },
      { at: "2026-12-01T09:30:00.000Z", actor: "Servis", action: "accepted" as const, status: "accepted" as const },
      { at: "2026-12-01T12:00:00.000Z", actor: "Servis", action: "status" as const, status: "done" as const },
    ];
    expect(requestDurations(request({ status: "done", events }))).toEqual({ toAccept: 90, toFinish: 150, total: 240 });
    expect(requestDurations(request({ events: events.slice(0, 2) }))).toEqual({ toAccept: 90 });
  });
});

describe("ücret satırları", () => {
  it("işçilik (aktif işlem, adet 1–99), kurulum (modelin fiyatı, bir kez), yol (tek yön km, bir kez)", () => {
    const error = (input: Parameters<typeof chargeLineError>[1], patch: Partial<ServiceRequest> = {}) => chargeLineError(request(patch), input, { point: "d1", prices });
    expect(error({ kind: "operation", operationId: "o1", quantity: 2 })).toBeNull();
    expect(error({ kind: "operation", operationId: "o2", quantity: 1 })).toBe(SERVICE_WORK_ERRORS.operation);
    expect(error({ kind: "operation", operationId: "o1", quantity: 0 })).toBe(SERVICE_WORK_ERRORS.quantity);
    expect(error({ kind: "installation" })).toBeNull();
    expect(error({ kind: "installation" }, { productId: "m2" })).toBe(SERVICE_WORK_ERRORS.installationPrice);
    expect(error({ kind: "travel", km: 35.5 })).toBeNull();
    for (const km of [0, -3, 2001, 12.25, Number.NaN]) expect(error({ kind: "travel", km })).toBe(SERVICE_WORK_ERRORS.travelKm);
    const lines = [chargeLine(request(), { kind: "travel", km: 35 }, prices, "a", at, "c1"), chargeLine(request(), { kind: "installation" }, prices, "a", at, "c2")];
    expect(error({ kind: "travel", km: 10 }, { charges: lines })).toBe(SERVICE_WORK_ERRORS.travelTwice);
    expect(error({ kind: "installation" }, { charges: lines })).toBe(SERVICE_WORK_ERRORS.installationTwice);
    expect(error({ kind: "installation" }, { status: "assigned" })).toBe(SERVICE_WORK_ERRORS.notWorking);
    expect(removeChargeError(request({ charges: lines }), "c1", "d1")).toBeNull();
    expect(removeChargeError(request({ charges: lines }), "yok", "d1")).toBe(SERVICE_WORK_ERRORS.lineNotFound);
  });

  it("birim tutarlar fiyat listesinden kopyalanır; yolda km gidiş-dönüş, km ücreti müşteri ve hakedişte aynı", () => {
    expect(chargeLine(request(), { kind: "operation", operationId: "o1", quantity: 2 }, prices, "Usta", at, "c1")).toEqual({
      id: "c1",
      kind: "operation",
      operationId: "o1",
      name: "Arıza tespiti",
      customerUnit: 750,
      serviceUnit: 600,
      quantity: 2,
      at: at.toISOString(),
      actor: "Usta",
    });
    expect(chargeLine(request(), { kind: "installation" }, prices, "Usta", at, "c2")).toMatchObject({ name: "Kurulum", customerUnit: 2000, serviceUnit: 1600, quantity: 1 });
    expect(chargeLine(request(), { kind: "travel", km: 35.5 }, prices, "Usta", at, "c3")).toMatchObject({ name: "Yol ücreti", customerUnit: 15, serviceUnit: 15, quantity: 71 });
  });

  it("denetim atlanıp fiyat listede yoksa satır yazılmaz; hata açıktır", () => {
    expect(() => chargeLine(request(), { kind: "operation", operationId: "yok", quantity: 1 }, prices, "a", at, "c1")).toThrow(SERVICE_WORK_ERRORS.operation);
    expect(() => chargeLine(request({ productId: "m2" }), { kind: "installation" }, prices, "a", at, "c2")).toThrow(SERVICE_WORK_ERRORS.installationPrice);
  });
});

describe("tutarlar", () => {
  const charges = [
    chargeLine(request(), { kind: "operation", operationId: "o1", quantity: 1 }, prices, "a", at, "c1"),
    chargeLine(request(), { kind: "travel", km: 35 }, prices, "a", at, "c2"),
  ];
  const parts = [part("uretim-hatasi")];

  it("garanti dışı: müşteri parça + ücretlerin müşteri fiyatını öder; Zenweld ödemez", () => {
    // Parca 2 × 1.000 = 2.000; iscilik 750; yol 70 km × 15 = 1.050.
    expect(serviceCosts({ parts, charges, work: { coverage: "paid" } })).toEqual({ parts: 2000, chargesCustomer: 1800, chargesService: 1650, customerPays: 3800, zenweldPays: 0 });
  });

  it("garantili: müşteri ödemez; Zenweld parça bedeli + hakedişi öder (K-149)", () => {
    expect(serviceCosts({ parts, charges, work: { coverage: "warranty" } })).toEqual({ parts: 2000, chargesCustomer: 1800, chargesService: 1650, customerPays: 0, zenweldPays: 3650 });
  });

  it("karar yoksa kimin ödeyeceği yok", () => {
    expect(serviceCosts({ parts, charges })).toEqual({ parts: 2000, chargesCustomer: 1800, chargesService: 1650 });
  });

  it("kuruşlu fiyatlarda satır ve toplam tutarlar kuruşa yuvarlanır (kod incelemesi 11.3)", () => {
    const kurus: ServicePriceList = {
      ...prices,
      operations: [{ id: "o3", name: "Kart onarımı", customerPrice: 1234.35, servicePay: 987.65, active: true }],
      kmPrice: 7.35,
    };
    const lines = [
      // 1.234,35 × 3 = 3.703,05 (hakediş 987,65 × 3 = 2.962,95)
      chargeLine(request(), { kind: "operation", operationId: "o3", quantity: 3 }, kurus, "a", at, "c1"),
      // 12,1 km tek yön → 24,2 km × 7,35 = 177,87
      chargeLine(request(), { kind: "travel", km: 12.1 }, kurus, "a", at, "c2"),
    ];
    // Parça 7,35 × 9 = 66,15.
    const kurusParts = [{ ...part("uretim-hatasi"), unitPrice: 7.35, quantity: 9 }];
    expect(serviceCosts({ parts: kurusParts, charges: lines, work: { coverage: "paid" } })).toEqual({
      parts: 66.15,
      chargesCustomer: 3880.92,
      chargesService: 3140.82,
      customerPays: 3947.07,
      zenweldPays: 0,
    });
    expect(serviceCosts({ parts: kurusParts, charges: lines, work: { coverage: "warranty" } })).toMatchObject({
      customerPays: 0,
      zenweldPays: 3206.97,
    });
  });
});

describe("örnek veri kurallara uyar (kod incelemesi 4.10)", () => {
  const db = createSeedDatabase();
  const today = turkeyDateKey();
  const worked = db.serviceRequests.filter((r) => r.work);

  it("garantili işin makinesinin garantisi geçerli ve bütün parçalar garanti kapsamında (K-153)", () => {
    const warranty = worked.filter((r) => r.work?.coverage === "warranty");
    expect(warranty.length).toBeGreaterThan(0);
    for (const r of warranty) expect([r.code, warrantyBlockers(r, serialWarranty(r.serialNumber, db.warranties, today).state)]).toEqual([r.code, []]);
  });

  it("garantisi olmayan makinenin işi garanti dışı; tamamlanan her iş tamamlanabilir (K-154)", () => {
    const noWarranty = worked.filter((r) => serialWarranty(r.serialNumber, db.warranties, today).state !== "valid");
    expect(noWarranty.length).toBeGreaterThan(0);
    for (const r of noWarranty) expect([r.code, r.work?.coverage]).toEqual([r.code, "paid"]);
    for (const r of db.serviceRequests.filter((x) => x.status === "done")) expect([r.code, completionError(r)]).toEqual([r.code, null]);
  });
});
