import type { NextRequest } from "next/server";
import { serviceAccountPassword } from "@zenweld/auth/server";
import {
  adminDeleteSerial,
  adminDeleteServiceAccount,
  adminDeleteServiceTechnician,
  adminImportSerials,
  adminRematchSerials,
  adminSaveSerial,
  adminSaveServiceAccount,
  adminSaveServiceTechnician,
} from "@zenweld/db";
import { runPanelAction, type PanelAction } from "@/lib/server/admin";

/**
 * PANEL › TEKNIK SERVIS (veritabani modu; KARARLAR K-131, K-132)
 *
 *   POST /api/yonetim/teknik-servis/hesap          hesap formu (+ id, updatedAt duzenlemede;
 *                                                  password yeni hesapta zorunlu)
 *   POST /api/yonetim/teknik-servis/hesap-sil      {id, updatedAt}
 *   POST /api/yonetim/teknik-servis/teknisyen      {dealerId?, name, active} (+ id, updatedAt)
 *   POST /api/yonetim/teknik-servis/teknisyen-sil  {id, updatedAt}
 *   POST /api/yonetim/teknik-servis/seri           seri numarasi formu (+ id, updatedAt duzenlemede)
 *   POST /api/yonetim/teknik-servis/seri-sil       {id, updatedAt} (yalnizca panelden eklenen kayit)
 *   POST /api/yonetim/teknik-servis/seri-dosya     {text, fileName}: seri numarasi dosyasi
 *   POST /api/yonetim/teknik-servis/seri-esle      {}: eksik eslesmeleri tamamlar
 *
 * Kurallar: packages/db/src/admin-service.ts ve serials.ts. Sifre
 * uyelikteki kuralla denetlenir ve sunucuda ozetlenir (packages/auth).
 */

export const runtime = "nodejs";

const ACTIONS: Record<string, PanelAction> = {
  hesap: (db, actor, input, at) => adminSaveServiceAccount(db, actor, input, at, serviceAccountPassword),
  "hesap-sil": adminDeleteServiceAccount,
  teknisyen: adminSaveServiceTechnician,
  "teknisyen-sil": adminDeleteServiceTechnician,
  seri: adminSaveSerial,
  "seri-sil": adminDeleteSerial,
  "seri-dosya": adminImportSerials,
  "seri-esle": adminRematchSerials,
};

type Context = { params: Promise<{ islem: string }> };

export async function POST(request: NextRequest, context: Context) {
  return runPanelAction(request, ACTIONS, (await context.params).islem);
}
