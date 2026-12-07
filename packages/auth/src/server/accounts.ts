import { randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import type { User } from "@zenweld/data";
import { schema, userRecord } from "@zenweld/db";
import { AUTH_ERRORS, isValidEmail, passwordProblem } from "../rules";
import {
  clearedAttempts,
  fail,
  newPasswordColumns,
  passwordAttempt,
  type AccountFailure,
  type AttemptColumns,
} from "./credentials";
import { checkPasswordWithoutAccount, hashPassword } from "./password";
import { SESSION_RULES, createSession, deleteUserSessions, type AuthDb, type NewSession, type SessionScope } from "./session";

/**
 * UYELIK ISLEMLERI (yalnizca sunucu; IS-KURALLARI › 16, KARARLAR K-94)
 *
 * Giris, kayit, profil, sifre degistirme ve hesap silme. Giris ve kayit
 * oturum da actigi icin cagiran bir islem (transaction) icinde cagirir;
 * giriste uye satiri kilitlenir, ayni anda gelen yanlis denemeler dogru
 * sayilir. Girdiler tarayicidan geldigi icin burada yeniden denetlenir.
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

/** Uyenin yanlis deneme sayacini yazar (credentials.ts › passwordAttempt). */
const saveAttempts = (db: AuthDb, userId: string) => (columns: AttemptColumns) =>
  db.update(schema.users).set(columns).where(eq(schema.users.id, userId));

/**
 * Giris. Hesap yoksa, bu bolume ait degilse (siteye yonetici, panele uye)
 * ya da sifre yanlissa ayni mesaj doner. Yanlis denemeler sayilir; 15
 * dakikada 10 yanlistan sonra hesap 15 dakika kilitlenir (K-94).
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
  const [found] = await db.select().from(schema.users).where(byEmail(email)).for("update");
  if (!found || !SESSION_RULES[scope].roles.includes(found.role)) {
    // Hesap varken ve yokken yanit suresi ayni olsun (kimin uye oldugu anlasilmasin).
    await checkPasswordWithoutAccount(typeof input.password === "string" ? input.password : "");
    return fail(401, AUTH_ERRORS.invalidLogin);
  }
  const wrong = await passwordAttempt(found, input.password, fail(401, AUTH_ERRORS.invalidLogin), saveAttempts(db, found.id), now);
  if (wrong) return wrong;
  if (found.status !== "active") return fail(403, AUTH_ERRORS.suspended);

  const [user] = await db
    .update(schema.users)
    .set({ ...clearedAttempts(), lastLoginAt: now })
    .where(eq(schema.users.id, found.id))
    .returning();
  // Hesap bu arada silindiyse.
  if (!user) return fail(401, AUTH_ERRORS.invalidLogin);
  return { ok: true, user: publicUser(user), session: await createSession(db, user.id, scope, client, now) };
}

/**
 * Yoneticinin sifresini komutla degistirir (npm run yonetici:olustur;
 * yonetici sifre sifirlamasi yok, K-105): yanlis deneme sayaci ve kilit
 * sifirlanir, acik oturumlar kapanir. Kilitlenen yonetici boylece hemen
 * girebilir.
 */
export async function setAdminPassword(db: AuthDb, userId: string, password: string, now = new Date()): Promise<void> {
  await db
    .update(schema.users)
    .set(await newPasswordColumns(password, now))
    .where(eq(schema.users.id, userId));
  await deleteUserSessions(db, userId);
}

/** Siteye uye olma: bireysel ya da kurumsal; hemen aktif ve oturum acik. */
export async function register(
  db: AuthDb,
  input: Record<string, unknown>,
  client: ClientInfo = {},
  now = new Date(),
): Promise<{ ok: true; user: User; session: NewSession } | AccountFailure> {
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

  const [taken] = await db.select({ id: schema.users.id }).from(schema.users).where(byEmail(email));
  if (taken) return fail(409, AUTH_ERRORS.emailTaken);
  const [user] = await db
    .insert(schema.users)
    .values({
      id: newUserId(),
      role,
      status: "active",
      email,
      passwordHash: await hashPassword(password),
      ...fields,
      newsletter: input.newsletter === true,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    })
    .returning();
  if (!user) return fail(400, AUTH_ERRORS.failed);
  return { ok: true, user: publicUser(user), session: await createSession(db, user.id, "site", client, now) };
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
 * Sifre degistirme: mevcut sifre dogru olmali (yanlis denemeler girisle
 * ayni sayacta); uyenin diger oturumlari kapanir, bu oturum acik kalir.
 * Islem icinde cagrilir.
 */
export async function changePassword(
  db: AuthDb,
  userId: string,
  sessionId: string,
  input: { current?: unknown; next?: unknown },
  now = new Date(),
): Promise<{ ok: true } | AccountFailure> {
  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, userId)).for("update");
  if (!user) return fail(401, AUTH_ERRORS.sessionEnded);
  const wrong = await passwordAttempt(user, input.current, fail(400, AUTH_ERRORS.wrongCurrentPassword), saveAttempts(db, userId), now);
  if (wrong) return wrong;
  const next = typeof input.next === "string" ? input.next : "";
  const problem = passwordProblem(next);
  if (problem) return fail(400, problem);
  await db
    .update(schema.users)
    .set(await newPasswordColumns(next, now))
    .where(eq(schema.users.id, userId));
  await deleteUserSessions(db, userId, sessionId);
  return { ok: true };
}

/**
 * Uye kendi hesabini siler (sifresiyle). Adresleri, oturumlari ve
 * favorileri silinir; siparis, teklif, servis, iade, garanti ve
 * yorumlardaki bag bosalir (VERITABANI.md › users). Yanlis sifre denemeleri
 * girisle ayni sayacta. Islem icinde cagrilir.
 */
export async function deleteAccount(
  db: AuthDb,
  userId: string,
  input: { password?: unknown },
  now = new Date(),
): Promise<{ ok: true } | AccountFailure> {
  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, userId)).for("update");
  if (!user) return fail(401, AUTH_ERRORS.sessionEnded);
  const wrong = await passwordAttempt(user, input.password, fail(400, AUTH_ERRORS.wrongPassword), saveAttempts(db, userId), now);
  if (wrong) return wrong;
  await db.delete(schema.users).where(eq(schema.users.id, userId));
  return { ok: true };
}
