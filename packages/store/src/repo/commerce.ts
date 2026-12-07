"use client";

import {
  isTransferExpired,
  memberOrder,
  memberQuote,
  turkeyYear,
  PAYMENT_EXPIRED_NOTE,
  type MemberOrder,
  type MemberQuote,
  type Order,
  type OrderStatus,
  type Quote,
  type ZenweldDatabase,
} from "@zenweld/data";
import { getSnapshot, mutate, uid } from "../database";
import { nextCode, nowIso } from "./shared";
import { addRedemption, releaseRedemption } from "./coupons";
import { newestFirst } from "@zenweld/utils";

/* ------------------------------------------------------------------ */
/* Teklifler                                                           */
/* ------------------------------------------------------------------ */

export function listQuotes(db: ZenweldDatabase = getSnapshot()): Quote[] {
  return [...db.quotes].sort((a, b) => newestFirst(a.createdAt, b.createdAt));
}

/** Hesabim › Tekliflerim: ic not ve atanan temsilci yok (sunucunun yanitiyla ayni). */
export function quotesForUser(userId: string, db: ZenweldDatabase = getSnapshot()): MemberQuote[] {
  return listQuotes(db)
    .filter((q) => q.userId === userId)
    .map(memberQuote);
}

/** Tarayici deposuna yazilamazsa (depo dolu) kayit yapilmaz ve null doner. */
export function createQuote(quote: Omit<Quote, "id" | "code" | "createdAt" | "updatedAt">): Quote | null {
  const at = nowIso();
  const record: Quote = { ...quote, id: uid("q"), code: "", createdAt: at, updatedAt: at };
  const saved = mutate((draft) => {
    // Numara kayit aninda en guncel listeden verilir.
    record.code = nextCode(draft, draft.quotes.map((q) => q.code), `TKL-${turkeyYear(new Date())}-`, 4);
    draft.quotes.unshift({ ...record });
  });
  return saved ? record : null;
}

export function saveQuote(quote: Quote): void {
  mutate((db) => {
    const idx = db.quotes.findIndex((q) => q.id === quote.id);
    if (idx >= 0) db.quotes[idx] = { ...quote, updatedAt: nowIso() };
  });
}

export function deleteQuote(id: string): void {
  mutate((db) => {
    db.quotes = db.quotes.filter((q) => q.id !== id);
  });
}

/* ------------------------------------------------------------------ */
/* Online siparisler                                                   */
/* ------------------------------------------------------------------ */

export function listOrders(db: ZenweldDatabase = getSnapshot()): Order[] {
  return [...db.orders].sort((a, b) => newestFirst(a.createdAt, b.createdAt));
}

/** Hesabim › Siparislerim: ic not yok (sunucunun yanitiyla ayni). */
export function ordersForUser(userId: string, db: ZenweldDatabase = getSnapshot()): MemberOrder[] {
  return listOrders(db)
    .filter((o) => o.userId === userId)
    .map(memberOrder);
}

export function findOrder(id: string, db: ZenweldDatabase = getSnapshot()): Order | undefined {
  return db.orders.find((o) => o.id === id);
}

export type NewOrder = Omit<
  Order,
  "id" | "code" | "status" | "history" | "createdAt" | "updatedAt"
>;

/**
 * Siparisi kaydeder. Kartla odenen siparis dogrudan "Hazirlaniyor"a,
 * havale/EFT siparisi "Odeme Bekleniyor"a duser. Kupon varsa kullanimi
 * ayni anda yazilir. Tarayici deposuna yazilamazsa (dolu) null: sipariş
 * yoktur (kod incelemesi 1.7).
 */
export function placeOrder(order: NewOrder): Order | null {
  const at = nowIso();
  const status: OrderStatus = order.payment.method === "card" ? "preparing" : "awaiting_payment";
  const record: Order = {
    ...order,
    id: uid("o"),
    code: "",
    status,
    history: [{ status, at }],
    createdAt: at,
    updatedAt: at,
  };
  const written = mutate((draft) => {
    // Numara kayit aninda en guncel listeden verilir.
    record.code = nextCode(draft, draft.orders.map((o) => o.code), `SIP-${turkeyYear(new Date())}-`, 5);
    draft.orders.unshift({ ...record });
    addRedemption(draft, record);
  });
  return written ? record : null;
}

function updateOrder(id: string, update: (order: Order, at: string, db: ZenweldDatabase) => void): boolean {
  return mutate((db) => {
    const order = db.orders.find((o) => o.id === id);
    if (!order) return;
    const at = nowIso();
    update(order, at, db);
    order.updatedAt = at;
  });
}

function pushStatus(order: Order, status: OrderStatus, at: string, note?: string): void {
  order.status = status;
  order.history.push({ status, at, ...(note ? { note } : {}) });
}

/**
 * Havale/EFT odemesi hesaba gecti: siparis hazirlanmaya baslar. Odeme suresi
 * dolmus siparis onaylanmaz, iptal edilir (false doner). Tarayici deposuna
 * yazilamazsa (dolu) null (kod incelemesi 9.5).
 */
export function markOrderPaid(id: string): boolean | null {
  let paid = false;
  const written = updateOrder(id, (o, at, db) => {
    if (o.status !== "awaiting_payment") return;
    if (isTransferExpired(o)) {
      pushStatus(o, "cancelled", at, PAYMENT_EXPIRED_NOTE);
      releaseRedemption(db, o.id, at);
      return;
    }
    o.payment = { ...o.payment, paidAt: at };
    pushStatus(o, "preparing", at);
    paid = true;
  });
  return written ? paid : null;
}

/** Kargoya verildi: firma ve takip numarasi musteriye gosterilir. */
export function shipOrder(id: string, carrier: string, trackingNumber: string): void {
  updateOrder(id, (o, at) => {
    o.shipment = { carrier, trackingNumber, shippedAt: o.shipment?.shippedAt ?? at };
    if (o.status === "preparing") pushStatus(o, "shipped", at);
  });
}

export function markOrderDelivered(id: string): void {
  updateOrder(id, (o, at) => {
    if (o.status !== "shipped") return;
    if (o.shipment) o.shipment.deliveredAt = at;
    pushStatus(o, "delivered", at);
  });
}

/** Siparisi iptal eder; kupon kullanimi geri sayilir. */
export function cancelOrder(id: string, note?: string): void {
  updateOrder(id, (o, at, db) => {
    if (o.status === "delivered" || o.status === "cancelled") return;
    pushStatus(o, "cancelled", at, note);
    releaseRedemption(db, o.id, at);
  });
}

export function saveOrderAdminNote(id: string, adminNote: string): boolean {
  return updateOrder(id, (o) => {
    o.adminNote = adminNote || undefined;
  });
}

// Kural packages/data/src/orders.ts'te (sunucu da kullanir).
export { isTransferExpired, PAYMENT_EXPIRED_NOTE };

/**
 * Odeme suresi dolan havale/EFT siparislerini iptal eder.
 *
 * Sunucu olmadigi icin bu kontrol siparis sayfalari (musteri ve panel)
 * acildiginda yapilir; markOrderPaid de suresi dolmus siparisi onaylamaz.
 * Gercek sistemde gunluk zamanlanmis bir is olacak.
 */
export function cancelExpiredTransfers(now: Date = new Date()): void {
  const db = getSnapshot();
  const expired = db.orders.filter((o) => isTransferExpired(o, now));
  if (expired.length === 0) return;
  const ids = new Set(expired.map((o) => o.id));
  mutate((draft) => {
    const at = nowIso();
    draft.orders
      .filter((o) => ids.has(o.id))
      .forEach((o) => {
        pushStatus(o, "cancelled", at, PAYMENT_EXPIRED_NOTE);
        releaseRedemption(draft, o.id, at);
        o.updatedAt = at;
      });
  });
}
