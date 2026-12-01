"use client";

import { DEFAULT_WARRANTY_MONTHS, normalizeSerial, warrantyExpiryDate, type WarrantyRecord, type ZenweldDatabase } from "@zenweld/data";
import { getSnapshot, mutate, uid } from "../database";
import { nowIso } from "./shared";

/* ------------------------------------------------------------------ */
/* Garanti kayitlari                                                   */
/* ------------------------------------------------------------------ */

/**
 * Garanti kaydi. E-posta kucuk harfe cevrilir (Garantilerim uyenin e-postasiyla
 * eslesir). Ayni seri numarasi ikinci kez kaydedilemez: false doner.
 * Tarayici deposuna yazilamazsa (depo dolu) kayit yapilmaz: null doner.
 */
export function registerWarranty(
  record: Omit<WarrantyRecord, "id" | "registeredAt" | "expiresAt">,
): WarrantyRecord | false | null {
  if (findWarranty(record.serialNumber)) return false;
  const registeredAt = nowIso();
  const saved: WarrantyRecord = {
    ...record,
    serialNumber: normalizeSerial(record.serialNumber),
    email: record.email.trim().toLowerCase(),
    id: uid("w"),
    registeredAt,
    expiresAt: warrantyExpiry(registeredAt, record.productId, record.extended),
  };
  const written = mutate((db) => {
    db.warranties.unshift(saved);
  });
  return written ? saved : null;
}

/** Uyenin garantileri: kayittaki e-posta buyuk/kucuk harf farki gozetmeden eslesir. */
export function warrantiesForEmail(email: string, db: ZenweldDatabase = getSnapshot()): WarrantyRecord[] {
  const target = email.trim().toLowerCase();
  return db.warranties.filter((w) => w.email.trim().toLowerCase() === target);
}

/**
 * Garanti bitis tarihi (YYYY-AA-GG): kayit tarihi + urunun garanti
 * suresi, uzatilmis garantide +12 ay. (Formda satin alma tarihi
 * sorulmadigi icin sure kayit tarihinden baslar.)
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
