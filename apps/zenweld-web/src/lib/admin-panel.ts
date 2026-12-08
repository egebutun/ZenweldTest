"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@zenweld/auth";
import type { ErrorField } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { getWriteFailed } from "@zenweld/store";

/**
 * PANEL ISTEKLERININ ORTAK PARCASI (veritabani modu; Asama 5, KARARLAR K-99)
 *
 * Panelin her alani (lib/admin-sales.ts, lib/admin-requests.ts) islemi
 * buradan sunucuya gonderir: /api/yonetim/<alan>/<islem>. Basarili olunca
 * ekranin verisi sunucudan yeniden okunur (router.refresh).
 *
 * Istek, ekranin gordugu son degisiklik anini (updatedAt) tasir. Ekran bir
 * kaydi kaydettikten hemen sonra, yenileme gelmeden ayni kaydi yeniden
 * kaydederse (or. once durum, hemen ardindan not) sunucunun dondurdugu yeni
 * an kullanilir; yoneticinin kendi degisikligi "baskasinin degisikligi"
 * sayilmaz.
 *
 * Demo modunda (server: false) ekranlar tarayicidaki veriye yazar.
 */

/** field: hatali alan (sunucu ya da tarayicidaki kural soyler); form o alanin sekmesini acar. */
export type PanelAnswer = { ok: true; id?: string; updatedAt?: string } | { ok: false; error: string; field?: ErrorField };

/**
 * Reddedilen kaydin hatasinin gosterilecegi sekme: hatali alanin sekmesi,
 * alan yoksa ya da formda o alanin sekmesi yoksa ilk sekme. Sekme hata
 * metninden tahmin edilmez (kalan notlar 6.3).
 */
export function errorTabOf(
  answer: { field?: ErrorField },
  tabs: Partial<Record<ErrorField, string>>,
  firstTab = "temel",
): string {
  return (answer.field && tabs[answer.field]) || firstTab;
}

/** Bu sekmede kaydedilen kayitlarin sunucudaki son degisiklik ani ("tur:kimlik"). */
const written = new Map<string, string>();

/** Kaydin kimligi ve gonderilecek son degisiklik ani. kind: kayit turu (or. "orders"). */
export function recordRef(kind: string, record: { id: string; updatedAt?: string }) {
  const seen = record.updatedAt ?? "";
  const own = written.get(`${kind}:${record.id}`);
  return { id: record.id, updatedAt: own && own > seen ? own : seen };
}

/**
 * Oturum bittiyse (8 saat doldu, hesap askiya alindi) panelin giris
 * ekranina; donuste ayni sayfaya gelinir (kod incelemesi 7.2). Sunucu
 * panel isteklerine 401 doner.
 */
export function toPanelLogin(): void {
  const here = `${window.location.pathname}${window.location.search}`;
  // Tam sayfa yuklemesi: tarayicidaki oturum bilgisi yeniden okunur (yoksa giris
  // ekrani eski bilgiyle panele geri gonderirdi). Geri tusu bitmis sayfaya donmesin.
  window.location.replace(`/yonetim/giris?next=${encodeURIComponent(here)}`);
}

/**
 * Demo modunda tarayiciya yazilan islemin sonucu. ok verilmezse son yazmanin
 * sonucu kullanilir: tarayici deposu doluysa (kayit yazilamadi) islem
 * "yapilamadi" der, "kaydedildi" demez (kalan notlar 6.1). Depo islevi
 * localAnswer'dan once cagrilir; varsayilan deger cagri aninda okunur.
 */
export const localAnswer = (ok = !getWriteFailed(), id?: string): Promise<PanelAnswer> =>
  Promise.resolve(ok ? { ok: true, id } : { ok: false, error: tr.panel.failed });

/**
 * area: /api/yonetim altindaki uc ("satis", "talepler").
 * pending: istek ya da ardindan gelen yenileme surerken true (dugmeler
 * kapatilir, ayni islem iki kez gonderilmez).
 */
export function usePanelCall(area: string) {
  const { api } = useAuth();
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [refreshing, startRefresh] = useTransition();

  /** kind verilirse basarida kaydin yeni son degisiklik ani saklanir. */
  const call = async (action: string, body: { id?: string; [field: string]: unknown }, kind?: string): Promise<PanelAnswer> => {
    setSending(true);
    try {
      const response = await fetch(`/api/yonetim/${area}/${action}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (response.status === 401) {
        toPanelLogin();
        return { ok: false, error: tr.panel.sessionEnded };
      }
      const answer = (await response.json().catch(() => null)) as PanelAnswer | null;
      if (!answer || typeof answer.ok !== "boolean") return { ok: false, error: tr.panel.failed };
      if (answer.ok) {
        const id = answer.id ?? body.id;
        if (kind && id && answer.updatedAt) written.set(`${kind}:${id}`, answer.updatedAt);
        startRefresh(() => router.refresh());
      }
      return answer;
    } catch {
      return { ok: false, error: tr.panel.failed };
    } finally {
      setSending(false);
    }
  };

  return { server: api !== null, pending: sending || refreshing, call };
}
