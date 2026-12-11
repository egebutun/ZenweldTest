import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { schema } from "@zenweld/db";
import { AUTH_ERRORS, passwordProblem } from "../rules";
import { clearUserAttempts } from "./accounts";
import { markEmailVerified } from "./email-verification";
import { fail, issueResetToken, newPasswordColumns, tokenDigest, type AccountFailure, type ResetTokens } from "./credentials";
import { SESSION_RULES, deleteUserSessions, type AuthDb } from "./session";

/**
 * SIFRE SIFIRLAMA (yalnizca sunucu; Asama 4.4, KARARLAR K-95)
 *
 * - Kurallar servis hesabiyla ayni yerden gelir (credentials.ts).
 * - Baglanti tek kullanimliktir ve 1 saat gecerlidir. Veritabaninda
 *   anahtarin kendisi degil ozeti (sha256) durur.
 * - Ayni hesap icin 15 dakikada en fazla bir baglanti uretilir; yeni
 *   baglanti eskilerini gecersiz kilar.
 * - Yalnizca sitenin aktif uyeleri (bireysel, kurumsal) icin; yonetici
 *   sifresi npm run yonetici:olustur ile degisir.
 * - Istek yapan, hesabin olup olmadigini ogrenemez: cagiran her durumda
 *   ayni yaniti verir.
 * - Sifre degisince uyenin butun oturumlari kapanir; yanlis sifre sayaci ve
 *   kilit her adreste silinir; e-posta dogrulanmamissa dogrulanmis olur
 *   (baglanti e-postasina gitti; K-184).
 */

export { RESET_RULES } from "./credentials";

/** Uyelerin sifirlama baglantilari (password_reset_tokens). */
const resetTokens = (db: AuthDb): ResetTokens => {
  const tokens = schema.passwordResetTokens;
  return {
    latestCreatedAt: async (userId) => {
      const [latest] = await db
        .select({ createdAt: tokens.createdAt })
        .from(tokens)
        .where(eq(tokens.userId, userId))
        .orderBy(desc(tokens.createdAt))
        .limit(1);
      return latest?.createdAt;
    },
    replace: async (userId, token) => {
      await db.delete(tokens).where(eq(tokens.userId, userId));
      await db.insert(tokens).values({ ...token, userId });
    },
  };
};

/**
 * Baglanti uretilebiliyorsa anahtar ve uyenin e-postasi; yoksa null (hesap
 * yok, uygun degil ya da cok sik). Cagiran bir islem (transaction) icinde
 * cagirir.
 */
export async function requestPasswordReset(
  db: AuthDb,
  email: unknown,
  now = new Date(),
): Promise<{ token: string; email: string; expiresAt: Date } | null> {
  const wanted = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!wanted) return null;
  // Uye satiri kilitlenir: ayni anda gelen iki istek iki baglanti uretmesin.
  const [found] = await db
    .select()
    .from(schema.users)
    .where(sql`lower(${schema.users.email}) = ${wanted}`)
    .for("update");
  if (!found || found.status !== "active" || !SESSION_RULES.site.roles.includes(found.role)) return null;
  const issued = await issueResetToken(resetTokens(db), found.id, now);
  return issued && { ...issued, email: found.email };
}

/** Baglantidaki anahtarla yeni sifre. Cagiran bir islem (transaction) icinde cagirir. */
export async function resetPassword(
  db: AuthDb,
  input: { token?: unknown; password?: unknown },
  now = new Date(),
): Promise<{ ok: true } | AccountFailure> {
  const token = typeof input.token === "string" ? input.token : "";
  const [row] = token
    ? await db
        .select({ reset: schema.passwordResetTokens, user: schema.users })
        .from(schema.passwordResetTokens)
        .innerJoin(schema.users, eq(schema.users.id, schema.passwordResetTokens.userId))
        .where(
          and(
            eq(schema.passwordResetTokens.tokenHash, tokenDigest(token)),
            isNull(schema.passwordResetTokens.usedAt),
            gt(schema.passwordResetTokens.expiresAt, now),
          ),
        )
        .for("update")
    : [];
  if (!row || row.user.status !== "active" || !SESSION_RULES.site.roles.includes(row.user.role)) {
    return fail(400, AUTH_ERRORS.resetLinkInvalid);
  }
  const password = typeof input.password === "string" ? input.password : "";
  const problem = passwordProblem(password);
  if (problem) return fail(400, problem);

  await db
    .update(schema.users)
    .set(await newPasswordColumns(password, now))
    .where(eq(schema.users.id, row.user.id));
  await clearUserAttempts(db, row.user.email);
  // Baglanti uyenin e-postasina gitti: e-posta dogrulanmis sayilir (K-184).
  await markEmailVerified(db, row.user.id, now);
  await db
    .update(schema.passwordResetTokens)
    .set({ usedAt: now })
    .where(eq(schema.passwordResetTokens.tokenHash, row.reset.tokenHash));
  await deleteUserSessions(db, row.user.id);
  return { ok: true };
}
