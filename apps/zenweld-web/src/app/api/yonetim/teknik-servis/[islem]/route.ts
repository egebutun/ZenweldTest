import type { NextRequest } from "next/server";
import { serviceAccountPassword } from "@zenweld/auth/server";
import {
  adminDeleteSchematic,
  adminDeleteServiceAccount,
  adminDeleteServiceOperation,
  adminDeleteServiceTechnician,
  adminImportSchematicNumbers,
  adminImportSpareParts,
  adminSaveInstallationPrice,
  adminSaveKmPrice,
  adminSaveSchematic,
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
 *   POST /api/yonetim/teknik-servis/sema           patlak sema {productId, title, imageUrl?, parts} (+ id, updatedAt; K-151)
 *   POST /api/yonetim/teknik-servis/sema-sil       {id, updatedAt}
 *   POST /api/yonetim/teknik-servis/sema-yukle     sema numaralari (Excel'den okunan satirlar; K-151)
 *
 * Kurallar: packages/db/src/admin-service.ts, admin-prices.ts,
 * spare-parts.ts, admin-schematics.ts. Sema gorseli once /api/yonetim/dosya
 * ile depoya yuklenir; semaya adresi yazilir. Seri numaralari panelden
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
  // Patlak semalar (K-151; packages/db/src/admin-schematics.ts)
  sema: adminSaveSchematic,
  "sema-sil": adminDeleteSchematic,
  "sema-yukle": adminImportSchematicNumbers,
};

type Context = { params: Promise<{ islem: string }> };

export async function POST(request: NextRequest, context: Context) {
  return runPanelAction(request, ACTIONS, (await context.params).islem);
}
