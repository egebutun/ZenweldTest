import { describe, expect, it } from "vitest";
import {
  INVOICE_DECISION_ERRORS,
  invoiceCheckList,
  invoiceDecisionError,
  invoiceDecisionFields,
  invoiceWarnings,
  isWarrantyValid,
  newInvoiceFields,
  turkeyDateKey,
  type MachineSerial,
  type WarrantyRecord,
} from "@zenweld/data";
import { decideInvoice, findWarranty, registerWarranty, submitNewInvoice } from "@zenweld/store";

/* Fatura Kontrol, adim 2.3 (docs/IS-KURALLARI.md › 10; KARARLAR K-133, K-142) */

const base: WarrantyRecord = {
  id: "w-a",
  serialNumber: "ZW-1",
  categorySlug: "mig",
  productId: "p-mig",
  ownerName: "Ali Veli",
  email: "ali@ornek.com",
  phone: "0555",
  city: "Konya",
  postalCode: "42000",
  address: "Adres",
  sellerTaxNumber: "3900000015",
  registeredAt: "2026-11-20T10:00:00+03:00",
  expiresAt: "2028-11-20",
  extended: false,
  proof: "invoice",
  check: "pending",
  purchaseDate: "2026-11-14",
  startsAt: "2026-11-20",
  invoiceNo: "BH-147",
};
const serial: MachineSerial = {
  id: "ms-1",
  serialNumber: "ZW-1",
  sapItemCode: "ZW1",
  productId: "p-mig",
  soldAt: "2026-11-01",
  buyerName: "Başak Hırdavat",
  buyerTaxNumber: "3900000015",
  buyerKind: "dealer",
  createdAt: "2026-11-01T00:00:00Z",
};
const names: Record<string, string> = { "p-mig": "MIG 250", "p-tig": "TIG 200" };
const productName = (id: string) => names[id] ?? id;
const codes = (w: WarrantyRecord, s: MachineSerial | undefined, all: WarrantyRecord[] = [w]) =>
  invoiceWarnings(w, { serial: s, warranties: all, productName }).map((x) => x.code);

describe("sistemin uyarıları", () => {
  it("satış kaydıyla uyumlu kayıtta uyarı yok", () => {
    expect(codes(base, serial)).toEqual([]);
  });

  it("seri numarası satış kayıtlarında yok", () => {
    expect(codes(base, undefined)).toEqual(["serial-not-found"]);
  });

  it("model uyuşmuyor; SAP kalemi sitede eşleşmiyorsa ayrı uyarı", () => {
    expect(codes({ ...base, productId: "p-tig" }, serial)).toEqual(["model-mismatch"]);
    expect(invoiceWarnings({ ...base, productId: "p-tig" }, { serial, warranties: [], productName })[0].text).toBe(
      "Model uyuşmuyor: SAP'ta MIG 250, kayıtta TIG 200.",
    );
    expect(codes(base, { ...serial, productId: undefined, itemName: "Özel" })).toEqual(["item-not-matched"]);
  });

  it("fatura tarihi makinenin Zenweld'den çıkışından önce", () => {
    expect(codes({ ...base, purchaseDate: "2026-10-31" }, serial)).toEqual(["invoice-before-shipment"]);
    expect(codes({ ...base, purchaseDate: "2026-11-01" }, serial)).toEqual([]);
  });

  it("satıcı VKN makinenin satıldığı bayininki değil (alt satıcı olabilir); son kullanıcıya satışta bakılmaz", () => {
    expect(codes({ ...base, sellerTaxNumber: "4800000777" }, serial)).toEqual(["seller-mismatch"]);
    expect(codes({ ...base, sellerTaxNumber: "4800000777" }, { ...serial, buyerKind: "customer" })).toEqual([]);
  });

  it("aynı satıcının aynı fatura numarası başka kayıtta (büyük/küçük harf ve boşluk önemsiz)", () => {
    const other = { ...base, id: "w-b", serialNumber: "ZW-2", invoiceNo: " bh-147 " };
    expect(codes(base, serial, [base, other])).toEqual(["duplicate-invoice"]);
    // Turkce i/I farki da gozetilmez: "gib…" ile "GIB…" ve "GİB…" ayni (kod incelemesi 4.3).
    const gib = { ...base, invoiceNo: "GIB2026000000123" };
    for (const no of ["gib2026000000123", "GİB2026000000123"]) {
      expect(codes(gib, serial, [gib, { ...other, invoiceNo: no }]), no).toEqual(["duplicate-invoice"]);
    }
    // Baska saticinin ayni numarasi ayni fatura degildir.
    expect(codes(base, serial, [base, { ...other, sellerTaxNumber: "4800000777" }])).toEqual([]);
  });
});

describe("karar", () => {
  it("ret ve yeni fatura isteminde not zorunlu; onayda değil; faturasız kayıtta karar yok", () => {
    expect(invoiceDecisionError(base, "approve", "")).toBeNull();
    expect(invoiceDecisionError(base, "reject", " ")).toBe(INVOICE_DECISION_ERRORS.rejectNote);
    expect(invoiceDecisionError(base, "request", "")).toBe(INVOICE_DECISION_ERRORS.requestNote);
    expect(invoiceDecisionError({ proof: "sap" }, "approve", "")).toBe(INVOICE_DECISION_ERRORS.notInvoice);
    expect(invoiceDecisionError({}, "approve", "")).toBe(INVOICE_DECISION_ERRORS.notInvoice);
  });

  it("kararla durum, not, an ve karar sahibi yazılır", () => {
    const at = new Date("2026-11-25T09:00:00Z");
    expect(invoiceDecisionFields("request", " Fatura okunmuyor ", "Yönetici · Ege", at)).toEqual({
      check: "invoice-requested",
      checkNote: "Fatura okunmuyor",
      checkedAt: "2026-11-25T09:00:00.000Z",
      checkedBy: "Yönetici · Ege",
    });
    expect(invoiceDecisionFields("approve", "", "Merkez servis · Ali", at).checkNote).toBeUndefined();
  });

  it("reddedilen kaydın garantisi geçersiz; bitiş günü dahil geçerli", () => {
    expect(isWarrantyValid(base, "2028-11-20")).toBe(true);
    expect(isWarrantyValid(base, "2028-11-21")).toBe(false);
    expect(isWarrantyValid({ ...base, check: "rejected" }, "2026-12-01")).toBe(false);
    expect(isWarrantyValid({ ...base, check: "invoice-requested" }, "2026-12-01")).toBe(true);
    expect(isWarrantyValid({ expiresAt: "2028-11-20" }, "2026-12-01")).toBe(true);
  });
});

describe("liste", () => {
  const rows: WarrantyRecord[] = [
    { ...base, id: "w-1", registeredAt: "2026-11-21T10:00:00Z" },
    { ...base, id: "w-2", registeredAt: "2026-11-19T10:00:00Z" },
    { ...base, id: "w-3", check: "approved", checkedAt: "2026-11-22T10:00:00Z" },
    { ...base, id: "w-4", check: "rejected", checkedAt: "2026-11-24T10:00:00Z" },
    { ...base, id: "w-5", proof: "sap", check: "approved" },
    { ...base, id: "w-6", proof: undefined, check: undefined },
  ];

  it("yalnızca faturalı kayıtlar; bekleyenler en eski kayıttan; kararlılar son karardan geriye", () => {
    expect(invoiceCheckList(rows, "pending").map((w) => w.id)).toEqual(["w-2", "w-1"]);
    expect(invoiceCheckList(rows, "all").map((w) => w.id)).toEqual(["w-4", "w-3", "w-1", "w-2"]);
    expect(invoiceCheckList(rows, "rejected").map((w) => w.id)).toEqual(["w-4"]);
  });

  it("tarihler yazılışa göre değil zamana göre sıralanır (örnek veride +03:00, yenilerde Z)", () => {
    // 21:38 Z = 00:38 (+03:00) ertesi gün: metin sırasında yanlış yere düşerdi.
    const mixed: WarrantyRecord[] = [
      { ...base, id: "w-eski", registeredAt: "2026-11-13T00:33:00+03:00" },
      { ...base, id: "w-yeni", registeredAt: "2026-11-12T21:38:12.000Z" },
      { ...base, id: "w-k1", check: "approved", checkedAt: "2026-11-13T00:33:00+03:00" },
      { ...base, id: "w-k2", check: "approved", checkedAt: "2026-11-12T21:38:12.000Z" },
    ];
    expect(invoiceCheckList(mixed, "pending").map((w) => w.id)).toEqual(["w-eski", "w-yeni"]);
    expect(invoiceCheckList(mixed, "approved").map((w) => w.id)).toEqual(["w-k2", "w-k1"]);
  });

  it("açık servis talebi olan makine bekleyenlerde en üstte (K-143)", () => {
    const urgent = [{ ...rows[0], serialNumber: "zw-2026-555555" }, ...rows.slice(1)];
    expect(invoiceCheckList(urgent, "pending", new Set(["ZW-2026-555555"])).map((w) => w.id)).toEqual(["w-1", "w-2"]);
  });
});

describe("yeni fatura", () => {
  const requested: WarrantyRecord = { ...base, check: "invoice-requested", checkNote: "Okunmuyor", checkedBy: "Yönetici · Ege", checkedAt: "2026-11-25T09:00:00Z" };
  const at = new Date("2026-12-01T09:00:00Z");
  const form = { invoiceNo: "BH-200", invoiceDate: "2026-11-15", sellerTaxNumber: "3900000015", hasInvoiceFile: true };

  it("yalnızca yeni fatura istenen kayıtta; fatura kuralları aynı", () => {
    expect(newInvoiceFields(base, form, { forceTaxNumbers: [], at })).toEqual({ ok: false, problem: "notRequested" });
    expect(newInvoiceFields(requested, { ...form, hasInvoiceFile: false }, { forceTaxNumbers: [], at })).toEqual({ ok: false, problem: "invoiceFileRequired" });
    expect(newInvoiceFields(requested, { ...form, invoiceDate: "2026-12-02" }, { forceTaxNumbers: [], at })).toEqual({ ok: false, problem: "invoiceDateFuture" });
  });

  it("kayıt yeniden Kontrol bekliyor; not silinir; garanti yeni fatura tarihine göre yeniden hesaplanır", () => {
    const ok = newInvoiceFields(requested, form, { product: { warrantyMonths: 24 }, forceTaxNumbers: [], at });
    expect(ok).toEqual({
      ok: true,
      fields: {
        invoiceNo: "BH-200",
        sellerTaxNumber: "3900000015",
        purchaseDate: "2026-11-15",
        startsAt: "2026-11-20",
        expiresAt: "2028-11-20",
        extended: false,
        check: "pending",
        checkNote: undefined,
        checkedAt: undefined,
        checkedBy: undefined,
      },
    });
    // Yeni fatura kayittan 30 gunden eskiyse garanti fatura tarihinden baslar.
    const late = newInvoiceFields(requested, { ...form, invoiceDate: "2026-09-01" }, { product: { warrantyMonths: 24 }, forceTaxNumbers: [], at });
    expect(late.ok && [late.fields.startsAt, late.fields.expiresAt]).toEqual(["2026-09-01", "2028-09-01"]);
    // Yeni fatura kayit gununden sonra tarihliyse garanti faturadan once baslamaz (kod incelemesi 4.5).
    const after = newInvoiceFields(requested, { ...form, invoiceDate: "2026-11-25" }, { product: { warrantyMonths: 24 }, forceTaxNumbers: [], at });
    expect(after.ok && [after.fields.startsAt, after.fields.expiresAt]).toEqual(["2026-11-25", "2028-11-25"]);
  });

  it("Force +1 yıl yeni faturaya göre yeniden hesaplanır (K-166): Force serisi, Force bayisinin faturası, 30 gün içinde", () => {
    const force = { warrantyMonths: 24, filterValues: { "model-serisi": ["force"] } };
    const fields = (patch: Partial<typeof form>, product: { warrantyMonths: number; filterValues?: Record<string, string[]> } = force) => {
      const plan = newInvoiceFields(requested, { ...form, ...patch }, { product, forceTaxNumbers: ["3900000015"], at });
      return plan.ok && [plan.fields.extended, plan.fields.expiresAt];
    };
    expect(fields({})).toEqual([true, "2029-11-20"]);
    // Baska saticinin faturasi, Force serisi olmayan makine ya da gec fatura: +1 yil yok (once verilmis olsa da).
    expect(fields({ sellerTaxNumber: "1234567890" })).toEqual([false, "2028-11-20"]);
    expect(fields({}, { warrantyMonths: 24 })).toEqual([false, "2028-11-20"]);
    expect(fields({ invoiceDate: "2026-09-01" })).toEqual([false, "2028-09-01"]);
  });
});

describe("demo deposu", () => {
  const form = {
    serialNumber: "zw-kontrol-0001",
    categorySlug: "mig-gazalti-kaynak-makineleri",
    productId: "p-ultimate-250-mtc",
    ownerName: "Test",
    email: "kontrol@ornek.com",
    phone: "0555",
    city: "Konya",
    postalCode: "42000",
    address: "Adres",
    invoiceNo: "A-1",
    invoiceDate: turkeyDateKey(new Date()),
    sellerTaxNumber: "1234567890",
    extended: false,
  };
  const file = { url: "data:application/pdf;base64,JVBERi0xLjQKJSVFT0YK", name: "fatura.pdf", size: 15 };

  it("karar kayda yazılır; yeni fatura seri no ve kayıttaki e-postayla yüklenir, kayıt yeniden Kontrol bekliyor", () => {
    const saved = registerWarranty(form, file);
    if (!saved || typeof saved !== "object") throw new Error("kayıt yok");
    expect(decideInvoice(saved.id, "reject", "", "Yönetici · Ege")).toBe(INVOICE_DECISION_ERRORS.rejectNote);
    const decided = decideInvoice(saved.id, "request", "Fatura okunmuyor", "Merkez servis · Ali");
    expect(typeof decided === "object" && [decided.check, decided.checkNote, decided.checkedBy]).toEqual([
      "invoice-requested",
      "Fatura okunmuyor",
      "Merkez servis · Ali",
    ]);
    const invoice = { serialNumber: "ZW-KONTROL-0001", invoiceNo: "A-2", invoiceDate: form.invoiceDate, sellerTaxNumber: "1234567890", hasInvoiceFile: true };
    expect(submitNewInvoice({ ...invoice, email: "baska@ornek.com" }, file)).toBe("notFound");
    const next = submitNewInvoice({ ...invoice, email: " KONTROL@ornek.com" }, file);
    expect(typeof next === "object" && next && [next.check, next.invoiceNo, next.checkNote, next.checkedBy]).toEqual(["pending", "A-2", undefined, undefined]);
    // Ikinci kez yuklenemez: yeni fatura artik istenmiyor.
    expect(submitNewInvoice({ ...invoice, email: "kontrol@ornek.com" }, file)).toBe("notRequested");
    expect(findWarranty("zw-kontrol-0001")?.check).toBe("pending");
  });
});
