import { turkeyDayEnd } from "./orders";
import type { Order, ReturnRequest } from "./types";

/**
 * IADE (CAYMA) TALEBI KURALLARI
 *
 * Uye (bireysel ya da kurumsal), teslim edilen siparisi icin teslim gununden
 * itibaren 14 gun icinde iade talebi acar (KARARLAR K-65). Para iadesi
 * panelden yapilmaz, banka uzerinden ayrica yapilir (K-27).
 */

export const RETURN_WINDOW_DAYS = 14;

/** Bu durumdaki talep varken ayni siparise yeni talep acilamaz. */
const OPEN_STATUSES: ReturnRequest["status"][] = ["new", "reviewing"];

/** Teslim ani: kargo kaydindaki teslim tarihi, yoksa durum gecmisindeki teslim. */
export function deliveredAt(order: Order): string | undefined {
  return order.shipment?.deliveredAt ?? order.history.findLast((e) => e.status === "delivered")?.at;
}

/** Son talep ani: teslim gunu + 14 gun, o gunun sonu (Turkiye saati). */
export function returnDeadline(order: Order): Date | undefined {
  const at = deliveredAt(order);
  if (!at) return undefined;
  return turkeyDayEnd(new Date(at), RETURN_WINDOW_DAYS);
}

/** Satir satir iade edilebilecek adet: siparis adedi - reddedilmemis taleplerdeki adet. */
export function returnableQuantities(order: Order, requests: ReturnRequest[]): number[] {
  const used = order.items.map(() => 0);
  requests
    .filter((r) => r.orderId === order.id && r.status !== "rejected")
    .forEach((r) =>
      r.items.forEach((item) => {
        const sum = used[item.line];
        if (sum !== undefined) used[item.line] = sum + item.quantity;
      }),
    );
  // used siparis satirlariyla ayni uzunlukta.
  return order.items.map((item, i) => Math.max(0, item.quantity - (used[i] ?? 0)));
}

/**
 * Yeni talebin satirlari kurala uyuyor mu (iki mod ayni denetimi kullanir;
 * kod incelemesi 9.6): en az bir satir; her satir sipariste var ve bir kez
 * gelir; adet tam sayi, 1 ile iade edilebilecek adet arasinda.
 */
export function validReturnItems(
  order: Order,
  requests: ReturnRequest[],
  items: { line: number; quantity: number }[],
): boolean {
  const left = returnableQuantities(order, requests);
  const lines = new Set<number>();
  return (
    items.length > 0 &&
    items.every(({ line, quantity }) => {
      if (!Number.isInteger(line) || lines.has(line) || !order.items[line]) return false;
      lines.add(line);
      return Number.isInteger(quantity) && quantity >= 1 && quantity <= (left[line] ?? 0);
    })
  );
}

/**
 * Reddedilmis talep "Reddedildi"den baska bir duruma alinabilir mi (panel;
 * kod incelemesi 1.5): talepteki adetler, siparisin diger reddedilmemis
 * talepleriyle birlikte siparis adedini asmamali. Asarsa kayit yapilmaz.
 */
export function canReopenReturnRequest(order: Order, requests: ReturnRequest[], request: ReturnRequest): boolean {
  const left = returnableQuantities(order, requests.filter((r) => r.id !== request.id));
  const wanted = order.items.map(() => 0);
  request.items.forEach((item) => {
    const sum = wanted[item.line];
    if (sum !== undefined) wanted[item.line] = sum + item.quantity;
  });
  // wanted ve left siparis satirlariyla ayni uzunlukta.
  return wanted.every((quantity, line) => quantity <= (left[line] ?? 0));
}

/**
 * Bu siparise su an iade talebi acilabilir mi: siparis teslim edilmis, sure
 * dolmamis, acik talep yok ve iade edilecek urun kalmis. Uye turu fark
 * etmez (bireysel ve kurumsal; K-65).
 */
export function canRequestReturn(order: Order, requests: ReturnRequest[], now: Date = new Date()): boolean {
  if (order.status !== "delivered") return false;
  const deadline = returnDeadline(order);
  if (!deadline || now > deadline) return false;
  const own = requests.filter((r) => r.orderId === order.id);
  if (own.some((r) => OPEN_STATUSES.includes(r.status))) return false;
  return returnableQuantities(order, own).some((q) => q > 0);
}

/* ------------------------------ Hesabim › Siparislerim ------------------------------ */

/** Musterinin gordugu siparis: ic not, POS ve komisyon yok (IS-KURALLARI › 5). */
export type MemberOrder = Omit<Order, "adminNote">;
/** Musterinin gordugu iade talebi: ic not yok. */
export type MemberReturnRequest = Omit<ReturnRequest, "adminNote">;

export function memberOrder(o: Order): MemberOrder {
  const view: Order = { ...o, payment: { ...o.payment } };
  delete view.adminNote;
  delete view.payment.posId;
  delete view.payment.posName;
  delete view.payment.commissionPercent;
  return view;
}

export function memberReturnRequest(r: ReturnRequest): MemberReturnRequest {
  const view: ReturnRequest = { ...r };
  delete view.adminNote;
  return view;
}
