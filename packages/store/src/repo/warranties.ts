"use client";

import {
  DEFAULT_WARRANTY_MONTHS,
  forceDealerTaxNumbers,
  invoiceDecisionError,
  invoiceDecisionFields,
  newInvoiceFields,
  normalizeSerial,
  planWarranty,
  siteOrderEmail,
  warrantyExpiryDate,
  type InvoiceDecision,
  type InvoiceFields,
  type NewInvoiceProblem,
  type WarrantyForm,
  type WarrantyInvoiceFile,
  type WarrantyProblem,
  type WarrantyRecord,
  type ZenweldDatabase,
} from "@zenweld/data";
import { getSnapshot, mutate, uid } from "../database";

/* ------------------------------------------------------------------ */
/* Garanti kayitlari                                                   */
/* ------------------------------------------------------------------ */

/**
 * Garanti kaydi (demo modu; kurallar packages/data › warranty.ts, sunucu
 * ayni kurali kullanir). Seri numarasi satis kayitlarinda (machineSerials)
 * aranir: Zenweld'in dogrudan satisinda fatura istenmez (sitede satildiysa
 * e-posta siparistekiyle ayni olmali; K-152); digerinde fatura zorunludur,
 * dosya kaydin icinde durur. Sonuc: kayit; "duplicate" (seri
 * numarasi kayitli), sorun anahtari (tr.warranty[...]) ya da depo doluysa null.
 */
export function registerWarranty(
  form: Omit<WarrantyForm, "hasInvoiceFile">,
  invoiceFile?: WarrantyInvoiceFile,
  db: ZenweldDatabase = getSnapshot(),
): WarrantyRecord | "duplicate" | WarrantyProblem | null {
  if (findWarranty(form.serialNumber, db)) return "duplicate";
  const registeredAt = new Date();
  const serial = db.machineSerials.find((m) => m.serialNumber === normalizeSerial(form.serialNumber));
  const plan = planWarranty(
    { ...form, hasInvoiceFile: Boolean(invoiceFile) },
    { serial, orderEmail: siteOrderEmail(serial, db.orders), products: db.products, forceTaxNumbers: forceDealerTaxNumbers(db.dealers), registeredAt },
  );
  if (!plan.ok) return plan.problem;
  const saved: WarrantyRecord = {
    ...plan.record,
    id: uid("w"),
    registeredAt: registeredAt.toISOString(),
    // Dogrudan satista fatura istenmez; gelse de saklanmaz.
    ...(plan.record.proof === "invoice" && invoiceFile ? { invoiceFile } : {}),
  };
  const written = mutate((draft) => {
    draft.warranties.unshift(saved);
  });
  return written ? saved : null;
}

/** Uyenin garantileri: kayittaki e-posta buyuk/kucuk harf farki gozetmeden eslesir. */
export function warrantiesForEmail(email: string, db: ZenweldDatabase = getSnapshot()): WarrantyRecord[] {
  const target = email.trim().toLowerCase();
  return db.warranties.filter((w) => w.email.trim().toLowerCase() === target);
}

/**
 * Eski kurala gore bitis tarihi (YYYY-AA-GG): kayit tarihi + urunun garanti
 * suresi, uzatilmis garantide +12 ay. Ornek verideki eski kayitlar ve
 * testler kullanir; yeni kayit planWarranty'dedir.
 */
export function warrantyExpiry(
  startDate: string,
  productId: string,
  extended: boolean,
  db: ZenweldDatabase = getSnapshot(),
): string {
  const months = db.products.find((p) => p.id === productId)?.warrantyMonths ?? DEFAULT_WARRANTY_MONTHS;
  // Kural packages/data/src/forms.ts'te (Turkiye saatine gore gun; sunucu da kullanir).
  return warrantyExpiryDate(new Date(startDate), months, extended);
}

/** Yonetim panelinden garanti kaydini gunceller (musterinin Garantilerim sayfasina yansir). */
export function saveWarranty(record: WarrantyRecord): void {
  mutate((db) => {
    const idx = db.warranties.findIndex((w) => w.id === record.id);
    if (idx >= 0) db.warranties[idx] = record;
  });
}

export function deleteWarranty(id: string): void {
  mutate((db) => {
    db.warranties = db.warranties.filter((w) => w.id !== id);
  });
}

export function findWarranty(serialNumber: string, db: ZenweldDatabase = getSnapshot()) {
  const target = normalizeSerial(serialNumber);
  return db.warranties.find((w) => normalizeSerial(w.serialNumber) === target);
}

/* ------------------------------------------------------------------ */
/* Fatura Kontrol (adim 2.3; kurallar packages/data › invoice-check.ts) */
/* ------------------------------------------------------------------ */

/**
 * Merkez servisin ya da yoneticinin karari. by: "Yönetici · Ad" ya da
 * "Merkez servis · Ad". Sonuc: guncel kayit ya da hata metni.
 */
export function decideInvoice(
  id: string,
  decision: InvoiceDecision,
  note: string,
  by: string,
  db: ZenweldDatabase = getSnapshot(),
): WarrantyRecord | string {
  const current = db.warranties.find((w) => w.id === id);
  if (!current) return "Kayıt bulunamadı.";
  const problem = invoiceDecisionError(current, decision, note);
  if (problem) return problem;
  const next: WarrantyRecord = { ...current, ...invoiceDecisionFields(decision, note, by, new Date()) };
  if (!next.checkNote) delete next.checkNote;
  return mutate((draft) => {
    const idx = draft.warranties.findIndex((w) => w.id === id);
    if (idx >= 0) draft.warranties[idx] = next;
  })
    ? next
    : "Kaydedilemedi: tarayıcının deposu dolu.";
}

/**
 * Musterinin yeni faturasi (garanti sorgulama): seri numarasi ve kayittaki
 * e-posta tutmali, kayitta yeni fatura istenmis olmali. Sonuc: guncel kayit,
 * "notFound" (seri no ve e-posta eslesmedi), sorun anahtari ya da depo
 * doluysa null.
 */
export function submitNewInvoice(
  form: InvoiceFields & { serialNumber: string; email: string },
  invoiceFile: WarrantyInvoiceFile | undefined,
  db: ZenweldDatabase = getSnapshot(),
): WarrantyRecord | "notFound" | NewInvoiceProblem | null {
  const current = findWarranty(form.serialNumber, db);
  if (!current || current.email.trim().toLowerCase() !== form.email.trim().toLowerCase()) return "notFound";
  const plan = newInvoiceFields(
    current,
    { ...form, hasInvoiceFile: Boolean(invoiceFile) },
    { product: db.products.find((p) => p.id === current.productId), forceTaxNumbers: forceDealerTaxNumbers(db.dealers), at: new Date() },
  );
  if (!plan.ok) return plan.problem;
  const next: WarrantyRecord = { ...current, ...plan.fields, invoiceFile };
  for (const key of ["checkNote", "checkedAt", "checkedBy"] as const) delete next[key];
  return mutate((draft) => {
    const idx = draft.warranties.findIndex((w) => w.id === current.id);
    if (idx >= 0) draft.warranties[idx] = next;
  })
    ? next
    : null;
}
