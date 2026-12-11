import { afterAll, describe, expect, it } from "vitest";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { PoolClient } from "pg";
import { demoHash } from "../../packages/auth/src/hash";
import {
  AUTH_ERRORS,
  changePassword,
  clearUserAttempts,
  checkPassword,
  createSession,
  deleteAccount,
  deleteSession,
  deleteUserSessions,
  hashPassword,
  login,
  readSession,
  register,
  requestPasswordReset,
  resetPassword,
  setAdminPassword,
  updateProfile,
} from "../../packages/auth/src/server";
import * as schema from "../../packages/db/src/schema";
import { closePool, inTransaction, user } from "./ortak";

/*
 * Sifre ozeti, oturumlar ve uyelik islemleri (packages/auth/src/server;
 * KARARLAR K-94, docs/SUNUCU.md › 7 › Sifre ve oturum). Her test kendi isleminde
 * calisir ve sonunda geri alinir.
 */

afterAll(closePool);

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const start = new Date("2026-11-04T09:00:00Z");
const later = (ms: number) => new Date(start.getTime() + ms);

/** Ziyaretcinin adresleri (yanlis sifre sayaci hesap + adres basina; K-94). */
const IP_A = "203.0.113.10";
const IP_B = "203.0.113.20";

/** E-postanin yanlis sifre sayaci satirlari (butun girisler ve adresler). */
const attemptRows = async (client: PoolClient, login: string) =>
  (await client.query("SELECT scope, ip, failed_count, locked_until FROM login_attempts WHERE login = $1 ORDER BY scope, ip", [login])).rows;

async function withUsers(run: (db: NodePgDatabase<typeof schema>, client: PoolClient) => Promise<void>) {
  await inTransaction(async (client) => {
    await user(client, "u-uye", "uye@ornek.com");
    await user(client, "u-yonetici", "yonetici@ornek.com");
    await client.query("UPDATE users SET role = 'admin' WHERE id = 'u-yonetici'");
    await run(drizzle(client, { schema }), client);
  });
}

describe("şifre özeti", () => {
  it("argon2id ile özetlenir; doğru şifre geçer, yanlış geçmez", async () => {
    const stored = await hashPassword("uzun-sifre-1");
    expect(stored).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(await hashPassword("uzun-sifre-1")).not.toBe(stored);
    expect(await checkPassword("uzun-sifre-1", stored)).toBe(true);
    expect(await checkPassword("uzun-sifre-2", stored)).toBe(false);
    expect(await checkPassword("uzun-sifre-1", "bozuk-ozet")).toBe(false);
  });

  it("demo modunun basit özeti (zw1$) kabul edilmez", async () => {
    expect(await checkPassword("admin123", demoHash("admin123"))).toBe(false);
  });
});

describe("oturumlar", () => {
  it("anahtarın kendisi saklanmaz; oturum yalnızca kendi türünde ve rolünde geçerli", async () => {
    await withUsers(async (db, client) => {
      const site = await createSession(db, "u-uye", "site", { ip: "203.0.113.5", userAgent: "Deneme" }, start);
      expect(site.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
      const stored = (await client.query("SELECT id, ip::text AS ip FROM sessions")).rows;
      expect(stored).toHaveLength(1);
      expect(stored[0].id).not.toBe(site.token);
      expect(stored[0].ip).toBe("203.0.113.5/32");

      expect((await readSession(db, site.token, "site", later(HOUR / 2)))?.user.id).toBe("u-uye");
      expect(await readSession(db, site.token, "admin", later(HOUR / 2))).toBeNull();
      expect(await readSession(db, "baska-anahtar", "site", later(HOUR / 2))).toBeNull();
      expect(await readSession(db, undefined, "site", later(HOUR / 2))).toBeNull();

      // Uye panele, yonetici siteye giremez.
      const memberAdmin = await createSession(db, "u-uye", "admin", {}, start);
      expect(await readSession(db, memberAdmin.token, "admin", start)).toBeNull();
      const adminSite = await createSession(db, "u-yonetici", "site", {}, start);
      expect(await readSession(db, adminSite.token, "site", start)).toBeNull();
    });
  });

  it("site oturumu 30 gün ve kullanıldıkça uzar; panel oturumu 8 saatte biter, uzamaz", async () => {
    await withUsers(async (db) => {
      const site = await createSession(db, "u-uye", "site", {}, start);
      expect(site.expiresAt).toEqual(later(30 * DAY));
      // Bir saatten kisa surede tekrar kullanilinca yazilmaz.
      expect((await readSession(db, site.token, "site", later(HOUR / 2)))?.expiresAt).toEqual(later(30 * DAY));
      // 20. gunde kullanilinca 30 gun daha.
      expect((await readSession(db, site.token, "site", later(20 * DAY)))?.expiresAt).toEqual(later(50 * DAY));
      expect(await readSession(db, site.token, "site", later(49 * DAY))).not.toBeNull();
      expect(await readSession(db, site.token, "site", later(81 * DAY))).toBeNull();

      const admin = await createSession(db, "u-yonetici", "admin", {}, start);
      expect(admin.expiresAt).toEqual(later(8 * HOUR));
      expect((await readSession(db, admin.token, "admin", later(7 * HOUR)))?.expiresAt).toEqual(later(8 * HOUR));
      expect(await readSession(db, admin.token, "admin", later(8 * HOUR + 1))).toBeNull();
    });
  });

  it("askıya alınan ya da rolü değişen üyenin oturumu geçersiz", async () => {
    await withUsers(async (db, client) => {
      const site = await createSession(db, "u-uye", "site", {}, start);
      await client.query("UPDATE users SET status = 'suspended' WHERE id = 'u-uye'");
      expect(await readSession(db, site.token, "site", start)).toBeNull();
      await client.query("UPDATE users SET status = 'active', role = 'admin' WHERE id = 'u-uye'");
      expect(await readSession(db, site.token, "site", start)).toBeNull();
    });
  });

  it("çıkış oturumu kapatır; şifre değişince diğer oturumlar kapanır; yeni girişte süresi dolmuşlar silinir", async () => {
    await withUsers(async (db, client) => {
      const phone = await createSession(db, "u-uye", "site", {}, start);
      const laptop = await createSession(db, "u-uye", "site", {}, start);
      await deleteSession(db, phone.token);
      expect(await readSession(db, phone.token, "site", start)).toBeNull();

      const tablet = await createSession(db, "u-uye", "site", {}, start);
      const current = await readSession(db, laptop.token, "site", start);
      expect(await deleteUserSessions(db, "u-uye", current!.sessionId)).toBe(1);
      expect(await readSession(db, tablet.token, "site", start)).toBeNull();
      expect(await readSession(db, laptop.token, "site", start)).not.toBeNull();

      // 31 gun sonra yeni giris: suresi dolan oturum silinir.
      await createSession(db, "u-uye", "site", {}, later(31 * DAY));
      expect((await client.query("SELECT count(*)::int AS n FROM sessions WHERE user_id = 'u-uye'")).rows[0].n).toBe(1);
    });
  });
});

describe("üyelik işlemleri (site)", () => {
  const member = { role: "individual", email: "Yeni@Ornek.com", password: "uzun-sifre-1", firstName: "Ad", lastName: "Soyad", phone: "05550000000" };

  it("kayıt: güçlü özetle, hemen aktif, oturum açık; aynı e-posta ve eksik alan reddedilir", async () => {
    await withUsers(async (db, client) => {
      const result = await register(db, member, {}, start);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.user).toMatchObject({ email: "yeni@ornek.com", role: "individual", status: "active", passwordHash: "" });
      expect((await readSession(db, result.session.token, "site", start))?.user.id).toBe(result.user.id);
      const [row] = (await client.query("SELECT password_hash FROM users WHERE id = $1", [result.user.id])).rows;
      expect(row.password_hash).toMatch(/^\$argon2id\$/);

      expect(await register(db, { ...member, email: "YENI@ornek.com" }, {}, start)).toMatchObject({ ok: false, status: 409, error: AUTH_ERRORS.emailTaken });
      expect(await register(db, { ...member, email: "x@y.com", password: "kisa" }, {}, start)).toMatchObject({ ok: false, error: "Şifre en az 8 karakter olmalıdır." });
      expect(await register(db, { ...member, email: "x@y.com", phone: " " }, {}, start)).toMatchObject({ ok: false, error: AUTH_ERRORS.missingFields });
      expect(await register(db, { ...member, email: "x@y.com", role: "business" }, {}, start)).toMatchObject({ ok: false, error: AUTH_ERRORS.missingFields });
      expect(await register(db, { ...member, email: "x@y.com", role: "admin" }, {}, start)).toMatchObject({ ok: false, status: 400 });
      expect(await register(db, { ...member, email: "gecersiz" }, {}, start)).toMatchObject({ ok: false, error: AUTH_ERRORS.invalidEmail });
    });
  });

  it("giriş: hesap yoksa, yöneticiyse ya da şifre yanlışsa aynı mesaj; doğruysa oturum açılır", async () => {
    await withUsers(async (db, client) => {
      await client.query("UPDATE users SET password_hash = $1", [await hashPassword("dogru-sifre")]);
      const login1 = (email: string, password: string) => login(db, { email, password }, "site", {}, start);
      for (const attempt of [login1("yok@ornek.com", "dogru-sifre"), login1("yonetici@ornek.com", "dogru-sifre"), login1("uye@ornek.com", "yanlis")]) {
        expect(await attempt).toEqual({ ok: false, status: 401, error: AUTH_ERRORS.invalidLogin });
      }
      // Hesap yokken de yanlis sayilir (girilen e-postayla): adresin sayaci ("": adres bilinmiyor) ve
      // hesabin toplami ("*"; K-183). Dogru giriste o adresin sayaci silinir, toplam kalir.
      expect((await client.query("SELECT login, ip, failed_count FROM login_attempts ORDER BY login, ip")).rows).toEqual(
        ["uye@ornek.com", "yok@ornek.com", "yonetici@ornek.com"].flatMap((login) => [
          { login, ip: "", failed_count: 1 },
          { login, ip: "*", failed_count: 1 },
        ]),
      );
      const ok = await login1(" UYE@ornek.com ", "dogru-sifre");
      expect(ok.ok && ok.user.id).toBe("u-uye");
      expect(await attemptRows(client, "uye@ornek.com")).toEqual([{ scope: "site", ip: "*", failed_count: 1, locked_until: null }]);
      const [row] = (await client.query("SELECT last_login_at FROM users WHERE id = 'u-uye'")).rows;
      expect(row.last_login_at).toEqual(start);

      // Panelde yonetici girer, uye giremez.
      expect((await login(db, { email: "yonetici@ornek.com", password: "dogru-sifre" }, "admin", {}, start)).ok).toBe(true);
      expect((await login(db, { email: "uye@ornek.com", password: "dogru-sifre" }, "admin", {}, start)).ok).toBe(false);

      await client.query("UPDATE users SET status = 'suspended' WHERE id = 'u-uye'");
      expect(await login1("uye@ornek.com", "dogru-sifre")).toEqual({ ok: false, status: 403, error: AUTH_ERRORS.suspended });
    });
  });

  it("yanıt süresi hesabın olup olmadığını ele vermez: hesap yokken de şifre denetimi yapılır (kod incelemesi 2.2)", async () => {
    await withUsers(async (db, client) => {
      await client.query("UPDATE users SET password_hash = $1", [await hashPassword("dogru-sifre")]);
      const median = async (email: string) => {
        const times: number[] = [];
        for (let i = 0; i < 5; i++) {
          const started = performance.now();
          expect((await login(db, { email, password: "yanlis" }, "site", {}, start)).ok).toBe(false);
          times.push(performance.now() - started);
        }
        return times.sort((a, b) => a - b)[2];
      };
      const existing = await median("uye@ornek.com");
      // Hesap yok ya da bu bolumun hesabi degil (yonetici sitede): sure yakin olmali
      // (duzeltmeden once ~2 ms'ye ~27 ms).
      expect(await median("yok@ornek.com")).toBeGreaterThan(existing * 0.5);
      expect(await median("yonetici@ornek.com")).toBeGreaterThan(existing * 0.5);
    });
  });

  it("aynı adresten 10 yanlış denemede o adresten 15 dakika giriş yapılamaz (doğru şifreyle de); başka adresten girilir; süre dolunca girilir (K-94)", async () => {
    await withUsers(async (db, client) => {
      await client.query("UPDATE users SET password_hash = $1 WHERE id = 'u-uye'", [await hashPassword("dogru-sifre")]);
      const attempt = (password: string, minute: number, ip = IP_A) =>
        login(db, { email: "uye@ornek.com", password }, "site", { ip }, new Date(start.getTime() + minute * 60_000));
      for (let i = 0; i < 9; i++) expect((await attempt("yanlis", i)).ok).toBe(false);
      // Yazilisi farkli e-posta ayni sayacta.
      expect(await login(db, { email: " UYE@Ornek.com ", password: "yanlis" }, "site", { ip: IP_A }, later(9 * 60_000))).toMatchObject({
        status: 429,
        error: AUTH_ERRORS.tooManyAttempts,
      });
      expect(await attempt("dogru-sifre", 10)).toMatchObject({ status: 429, error: AUTH_ERRORS.tooManyAttempts });
      // Baska adresten ayni hesaba girilir; kilitli adresin kilidi surer.
      expect((await attempt("dogru-sifre", 10, IP_B)).ok).toBe(true);
      expect(await attempt("dogru-sifre", 11)).toMatchObject({ status: 429 });
      // Adres bilinmiyorsa (sunucu ayari eksik) bilinmeyenler kendi sayacinda: kilitli adres onu etkilemez.
      expect((await login(db, { email: "uye@ornek.com", password: "dogru-sifre" }, "site", {}, later(11 * 60_000))).ok).toBe(true);
      expect((await attempt("dogru-sifre", 25)).ok).toBe(true);
    });
  });

  it("hesap başına üst sınır: bütün adreslerden toplam 50. yanlışta hesap herkese 15 dakika kapanır; başarılı giriş toplamı silmez; şifre değişince açılır (K-183)", async () => {
    await withUsers(async (db, client) => {
      await client.query("UPDATE users SET password_hash = $1 WHERE id = 'u-uye'", [await hashPassword("dogru-sifre")]);
      const attempt = (password: string, minute: number, ip: string) =>
        login(db, { email: "uye@ornek.com", password }, "site", { ip }, new Date(start.getTime() + minute * 60_000));
      // Her yanlis ayri adresten: hicbir adresin sayaci dolmaz.
      for (let n = 1; n <= 30; n++) expect(await attempt("yanlis", 1, `198.51.100.${n}`)).toMatchObject({ status: 401 });
      expect((await attempt("dogru-sifre", 2, IP_A)).ok).toBe(true);
      for (let n = 31; n <= 49; n++) expect(await attempt("yanlis", 3, `198.51.100.${n}`)).toMatchObject({ status: 401 });
      expect(await attempt("yanlis", 3, "198.51.100.50")).toMatchObject({ status: 429, error: AUTH_ERRORS.tooManyAttempts });
      // Kilit hesabin kendisinde: yeni adresten dogru sifreyle de girilmez; panel girisi ayri sayilir.
      expect(await attempt("dogru-sifre", 4, IP_B)).toMatchObject({ status: 429 });
      expect(await attempt("dogru-sifre", 17, IP_B)).toMatchObject({ status: 429 });
      expect((await attempt("dogru-sifre", 18, IP_B)).ok).toBe(true);
      // Yeniden kilitlenir; sifre degisince (sifirlama, degistirme) toplam da silinir.
      for (let n = 1; n <= 50; n++) await attempt("yanlis", 19, `198.51.100.${n}`);
      expect(await attempt("dogru-sifre", 20, IP_B)).toMatchObject({ status: 429 });
      await clearUserAttempts(db, "uye@ornek.com");
      expect(await attemptRows(client, "uye@ornek.com")).toEqual([]);
      expect((await attempt("dogru-sifre", 20, IP_B)).ok).toBe(true);
    });
  });

  it("olmayan hesap ve bu bölümün hesabı olmayan e-posta da aynı sayılır: aynı yanıtlar, 10. yanlışta aynı 429 (K-94)", async () => {
    await withUsers(async (db, client) => {
      await client.query("UPDATE users SET password_hash = $1", [await hashPassword("dogru-sifre")]);
      const answers = async (email: string) => {
        const seen: unknown[] = [];
        for (let i = 0; i < 11; i++) seen.push(await login(db, { email, password: "yanlis" }, "site", { ip: IP_A }, later(i * 60_000)));
        return seen;
      };
      const expected = [
        ...Array.from({ length: 9 }, () => ({ ok: false, status: 401, error: AUTH_ERRORS.invalidLogin })),
        { ok: false, status: 429, error: AUTH_ERRORS.tooManyAttempts },
        { ok: false, status: 429, error: AUTH_ERRORS.tooManyAttempts },
      ];
      for (const email of ["uye@ornek.com", "yok@ornek.com", "yonetici@ornek.com"]) expect(await answers(email), email).toEqual(expected);
      // Sitede yonetici e-postasiyla yapilan denemeler panel girisini kilitlemez (sayac giris basina).
      expect((await login(db, { email: "yonetici@ornek.com", password: "dogru-sifre" }, "admin", { ip: IP_A }, later(11 * 60_000))).ok).toBe(true);
    });
  });

  it("eskiyen sayaç satırları (son yanlıştan 15 dakika sonra) yeni yanlış denemede silinir", async () => {
    await withUsers(async (db, client) => {
      await client.query(
        `INSERT INTO login_attempts (scope, login, ip, failed_count, failed_since, locked_until, updated_at)
         VALUES ('site', 'eski@ornek.com', $1, 3, $2, NULL, $2), ('service', 'eski', $1, 0, NULL, $3, $3), ('site', 'yeni@ornek.com', $1, 2, $4, NULL, $4)`,
        [IP_A, later(-16 * 60_000), later(-15 * 60_000 - 1), later(-14 * 60_000)],
      );
      expect((await login(db, { email: "yok@ornek.com", password: "yanlis" }, "site", { ip: IP_B }, start)).ok).toBe(false);
      expect((await client.query("SELECT login, ip FROM login_attempts ORDER BY login, ip")).rows).toEqual([
        { login: "yeni@ornek.com", ip: IP_A },
        { login: "yok@ornek.com", ip: "*" },
        { login: "yok@ornek.com", ip: IP_B },
      ]);
    });
  });

  it("şifre değiştirme ve hesap silmede de yanlış mevcut şifre aynı adresten girişle aynı sayaçta: 10. yanlışta o adresten 15 dakika kilit, giriş de kapanır (kod incelemesi 2.4)", async () => {
    await withUsers(async (db, client) => {
      await client.query("UPDATE users SET password_hash = $1 WHERE id = 'u-uye'", [await hashPassword("dogru-sifre")]);
      const at = (minute: number) => new Date(start.getTime() + minute * 60_000);
      const here = await createSession(db, "u-uye", "site", {}, start);
      const sessionId = (await readSession(db, here.token, "site", start))!.sessionId;
      const change = (current: string, minute: number) =>
        changePassword(db, "u-uye", sessionId, { current, next: "yeni-sifre-1" }, { ip: IP_A }, at(minute));
      const remove = (password: string, minute: number) => deleteAccount(db, "u-uye", { password }, { ip: IP_A }, at(minute));

      for (let i = 0; i < 5; i++) expect(await change("yanlis", i)).toMatchObject({ status: 400, error: AUTH_ERRORS.wrongCurrentPassword });
      for (let i = 5; i < 9; i++) expect(await remove("yanlis", i)).toMatchObject({ status: 400, error: AUTH_ERRORS.wrongPassword });
      expect(await remove("yanlis", 9)).toMatchObject({ status: 429, error: AUTH_ERRORS.tooManyAttempts });
      // Kilitliyken dogru sifre de gecmez; hesap silinmez, o adresten giris de kapali.
      expect(await change("dogru-sifre", 10)).toMatchObject({ status: 429 });
      expect(await remove("dogru-sifre", 10)).toMatchObject({ status: 429 });
      expect(await login(db, { email: "uye@ornek.com", password: "dogru-sifre" }, "site", { ip: IP_A }, at(10))).toMatchObject({ status: 429 });
      expect((await client.query("SELECT count(*)::int AS n FROM users WHERE id = 'u-uye'")).rows[0].n).toBe(1);
      // Baska adresten giris surer; oradaki bir yanlis da sayilir.
      expect((await login(db, { email: "uye@ornek.com", password: "dogru-sifre" }, "site", { ip: IP_B }, at(10))).ok).toBe(true);
      expect((await login(db, { email: "uye@ornek.com", password: "yanlis" }, "site", { ip: IP_B }, at(20))).ok).toBe(false);

      // Sure dolunca dogru sifreyle degisir; hesabin butun adreslerdeki sayaci silinir.
      expect(await change("dogru-sifre", 25)).toEqual({ ok: true });
      expect(await attemptRows(client, "uye@ornek.com")).toEqual([]);
    });
  });

  it("yonetici:olustur şifreyi değiştirince kilit açılır, açık oturumlar kapanır (kod incelemesi 2.3)", async () => {
    await withUsers(async (db, client) => {
      await client.query("UPDATE users SET password_hash = $1", [await hashPassword("eski-uzun-sifre")]);
      await createSession(db, "u-yonetici", "admin", {}, start);
      // Iki adreste kilitli (panelde ve sitede ayni e-postayla).
      await client.query(
        `INSERT INTO login_attempts (scope, login, ip, failed_count, failed_since, locked_until, updated_at)
         VALUES ('admin', 'yonetici@ornek.com', $1, 0, NULL, $3, $4), ('admin', 'yonetici@ornek.com', $2, 0, NULL, $3, $4),
                ('site', 'yonetici@ornek.com', $1, 0, NULL, $3, $4)`,
        [IP_A, IP_B, later(15 * 60_000), start],
      );
      const admin = (password: string, ip = IP_A) => login(db, { email: "yonetici@ornek.com", password }, "admin", { ip }, start);
      expect(await admin("eski-uzun-sifre")).toMatchObject({ ok: false, status: 429 });
      expect(await admin("eski-uzun-sifre", IP_B)).toMatchObject({ ok: false, status: 429 });

      await setAdminPassword(db, "u-yonetici", "yeni-uzun-sifre", start);
      expect(await attemptRows(client, "yonetici@ornek.com")).toEqual([]);
      expect((await client.query("SELECT count(*)::int AS n FROM sessions WHERE user_id = 'u-yonetici'")).rows[0].n).toBe(0);
      expect((await admin("yeni-uzun-sifre")).ok).toBe(true);
      expect((await admin("yeni-uzun-sifre", IP_B)).ok).toBe(true);
      expect((await admin("eski-uzun-sifre")).ok).toBe(false);
    });
  });

  it("şifresi demo özetiyle (zw1$) kayıtlı üye giremez; özet değişmez", async () => {
    await withUsers(async (db, client) => {
      await client.query("UPDATE users SET password_hash = $1 WHERE id = 'u-uye'", [demoHash("eski-sifre")]);
      expect(await login(db, { email: "uye@ornek.com", password: "eski-sifre" }, "site", {}, start)).toEqual({
        ok: false,
        status: 401,
        error: AUTH_ERRORS.invalidLogin,
      });
      const [row] = (await client.query("SELECT password_hash FROM users WHERE id = 'u-uye'")).rows;
      expect(row.password_hash).toBe(demoHash("eski-sifre"));
    });
  });

  it("profil, şifre değiştirme (diğer oturumlar kapanır) ve hesap silme", async () => {
    await withUsers(async (db, client) => {
      await client.query("UPDATE users SET password_hash = $1 WHERE id = 'u-uye'", [await hashPassword("dogru-sifre")]);
      const updated = await updateProfile(db, "u-uye", { firstName: " Yeni ", lastName: "Ad", phone: "0555", city: "", email: "baska@ornek.com" });
      expect(updated.ok && updated.user).toMatchObject({ firstName: "Yeni", email: "uye@ornek.com" });
      expect(updated.ok && updated.user.city).toBeUndefined();
      expect(await updateProfile(db, "u-uye", { firstName: "", lastName: "Ad", phone: "0555" })).toMatchObject({ error: AUTH_ERRORS.missingFields });

      const here = await createSession(db, "u-uye", "site", {}, start);
      const other = await createSession(db, "u-uye", "site", {}, start);
      const current = (await readSession(db, here.token, "site", start))!;
      expect(await changePassword(db, "u-uye", current.sessionId, { current: "yanlis", next: "yeni-sifre-1" })).toMatchObject({ error: AUTH_ERRORS.wrongCurrentPassword });
      expect(await changePassword(db, "u-uye", current.sessionId, { current: "dogru-sifre", next: "kisa" })).toMatchObject({ error: "Şifre en az 8 karakter olmalıdır." });
      expect(await changePassword(db, "u-uye", current.sessionId, { current: "dogru-sifre", next: "yeni-sifre-1" })).toEqual({ ok: true });
      expect(await readSession(db, other.token, "site", start)).toBeNull();
      expect(await readSession(db, here.token, "site", start)).not.toBeNull();

      expect(await deleteAccount(db, "u-uye", { password: "dogru-sifre" })).toMatchObject({ error: AUTH_ERRORS.wrongPassword });
      expect(await deleteAccount(db, "u-uye", { password: "yeni-sifre-1" })).toEqual({ ok: true });
      expect((await client.query("SELECT count(*)::int AS n FROM users WHERE id = 'u-uye'")).rows[0].n).toBe(0);
      expect(await readSession(db, here.token, "site", start)).toBeNull();
    });
  });
});

describe("şifre sıfırlama (K-95)", () => {
  const minutes = (m: number) => new Date(start.getTime() + m * 60_000);
  const tokens = async (client: PoolClient) =>
    (await client.query("SELECT token_hash, used_at FROM password_reset_tokens WHERE user_id = 'u-uye'")).rows;

  it("bağlantı yalnızca aktif üyeye; 15 dakikada bir; yeni bağlantı eskisini geçersiz kılar", async () => {
    await withUsers(async (db, client) => {
      expect(await requestPasswordReset(db, "yok@ornek.com", start)).toBeNull();
      expect(await requestPasswordReset(db, "yonetici@ornek.com", start)).toBeNull();

      const first = await requestPasswordReset(db, " UYE@ornek.com ", start);
      expect(first).toMatchObject({ email: "uye@ornek.com", expiresAt: minutes(60) });
      const stored = await tokens(client);
      expect(stored).toHaveLength(1);
      expect(stored[0].token_hash).not.toBe(first!.token);

      expect(await requestPasswordReset(db, "uye@ornek.com", minutes(14))).toBeNull();
      const second = await requestPasswordReset(db, "uye@ornek.com", minutes(15));
      expect(second).not.toBeNull();
      expect(await tokens(client)).toHaveLength(1);
      expect(await resetPassword(db, { token: first!.token, password: "yeni-sifre-1" }, minutes(16))).toMatchObject({
        ok: false,
        error: AUTH_ERRORS.resetLinkInvalid,
      });

      await client.query("UPDATE users SET status = 'suspended' WHERE id = 'u-uye'");
      expect(await requestPasswordReset(db, "uye@ornek.com", minutes(40))).toBeNull();
    });
  });

  it("yeni şifre: tek kullanım, 1 saat; bütün oturumlar kapanır, kilit açılır", async () => {
    await withUsers(async (db, client) => {
      const session = await createSession(db, "u-uye", "site", {}, start);
      await client.query(
        `INSERT INTO login_attempts (scope, login, ip, failed_count, failed_since, locked_until, updated_at)
         VALUES ('site', 'uye@ornek.com', $1, 0, NULL, $2, $3), ('site', 'uye@ornek.com', $4, 4, $3, NULL, $3)`,
        [IP_A, minutes(30), start, IP_B],
      );
      const link = (await requestPasswordReset(db, "uye@ornek.com", start))!;

      expect(await resetPassword(db, { token: link.token, password: "kisa" }, minutes(5))).toMatchObject({
        error: "Şifre en az 8 karakter olmalıdır.",
      });
      expect(await resetPassword(db, { token: "baska", password: "yeni-sifre-1" }, minutes(5))).toMatchObject({
        error: AUTH_ERRORS.resetLinkInvalid,
      });
      expect(await resetPassword(db, { token: link.token, password: "yeni-sifre-1" }, minutes(61))).toMatchObject({
        error: AUTH_ERRORS.resetLinkInvalid,
      });
      expect(await resetPassword(db, { token: link.token, password: "yeni-sifre-1" }, minutes(5))).toEqual({ ok: true });
      expect(await resetPassword(db, { token: link.token, password: "yeni-sifre-2" }, minutes(6))).toMatchObject({
        error: AUTH_ERRORS.resetLinkInvalid,
      });

      expect(await readSession(db, session.token, "site", minutes(5))).toBeNull();
      expect(await attemptRows(client, "uye@ornek.com")).toEqual([]);
      const ok = await login(db, { email: "uye@ornek.com", password: "yeni-sifre-1" }, "site", { ip: IP_A }, minutes(7));
      expect(ok.ok).toBe(true);
    });
  });
});
