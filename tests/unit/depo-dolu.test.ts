import { afterEach, describe, expect, it } from "vitest";
import type { Order } from "@zenweld/data";
import {
  addAddress,
  cancelOrder,
  createReturnRequest,
  deleteStockLevel,
  getSnapshot,
  markOrderDelivered,
  markOrderPaid,
  mutate,
  placeOrder,
  saveCoupon,
  saveSkuAlias,
  saveStockSettings,
  setStockLevel,
  shipOrder,
} from "@zenweld/store";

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

  it("sipariş işlemleri ve stok düzeltmeleri yazılamazsa null/false döner; panel “kaydedildi” demez (kalan notlar 6.1)", () => {
    const preparing = getSnapshot().orders.find((o) => o.status === "preparing");
    const stock = getSnapshot().dealerStock[0];
    if (!preparing || !stock) throw new Error("Örnek veride hazırlanan sipariş ya da bayi stoğu yok.");
    const before = structuredClone(getSnapshot());
    fullBrowserStorage();

    expect(shipOrder(preparing.id, "Yurtiçi Kargo", "T-1")).toBeNull();
    expect(markOrderDelivered(preparing.id)).toBeNull();
    expect(cancelOrder(preparing.id)).toBeNull();
    const target = { sourceType: "dealer" as const, sourceId: stock.dealerId, productId: stock.productId, variantId: stock.variantId, label: "Ürün" };
    expect(setStockLevel({ ...target, patch: { quantity: 7 } })).toBe(false);
    expect(deleteStockLevel(target)).toBe(false);
    expect(saveStockSettings({ staleDays: 9 })).toBe(false);
    expect(saveSkuAlias({ sourceId: stock.dealerId, code: "BAYI-1", productId: stock.productId })).toBe(false);

    const after = getSnapshot();
    expect(after.orders).toEqual(before.orders);
    expect(after.dealerStock).toEqual(before.dealerStock);
    expect(after.settings).toEqual(before.settings);
    expect(after.skuAliases).toEqual(before.skuAliases);
  });
});

/**
 * DEMO MODU: SIPARISIN DURUMU UYGUN DEGILSE (kalan notlar 6.1)
 *
 * Sunucuyla ayni kural: islem yalnizca uygun durumdaki siparise uygulanir;
 * degilse false doner (panel "Bu işlem siparişin şimdiki durumunda
 * yapılamaz" der). Teslim edilmis siparisin kargo bilgisi de degismez.
 */
describe("sipariş durumu uygun değilse", () => {
  it("kargo yalnızca hazırlanan ve kargodaki siparişte; teslim yalnızca kargodakinde; iptal teslim edilmemiş ve iptal edilmemişte", () => {
    const preparing = getSnapshot().orders.find((o) => o.status === "preparing");
    const delivered = getSnapshot().orders.find((o) => o.status === "delivered");
    if (!preparing || !delivered) throw new Error("Örnek veride hazırlanan ya da teslim edilmiş sipariş yok.");

    expect(markOrderDelivered(preparing.id)).toBe(false);
    expect(markOrderPaid(preparing.id)).toBe(false);
    expect(shipOrder(preparing.id, "Yurtiçi Kargo", "T-1")).toBe(true);
    expect(shipOrder(preparing.id, "Yurtiçi Kargo", "T-2")).toBe(true);
    expect(getSnapshot().orders.find((o) => o.id === preparing.id)?.shipment?.trackingNumber).toBe("T-2");
    expect(markOrderDelivered(preparing.id)).toBe(true);
    expect(markOrderDelivered(preparing.id)).toBe(false);

    const shipment = delivered.shipment;
    expect(shipOrder(delivered.id, "Aras Kargo", "X-9")).toBe(false);
    expect(getSnapshot().orders.find((o) => o.id === delivered.id)?.shipment).toEqual(shipment);
    expect(cancelOrder(delivered.id)).toBe(false);
    expect(cancelOrder("yok")).toBe(false);
  });
});

/**
 * DEMO MODU: DONDURULEN KAYIT BELLEKTEKIYLE AYNI NESNE DEGIL (ek not 10.3)
 *
 * Kayit fonksiyonunun dondurdugu nesne (yeni adres ...) degistirilirse
 * bellekteki veri habersizce (kaydedilmeden, ekran yenilenmeden) degismez.
 */
describe("döndürülen kayıt bellekteki veriden ayrı", () => {
  const address = { userId: "u-bireysel", title: "Ofis", fullName: "Ahmet Yılmaz", phone: "05321111111", city: "Konya", district: "Selçuklu", line: "Adres" };

  it("tarayıcı deposu varken: döndürülen adres değişince bellek ve depo değişmez", () => {
    let stored: string | null = null;
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: { localStorage: { getItem: () => stored, setItem: (_k: string, v: string) => void (stored = v), removeItem: () => {} } },
    });
    const created = addAddress(address);
    if (!created) throw new Error("Adres eklenemedi.");
    created.title = "Değişti";
    expect(getSnapshot().addresses.find((a) => a.id === created.id)?.title).toBe("Ofis");
    expect(stored).toContain('"title":"Ofis"');
  });

  it("depo yokken (yalnızca bellek): döndürülen adres değişince bellek değişmez", () => {
    const created = addAddress({ ...address, title: "Depo" });
    if (!created) throw new Error("Adres eklenemedi.");
    created.title = "Değişti";
    expect(getSnapshot().addresses.find((a) => a.id === created.id)?.title).toBe("Depo");
  });
});
