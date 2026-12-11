import { randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { isValidEmail, type User } from "@zenweld/data";
import { schema, userRecord } from "@zenweld/db";
import { AUTH_ERRORS, passwordProblem } from "../rules";
import { clearAccountAttempts, clearAttempts, fail, newPasswordColumns, passwordAttempt, type AccountFailure } from "./credentials";
import { issueEmailVerification } from "./email-verification";
import { hashPassword } from "./password";
import { SESSION_RULES, createSession, deleteUserSessions, type AuthDb, type NewSession, type SessionScope } from "./session";

/**
 * UYELIK ISLEMLERI (yalnizca sunucu; IS-KURALLARI › 16, KARARLAR K-94)
 *
 * Giris, kayit, profil, sifre degistirme ve hesap silme. Giris ve kayit
 * oturum da actigi icin cagiran bir islem (transaction) icinde cagirir;
 * yanlis sifre sayaci hesap + ziyaretcinin adresi basinadir ve ayni anda
 * gelen yanlis denemeler dogru sayilir (credentials.ts). Girdiler
 * tarayicidan geldigi icin burada yeniden denetlenir.
 */

type UserRow = typeof schema.users.$inferSelect;
export type { AccountFailure };

export interface ClientInfo {
  ip?: string;
  userAgent?: string;
}

/** Tarayiciya giden uye kaydi: sifre ozeti gonderilmez. */
export function publicUser(row: UserRow): User {
  return { ...userRecord(row), passwordHash: "" };
}

export const newUserId = () => `u-${randomBytes(6).toString("hex")}`;

const text = (value: unknown, max = 200) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const optional = (value: unknown) => text(value) || null;

const byEmail = (email: string) => sql`lower(${schema.users.email}) = ${email.trim().toLowerCase()}`;

/**
 * Uyenin sifresi degisti: site ve panel girisindeki sayaci ve kilidi her
 * adreste silinir (credentials.ts › clearAccountAttempts).
 */
export const clearUserAttempts = (db: AuthDb, email: string) => clearAccountAttempts(db, ["site", "admin"], email);

/**
 * Giris. Hesap yoksa, bu bolume ait degilse (siteye yonetici, panele uye)
 * ya da sifre yanlissa ayni mesaj doner. Yanlis denemeler girilen e-posta
 * ve ziyaretcinin adresi basina sayilir (hesap olmasa da); 15 dakikada 10
 * yanlistan sonra o adresten o e-postayla 15 dakika girilemez (K-94).
 */
export async function login(
  db: AuthDb,
  input: { email?: unknown; password?: unknown },
  scope: SessionScope,
  client: ClientInfo = {},
  now = new Date(),
): Promise<{ ok: true; user: User; session: NewSession } | AccountFailure> {
  const email = text(input.email, 254);
  if (!email) return fail(401, AUTH_ERRORS.invalidLogin);
  // Hesap satiri kilitlenir: sifre degistirme ve sifirlamayla ayni sira (once hesap, sonra sayac).
  const [found] = await db.select().from(schema.users).where(byEmail(email)).for("update");
  // Bu bolumun hesabi degilse hesap yokmus gibi: ayni denetim, ayni sayac, ayni yanit.
  const account = found && SESSION_RULES[scope].roles.includes(found.role) ? found : undefined;
  const key = { scope, login: email, ip: client.ip };
  const checked = await passwordAttempt(db, key, account, input.password, fail(401, AUTH_ERRORS.invalidLogin), now);
  if (!checked.ok) return checked;
  if (checked.account.status !== "active") return fail(403, AUTH_ERRORS.suspended);

  await clearAttempts(db, key);
  const [user] = await db
    .update(schema.users)
    .set({ lastLoginAt: now })
    .where(eq(schema.users.id, checked.account.id))
    .returning();
  // Hesap bu arada silindiyse.
  if (!user) return fail(401, AUTH_ERRORS.invalidLogin);
  return { ok: true, user: publicUser(user), session: await createSession(db, user.id, scope, client, now) };
}

/**
 * Yoneticinin sifresini komutla degistirir (npm run yonetici:olustur;
 * yonetici sifre sifirlamasi yok, K-105): yanlis deneme sayaci ve kilit
 * her adreste silinir, acik oturumlar kapanir. Kilitlenen yonetici boylece
 * hemen girebilir.
 */
export async function setAdminPassword(db: AuthDb, userId: string, password: string, now = new Date()): Promise<void> {
  const [user] = await db
    .update(schema.users)
    .set(await newPasswordColumns(password, now))
    .where(eq(schema.users.id, userId))
    .returning({ email: schema.users.email });
  if (user) await clearUserAttempts(db, user.email);
  await deleteUserSessions(db, userId);
}

/**
 * Siteye uye olma: bireysel ya da kurumsal; hemen aktif ve oturum acik
 * (K-34). E-postasi dogrulanmamis baslar; dogrulama baglantisi doner
 * (verification; cagiran e-postayla gonderir; K-184).
 *
 * E-posta kayitliysa genel bir mesaj doner ("hesap acilamadi"; e-postanin
 * kayitli oldugu acikca soylenmez) ve hesap bir site uyesininse
 * noticeTo: cagiran hesabin sahibine "bu adresle kayit denendi" e-postasi
 * gonderir. Sifre her durumda ozetlenir: yanit suresi e-postanin kayitli
 * olup olmadigini ele vermesin.
 */
export async function register(
  db: AuthDb,
  input: Record<string, unknown>,
  client: ClientInfo = {},
  now = new Date(),
): Promise<
  | { ok: true; user: User; session: NewSession; verification: { token: string; email: string } | null }
  | (AccountFailure & { noticeTo?: string })
> {
  const role = input.role === "business" ? "business" : input.role === "individual" ? "individual" : null;
  const email = text(input.email, 254).toLowerCase();
  const fields = {
    firstName: text(input.firstName),
    lastName: text(input.lastName),
    phone: text(input.phone, 40),
    city: optional(input.city),
    companyName: role === "business" ? optional(input.companyName) : null,
    taxOffice: role === "business" ? optional(input.taxOffice) : null,
    taxNumber: role === "business" ? optional(input.taxNumber) : null,
    sector: role === "business" ? optional(input.sector) : null,
  };
  if (!role) return fail(400, AUTH_ERRORS.failed);
  if (!isValidEmail(email)) return fail(400, AUTH_ERRORS.invalidEmail);
  if (!fields.firstName || !fields.lastName || !fields.phone || (role === "business" && !fields.companyName)) {
    return fail(400, AUTH_ERRORS.missingFields);
  }
  const password = typeof input.password === "string" ? input.password : "";
  const problem = passwordProblem(password);
  if (problem) return fail(400, problem);

  const passwordHash = await hashPassword(password);
  const [taken] = await db.select({ email: schema.users.email, role: schema.users.role, status: schema.users.status }).from(schema.users).where(byEmail(email));
  if (taken) {
    const member = taken.status === "active" && SESSION_RULES.site.roles.includes(taken.role);
    return { ...fail(409, AUTH_ERRORS.emailTaken), ...(member ? { noticeTo: taken.email } : {}) };
  }
  const [user] = await db
    .insert(schema.users)
    .values({
      id: newUserId(),
      role,
      status: "active",
      email,
      passwordHash,
      ...fields,
      newsletter: input.newsletter === true,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    })
    .returning();
  if (!user) return fail(400, AUTH_ERRORS.failed);
  const issued = await issueEmailVerification(db, user.id, now);
  return {
    ok: true,
    user: publicUser(user),
    session: await createSession(db, user.id, "site", client, now),
    verification: issued.ok ? { token: issued.token, email: issued.email } : null,
  };
}

/** Profil: ad, soyad, telefon, sehir; kurumsal uyede firma bilgileri. E-posta degismez. */
export async function updateProfile(
  db: AuthDb,
  userId: string,
  input: Record<string, unknown>,
): Promise<{ ok: true; user: User } | AccountFailure> {
  const [current] = await db.select().from(schema.users).where(eq(schema.users.id, userId));
  if (!current) return fail(401, AUTH_ERRORS.sessionEnded);
  const business = current.role === "business";
  const fields = {
    firstName: text(input.firstName),
    lastName: text(input.lastName),
    phone: text(input.phone, 40),
    city: optional(input.city),
    ...(business
      ? { companyName: optional(input.companyName), taxOffice: optional(input.taxOffice), taxNumber: optional(input.taxNumber) }
      : {}),
  };
  if (!fields.firstName || !fields.lastName || !fields.phone || (business && !fields.companyName)) {
    return fail(400, AUTH_ERRORS.missingFields);
  }
  const [user] = await db
    .update(schema.users)
    .set({ ...fields, updatedAt: new Date() })
    .where(eq(schema.users.id, userId))
    .returning();
  if (!user) return fail(401, AUTH_ERRORS.sessionEnded);
  return { ok: true, user: publicUser(user) };
}

/**
 * Sifre degistirme: mevcut sifre dogru olmali (yanlis denemeler ayni
 * adresten girisle ayni sayacta); uyenin diger oturumlari kapanir, bu
 * oturum acik kalir. Islem icinde cagrilir.
 */
export async function changePassword(
  db: AuthDb,
  userId: string,
  sessionId: string,
  input: { current?: unknown; next?: unknown },
  client: ClientInfo = {},
  now = new Date(),
): Promise<{ ok: true } | AccountFailure> {
  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, userId)).for("update");
  if (!user) return fail(401, AUTH_ERRORS.sessionEnded);
  const key = { scope: "site" as const, login: user.email, ip: client.ip };
  const checked = await passwordAttempt(db, key, user, input.current, fail(400, AUTH_ERRORS.wrongCurrentPassword), now);
  if (!checked.ok) return checked;
  const next = typeof input.next === "string" ? input.next : "";
  const problem = passwordProblem(next);
  if (problem) return fail(400, problem);
  await db
    .update(schema.users)
    .set(await newPasswordColumns(next, now))
    .where(eq(schema.users.id, userId));
  await clearUserAttempts(db, user.email);
  await deleteUserSessions(db, userId, sessionId);
  return { ok: true };
}

/**
 * Uye kendi hesabini siler (sifresiyle). Adresleri, oturumlari ve
 * favorileri silinir; siparis, teklif, servis, iade, garanti ve
 * yorumlardaki bag bosalir (VERITABANI.md › users). Yanlis sifre denemeleri
 * ayni adresten girisle ayni sayacta. Islem icinde cagrilir.
 */
export async function deleteAccount(
  db: AuthDb,
  userId: string,
  input: { password?: unknown },
  client: ClientInfo = {},
  now = new Date(),
): Promise<{ ok: true } | AccountFailure> {
  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, userId)).for("update");
  if (!user) return fail(401, AUTH_ERRORS.sessionEnded);
  const key = { scope: "site" as const, login: user.email, ip: client.ip };
  const checked = await passwordAttempt(db, key, user, input.password, fail(400, AUTH_ERRORS.wrongPassword), now);
  if (!checked.ok) return checked;
  await db.delete(schema.users).where(eq(schema.users.id, userId));
  return { ok: true };
}
