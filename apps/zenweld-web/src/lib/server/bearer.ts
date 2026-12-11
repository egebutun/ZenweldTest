import { createHash, timingSafeEqual } from "node:crypto";
import { warnEnvOnce } from "@zenweld/utils";

/**
 * GIZLI ANAHTARLA ACILAN UCLARIN DENETIMI (/api/yenile, /api/sap/stok,
 * /api/sap/siparis, /api/sap/seri, /api/posta/oku)
 *
 * - Anahtar (ortam degiskeni) tanimli degilse uc kapalidir (404).
 * - Anahtar en az MIN_SECRET_LENGTH karakter olmalidir; kisaysa tanimli
 *   degil sayilir (uc kapali, 404) ve nedeni sunucu kaydina bir kez yazilir
 *   (secretFromEnv; anahtarin degeri yazilmaz). Site acilmaya devam eder.
 * - Istek "Authorization: Bearer <anahtar>" basligini tasimalidir; anahtar
 *   sabit surede karsilastirilir (401).
 */
const digest = (text: string) => createHash("sha256").update(text).digest();

/** Gizli anahtarin en kisa uzunlugu (karakter). */
export const MIN_SECRET_LENGTH = 32;

/** Sitenin gizli anahtarlari ve kisa olunca kapanan is (sunucu kaydindaki neden). */
const SECRET_USES = {
  REVALIDATE_SECRET: "siteyi beklemeden yenileme ucu (/api/yenile) kapalı; hazırlanan videolar sitede en geç bir dakikada görünür",
  CRON_SECRET: "zamanlanmış işlerin uçları (/api/sap/stok, /api/sap/siparis, /api/sap/seri, /api/posta/oku) kapalı",
} as const;

export type SecretName = keyof typeof SECRET_USES;

/**
 * Ortam degiskenindeki gizli anahtar; bos ya da MIN_SECRET_LENGTH'ten
 * kisaysa undefined (tanimli degil). Kisaysa nedeni sunucu kaydina bir kez
 * yazilir.
 */
export function secretFromEnv(name: SecretName, env: Record<string, string | undefined> = process.env): string | undefined {
  const value = env[name];
  if (!value) return undefined;
  if (value.length >= MIN_SECRET_LENGTH) return value;
  warnEnvOnce(`${name} en az ${MIN_SECRET_LENGTH} karakter olmalı (şu an ${value.length} karakter); ${SECRET_USES[name]}.`);
  return undefined;
}

export function checkBearer(
  secret: string | undefined,
  authorization: string | null,
): { ok: true } | { ok: false; status: 401 | 404; error: string } {
  if (!secret || secret.length < MIN_SECRET_LENGTH) return { ok: false, status: 404, error: "kapali" };
  const token = authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : "";
  if (!token || !timingSafeEqual(digest(token), digest(secret))) return { ok: false, status: 401, error: "yetkisiz" };
  return { ok: true };
}
