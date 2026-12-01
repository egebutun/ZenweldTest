import type { NextRequest } from "next/server";
import { serviceAccountPassword } from "@zenweld/auth/server";
import { adminDeleteServiceAccount, adminDeleteServiceTechnician, adminSaveServiceAccount, adminSaveServiceTechnician } from "@zenweld/db";
import { runPanelAction, type PanelAction } from "@/lib/server/admin";

/**
 * PANEL › TEKNIK SERVIS (veritabani modu; KARARLAR K-131)
 *
 *   POST /api/yonetim/teknik-servis/hesap          hesap formu (+ id, updatedAt duzenlemede;
 *                                                  password yeni hesapta zorunlu)
 *   POST /api/yonetim/teknik-servis/hesap-sil      {id, updatedAt}
 *   POST /api/yonetim/teknik-servis/teknisyen      {dealerId?, name, active} (+ id, updatedAt)
 *   POST /api/yonetim/teknik-servis/teknisyen-sil  {id, updatedAt}
 *
 * Kurallar: packages/db/src/admin-service.ts. Seri numaralari panelden
 * degistirilmez (yalnizca SAP okumasi yazar; K-132). Sifre
 * uyelikteki kuralla denetlenir ve sunucuda ozetlenir (packages/auth).
 */

export const runtime = "nodejs";

const ACTIONS: Record<string, PanelAction> = {
  hesap: (db, actor, input, at) => adminSaveServiceAccount(db, actor, input, at, serviceAccountPassword),
  "hesap-sil": adminDeleteServiceAccount,
  teknisyen: adminSaveServiceTechnician,
  "teknisyen-sil": adminDeleteServiceTechnician,
};

type Context = { params: Promise<{ islem: string }> };

export async function POST(request: NextRequest, context: Context) {
  return runPanelAction(request, ACTIONS, (await context.params).islem);
}
