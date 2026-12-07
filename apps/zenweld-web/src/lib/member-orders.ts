"use client";

import { useCallback, useEffect, useState } from "react";
import type { MemberOrder, MemberReturnRequest, ReturnRequest } from "@zenweld/data";
import { useAuth } from "@zenweld/auth";
import { cancelExpiredTransfers, createReturnRequest, ordersForUser, returnRequestsForOrder, useDatabase } from "@zenweld/store";
import { useT } from "./i18n-client";
import { accountRequest } from "./account-api";
import { notifyZenweld } from "./notify";
import { returnNotice } from "./order-text";

/**
 * UYENIN SIPARISLERI VE IADE TALEPLERI (Hesabim; KARARLAR K-97)
 *
 * Veritabani modunda sunucudan okunur (/api/siparis/liste; Asama 5.2):
 * sunucu once odeme suresi dolan havale siparislerini iptal eder. Demo
 * modunda tarayicidaki veriden; sure dolan havale burada iptal edilir.
 * Iki modda da siparisin ve iade talebinin ic notu gelmez.
 */

const ORDERS_API = "/api/siparis";

export interface ReturnInput {
  order: MemberOrder;
  items: { line: number; quantity: number }[];
  reason: ReturnRequest["reason"];
  note?: string;
}

export function useMemberOrders() {
  const t = useT();
  const { user, api } = useAuth();
  const db = useDatabase();
  const server = api !== null;
  const userId = user?.id ?? null;
  const [remote, setRemote] = useState<{ orders: MemberOrder[]; returnRequests: MemberReturnRequest[] } | null>(null);
  // Liste okunamadiysa "siparis yok" gosterilmez (kod incelemesi 1.8): sayfa hata ve "Tekrar Dene" gosterir.
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!server) {
      cancelExpiredTransfers();
      return;
    }
    if (!userId) {
      setRemote(null);
      return;
    }
    let active = true;
    void accountRequest<{ orders: MemberOrder[]; returnRequests: MemberReturnRequest[] }>(ORDERS_API, "liste").then((answer) => {
      if (!active) return;
      setFailed(!answer.ok);
      setRemote(answer.ok ? { orders: answer.orders, returnRequests: answer.returnRequests } : null);
    });
    return () => {
      active = false;
    };
  }, [server, userId, version]);

  const orders = server ? (remote?.orders ?? []) : userId ? ordersForUser(userId, db) : [];
  const returnsFor = (orderId: string) =>
    server ? (remote?.returnRequests ?? []).filter((r) => r.orderId === orderId) : returnRequestsForOrder(orderId, db);

  /** Iade talebi; basariliysa talep numarasi doner. */
  const requestReturn = useCallback(
    async ({ order, items, reason, note }: ReturnInput): Promise<{ ok: true; code: string } | { ok: false; error: string }> => {
      if (server) {
        const answer = await accountRequest<{ code: string }>(ORDERS_API, "iade", { orderCode: order.code, items, reason, note });
        if (answer.ok) setVersion((v) => v + 1);
        return answer.ok ? { ok: true, code: answer.code } : answer;
      }
      const record = userId
        ? createReturnRequest({
            orderId: order.id,
            orderCode: order.code,
            userId,
            customerName: order.customerName,
            email: order.email,
            phone: order.phone,
            // Siparisde olmayan satir alinmaz.
            items: items.flatMap(({ line, quantity }) => {
              const item = order.items[line];
              return item ? [{ line, quantity, productId: item.productId, productName: item.productName, sku: item.sku, variantLabel: item.variantLabel }] : [];
            }),
            reason,
            note,
          })
        : false;
      if (record === null) return { ok: false, error: t.common.storageFull };
      if (!record) return { ok: false, error: t.returns.failed };
      // Talep panelde Iade Talepleri'nde; info@zenweld.com'a da haber verilir.
      void notifyZenweld("iade", returnNotice(record, t), "");
      return { ok: true, code: record.code };
    },
    [server, userId, t],
  );

  /** Okunamayan listeyi yeniden ister. */
  const retry = useCallback(() => {
    setFailed(false);
    setVersion((v) => v + 1);
  }, []);

  return { orders, returnsFor, requestReturn, ready: !server || !userId || remote !== null || failed, failed, retry };
}
