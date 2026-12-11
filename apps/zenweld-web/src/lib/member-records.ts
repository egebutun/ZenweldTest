"use client";

import { useCallback, useEffect, useState } from "react";
import { memberWarranty, type MemberQuote, type MemberServiceRequest, type MemberSupportMessage, type MemberWarrantyRecord } from "@zenweld/data";
import { useAuth } from "@zenweld/auth";
import { quotesForUser, serviceRequestsForUser, supportMessagesForUser, useDatabase, warrantiesForEmail } from "@zenweld/store";
import { accountRequest } from "./account-api";

/**
 * UYENIN TEKLIFLERI, GARANTILERI, SERVIS TALEPLERI VE MESAJLARI (Hesabim)
 *
 * Veritabani modunda sunucudan okunur (/api/formlar/teklifler,
 * /api/formlar/garantiler, /api/formlar/servis-talepleri,
 * /api/formlar/mesajlar; Asama 5.3). Garantiler uyenin e-postasiyla;
 * teklif, servis talebi ve mesajlar uye hesabiyla eslesir. Teklifte ic not
 * ve atanan temsilci, servis talebinde ic not ve atanan servis gelmez
 * (KARARLAR K-117); mesajda ic not ve
 * Zenweld'e giden bildirim gelmez, yalnizca panelden yazilan yanit
 * (K-130). Garantide karari veren yonetici ve karar zamani gelmez
 * (memberWarranty). Demo modunda tarayicidaki veriden, ayni kurallarla.
 */
/** Uyenin garantisi; veritabani modunda sunucu urunun adini da verir (yayindan kalkmis urun dahil). */
type MemberWarranty = MemberWarrantyRecord & { productName?: string };

/**
 * Okunamayan listeler (veritabani modu). Okunamayan liste "kayit yok"
 * gostermez: sayfa hata ve "Tekrar Dene" gosterir (siparislerimle ayni;
 * kalan notlar 7.11).
 */
export interface RecordsFailed {
  quotes: boolean;
  warranties: boolean;
  serviceRequests: boolean;
  messages: boolean;
}
const NOTHING_FAILED: RecordsFailed = { quotes: false, warranties: false, serviceRequests: false, messages: false };

export function useMemberRecords() {
  const { user, api } = useAuth();
  const db = useDatabase();
  const server = api !== null;
  const userId = user?.id ?? null;
  // E-posta dogrulaninca garantiler yeniden okunur (K-184).
  const verified = user?.emailVerified !== false;
  const [remote, setRemote] = useState<{
    quotes: MemberQuote[];
    warranties: MemberWarranty[];
    serviceRequests: MemberServiceRequest[];
    messages: MemberSupportMessage[];
  } | null>(null);
  const [failed, setFailed] = useState<RecordsFailed>(NOTHING_FAILED);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!server || !userId) {
      setRemote(null);
      return;
    }
    let active = true;
    void Promise.all([
      accountRequest<{ quotes: MemberQuote[] }>("/api/formlar", "teklifler"),
      accountRequest<{ warranties: MemberWarranty[] }>("/api/formlar", "garantiler"),
      accountRequest<{ serviceRequests: MemberServiceRequest[] }>("/api/formlar", "servis-talepleri"),
      accountRequest<{ messages: MemberSupportMessage[] }>("/api/formlar", "mesajlar"),
    ]).then(([quotes, warranties, services, messages]) => {
      if (!active) return;
      setFailed({ quotes: !quotes.ok, warranties: !warranties.ok, serviceRequests: !services.ok, messages: !messages.ok });
      setRemote({
        quotes: quotes.ok ? quotes.quotes : [],
        warranties: warranties.ok ? warranties.warranties : [],
        serviceRequests: services.ok ? services.serviceRequests : [],
        messages: messages.ok ? messages.messages : [],
      });
    });
    return () => {
      active = false;
    };
  }, [server, userId, verified, version]);

  /** Okunamayan listeleri yeniden ister (yuklenirken "yukleniyor" gorunur). */
  const retry = useCallback(() => {
    setFailed(NOTHING_FAILED);
    setRemote(null);
    setVersion((v) => v + 1);
  }, []);

  const localWarranties: MemberWarranty[] = !server && user ? warrantiesForEmail(user.email, db).map(memberWarranty) : [];
  return {
    quotes: server ? (remote?.quotes ?? []) : user ? quotesForUser(user.id, db) : [],
    warranties: server ? (remote?.warranties ?? []) : localWarranties,
    serviceRequests: server ? (remote?.serviceRequests ?? []) : user ? serviceRequestsForUser(user.id, db) : [],
    messages: server ? (remote?.messages ?? []) : user ? supportMessagesForUser(user.id, db) : [],
    ready: !server || !userId || remote !== null,
    failed: server ? failed : NOTHING_FAILED,
    retry,
  };
}
