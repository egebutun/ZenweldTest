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
import { AUTH_ERRORS, SERVICE_AUTH_ERRORS, passwordProblem } from "../rules";
import type { ClientInfo } from "./accounts";
import {
  clearAccountAttempts,
  clearAttempts,
  fail,
  issueResetToken,
  newPasswordColumns,
  newToken,
  passwordAttempt,
  tokenDigest,
  type AccountFailure,
  type ResetTokens,
} from "./credentials";
import { hashPassword } from "./password";
import type { AuthDb, NewSession } from "./session";

/**
 * TEKNIK SERVIS PANELI: GIRIS, OTURUM VE SIFRE (yalnizca sunucu;
 * IS-KURALLARI › 28, KARARLAR K-131)
 *
 * Servis hesaplari site uyelerinden ve yoneticilerden ayridir
 * (service_accounts); oturumlari da ayri tablodadir (service_sessions).
 * Kurallar uyelikle aynidir ve ayni yerden gelir (credentials.ts; K-94, K-95):
 * - Giris kullanici adiyla yapilir. Hesap yoksa da sifre yanlissa da ayni
 *   mesaj doner; ayni adresten (IP) 15 dakikada 10 yanlis denemeden sonra o
 *   adresten 15 dakika girilemez (hesap yoksa da; baska adresten girilir).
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

/** Sifre degisti: hesabin sayaci ve kilidi her adreste silinir (credentials.ts › clearAccountAttempts). */
const clearServiceAttempts = (db: AuthDb, username: string) => clearAccountAttempts(db, ["service"], username);

/** Servis hesaplarinin sifirlama baglantilari (service_password_reset_tokens). */
const resetTokens = (db: AuthDb): ResetTokens => {
  const tokens = schema.servicePasswordResetTokens;
  return {
    latestCreatedAt: async (accountId) => {
      const [latest] = await db
        .select({ createdAt: tokens.createdAt })
        .from(tokens)
        .where(eq(tokens.accountId, accountId))
        .orderBy(desc(tokens.createdAt))
        .limit(1);
      return latest?.createdAt;
    },
    replace: async (accountId, token) => {
      await db.delete(tokens).where(eq(tokens.accountId, accountId));
      await db.insert(tokens).values({ ...token, accountId });
    },
  };
};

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
  const { token, digest } = newToken();
  const expiresAt = new Date(now.getTime() + SERVICE_SESSION_MS);
  // Hesabin suresi dolmus eski oturumlari temizlenir.
  await db
    .delete(schema.serviceSessions)
    .where(and(eq(schema.serviceSessions.accountId, accountId), lt(schema.serviceSessions.expiresAt, now)));
  await db.insert(schema.serviceSessions).values({
    id: digest,
    accountId,
    createdAt: now,
    expiresAt,
    ip: client.ip ?? null,
    userAgent: client.userAgent?.slice(0, 500) ?? null,
  });
  return { token, expiresAt };
}

/** Giris. Cagiran bir islem (transaction) icinde cagirir; yanlis denemeler kullanici adi + adres basina sayilir. */
export async function serviceLogin(
  db: AuthDb,
  input: { username?: unknown; password?: unknown },
  client: ClientInfo = {},
  now = new Date(),
): Promise<{ ok: true; account: ServiceSessionAccount; session: NewSession } | AccountFailure> {
  const username = typeof input.username === "string" ? normalizeUsername(input.username).slice(0, 64) : "";
  if (!username) return fail(401, SERVICE_AUTH_ERRORS.invalidLogin);
  // Hesap satiri kilitlenir: sifre degistirme ve sifirlamayla ayni sira (once hesap, sonra sayac).
  const [found] = await db
    .select()
    .from(schema.serviceAccounts)
    .where(sql`lower(${schema.serviceAccounts.username}) = ${username}`)
    .for("update");
  // Hesap yoksa da ayni denetim, ayni sayac, ayni yanit (credentials.ts).
  const key = { scope: "service" as const, login: username, ip: client.ip };
  const checked = await passwordAttempt(db, key, found, input.password, fail(401, SERVICE_AUTH_ERRORS.invalidLogin), now);
  if (!checked.ok) return checked;
  const dealer = await dealerOf(db, checked.account);
  if (!canServiceAccountSignIn(serviceAccountRecord(checked.account), dealer)) return fail(403, SERVICE_AUTH_ERRORS.closed);

  await clearAttempts(db, key);
  const [row] = await db
    .update(schema.serviceAccounts)
    .set({ lastLoginAt: now })
    .where(eq(schema.serviceAccounts.id, checked.account.id))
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
  const id = tokenDigest(token);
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
  if (token) await db.delete(schema.serviceSessions).where(eq(schema.serviceSessions.id, tokenDigest(token)));
}

/**
 * Sifre degistirme: mevcut sifre dogru olmali; hesabin diger oturumlari
 * kapanir, bu oturum acik kalir. Yanlis mevcut sifre ayni adresten girisle
 * ayni sayacta: 15 dakikada 10. yanlista o adresten 15 dakika kilit (kod
 * incelemesi 2.4). Islem icinde cagrilir.
 */
export async function changeServicePassword(
  db: AuthDb,
  accountId: string,
  sessionId: string,
  input: { current?: unknown; next?: unknown },
  client: ClientInfo = {},
  now = new Date(),
): Promise<{ ok: true } | AccountFailure> {
  const [account] = await db.select().from(schema.serviceAccounts).where(eq(schema.serviceAccounts.id, accountId)).for("update");
  if (!account) return fail(401, AUTH_ERRORS.sessionEnded);
  const key = { scope: "service" as const, login: account.username, ip: client.ip };
  const checked = await passwordAttempt(db, key, account, input.current, fail(400, AUTH_ERRORS.wrongCurrentPassword), now);
  if (!checked.ok) return checked;
  const next = typeof input.next === "string" ? input.next : "";
  const problem = passwordProblem(next);
  if (problem) return fail(400, problem);
  await db
    .update(schema.serviceAccounts)
    .set(await newPasswordColumns(next, now))
    .where(eq(schema.serviceAccounts.id, accountId));
  await clearServiceAttempts(db, account.username);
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
  const issued = await issueResetToken(resetTokens(db), found.id, now);
  return issued && { ...issued, email: found.email, contactName: found.contactName, username: found.username };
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
        .where(and(eq(tokens.tokenHash, tokenDigest(token)), isNull(tokens.usedAt), gt(tokens.expiresAt, now)))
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
    .set(await newPasswordColumns(password, now))
    .where(eq(schema.serviceAccounts.id, row.account.id));
  await clearServiceAttempts(db, row.account.username);
  await db.update(tokens).set({ usedAt: now }).where(eq(tokens.tokenHash, row.reset.tokenHash));
  await db.delete(schema.serviceSessions).where(eq(schema.serviceSessions.accountId, row.account.id));
  return { ok: true };
}

/** Panelden verilen sifre: uyelikteki kuralla denetlenir ve ozetlenir (packages/db › admin-service.ts). */
export const serviceAccountPassword: PasswordMaker = async (plain) => {
  const problem = passwordProblem(plain);
  return problem ? { ok: false, error: problem } : { ok: true, hash: await hashPassword(plain) };
};
