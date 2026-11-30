"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  canServiceAccountSignIn,
  normalizeUsername,
  serviceSessionAccount,
  type ServiceSessionAccount,
} from "@zenweld/data";
import { getSnapshot, saveServiceAccount, useDatabase } from "@zenweld/store";
import { demoHash, verifyPassword } from "./hash";
import { AUTH_ERRORS, SERVICE_AUTH_ERRORS, passwordProblem } from "./rules";

/**
 * TEKNIK SERVIS PANELI OTURUMU (KARARLAR K-131; IS-KURALLARI › 28)
 *
 * Teknik servis paneli (/teknik-servis) site uyeliginden ve yonetim
 * panelinden ayri bir oturum kullanir: servis hesaplari ayri kayitlardir,
 * kullanici adiyla girilir.
 *
 * api: veritabani modunda islemler sunucudaki uclara gider
 * (/api/teknik-servis/oturum); oturum yalnizca sunucunun okuyabildigi
 * cerezdedir. Yoksa demo: hesaplar ve oturum tarayicidadir; gercek
 * guvenlik degildir.
 */

/** Demo modunda servis oturumu, tarayicida. */
const SESSION_KEY = "zenweld.service.session.v1";

export interface ServiceAuthResult {
  ok: boolean;
  error?: string;
}

interface ServiceAuthValue {
  account: ServiceSessionAccount | null;
  /** Oturum okundu mu (ilk cizimde false) */
  ready: boolean;
  login: (username: string, password: string) => Promise<ServiceAuthResult>;
  logout: () => Promise<void>;
  /** Giris yapmis hesabin sifresi: mevcut sifre dogru olmali. */
  changePassword: (current: string, next: string) => Promise<ServiceAuthResult>;
  /** Sifirlama baglantisi ister; hesap olsa da olmasa da ayni sonuc. */
  requestPasswordReset: (username: string) => Promise<ServiceAuthResult>;
  /** E-postadaki baglantinin anahtariyla yeni sifre. */
  resetPassword: (token: string, password: string) => Promise<ServiceAuthResult>;
}

const ServiceAuthContext = createContext<ServiceAuthValue | null>(null);

export function ServiceAuthProvider({ children, api }: { children: ReactNode; api?: string }) {
  return api ? <ServerServiceAuth api={api}>{children}</ServerServiceAuth> : <BrowserServiceAuth>{children}</BrowserServiceAuth>;
}

/* ------------------------------------------------------------------ */
/* Sunucu (veritabani modu)                                            */
/* ------------------------------------------------------------------ */

interface ApiAnswer {
  ok: boolean;
  account?: ServiceSessionAccount | null;
  error?: string;
}

async function call(api: string, action: string, body?: unknown): Promise<ApiAnswer> {
  try {
    const response = await fetch(`${api}/${action}`, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
    const answer = (await response.json().catch(() => ({}))) as ApiAnswer;
    return response.ok ? { ...answer, ok: true } : { ok: false, error: answer.error ?? AUTH_ERRORS.failed };
  } catch {
    return { ok: false, error: AUTH_ERRORS.unreachable };
  }
}

function ServerServiceAuth({ children, api }: { children: ReactNode; api: string }) {
  const [account, setAccount] = useState<ServiceSessionAccount | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    void call(api, "ben").then((answer) => {
      if (!active) return;
      setAccount(answer.ok ? (answer.account ?? null) : null);
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, [api]);

  const value = useMemo<ServiceAuthValue>(() => {
    const plain = (answer: ApiAnswer): ServiceAuthResult => (answer.ok ? { ok: true } : { ok: false, error: answer.error });
    return {
      account,
      ready,
      login: async (username, password) => {
        const answer = await call(api, "giris", { username, password });
        if (!answer.ok || !answer.account) return { ok: false, error: answer.error ?? AUTH_ERRORS.failed };
        setAccount(answer.account);
        return { ok: true };
      },
      logout: async () => {
        await call(api, "cikis", {});
        setAccount(null);
      },
      changePassword: async (current, next) => plain(await call(api, "sifre", { current, next })),
      requestPasswordReset: async (username) => plain(await call(api, "sifre-unuttum", { username })),
      resetPassword: async (token, password) => {
        const answer = await call(api, "sifre-sifirla", { token, password });
        if (answer.ok) setAccount(null);
        return plain(answer);
      },
    };
  }, [api, account, ready]);

  return <ServiceAuthContext.Provider value={value}>{children}</ServiceAuthContext.Provider>;
}

/* ------------------------------------------------------------------ */
/* Tarayici (demo modu)                                                */
/* ------------------------------------------------------------------ */

function BrowserServiceAuth({ children }: { children: ReactNode }) {
  const db = useDatabase();
  const [accountId, setAccountId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setAccountId(window.localStorage.getItem(SESSION_KEY));
    } catch {
      /* gizli sekme vb. */
    }
    setReady(true);
  }, []);

  // Hesap askiya alinirsa ya da bayisi artik yetkili servis degilse acik oturum da kapanir.
  const account = useMemo(() => {
    const found = accountId ? db.serviceAccounts.find((a) => a.id === accountId) : undefined;
    if (!found) return null;
    const dealer = db.dealers.find((d) => d.id === found.dealerId);
    return canServiceAccountSignIn(found, dealer) ? serviceSessionAccount(found, dealer, db.serviceTechnicians) : null;
  }, [accountId, db.serviceAccounts, db.dealers, db.serviceTechnicians]);

  const remember = useCallback((id: string | null) => {
    try {
      if (id) window.localStorage.setItem(SESSION_KEY, id);
      else window.localStorage.removeItem(SESSION_KEY);
    } catch {
      /* yok say */
    }
    setAccountId(id);
  }, []);

  const login = useCallback<ServiceAuthValue["login"]>(
    async (username, password) => {
      const wanted = normalizeUsername(username);
      const snapshot = getSnapshot();
      const found = snapshot.serviceAccounts.find((a) => a.username === wanted);
      // Hesap yoksa da sifre yanlissa da ayni mesaj.
      if (!found || !verifyPassword(password, found.passwordHash)) return { ok: false, error: SERVICE_AUTH_ERRORS.invalidLogin };
      if (!canServiceAccountSignIn(found, snapshot.dealers.find((d) => d.id === found.dealerId))) {
        return { ok: false, error: SERVICE_AUTH_ERRORS.closed };
      }
      saveServiceAccount({ ...found, lastLoginAt: new Date().toISOString() });
      remember(found.id);
      return { ok: true };
    },
    [remember],
  );

  const logout = useCallback(async () => remember(null), [remember]);

  const changePassword = useCallback<ServiceAuthValue["changePassword"]>(
    async (current, next) => {
      const stored = accountId ? getSnapshot().serviceAccounts.find((a) => a.id === accountId) : undefined;
      if (!stored || !account) return { ok: false, error: AUTH_ERRORS.sessionEnded };
      if (!verifyPassword(current, stored.passwordHash)) return { ok: false, error: AUTH_ERRORS.wrongCurrentPassword };
      const problem = passwordProblem(next);
      if (problem) return { ok: false, error: problem };
      return saveServiceAccount({ ...stored, passwordHash: demoHash(next) }) ? { ok: true } : { ok: false, error: AUTH_ERRORS.failed };
    },
    [accountId, account],
  );

  // Demo modunda e-posta gonderilmez; sifirlama baglantisi yoktur.
  const requestPasswordReset = useCallback<ServiceAuthValue["requestPasswordReset"]>(async () => ({ ok: true }), []);
  const resetPassword = useCallback<ServiceAuthValue["resetPassword"]>(
    async () => ({ ok: false, error: AUTH_ERRORS.resetLinkInvalid }),
    [],
  );

  const value = useMemo(
    () => ({ account, ready, login, logout, changePassword, requestPasswordReset, resetPassword }),
    [account, ready, login, logout, changePassword, requestPasswordReset, resetPassword],
  );

  return <ServiceAuthContext.Provider value={value}>{children}</ServiceAuthContext.Provider>;
}

export function useServiceAuth(): ServiceAuthValue {
  const ctx = useContext(ServiceAuthContext);
  if (!ctx) throw new Error("useServiceAuth, ServiceAuthProvider içinde kullanılmalıdır.");
  return ctx;
}
