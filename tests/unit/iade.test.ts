import { describe, expect, it } from "vitest";
import {
  canRequestReturn,
  returnDeadline,
  returnableQuantities,
  turkeyYear,
  validReturnItems,
  type Order,
  type ReturnRequest,
  type User,
} from "@zenweld/data";
import { createReturnRequest, getSnapshot, mutate, saveReturnRequest } from "@zenweld/store";

/* docs/IS-KURALLARI.md › İade (cayma) talebi, KARARLAR K-65 */

const delivered = new Date("2026-03-10T15:00:00+03:00"); // 10.03.2026 15:00 (Türkiye saati)

function order(overrides: Partial<Order> = {}): Order {
  return {
    id: "o-iade",
    code: "SIP-2026-99999",
    userId: "u-iade",
    status: "delivered",
    customerName: "Deneme Kişi",
    email: "iade@ornek.com",
    phone: "05551112233",
    items: [
      { productId: "p1", productName: "Torç", sku: "ZW-TORC", quantity: 2, unitPrice: 1200, unitPriceExVat: 1000, vatRate: 20 },
      { productId: "p2", productName: "Maske", sku: "ZW-MASK", quantity: 1, unitPrice: 600, unitPriceExVat: 500, vatRate: 20 },
    ],
    shipment: { carrier: "Kargo", trackingNumber: "1", shippedAt: delivered.toISOString(), deliveredAt: delivered.toISOString() },
    history: [{ status: "delivered", at: delivered.toISOString() }],
    ...overrides,
  } as Order;
}

const request = (overrides: Partial<ReturnRequest> = {}): ReturnRequest =>
  ({
    id: "r1",
    orderId: "o-iade",
    status: "new",
    items: [{ line: 0, productId: "p1", productName: "Torç", sku: "ZW-TORC", quantity: 1 }],
    ...overrides,
  }) as ReturnRequest;

describe("İade süresi", () => {
  it("son gün: teslim günü + 14 gün, o günün sonu (Türkiye saati)", () => {
    expect(returnDeadline(order())).toEqual(new Date("2026-03-24T23:59:59.999+03:00"));
  });

  it("14. günün sonuna kadar talep açılır, ertesi gün açılmaz", () => {
    expect(canRequestReturn(order(), [], new Date("2026-03-24T23:59:00+03:00"))).toBe(true);
    expect(canRequestReturn(order(), [], new Date("2026-03-25T00:00:01+03:00"))).toBe(false);
    // Sunucu UTC'de calisir: 24.03 21:00 UTC, Turkiye'de 25.03 00:00'dir.
    expect(canRequestReturn(order(), [], new Date("2026-03-24T21:00:01Z"))).toBe(false);
  });

  it("teslim tarihi kargo kaydında yoksa durum geçmişinden okunur", () => {
    const noShipment = order({ shipment: undefined });
    expect(returnDeadline(noShipment)).toEqual(new Date("2026-03-24T23:59:59.999+03:00"));
  });
});

describe("Kim, hangi siparişte talep açabilir", () => {
  const during = new Date("2026-03-12T12:00:00+03:00");

  it("üye türü kurala girmez: bireysel ve kurumsal üye aynı kurala bağlı (K-65)", () => {
    expect(canRequestReturn(order(), [], during)).toBe(true);
  });

  it("yalnızca teslim edilmiş siparişte", () => {
    expect(canRequestReturn(order({ status: "shipped" }), [], during)).toBe(false);
  });

  it("açık talep (Yeni, İnceleniyor) varken yeni talep açılmaz", () => {
    expect(canRequestReturn(order(), [request({ status: "new" })], during)).toBe(false);
    expect(canRequestReturn(order(), [request({ status: "reviewing" })], during)).toBe(false);
  });

  it("reddedilen talepten sonra yeniden açılır; reddedilen adetler iade edilebilir kalır", () => {
    const rejected = request({ status: "rejected", items: [{ line: 0, quantity: 2 } as ReturnRequest["items"][0]] });
    expect(canRequestReturn(order(), [rejected], during)).toBe(true);
    expect(returnableQuantities(order(), [rejected])).toEqual([2, 1]);
  });

  it("onaylanan adetler düşer; bütün ürünler iade edildiyse talep açılmaz", () => {
    const partly = request({ status: "approved" });
    expect(returnableQuantities(order(), [partly])).toEqual([1, 1]);
    expect(canRequestReturn(order(), [partly], during)).toBe(true);
    const all = request({
      status: "approved",
      items: [
        { line: 0, quantity: 2 } as ReturnRequest["items"][0],
        { line: 1, quantity: 1 } as ReturnRequest["items"][0],
      ],
    });
    expect(canRequestReturn(order(), [all], during)).toBe(false);
  });
});

describe("İade talebi kaydı", () => {
  // Tarayicisiz veritabanina, simdi teslim edilmis bir siparis ve uye eklenir.
  const now = new Date().toISOString();
  const member = { id: "u-iade", role: "individual", email: "iade@ornek.com" } as User;
  mutate((db) => {
    db.users.push(member, { ...member, id: "u-firma", role: "business", email: "firma@ornek.com" });
    db.orders.push(
      order({ shipment: undefined, history: [{ status: "delivered", at: now }] }),
      order({ id: "o-firma", userId: "u-firma", shipment: undefined, history: [{ status: "delivered", at: now }] }),
    );
  });
  const input = {
    orderId: "o-iade",
    orderCode: "SIP-2026-99999",
    userId: "u-iade",
    customerName: "Deneme Kişi",
    email: "iade@ornek.com",
    phone: "05551112233",
    items: [{ line: 0, productId: "p1", productName: "Torç", sku: "ZW-TORC", quantity: 1 }],
    reason: "defective" as const,
  };

  it("numara IAD-<yıl>-<4 hane>, durum Yeni", () => {
    const created = createReturnRequest(input);
    expect(created).not.toBe(false);
    if (!created) return;
    expect(created.code).toMatch(new RegExp(`^IAD-${turkeyYear(new Date())}-\\d{4}$`));
    expect(created.status).toBe("new");

    // Acik talep varken ikincisi acilmaz; reddedilince acilir.
    expect(createReturnRequest(input)).toBe(false);
    saveReturnRequest({ ...created, status: "rejected" });
    expect(createReturnRequest(input)).not.toBe(false);
  });

  it("siparişteki adetten fazlası ve başkasının siparişi reddedilir; kurumsal üye kendi siparişi için açar", () => {
    mutate((db) => {
      db.returnRequests = db.returnRequests.filter((r) => r.orderId !== "o-iade");
    });
    expect(createReturnRequest({ ...input, items: [{ ...input.items[0], quantity: 3 }] })).toBe(false);
    expect(createReturnRequest({ ...input, items: [] })).toBe(false);
    expect(createReturnRequest({ ...input, userId: "u-firma" })).toBe(false);
    expect(createReturnRequest({ ...input, orderId: "o-firma", userId: "u-firma" })).not.toBe(false);
  });

  it("aynı satır iki kez gelirse sipariş adedinden fazlası kabul edilmez (iki mod aynı denetim; kod incelemesi 9.6)", () => {
    // Satir 1 (Maske) sipariste 1 adet.
    expect(validReturnItems(order(), [], [{ line: 1, quantity: 1 }])).toBe(true);
    expect(validReturnItems(order(), [], [{ line: 1, quantity: 1 }, { line: 1, quantity: 1 }])).toBe(false);
    expect(validReturnItems(order(), [], [{ line: 0, quantity: 2 }, { line: 1, quantity: 1 }])).toBe(true);
    expect(validReturnItems(order(), [], [{ line: 2, quantity: 1 }])).toBe(false);
    expect(validReturnItems(order(), [], [{ line: 0, quantity: 1.5 }])).toBe(false);
    expect(validReturnItems(order(), [], [])).toBe(false);

    mutate((db) => {
      db.returnRequests = db.returnRequests.filter((r) => r.orderId !== "o-iade");
    });
    const mask = { line: 1, productId: "p2", productName: "Maske", sku: "ZW-MASK", quantity: 1 };
    expect(createReturnRequest({ ...input, items: [mask, mask] })).toBe(false);
    expect(createReturnRequest({ ...input, items: [mask] })).not.toBe(false);
  });

  it("reddedilmiş talep, diğer taleplerle birlikte sipariş adedini aşıyorsa panelde yeniden açılmaz (kod incelemesi 1.5)", () => {
    mutate((db) => {
      db.returnRequests = db.returnRequests.filter((r) => r.orderId !== "o-iade");
    });
    const two = { ...input, items: [{ ...input.items[0], quantity: 2 }] };
    const a = createReturnRequest(two);
    if (!a) throw new Error("A açılamadı");
    expect(saveReturnRequest({ ...a, status: "rejected" })).toBe("ok");
    const b = createReturnRequest(two);
    if (!b) throw new Error("B açılamadı");
    expect(saveReturnRequest({ ...a, status: "approved" })).toBe("adet");
    expect(getSnapshot().returnRequests.find((r) => r.id === a.id)?.status).toBe("rejected");
    expect(saveReturnRequest({ ...b, status: "rejected" })).toBe("ok");
    expect(saveReturnRequest({ ...a, status: "approved" })).toBe("ok");
  });
});
