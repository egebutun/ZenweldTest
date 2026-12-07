import { addMonthsToDate, TURKEY_OFFSET_MS } from "@zenweld/utils";
import { isEmailAddress } from "./email";
import { turkeyYear } from "./orders";
import { isValidBusinessTaxNumber } from "./payment";
import type { PaymentPreference, Quote, ServiceReason, WarrantyRecord } from "./types";

/**
 * FORM KURALLARI (site ve sunucu; Asama 5.3)
 *
 * Teklif, servis talebi ve garanti kaydinin tarayicida da sunucuda da ayni
 * olan kurallari. Veritabani modunda kaydi sunucu yapar ve bu kurallari
 * yeniden denetler.
 */

export const PAYMENT_PREFERENCES: PaymentPreference[] = ["vadeli", "cek", "havale", "belirsiz"];
/** Teklif Al'da vadeli odeme icin secilebilen gunler */
export const QUOTE_TERM_DAYS = [30, 45, 60, 90, 120];
export const SERVICE_REASONS: ServiceReason[] = ["kurulum", "bakim", "onarim", "egitim"];
export const SERVICE_COMPLAINT_MAX = 400;

/** Kayit numarasi onekleri: TKL-2026-0004, SRV-2026-0034 (yil Turkiye saatine gore). */
export const quoteCodePrefix = (at: Date) => `TKL-${turkeyYear(at)}-`;

/** Teklif satirinda adet 1–9.999 (sepette 1–99; IS-KURALLARI › Teklif). */
export const MAX_QUOTE_QUANTITY = 9999;
export const clampQuoteQuantity = (quantity: number) =>
  Math.max(1, Math.min(MAX_QUOTE_QUANTITY, Math.floor(Number(quantity)) || 1));
export const serviceCodePrefix = (at: Date) => `SRV-${turkeyYear(at)}-`;
export const FORM_CODE_DIGITS = 4;

/** Seri numarasi bosluksuz basa/sona, buyuk harfle karsilastirilir ve saklanir. */
export const normalizeSerial = (serial: string) => serial.trim().toUpperCase();
export const isValidPostalCode = (value: string) => /^\d{5}$/.test(value);
/** Satici firmanin VKN'si (10 hane) ya da sahis firmasinda T.C. kimlik no (11 hane); saglamasi tutmali. */
export const isValidSellerTaxNumber = (value: string) => isValidBusinessTaxNumber(value);

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Zenweld urunlerinin garanti suresi (ay; KARARLAR K-139): yeni urunun
 * baslangic degeri ve urun bulunamazsa bitis tarihinin hesabi. Force
 * serisinin +1 yili (+12 ay; K-166) ayrica eklenir.
 */
export const DEFAULT_WARRANTY_MONTHS = 24;

/**
 * Garanti bitis tarihi (YYYY-AA-GG): kayit gunu (Turkiye saati) + urunun
 * garanti suresi, uzatilmis garantide +12 ay. Formda satin alma tarihi
 * sorulmadigi icin sure kayit tarihinden baslar.
 */
export function warrantyExpiryDate(registeredAt: Date, months: number, extended: boolean): string {
  const local = new Date(registeredAt.getTime() + TURKEY_OFFSET_MS);
  const end = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + months + (extended ? 12 : 0), local.getUTCDate()));
  return `${end.getUTCFullYear()}-${pad(end.getUTCMonth() + 1)}-${pad(end.getUTCDate())}`;
}

/**
 * Panelde "uzatilmis garanti" acilip kapaninca bitis tarihine 12 ay eklenir
 * ya da cikarilir; elle girilmis tarih korunur (YYYY-AA-GG). 29 Subat + 12
 * ay 1 Mart olur (karar; IS-KURALLARI › 10).
 */
export function toggledWarrantyExpiry(expiresAt: string, extended: boolean): string {
  return addMonthsToDate(expiresAt, extended ? 12 : -12);
}

/** Bitis tarihi bicimi: gecerli bir YYYY-AA-GG. */
export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y = NaN, m = NaN, d = NaN] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/* ------------------------------ Yorumlar ------------------------------ */

/** Anasayfadaki kayan seritte en fazla bu kadar yorum gosterilir (panel ve sunucu ayni sinir). */
export const FEATURED_REVIEW_LIMIT = 10;

/** Anasayfa siniri dolunca panelin verdigi hata. */
export const featuredReviewLimitText = () =>
  `Anasayfada en fazla ${FEATURED_REVIEW_LIMIT} yorum gösterilebilir. Önce birini çıkarın.`;


/* ------------------------------------------------------------------ */
/* Bayilik basvurusu (/api/bayilik alanlari; KARARLAR K-100, K-109)     */
/* ------------------------------------------------------------------ */

/** Bayilik formundaki "sektordeki yil" secenekleri. */
const DEALER_YEARS = ["0-2", "3-5", "6-10", "10+"];

/**
 * Bayilik formunun alanlari ve en fazla uzunluklari (karakter): teklif ve
 * servis formundaki gibi; fazlasi kesilir (kod incelemesi 5.8).
 */
export const DEALER_FORM_LIMITS: Record<string, number> = {
  company: 200,
  taxOffice: 100,
  city: 80,
  sector: 200,
  years: 10,
  brands: 300,
  hasShowroom: 10,
  hasService: 10,
  contactName: 200,
  email: 200,
  phone: 40,
  message: 4000,
};

/**
 * Bayilik basvurusunun denetimi; tarayici da sunucu da ayni kurali
 * kullanir: firma, sehir, yetkili, telefon ve gecerli e-posta zorunlu.
 * Sorun yoksa null.
 */
export function dealerApplicationProblem(v: Record<string, string>): "eksik-alan" | "gecersiz-eposta" | null {
  if (!v.company || !v.city || !v.contactName || !v.email || !v.phone) return "eksik-alan";
  if (!isEmailAddress(v.email)) return "gecersiz-eposta";
  return null;
}

/** Urun sayfasindaki destek sorusunun alanlari ve en fazla uzunluklari (karakter; fazlasi kesilir). */
export const SUPPORT_QUESTION_LIMITS: Record<string, number> = {
  productName: 200,
  productSku: 60,
  productUrl: 500,
  message: 4000,
  name: 200,
  email: 200,
  phone: 40,
};

/**
 * Sitenin kendi sayfasinin yolu (kod incelemesi 7.6): "/" ile baslayan site
 * ici yol ("/urun/evomig-205-p?x=1"); sitenin kendi adresi (origin
 * verilirse) yoluna cevrilir. Baska site ("https://…", "//…", "/\\…") ve
 * bozuk adres undefined: panelde baglanti yapilmaz, kayda yazilmaz.
 */
export function sitePath(value: string | undefined, origin?: string): string | undefined {
  const text = value?.trim();
  if (!text) return undefined;
  const base = "https://site.invalid";
  try {
    const absolute = /^[a-z][a-z0-9+.-]*:/i.test(text);
    if (absolute && (!origin || new URL(text).origin !== new URL(origin).origin)) return undefined;
    if (!absolute && !text.startsWith("/")) return undefined;
    const url = absolute ? new URL(text) : new URL(text, base);
    if (!absolute && url.origin !== base) return undefined;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return undefined;
  }
}

/**
 * Urun destek sorusunun denetimi (tarayici ve sunucu): soru zorunlu;
 * e-posta ya da telefondan biri zorunlu; e-posta yazildiysa gecerli olmali.
 * Sorun yoksa null.
 */
export function supportQuestionProblem(v: Record<string, string>): "mesaj-bos" | "iletisim-yok" | "gecersiz-eposta" | null {
  if (!v.message) return "mesaj-bos";
  if (!v.email && !v.phone) return "iletisim-yok";
  if (v.email && !isEmailAddress(v.email)) return "gecersiz-eposta";
  return null;
}

const yesNo = (value: string | undefined) => (value === "evet" ? true : value === "hayir" ? false : undefined);

/**
 * Bayilik formunun alanlari -> basvuru kaydinin alanlari. Bos alan yok
 * sayilir; listede olmayan yil secimi alinmaz. Veritabani modunda sunucu,
 * demo modunda tarayici ayni kurali kullanir.
 */
export function dealerApplicationFields(v: Record<string, string | undefined>) {
  return {
    companyName: v.company ?? "",
    taxInfo: v.taxOffice || undefined,
    city: v.city || undefined,
    sector: v.sector || undefined,
    yearsInSector: v.years && DEALER_YEARS.includes(v.years) ? v.years : undefined,
    brands: v.brands || undefined,
    hasShowroom: yesNo(v.hasShowroom),
    hasService: yesNo(v.hasService),
    contactName: v.contactName || undefined,
    email: v.email ?? "",
    phone: v.phone || undefined,
    message: v.message || undefined,
  };
}

/* ------------------------------ Hesabim › Tekliflerim ------------------------------ */

/** Musterinin gordugu teklif: ic not ve atanan temsilci yok. */
export type MemberQuote = Omit<Quote, "adminNote" | "assignedTo">;

export function memberQuote(q: Quote): MemberQuote {
  const view: Quote = { ...q };
  delete view.adminNote;
  delete view.assignedTo;
  return view;
}

/* ------------------------------ Hesabim › Garantilerim ------------------------------ */

/**
 * Uyenin gordugu garanti kaydi: fatura kararini veren yonetici ve karar
 * zamani yok (Mesajlarim'daki gibi; KARARLAR K-130, kod incelemesi 5.10).
 * Kararin kendisi ve musteriye yazilan not (checkNote) gorunur.
 */
export type MemberWarrantyRecord = Omit<WarrantyRecord, "checkedBy" | "checkedAt">;

export function memberWarranty(w: WarrantyRecord): MemberWarrantyRecord {
  const view: WarrantyRecord = { ...w };
  delete view.checkedBy;
  delete view.checkedAt;
  return view;
}
