import { tr } from "@zenweld/i18n";
import { fill } from "@zenweld/utils";

/**
 * UYELIK KURALLARI (IS-KURALLARI › 16; KARARLAR K-94)
 *
 * Tarayicida ve sunucuda ayni kurallar ve ayni mesajlar kullanilir.
 */

/**
 * Bir hesaba ayni adresten (IP) 15 dakikada 10 yanlis denemeden sonra o
 * adresten 15 dakika giris yok (K-94; sayac: server/credentials.ts).
 */
export const LOGIN_LIMIT = { attempts: 10, windowMs: 15 * 60_000, lockMs: 15 * 60_000 };

/**
 * Hesap basina ust sinir (KARARLAR K-183): bir hesaba butun adreslerden 15
 * dakikada toplam 50 yanlis denemede hesap herkese (sahibine de) 15 dakika
 * kapanir. Cok sayida adresten deneyen de sinirsiz tahmin yapamaz.
 */
export const ACCOUNT_LOGIN_LIMIT = { attempts: 50, windowMs: 15 * 60_000, lockMs: 15 * 60_000 };

export type LoginLimit = typeof LOGIN_LIMIT;

/** Uyelik mesajlari; sure gibi sayilar kuraldan doldurulur (metin kuralla birlikte degisir). */
export const AUTH_ERRORS = {
  ...tr.auth.errors,
  tooManyAttempts: fill(tr.auth.errors.tooManyAttempts, { minutes: LOGIN_LIMIT.lockMs / 60_000 }),
};

/** Teknik servis paneli girisinin kendi mesajlari; digerleri uyelikle ortaktir. */
export const SERVICE_AUTH_ERRORS = tr.servicePanel.errors;

/** Yeni sifrede en az karakter (K-94). Var olan sifreler etkilenmez. */
export const PASSWORD_MIN_LENGTH = 8;

/** Sifre alaninin altindaki not ("En az 8 karakter"). */
export const PASSWORD_HINT = fill(tr.auth.passwordHint, { min: PASSWORD_MIN_LENGTH });

/** Yeni sifre kurala uymuyorsa nedeni; uyuyorsa null. */
export function passwordProblem(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return fill(AUTH_ERRORS.passwordTooShort, { min: PASSWORD_MIN_LENGTH });
  }
  return null;
}

/** Uye basina en fazla adres ve favori (KARARLAR K-96). */
export const ACCOUNT_LIMITS = { addresses: 20, favourites: 500 };

/* ------------------------- Yanlis sifre siniri ------------------------- */

export interface LoginAttempts {
  failedCount: number;
  /** Sayilan ilk yanlis denemenin ani */
  failedSince: Date | null;
  lockedUntil: Date | null;
}

export const NO_FAILED_LOGINS: LoginAttempts = { failedCount: 0, failedSince: null, lockedUntil: null };

export const isLoginLocked = (state: LoginAttempts, now: Date) => Boolean(state.lockedUntil && state.lockedUntil > now);

/**
 * Yanlis denemeden sonraki durum (hesap + adres basina bir sayac). 15
 * dakikalik pencere ilk yanlis denemeyle baslar; pencere icinde 10. yanlis
 * denemede 15 dakika kilitlenir ve sayac sifirlanir. Pencere gecmisse sayac
 * bastan baslar.
 */
export function afterFailedLogin(state: LoginAttempts, now: Date, limit: LoginLimit = LOGIN_LIMIT): LoginAttempts {
  const inWindow = state.failedSince !== null && now.getTime() - state.failedSince.getTime() < limit.windowMs;
  const failedCount = inWindow ? state.failedCount + 1 : 1;
  if (failedCount >= limit.attempts) {
    return { failedCount: 0, failedSince: null, lockedUntil: new Date(now.getTime() + limit.lockMs) };
  }
  return { failedCount, failedSince: inWindow ? state.failedSince : now, lockedUntil: null };
}
