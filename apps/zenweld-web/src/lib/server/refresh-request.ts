import { checkBearer } from "./bearer";
import { CACHE_KINDS, type CacheKind } from "./tags";

/**
 * YENILEME UCUNUN ISTEK DENETIMI (app/api/yenile)
 *
 * - Ortam degiskeni REVALIDATE_SECRET tanimli degilse ya da 32 karakterden
 *   kisaysa uc kapalidir (404; bearer.ts).
 * - Istek "Authorization: Bearer <anahtar>" basligini tasimalidir; anahtar
 *   sabit surede karsilastirilir (401).
 * - Govde istege bagli: {"kayitlar": ["katalog", "icerik"]}. Bossa butun
 *   turler yenilenir; bilinmeyen tur 400. Govde yalnizca anahtar dogruysa
 *   okunur (anahtarsiz istek govdeyi okutamaz; diger zamanlanmis is
 *   uclarindaki gibi).
 *
 * Next'e bagli degildir; birim testi tests/unit/yenileme.test.ts.
 */
type RefreshRequest =
  | { ok: true; kinds: CacheKind[] }
  | { ok: false; status: 400 | 401 | 404; error: string };

export async function parseRefreshRequest({
  secret,
  authorization,
  readBody,
}: {
  secret: string | undefined;
  authorization: string | null;
  /** Govdeyi okur; okunamazsa undefined. */
  readBody: () => Promise<unknown>;
}): Promise<RefreshRequest> {
  const allowed = checkBearer(secret, authorization);
  if (!allowed.ok) return allowed;
  const body = await readBody();
  const requested = body && typeof body === "object" && "kayitlar" in body ? (body as { kayitlar: unknown }).kayitlar : undefined;
  if (requested === undefined || (Array.isArray(requested) && requested.length === 0)) {
    return { ok: true, kinds: [...CACHE_KINDS] };
  }
  if (!Array.isArray(requested) || !requested.every((k) => (CACHE_KINDS as string[]).includes(k))) {
    return { ok: false, status: 400, error: "bilinmeyen-kayit-turu" };
  }
  return { ok: true, kinds: [...new Set(requested as CacheKind[])] };
}
