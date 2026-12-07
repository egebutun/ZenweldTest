import { NextResponse, type NextRequest } from "next/server";
import type { AccountFailure, ClientInfo, NewSession, SessionScope } from "@zenweld/auth/server";
import { forwardedClientIp } from "./client-ip";

/**
 * OTURUM CEREZI VE ISTEK DENETIMI (site uyeligi /api/uyelik ve panel
 * /api/yonetim/oturum; KARARLAR K-94)
 *
 * - Site, panel ve teknik servis oturumu ayri cerezlerdedir; hepsi yalnizca sunucunun
 *   okuyabildigi cerezlerdir (httpOnly, SameSite=Lax; gercek alan adinda
 *   Secure). Cerezin suresi oturumun bitis anidir.
 * - Baska siteden gelen istek (Origin farkli) reddedilir.
 */

export const SESSION_COOKIES: Record<SessionScope, string> = { site: "zw_oturum", admin: "zw_panel" };
/** Teknik servis panelinin oturumu ayri cerezdedir (KARARLAR K-131). */
export const SERVICE_SESSION_COOKIE = "zw_servis";

export const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
export const failure = (result: AccountFailure) => json({ ok: false, error: result.error }, result.status);
export const notFound = () => json({ ok: false, error: "bulunamadi" }, 404);

/**
 * Istek govdesi (JSON) nesne degilse (bozuk, dizi, sayi, null) null. Butun
 * yazma uclari govdeyi bununla okur (kod incelemesi 2. parca).
 */
export async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Bilgisayardaki adres (http) disinda cerez yalnizca HTTPS ile gider. */
function cookieOptions(request: NextRequest) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: !["localhost", "127.0.0.1", "[::1]"].includes(request.nextUrl.hostname),
    path: "/",
  };
}

/** Oturum cerezi (cookie: SESSION_COOKIES.site / .admin ya da SERVICE_SESSION_COOKIE); suresi oturumun bitisi. */
export function setSessionCookie(
  response: NextResponse,
  request: NextRequest,
  cookie: string,
  session: Pick<NewSession, "token" | "expiresAt">,
) {
  response.cookies.set(cookie, session.token, { ...cookieOptions(request), expires: session.expiresAt });
  return response;
}

/** Oturum cerezini siler (cikis, oturum bitmis ya da sifre degismis). */
export function clearSessionCookie(response: NextResponse, request: NextRequest, cookie: string) {
  response.cookies.set(cookie, "", { ...cookieOptions(request), maxAge: 0 });
  return response;
}

/** Ziyaretcinin adresi (sitenin onundeki sunucunun ekledigi; client-ip.ts) ve tarayicisi. */
export function clientInfo(request: NextRequest): ClientInfo {
  return { ip: forwardedClientIp(request.headers.get("x-forwarded-for")), userAgent: request.headers.get("user-agent") ?? undefined };
}

/** Tarayici istegi baska bir siteden geliyorsa reddedilir. */
export function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}
