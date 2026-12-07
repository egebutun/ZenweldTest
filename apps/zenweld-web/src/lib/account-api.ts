import { callAuthApi } from "@zenweld/auth";
import { tr } from "@zenweld/i18n";

/**
 * Uyenin sunucudaki hesap uclarina istek (veritabani modu; /api/uyelik).
 * Basarisizsa sunucunun mesaji ve yanitin durum kodu (status), ulasilamazsa
 * genel mesaj doner. Istegi @zenweld/auth › callAuthApi atar (tek yol).
 */
export async function accountRequest<T extends object>(
  api: string,
  action: string,
  body?: unknown,
): Promise<({ ok: true } & T) | { ok: false; error: string; status?: number }> {
  const answer = await callAuthApi<T>(api, action, body);
  return answer.ok ? ({ ...answer, ok: true } as { ok: true } & T) : { ok: false, error: answer.error ?? tr.auth.errors.failed, status: answer.status };
}
