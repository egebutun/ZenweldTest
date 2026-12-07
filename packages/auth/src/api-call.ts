import { AUTH_ERRORS } from "./rules";

/**
 * Oturum uclarina istek (veritabani modu): site uyeligi (auth-context) ve
 * teknik servis paneli (service-context) ayni yolu kullanir (kod incelemesi
 * 0.5). Ag hatasinda ve sunucu hatasinda hata metni doner; istek atmaz.
 */
export type ApiAnswer<T extends object> = { ok: boolean; error?: string } & Partial<T>;

export async function callAuthApi<T extends object>(api: string, action: string, body?: unknown): Promise<ApiAnswer<T>> {
  try {
    const response = await fetch(`${api}/${action}`, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
    const answer = (await response.json().catch(() => ({}))) as ApiAnswer<T>;
    return response.ok ? { ...answer, ok: true } : { ok: false, error: answer.error ?? AUTH_ERRORS.failed } as ApiAnswer<T>;
  } catch {
    return { ok: false, error: AUTH_ERRORS.unreachable } as ApiAnswer<T>;
  }
}
