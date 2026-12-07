import type { NextRequest } from "next/server";
import { readServiceSession } from "@zenweld/auth/server";
import { decideInvoiceCheck } from "@zenweld/db";
import { database, usesDatabase } from "@/lib/server/db";
import { readJsonObject } from "@/lib/server/mail";
import { SERVICE_SESSION_COOKIE, clientInfo, json, notFound, sameOrigin } from "@/lib/server/session-cookie";

/**
 * FATURA KONTROL KARARI, MERKEZ SERVIS (veritabani modu; adim 2.3; KARARLAR
 * K-133, K-142)
 *
 *   POST /api/teknik-servis/fatura-kontrol  {id, updatedAt, decision, note}
 *
 * Yalnizca merkez servis hesabi karar verir; yetkili servis vermez (tamirin
 * garantili sayilmasi onun gelirini etkiler). Kural ve islem kaydi:
 * packages/db › invoice-check.ts (yonetici paneliyle ayni).
 */

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!usesDatabase()) return notFound();
  if (!sameOrigin(request)) return json({ ok: false, error: "İzin verilmeyen istek." }, 403);
  const session = await readServiceSession(database(), request.cookies.get(SERVICE_SESSION_COOKIE)?.value);
  if (!session) return json({ ok: false, error: "Oturumunuz sona erdi. Lütfen yeniden giriş yapın." }, 401);
  if (session.account.kind !== "center") return json({ ok: false, error: "Fatura Kontrol kararını yalnızca merkez servis verir." }, 403);
  // Govde nesne degilse (dizi, null, sayi) 400 (kod incelemesi 2.7).
  const body = await readJsonObject(request);
  if (!body) return json({ ok: false, error: "Geçersiz istek." }, 400);
  const by = `Merkez servis · ${session.account.contactName}`;
  const actor = { id: session.account.id, name: by, ip: clientInfo(request).ip };
  const result = await database().transaction((tx) => decideInvoiceCheck(tx, actor, by, body, new Date()));
  return result.ok ? json(result) : json({ ok: false, error: result.error }, result.status);
}
