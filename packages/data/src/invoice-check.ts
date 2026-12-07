import { formatDate, newestFirst } from "@zenweld/utils";
import { DEFAULT_WARRANTY_MONTHS, normalizeSerial } from "./forms";
import type { MachineSerial, Product, WarrantyCheck, WarrantyRecord } from "./types";
import { checkInvoiceFields, forceBonusEligible, turkeyDateKey, warrantyTerms, type InvoiceFields, type WarrantyProblem } from "./warranty";

/**
 * FATURA KONTROL (adim 2.3; docs/IS-KURALLARI.md › 10; KARARLAR K-133, K-142)
 *
 * Faturayla yapilmis garanti kaydini merkez servis ya da yonetici kontrol
 * eder: faturayi, musterinin yazdiklarini ve SAP'taki satis kaydini yan
 * yana gorur; sistemin uyarilarina bakar ve karar verir:
 * - Onayla: kayit "Onaylı".
 * - Reddet (neden yazilir): kayit "Reddedildi", garanti gecersizdir.
 * - Yeni fatura iste (ne istendigi yazilir): kayit "Yeni fatura bekleniyor";
 *   musteri yeni faturayi garanti sorgulamadan, seri numarasi ve kayittaki
 *   e-postayla yukler, kayit yeniden "Kontrol bekliyor" olur.
 * Karar sonradan degistirilebilir. Tarayici (demo) ve sunucu ayni kurali
 * kullanir.
 */

export type InvoiceDecision = "approve" | "reject" | "request";

export const INVOICE_DECISIONS: Record<InvoiceDecision, { check: WarrantyCheck; label: string }> = {
  approve: { check: "approved", label: "Onayla" },
  reject: { check: "rejected", label: "Reddet" },
  request: { check: "invoice-requested", label: "Yeni fatura iste" },
};

export const INVOICE_NOTE_MAX = 500;

export const INVOICE_DECISION_ERRORS = {
  rejectNote: "Reddetme nedenini yazın; müşteri bu notu görür.",
  requestNote: "Müşteriden ne istendiğini yazın; müşteri bu notu görür.",
  notInvoice: "Bu kayıt faturayla yapılmamış; Fatura Kontrol'de karar verilmez.",
};

export const isInvoiceDecision = (value: unknown): value is InvoiceDecision =>
  typeof value === "string" && Object.hasOwn(INVOICE_DECISIONS, value);

/** Kararin sorunu; yoksa null. Ret ve yeni fatura isteminde not zorunlu. */
export function invoiceDecisionError(w: Pick<WarrantyRecord, "proof">, decision: InvoiceDecision, note: string): string | null {
  if (w.proof !== "invoice") return INVOICE_DECISION_ERRORS.notInvoice;
  if (decision === "reject" && !note.trim()) return INVOICE_DECISION_ERRORS.rejectNote;
  if (decision === "request" && !note.trim()) return INVOICE_DECISION_ERRORS.requestNote;
  return null;
}

/** Kararla degisen alanlar; by: "Yönetici · Ad" ya da "Merkez servis · Ad". */
export function invoiceDecisionFields(
  decision: InvoiceDecision,
  note: string,
  by: string,
  at: Date,
): Required<Pick<WarrantyRecord, "check" | "checkedAt" | "checkedBy">> & Pick<WarrantyRecord, "checkNote"> {
  return {
    check: INVOICE_DECISIONS[decision].check,
    checkNote: note.trim().slice(0, INVOICE_NOTE_MAX) || undefined,
    checkedAt: at.toISOString(),
    checkedBy: by,
  };
}

/* ------------------------------ Uyarilar ------------------------------ */

export type InvoiceWarningCode =
  | "serial-not-found"
  | "item-not-matched"
  | "model-mismatch"
  | "invoice-before-shipment"
  | "seller-mismatch"
  | "duplicate-invoice";

export interface InvoiceWarning {
  code: InvoiceWarningCode;
  text: string;
}

/**
 * Ayni fatura numarasi: buyuk/kucuk harf ve bosluklar gozetilmez. Turkce
 * buyutme kullanilmaz ("gib" → "GİB" olur, "GIB" ile eslesmezdi; kod
 * incelemesi 4.3); İ de I sayilir.
 */
const invoiceKey = (no: string | undefined) => (no ?? "").replace(/\s+/g, "").toUpperCase().replace(/İ/g, "I");

/**
 * Sistemin kendiliginden isaretledikleri (karar yine kontrol edenindir):
 * seri numarasi satis kayitlarinda yok; model uyusmuyor; fatura tarihi
 * makinenin Zenweld'den cikisindan once; satici VKN makinenin satildigi
 * bayininki degil (alt satici olabilir); ayni saticinin ayni fatura
 * numarasi baska kayitta.
 */
export function invoiceWarnings(
  w: WarrantyRecord,
  ctx: { serial?: MachineSerial; warranties: readonly WarrantyRecord[]; productName: (id: string) => string },
): InvoiceWarning[] {
  const out: InvoiceWarning[] = [];
  const { serial } = ctx;
  if (!serial) {
    out.push({ code: "serial-not-found", text: "Seri numarası satış kayıtlarında yok." });
  } else {
    if (!serial.productId) {
      out.push({
        code: "item-not-matched",
        text: `SAP'taki kalem sitedeki bir ürünle eşleşmiyor (${serial.itemName ?? serial.sapItemCode}); modeli faturadan kontrol edin.`,
      });
    } else if (serial.productId !== w.productId) {
      out.push({
        code: "model-mismatch",
        text: `Model uyuşmuyor: SAP'ta ${ctx.productName(serial.productId)}, kayıtta ${ctx.productName(w.productId)}.`,
      });
    }
    if (w.purchaseDate && serial.soldAt && w.purchaseDate < serial.soldAt) {
      out.push({
        code: "invoice-before-shipment",
        text: `Fatura tarihi (${formatDate(w.purchaseDate)}) makinenin Zenweld'den çıkışından (${formatDate(serial.soldAt)}) önce.`,
      });
    }
    if (serial.buyerKind === "dealer" && serial.buyerTaxNumber && w.sellerTaxNumber !== serial.buyerTaxNumber) {
      out.push({
        code: "seller-mismatch",
        text: `Satıcı VKN (${w.sellerTaxNumber}) makinenin satıldığı bayininki değil: ${serial.buyerName ?? "bayi"} (${serial.buyerTaxNumber}). Alt satıcı olabilir.`,
      });
    }
  }
  const key = invoiceKey(w.invoiceNo);
  const same = key
    ? ctx.warranties.filter((o) => o.id !== w.id && o.proof === "invoice" && o.sellerTaxNumber === w.sellerTaxNumber && invoiceKey(o.invoiceNo) === key)
    : [];
  if (same.length) {
    out.push({
      code: "duplicate-invoice",
      text: `Aynı satıcının aynı fatura numarası başka kayıtta da var: ${same.map((o) => o.serialNumber).join(", ")}.`,
    });
  }
  return out;
}

/* ------------------------------ Liste ------------------------------ */

export type InvoiceCheckFilter = "pending" | "invoice-requested" | "rejected" | "approved" | "all";

export const INVOICE_CHECK_FILTERS: Record<InvoiceCheckFilter, string> = {
  pending: "Kontrol bekleyenler",
  "invoice-requested": "Yeni fatura beklenenler",
  rejected: "Reddedilenler",
  approved: "Onaylananlar",
  all: "Tümü",
};

export const isInvoiceCheckFilter = (value: unknown): value is InvoiceCheckFilter =>
  typeof value === "string" && Object.hasOwn(INVOICE_CHECK_FILTERS, value);

/**
 * Fatura Kontrol listesi: yalnizca faturayla yapilmis kayitlar. Bekleyenler
 * en eski kayittan baslar (sirayla kontrol edilir); acik servis talebi olan
 * makine (priority: seri numaralari, normalizeSerial) siranin basina gecer
 * (K-143). Karar verilmisler son karardan geriye.
 */
export function invoiceCheckList(warranties: readonly WarrantyRecord[], filter: InvoiceCheckFilter, priority?: ReadonlySet<string>): WarrantyRecord[] {
  const rows = warranties.filter((w) => w.proof === "invoice" && (filter === "all" || w.check === filter));
  const urgent = (w: WarrantyRecord) => (priority?.has(normalizeSerial(w.serialNumber)) ? 0 : 1);
  if (filter === "pending") return rows.sort((a, b) => urgent(a) - urgent(b) || newestFirst(b.registeredAt, a.registeredAt) || a.id.localeCompare(b.id));
  const when = (w: WarrantyRecord) => w.checkedAt ?? w.registeredAt;
  return rows.sort((a, b) => newestFirst(when(a), when(b)) || b.id.localeCompare(a.id));
}

/* ------------------------------ Yeni fatura ------------------------------ */

/** Musterinin yeni faturasi: seri numarasi ve kayittaki e-postayla (garanti sorgulama). */
export interface NewInvoiceForm extends InvoiceFields {
  serialNumber: string;
  email: string;
}

export type NewInvoiceProblem = WarrantyProblem | "notRequested";

/**
 * Yeni faturayla degisen alanlar: fatura bilgileri yenilenir, garanti
 * baslangici, bitisi ve +1 yil (K-166) yeni faturaya gore yeniden
 * hesaplanir (30 gun kurali, kayit gunu ayni; yeni faturadaki satici VKN
 * Force bayisininse Force serisine +1 yil), karar notu silinir, kayit
 * "Kontrol bekliyor" olur. Yalnizca yeni fatura istenmis kayitta.
 */
export function newInvoiceFields(
  w: WarrantyRecord,
  form: InvoiceFields,
  ctx: { product?: Pick<Product, "warrantyMonths" | "filterValues">; forceTaxNumbers: readonly string[]; at: Date },
):
  | { ok: true; fields: Pick<WarrantyRecord, "invoiceNo" | "sellerTaxNumber" | "purchaseDate" | "startsAt" | "expiresAt" | "extended" | "check" | "checkNote" | "checkedAt" | "checkedBy"> }
  | { ok: false; problem: NewInvoiceProblem } {
  if (w.check !== "invoice-requested") return { ok: false, problem: "notRequested" };
  const checked = checkInvoiceFields(form, turkeyDateKey(ctx.at));
  if (!checked.ok) return checked;
  const terms = warrantyTerms({
    registeredDay: turkeyDateKey(new Date(w.registeredAt)),
    purchaseDate: checked.invoice.purchaseDate,
    months: ctx.product?.warrantyMonths ?? DEFAULT_WARRANTY_MONTHS,
    forceBonus: forceBonusEligible({
      product: ctx.product,
      sellerTaxNumber: checked.invoice.sellerTaxNumber,
      directSale: false,
      forceTaxNumbers: ctx.forceTaxNumbers,
    }),
  });
  return {
    ok: true,
    fields: {
      ...checked.invoice,
      startsAt: terms.startsAt,
      expiresAt: terms.expiresAt,
      extended: terms.extended,
      check: "pending",
      checkNote: undefined,
      checkedAt: undefined,
      checkedBy: undefined,
    },
  };
}
