"use client";

import {
  adminActor,
  featuredReviewLimitText,
  toggledWarrantyExpiry,
  type DealerApplication,
  type InvoiceDecision,
  type ProductReview,
  type Quote,
  type ServiceRequest,
  type ServiceRequestStatus,
  type ServicePoint,
  type SupportMessage,
  type WarrantyRecord,
} from "@zenweld/data";
import {
  decideInvoice,
  deleteQuote,
  deleteReview,
  deleteWarranty,
  saveQuote,
  runAdminServiceAction,
  saveReview,
  saveServiceAdminNote,
  saveWarranty,
  setDealerApplicationStatus,
  setSupportMessageStatus,
  toggleFeaturedReview,
} from "@zenweld/store";
import { localAnswer, recordRef, usePanelCall, type PanelAnswer } from "./admin-panel";
import { recordAssignedMail, recordDoneMail } from "./service-mail-demo";

export type { PanelAnswer };

/**
 * PANEL › TALEPLER ISLEMLERI (teklifler, servis talepleri, garantiler,
 * yorumlar; bayilik basvurulari, mesajlar)
 *
 * Veritabani modunda islem sunucuya gider (/api/yonetim/talepler; Asama 5,
 * 2. alan, KARARLAR K-99, K-100). Demo modunda tarayicidaki veriye yazilir
 * (basvuru ve mesaj dahil; KARARLAR K-109).
 */
/** Demo deposunun sonucu: guncel kayit ya da hata metni. */
const answerOf = (result: object | string): PanelAnswer => (typeof result === "string" ? { ok: false, error: result } : { ok: true });

export function useRequestActions() {
  const { server, pending, call } = usePanelCall("talepler");
  const quote = (q: Quote) => recordRef("quotes", q);
  const service = (r: ServiceRequest) => recordRef("service_requests", r);
  const warranty = (w: WarrantyRecord) => recordRef("warranties", w);
  const review = (r: ProductReview) => recordRef("reviews", r);

  return {
    server,
    pending,

    /** Durum, temsilci ya da ic not; yalnizca verilen alan degisir. */
    saveQuote: (q: Quote, patch: Partial<Pick<Quote, "status" | "assignedTo" | "adminNote">>) =>
      server ? call("teklif", { ...quote(q), ...patch }, "quotes") : (saveQuote({ ...q, ...patch }), localAnswer()),
    deleteQuote: (q: Quote) => (server ? call("teklif-sil", quote(q)) : (deleteQuote(q.id), localAnswer())),

    /**
     * Servis kaydi (KARARLAR K-134): talebi bir servis noktasina ata
     * ("Servise atandı"), durumu degistir ya da ic notu kaydet. Demo modunda
     * kayit tarayiciya; actorName: kayittaki "Yönetici · Ad".
     */
    assignService: (r: ServiceRequest, point: ServicePoint, actorName: string): Promise<PanelAnswer> =>
      server
        ? call("servis", { ...service(r), action: "assign", point: point.id }, "service_requests")
        : Promise.resolve(
            answerOf(
              (() => {
                const result = runAdminServiceAction(r.id, { type: "assign", point: point.id }, adminActor(actorName));
                // Atanan servise "yeni talebiniz var" (demo: yazismalara "Gönderilmedi"; 6.8).
                if (typeof result !== "string") recordAssignedMail(result, r);
                return result;
              })(),
            ),
          ),
    setServiceStatus: (r: ServiceRequest, status: ServiceRequestStatus, note: string, actorName: string): Promise<PanelAnswer> =>
      server
        ? call("servis", { ...service(r), action: "status", status, note }, "service_requests")
        : Promise.resolve(
            answerOf(
              (() => {
                const result = runAdminServiceAction(r.id, { type: "status", status, note }, adminActor(actorName));
                // Talep simdi tamamlandiysa musteriye bilgi (demo: yazismalara "Gönderilmedi"; 5.3).
                if (typeof result !== "string" && result.status === "done" && r.status !== "done") recordDoneMail(result, "/yonetim/servis-talepleri");
                if (typeof result !== "string") recordAssignedMail(result, r);
                return result;
              })(),
            ),
          ),
    saveServiceNote: (r: ServiceRequest, adminNote: string): Promise<PanelAnswer> =>
      server ? call("servis", { ...service(r), adminNote }, "service_requests") : localAnswer(saveServiceAdminNote(r.id, adminNote)),

    setWarrantyExpiry: (w: WarrantyRecord, expiresAt: string) =>
      server ? call("garanti", { ...warranty(w), expiresAt }, "warranties") : (saveWarranty({ ...w, expiresAt }), localAnswer()),
    /** Uzatilmis garanti: bitis tarihine 12 ay eklenir ya da cikarilir. */
    setWarrantyExtended: (w: WarrantyRecord, extended: boolean) =>
      server
        ? call("garanti", { ...warranty(w), extended }, "warranties")
        : (saveWarranty({ ...w, extended, expiresAt: toggledWarrantyExpiry(w.expiresAt, extended) }), localAnswer()),
    deleteWarranty: (w: WarrantyRecord) =>
      server ? call("garanti-sil", warranty(w)) : (deleteWarranty(w.id), localAnswer()),
    /**
     * Fatura Kontrol karari (KARARLAR K-142). by: demo modunda kayitta gorunen
     * karar sahibi; veritabani modunda sunucu oturumdaki yoneticiden yazar.
     */
    decideInvoice: async (w: WarrantyRecord, decision: InvoiceDecision, note: string, by: string): Promise<PanelAnswer> => {
      if (server) return call("fatura-karar", { ...warranty(w), decision, note }, "warranties");
      const result = decideInvoice(w.id, decision, note, by);
      return typeof result === "string" ? { ok: false, error: result } : { ok: true };
    },

    /** Onayla ya da yayindan kaldir (kaldirilan yorum anasayfadan da cikar). */
    setReviewApproved: (r: ProductReview, approved: boolean) =>
      server
        ? call("yorum-onay", { ...review(r), approved }, "reviews")
        : (saveReview({ ...r, approved, featured: approved ? r.featured : false }), localAnswer()),
    setReviewFeatured: (r: ProductReview, featured: boolean): Promise<PanelAnswer> => {
      if (server) return call("yorum-anasayfa", { ...review(r), featured }, "reviews");
      return Promise.resolve(toggleFeaturedReview(r.id) ? { ok: true } : { ok: false, error: featuredReviewLimitText() });
    },
    deleteReview: (r: ProductReview) => (server ? call("yorum-sil", review(r)) : (deleteReview(r.id), localAnswer())),

    // Form kayitlari: demo modunda tarayicida (KARARLAR K-109).
    saveApplication: (a: DealerApplication, status: DealerApplication["status"], adminNote: string) =>
      server
        ? call("basvuru", { ...recordRef("dealer_applications", a), status, adminNote }, "dealer_applications")
        : localAnswer(setDealerApplicationStatus(a.id, status, adminNote)),
    saveMessage: (m: SupportMessage, status: SupportMessage["status"], adminNote: string) =>
      server
        ? call("mesaj", { ...recordRef("support_messages", m), status, adminNote }, "support_messages")
        : localAnswer(setSupportMessageStatus(m.id, status, adminNote)),
  };
}
