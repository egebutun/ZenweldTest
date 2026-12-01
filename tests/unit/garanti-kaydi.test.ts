import { describe, expect, it } from "vitest";
import {
  INVOICE_FILE,
  INVOICE_FILE_ERRORS,
  WARRANTY_CHECK_LABELS,
  checkInvoiceFile,
  daysBetween,
  invoiceFileKey,
  isInvoiceKey,
  isUploadKey,
  planWarranty,
  siteOrderEmail,
  turkeyDateKey,
  warrantyBasis,
  warrantyCheckOf,
  warrantyTerms,
  type WarrantyForm,
} from "@zenweld/data";

/* docs/IS-KURALLARI.md › 10. Garanti (KARARLAR K-133, K-139) */

const products = [
  { id: "p-mig", name: "MIG 250", categorySlug: "mig", active: true, warrantyMonths: 24 },
  { id: "p-eski", name: "Eski Model", categorySlug: "mig", active: false, warrantyMonths: 24 },
];
const at = new Date("2026-11-20T10:00:00+03:00");
const form = (patch: Partial<WarrantyForm> = {}): WarrantyForm => ({
  ownerName: " Ad Soyad ",
  email: "Ad@Ornek.com",
  phone: "0555",
  city: "Konya",
  postalCode: "42000",
  address: "Adres",
  serialNumber: " zw-1 ",
  categorySlug: "mig",
  productId: "p-mig",
  extended: true,
  invoiceNo: "A-100",
  invoiceDate: "2026-11-01",
  sellerTaxNumber: "1234567890",
  hasInvoiceFile: true,
  ...patch,
});

describe("garanti başlangıcı: 30 gün kuralı", () => {
  it("örnek: fatura 01.11.2026, kayıt 20.11.2026 → 20.11.2026'da başlar, 20.11.2028'de biter (uzatmayla 20.11.2029)", () => {
    expect(warrantyTerms({ registeredDay: "2026-11-20", purchaseDate: "2026-11-01", months: 24, extended: false })).toMatchObject({
      startsAt: "2026-11-20",
      expiresAt: "2028-11-20",
      late: false,
      extensionAllowed: true,
    });
    expect(warrantyTerms({ registeredDay: "2026-11-20", purchaseDate: "2026-11-01", months: 24, extended: true }).expiresAt).toBe("2029-11-20");
  });

  it("örnek: fatura 01.05.2024, kayıt 30.11.2026 → garanti fatura tarihinden, 01.05.2026'da bitmiş; uzatma yok", () => {
    expect(warrantyTerms({ registeredDay: "2026-11-30", purchaseDate: "2024-05-01", months: 24, extended: true })).toMatchObject({
      startsAt: "2024-05-01",
      expiresAt: "2026-05-01",
      extended: false,
      extensionAllowed: false,
      late: true,
    });
  });

  it("30. gün dahil kayıt gününden başlar; 31. gün geç sayılır", () => {
    expect(warrantyTerms({ registeredDay: "2026-12-01", purchaseDate: "2026-11-01", months: 24, extended: true }).late).toBe(false);
    expect(warrantyTerms({ registeredDay: "2026-12-02", purchaseDate: "2026-11-01", months: 24, extended: true }).late).toBe(true);
    expect(daysBetween("2026-11-01", "2026-12-01")).toBe(30);
  });

  it("satış tarihi bilinmiyorsa kayıt gününden başlar; Türkiye günü kullanılır", () => {
    expect(warrantyTerms({ registeredDay: "2026-11-20", months: 24, extended: false })).toMatchObject({ startsAt: "2026-11-20", late: false });
    // 15.03 00:30 Turkiye = 14.03 21:30 UTC.
    expect(turkeyDateKey(new Date("2026-03-15T00:30:00+03:00"))).toBe("2026-03-15");
  });
});

describe("seri numarasının satış kaydı", () => {
  it("Zenweld'in doğrudan satışı (alıcı son kullanıcı): fatura gerekmez, satış tarihi SAP'tan", () => {
    expect(warrantyBasis({ buyerKind: "customer", productId: "p-mig", soldAt: "2026-11-10" })).toEqual({ found: true, direct: true, productId: "p-mig", saleDate: "2026-11-10" });
    expect(warrantyBasis({ buyerKind: "dealer", productId: "p-mig", soldAt: "2026-11-10" })).toEqual({ found: true, direct: false, productId: "p-mig", saleDate: undefined });
    expect(warrantyBasis(undefined)).toEqual({ found: false, direct: false });
  });
});

describe("garanti kaydı", () => {
  it("bayiden alınan makine: fatura zorunlu; kayıt Kontrol bekliyor; 30 gün içinde uzatma verilir", () => {
    const plan = planWarranty(form(), { serial: { buyerKind: "dealer", productId: "p-mig", soldAt: "2026-10-01" }, products, registeredAt: at });
    expect(plan.ok && plan.record).toMatchObject({
      serialNumber: "ZW-1",
      ownerName: "Ad Soyad",
      email: "ad@ornek.com",
      productId: "p-mig",
      proof: "invoice",
      check: "pending",
      invoiceNo: "A-100",
      purchaseDate: "2026-11-01",
      startsAt: "2026-11-20",
      expiresAt: "2029-11-20",
      extended: true,
    });
  });

  it("doğrudan satış: fatura alanları yok sayılır, kayıt onaylı; model satış kaydından gelir", () => {
    const plan = planWarranty(form({ categorySlug: "", productId: "", invoiceNo: "", invoiceDate: "", sellerTaxNumber: "", hasInvoiceFile: false }), {
      serial: { buyerKind: "customer", productId: "p-mig", soldAt: "2026-09-01" },
      products,
      registeredAt: at,
    });
    expect(plan.ok && plan.record).toMatchObject({
      productId: "p-mig",
      proof: "sap",
      check: "approved",
      sellerTaxNumber: "",
      purchaseDate: "2026-09-01",
      // Satistan 80 gun sonra kayit: garanti satis tarihinden, uzatmasiz.
      startsAt: "2026-09-01",
      expiresAt: "2028-09-01",
      extended: false,
    });
    expect(plan.ok && "invoiceNo" in plan.record).toBe(false);
  });

  it("sitede satılan makine: e-posta siparişteki e-postayla aynı olmalı (büyük/küçük harf önemsiz; K-152)", () => {
    const orders = [{ code: "SIP-2026-00001", email: "ad@ornek.com" }];
    const serial = { buyerKind: "customer" as const, productId: "p-mig", soldAt: "2026-11-10", orderCode: "SIP-2026-00001" };
    expect(siteOrderEmail(serial, orders)).toBe("ad@ornek.com");
    // Fiziki satis ya da sitede bulunmayan siparis: karsilastirilmaz.
    expect(siteOrderEmail({ orderCode: undefined }, orders)).toBeUndefined();
    expect(siteOrderEmail({ orderCode: "SIP-YOK" }, orders)).toBeUndefined();
    const orderEmail = siteOrderEmail(serial, orders);
    const plan = (email: string, order: { email?: string } = { email: orderEmail }, buyerKind: "customer" | "dealer" = "customer") => {
      const result = planWarranty(form({ email }), { serial: { ...serial, buyerKind }, orderEmail: order.email, products, registeredAt: at });
      return result.ok ? result.record.check : result.problem;
    };
    expect(plan(" AD@ornek.com ")).toBe("approved");
    expect(plan("baskasi@ornek.com")).toBe("orderEmailMismatch");
    expect(plan("baskasi@ornek.com", {})).toBe("approved");
    // Bayiye satilan makinede fatura yolu gecerli; siparisle karsilastirilmaz.
    expect(plan("baskasi@ornek.com", { email: "ad@ornek.com" }, "dealer")).toBe("pending");
    // Bos e-posta once "required".
    expect(plan("")).toBe("required");
  });

  it("seri numarası satış kayıtlarında yoksa model formdan; fatura zorunlu", () => {
    const plan = planWarranty(form(), { products, registeredAt: at });
    expect(plan.ok && [plan.record.productId, plan.record.check]).toEqual(["p-mig", "pending"]);
    expect(planWarranty(form({ productId: "p-eski" }), { products, registeredAt: at })).toEqual({ ok: false, problem: "required" });
  });

  it("eksik ya da yanlış bilgi: ilk sorun döner", () => {
    const problem = (patch: Partial<WarrantyForm>) => {
      const plan = planWarranty(form(patch), { products, registeredAt: at });
      return plan.ok ? "kaydedildi" : plan.problem;
    };
    expect(problem({ address: " " })).toBe("required");
    expect(problem({ postalCode: "420" })).toBe("invalidPostalCode");
    expect(problem({ invoiceNo: "" })).toBe("invoiceNoRequired");
    expect(problem({ invoiceDate: "2026-02-31" })).toBe("invoiceDateInvalid");
    expect(problem({ invoiceDate: "2026-11-21" })).toBe("invoiceDateFuture");
    expect(problem({ sellerTaxNumber: "123" })).toBe("invalidSellerTaxNumber");
    expect(problem({ hasInvoiceFile: false })).toBe("invoiceFileRequired");
  });

  it("kontrol durumu etiketleri: eski kayıtta durum yok", () => {
    expect(warrantyCheckOf({})).toBe("legacy");
    expect(Object.values(WARRANTY_CHECK_LABELS)).toEqual(["Onaylı", "Kontrol bekliyor", "Yeni fatura bekleniyor", "Reddedildi", "Eski kayıt"]);
  });
});

describe("fatura dosyası", () => {
  const bytes = (text: string) => new TextEncoder().encode(text);

  it("fotoğraf ya da PDF; tür dosyanın içeriğinden; boyut sınırı", () => {
    expect(checkInvoiceFile(bytes("%PDF-1.4\n"))).toEqual({ ok: true, ext: "pdf" });
    expect(checkInvoiceFile(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toEqual({ ok: true, ext: "jpg" });
    expect(checkInvoiceFile(bytes("merhaba"))).toEqual({ ok: false, error: INVOICE_FILE_ERRORS.type });
    expect(checkInvoiceFile(new Uint8Array(INVOICE_FILE.demoMaxBytes + 1), INVOICE_FILE.demoMaxBytes)).toEqual({ ok: false, error: INVOICE_FILE_ERRORS.demoSize });
  });

  it("depo anahtarı fatura/…; herkese açık /dosya adresinden sunulmaz", () => {
    const key = invoiceFileKey(new Date("2026-11-20T10:00:00Z"), "0123456789abcdef", "pdf");
    expect(key).toBe("fatura/2026/11/0123456789abcdef.pdf");
    expect(isInvoiceKey(key)).toBe(true);
    expect(isUploadKey(key)).toBe(false);
  });
});
