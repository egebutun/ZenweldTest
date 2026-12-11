import { TURKEY_OFFSET_MS } from "./time";

/**
 * Tutar (KARARLAR K-180: tutarlar tam liraya yuvarlanmaz): tam sayida
 * "₺750", kuruslu tutarda "₺1.250,50". Toplamadaki kesir hatasi (or.
 * 2.399,9999999) yazida kuruşa yuvarlanir; hesap degismez.
 */
export function formatPrice(amount: number): string {
  const value = round2(amount);
  const digits = Number.isInteger(value) ? 0 : 2;
  return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
}

/**
 * Tarih ve saat her zaman Turkiye saatiyle yazilir. Saat dilimi verilmezse
 * sayfayi onceden ureten sunucu (UTC) ile tarayici farkli gun yazar:
 * Turkiye saatiyle 00:00-03:00 arasindaki kayit sunucuda bir gun once
 * gorunur ve React "hydration" hatasi verir.
 */
const TIME_ZONE = "Europe/Istanbul";

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: TIME_ZONE,
  }).format(d);
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(d);
}

/**
 * ISO tarih <-> <input type="datetime-local"> degeri. Alan Turkiye saatiyle
 * doldurulur ve okunur (tarayicinin saat dilimi kullanilmaz); kayit ISO
 * (UTC) olarak tutulur.
 */
export function toDateTimeLocal(iso?: string): string {
  if (!iso) return "";
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return "";
  return new Date(time + TURKEY_OFFSET_MS).toISOString().slice(0, 16);
}

export function fromDateTimeLocal(value: string): string | undefined {
  if (!value) return undefined;
  // Alanin degerinde saat dilimi yok ("2026-08-12T09:00"): Turkiye saati sayilir.
  const time = Date.parse(`${value}Z`);
  return Number.isNaN(time) ? undefined : new Date(time - TURKEY_OFFSET_MS).toISOString();
}

/**
 * Yalnizca rakamlardan olusan metni sayiya cevirir; bas ve sondaki bosluk
 * atlanir. Baska her yazim NaN: "1e2", "0x10", "1.5", "-3", "" (Number()
 * bunlarin bazilarini sayi sayar).
 */
export function parseDigits(text: string): number {
  const t = text.trim();
  return /^\d+$/.test(t) ? Number(t) : Number.NaN;
}

/** Iki ondaliga yuvarlar: TL'de kurus (sepet, servis ucretleri, istatistik), patlak semada nokta yeri (yuzde). */
export const round2 = (n: number) => Math.round(n * 100) / 100;

/** KDV dahil fiyat, kurusuyla (K-180: tam liraya yuvarlanmaz). 999.999 ₺ + %20 → 1.199.998,80 ₺. */
export function priceWithVat(exVat: number, vatRate: number): number {
  return round2(exVat * (1 + vatRate / 100));
}

/** HTML'e gomulecek kullanici metnini zararsiz hale getirir (e-posta, harita baloncugu). */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Link (slug) harfleri: once Turkce kucuk harf ve "ı" -> "i"; sonra harfler
 * isaretlerinden ayrilir ve isaretler atilir. Boylece sapkali harfler
 * ("Hakkâri" -> "hakkari") ve Mac'ten kopyalanan ayrik yazilmis harfler
 * ("s" + cengel -> "s") da sadelesir; kalan her sey tireye doner.
 */
const slugChars = (value: string) =>
  value
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-");

/**
 * Turkce karakterleri sadelestirerek URL'ye uygun bir slug uretir.
 * "İmatech 2026 Fuarı" -> "imatech-2026-fuari"
 */
export function slugify(value: string): string {
  return slugChars(value).replace(/^-|-$/g, "");
}

/**
 * Link alanina yazilirken: sondaki tire silinmez, yoksa "arc-200" yazilirken
 * "arc-" asamasinda tire kaybolur. Alandan cikinca ve kayitta slugify tamamlar.
 */
export function slugifyDraft(value: string): string {
  return slugChars(value).replace(/^-/, "");
}

/**
 * "YYYY-AA-GG" tarihine ay ekler (eksi deger cikarir). Gun hedef ayda yoksa
 * ayin son gunu alinir, sonraki aya tasmaz: 31.08.2026 + 6 ay = 28.02.2027,
 * 29.02.2028 + 12 ay = 28.02.2029 (K-192). Okunamayan tarih ya da ay sayisi
 * hata firlatir ("NaN-NaN-NaN" gibi gecersiz bir tarih donmez).
 */
export function addMonthsToDate(date: string, months: number): string {
  // Eksik parca NaN olur; sonuc gecersiz tarihse hata.
  const [y = NaN, m = NaN, d = NaN] = date.split("-").map(Number);
  // Hedef ayin son gunu: bir sonraki ayin 0. gunu.
  const lastDay = new Date(Date.UTC(y, m + months, 0)).getUTCDate();
  const end = new Date(Date.UTC(y, m - 1 + months, Math.min(d, lastDay)));
  if (Number.isNaN(end.getTime())) throw new Error(`Tarihe ay eklenemedi: "${date}" + ${months}`);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${end.getUTCFullYear()}-${pad(end.getUTCMonth() + 1)}-${pad(end.getUTCDate())}`;
}

/** "Murat Kapucu" -> "MK": fotografi olmayan kisinin bas harfleri (satis temsilcisi, Force yetkilisi). */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toLocaleUpperCase("tr");
}
