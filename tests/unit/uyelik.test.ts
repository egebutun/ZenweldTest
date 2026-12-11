import { describe, expect, it } from "vitest";
import {
  AUTH_ERRORS,
  LOGIN_LIMIT,
  NO_FAILED_LOGINS,
  PASSWORD_MIN_LENGTH,
  afterFailedLogin,
  isLoginLocked,
  passwordProblem,
  type LoginAttempts,
} from "../../packages/auth/src/rules";
import {
  attemptKey,
  checkAttempt,
  fail,
  type AttemptKey,
  type AttemptRowKey,
  type AttemptStore,
} from "../../packages/auth/src/server/credentials";
import { hashPassword } from "../../packages/auth/src/server/password";

/* docs/IS-KURALLARI.md › 16. Üyelik ve oturum (KARARLAR K-94) */

const MIN = 60_000;
const at = (minutes: number) => new Date(Date.UTC(2026, 10, 4, 9, 0) + minutes * MIN);

describe("yeni şifre", () => {
  it("en az 8 karakter", () => {
    expect(PASSWORD_MIN_LENGTH).toBe(8);
    expect(passwordProblem("1234567")).toBe("Şifre en az 8 karakter olmalıdır.");
    expect(passwordProblem("12345678")).toBeNull();
  });

  it("giriş hatasında hesap olup olmadığı belli olmaz: tek mesaj", () => {
    expect(AUTH_ERRORS.invalidLogin).toBe("E-posta ya da şifre hatalı.");
  });
});

describe("yanlış şifre sınırı (15 dakikada 10 yanlış → 15 dakika bekleme)", () => {
  const fail = (state: LoginAttempts, minute: number) => afterFailedLogin(state, at(minute));

  it("10. yanlış denemede kilitlenir; kilit 15 dakika sürer; sayaç sıfırlanır", () => {
    let state = NO_FAILED_LOGINS;
    for (let i = 0; i < 9; i++) state = fail(state, i);
    expect(state).toEqual({ failedCount: 9, failedSince: at(0), lockedUntil: null });
    expect(isLoginLocked(state, at(9))).toBe(false);
    state = fail(state, 10);
    expect(state).toEqual({ failedCount: 0, failedSince: null, lockedUntil: at(25) });
    expect(isLoginLocked(state, at(24))).toBe(true);
    expect(isLoginLocked(state, at(25))).toBe(false);
    expect(LOGIN_LIMIT).toEqual({ attempts: 10, windowMs: 15 * MIN, lockMs: 15 * MIN });
  });

  it("15 dakikalık pencere ilk yanlış denemeyle başlar; pencere geçince sayaç baştan", () => {
    let state = NO_FAILED_LOGINS;
    for (let i = 0; i < 9; i++) state = fail(state, i);
    // 15. dakikada pencere dolmus: bu deneme yeni pencerenin ilki.
    expect(fail(state, 15)).toEqual({ failedCount: 1, failedSince: at(15), lockedUntil: null });
  });
});

/*
 * Hesap + ziyaretcinin adresi basina kilit (KARARLAR K-94; packages/auth ›
 * server/credentials.ts › checkAttempt). Sayaclar burada bellekte; veritabani
 * deposu (login_attempts) tests/db/oturum.test.ts'te denenir.
 */
describe("yanlış şifre sınırı hesap + adres başına (K-94)", () => {
  /** Bellekteki depo: anahtar basina bir sayac. */
  const memoryStore = (): AttemptStore & { rows: Map<string, LoginAttempts> } => {
    const rows = new Map<string, LoginAttempts>();
    const id = (key: AttemptRowKey) => JSON.stringify(key);
    return {
      rows,
      lock: async (key) => rows.get(id(key)) ?? NO_FAILED_LOGINS,
      save: async (key, next) => void rows.set(id(key), next),
    };
  };
  const WRONG = fail(401, AUTH_ERRORS.invalidLogin);
  const LOCKED = fail(429, AUTH_ERRORS.tooManyAttempts);
  const account = hashPassword("dogru-sifre").then((passwordHash) => ({ id: "u1", passwordHash }));
  const key = (ip?: string, login = "uye@ornek.com"): AttemptKey => ({ scope: "site", login, ip });

  it("aynı adresten 10. yanlışta o adres kilitlenir (doğru şifreyle de); başka adresten girilir", async () => {
    const store = memoryStore();
    const user = await account;
    const attempt = (password: string, minute: number, ip = "203.0.113.1") => checkAttempt(store, key(ip), user, password, WRONG, at(minute));
    for (let i = 0; i < 9; i++) expect(await attempt("yanlis", i)).toEqual(WRONG);
    expect(await attempt("yanlis", 9)).toEqual(LOCKED);
    expect(await attempt("dogru-sifre", 10)).toEqual(LOCKED);
    expect(await attempt("dogru-sifre", 10, "203.0.113.2")).toEqual({ ok: true, account: user });
    // Kilit 15 dakika: 9. dakikadaki 10. yanlistan sonra 24'e kadar.
    expect(await attempt("dogru-sifre", 23)).toEqual(LOCKED);
    expect(await attempt("dogru-sifre", 24)).toEqual({ ok: true, account: user });
  });

  it("hesap başına üst sınır (K-183): bütün adreslerden toplam 50. yanlışta hesap herkese 15 dakika kapanır; arada başarılı giriş toplamı silmez", async () => {
    const store = memoryStore();
    const user = await account;
    // Her yanlis ayri adresten: adres sayaci hic dolmaz.
    const wrongFrom = (n: number, minute: number) => checkAttempt(store, key(`198.51.100.${n}`), user, "yanlis", WRONG, at(minute));
    for (let n = 1; n <= 30; n++) expect(await wrongFrom(n, 1)).toEqual(WRONG);
    expect(await checkAttempt(store, key("203.0.113.9"), user, "dogru-sifre", WRONG, at(2))).toEqual({ ok: true, account: user });
    for (let n = 31; n <= 49; n++) expect(await wrongFrom(n, 3)).toEqual(WRONG);
    expect(await wrongFrom(50, 3)).toEqual(LOCKED);
    // Kilit hesabin kendisinde: yeni adresten dogru sifreyle de girilmez; 15 dakika sonra acilir.
    expect(await checkAttempt(store, key("203.0.113.9"), user, "dogru-sifre", WRONG, at(17))).toEqual(LOCKED);
    expect(await checkAttempt(store, key("203.0.113.9"), user, "dogru-sifre", WRONG, at(18))).toEqual({ ok: true, account: user });
    // Baska hesap etkilenmez.
    expect(await checkAttempt(store, key("198.51.100.1", "baska@ornek.com"), user, "dogru-sifre", WRONG, at(4))).toEqual({ ok: true, account: user });
  });

  it("hesap başına üst sınır olmayan hesapta da aynı: 49 kez tek mesaj, 50. yanlışta aynı kilit", async () => {
    const store = memoryStore();
    const user = await account;
    const answers = async (found: typeof user | undefined, login: string) => {
      const seen = [];
      for (let n = 1; n <= 51; n++) seen.push(await checkAttempt(store, key(`198.51.100.${n}`, login), found, "yanlis", WRONG, at(1)));
      return seen;
    };
    const existing = await answers(user, "uye@ornek.com");
    expect(existing).toEqual([...Array.from({ length: 49 }, () => WRONG), LOCKED, LOCKED]);
    expect(await answers(undefined, "yok@ornek.com")).toEqual(existing);
  });

  it("olmayan hesapta da aynı yanıtlar: 9 kez tek mesaj, 10. yanlışta aynı kilit", async () => {
    const store = memoryStore();
    const user = await account;
    const answers = async (found: typeof user | undefined, login: string) => {
      const seen = [];
      for (let i = 0; i < 11; i++) seen.push(await checkAttempt(store, key("203.0.113.1", login), found, "yanlis", WRONG, at(i)));
      return seen;
    };
    const existing = await answers(user, "uye@ornek.com");
    expect(existing).toEqual([...Array.from({ length: 9 }, () => WRONG), LOCKED, LOCKED]);
    expect(await answers(undefined, "yok@ornek.com")).toEqual(existing);
  });

  it("sayacın anahtarı: giriş, e-posta (boşluksuz, küçük harf) ve adres; adres bilinmiyorsa tek boş adres", () => {
    expect(attemptKey({ scope: "admin", login: " Yonetici@Ornek.COM ", ip: "203.0.113.1" })).toEqual({
      scope: "admin",
      login: "yonetici@ornek.com",
      ip: "203.0.113.1",
    });
    expect(attemptKey({ scope: "service", login: "Ostim" })).toEqual({ scope: "service", login: "ostim", ip: "" });
  });
});
