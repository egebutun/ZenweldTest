import { addMonthsToDate } from "@zenweld/utils";
import { DEFAULT_WARRANTY_MONTHS, isValidDateKey, isValidPostalCode, isValidSellerTaxNumber, normalizeSerial } from "./forms";
import type { MachineSerial, Order, Product, WarrantyCheck, WarrantyRecord } from "./types";

/**
 * GARANTI KAYDI (docs/IS-KURALLARI.md › 10; KARARLAR K-133, K-139)
 *
 * Tarayici (demo modu) ve sunucu (packages/db › forms.ts) ayni kurali
 * kullanir:
 * - Seri numarasi SAP satis kayitlarinda (makine seri numaralari, K-132)
 *   varsa model oradan gelir; yoksa model elle secilir.
 * - Zenweld'in dogrudan sattigi makinede (satis kaydinda alici son
 *   kullanici) fatura istenmez: satis tarihi SAP'tan gelir, kayit onaylidir.
 * - Diger makinede (bayiden alinan ya da satis kaydi bulunamayan) fatura
 *   zorunludur: dosya, tarih, numara, satici VKN. Kayit "Kontrol bekliyor"
 *   olur (Fatura Kontrol, adim 2.3).
 * - Kayit fatura (ya da satis) tarihinden sonraki 30 gun icindeyse garanti
 *   kayit gunu baslar ve 12 ay uzatma istenebilir; daha gecse fatura
 *   tarihinden baslar, uzatma verilmez.
 */

/** Fatura tarihinden sonra garantinin kayit gununden basladigi en fazla gun. */
export const WARRANTY_REGISTRATION_DAYS = 30;
/** Online kayitta istenebilen ucretsiz uzatma (ay; K-38). */
export const WARRANTY_EXTENSION_MONTHS = 12;

/** Fatura Kontrol durumu; dayanagi olmayan (2.2'den onceki) kayit "Eski kayıt". */
export type WarrantyCheckState = WarrantyCheck | "legacy";

export const WARRANTY_CHECK_LABELS: Record<WarrantyCheckState, string> = {
  approved: "Onaylı",
  pending: "Kontrol bekliyor",
  "invoice-requested": "Yeni fatura bekleniyor",
  rejected: "Reddedildi",
  legacy: "Eski kayıt",
};

export const warrantyCheckOf = (w: Pick<WarrantyRecord, "check">): WarrantyCheckState => w.check ?? "legacy";

/**
 * Garanti gecerli mi: bitis gunu dahil (today: Turkiye gunu, YYYY-AA-GG).
 * Fatura Kontrol'de faturasi reddedilen kaydin garantisi gecersizdir
 * (KARARLAR K-142); sorgulama, Garantilerim, panel ve sayilar bu kurali
 * kullanir.
 */
export const isWarrantyValid = (w: Pick<WarrantyRecord, "expiresAt" | "check">, today: string): boolean =>
  w.check !== "rejected" && w.expiresAt >= today;

const TURKEY_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Anin Turkiye gunu (YYYY-AA-GG). */
export function turkeyDateKey(at: Date): string {
  return new Date(at.getTime() + TURKEY_OFFSET_MS).toISOString().slice(0, 10);
}

/** Iki gun arasindaki gun sayisi (to - from). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/** Seri numarasinin satis kaydina gore garanti kaydinin dayanagi. */
export interface WarrantyBasis {
  /** Seri numarasi SAP satis kayitlarinda var */
  found: boolean;
  /** Zenweld'in dogrudan sattigi makine: fatura istenmez */
  direct: boolean;
  /** Satis kaydindan bulunan urun (sitede varsa) */
  productId?: string;
  /** Dogrudan satista SAP satis tarihi */
  saleDate?: string;
}

export function warrantyBasis(serial: Pick<MachineSerial, "buyerKind" | "productId" | "soldAt"> | undefined): WarrantyBasis {
  if (!serial) return { found: false, direct: false };
  const direct = serial.buyerKind === "customer";
  return { found: true, direct, productId: serial.productId, saleDate: direct ? serial.soldAt : undefined };
}

export interface WarrantyTerms {
  startsAt: string;
  expiresAt: string;
  extended: boolean;
  /** 12 ay uzatma istenebilir mi (30 gun icinde kayit) */
  extensionAllowed: boolean;
  /** Fatura tarihinden 30 gunden sonra kayit */
  late: boolean;
  /** Fatura tarihinden kayda gecen gun */
  daysSincePurchase?: number;
}

/**
 * Garanti baslangici ve bitisi. purchaseDate yoksa (satis tarihi
 * bilinmiyor) garanti kayit gununden baslar. 29 Subat + 12 ay 1 Mart olur
 * (K-40).
 */
export function warrantyTerms(input: { registeredDay: string; purchaseDate?: string; months: number; extended: boolean }): WarrantyTerms {
  const days = input.purchaseDate ? daysBetween(input.purchaseDate, input.registeredDay) : undefined;
  const late = days !== undefined && days > WARRANTY_REGISTRATION_DAYS;
  const startsAt = late ? input.purchaseDate! : input.registeredDay;
  const extended = input.extended && !late;
  return {
    startsAt,
    expiresAt: addMonthsToDate(startsAt, input.months + (extended ? WARRANTY_EXTENSION_MONTHS : 0)),
    extended,
    extensionAllowed: !late,
    late,
    daysSincePurchase: days,
  };
}

/** Formun alanlari (tarayici ve sunucu ayni sekilde gonderir). */
export interface WarrantyForm {
  ownerName: string;
  email: string;
  phone: string;
  city: string;
  postalCode: string;
  address: string;
  serialNumber: string;
  /** Seri numarasi satis kayitlarinda yoksa ya da urunu sitede bulunamadiysa secilen model */
  categorySlug: string;
  productId: string;
  extended: boolean;
  /** Fatura (dogrudan satista yok sayilir) */
  invoiceNo: string;
  invoiceDate: string;
  sellerTaxNumber: string;
  hasInvoiceFile: boolean;
}

/** Formun sorunu; metni tr.warranty[...] */
export type WarrantyProblem =
  | "required"
  | "invalidPostalCode"
  | "invalidSellerTaxNumber"
  | "invoiceNoRequired"
  | "invoiceDateInvalid"
  | "invoiceDateFuture"
  | "invoiceFileRequired"
  | "orderEmailMismatch";

type CatalogProduct = Pick<Product, "id" | "name" | "categorySlug" | "active" | "warrantyMonths">;

/** Kayda yazilacak alanlar (kimlik, kayit ani ve fatura dosyasi haric). */
export type WarrantyPlan = Omit<WarrantyRecord, "id" | "registeredAt" | "invoiceFile">;

/** Satis kaydindan bulunan urun (yayinda olmali); yoksa formda secilen model (kategorisiyle). */
export function warrantyProduct<P extends CatalogProduct>(form: Pick<WarrantyForm, "categorySlug" | "productId">, basis: WarrantyBasis, products: readonly P[]): P | undefined {
  const fromSale = basis.productId ? products.find((p) => p.id === basis.productId && p.active) : undefined;
  return fromSale ?? products.find((p) => p.id === form.productId && p.categorySlug === form.categorySlug && p.active);
}

/** Fatura alanlari (garanti kaydinda ve Fatura Kontrol'un istedigi yeni faturada ayni kural). */
export interface InvoiceFields {
  invoiceNo: string;
  invoiceDate: string;
  sellerTaxNumber: string;
  hasInvoiceFile: boolean;
}

/** Fatura alanlarinin denetimi; today: Turkiye gunu (fatura tarihi bundan sonra olamaz). */
export function checkInvoiceFields(
  form: InvoiceFields,
  today: string,
): { ok: true; invoice: Required<Pick<WarrantyRecord, "invoiceNo" | "sellerTaxNumber" | "purchaseDate">> } | { ok: false; problem: WarrantyProblem } {
  const invoiceNo = form.invoiceNo.trim();
  const invoiceDate = form.invoiceDate.trim();
  if (!invoiceNo) return { ok: false, problem: "invoiceNoRequired" };
  if (!isValidDateKey(invoiceDate)) return { ok: false, problem: "invoiceDateInvalid" };
  if (invoiceDate > today) return { ok: false, problem: "invoiceDateFuture" };
  if (!isValidSellerTaxNumber(form.sellerTaxNumber.trim())) return { ok: false, problem: "invalidSellerTaxNumber" };
  if (!form.hasInvoiceFile) return { ok: false, problem: "invoiceFileRequired" };
  return { ok: true, invoice: { invoiceNo: invoiceNo.slice(0, 40), sellerTaxNumber: form.sellerTaxNumber.trim(), purchaseDate: invoiceDate } };
}

/**
 * Sitede satilan makinenin siparisindeki e-posta (K-152): seri numarasinin
 * satis kaydinda site siparis numarasi varsa o siparisin e-postasi; yoksa
 * (fiziki satis, bayi) ya da siparis sitede bulunamazsa undefined.
 */
export function siteOrderEmail(serial: Pick<MachineSerial, "orderCode"> | undefined, orders: readonly Pick<Order, "code" | "email">[]): string | undefined {
  const code = serial?.orderCode?.trim();
  return code ? orders.find((o) => o.code === code)?.email : undefined;
}

/**
 * Formdan garanti kaydi; sorun varsa ilk sorun. orderEmail: sitede satilan
 * makinede siparisteki e-posta (siteOrderEmail); dogrudan satista kaydi
 * yapanin e-postasi bununla ayni olmalidir (buyuk/kucuk harf farki
 * gozetilmez; K-152).
 */
export function planWarranty(
  form: WarrantyForm,
  ctx: { serial?: Pick<MachineSerial, "buyerKind" | "productId" | "soldAt">; orderEmail?: string; products: readonly CatalogProduct[]; registeredAt: Date },
): { ok: true; record: WarrantyPlan; productName: string; terms: WarrantyTerms } | { ok: false; problem: WarrantyProblem } {
  const trimmed = {
    ownerName: form.ownerName.trim(),
    email: form.email.trim().toLowerCase(),
    phone: form.phone.trim(),
    city: form.city.trim(),
    postalCode: form.postalCode.trim(),
    address: form.address.trim(),
  };
  const serialNumber = normalizeSerial(form.serialNumber);
  if (!serialNumber || Object.values(trimmed).some((v) => !v)) return { ok: false, problem: "required" };
  if (!isValidPostalCode(trimmed.postalCode)) return { ok: false, problem: "invalidPostalCode" };
  const basis = warrantyBasis(ctx.serial);
  const product = warrantyProduct(form, basis, ctx.products);
  if (!product) return { ok: false, problem: "required" };
  // Sitede satilan makinenin kaydini siparisi verenden baskasi acamaz (K-152).
  if (basis.direct && ctx.orderEmail && ctx.orderEmail.trim().toLowerCase() !== trimmed.email) return { ok: false, problem: "orderEmailMismatch" };

  const registeredDay = turkeyDateKey(ctx.registeredAt);
  let invoice: Pick<WarrantyRecord, "invoiceNo" | "sellerTaxNumber" | "purchaseDate">;
  if (basis.direct) {
    // Zenweld'in dogrudan satisi: satis tarihi SAP'tan, fatura istenmez.
    invoice = { sellerTaxNumber: "", purchaseDate: basis.saleDate };
  } else {
    const checked = checkInvoiceFields(form, registeredDay);
    if (!checked.ok) return checked;
    invoice = checked.invoice;
  }

  const terms = warrantyTerms({
    registeredDay,
    purchaseDate: invoice.purchaseDate,
    months: product.warrantyMonths ?? DEFAULT_WARRANTY_MONTHS,
    extended: form.extended,
  });
  return {
    ok: true,
    productName: product.name,
    terms,
    record: {
      serialNumber,
      categorySlug: product.categorySlug,
      productId: product.id,
      ...trimmed,
      ...invoice,
      expiresAt: terms.expiresAt,
      extended: terms.extended,
      startsAt: terms.startsAt,
      proof: basis.direct ? "sap" : "invoice",
      check: basis.direct ? "approved" : "pending",
    },
  };
}
