import { createHash, randomBytes } from "node:crypto";
import { AUTH_ERRORS, NO_FAILED_LOGINS, afterFailedLogin, isLoginLocked, type LoginAttempts } from "../rules";
import { checkPassword, hashPassword } from "./password";

/**
 * UYE VE SERVIS HESABININ ORTAK GIRIS KURALLARI (yalnizca sunucu;
 * KARARLAR K-94, K-95, K-131; docs/SUNUCU.md › Sifre ve oturum)
 *
 * Site uyesi (users) ve teknik servis hesabi (service_accounts) ayni
 * kurallarla calisir. Kural burada bir kez yazilir; uyelik (accounts.ts,
 * password-reset.ts, session.ts) ve servis paneli (service.ts) bunu
 * kullanir:
 * - Oturum ve sifirlama anahtari 32 rastgele bayttir; veritabaninda
 *   anahtarin kendisi degil ozeti (sha256) durur.
 * - Sifre denemesi (giris, sifre degistirme, hesap silme): hesap kilitliyse
 *   reddedilir; yanlis sifre sayilir, 15 dakikada 10. yanlista hesap 15
 *   dakika kilitlenir (rules.ts › afterFailedLogin).
 * - Sifre degisince (degistirme, sifirlama, yonetici komutu) yanlis deneme
 *   sayaci ve kilit sifirlanir.
 * - Sifirlama baglantisi 1 saat gecerlidir; ayni hesap icin 15 dakikada bir
 *   uretilir, yenisi eskilerini siler.
 */

export type AccountFailure = { ok: false; status: 400 | 401 | 403 | 409 | 429; error: string };
export const fail = (status: AccountFailure["status"], error: string): AccountFailure => ({ ok: false, status, error });

/** Veritabaninda duran anahtar ozeti. */
export const tokenDigest = (token: string) => createHash("sha256").update(token).digest("hex");

/** Yeni anahtar (cereze ya da e-postadaki baglantiya yazilir) ve saklanan ozeti. */
export function newToken(): { token: string; digest: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, digest: tokenDigest(token) };
}

/** Yanlis deneme kolonlari; users ve service_accounts'ta ayni adla. */
export interface AttemptColumns {
  failedLoginCount: number;
  failedLoginSince: Date | null;
  loginLockedUntil: Date | null;
}

const attemptsOf = (row: AttemptColumns): LoginAttempts => ({
  failedCount: row.failedLoginCount,
  failedSince: row.failedLoginSince,
  lockedUntil: row.loginLockedUntil,
});
const attemptColumns = (a: LoginAttempts): AttemptColumns => ({
  failedLoginCount: a.failedCount,
  failedLoginSince: a.failedSince,
  loginLockedUntil: a.lockedUntil,
});

/** Dogru sifreden sonra yazilir: yanlis deneme sayaci ve kilit sifirlanir. */
export const clearedAttempts = (): AttemptColumns => attemptColumns(NO_FAILED_LOGINS);

/**
 * Sifre denemesi. Hesap kilitliyse 429; sifre yanlissa deneme sayilir (save
 * hesabin satirina yazar): 10. yanlista 429, oncesinde `wrong`. Dogruysa
 * null. Cagiran hesap satirini kilitleyerek (FOR UPDATE) okur ve islem
 * (transaction) icinde cagirir; ayni anda gelen yanlis denemeler dogru
 * sayilir.
 */
export async function passwordAttempt(
  account: AttemptColumns & { passwordHash: string },
  plain: unknown,
  wrong: AccountFailure,
  save: (columns: AttemptColumns) => Promise<unknown>,
  now: Date,
): Promise<AccountFailure | null> {
  if (isLoginLocked(attemptsOf(account), now)) return fail(429, AUTH_ERRORS.tooManyAttempts);
  if (await checkPassword(typeof plain === "string" ? plain : "", account.passwordHash)) return null;
  const next = afterFailedLogin(attemptsOf(account), now);
  await save(attemptColumns(next));
  return next.lockedUntil ? fail(429, AUTH_ERRORS.tooManyAttempts) : wrong;
}

/** Yeni sifrenin kolonlari: guclu ozet ve degisme ani; sayac ve kilit sifirlanir. */
export async function newPasswordColumns(plain: string, now: Date) {
  return { passwordHash: await hashPassword(plain), passwordChangedAt: now, updatedAt: now, ...clearedAttempts() };
}

export const RESET_RULES = { lifetimeMs: 60 * 60_000, cooldownMs: 15 * 60_000 };

/** Bir hesap turunun sifirlama baglantilari (password_reset_tokens, service_password_reset_tokens). */
export interface ResetTokens {
  /** Hesabin en son uretilen baglantisinin ani; yoksa undefined. */
  latestCreatedAt(ownerId: string): Promise<Date | undefined>;
  /** Hesabin eski baglantilari silinir, yenisi yazilir. */
  replace(ownerId: string, token: { tokenHash: string; createdAt: Date; expiresAt: Date }): Promise<void>;
}

/** Yeni sifirlama baglantisi; hesabin son baglantisindan 15 dakika gecmediyse null. */
export async function issueResetToken(
  tokens: ResetTokens,
  ownerId: string,
  now: Date,
): Promise<{ token: string; expiresAt: Date } | null> {
  const latest = await tokens.latestCreatedAt(ownerId);
  if (latest && now.getTime() - latest.getTime() < RESET_RULES.cooldownMs) return null;
  const { token, digest } = newToken();
  const expiresAt = new Date(now.getTime() + RESET_RULES.lifetimeMs);
  await tokens.replace(ownerId, { tokenHash: digest, createdAt: now, expiresAt });
  return { token, expiresAt };
}
