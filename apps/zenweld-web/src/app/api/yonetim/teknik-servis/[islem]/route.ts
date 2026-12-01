import type { NextRequest } from "next/server";
import { serviceAccountPassword } from "@zenweld/auth/server";
import {
  adminDeleteServiceAccount,
  adminDeleteServiceOperation,
  adminDeleteServiceTechnician,
  adminImportSpareParts,
  adminSaveInstallationPrice,
  adminSaveKmPrice,
  adminSaveServiceAccount,
  adminSaveServiceOperation,
  adminSaveServiceTechnician,
} from "@zenweld/db";
import { runPanelAction, type PanelAction } from "@/lib/server/admin";

/**
 * PANEL › TEKNIK SERVIS (veritabani modu; KARARLAR K-131)
 *
 *   POST /api/yonetim/teknik-servis/hesap          hesap formu (+ id, updatedAt duzenlemede;
 *                                                  password yeni hesapta zorunlu)
 *   POST /api/yonetim/teknik-servis/hesap-sil      {id, updatedAt}
 *   POST /api/yonetim/teknik-servis/teknisyen      {dealerId?, name, active} (+ id, updatedAt)
 *   POST /api/yonetim/teknik-servis/teknisyen-sil  {id, updatedAt}
 *   POST /api/yonetim/teknik-servis/islem          iscilik islemi {name, customerPrice, servicePay, active} (+ id, updatedAt)
 *   POST /api/yonetim/teknik-servis/islem-sil      {id, updatedAt}
 *   POST /api/yonetim/teknik-servis/kurulum        {productId, customerPrice, servicePay} (+ updatedAt)
 *   POST /api/yonetim/teknik-servis/km             {price} (+ updatedAt)
 *   POST /api/yonetim/teknik-servis/parca-yukle    yedek parca listesi (Excel'den okunan satirlar; K-147)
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
  // Fiyat listeleri (K-146, K-150; packages/db/src/admin-prices.ts)
  islem: adminSaveServiceOperation,
  "islem-sil": adminDeleteServiceOperation,
  kurulum: adminSaveInstallationPrice,
  km: adminSaveKmPrice,
  "parca-yukle": adminImportSpareParts,
};

type Context = { params: Promise<{ islem: string }> };

export async function POST(request: NextRequest, context: Context) {
  return runPanelAction(request, ACTIONS, (await context.params).islem);
}
