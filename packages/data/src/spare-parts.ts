import { round2 } from "@zenweld/utils";
import { SERVICE_FLOW_ERRORS, isWorking } from "./service-flow";
import { pointOf } from "./service";
import type { PartChangeReason, Schematic, ServicePartLine, ServiceRequest, SparePart } from "./types";

/**
 * YEDEK PARCA, PATLAK SEMA VE MALIYET LISTESI (teknik servis modulu;
 * KARARLAR K-140, K-141, K-147; docs/IS-KURALLARI.md › 30)
 *
 * - Bir parca birden cok modelde kullanilabilir; bir modelin birden cok
 *   semasi olabilir. Semadaki her numara listedeki bir parcaya baglidir.
 * - Servis, ustlendigi talebin maliyet listesine makinenin modelinde
 *   kullanilan parcayi ekler; degisim nedeni sabit listeden zorunludur.
 * - Fiyatlar TL, KDV dahil. Satirdaki birim fiyat eklendigi andaki fiyattir.
 * - Liste ileride sahibinin Excel dosyasindan panelden yuklenir (parca kodu
 *   anahtardir); bugunku parca ve sema semboliktir (K-147).
 */

/** Degisim nedenleri, sabit sira (K-141): panelden degistirilmez. Kod saklanir, ad gosterilir. */
export const PART_CHANGE_REASONS: readonly PartChangeReason[] = [
  "uretim-hatasi",
  "asinma",
  "asiri-yuk",
  "sebeke",
  "hatali-kullanim",
  "darbe",
  "nem",
  "toz",
  "yetkisiz-mudahale",
  "baska-parca",
  "onleyici",
  "diger",
];

export const PART_CHANGE_REASON_LABELS: Record<PartChangeReason, string> = {
  "uretim-hatasi": "Üretim ya da malzeme hatası",
  asinma: "Normal aşınma (kullanım ömrü doldu)",
  "asiri-yuk": "Aşırı yüklenme ya da aşırı ısınma",
  sebeke: "Şebeke kaynaklı (yüksek ya da düşük gerilim, jeneratör, yıldırım)",
  "hatali-kullanim": "Hatalı kullanım ya da yanlış bağlantı",
  darbe: "Darbe, düşme ya da taşıma hasarı",
  nem: "Su, nem ya da paslanma",
  toz: "Toz ve kir birikmesi (bakım eksikliği)",
  "yetkisiz-mudahale": "Yetkisiz müdahale",
  "baska-parca": "Başka bir parçanın arızasından etkilendi",
  onleyici: "Önleyici değişim (arıza yok)",
  diger: "Diğer (açıklama zorunlu)",
};

/** Nedenin garantiye etkisi: kapsamda, kapsam disinda (parca ucretli), garantiyi bozar. */
export type ReasonWarrantyEffect = "covered" | "not-covered" | "voids";

export const REASON_WARRANTY_LABELS: Record<ReasonWarrantyEffect, string> = {
  covered: "Garanti kapsamında",
  "not-covered": "Garanti kapsamı dışında",
  voids: "Garantiyi bozar",
};

/**
 * ORNEK siniflandirma (KARARLAR K-148): sahibinin istegiyle simdilik
 * onerildi; garantiyi bozan ve garanti kapsamina girmeyen nedenlerin
 * listesini sahibi verecek, bu tablo ona gore degisecek. Ucretin hesabi
 * (garantili iste musteriden alinmaz) 5. asamada.
 */
export const PART_REASON_WARRANTY: Record<PartChangeReason, ReasonWarrantyEffect> = {
  "uretim-hatasi": "covered",
  asinma: "not-covered",
  "asiri-yuk": "not-covered",
  sebeke: "not-covered",
  "hatali-kullanim": "not-covered",
  darbe: "not-covered",
  nem: "not-covered",
  toz: "not-covered",
  "yetkisiz-mudahale": "voids",
  "baska-parca": "covered",
  onleyici: "covered",
  diger: "covered",
};

export const isPartChangeReason = (value: unknown): value is PartChangeReason =>
  typeof value === "string" && (PART_CHANGE_REASONS as readonly string[]).includes(value);

export const PART_NOTE_MAX = 300;
export const PART_QUANTITY_MAX = 99;

export const SPARE_PART_ERRORS = {
  notYours: "Bu talep size atanmamış.",
  notWorking: "Parça yalnızca üstlendiğiniz ve bitmemiş talebe eklenir.",
  unknownPart: "Parça bulunamadı.",
  notForModel: "Bu parça talepteki makinenin modelinde kullanılmıyor.",
  quantity: `Adet 1 ile ${PART_QUANTITY_MAX} arasında bir tam sayı olmalı.`,
  reason: "Değişim nedenini seçin.",
  otherNote: "“Diğer” nedeni için açıklama yazın.",
  noteLength: `Açıklama en fazla ${PART_NOTE_MAX} karakter olabilir.`,
  lineNotFound: "Satır bulunamadı.",
  /** Garantili iste kapsam disi nedenle parca eklenmez; once karar degisir (K-153). */
  notCoveredInWarranty: "İş garantili seçili; bu neden garanti kapsamında değil. Önce iş kaydında garanti kararını “Garanti dışı” yapın.",
};

/** Modelde kullanilan parcalar (koda gore). */
export const partsForProduct = (productId: string | undefined, parts: readonly SparePart[]): SparePart[] =>
  productId ? parts.filter((p) => p.productIds.includes(productId)).sort((a, b) => a.code.localeCompare(b.code, "tr")) : [];

/** Modelin semalari. */
export const schematicsForProduct = (productId: string | undefined, schematics: readonly Schematic[]): Schematic[] =>
  productId ? schematics.filter((s) => s.productId === productId) : [];

export interface PartInput {
  partId: string;
  quantity: number;
  reason: unknown;
  note?: string;
}

/**
 * Maliyet listesine parca eklemenin sorunu; yoksa null. Servis yalnizca
 * kendisine atanmis ve ustlendigi (bitmemis) talebe ekler. Is garantili
 * seciliyse garanti kapsami disindaki nedenle parca eklenmez (K-153).
 */
export function partLineError(
  r: Pick<ServiceRequest, "status" | "serviceCenter" | "serviceDealerId" | "productId"> & Partial<Pick<ServiceRequest, "work">>,
  part: SparePart | undefined,
  input: Omit<PartInput, "partId">,
  point: string | undefined,
): string | null {
  if (!point || pointOf(r) !== point) return SPARE_PART_ERRORS.notYours;
  if (r.status === "price-pending") return SERVICE_FLOW_ERRORS.priceLocked;
  if (!isWorking(r)) return SPARE_PART_ERRORS.notWorking;
  if (!part) return SPARE_PART_ERRORS.unknownPart;
  if (!r.productId || !part.productIds.includes(r.productId)) return SPARE_PART_ERRORS.notForModel;
  if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > PART_QUANTITY_MAX) return SPARE_PART_ERRORS.quantity;
  if (!isPartChangeReason(input.reason)) return SPARE_PART_ERRORS.reason;
  const note = (input.note ?? "").trim();
  if (note.length > PART_NOTE_MAX) return SPARE_PART_ERRORS.noteLength;
  if (input.reason === "diger" && !note) return SPARE_PART_ERRORS.otherNote;
  if (r.work?.coverage === "warranty" && PART_REASON_WARRANTY[input.reason] !== "covered") return SPARE_PART_ERRORS.notCoveredInWarranty;
  return null;
}

/** Yeni satir: parcanin kodu, adi ve bugunku fiyati kopyalanir. Once partLineError denetlenmis olmali. */
export function partLine(part: SparePart, input: PartInput & { reason: PartChangeReason }, actor: string, at: Date, id: string): ServicePartLine {
  const note = input.note?.trim() || undefined;
  return { id, partId: part.id, code: part.code, name: part.name, unitPrice: part.price, quantity: input.quantity, reason: input.reason, ...(note ? { note } : {}), at: at.toISOString(), actor };
}

/** Satir silmenin sorunu; yoksa null. */
export function removeLineError(r: Pick<ServiceRequest, "status" | "serviceCenter" | "serviceDealerId" | "parts">, lineId: string, point: string | undefined): string | null {
  if (!point || pointOf(r) !== point) return SPARE_PART_ERRORS.notYours;
  if (r.status === "price-pending") return SERVICE_FLOW_ERRORS.priceLocked;
  if (!isWorking(r)) return SPARE_PART_ERRORS.notWorking;
  return (r.parts ?? []).some((l) => l.id === lineId) ? null : SPARE_PART_ERRORS.lineNotFound;
}

/** Satirin tutari ve listenin toplami (TL, KDV dahil; kurus yuvarlamasiyla). */
export const lineTotal = (l: Pick<ServicePartLine, "unitPrice" | "quantity">) => round2(l.unitPrice * l.quantity);
export const partsTotal = (lines: readonly Pick<ServicePartLine, "unitPrice" | "quantity">[] | undefined) =>
  round2((lines ?? []).reduce((sum, l) => sum + lineTotal(l), 0));
