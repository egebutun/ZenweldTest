import { afterAll, describe, expect, it } from "vitest";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { PoolClient } from "pg";
import { SERVICE_ACCOUNT_ERRORS } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import {
  AUTH_ERRORS,
  SERVICE_AUTH_ERRORS,
  SERVICE_SESSION_MS,
  changeServicePassword,
  checkPassword,
  deleteServiceSession,
  hashPassword,
  readServiceSession,
  requestServicePasswordReset,
  resetServicePassword,
  serviceAccountPassword,
  serviceLogin,
} from "../../packages/auth/src/server";
import {
  adminDeleteServiceAccount,
  adminDeleteServiceTechnician,
  adminSaveServiceAccount,
  adminSaveServiceTechnician,
  readDealersPanel,
  readServiceAccountsPanel,
  type Actor,
} from "../../packages/db/src";
import * as schema from "../../packages/db/src/schema";
import { closePool, expectFailure, inTransaction } from "./ortak";

/*
 * TEKNIK SERVIS MODULU, 1. ASAMA (KARARLAR K-131; IS-KURALLARI › 28):
 * servis hesaplarinin girisi, oturumu ve sifresi (packages/auth/src/server/
 * service.ts) ile paneldeki Servis Hesaplari ekraninin sunucu tarafi
 * (packages/db/src/admin-service.ts). Her test kendi isleminde calisir ve
 * geri alinir.
 */

afterAll(closePool);

type Db = NodePgDatabase<typeof schema>;

const admin: Actor = { id: "u-yonetici", name: "Servis Yöneticisi" };
const MIN = 60_000;
const T0 = new Date("2026-11-30T09:00:00.000Z");
const later = (ms: number) => new Date(T0.getTime() + ms);
const ref = (id: string, at = T0) => ({ id, updatedAt: at.toISOString() });

/** Ornek hesaplarin sifre ozeti; bir kez hesaplanir. */
const SERVICE_PASSWORD_HASH = hashPassword("servis123");

/** d1 yetkili servis, d2 yalnizca bayi; hesaplar: merkez (merkez servis), ostim (d1). Sifre "servis123". */
async function withService(run: (db: Db, client: PoolClient) => Promise<void>) {
  await inTransaction(async (client) => {
    await client.query(
      `INSERT INTO dealers (id, name, city, district, address, phone, lat, lng, badges, working_hours, updated_at)
       VALUES ('d1', 'Ostim Kaynak', 'Ankara', 'Yenimahalle', 'Adres', '0555', 39.9, 32.7, '{yetkili-satici,yetkili-servis}', '09-18', $1),
              ('d2', 'Bayi İki', 'Konya', 'Selçuklu', 'Adres', '0555', 37.9, 32.5, '{yetkili-satici}', '09-18', $1)`,
      [T0],
    );
    await client.query(
      `INSERT INTO service_accounts (id, username, password_hash, kind, dealer_id, contact_name, email, created_at, updated_at)
       VALUES ('sa-merkez', 'merkez', $1, 'center', NULL, 'Murat Kaya', 'merkez@ornek.com', $2, $2),
              ('sa-ostim', 'ostim', $1, 'authorized', 'd1', 'Hakan Aydın', 'servis@ornek.com', $2, $2)`,
      [await SERVICE_PASSWORD_HASH, T0],
    );
    await client.query(
      `INSERT INTO service_technicians (id, dealer_id, name, active, updated_at)
       VALUES ('st1', 'd1', 'Tolga Polat', true, $1), ('st2', 'd1', 'Eski Usta', false, $1), ('st3', NULL, 'Cem Yıldız', true, $1)`,
      [T0],
    );
    await run(drizzle(client, { schema }), client);
  });
}

/** Ziyaretcinin adresleri (yanlis sifre sayaci hesap + adres basina; K-94). */
const IP_A = "203.0.113.10";
const IP_B = "203.0.113.20";

const count = async (client: PoolClient, table: string, where = "true") =>
  (await client.query(`SELECT count(*)::int AS n FROM ${table} WHERE ${where}`)).rows[0].n as number;

describe("giriş", () => {
  it("kullanıcı adı ve şifreyle; hesap bilgisi şifre özeti olmadan, servisin adı ve aktif teknisyenleriyle döner", async () => {
    await withService(async (db, client) => {
      const result = await serviceLogin(db, { username: " OSTIM ", password: "servis123" }, { ip: "203.0.113.5" }, T0);
      expect(result.ok && result.account).toEqual({
        id: "sa-ostim",
        username: "ostim",
        kind: "authorized",
        dealerId: "d1",
        contactName: "Hakan Aydın",
        email: "servis@ornek.com",
        serviceName: "Ostim Kaynak",
        serviceLocation: "Yenimahalle / Ankara",
        technicians: ["Tolga Polat"],
      });
      expect(result.ok && result.session.expiresAt).toEqual(later(SERVICE_SESSION_MS));
      const [row] = (await client.query("SELECT last_login_at FROM service_accounts WHERE id = 'sa-ostim'")).rows;
      expect(row.last_login_at).toEqual(T0);
      // Oturum anahtarinin kendisi saklanmaz.
      const [session] = (await client.query("SELECT id FROM service_sessions")).rows;
      expect(result.ok && session.id).not.toBe(result.ok && result.session.token);
    });
  });

  it("hesap yoksa da şifre yanlışsa da aynı mesaj; site üyesi ya da yönetici e-postasıyla girilmez", async () => {
    await withService(async (db) => {
      const wrong = { ok: false, status: 401, error: SERVICE_AUTH_ERRORS.invalidLogin };
      expect(await serviceLogin(db, { username: "ostim", password: "yanlis" }, {}, T0)).toEqual(wrong);
      expect(await serviceLogin(db, { username: "olmayan", password: "servis123" }, {}, T0)).toEqual(wrong);
      expect(await serviceLogin(db, { username: "admin@zenweld.com", password: "admin123" }, {}, T0)).toEqual(wrong);
      expect(await serviceLogin(db, {}, {}, T0)).toEqual(wrong);
    });
  });

  it("yanıt süresi hesabın olup olmadığını ele vermez (kod incelemesi 2.2)", async () => {
    await withService(async (db) => {
      const median = async (username: string) => {
        const times: number[] = [];
        for (let i = 0; i < 5; i++) {
          const started = performance.now();
          expect((await serviceLogin(db, { username, password: "yanlis" }, {}, T0)).ok).toBe(false);
          times.push(performance.now() - started);
        }
        return times.sort((a, b) => a - b)[2];
      };
      expect(await median("olmayan")).toBeGreaterThan((await median("ostim")) * 0.5);
    });
  });

  it("aynı adresten 15 dakikada 10 yanlış denemeden sonra o adresten 15 dakika girilemez; başka adresten girilir (K-94)", async () => {
    await withService(async (db) => {
      const from = (ip: string) => ({ ip });
      for (let i = 0; i < 9; i++) {
        expect(await serviceLogin(db, { username: "ostim", password: "yanlis" }, from(IP_A), later(i * 1000))).toMatchObject({ status: 401 });
      }
      const locked = { ok: false, status: 429, error: AUTH_ERRORS.tooManyAttempts };
      expect(await serviceLogin(db, { username: " OSTIM ", password: "yanlis" }, from(IP_A), later(10_000))).toEqual(locked);
      expect(await serviceLogin(db, { username: "ostim", password: "servis123" }, from(IP_A), later(14 * MIN))).toEqual(locked);
      expect(await serviceLogin(db, { username: "ostim", password: "servis123" }, from(IP_B), later(14 * MIN))).toMatchObject({ ok: true });
      expect(await serviceLogin(db, { username: "ostim", password: "servis123" }, from(IP_A), later(16 * MIN))).toMatchObject({ ok: true });
    });
  });

  it("olmayan kullanıcı adı da aynı sayılır: aynı yanıtlar, 10. yanlışta aynı 429 (K-94)", async () => {
    await withService(async (db) => {
      const answers = async (username: string) => {
        const seen: unknown[] = [];
        for (let i = 0; i < 11; i++) seen.push(await serviceLogin(db, { username, password: "yanlis" }, { ip: IP_A }, later(i * 1000)));
        return seen;
      };
      const expected = [
        ...Array.from({ length: 9 }, () => ({ ok: false, status: 401, error: SERVICE_AUTH_ERRORS.invalidLogin })),
        { ok: false, status: 429, error: AUTH_ERRORS.tooManyAttempts },
        { ok: false, status: 429, error: AUTH_ERRORS.tooManyAttempts },
      ];
      expect(await answers("ostim")).toEqual(expected);
      expect(await answers("olmayan")).toEqual(expected);
    });
  });

  it("askıdaki hesap ve bayisi artık yetkili servis olmayan hesap giremez", async () => {
    await withService(async (db, client) => {
      const closed = { ok: false, status: 403, error: SERVICE_AUTH_ERRORS.closed };
      await client.query("UPDATE service_accounts SET status = 'suspended' WHERE id = 'sa-merkez'");
      expect(await serviceLogin(db, { username: "merkez", password: "servis123" }, {}, T0)).toEqual(closed);
      await client.query("UPDATE dealers SET badges = '{yetkili-satici}' WHERE id = 'd1'");
      expect(await serviceLogin(db, { username: "ostim", password: "servis123" }, {}, T0)).toEqual(closed);
      // Yanlis sifrede hesabin kapali oldugu soylenmez.
      expect(await serviceLogin(db, { username: "ostim", password: "yanlis" }, {}, T0)).toMatchObject({ status: 401 });
    });
  });
});

describe("oturum", () => {
  it("girişten 12 saat sonra biter, uzamaz; çıkışta kapanır", async () => {
    await withService(async (db) => {
      const login = await serviceLogin(db, { username: "merkez", password: "servis123" }, {}, T0);
      if (!login.ok) throw new Error(login.error);
      const { token } = login.session;
      const read = await readServiceSession(db, token, later(11 * 60 * MIN));
      expect(read?.account).toMatchObject({ id: "sa-merkez", serviceName: "Zenweld Merkez Servis", technicians: ["Cem Yıldız"] });
      expect(read?.expiresAt).toEqual(later(SERVICE_SESSION_MS));
      expect(await readServiceSession(db, token, later(12 * 60 * MIN))).toBeNull();
      expect(await readServiceSession(db, "baska-anahtar", T0)).toBeNull();
      expect(await readServiceSession(db, undefined, T0)).toBeNull();
      await deleteServiceSession(db, token);
      expect(await readServiceSession(db, token, later(MIN))).toBeNull();
    });
  });

  it("hesap askıya alınınca ya da bayisi yetkili servis olmaktan çıkınca açık oturum geçersiz olur", async () => {
    await withService(async (db, client) => {
      const login = await serviceLogin(db, { username: "ostim", password: "servis123" }, {}, T0);
      if (!login.ok) throw new Error(login.error);
      expect(await readServiceSession(db, login.session.token, later(MIN))).not.toBeNull();
      await client.query("UPDATE dealers SET badges = '{yetkili-satici}' WHERE id = 'd1'");
      expect(await readServiceSession(db, login.session.token, later(MIN))).toBeNull();
      await client.query("UPDATE dealers SET badges = '{yetkili-servis}' WHERE id = 'd1'");
      await client.query("UPDATE service_accounts SET status = 'suspended' WHERE id = 'sa-ostim'");
      expect(await readServiceSession(db, login.session.token, later(MIN))).toBeNull();
    });
  });
});

describe("şifre", () => {
  it("değiştirme: mevcut şifre doğru, yeni şifre en az 8 karakter olmalı; diğer oturumlar kapanır", async () => {
    await withService(async (db, client) => {
      const first = await serviceLogin(db, { username: "ostim", password: "servis123" }, {}, T0);
      const second = await serviceLogin(db, { username: "ostim", password: "servis123" }, {}, later(MIN));
      if (!first.ok || !second.ok) throw new Error("giriş yapılamadı");
      const session = (await readServiceSession(db, second.session.token, later(2 * MIN)))!;
      const change = (current: string, next: string) => changeServicePassword(db, "sa-ostim", session.sessionId, { current, next }, {}, later(3 * MIN));
      expect(await change("yanlis", "yenisifre2")).toEqual({ ok: false, status: 400, error: AUTH_ERRORS.wrongCurrentPassword });
      expect(await change("servis123", "kisa")).toEqual({ ok: false, status: 400, error: "Şifre en az 8 karakter olmalıdır." });
      expect(await change("servis123", "yenisifre2")).toEqual({ ok: true });
      expect(await readServiceSession(db, first.session.token, later(4 * MIN))).toBeNull();
      expect(await readServiceSession(db, second.session.token, later(4 * MIN))).not.toBeNull();
      expect(await serviceLogin(db, { username: "ostim", password: "servis123" }, {}, later(5 * MIN))).toMatchObject({ status: 401 });
      expect(await serviceLogin(db, { username: "ostim", password: "yenisifre2" }, {}, later(5 * MIN))).toMatchObject({ ok: true });
      expect(await count(client, "service_accounts", "id = 'sa-ostim' AND password_changed_at IS NOT NULL")).toBe(1);
    });
  });

  it("şifre değiştirmede yanlış mevcut şifre aynı adresten girişle aynı sayaçta: 10. yanlışta o adresten 15 dakika kilit, giriş de kapanır (kod incelemesi 2.4)", async () => {
    await withService(async (db, client) => {
      const login = await serviceLogin(db, { username: "ostim", password: "servis123" }, { ip: IP_A }, T0);
      if (!login.ok) throw new Error(login.error);
      const session = (await readServiceSession(db, login.session.token, T0))!;
      const change = (current: string, minute: number) =>
        changeServicePassword(db, "sa-ostim", session.sessionId, { current, next: "yenisifre2" }, { ip: IP_A }, later(minute * MIN));
      for (let i = 0; i < 9; i++) expect(await change("yanlis", i)).toMatchObject({ status: 400, error: AUTH_ERRORS.wrongCurrentPassword });
      expect(await change("yanlis", 9)).toMatchObject({ status: 429, error: AUTH_ERRORS.tooManyAttempts });
      expect(await change("servis123", 10)).toMatchObject({ status: 429 });
      expect(await serviceLogin(db, { username: "ostim", password: "servis123" }, { ip: IP_A }, later(10 * MIN))).toMatchObject({ status: 429 });
      expect(await serviceLogin(db, { username: "ostim", password: "servis123" }, { ip: IP_B }, later(10 * MIN))).toMatchObject({ ok: true });
      expect(await serviceLogin(db, { username: "ostim", password: "yanlis" }, { ip: IP_B }, later(11 * MIN))).toMatchObject({ status: 401 });
      // Sure dolunca dogru sifreyle degisir; hesabin butun adreslerdeki sayaci silinir.
      expect(await change("servis123", 25)).toEqual({ ok: true });
      expect(await count(client, "login_attempts", "login = 'ostim'")).toBe(0);
      expect(await serviceLogin(db, { username: "ostim", password: "yenisifre2" }, { ip: IP_A }, later(26 * MIN))).toMatchObject({ ok: true });
    });
  });

  it("sıfırlama: bağlantı hesabın e-postası için üretilir; tek kullanımlık, 1 saat geçerli, 15 dakikada bir", async () => {
    await withService(async (db, client) => {
      const login = await serviceLogin(db, { username: "ostim", password: "servis123" }, {}, T0);
      if (!login.ok) throw new Error(login.error);
      const request = await requestServicePasswordReset(db, " Ostim ", later(MIN));
      expect(request).toMatchObject({ email: "servis@ornek.com", contactName: "Hakan Aydın", username: "ostim", expiresAt: later(61 * MIN) });
      // Anahtarin kendisi saklanmaz.
      expect(await count(client, "service_password_reset_tokens", `token_hash = '${request!.token}'`)).toBe(0);
      // Ayni hesap icin 15 dakika dolmadan yeni baglanti uretilmez.
      expect(await requestServicePasswordReset(db, "ostim", later(10 * MIN))).toBeNull();
      expect(await requestServicePasswordReset(db, "olmayan", later(MIN))).toBeNull();

      const invalid = { ok: false, status: 400, error: AUTH_ERRORS.resetLinkInvalid };
      expect(await resetServicePassword(db, { token: "yanlis", password: "yenisifre2" }, later(2 * MIN))).toEqual(invalid);
      expect(await resetServicePassword(db, { token: request!.token, password: "kisa" }, later(2 * MIN))).toMatchObject({ status: 400 });
      expect(await resetServicePassword(db, { token: request!.token, password: "yenisifre2" }, later(62 * MIN))).toEqual(invalid);
      // Sifirlanan sifreyle kilit de her adreste kalkar.
      await client.query(
        `INSERT INTO login_attempts (scope, login, ip, failed_count, failed_since, locked_until, updated_at)
         VALUES ('service', 'ostim', $1, 0, NULL, $2, $3), ('service', 'ostim', $4, 3, $3, NULL, $3)`,
        [IP_A, later(30 * MIN), later(15 * MIN), IP_B],
      );
      expect(await resetServicePassword(db, { token: request!.token, password: "yenisifre2" }, later(20 * MIN))).toEqual({ ok: true });
      expect(await count(client, "login_attempts", "login = 'ostim'")).toBe(0);
      // Tek kullanimlik; hesabin oturumlari kapanir.
      expect(await resetServicePassword(db, { token: request!.token, password: "baskasifre3" }, later(21 * MIN))).toEqual(invalid);
      expect(await readServiceSession(db, login.session.token, later(21 * MIN))).toBeNull();
      expect(await serviceLogin(db, { username: "ostim", password: "yenisifre2" }, {}, later(22 * MIN))).toMatchObject({ ok: true });
    });
  });

  it("sıfırlama: giriş yapamayan hesap için bağlantı üretilmez", async () => {
    await withService(async (db, client) => {
      await client.query("UPDATE service_accounts SET status = 'suspended' WHERE id = 'sa-merkez'");
      expect(await requestServicePasswordReset(db, "merkez", T0)).toBeNull();
      expect(await count(client, "service_password_reset_tokens")).toBe(0);
    });
  });
});

describe("panel › Servis Hesapları", () => {
  const form = (patch: Record<string, unknown> = {}) => ({
    username: "Ege.Servis",
    kind: "authorized",
    dealerId: "d1",
    contactName: "Selin Arslan",
    email: "Servis@Ege.Ornek",
    status: "active",
    password: "ilksifre1",
    ...patch,
  });
  const save = (db: Db, input: Record<string, unknown>, at = later(MIN)) => adminSaveServiceAccount(db, admin, input, at, serviceAccountPassword);

  it("ekran: hesaplar şifre özeti olmadan, teknisyenler ve bayiler", async () => {
    await withService(async (db) => {
      const panel = await readServiceAccountsPanel(db);
      expect(panel.serviceAccounts.map((a) => [a.username, a.passwordHash, a.updatedAt])).toEqual([
        ["merkez", "", T0.toISOString()],
        ["ostim", "", T0.toISOString()],
      ]);
      expect(panel.serviceTechnicians.map((t) => t.name)).toEqual(["Cem Yıldız", "Eski Usta", "Tolga Polat"]);
      expect(panel.dealers.map((d) => d.id).sort()).toEqual(["d1", "d2"]);
      // Bayiler ekrani silme onayi icin hesaplari bilir; ozet gitmez.
      expect((await readDealersPanel(db)).serviceAccounts.map((a) => [a.dealerId, a.passwordHash])).toEqual([
        [undefined, ""],
        ["d1", ""],
      ]);
    });
  });

  it("yeni hesap: şifre zorunlu ve güçlü özetle saklanır; kullanıcı adı ve e-posta küçük harfe çevrilir; işlem kaydına şifre yazılmaz", async () => {
    await withService(async (db, client) => {
      expect(await save(db, form({ password: "" }))).toEqual({ ok: false, status: 400, error: SERVICE_ACCOUNT_ERRORS.passwordRequired });
      expect(await save(db, form({ password: "kisa" }))).toEqual({ ok: false, status: 400, error: "Şifre en az 8 karakter olmalıdır." });
      const result = await save(db, form());
      if (!result.ok) throw new Error(result.error);
      const [row] = (await client.query("SELECT * FROM service_accounts WHERE id = $1", [result.id])).rows;
      expect([row.username, row.email, row.kind, row.dealer_id, row.status]).toEqual(["ege.servis", "servis@ege.ornek", "authorized", "d1", "active"]);
      expect(await checkPassword("ilksifre1", row.password_hash)).toBe(true);
      expect(await serviceLogin(db, { username: "ege.servis", password: "ilksifre1" }, {}, later(2 * MIN))).toMatchObject({ ok: true });

      const [audit] = (await client.query("SELECT * FROM audit_log WHERE entity_type = 'service_accounts'")).rows;
      expect([audit.action, audit.entity_label, audit.actor_name]).toEqual(["create", "ege.servis", admin.name]);
      expect(JSON.stringify(audit.changes)).not.toMatch(/ilksifre1|argon2|password/);
    });
  });

  it("kurallar sunucuda yeniden denetlenir: kullanıcı adı tekil, yetkili servis seçimi, alanlar", async () => {
    await withService(async (db) => {
      const error = (message: string) => ({ ok: false, status: 400, error: message });
      expect(await save(db, form({ username: "OSTIM" }))).toEqual(error(SERVICE_ACCOUNT_ERRORS.usernameTaken));
      expect(await save(db, form({ username: "a b" }))).toEqual(error(SERVICE_ACCOUNT_ERRORS.username));
      expect(await save(db, form({ dealerId: "d2" }))).toEqual(error(SERVICE_ACCOUNT_ERRORS.dealerInvalid));
      expect(await save(db, form({ dealerId: "yok" }))).toEqual(error(SERVICE_ACCOUNT_ERRORS.dealerInvalid));
      expect(await save(db, form({ dealerId: "" }))).toEqual(error(SERVICE_ACCOUNT_ERRORS.dealerRequired));
      expect(await save(db, form({ email: "gecersiz" }))).toEqual(error(SERVICE_ACCOUNT_ERRORS.email));
      expect(await save(db, form({ contactName: "" }))).toEqual(error(SERVICE_ACCOUNT_ERRORS.required));
      expect(await save(db, form({ kind: "baska" }))).toEqual(error(tr.panel.invalidRequest));
      // Merkez servis hesabi bayiye baglanmaz: gonderilen bayi yok sayilir.
      const center = await save(db, form({ username: "merkez2", kind: "center" }));
      expect(center.ok).toBe(true);
    });
  });

  it("düzenleme: ekran açıldıktan sonra değişen kayıt kaydedilmez; şifre boşsa değişmez; yazılırsa oturumlar kapanır", async () => {
    await withService(async (db, client) => {
      const login = await serviceLogin(db, { username: "ostim", password: "servis123" }, {}, T0);
      if (!login.ok) throw new Error(login.error);
      await client.query("UPDATE service_accounts SET updated_at = $1 WHERE id = 'sa-ostim'", [T0]);
      const edit = (patch: Record<string, unknown>, at: Date, seen = T0) =>
        save(db, { ...form({ username: "ostim", contactName: "Hakan Aydın", email: "servis@ornek.com", password: "" }), ...ref("sa-ostim", seen), ...patch }, at);

      expect(await edit({ contactName: "Yeni Kişi" }, later(MIN), later(-MIN))).toEqual({ ok: false, status: 409, error: tr.panel.staleRecord });
      const renamed = await edit({ contactName: "Yeni Kişi" }, later(MIN));
      expect(renamed).toMatchObject({ ok: true, updatedAt: later(MIN).toISOString() });
      // Sifre bos: degismez, oturum acik kalir.
      expect(await readServiceSession(db, login.session.token, later(2 * MIN))).not.toBeNull();
      expect(await serviceLogin(db, { username: "ostim", password: "servis123" }, {}, later(2 * MIN))).toMatchObject({ ok: true });

      const changed = await edit({ contactName: "Yeni Kişi", password: "paneldenyeni4" }, later(3 * MIN), later(MIN));
      expect(changed.ok).toBe(true);
      expect(await readServiceSession(db, login.session.token, later(4 * MIN))).toBeNull();
      expect(await serviceLogin(db, { username: "ostim", password: "paneldenyeni4" }, {}, later(4 * MIN))).toMatchObject({ ok: true });

      const audits = (await client.query("SELECT changes FROM audit_log WHERE entity_id = 'sa-ostim' ORDER BY id")).rows;
      expect(audits.map((a) => a.changes)).toEqual([{ contactName: ["Hakan Aydın", "Yeni Kişi"] }, { password: [null, "değiştirildi"] }]);
    });
  });

  it("panelden yeni şifre verilince yanlış şifre kilidi her adreste kalkar (eski ve yeni kullanıcı adıyla; K-94)", async () => {
    await withService(async (db, client) => {
      await client.query("UPDATE service_accounts SET updated_at = $1 WHERE id = 'sa-ostim'", [T0]);
      await client.query(
        `INSERT INTO login_attempts (scope, login, ip, failed_count, failed_since, locked_until, updated_at)
         VALUES ('service', 'ostim', $1, 0, NULL, $3, $4), ('service', 'ostim', $2, 0, NULL, $3, $4),
                ('service', 'ostim2', $1, 0, NULL, $3, $4), ('service', 'merkez', $1, 0, NULL, $3, $4)`,
        [IP_A, IP_B, later(15 * MIN), T0],
      );
      expect(await serviceLogin(db, { username: "ostim", password: "servis123" }, { ip: IP_A }, later(MIN))).toMatchObject({ status: 429 });
      const input = { ...form({ username: "Ostim2", contactName: "Hakan Aydın", email: "servis@ornek.com", password: "paneldenyeni4" }), ...ref("sa-ostim") };
      expect((await save(db, input, later(2 * MIN))).ok).toBe(true);
      // Baska hesabin kilidi kalir.
      expect((await client.query("SELECT login FROM login_attempts ORDER BY login")).rows.map((r) => r.login)).toEqual(["merkez"]);
      expect(await serviceLogin(db, { username: "ostim2", password: "paneldenyeni4" }, { ip: IP_A }, later(3 * MIN))).toMatchObject({ ok: true });
    });
  });

  it("askıya alma ve silme: askıdaki hesap giremez; silinen hesabın oturumları da silinir", async () => {
    await withService(async (db, client) => {
      const login = await serviceLogin(db, { username: "merkez", password: "servis123" }, {}, T0);
      if (!login.ok) throw new Error(login.error);
      await client.query("UPDATE service_accounts SET updated_at = $1 WHERE id = 'sa-merkez'", [T0]);
      const suspended = await save(db, {
        ...ref("sa-merkez"),
        username: "merkez",
        kind: "center",
        contactName: "Murat Kaya",
        email: "merkez@ornek.com",
        status: "suspended",
      });
      expect(suspended.ok).toBe(true);
      expect(await readServiceSession(db, login.session.token, later(2 * MIN))).toBeNull();

      expect(await adminDeleteServiceAccount(db, admin, ref("sa-merkez"), later(2 * MIN))).toEqual({ ok: false, status: 409, error: tr.panel.staleRecord });
      expect(await adminDeleteServiceAccount(db, admin, ref("sa-merkez", later(MIN)), later(2 * MIN))).toEqual({ ok: true });
      expect(await count(client, "service_accounts", "id = 'sa-merkez'")).toBe(0);
      expect(await count(client, "service_sessions")).toBe(0);
      const [audit] = (await client.query("SELECT changes FROM audit_log WHERE action = 'delete'")).rows;
      expect(JSON.stringify(audit.changes)).not.toMatch(/passwordHash|zw1\$|argon2/);
    });
  });

  it("teknisyen: ad zorunlu, aynı serviste tekil; yalnızca yetkili servise ya da merkez servise eklenir", async () => {
    await withService(async (db, client) => {
      const add = (input: Record<string, unknown>) => adminSaveServiceTechnician(db, admin, { active: true, ...input }, later(MIN));
      const error = (message: string) => ({ ok: false, status: 400, error: message });
      expect(await add({ dealerId: "d1", name: "" })).toEqual(error(SERVICE_ACCOUNT_ERRORS.technicianRequired));
      expect(await add({ dealerId: "d1", name: "tolga polat" })).toEqual(error(SERVICE_ACCOUNT_ERRORS.technicianTaken));
      expect(await add({ dealerId: "d2", name: "Yeni Usta" })).toEqual(error(SERVICE_ACCOUNT_ERRORS.dealerInvalid));
      // Ayni ad baska serviste olabilir (merkez servis).
      const center = await add({ name: "Tolga Polat" });
      expect(center.ok).toBe(true);
      const added = await add({ dealerId: "d1", name: "Okan Demirtaş" });
      if (!added.ok) throw new Error(added.error);

      const passive = await adminSaveServiceTechnician(db, admin, { ...ref(added.id, later(MIN)), dealerId: "d1", name: "Okan Demirtaş", active: false }, later(2 * MIN));
      expect(passive.ok).toBe(true);
      expect(await count(client, "service_technicians", `id = '${added.id}' AND NOT active`)).toBe(1);
      expect(await adminDeleteServiceTechnician(db, admin, ref(added.id, later(2 * MIN)), later(3 * MIN))).toEqual({ ok: true });
      expect(await count(client, "service_technicians", `id = '${added.id}'`)).toBe(0);
      expect(await count(client, "audit_log", "entity_type = 'service_technicians'")).toBe(4);
    });
  });
});

describe("tablolar", () => {
  it("yetkili servis hesabı bayisiz, merkez servis hesabı bayili olamaz; kullanıcı adı ve teknisyen adı tekil", async () => {
    await withService(async (_db, client) => {
      const insert = (id: string, username: string, kind: string, dealer: string | null) =>
        expectFailure(
          client,
          `INSERT INTO service_accounts (id, username, password_hash, kind, dealer_id, contact_name, email) VALUES ($1, $2, 'ozet', $3, $4, 'Ad', 'a@b.co')`,
          [id, username, kind, dealer],
        );
      expect((await insert("x1", "yeni", "authorized", null)).message).toContain("service_accounts_dealer_kind");
      expect((await insert("x2", "yeni", "center", "d1")).message).toContain("service_accounts_dealer_kind");
      expect((await insert("x3", "OSTIM", "authorized", "d1")).message).toContain("service_accounts_username");
      const technician = await expectFailure(client, "INSERT INTO service_technicians (id, dealer_id, name) VALUES ('x4', 'd1', 'TOLGA POLAT')");
      expect(technician.message).toContain("service_technicians_name");
    });
  });

  it("bayi silinince teknik servis hesabı, oturumu ve teknisyenleri de silinir", async () => {
    await withService(async (db, client) => {
      const login = await serviceLogin(db, { username: "ostim", password: "servis123" }, {}, T0);
      expect(login.ok).toBe(true);
      await client.query("DELETE FROM dealers WHERE id = 'd1'");
      expect(await count(client, "service_accounts")).toBe(1);
      expect(await count(client, "service_sessions")).toBe(0);
      expect(await count(client, "service_technicians")).toBe(1);
    });
  });
});
