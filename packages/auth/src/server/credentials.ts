import { createHash, randomBytes } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { schema } from "@zenweld/db";
import { ACCOUNT_LOGIN_LIMIT, AUTH_ERRORS, LOGIN_LIMIT, NO_FAILED_LOGINS, afterFailedLogin, isLoginLocked, type LoginAttempts } from "../rules";
import { checkPassword, checkPasswordWithoutAccount, hashPassword } from "./password";
import type { AuthDb } from "./session";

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
 * - Sifre denemesi (giris, sifre degistirme, hesap silme) hesap +
 *   ziyaretcinin adresi (IP) basina sayilir (login_attempts): o adresten
 *   kilitliyse reddedilir; yanlis sifre sayilir, 15 dakikada 10. yanlista
 *   hesaba o adresten 15 dakika girilemez (rules.ts › afterFailedLogin).
 *   Baska adresten giris surer: hesabi bilen biri onu tek adresten herkese
 *   kilitleyemez.
 * - Hesap basina ust sinir (K-183): hesabin butun adreslerdeki yanlislari
 *   ayrica toplanir (ip "*"); 15 dakikada 50. yanlista hesap herkese 15
 *   dakika kapanir (rules.ts › ACCOUNT_LOGIN_LIMIT). Basarili giris bu
 *   toplami silmez; sure dolunca kendiliginden duser.
 * - Sayacin anahtari girilen e-posta ya da kullanici adidir: hesap yoksa
 *   (ya da bu bolumun hesabi degilse) da ayni sekilde sayilir ve sahte bir
 *   ozetle ayni agirlikta sifre denetimi yapilir; yanit, kilit ve yanit
 *   suresi hesabin olup olmadigini ele vermez.
 * - Sifre degisince (degistirme, sifirlama, yonetici komutu) hesabin butun
 *   adreslerdeki sayaci ve kilidi silinir.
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

/* ------------------------- Yanlis sifre sayaci ------------------------- */

/** Hangi girisin sayaci: site uyeligi, panel ya da teknik servis paneli. */
export type AttemptScope = "site" | "admin" | "service";

/** Sayacin anahtari: giris, girilen e-posta ya da kullanici adi ve ziyaretcinin adresi. */
export interface AttemptKey {
  scope: AttemptScope;
  login: string;
  /** Bilinmiyorsa (sunucu ayari eksik) bos: bilinmeyenler tek sayacta, hesap basina eski kural gibi. */
  ip?: string;
}

/** Son yanlis denemeden bu kadar sonra satirin etkisi kalmaz (pencere de kilit de dolmus); silinir. */
const STALE_AFTER_MS = Math.max(LOGIN_LIMIT.windowMs, LOGIN_LIMIT.lockMs);
/** Her yanlis denemede en cok bu kadar eski satir silinir (tablo buyumesin). */
const SWEEP_LIMIT = 100;

/** E-posta ve kullanici adi girildigi gibi degil, girisin aradigi bicimde sayilir: bosluksuz, kucuk harf. */
const loginName = (login: string) => login.trim().toLowerCase();

/** Sayacin satir anahtari (login_attempts): adres bilinmiyorsa bos. */
export const attemptKey = (key: AttemptKey) => ({ scope: key.scope, login: loginName(key.login), ip: key.ip ?? "" });
export type AttemptRowKey = ReturnType<typeof attemptKey>;

/**
 * Hesabin butun adreslerdeki toplam sayacinin adres yeri (K-183). Gercek
 * adres "*" olamaz (apps › lib/server/client-ip.ts yalnizca gecerli IP alir).
 */
export const ALL_ADDRESSES = "*";

/** Yanlis deneme sayaclarinin deposu: veritabaninda login_attempts (birim testinde bellekte). */
export interface AttemptStore {
  /** Anahtarin sayaci; islem sonuna kadar ayni anahtarla gelen denemeler bekler. Satir yoksa bos sayac. */
  lock(key: AttemptRowKey): Promise<LoginAttempts>;
  /** Yanlis denemeden sonraki sayac yazilir. */
  save(key: AttemptRowKey, next: LoginAttempts, now: Date): Promise<void>;
}

const attempts = schema.loginAttempts;

const matches = (key: AttemptRowKey) => and(eq(attempts.scope, key.scope), eq(attempts.login, key.login), eq(attempts.ip, key.ip));

/**
 * login_attempts. Kilit pg_advisory_xact_lock ile alinir: ayni anda gelen
 * yanlis denemeler dogru sayilir (satir henuz yokken de). Her yanlis
 * denemede eskimis satirlar silinir.
 */
const attemptStore = (db: AuthDb): AttemptStore => ({
  async lock(key) {
    await db.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`login-attempts:${key.scope}:${key.login}:${key.ip}`}, 0))`);
    const [row] = await db.select().from(attempts).where(matches(key));
    return row ? { failedCount: row.failedCount, failedSince: row.failedSince, lockedUntil: row.lockedUntil } : NO_FAILED_LOGINS;
  },
  async save(key, next, now) {
    const columns = { failedCount: next.failedCount, failedSince: next.failedSince, lockedUntil: next.lockedUntil, updatedAt: now };
    await db
      .insert(attempts)
      .values({ ...key, ...columns })
      .onConflictDoUpdate({ target: [attempts.scope, attempts.login, attempts.ip], set: columns });
    // Baska islemin yazdigi (kilitli) satir atlanir: beklenmez, kilitlenme olmaz.
    const before = new Date(now.getTime() - STALE_AFTER_MS);
    await db.execute(
      sql`delete from ${attempts} where (${attempts.scope}, ${attempts.login}, ${attempts.ip}) in (
        select ${attempts.scope}, ${attempts.login}, ${attempts.ip} from ${attempts}
        where ${attempts.updatedAt} < ${before} limit ${SWEEP_LIMIT} for update skip locked)`,
    );
  },
});

/**
 * Sifre denemesi (kural; deposu disaridan). Bu adresten ya da hesabin
 * toplamindan (K-183) kilitliyse 429. Hesap yoksa (undefined; ya da bu
 * bolumun hesabi degilse) sahte ozetle ayni agirlikta denetim yapilir ve
 * yanlis sayilir. Sifre yanlissa deneme iki sayaca da yazilir: adresin
 * 10. ya da hesabin toplam 50. yanlisinda 429, oncesinde `wrong`. Dogruysa
 * hesap doner; sayac silinmez (basarili giriste clearAttempts, sifre
 * degisince clearAccountAttempts).
 */
export async function checkAttempt<A extends { passwordHash: string }>(
  store: AttemptStore,
  key: AttemptKey,
  account: A | undefined,
  plain: unknown,
  wrong: AccountFailure,
  now: Date,
): Promise<{ ok: true; account: A } | AccountFailure> {
  const at = attemptKey(key);
  const all = { ...at, ip: ALL_ADDRESSES };
  // Kilitler hep ayni sirayla alinir (once hesabin toplami): ayni anda gelen denemeler birbirini beklemede kilitlemez.
  const total = await store.lock(all);
  const state = await store.lock(at);
  if (isLoginLocked(total, now) || isLoginLocked(state, now)) return fail(429, AUTH_ERRORS.tooManyAttempts);
  const password = typeof plain === "string" ? plain : "";
  if (account === undefined) {
    // Hesap varken ve yokken yanit suresi ayni olsun (kimin hesabi oldugu anlasilmasin).
    await checkPasswordWithoutAccount(password);
  } else if (await checkPassword(password, account.passwordHash)) {
    return { ok: true, account };
  }
  const next = afterFailedLogin(state, now);
  const nextTotal = afterFailedLogin(total, now, ACCOUNT_LOGIN_LIMIT);
  await store.save(at, next, now);
  await store.save(all, nextTotal, now);
  return next.lockedUntil || nextTotal.lockedUntil ? fail(429, AUTH_ERRORS.tooManyAttempts) : wrong;
}

/** Sifre denemesi veritabaninda (checkAttempt). Cagiran islem (transaction) icinde cagirir. */
export const passwordAttempt = <A extends { passwordHash: string }>(
  db: AuthDb,
  key: AttemptKey,
  account: A | undefined,
  plain: unknown,
  wrong: AccountFailure,
  now: Date,
) => checkAttempt(attemptStore(db), key, account, plain, wrong, now);

/** Basarili giris: bu adresin sayaci silinir (baska adreslerinki ve hesabin toplami kalir; K-183). */
export async function clearAttempts(db: AuthDb, key: AttemptKey): Promise<void> {
  await db.delete(attempts).where(matches(attemptKey(key)));
}

/** Sifre degisti: hesabin (e-posta ya da kullanici adi) butun adreslerdeki sayaci, toplami ve kilidi silinir. */
export async function clearAccountAttempts(db: AuthDb, scopes: AttemptScope[], login: string): Promise<void> {
  await db.delete(attempts).where(and(inArray(attempts.scope, scopes), eq(attempts.login, loginName(login))));
}

/** Yeni sifrenin kolonlari: guclu ozet ve degisme ani (sayac clearAccountAttempts ile silinir). */
export async function newPasswordColumns(plain: string, now: Date) {
  return { passwordHash: await hashPassword(plain), passwordChangedAt: now, updatedAt: now };
}

export const RESET_RULES = { lifetimeMs: 60 * 60_000, cooldownMs: 15 * 60_000 };

/** Bir hesap turunun sifirlama baglantilari (password_reset_tokens, service_password_reset_tokens). */
export interface ResetTokens {
  /** Hesabin en son uretilen baglantisinin ani; yoksa undefined. */
  latestCreatedAt(ownerId: string): Promise<Date | undefined>;
  /** Hesabin eski baglantilari silinir, yenisi yazilir. */
  replace(ownerId: string, token: { tokenHash: string; createdAt: Date; expiresAt: Date }): Promise<void>;
}

/**
 * Yeni tek kullanimlik baglanti (sifre sifirlama; e-posta dogrulamada
 * rules: VERIFY_RULES); hesabin son baglantisindan bekleme suresi
 * gecmediyse null.
 */
export async function issueResetToken(
  tokens: ResetTokens,
  ownerId: string,
  now: Date,
  rules: { lifetimeMs: number; cooldownMs: number } = RESET_RULES,
): Promise<{ token: string; expiresAt: Date } | null> {
  const latest = await tokens.latestCreatedAt(ownerId);
  if (latest && now.getTime() - latest.getTime() < rules.cooldownMs) return null;
  const { token, digest } = newToken();
  const expiresAt = new Date(now.getTime() + rules.lifetimeMs);
  await tokens.replace(ownerId, { tokenHash: digest, createdAt: now, expiresAt });
  return { token, expiresAt };
}
