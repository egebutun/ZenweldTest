import { afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { PoolClient } from "pg";
import {
  AUTH_ERRORS,
  VERIFY_RULES,
  issueEmailVerification,
  publicUser,
  register,
  requestPasswordReset,
  resetPassword,
  verifyEmail,
} from "../../packages/auth/src/server";
import * as schema from "../../packages/db/src/schema";
import { closePool, inTransaction, user } from "./ortak";

/*
 * E-posta dogrulama (packages/auth/src/server/email-verification.ts;
 * KARARLAR K-184): kayitta baglanti, baglantiyla dogrulama, yeniden
 * gonderme siniri, kayitli e-postayla kayit, sifre sifirlamanin dogrulamasi.
 * Garanti ve kupon kapilari: tests/unit/kupon.test.ts, tests/e2e-db/uyelik.spec.ts.
 */

afterAll(closePool);

const MINUTE = 60_000;
const start = new Date("2026-11-04T09:00:00Z");
const later = (ms: number) => new Date(start.getTime() + ms);
const member = { role: "individual", email: "Yeni@Ornek.com", password: "uzun-sifre-1", firstName: "Ad", lastName: "Soyad", phone: "05550000000" };

async function withDb(run: (db: NodePgDatabase<typeof schema>, client: PoolClient) => Promise<void>) {
  await inTransaction(async (client) => run(drizzle(client, { schema }), client));
}

const verifiedAt = async (client: PoolClient, email: string) =>
  (await client.query("SELECT email_verified_at FROM users WHERE lower(email) = lower($1)", [email])).rows[0]?.email_verified_at ?? null;
const links = async (client: PoolClient) => (await client.query("SELECT email, used_at FROM email_verification_tokens ORDER BY created_at")).rows;

describe("e-posta doğrulama (K-184)", () => {
  it("kayıtta e-posta doğrulanmamış başlar ve bağlantı üretilir; bağlantıyla doğrulanır, bağlantı bir kez kullanılır", async () => {
    await withDb(async (db, client) => {
      const result = await register(db, member, {}, start);
      if (!result.ok) throw new Error(result.error);
      expect(result.user.emailVerified).toBe(false);
      expect(result.verification).toMatchObject({ email: "yeni@ornek.com" });
      expect(await verifiedAt(client, member.email)).toBeNull();
      expect(await links(client)).toEqual([{ email: "yeni@ornek.com", used_at: null }]);

      const token = result.verification!.token;
      expect(await verifyEmail(db, { token: "yanlis" }, later(MINUTE))).toEqual({ ok: false, status: 400, error: AUTH_ERRORS.verifyLinkInvalid });
      expect(await verifyEmail(db, { token }, later(MINUTE))).toEqual({ ok: true, userId: result.user.id });
      expect(await verifiedAt(client, member.email)).toEqual(later(MINUTE));
      // Tek kullanimlik.
      expect(await verifyEmail(db, { token }, later(2 * MINUTE))).toMatchObject({ ok: false, status: 400 });
      // Dogrulanmis uyenin kaydinda alan yazilmaz (demo kaydiyla ayni bicim).
      const [row] = await db.select().from(schema.users).where(eq(schema.users.id, result.user.id));
      expect(row && "emailVerified" in publicUser(row)).toBe(false);
    });
  });

  it("bağlantı 24 saat geçerli; e-posta bağlantının gittiği adres değilse doğrulamaz", async () => {
    await withDb(async (db, client) => {
      const result = await register(db, member, {}, start);
      if (!result.ok) throw new Error(result.error);
      expect(await verifyEmail(db, { token: result.verification!.token }, later(VERIFY_RULES.lifetimeMs + 1))).toMatchObject({
        ok: false,
        error: AUTH_ERRORS.verifyLinkInvalid,
      });
      const again = await issueEmailVerification(db, result.user.id, later(VERIFY_RULES.lifetimeMs + 2));
      if (!again.ok) throw new Error(again.reason);
      await client.query("UPDATE users SET email = 'baska@ornek.com' WHERE id = $1", [result.user.id]);
      expect(await verifyEmail(db, { token: again.token }, later(VERIFY_RULES.lifetimeMs + 3))).toMatchObject({ ok: false, status: 400 });
      expect(await verifiedAt(client, "baska@ornek.com")).toBeNull();
    });
  });

  it("yeniden gönderme 15 dakikada bir; yeni bağlantı eskisini geçersiz kılar; doğrulanmış üyeye bağlantı üretilmez", async () => {
    await withDb(async (db, client) => {
      const result = await register(db, member, {}, start);
      if (!result.ok) throw new Error(result.error);
      const userId = result.user.id;
      expect(await issueEmailVerification(db, userId, later(14 * MINUTE))).toEqual({ ok: false, reason: "tooSoon" });
      const second = await issueEmailVerification(db, userId, later(15 * MINUTE));
      if (!second.ok) throw new Error(second.reason);
      expect(await links(client)).toHaveLength(1);
      expect(await verifyEmail(db, { token: result.verification!.token }, later(16 * MINUTE))).toMatchObject({ ok: false });
      expect(await verifyEmail(db, { token: second.token }, later(16 * MINUTE))).toMatchObject({ ok: true });
      expect(await issueEmailVerification(db, userId, later(60 * MINUTE))).toEqual({ ok: false, reason: "verified" });
      expect(await issueEmailVerification(db, "u-yok", later(60 * MINUTE))).toEqual({ ok: false, reason: "missing" });
    });
  });

  it("kayıtlı e-postayla kayıt: genel mesaj; hesap aktif bir site üyesininse sahibine bilgi gider; yönetici ve askıdakine gitmez; hesap açılmaz", async () => {
    await withDb(async (db, client) => {
      await user(client, "u-var", "var@ornek.com");
      await user(client, "u-yonetici", "yonetici@ornek.com");
      await client.query("UPDATE users SET role = 'admin' WHERE id = 'u-yonetici'");
      await user(client, "u-askida", "askida@ornek.com");
      await client.query("UPDATE users SET status = 'suspended' WHERE id = 'u-askida'");
      const generic = { ok: false, status: 409, error: AUTH_ERRORS.emailTaken };
      expect(await register(db, { ...member, email: " VAR@ornek.com " }, {}, start)).toEqual({ ...generic, noticeTo: "var@ornek.com" });
      expect(await register(db, { ...member, email: "yonetici@ornek.com" }, {}, start)).toEqual(generic);
      expect(await register(db, { ...member, email: "askida@ornek.com" }, {}, start)).toEqual(generic);
      expect(AUTH_ERRORS.emailTaken).not.toMatch(/kayıtlı/);
      expect((await client.query("SELECT count(*)::int AS n FROM users")).rows[0].n).toBe(3);
      expect(await links(client)).toEqual([]);
    });
  });

  it("şifre sıfırlama bağlantısıyla yeni şifre belirleyen üyenin e-postası doğrulanmış olur; bekleyen doğrulama bağlantısı silinir", async () => {
    await withDb(async (db, client) => {
      const result = await register(db, member, {}, start);
      if (!result.ok) throw new Error(result.error);
      const reset = await requestPasswordReset(db, member.email, later(MINUTE));
      if (!reset) throw new Error("sıfırlama bağlantısı üretilmedi");
      expect(await resetPassword(db, { token: reset.token, password: "yeni-sifre-1" }, later(2 * MINUTE))).toEqual({ ok: true });
      expect(await verifiedAt(client, member.email)).toEqual(later(2 * MINUTE));
      expect(await links(client)).toEqual([]);
    });
  });
});
