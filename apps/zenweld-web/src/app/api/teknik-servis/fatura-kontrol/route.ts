import type { NextRequest } from "next/server";
import { tr } from "@zenweld/i18n";
import { decideInvoiceCheck } from "@zenweld/db";
import { database, usesDatabase } from "@/lib/server/db";
import { serviceWriter } from "@/lib/server/service-session";
import { clientInfo, json, notFound, readJsonObject } from "@/lib/server/session-cookie";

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
  const session = await serviceWriter(request, database());
  if (session instanceof Response) return session;
  if (session.account.kind !== "center") return json({ ok: false, error: tr.servicePanel.invoiceCheck.centerOnlyDecision }, 403);
  // Govde nesne degilse (dizi, null, sayi) 400 (kod incelemesi 2.7).
  const body = await readJsonObject(request);
  if (!body) return json({ ok: false, error: tr.panel.invalidRequest }, 400);
  const by = `Merkez servis · ${session.account.contactName}`;
  const actor = { id: session.account.id, name: by, ip: clientInfo(request).ip };
  const result = await database().transaction((tx) => decideInvoiceCheck(tx, actor, by, body, new Date()));
  return result.ok ? json(result) : json({ ok: false, error: result.error }, result.status);
}
