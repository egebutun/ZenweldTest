import { after, type NextRequest } from "next/server";
import type { ServiceRequest } from "@zenweld/data";
import {
  adminDeleteQuote,
  adminDeleteReview,
  adminDecideInvoice,
  adminDeleteWarranty,
  adminSaveDealerApplication,
  adminSaveQuote,
  adminSaveSupportMessage,
  adminSaveWarranty,
  adminSetReviewApproved,
  adminSetReviewFeatured,
  adminServiceRequestAct,
} from "@zenweld/db";
import { runPanelAction } from "@/lib/server/admin";
import { refreshSite } from "@/lib/server/refresh";
import { notifyCustomerDone, notifyServiceAssigned } from "@/lib/server/service-mail";

/**
 * PANEL › TALEPLER (veritabani modu; Asama 5, 2. alan; KARARLAR K-99, K-100)
 *
 *   POST /api/yonetim/talepler/teklif          {id, updatedAt, status? | assignedTo? | adminNote?}
 *   POST /api/yonetim/talepler/teklif-sil      {id, updatedAt}
 *   POST /api/yonetim/talepler/servis          {id, updatedAt, action: assign | status, point?, status?, note?}
 *                                              ya da {id, updatedAt, adminNote}: servis kaydi (K-134)
 *   POST /api/yonetim/talepler/garanti         {id, updatedAt, expiresAt? | extended?}
 *   POST /api/yonetim/talepler/garanti-sil     {id, updatedAt}
 *   POST /api/yonetim/talepler/fatura-karar    {id, updatedAt, decision, note}: Fatura Kontrol (K-142)
 *   POST /api/yonetim/talepler/yorum-onay      {id, updatedAt, approved}
 *   POST /api/yonetim/talepler/yorum-anasayfa  {id, updatedAt, featured}
 *   POST /api/yonetim/talepler/yorum-sil       {id, updatedAt}
 *   POST /api/yonetim/talepler/basvuru         {id, updatedAt, status, adminNote}
 *   POST /api/yonetim/talepler/mesaj           {id, updatedAt, status, adminNote}
 *
 * Kurallar: packages/db/src/admin-requests.ts. Yorum degisince sitenin
 * yorum onbellegi hemen yenilenir (urun sayfasi ve anasayfa seridi).
 */

export const runtime = "nodejs";

const ACTIONS = {
  teklif: adminSaveQuote,
  "teklif-sil": adminDeleteQuote,
  servis: adminServiceRequestAct,
  garanti: adminSaveWarranty,
  "garanti-sil": adminDeleteWarranty,
  "fatura-karar": adminDecideInvoice,
  "yorum-onay": adminSetReviewApproved,
  "yorum-anasayfa": adminSetReviewFeatured,
  "yorum-sil": adminDeleteReview,
  basvuru: adminSaveDealerApplication,
  mesaj: adminSaveSupportMessage,
};

type Context = { params: Promise<{ islem: string }> };

export async function POST(request: NextRequest, context: Context) {
  return runPanelAction(request, ACTIONS, (await context.params).islem, (name, result) => {
    if (name.startsWith("yorum-")) refreshSite(["yorumlar"]);
    // Yonetici talebi bir noktaya atadiysa servise "yeni talebiniz var" (K-134).
    const { request: saved, assigned, completed } = result as { request?: ServiceRequest; assigned?: { name: string; emails: string[] }; completed?: boolean };
    if (name === "servis" && saved && assigned) after(() => notifyServiceAssigned(saved, assigned));
    // Yonetici talebi tamamladiysa musteriye bilgi (5.3).
    if (name === "servis" && saved && completed) after(() => notifyCustomerDone(saved));
  });
}
