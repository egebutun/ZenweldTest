// @ts-check
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * SITENIN GIZLI ANAHTARLA ACILAN UCLARINI CAGIRAN BETIKLERIN ORTAK ISKELETI
 * (npm run site:yenile, sap:stok, sap:siparis, sap:seri, posta:oku; ek not 11.7)
 *
 * - Ayarlar apps/zenweld-web/.env.local'dan okunur: anahtar (REVALIDATE_SECRET
 *   ya da CRON_SECRET; sitenin calistigi sunucudakiyle ayni) ve SITE_URL
 *   (bossa NEXT_PUBLIC_SITE_URL, o da bossa http://localhost:3000).
 * - Uc sitenin kendisidir; betik yalnizca cagirir ve sonucu yazar.
 * - Uc farkli bildirilir (ek not 11.10): siteye ulasilamadi; site hata kodu
 *   dondu (nedeni); yanit sitenin ucundan gelmedi (JSON degil) ya da
 *   beklenen bicimde degil (adres baska bir siteyi ya da sitenin onundeki
 *   sunucunun hata sayfasini gosteriyor olabilir). Eskiden son durum da
 *   "Siteye ulasilamadi" ya da ekrana "undefined" yaziyordu.
 * - Anahtar en az MIN_SECRET_LENGTH karakter olmalidir; site daha kisa
 *   anahtarla ucu acmaz (apps/zenweld-web/src/lib/server/bearer.ts ›
 *   MIN_SECRET_LENGTH ile ayni). Kisaysa betik siteyi cagirmadan durur.
 * Basarisizlikta 1 ile cikar; anahtar ekrana yazilmaz.
 */
const envFile = fileURLToPath(new URL("../apps/zenweld-web/.env.local", import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

/** Gizli anahtarin en kisa uzunlugu (karakter; bearer.ts ile ayni). */
const MIN_SECRET_LENGTH = 32;

/** Sitenin adresi (sonda / yok). */
export const site = (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/**
 * Hata yazilir, betik 1 ile cikar.
 * @param {string} message
 * @returns {never}
 */
export function fail(message) {
  console.error(message);
  process.exit(1);
}

/**
 * Ucun JSON yaniti (nesne).
 * @typedef {Record<string, any>} SiteResult
 */

/**
 * Ucu cagirir. reasons(yanit): hata koduna gore aciklamalar; fields:
 * basarili yanitta bulunmasi gereken alanlar; always(yanit): kod ne olursa
 * olsun once yazilacaklar (posta kutularinin sonucu); report(yanit):
 * basarida yazilacak ozet.
 * @param {object} call
 * @param {"REVALIDATE_SECRET" | "CRON_SECRET"} call.secretName
 * @param {string} call.readme README'deki bolum
 * @param {string} call.path
 * @param {unknown} [call.body] Varsa JSON olarak gonderilir.
 * @param {string} call.failure
 * @param {(result: SiteResult) => Record<number, string>} call.reasons
 * @param {string[]} [call.fields]
 * @param {(result: SiteResult) => void} [call.always]
 * @param {(result: SiteResult) => void} call.report
 * @returns {Promise<void>}
 */
export async function callSite({ secretName, readme, path, body, failure, reasons, fields = [], always, report }) {
  const secret = process.env[secretName];
  if (!secret) fail(`${secretName} tanımlı değil (apps/zenweld-web/.env.local; README › ${readme}).`);
  if (secret.length < MIN_SECRET_LENGTH) {
    fail(`${secretName} en az ${MIN_SECRET_LENGTH} karakter olmalı (apps/zenweld-web/.env.local; README › ${readme}); site daha kısa anahtarla ucu açmaz.`);
  }

  let response;
  try {
    response = await fetch(`${site}${path}`, {
      method: "POST",
      headers: { authorization: `Bearer ${secret}`, ...(body === undefined ? {} : { "content-type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    fail(`Siteye ulaşılamadı: ${site} (site çalışıyor mu?)`);
  }

  const text = await response.text().catch(() => "");
  /** @type {SiteResult | null} */
  let result = null;
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) result = parsed;
  } catch {
    /* JSON degil: asagida beklenmeyen yanit */
  }
  // Sitenin uclari hata kodunda da JSON doner. JSON olmayan yanit: 5xx'te
  // site ya da onundeki sunucu hata vermistir (or. site kapali, uc icinde
  // beklenmeyen hata); digerlerinde adres baska bir siteyi gosteriyordur.
  const cause = response.status >= 500 ? "site ya da önündeki sunucu hata verdi (sunucu kayıtlarına bakın)." : `adres doğru mu: ${site}?`;
  const unexpected = `Site beklenmeyen bir yanıt verdi (HTTP ${response.status}); ${cause} Yanıt: ${text.slice(0, 200) || "boş"}`;
  if (!result) fail(unexpected);
  always?.(result);
  if (!response.ok) fail(reasons(result)[response.status] ?? `${failure} (HTTP ${response.status}).`);
  if (fields.some((field) => !(field in result))) fail(unexpected);
  report(result);
}
