import { afterEach, describe, expect, it } from "vitest";
import type { Order } from "@zenweld/data";
import { addAddress, createReturnRequest, getSnapshot, markOrderPaid, mutate, placeOrder, saveCoupon } from "@zenweld/store";

/**
 * DEMO MODU: TARAYICI DEPOSU DOLUYKEN (kod incelemesi 1.7)
 *
 * Kayit tarayici deposuna yazilamazsa islem "oldu" demez: siparis yoktur,
 * cagiran hata gosterir ve sepeti silmez. Iade talebi, adres, "Ödeme alındı"
 * ve kupon da ayni (kod incelemesi 9.5): islev null doner, kayit degismez.
 */

/** Deposu dolu bir tarayici: okuma bos, yazma hata verir. */
function fullBrowserStorage() {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem: () => null,
        setItem: () => {
          throw new Error("QuotaExceededError");
        },
        removeItem: () => {},
      },
    },
  });
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
});

describe("tarayıcı deposu dolu", () => {
  it("sipariş kaydedilemezse null döner; sipariş listesine bir şey eklenmez", () => {
    // Ornek siparisten yeni siparis taslagi (numara, durum ve tarihler kayitta verilir).
    const recordFields = ["id", "code", "status", "history", "createdAt", "updatedAt"];
    const draft = Object.fromEntries(
      Object.entries(getSnapshot().orders[0]).filter(([key]) => !recordFields.includes(key)),
    ) as Parameters<typeof placeOrder>[0];
    const before = getSnapshot().orders.length;
    fullBrowserStorage();
    expect(placeOrder(draft)).toBeNull();
    expect(getSnapshot().orders.length).toBe(before);
  });

  it("iade talebi, adres, “Ödeme alındı” ve kupon yazılamazsa null döner; kayıt değişmez (kod incelemesi 9.5)", () => {
    // Depo dolmadan once: bugun teslim edilmis bir siparis (iade suresi icinde).
    const now = new Date().toISOString();
    const sample = getSnapshot().orders[0] as Order;
    mutate((db) => {
      db.orders.push({ ...sample, id: "o-depo", code: "SIP-2026-99998", userId: "u-bireysel", status: "delivered", history: [{ status: "delivered", at: now }], shipment: undefined });
    });
    const awaiting = getSnapshot().orders.find((o) => o.status === "awaiting_payment");
    const coupon = getSnapshot().coupons[0];
    if (!awaiting || !coupon) throw new Error("Örnek veride havale bekleyen sipariş ya da kupon yok.");
    const before = structuredClone(getSnapshot());
    fullBrowserStorage();

    const item = sample.items[0]!;
    const returnInput = {
      orderId: "o-depo",
      orderCode: "SIP-2026-99998",
      userId: "u-bireysel",
      customerName: sample.customerName,
      email: sample.email,
      phone: sample.phone,
      items: [{ line: 0, productId: item.productId, productName: item.productName, sku: item.sku, quantity: 1 }],
      reason: "changed_mind" as const,
    };
    expect(createReturnRequest(returnInput)).toBeNull();
    const address = { userId: "u-bireysel", title: "Ev", fullName: "Ahmet Yılmaz", phone: "05321111111", city: "İstanbul", district: "Kadıköy", line: "Adres" };
    expect(addAddress(address)).toBeNull();
    expect(markOrderPaid(awaiting.id)).toBeNull();
    expect(saveCoupon({ ...coupon, name: "Yeni ad" })).toBeNull();

    const after = getSnapshot();
    expect(after.returnRequests).toEqual(before.returnRequests);
    expect(after.addresses).toEqual(before.addresses);
    expect(after.orders.find((o) => o.id === awaiting.id)).toEqual(awaiting);
    expect(after.coupons).toEqual(before.coupons);
  });
});
