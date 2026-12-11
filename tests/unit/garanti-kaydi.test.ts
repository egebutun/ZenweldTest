import { describe, expect, it } from "vitest";
import {
  INVOICE_FILE,
  INVOICE_FILE_ERRORS,
  WARRANTY_CHECK_LABELS,
  checkInvoiceFile,
  daysBetween,
  forceBonusEligible,
  forceDealerTaxNumbers,
  forceSellersOf,
  invoiceFileKey,
  isForceSeries,
  isInvoiceKey,
  isServiceableProduct,
  isUploadKey,
  normalizeRequestCode,
  normalizeSerial,
  planWarranty,
  siteOrderEmail,
  turkeyDateKey,
  warrantyBasis,
  warrantyCheckOf,
  warrantyTerms,
  type WarrantyForm,
} from "@zenweld/data";

/* docs/IS-KURALLARI.md › 10. Garanti (KARARLAR K-133, K-139, K-166) */

const FORCE = { "model-serisi": ["force"] };
const products = [
  { id: "p-mig", name: "MIG 250", categorySlug: "mig", active: true, warrantyMonths: 24 },
  { id: "p-eski", name: "Eski Model", categorySlug: "mig", active: false, warrantyMonths: 24 },
  { id: "p-kalkan", name: "Satıştan Kalkan", categorySlug: "mig", active: false, discontinued: true, warrantyMonths: 24 },
  { id: "p-force", name: "ForceMIG 200", categorySlug: "mig", active: true, warrantyMonths: 24, filterValues: FORCE },
];
/** Panelde Force Bayi isaretli bayinin VKN'si (formdaki varsayilan satici VKN degil). */
const FORCE_VKN = "3900000031";
const at = new Date("2026-11-20T10:00:00+03:00");
const ctx = { products, forceTaxNumbers: [FORCE_VKN], registeredAt: at };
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
  invoiceNo: "A-100",
  invoiceDate: "2026-11-01",
  sellerTaxNumber: "1234567890",
  hasInvoiceFile: true,
  ...patch,
});

describe("garanti başlangıcı: 30 gün kuralı", () => {
  it("örnek: fatura 01.11.2026, kayıt 20.11.2026 → 20.11.2026'da başlar, 20.11.2028'de biter (Force +1 yılla 20.11.2029)", () => {
    expect(warrantyTerms({ registeredDay: "2026-11-20", purchaseDate: "2026-11-01", months: 24, forceBonus: false })).toMatchObject({
      startsAt: "2026-11-20",
      expiresAt: "2028-11-20",
      late: false,
    });
    expect(warrantyTerms({ registeredDay: "2026-11-20", purchaseDate: "2026-11-01", months: 24, forceBonus: true }).expiresAt).toBe("2029-11-20");
  });

  it("örnek: fatura 01.05.2024, kayıt 30.11.2026 → garanti fatura tarihinden, 01.05.2026'da bitmiş; Force hakkı olsa da +1 yıl yok", () => {
    expect(warrantyTerms({ registeredDay: "2026-11-30", purchaseDate: "2024-05-01", months: 24, forceBonus: true })).toMatchObject({
      startsAt: "2024-05-01",
      expiresAt: "2026-05-01",
      extended: false,
      late: true,
    });
  });

  it("30. gün dahil kayıt gününden başlar; 31. gün geç sayılır", () => {
    expect(warrantyTerms({ registeredDay: "2026-12-01", purchaseDate: "2026-11-01", months: 24, forceBonus: true }).late).toBe(false);
    expect(warrantyTerms({ registeredDay: "2026-12-02", purchaseDate: "2026-11-01", months: 24, forceBonus: true }).late).toBe(true);
    expect(daysBetween("2026-11-01", "2026-12-01")).toBe(30);
  });

  it("satış tarihi bilinmiyorsa kayıt gününden başlar; Türkiye günü kullanılır", () => {
    expect(warrantyTerms({ registeredDay: "2026-11-20", months: 24, forceBonus: false })).toMatchObject({ startsAt: "2026-11-20", late: false });
    // 15.03 00:30 Turkiye = 14.03 21:30 UTC.
    expect(turkeyDateKey(new Date("2026-03-15T00:30:00+03:00"))).toBe("2026-03-15");
  });
});

describe("satıştan kalkan makine (K-169)", () => {
  it("yayındaki ve satıştan kalkmış makine seçilir; hiç yayınlanmamış taslak seçilmez", () => {
    expect(isServiceableProduct({ active: true })).toBe(true);
    expect(isServiceableProduct({ active: false, discontinued: true })).toBe(true);
    expect(isServiceableProduct({ active: false })).toBe(false);
    expect(isServiceableProduct({ active: false, discontinued: false })).toBe(false);
  });

  it("garanti kaydı: formda satıştan kalkan model seçilebilir, taslak seçilemez; satış kaydındaki model de", () => {
    const kept = planWarranty(form({ productId: "p-kalkan" }), ctx);
    expect(kept.ok && kept.record.productId).toBe("p-kalkan");
    expect(planWarranty(form({ productId: "p-eski" }), ctx)).toMatchObject({ ok: false });
    const fromSale = planWarranty(form({ productId: "" }), { serial: { buyerKind: "dealer", productId: "p-kalkan", soldAt: "2026-11-01" }, ...ctx });
    expect(fromSale.ok && fromSale.record.productId).toBe("p-kalkan");
  });
});

describe("Force serisi +1 yıl (K-166)", () => {
  const dealers = [
    { forceDealer: true, taxNumber: FORCE_VKN },
    { forceDealer: true, taxNumber: undefined },
    { forceDealer: false, taxNumber: "3900000023" },
  ];
  it("Force serisi: ürünün Model Serisi filtresinde Force; Force bayilerinin VKN'leri", () => {
    expect(isForceSeries({ filterValues: FORCE })).toBe(true);
    expect(isForceSeries({ filterValues: { "model-serisi": ["ultimate"] } })).toBe(false);
    expect(isForceSeries({})).toBe(false);
    expect(isForceSeries(undefined)).toBe(false);
    expect(forceDealerTaxNumbers(dealers)).toEqual([FORCE_VKN]);
    // Fatura Kontrol'deki "Satici" satiri icin ad ve VKN.
    expect(forceSellersOf(dealers.map((d, i) => ({ ...d, name: `Bayi ${i + 1}` })))).toEqual([{ taxNumber: FORCE_VKN, name: "Bayi 1" }]);
  });

  it("hak: Force serisi ve (Force bayisinin faturası ya da Zenweld'in doğrudan satışı)", () => {
    const force = { filterValues: FORCE };
    const eligible = (patch: Partial<Parameters<typeof forceBonusEligible>[0]>) =>
      forceBonusEligible({ product: force, sellerTaxNumber: FORCE_VKN, directSale: false, forceTaxNumbers: [FORCE_VKN], ...patch });
    expect(eligible({})).toBe(true);
    expect(eligible({ sellerTaxNumber: ` ${FORCE_VKN} ` })).toBe(true);
    expect(eligible({ sellerTaxNumber: "1234567890" })).toBe(false);
    expect(eligible({ sellerTaxNumber: "" })).toBe(false);
    expect(eligible({ sellerTaxNumber: "", directSale: true })).toBe(true);
    // Force serisi olmayan makine Force bayisinden alinsa da almaz.
    expect(eligible({ product: {} })).toBe(false);
    expect(eligible({ product: {}, directSale: true })).toBe(false);
  });

  it("Force bayisinin faturası, 30 gün içinde kayıt → +12 ay (24 + 12 = 36 ay); müşteri bir şey seçmez", () => {
    const plan = planWarranty(form({ productId: "p-force", sellerTaxNumber: FORCE_VKN }), { serial: { buyerKind: "dealer", productId: "p-force", soldAt: "2026-10-01" }, ...ctx });
    expect(plan.ok && [plan.record.extended, plan.record.startsAt, plan.record.expiresAt]).toEqual([true, "2026-11-20", "2029-11-20"]);
    expect(plan.ok && plan.terms.extended).toBe(true);
  });

  it("Force serisi ama başka satıcının (alt satıcı, Force olmayan bayi) faturası → +1 yıl yok", () => {
    const plan = planWarranty(form({ productId: "p-force" }), { serial: { buyerKind: "dealer", productId: "p-force", soldAt: "2026-10-01" }, ...ctx });
    expect(plan.ok && [plan.record.extended, plan.record.expiresAt]).toEqual([false, "2028-11-20"]);
  });

  it("Force bayisinin faturası ama 30 günden geç kayıt → garanti fatura tarihinden, +1 yıl yok", () => {
    const plan = planWarranty(form({ productId: "p-force", sellerTaxNumber: FORCE_VKN, invoiceDate: "2026-09-01" }), { ...ctx });
    expect(plan.ok && [plan.record.extended, plan.record.startsAt, plan.record.expiresAt]).toEqual([false, "2026-09-01", "2028-09-01"]);
  });

  it("sitemizden alınan Force makinesi (satış kaydında site siparişi), 30 gün içinde → +1 yıl; fatura istenmez", () => {
    const serial = { buyerKind: "customer" as const, productId: "p-force", soldAt: "2026-11-10", orderCode: "SIP-2026-00001" };
    const plan = planWarranty(form({ sellerTaxNumber: "", hasInvoiceFile: false }), { serial, orderEmail: "ad@ornek.com", ...ctx });
    expect(plan.ok && [plan.record.proof, plan.record.extended, plan.record.expiresAt]).toEqual(["sap", true, "2029-11-20"]);
    // Satistan 80 gun sonra kayit: satis tarihinden, +1 yil yok.
    const late = planWarranty(form({ sellerTaxNumber: "", hasInvoiceFile: false }), { serial: { ...serial, soldAt: "2026-09-01" }, orderEmail: "ad@ornek.com", ...ctx });
    expect(late.ok && [late.record.extended, late.record.expiresAt]).toEqual([false, "2028-09-01"]);
    // Sitede satilan ama Force serisi olmayan makine: +1 yil yok.
    const other = planWarranty(form({ sellerTaxNumber: "", hasInvoiceFile: false }), { serial: { ...serial, productId: "p-mig" }, orderEmail: "ad@ornek.com", ...ctx });
    expect(other.ok && other.record.extended).toBe(false);
  });

  it("SAP'ta alıcısı son kullanıcı olan, site siparişi olmayan doğrudan satış da → +1 yıl (sahibinin kararı)", () => {
    const plan = planWarranty(form({ sellerTaxNumber: "", hasInvoiceFile: false }), { serial: { buyerKind: "customer", productId: "p-force", soldAt: "2026-11-10" }, ...ctx });
    expect(plan.ok && [plan.record.proof, plan.record.extended, plan.record.expiresAt]).toEqual(["sap", true, "2029-11-20"]);
  });
});

describe("seri ve talep numarasının yazılışı (K-178)", () => {
  it("boşluk, büyük/küçük harf ve Türkçe İ/ı önemsiz; saklanan biçim boşluksuz büyük harf", () => {
    expect(normalizeSerial(" zw 2026 100001 ")).toBe("ZW2026100001");
    expect(normalizeSerial("ZW\t12")).toBe("ZW12");
    for (const serial of ["zwi-1", "zwı-1", "zwİ-1", "zwI-1", "zwi\u0307-1"]) expect(normalizeSerial(serial), serial).toBe("ZWI-1");
    expect(normalizeRequestCode(" srv 2026 0042 ")).toBe("SRV20260042");
    expect(normalizeRequestCode("srv-2026-0042")).toBe("SRV-2026-0042");
  });

  it("garanti kaydında seri numarası bu biçimle saklanır", () => {
    const plan = planWarranty(form({ serialNumber: " zw 1 " }), { serial: { buyerKind: "dealer", productId: "p-mig", soldAt: "2026-10-01" }, ...ctx });
    expect(plan.ok && plan.record.serialNumber).toBe("ZW1");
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
  it("bayiden alınan makine: fatura zorunlu; kayıt Kontrol bekliyor; müşteri +1 yıl isteyemez (Force serisi değil)", () => {
    const plan = planWarranty(form(), { serial: { buyerKind: "dealer", productId: "p-mig", soldAt: "2026-10-01" }, ...ctx });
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
      expiresAt: "2028-11-20",
      extended: false,
    });
  });

  it("doğrudan satış: fatura alanları yok sayılır, kayıt onaylı; model satış kaydından gelir", () => {
    const plan = planWarranty(form({ categorySlug: "", productId: "", invoiceNo: "", invoiceDate: "", sellerTaxNumber: "", hasInvoiceFile: false }), {
      serial: { buyerKind: "customer", productId: "p-mig", soldAt: "2026-09-01" },
      ...ctx,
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

  it("doğrudan satış, SAP'taki kalem sitedeki bir ürünle eşleşmiyor: model formdan seçilir; fatura yine istenmez", () => {
    const serial = { buyerKind: "customer" as const, productId: undefined, soldAt: "2026-11-10" };
    const noInvoice = { invoiceNo: "", invoiceDate: "", sellerTaxNumber: "", hasInvoiceFile: false };
    const plan = planWarranty(form(noInvoice), { serial, ...ctx });
    expect(plan.ok && plan.record).toMatchObject({ productId: "p-mig", proof: "sap", check: "approved", purchaseDate: "2026-11-10", startsAt: "2026-11-20" });
    // Model secilmemisse ya da satista olmayan model secildiyse kayit alinmaz.
    expect(planWarranty(form({ ...noInvoice, productId: "" }), { serial, ...ctx })).toEqual({ ok: false, problem: "required" });
    expect(planWarranty(form({ ...noInvoice, productId: "p-eski" }), { serial, ...ctx })).toEqual({ ok: false, problem: "required" });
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
      const result = planWarranty(form({ email }), { serial: { ...serial, buyerKind }, orderEmail: order.email, ...ctx });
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
    const plan = planWarranty(form(), { ...ctx });
    expect(plan.ok && [plan.record.productId, plan.record.check]).toEqual(["p-mig", "pending"]);
    expect(planWarranty(form({ productId: "p-eski" }), { ...ctx })).toEqual({ ok: false, problem: "required" });
  });

  it("eksik ya da yanlış bilgi: ilk sorun döner", () => {
    const problem = (patch: Partial<WarrantyForm>) => {
      const plan = planWarranty(form(patch), { ...ctx });
      return plan.ok ? "kaydedildi" : plan.problem;
    };
    expect(problem({ address: " " })).toBe("required");
    expect(problem({ postalCode: "420" })).toBe("invalidPostalCode");
    expect(problem({ invoiceNo: "" })).toBe("invoiceNoRequired");
    // En fazla 40 karakter: uzun numara kesilip kaydedilmez, reddedilir.
    expect(problem({ invoiceNo: "A".repeat(41) })).toBe("invoiceNoTooLong");
    expect(problem({ invoiceNo: ` ${"A".repeat(40)} ` })).not.toBe("invoiceNoTooLong");
    expect(problem({ invoiceDate: "2026-02-31" })).toBe("invoiceDateInvalid");
    expect(problem({ invoiceDate: "2026-11-21" })).toBe("invoiceDateFuture");
    expect(problem({ sellerTaxNumber: "123" })).toBe("invalidSellerTaxNumber");
    // Saglama tutmayan VKN ve T.C. kimlik no (bir hane yanlis; kod incelemesi 4.1).
    expect(problem({ sellerTaxNumber: "3900000016" })).toBe("invalidSellerTaxNumber");
    expect(problem({ sellerTaxNumber: "12345678901" })).toBe("invalidSellerTaxNumber");
    expect(problem({ sellerTaxNumber: "10000000146" })).not.toBe("invalidSellerTaxNumber");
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
