import type { NextRequest } from "next/server";
import { readServiceSession } from "@zenweld/auth/server";
import { tr } from "@zenweld/i18n";
import type { database } from "./db";
import { SERVICE_SESSION_COOKIE, json, sameOrigin } from "./session-cookie";

type ServiceSession = NonNullable<Awaited<ReturnType<typeof readServiceSession>>>;

/**
 * Teknik servis panelinin yazma ucunun kapisi (talep islemleri, Fatura
 * Kontrol karari): baska siteden gelen istek 403 (diger uclarla ayni
 * yanit), gecerli servis oturumu yoksa 401; gecerse oturum.
 */
export async function serviceWriter(request: NextRequest, db: ReturnType<typeof database>): Promise<ServiceSession | Response> {
  if (!sameOrigin(request)) return json({ ok: false, error: "baska-site" }, 403);
  const session = await readServiceSession(db, request.cookies.get(SERVICE_SESSION_COOKIE)?.value);
  return session ?? json({ ok: false, error: tr.servicePanel.sessionEnded }, 401);
}
