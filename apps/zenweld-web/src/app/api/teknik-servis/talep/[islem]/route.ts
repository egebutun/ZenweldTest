import { after, type NextRequest } from "next/server";
import { readServiceSession } from "@zenweld/auth/server";
import {
  addServiceCharge,
  addServicePart,
  closeServiceUnrepaired,
  createServiceWalkIn,
  decideServiceApprovalForCustomer,
  removeServiceCharge,
  removeServicePart,
  saveServiceWork,
  sendServiceApproval,
  serviceRequestAct,
} from "@zenweld/db";
import { getDatabaseCatalog } from "@/lib/server/catalog";
import { database, usesDatabase } from "@/lib/server/db";
import { notifyCustomerDone, notifyCustomerPrice, notifyServiceAssigned } from "@/lib/server/service-mail";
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
 *   POST /api/teknik-servis/talep/onaya-gonder     garanti disi isin listesi musteriye onaya {id} (5.2; K-153)
 *   POST /api/teknik-servis/talep/musteri-karari   musteri adina karar {id, approvalId, decision, channel: phone | in-person}
 *   POST /api/teknik-servis/talep/onarmadan-kapat  ucreti reddedilen is onarilmadan kapanir {id}
 *
 * Servis oturumu gerekir (401); servis yalnizca kendisine atanmis talepte
 * islem yapar. Reddedilen talep sirada sonraki noktaya, devredilen talep
 * merkez servise atanir; atanan noktaya "yeni talebiniz var" e-postasi
 * gider. Liste onaya gidince ve is tamamlaninca musteriye e-posta gider
 * (5.3). Kurallar: packages/db › service-flow.ts, spare-parts.ts,
 * service-work.ts, service-approval.ts.
 */

export const runtime = "nodejs";

type Context = { params: Promise<{ islem: string }> };

export async function POST(request: NextRequest, context: Context) {
  const { islem } = await context.params;
  if (!usesDatabase() || !["islem", "yeni", "parca", "parca-sil", "is-kaydi", "ucret", "ucret-sil", "onaya-gonder", "musteri-karari", "onarmadan-kapat"].includes(islem)) return notFound();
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

  const RECORD_ACTIONS = {
    parca: addServicePart,
    "parca-sil": removeServicePart,
    "is-kaydi": saveServiceWork,
    ucret: addServiceCharge,
    "ucret-sil": removeServiceCharge,
    "onaya-gonder": sendServiceApproval,
    "musteri-karari": decideServiceApprovalForCustomer,
    "onarmadan-kapat": closeServiceUnrepaired,
  };
  if (Object.hasOwn(RECORD_ACTIONS, islem)) {
    const run = RECORD_ACTIONS[islem as keyof typeof RECORD_ACTIONS];
    const result = await db.transaction((tx) => run(tx, session.account, body, at, clientInfo(request).ip));
    if (!result.ok) return json({ ok: false, error: result.error }, result.status);
    // Liste onaya gidince musteriye "ucret onayinizi bekliyor" (5.3; K-153).
    if (islem === "onaya-gonder") {
      const saved = result.request;
      after(() => notifyCustomerPrice(saved));
    }
    return json({ ok: true });
  }

  const result = await db.transaction((tx) => serviceRequestAct(tx, session.account, body, at, clientInfo(request).ip));
  if (!result.ok) return json({ ok: false, error: result.error }, result.status);
  const { request: saved, assigned } = result;
  if (assigned) after(() => notifyServiceAssigned(saved, assigned));
  // Is tamamlaninca musteriye bilgi (5.3).
  if (body.action === "status" && saved.status === "done") after(() => notifyCustomerDone(saved));
  return json({ ok: true, status: saved.status });
}
