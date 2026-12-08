import { randomBytes } from "node:crypto";
import { swapItems } from "@zenweld/utils";
import type { ErrorField } from "@zenweld/data";

/**
 * PANEL YAZMALARININ ORTAK PARCALARI (veritabani modu; Asama 5, KARARLAR K-99)
 *
 * Panelin her alani (admin-sales.ts, admin-requests.ts...) ayni kurallarla
 * yazar:
 * - Yazan fonksiyon bir islem (transaction) icinde cagrilir; kayit satiri
 *   kilitlenir (FOR UPDATE).
 * - Istek, ekranin gordugu son degisiklik anini (updatedAt) tasir. Kayit o
 *   andan sonra degismisse (baska yonetici, musteri ya da sistem)
 *   kaydedilmez: "Bu kayit siz actiktan sonra degisti; sayfayi yenileyin."
 * - Basarili yazma kaydin yeni son degisiklik anini dondurur; ekran sayfa
 *   yenilenmeden yaptigi ikinci kayitta bunu gonderir (kendi degisikligi
 *   "baskasinin degisikligi" sayilmaz).
 * - Ayni islemde audit_log'a yazilir (audit.ts).
 */

export interface PanelFailure {
  ok: false;
  status: 400 | 404 | 409;
  error: string;
  /** Hatali alan: panel hatayi o alanin sekmesinde gosterir (kalan notlar 6.3). */
  field?: ErrorField;
}

export type PanelResult<T extends object = object> = ({ ok: true } & T) | PanelFailure;

/** Basarili yazmanin yaniti: kaydin yeni son degisiklik ani (silmede yok). */
export type Saved = { updatedAt?: string };

export const fail = (status: PanelFailure["status"], error: string, field?: ErrorField): PanelFailure =>
  field ? { ok: false, status, error, field } : { ok: false, status, error };

export const isFailure = (value: object): value is PanelFailure => "ok" in value && value.ok === false;

/** Tarayicidan gelen metin: kirpilir, en fazla maxLength karakter. */
export const text = (value: unknown, maxLength = 200) => (typeof value === "string" ? value.trim().slice(0, maxLength) : "");

export const newId = (prefix: string) => `${prefix}-${randomBytes(8).toString("hex")}`;

/** Tarayicidan gelen nesne; nesne degilse bos (dizi de bos sayilir). */
export const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

/** Kayit yoksa 404; ekran acildiktan sonra degismisse 409. */
export function checkRow<T extends { updatedAt: Date }>(
  row: T | undefined,
  input: Record<string, unknown>,
  notFound: string,
  stale: string,
): T | PanelFailure {
  if (!row) return fail(404, notFound);
  if (row.updatedAt.toISOString() !== input.updatedAt) return fail(409, stale);
  return row;
}

/**
 * Yoksa acilabilen kayit (ilk kayit; ornegin ayar satiri, Hakkimizda): kayit
 * yoksa undefined (yenisi acilir); varsa ekranin gordugu anla ayni olmali,
 * degilse 409. Ekran kaydi hic gormediyse (updatedAt yok) ama kayit varsa
 * da 409: bu arada baskasi acmistir (kalan notlar 8.5).
 */
export function checkOptionalRow<T extends { updatedAt: Date }>(
  row: T | undefined,
  input: Record<string, unknown>,
  stale: string,
): T | undefined | PanelFailure {
  if (!row) return undefined;
  if (row.updatedAt.toISOString() !== input.updatedAt) return fail(409, stale);
  return row;
}

/** Yazildi: yeni son degisiklik ani. */
export const saved = (at: Date) => ({ ok: true as const, updatedAt: at.toISOString() });

/** Degisen bir sey yok; kayit yazilmadi. */
export const unchanged = (row: { updatedAt: Date }) => ({ ok: true as const, updatedAt: row.updatedAt.toISOString() });

/** Sira oklari: kaydi bir yukari (-1) ya da asagi (+1) tasir; siralar 1, 2, 3... olur. Degisen satirlar doner. */
export function reorder<T extends { id: string; position: number }>(rows: T[], id: string, step: -1 | 1) {
  const index = rows.findIndex((r) => r.id === id);
  const target = index + step;
  if (index < 0 || target < 0 || target >= rows.length) return [];
  const list = [...rows];
  swapItems(list, index, target);
  return list
    .map((row, i) => ({ id: row.id, before: row.position, after: i + 1 }))
    .filter((r) => r.before !== r.after);
}

/** Istekteki yon: -1 ya da +1; baska bir sey gecersiz. */
export const direction = (value: unknown): -1 | 1 | null => (value === -1 || value === 1 ? value : null);

/** Hatanin kendisi ya da sardigi hatalar arasinda PostgreSQL kodu tasiyan. */
function pgErrorOf(error: unknown): { code: string; message?: unknown } | undefined {
  for (let e: unknown = error, i = 0; e && i < 3; e = (e as { cause?: unknown }).cause, i++) {
    const code = (e as { code?: unknown }).code;
    if (typeof code === "string" && /^[0-9A-Z]{5}$/.test(code)) return e as { code: string; message?: unknown };
  }
  return undefined;
}

/** PostgreSQL hata kodu (drizzle hatayi sarabilir: kendisi ya da cause). */
export const pgErrorCode = (error: unknown): string | undefined => pgErrorOf(error)?.code;

/**
 * Veritabaninin kendi hata metni. drizzle'in sardigi hatanin metni butun
 * sorguyu ve degerlerini (or. e-postanin metni) icerir; panele o yazilmaz.
 */
export function pgErrorMessage(error: unknown): string {
  const message = pgErrorOf(error)?.message;
  if (typeof message === "string") return message;
  return error instanceof Error ? error.message : String(error);
}

/**
 * Islem kilitlenmede (deadlock, 40P01) veritabaninca durdurulursa bir kez
 * yeniden calistirilir. Yalnizca disariya etkisi olmayan (e-posta gondermeyen)
 * islemlerde kullanilir: urun kaydi ile stok dosyasi ayni anda calisinca
 * birbirini bekleyebilir (kod incelemesi 3.10).
 */
export async function retryOnDeadlock<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (pgErrorCode(error) !== "40P01") throw error;
    return run();
  }
}
