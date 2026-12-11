import { parseDigits, round2 } from "@zenweld/utils";
import { pointOf } from "./service";
import { SERVICE_FLOW_ERRORS, isWorking, type ServiceWarrantyState } from "./service-flow";
import { PART_CHANGE_REASON_LABELS, PART_REASON_WARRANTY, partsTotal } from "./spare-parts";
import type {
  PartChangeReason,
  ServiceChargeLine,
  ServiceCoverage,
  ServicePriceList,
  ServiceRequest,
  ServiceWorkRecord,
} from "./types";

/**
 * IS KAYDI VE TUTARLAR (teknik servis 5.1; KARARLAR K-135, K-146, K-149,
 * K-153; docs/IS-KURALLARI.md › 32)
 *
 * - Talebi ustlenen servis is bitene kadar is kaydini tutar: teknisyen,
 *   tespit, iscilik suresi ve garanti karari.
 * - Maliyet listesine parcalarin yaninda ucret satirlari eklenir: iscilik
 *   islemi (fiyat listesinden, adetle), kurulum (modelin fiyati) ve yol
 *   (servis musterinin adresine gittiyse; km gidis-donus). Birim tutarlar
 *   eklendigi andaki fiyat listesinden kopyalanir (TL, KDV dahil).
 * - Garanti karari isin tamami icindir; servis secer. Makinenin garantisi
 *   gecerli degilse ya da bir parcanin degisim nedeni garanti kapsaminda
 *   degilse "Garantili" secilemez.
 * - Garantili iste musteriden ucret alinmaz; parca bedeli, iscilik,
 *   kurulum ve yol hakedisi Zenweld'in servise odedigidir (K-149). Garanti
 *   disi iste butun tutari musteri oder; Zenweld hakedis odemez.
 */

export const WORK_FINDING_MAX = 1000;
/** Iscilik suresi en fazla (dakika): 100 saat */
const LABOR_MINUTES_MAX = 6000;
/** Servis noktasindan musteriye tek yon mesafe en fazla (km) */
const TRAVEL_KM_MAX = 2000;
export const CHARGE_QUANTITY_MAX = 99;

export const COVERAGE_LABELS: Record<ServiceCoverage, string> = {
  warranty: "Garantili",
  paid: "Garanti dışı",
};

export const SERVICE_WORK_ERRORS = {
  notYours: "Bu talep size atanmamış.",
  notWorking: "İş kaydı yalnızca üstlendiğiniz ve bitmemiş talepte değişir.",
  technician: "Teknisyeni listeden seçin.",
  finding: `Tespit en fazla ${WORK_FINDING_MAX} karakter olabilir.`,
  laborMinutes: `İşçilik süresi 0 ile ${LABOR_MINUTES_MAX / 60} saat arasında olmalı.`,
  coverage: "Garanti kararını seçin.",
  warrantyNotValid: "Makinenin garantisi geçerli değil; iş garantili seçilemez.",
  operation: "İşlemi listeden seçin.",
  quantity: `Adet 1 ile ${CHARGE_QUANTITY_MAX} arasında bir tam sayı olmalı.`,
  installationPrice: "Bu modelin kurulum fiyatı girilmemiş; Zenweld'e bildirin.",
  installationTwice: "Kurulum ücreti zaten listede.",
  travelKm: `Mesafe 0'dan büyük ve en fazla ${TRAVEL_KM_MAX} km olmalı (en çok bir ondalık hane).`,
  travelTwice: "Yol ücreti zaten listede; değiştirmek için önce satırı silin.",
  lineNotFound: "Satır bulunamadı.",
};

/** Garantili secimine engel olan parca satiri: "<parca>: <neden> garanti kapsami disinda" (K-153). */
const partBlocksWarranty = (name: string, reason: PartChangeReason) =>
  `${name} (${PART_CHANGE_REASON_LABELS[reason]}): ${PART_REASON_WARRANTY[reason] === "voids" ? "garantiyi bozar" : "garanti kapsamı dışında"}; iş garantili seçilemez.`;

type Workable = Pick<ServiceRequest, "status" | "serviceCenter" | "serviceDealerId">;

/** Is kaydini ve ucret satirlarini degistirebilir mi: talep bu noktaya atanmis ve ustlenilmis, bitmemis. */
export function workAccessError(r: Workable, point: string | undefined): string | null {
  if (!point || pointOf(r) !== point) return SERVICE_WORK_ERRORS.notYours;
  if (r.status === "price-pending") return SERVICE_FLOW_ERRORS.priceLocked;
  if (!isWorking(r)) return SERVICE_WORK_ERRORS.notWorking;
  return null;
}

/**
 * "Garantili" secimine engeller (K-153): makinenin garantisi gecerli degil
 * ya da bir parcanin degisim nedeni garanti kapsaminda degil. Engel yoksa
 * bos liste.
 */
export function warrantyBlockers(r: Pick<ServiceRequest, "parts">, warrantyState: ServiceWarrantyState): string[] {
  const problems: string[] = [];
  if (warrantyState !== "valid") problems.push(SERVICE_WORK_ERRORS.warrantyNotValid);
  for (const l of r.parts ?? []) if (PART_REASON_WARRANTY[l.reason] !== "covered") problems.push(partBlocksWarranty(l.name, l.reason));
  return problems;
}

export interface WorkInput {
  technician: string;
  finding: string;
  laborMinutes: number | undefined;
  coverage: unknown;
}

/** Is kaydinin denetimi; sorun yoksa null. technicians: noktanin aktif teknisyenleri. */
export function workDraftError(
  r: Workable & Pick<ServiceRequest, "parts" | "work">,
  input: WorkInput,
  ctx: { point: string | undefined; technicians: readonly string[]; warrantyState: ServiceWarrantyState },
): string | null {
  const access = workAccessError(r, ctx.point);
  if (access) return access;
  const technician = input.technician.trim();
  // Eski kayittaki (sonradan pasif olmus) teknisyen ayni kalabilir.
  if (technician && !ctx.technicians.includes(technician) && technician !== r.work?.technician) return SERVICE_WORK_ERRORS.technician;
  if (input.finding.trim().length > WORK_FINDING_MAX) return SERVICE_WORK_ERRORS.finding;
  const minutes = input.laborMinutes;
  if (minutes !== undefined && (!Number.isInteger(minutes) || minutes < 0 || minutes > LABOR_MINUTES_MAX)) return SERVICE_WORK_ERRORS.laborMinutes;
  if (input.coverage !== undefined && input.coverage !== "warranty" && input.coverage !== "paid") return SERVICE_WORK_ERRORS.coverage;
  if (input.coverage === "warranty") {
    const [blocker] = warrantyBlockers(r, ctx.warrantyState);
    if (blocker) return blocker;
  }
  return null;
}

/** Kaydedilecek is kaydi (bos alanlar yazilmaz); hic alan yoksa undefined. */
export function workRecord(input: WorkInput): ServiceWorkRecord | undefined {
  const technician = input.technician.trim();
  const finding = input.finding.trim();
  const record: ServiceWorkRecord = {
    ...(technician ? { technician } : {}),
    ...(finding ? { finding } : {}),
    ...(input.laborMinutes !== undefined ? { laborMinutes: input.laborMinutes } : {}),
    ...(input.coverage === "warranty" || input.coverage === "paid" ? { coverage: input.coverage } : {}),
  };
  return Object.keys(record).length ? record : undefined;
}

/** Saat ve dakikadan dakika ("2" saat, "30" dakika → 150); ikisi de bossa undefined; yalnizca rakam, okunamazsa NaN. */
export function laborMinutesOf(hours: string, minutes: string): number | undefined {
  const h = hours.trim();
  const m = minutes.trim();
  if (!h && !m) return undefined;
  const hh = h ? parseDigits(h) : 0;
  const mm = m ? parseDigits(m) : 0;
  if (!Number.isInteger(hh) || !Number.isInteger(mm) || hh < 0 || mm < 0 || mm > 59) return Number.NaN;
  return hh * 60 + mm;
}

/** Dakika suresinin yazimi: "2 sa 30 dk", "45 dk", "3 sa". */
export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h && m) return `${h} sa ${m} dk`;
  return h ? `${h} sa` : `${m} dk`;
}

/* ------------------------------ Ucret satirlari ------------------------------ */

export type ChargeInput =
  | { kind: "operation"; operationId: string; quantity: number }
  | { kind: "installation" }
  | { kind: "travel"; km: number };

/** Tek yon mesafe uygun mu: 0'dan buyuk, en fazla 2000 km, en cok bir ondalik hane. */
const isTravelKm = (km: number) => Number.isFinite(km) && km > 0 && km <= TRAVEL_KM_MAX && Math.round(km * 10) === km * 10;

/** Ucret satiri eklemenin sorunu; yoksa null. */
export function chargeLineError(
  r: Workable & Pick<ServiceRequest, "productId" | "charges">,
  input: ChargeInput,
  ctx: { point: string | undefined; prices: ServicePriceList },
): string | null {
  const access = workAccessError(r, ctx.point);
  if (access) return access;
  const lines = r.charges ?? [];
  if (input.kind === "operation") {
    const operation = ctx.prices.operations.find((o) => o.id === input.operationId && o.active);
    if (!operation) return SERVICE_WORK_ERRORS.operation;
    if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > CHARGE_QUANTITY_MAX) return SERVICE_WORK_ERRORS.quantity;
    return null;
  }
  if (input.kind === "installation") {
    if (lines.some((l) => l.kind === "installation")) return SERVICE_WORK_ERRORS.installationTwice;
    return ctx.prices.installations.some((p) => p.productId === r.productId) ? null : SERVICE_WORK_ERRORS.installationPrice;
  }
  if (lines.some((l) => l.kind === "travel")) return SERVICE_WORK_ERRORS.travelTwice;
  return isTravelKm(input.km) ? null : SERVICE_WORK_ERRORS.travelKm;
}

/**
 * Yeni ucret satiri; once chargeLineError denetlenmis olmali (denetim
 * atlanip fiyat listede yoksa hata firlatir). Yolda km gidis-donus sayilir (K-146).
 */
export function chargeLine(
  r: Pick<ServiceRequest, "productId">,
  input: ChargeInput,
  prices: ServicePriceList,
  actor: string,
  at: Date,
  id: string,
): ServiceChargeLine {
  const base = { id, at: at.toISOString(), actor };
  if (input.kind === "operation") {
    const o = prices.operations.find((x) => x.id === input.operationId);
    if (!o) throw new Error(SERVICE_WORK_ERRORS.operation);
    return { ...base, kind: "operation", operationId: o.id, name: o.name, customerUnit: o.customerPrice, serviceUnit: o.servicePay, quantity: input.quantity };
  }
  if (input.kind === "installation") {
    const p = prices.installations.find((x) => x.productId === r.productId);
    if (!p) throw new Error(SERVICE_WORK_ERRORS.installationPrice);
    return { ...base, kind: "installation", name: "Kurulum", customerUnit: p.customerPrice, serviceUnit: p.servicePay, quantity: 1 };
  }
  // Km ucreti tek tutardir: musteriye yansiyan ve servise odenen ayni (K-150).
  return { ...base, kind: "travel", name: "Yol ücreti", customerUnit: prices.kmPrice, serviceUnit: prices.kmPrice, quantity: Math.round(input.km * 2 * 10) / 10 };
}

/** Ucret satiri silmenin sorunu; yoksa null. */
export function removeChargeError(r: Workable & Pick<ServiceRequest, "charges">, lineId: string, point: string | undefined): string | null {
  const access = workAccessError(r, point);
  if (access) return access;
  return (r.charges ?? []).some((l) => l.id === lineId) ? null : SERVICE_WORK_ERRORS.lineNotFound;
}

/* ------------------------------ Tutarlar ------------------------------ */

export const chargeCustomerTotal = (l: Pick<ServiceChargeLine, "customerUnit" | "quantity">) => round2(l.customerUnit * l.quantity);
export const chargeServiceTotal = (l: Pick<ServiceChargeLine, "serviceUnit" | "quantity">) => round2(l.serviceUnit * l.quantity);

interface ServiceCosts {
  /** Parcalarin toplami (eklendigi andaki fiyat) */
  parts: number;
  /** Ucret satirlarinin musteriye yansiyan ve servis hakedisi toplamlari */
  chargesCustomer: number;
  chargesService: number;
  /** Garanti kararina gore musteriden alinacak; karar yoksa undefined */
  customerPays?: number;
  /** Garanti kararina gore Zenweld'in servise odeyecegi; karar yoksa undefined */
  zenweldPays?: number;
}

/**
 * Tutarlar (TL, KDV dahil; kurusa yuvarlanir). Garantili iste musteri
 * odemez, Zenweld parca bedeli + ucretlerin hakedisini oder (K-149);
 * garanti disi iste musteri parca + ucretlerin musteri fiyatini oder.
 */
export function serviceCosts(r: Pick<ServiceRequest, "parts" | "charges" | "work">): ServiceCosts {
  const parts = partsTotal(r.parts);
  const chargesCustomer = round2((r.charges ?? []).reduce((sum, l) => sum + chargeCustomerTotal(l), 0));
  const chargesService = round2((r.charges ?? []).reduce((sum, l) => sum + chargeServiceTotal(l), 0));
  const coverage = r.work?.coverage;
  return {
    parts,
    chargesCustomer,
    chargesService,
    ...(coverage === "warranty" ? { customerPays: 0, zenweldPays: round2(parts + chargesService) } : {}),
    ...(coverage === "paid" ? { customerPays: round2(parts + chargesCustomer), zenweldPays: 0 } : {}),
  };
}

/* ------------------------------ Sureler ------------------------------ */

interface RequestDurations {
  /** Talepten servisin ustlenmesine (dakika) */
  toAccept?: number;
  /** Ustlenmeden tamamlanmaya (dakika) */
  toFinish?: number;
  /** Talepten tamamlanmaya (dakika) */
  total?: number;
}

/** Iki an arasindaki dakika (tam sayi; ters sirada 0). Servis istatistikleri de kullanir. */
export const minutesBetween = (from: string, to: string) => Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 60_000));

/**
 * Adimlarin suresi kendiliginden (K-135): ilk "Servis üstlendi" ve son
 * "Tamamlandı" olayindan. Devirde yeni servisin ustlenmesi degil ilk
 * ustlenme sayilir.
 */
export function requestDurations(r: Pick<ServiceRequest, "createdAt" | "events" | "status">): RequestDurations {
  const events = r.events ?? [];
  const accepted = events.find((e) => e.status === "accepted")?.at;
  const done = r.status === "done" ? events.filter((e) => e.status === "done").at(-1)?.at : undefined;
  return {
    ...(accepted ? { toAccept: minutesBetween(r.createdAt, accepted) } : {}),
    ...(accepted && done ? { toFinish: minutesBetween(accepted, done) } : {}),
    ...(done ? { total: minutesBetween(r.createdAt, done) } : {}),
  };
}
