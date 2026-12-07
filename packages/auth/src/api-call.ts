import { AUTH_ERRORS } from "./rules";

/**
 * Sunucudaki hesap ve oturum uclarina tarayicidan istek (veritabani modu):
 * site uyeligi (auth-context), teknik servis paneli (service-context) ve
 * uyenin hesap uclari (sitede lib/account-api.ts) ayni yolu kullanir (kod
 * incelemesi 0.5 ve 2. parca). Sunucu hatasinda sunucunun mesaji ve yanitin
 * durum kodu (status), ag hatasinda genel mesaj doner.
 */
export type ApiAnswer<T extends object> = { ok: boolean; error?: string; status?: number } & Partial<T>;

export async function callAuthApi<T extends object>(api: string, action: string, body?: unknown): Promise<ApiAnswer<T>> {
  try {
    const response = await fetch(`${api}/${action}`, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
    const answer = (await response.json().catch(() => ({}))) as ApiAnswer<T>;
    return response.ok ? { ...answer, ok: true } : ({ ok: false, error: answer.error ?? AUTH_ERRORS.failed, status: response.status } as ApiAnswer<T>);
  } catch {
    return { ok: false, error: AUTH_ERRORS.unreachable } as ApiAnswer<T>;
  }
}
