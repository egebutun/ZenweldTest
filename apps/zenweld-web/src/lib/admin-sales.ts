"use client";

import { useEffect } from "react";
import { useAuth } from "@zenweld/auth";
import type { Coupon, CouponDraft, Order, ReturnRequest, ReturnRequestStatus } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import {
  cancelExpiredTransfers,
  cancelOrder,
  deleteCoupon,
  markOrderDelivered,
  markOrderPaid,
  saveCoupon,
  saveOrderAdminNote,
  saveReturnRequest,
  shipOrder,
  type OrderStep,
} from "@zenweld/store";
import { localAnswer, recordRef, usePanelCall, type PanelAnswer } from "./admin-panel";

export type { PanelAnswer };

/**
 * PANEL › SATIS ISLEMLERI (siparisler, iade talepleri, kuponlar)
 *
 * Ekranlar islemleri buradan yapar; demo ve veritabani modunda ayni sonucu
 * alir: { ok: true } ya da { ok: false, error }. Veritabani modunda islem
 * sunucuya gider (/api/yonetim/satis; Asama 5, 1. alan, KARARLAR K-99;
 * ortak akis: lib/admin-panel.ts). Demo modunda tarayicidaki veriye yazilir
 * (packages/store).
 */
/** Demo modundaki siparis isleminin yaniti (OrderStep, packages/store › commerce.ts). */
function orderAnswer(step: OrderStep): Promise<PanelAnswer> {
  if (step === false) return Promise.resolve({ ok: false, error: tr.panel.wrongState });
  return localAnswer(step === true);
}

export function useSalesActions() {
  const { server, pending, call } = usePanelCall("satis");
  const order = (o: Order) => recordRef("orders", o);
  const request = (r: ReturnRequest) => recordRef("return_requests", r);
  const coupon = (c: Coupon) => recordRef("coupons", c);

  return {
    server,
    pending,

    // Demo modunda sonuc sunucuyla ayni: uygun olmayan durumda "yapilamaz",
    // depoya yazilamazsa "islem yapilamadi" (kalan notlar 6.1).
    markPaid: (o: Order) => {
      if (server) return call("odeme-alindi", order(o), "orders");
      const result = markOrderPaid(o.id);
      return orderAnswer(result === null ? null : result !== false);
    },
    ship: (o: Order, carrier: string, trackingNumber: string) =>
      server
        ? call("kargo", { ...order(o), carrier, trackingNumber }, "orders")
        : orderAnswer(shipOrder(o.id, carrier, trackingNumber)),
    markDelivered: (o: Order) =>
      server ? call("teslim", order(o), "orders") : orderAnswer(markOrderDelivered(o.id)),
    cancel: (o: Order, note?: string) =>
      server ? call("iptal", { ...order(o), note }, "orders") : orderAnswer(cancelOrder(o.id, note)),
    saveOrderNote: (o: Order, adminNote: string) =>
      server ? call("siparis-notu", { ...order(o), adminNote }, "orders") : localAnswer(saveOrderAdminNote(o.id, adminNote)),
    /** Basarisiz SAP aktarimini yeniden siraya alir (yalnizca veritabani modunda; demo modunda SAP yok). */
    requeueSap: (o: Order) => (server ? call("sap-yeniden", { id: o.id }) : localAnswer(false)),

    saveReturnRequest: (r: ReturnRequest, status: ReturnRequestStatus, adminNote: string) =>
      server
        ? call("iade-talebi", { ...request(r), status, adminNote }, "return_requests")
        : (() => {
            const result = saveReturnRequest({ ...r, status, adminNote: adminNote || undefined });
            return result === "adet" ? Promise.resolve<PanelAnswer>({ ok: false, error: tr.panel.returnReopenTooMany }) : localAnswer(result === "ok");
          })(),

    /** Yeni kupon (c yok) ya da duzenleme; basarida id doner. */
    saveCoupon: (draft: CouponDraft, c?: Coupon): Promise<PanelAnswer> => {
      if (server) return call("kupon", c ? { ...draft, ...coupon(c) } : draft, "coupons");
      const result = saveCoupon({ ...draft, id: c?.id });
      if (!result) return localAnswer(false);
      return Promise.resolve(result.ok ? { ok: true, id: result.id } : result);
    },
    setCouponActive: (c: Coupon, active: boolean): Promise<PanelAnswer> => {
      if (server) return call("kupon-durum", { ...coupon(c), active }, "coupons");
      const result = saveCoupon({ ...c, active });
      if (!result) return localAnswer(false);
      return Promise.resolve(result.ok ? { ok: true } : result);
    },
    deleteCoupon: (c: Coupon) => (server ? call("kupon-sil", coupon(c)) : localAnswer(deleteCoupon(c.id))),
  };
}

/**
 * Demo modunda odeme suresi dolan havale siparisleri siparis ekranlari
 * acilinca iptal edilir (sunucu yok). Veritabani modunda bunu sunucu,
 * ekranin verisini okurken yapar.
 */
export function useDemoExpiredTransfers(): void {
  const { api } = useAuth();
  useEffect(() => {
    if (api === null) cancelExpiredTransfers();
  }, [api]);
}
