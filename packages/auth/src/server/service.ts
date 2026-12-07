import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq, gt, isNull, lt, ne, sql } from "drizzle-orm";
import {
  canServiceAccountSignIn,
  normalizeUsername,
  servicePointOf,
  serviceSessionAccount,
  type DealerBadge,
  type ServiceSessionAccount,
} from "@zenweld/data";
import { schema, serviceAccountRecord, serviceTechnicianRecord, type PasswordMaker } from "@zenweld/db";
import {
  AUTH_ERRORS,
  NO_FAILED_LOGINS,
  SERVICE_AUTH_ERRORS,
  afterFailedLogin,
  isLoginLocked,
  passwordProblem,
  type LoginAttempts,
} from "../rules";
import type { AccountFailure, ClientInfo } from "./accounts";
import { checkPassword, checkPasswordWithoutAccount, hashPassword } from "./password";
import { RESET_RULES } from "./password-reset";
import type { AuthDb, NewSession } from "./session";

/**
 * TEKNIK SERVIS PANELI: GIRIS, OTURUM VE SIFRE (yalnizca sunucu;
 * IS-KURALLARI › 28, KARARLAR K-131)
 *
 * Servis hesaplari site uyelerinden ve yoneticilerden ayridir
 * (service_accounts); oturumlari da ayri tablodadir (service_sessions).
 * Kurallar uyelikle aynidir (K-94, K-95):
 * - Giris kullanici adiyla yapilir. Hesap yoksa da sifre yanlissa da ayni
 *   mesaj doner; 15 dakikada 10 yanlis denemeden sonra hesap 15 dakika
 *   kilitlenir.
 * - Oturum anahtarinin ozeti saklanir; oturum girisinden 12 saat sonra
 *   biter, uzamaz.
 * - Hesap askiya alinirsa ya da bagli oldugu bayi artik yetkili servis
 *   degilse giris yapilamaz ve acik oturum gecersiz olur.
 * - Sifre sifirlama baglantisi hesabin kayitli e-postasina gider; tek
 *   kullanimliktir, 1 saat gecerlidir, ayni hesap icin 15 dakikada bir
 *   uretilir. Sifre degisince hesabin oturumlari kapanir.
 */

type AccountRow = typeof schema.serviceAccounts.$inferSelect;

/** Oturum girisinden 12 saat sonra biter; kullanildikca uzamaz. */
export const SERVICE_SESSION_MS = 12 * 3_600_000;

const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const fail = (status: AccountFailure["status"], error: string): AccountFailure => ({ ok: false, status, error });

const attemptsOf = (a: AccountRow): LoginAttempts => ({
  failedCount: a.failedLoginCount,
  failedSince: a.failedLoginSince,
  lockedUntil: a.loginLockedUntil,
});
const attemptColumns = (a: LoginAttempts) => ({
  failedLoginCount: a.failedCount,
  failedLoginSince: a.failedSince,
  loginLockedUntil: a.lockedUntil,
});

/** Hesabin bagli oldugu bayi (yetkili serviste); yoksa undefined. */
async function dealerOf(db: AuthDb, account: AccountRow) {
  if (!account.dealerId) return undefined;
  const [dealer] = await db
    .select({ name: schema.dealers.name, city: schema.dealers.city, district: schema.dealers.district, badges: schema.dealers.badges })
    .from(schema.dealers)
    .where(eq(schema.dealers.id, account.dealerId));
  return dealer && { ...dealer, badges: dealer.badges as DealerBadge[] };
}

/** Tarayiciya giden hesap: sifre ozeti yok; servis noktasinin adi ve teknisyenleri hazir. */
async function sessionAccount(db: AuthDb, row: AccountRow, dealer: Awaited<ReturnType<typeof dealerOf>>): Promise<ServiceSessionAccount> {
  const account = serviceAccountRecord(row);
  const point = servicePointOf(account);
  const technicians = await db
    .select()
    .from(schema.serviceTechnicians)
    .where(point ? eq(schema.serviceTechnicians.dealerId, point) : isNull(schema.serviceTechnicians.dealerId));
  return serviceSessionAccount(account, dealer, technicians.map(serviceTechnicianRecord));
}

async function createServiceSession(db: AuthDb, accountId: string, client: ClientInfo, now: Date): Promise<NewSession> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + SERVICE_SESSION_MS);
  // Hesabin suresi dolmus eski oturumlari temizlenir.
  await db
    .delete(schema.serviceSessions)
    .where(and(eq(schema.serviceSessions.accountId, accountId), lt(schema.serviceSessions.expiresAt, now)));
  await db.insert(schema.serviceSessions).values({
    id: digest(token),
    accountId,
    createdAt: now,
    expiresAt,
    ip: client.ip ?? null,
    userAgent: client.userAgent?.slice(0, 500) ?? null,
  });
  return { token, expiresAt };
}

/** Giris. Cagiran bir islem (transaction) icinde cagirir; hesap satiri kilitlenir. */
export async function serviceLogin(
  db: AuthDb,
  input: { username?: unknown; password?: unknown },
  client: ClientInfo = {},
  now = new Date(),
): Promise<{ ok: true; account: ServiceSessionAccount; session: NewSession } | AccountFailure> {
  const username = typeof input.username === "string" ? normalizeUsername(input.username).slice(0, 64) : "";
  if (!username) return fail(401, SERVICE_AUTH_ERRORS.invalidLogin);
  const [found] = await db
    .select()
    .from(schema.serviceAccounts)
    .where(sql`lower(${schema.serviceAccounts.username}) = ${username}`)
    .for("update");
  if (!found) {
    // Hesap varken ve yokken yanit suresi ayni olsun (kimin hesabi oldugu anlasilmasin).
    await checkPasswordWithoutAccount(typeof input.password === "string" ? input.password : "");
    return fail(401, SERVICE_AUTH_ERRORS.invalidLogin);
  }
  if (isLoginLocked(attemptsOf(found), now)) return fail(429, AUTH_ERRORS.tooManyAttempts);

  const password = await checkPassword(typeof input.password === "string" ? input.password : "", found.passwordHash);
  if (!password.ok) {
    const next = afterFailedLogin(attemptsOf(found), now);
    await db.update(schema.serviceAccounts).set(attemptColumns(next)).where(eq(schema.serviceAccounts.id, found.id));
    return next.lockedUntil ? fail(429, AUTH_ERRORS.tooManyAttempts) : fail(401, SERVICE_AUTH_ERRORS.invalidLogin);
  }
  const dealer = await dealerOf(db, found);
  if (!canServiceAccountSignIn(serviceAccountRecord(found), dealer)) return fail(403, SERVICE_AUTH_ERRORS.closed);

  const [row] = await db
    .update(schema.serviceAccounts)
    .set({
      ...attemptColumns(NO_FAILED_LOGINS),
      lastLoginAt: now,
      // Eski demo ozeti guclu ozete cevrilir.
      ...(password.upgraded ? { passwordHash: password.upgraded } : {}),
    })
    .where(eq(schema.serviceAccounts.id, found.id))
    .returning();
  // Hesap bu arada silindiyse.
  if (!row) return fail(401, SERVICE_AUTH_ERRORS.invalidLogin);
  return {
    ok: true,
    account: await sessionAccount(db, row, dealer),
    session: await createServiceSession(db, row.id, client, now),
  };
}

/** Cerezdeki anahtarin oturumu ve hesabi; gecersizse null. */
export async function readServiceSession(
  db: AuthDb,
  token: string | undefined,
  now = new Date(),
): Promise<{ account: ServiceSessionAccount; sessionId: string; expiresAt: Date } | null> {
  if (!token) return null;
  const id = digest(token);
  const [row] = await db
    .select({ session: schema.serviceSessions, account: schema.serviceAccounts })
    .from(schema.serviceSessions)
    .innerJoin(schema.serviceAccounts, eq(schema.serviceAccounts.id, schema.serviceSessions.accountId))
    .where(and(eq(schema.serviceSessions.id, id), gt(schema.serviceSessions.expiresAt, now)));
  if (!row) return null;
  const dealer = await dealerOf(db, row.account);
  if (!canServiceAccountSignIn(serviceAccountRecord(row.account), dealer)) return null;
  return { account: await sessionAccount(db, row.account, dealer), sessionId: id, expiresAt: row.session.expiresAt };
}

/** Cikis: bu oturum kapanir. */
export async function deleteServiceSession(db: AuthDb, token: string | undefined): Promise<void> {
  if (token) await db.delete(schema.serviceSessions).where(eq(schema.serviceSessions.id, digest(token)));
}

/**
 * Sifre degistirme: mevcut sifre dogru olmali; hesabin diger oturumlari
 * kapanir, bu oturum acik kalir. Yanlis mevcut sifre girisle ayni sayacta:
 * 15 dakikada 10. yanlista hesap 15 dakika kilitlenir (kod incelemesi
 * 2.4). Islem icinde cagrilir.
 */
export async function changeServicePassword(
  db: AuthDb,
  accountId: string,
  sessionId: string,
  input: { current?: unknown; next?: unknown },
  now = new Date(),
): Promise<{ ok: true } | AccountFailure> {
  const [account] = await db.select().from(schema.serviceAccounts).where(eq(schema.serviceAccounts.id, accountId)).for("update");
  if (!account) return fail(401, AUTH_ERRORS.sessionEnded);
  if (isLoginLocked(attemptsOf(account), now)) return fail(429, AUTH_ERRORS.tooManyAttempts);
  const current = typeof input.current === "string" ? input.current : "";
  if (!(await checkPassword(current, account.passwordHash)).ok) {
    const failed = afterFailedLogin(attemptsOf(account), now);
    await db.update(schema.serviceAccounts).set(attemptColumns(failed)).where(eq(schema.serviceAccounts.id, accountId));
    return failed.lockedUntil ? fail(429, AUTH_ERRORS.tooManyAttempts) : fail(400, AUTH_ERRORS.wrongCurrentPassword);
  }
  const next = typeof input.next === "string" ? input.next : "";
  const problem = passwordProblem(next);
  if (problem) return fail(400, problem);
  await db
    .update(schema.serviceAccounts)
    .set({ ...attemptColumns(NO_FAILED_LOGINS), passwordHash: await hashPassword(next), passwordChangedAt: now, updatedAt: now })
    .where(eq(schema.serviceAccounts.id, accountId));
  await db
    .delete(schema.serviceSessions)
    .where(and(eq(schema.serviceSessions.accountId, accountId), ne(schema.serviceSessions.id, sessionId)));
  return { ok: true };
}

/**
 * Sifirlama baglantisi uretilebiliyorsa anahtar ve hesabin e-postasi; yoksa
 * null (hesap yok, giris yapamaz durumda ya da cok sik). Cagiran her
 * durumda ayni yaniti verir; islem (transaction) icinde cagirir.
 */
export async function requestServicePasswordReset(
  db: AuthDb,
  username: unknown,
  now = new Date(),
): Promise<{ token: string; email: string; contactName: string; username: string; expiresAt: Date } | null> {
  const wanted = typeof username === "string" ? normalizeUsername(username).slice(0, 64) : "";
  if (!wanted) return null;
  // Hesap satiri kilitlenir: ayni anda gelen iki istek iki baglanti uretmesin.
  const [found] = await db
    .select()
    .from(schema.serviceAccounts)
    .where(sql`lower(${schema.serviceAccounts.username}) = ${wanted}`)
    .for("update");
  if (!found || !canServiceAccountSignIn(serviceAccountRecord(found), await dealerOf(db, found))) return null;

  const tokens = schema.servicePasswordResetTokens;
  const [latest] = await db
    .select({ createdAt: tokens.createdAt })
    .from(tokens)
    .where(eq(tokens.accountId, found.id))
    .orderBy(desc(tokens.createdAt))
    .limit(1);
  if (latest && now.getTime() - latest.createdAt.getTime() < RESET_RULES.cooldownMs) return null;

  await db.delete(tokens).where(eq(tokens.accountId, found.id));
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + RESET_RULES.lifetimeMs);
  await db.insert(tokens).values({ tokenHash: digest(token), accountId: found.id, createdAt: now, expiresAt });
  return { token, email: found.email, contactName: found.contactName, username: found.username, expiresAt };
}

/** Baglantidaki anahtarla yeni sifre. Cagiran bir islem (transaction) icinde cagirir. */
export async function resetServicePassword(
  db: AuthDb,
  input: { token?: unknown; password?: unknown },
  now = new Date(),
): Promise<{ ok: true } | AccountFailure> {
  const tokens = schema.servicePasswordResetTokens;
  const token = typeof input.token === "string" ? input.token : "";
  const [row] = token
    ? await db
        .select({ reset: tokens, account: schema.serviceAccounts })
        .from(tokens)
        .innerJoin(schema.serviceAccounts, eq(schema.serviceAccounts.id, tokens.accountId))
        .where(and(eq(tokens.tokenHash, digest(token)), isNull(tokens.usedAt), gt(tokens.expiresAt, now)))
        .for("update")
    : [];
  if (!row || !canServiceAccountSignIn(serviceAccountRecord(row.account), await dealerOf(db, row.account))) {
    return fail(400, AUTH_ERRORS.resetLinkInvalid);
  }
  const password = typeof input.password === "string" ? input.password : "";
  const problem = passwordProblem(password);
  if (problem) return fail(400, problem);

  await db
    .update(schema.serviceAccounts)
    .set({
      passwordHash: await hashPassword(password),
      passwordChangedAt: now,
      updatedAt: now,
      ...attemptColumns(NO_FAILED_LOGINS),
    })
    .where(eq(schema.serviceAccounts.id, row.account.id));
  await db.update(tokens).set({ usedAt: now }).where(eq(tokens.tokenHash, row.reset.tokenHash));
  await db.delete(schema.serviceSessions).where(eq(schema.serviceSessions.accountId, row.account.id));
  return { ok: true };
}

/** Panelden verilen sifre: uyelikteki kuralla denetlenir ve ozetlenir (packages/db › admin-service.ts). */
export const serviceAccountPassword: PasswordMaker = async (plain) => {
  const problem = passwordProblem(plain);
  return problem ? { ok: false, error: problem } : { ok: true, hash: await hashPassword(plain) };
};
