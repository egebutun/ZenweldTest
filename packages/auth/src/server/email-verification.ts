import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { schema } from "@zenweld/db";
import { AUTH_ERRORS } from "../rules";
import { fail, issueResetToken, tokenDigest, type AccountFailure, type ResetTokens } from "./credentials";
import type { AuthDb } from "./session";

/**
 * E-POSTA DOGRULAMA (yalnizca sunucu; KARARLAR K-184; veritabani modu)
 *
 * - Yeni uye hemen giris yapmis olur ve siteyi kullanir; e-postasina tek
 *   kullanimlik dogrulama baglantisi gider (accounts.ts › register).
 *   Baglanti 24 saat gecerlidir; ayni uye icin 15 dakikada bir uretilir,
 *   yenisi eskilerini siler (Hesabim'dan yeniden istenir).
 * - Dogrulanana kadar e-postaya bagli bilgiler kapalidir: Hesabim ›
 *   Garantilerim ve garanti faturasi (uyenin e-postasiyla eslesir), kisiye
 *   ozel kupon (packages/data › evaluateCoupon).
 * - Baglanti acilinca (oturum gerekmez) uyenin e-postasi dogrulanir;
 *   baglantinin gittigi adres uyenin bugunku e-postasi olmalidir (email
 *   kolonu). E-posta bugun degistirilemez (profil ve panel).
 * - Sifre sifirlama baglantisiyla yeni sifre belirleyen uye de dogrulanmis
 *   olur: baglanti e-postasina gitti (password-reset.ts).
 */

export const VERIFY_RULES = { lifetimeMs: 24 * 3_600_000, cooldownMs: 15 * 60_000 };

const tokens = schema.emailVerificationTokens;

/** Uyenin dogrulama baglantilari; yeni baglanti eskilerini siler. */
const verificationTokens = (db: AuthDb, email: string): ResetTokens => ({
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
    await db.insert(tokens).values({ ...token, userId, email });
  },
});

export type VerificationIssue =
  | { ok: true; token: string; email: string; expiresAt: Date }
  | { ok: false; reason: "verified" | "tooSoon" | "missing" };

/**
 * Uyeye dogrulama baglantisi uretir (kayitta ve Hesabim'dan yeniden
 * istenince). Uye satiri kilitlenir: ayni anda gelen iki istek iki baglanti
 * uretmesin. Cagiran bir islem (transaction) icinde cagirir.
 */
export async function issueEmailVerification(db: AuthDb, userId: string, now = new Date()): Promise<VerificationIssue> {
  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, userId)).for("update");
  if (!user) return { ok: false, reason: "missing" };
  if (user.emailVerifiedAt) return { ok: false, reason: "verified" };
  const issued = await issueResetToken(verificationTokens(db, user.email), user.id, now, VERIFY_RULES);
  return issued ? { ok: true, ...issued, email: user.email } : { ok: false, reason: "tooSoon" };
}

/**
 * E-postadaki baglantinin anahtariyla uyenin e-postasi dogrulanir (oturum
 * gerekmez). Gecersiz, kullanilmis ya da suresi dolmus baglantida ve
 * baglanti uyenin bugunku e-postasina gitmediyse 400. Zaten dogrulanmis
 * uyede ilk dogrulama ani kalir. Cagiran bir islem icinde cagirir.
 */
export async function verifyEmail(
  db: AuthDb,
  input: { token?: unknown },
  now = new Date(),
): Promise<{ ok: true; userId: string } | AccountFailure> {
  const token = typeof input.token === "string" ? input.token : "";
  const [row] = token
    ? await db
        .select({ link: tokens, user: schema.users })
        .from(tokens)
        .innerJoin(schema.users, eq(schema.users.id, tokens.userId))
        .where(and(eq(tokens.tokenHash, tokenDigest(token)), isNull(tokens.usedAt), gt(tokens.expiresAt, now)))
        .for("update")
    : [];
  if (!row || row.link.email.trim().toLowerCase() !== row.user.email.trim().toLowerCase()) {
    return fail(400, AUTH_ERRORS.verifyLinkInvalid);
  }
  await db
    .update(schema.users)
    .set({ emailVerifiedAt: sql`coalesce(${schema.users.emailVerifiedAt}, ${now})` })
    .where(eq(schema.users.id, row.user.id));
  await db.update(tokens).set({ usedAt: now }).where(eq(tokens.tokenHash, row.link.tokenHash));
  return { ok: true, userId: row.user.id };
}

/**
 * Uyenin e-postasi baska yoldan dogrulandi (sifre sifirlama baglantisi
 * e-postasina gitti): dogrulanmis sayilir, bekleyen dogrulama baglantilari
 * silinir.
 */
export async function markEmailVerified(db: AuthDb, userId: string, now = new Date()): Promise<void> {
  await db
    .update(schema.users)
    .set({ emailVerifiedAt: sql`coalesce(${schema.users.emailVerifiedAt}, ${now})` })
    .where(eq(schema.users.id, userId));
  await db.delete(tokens).where(eq(tokens.userId, userId));
}
