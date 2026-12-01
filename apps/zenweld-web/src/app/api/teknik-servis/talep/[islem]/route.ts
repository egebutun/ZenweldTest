import { after, type NextRequest } from "next/server";
import { readServiceSession } from "@zenweld/auth/server";
import { addServiceCharge, addServicePart, createServiceWalkIn, removeServiceCharge, removeServicePart, saveServiceWork, serviceRequestAct } from "@zenweld/db";
import { getDatabaseCatalog } from "@/lib/server/catalog";
import { database, usesDatabase } from "@/lib/server/db";
import { notifyServiceAssigned } from "@/lib/server/service-mail";
import { SERVICE_SESSION_COOKIE, clientInfo, json, notFound, sameOrigin } from "@/lib/server/session-cookie";

/**
 * TEKNIK SERVIS PANELI › TALEPLER (veritabani modu; 3. asama; KARARLAR K-134)
 *
 *   POST /api/teknik-servis/talep/islem  {id, action: accept | reject | status | cancel | transfer, status?, note?}
 *   POST /api/teknik-servis/talep/yeni   elden getirilen makine icin kayit (servis talebi formunun alanlari)
 *   POST /api/teknik-servis/talep/parca      maliyet listesine parca {id, partId, quantity, reason, note} (K-140)
 *   POST /api/teknik-servis/talep/parca-sil  maliyet listesinden satir {id, lineId}
 *   POST /api/teknik-servis/talep/is-kaydi   is kaydi {id, technician, finding, laborMinutes?, coverage?} (5.1; K-153)
 *   POST /api/teknik-servis/talep/ucret      ucret satiri {id, kind: operation | installation | travel, operationId?, quantity?, km?}
 *   POST /api/teknik-servis/talep/ucret-sil  ucret satiri silme {id, lineId}
 *
 * Servis oturumu gerekir (401); servis yalnizca kendisine atanmis talepte
 * islem yapar. Reddedilen talep sirada sonraki noktaya, devredilen talep
 * merkez servise atanir; atanan noktaya "yeni talebiniz var" e-postasi
 * gider. Kurallar: packages/db › service-flow.ts, spare-parts.ts,
 * service-work.ts.
 */

export const runtime = "nodejs";

type Context = { params: Promise<{ islem: string }> };

export async function POST(request: NextRequest, context: Context) {
  const { islem } = await context.params;
  if (!usesDatabase() || !["islem", "yeni", "parca", "parca-sil", "is-kaydi", "ucret", "ucret-sil"].includes(islem)) return notFound();
  if (!sameOrigin(request)) return json({ ok: false, error: "İzin verilmeyen istek." }, 403);
  const db = database();
  const session = await readServiceSession(db, request.cookies.get(SERVICE_SESSION_COOKIE)?.value);
  if (!session) return json({ ok: false, error: "Oturumunuz sona erdi. Lütfen yeniden giriş yapın." }, 401);
  const body = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const at = new Date();

  if (islem === "yeni") {
    const catalog = await getDatabaseCatalog();
    if (!catalog) return notFound();
    const result = await db.transaction((tx) => createServiceWalkIn(tx, session.account, body, at, catalog));
    return result.ok ? json({ ok: true, id: result.request.id, code: result.request.code }) : json({ ok: false, error: result.error }, result.status);
  }

  if (islem === "parca" || islem === "parca-sil" || islem === "is-kaydi" || islem === "ucret" || islem === "ucret-sil") {
    const run = { parca: addServicePart, "parca-sil": removeServicePart, "is-kaydi": saveServiceWork, ucret: addServiceCharge, "ucret-sil": removeServiceCharge }[islem];
    const result = await db.transaction((tx) => run(tx, session.account, body, at, clientInfo(request).ip));
    return result.ok ? json({ ok: true }) : json({ ok: false, error: result.error }, result.status);
  }

  const result = await db.transaction((tx) => serviceRequestAct(tx, session.account, body, at, clientInfo(request).ip));
  if (!result.ok) return json({ ok: false, error: result.error }, result.status);
  const { request: saved, assigned } = result;
  if (assigned) after(() => notifyServiceAssigned(saved, assigned));
  return json({ ok: true, status: saved.status });
}
