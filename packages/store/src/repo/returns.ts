"use client";

import {
  canReopenReturnRequest,
  canRequestReturn,
  memberReturnRequest,
  turkeyYear,
  validReturnItems,
  type MemberReturnRequest,
  type ReturnRequest,
  type ZenweldDatabase,
} from "@zenweld/data";
import { getSnapshot, mutate, uid } from "../database";
import { nextCode, nowIso } from "./shared";
import { newestFirst } from "@zenweld/utils";

/* ------------------------------------------------------------------ */
/* Iade (cayma) talepleri                                              */
/* ------------------------------------------------------------------ */

export function listReturnRequests(db: ZenweldDatabase = getSnapshot()): ReturnRequest[] {
  return [...db.returnRequests].sort((a, b) => newestFirst(a.createdAt, b.createdAt));
}

/** Hesabim'daki siparisin iade talepleri: ic not yok (sunucunun yanitiyla ayni). */
export function returnRequestsForOrder(orderId: string, db: ZenweldDatabase = getSnapshot()): MemberReturnRequest[] {
  return listReturnRequests(db)
    .filter((r) => r.orderId === orderId)
    .map(memberReturnRequest);
}

type NewReturnRequest = Omit<ReturnRequest, "id" | "code" | "status" | "createdAt" | "updatedAt">;

/**
 * Iade talebi acar. Kurallar (packages/data/src/returns.ts) kayit aninda
 * guncel veriyle yeniden denetlenir: uyenin kendi siparisi (bireysel ya da
 * kurumsal uye; K-65), sure icinde, acik talep yok, adetler iade edilebilecek adedi asmiyor.
 * Kurala uymazsa false; tarayici deposuna yazilamazsa (dolu) null doner
 * (kod incelemesi 9.5).
 */
export function createReturnRequest(input: NewReturnRequest): ReturnRequest | false | null {
  const at = nowIso();
  const record: ReturnRequest = { ...input, id: uid("iad"), code: "", status: "new", createdAt: at, updatedAt: at };
  let created = false;
  const written = mutate((draft) => {
    const order = draft.orders.find((o) => o.id === input.orderId);
    const user = draft.users.find((u) => u.id === input.userId);
    if (!order || !user || order.userId !== user.id) return;
    if (!canRequestReturn(order, draft.returnRequests)) return;
    if (!validReturnItems(order, draft.returnRequests, input.items)) return;
    // Numara kayit aninda en guncel listeden verilir.
    record.code = nextCode(draft, draft.returnRequests.map((r) => r.code), `IAD-${turkeyYear(new Date())}-`, 4);
    draft.returnRequests.unshift({ ...record });
    created = true;
  });
  if (!created) return false;
  return written ? record : null;
}

/**
 * Panelden durum ve ic not. Reddedilmis talep yeniden acilirken adetler
 * diger taleplerle birlikte siparis adedini asiyorsa kaydedilmez ("adet";
 * kod incelemesi 1.5). Tarayici deposuna yazilamazsa "depo".
 */
export function saveReturnRequest(request: ReturnRequest): "ok" | "adet" | "depo" {
  let tooMany = false;
  const written = mutate((db) => {
    const i = db.returnRequests.findIndex((r) => r.id === request.id);
    const stored = db.returnRequests[i];
    if (!stored) return;
    const order = db.orders.find((o) => o.id === request.orderId);
    if (stored.status === "rejected" && request.status !== "rejected" && order) {
      tooMany = !canReopenReturnRequest(order, db.returnRequests, request);
      if (tooMany) return;
    }
    db.returnRequests[i] = { ...request, updatedAt: nowIso() };
  });
  return tooMany ? "adet" : written ? "ok" : "depo";
}
