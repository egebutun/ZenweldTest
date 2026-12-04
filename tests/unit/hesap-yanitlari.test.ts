import { describe, expect, it } from "vitest";
import { createSeedDatabase, memberOrder, memberQuote, memberReturnRequest, publicPos, type ReturnRequest } from "@zenweld/data";
import { ordersForUser, quotesForUser, returnRequestsForOrder } from "@zenweld/store";

/**
 * HESABIM: PANELIN IC BILGILERI UYEYE GITMEZ (docs/IS-KURALLARI.md ›
 * 16. Üyelik ve oturum › Hesabım'a giden bilgi)
 *
 * Teklifin ic notu ve atanan temsilcisi, siparisin ve iade talebinin ic notu
 * Hesabim sayfalarina gitmez; demo modunda da sunucunun yanitiyla ayni.
 */

const db = createSeedDatabase();
const quote = { ...db.quotes.find((q) => q.userId)!, adminNote: "İç not", assignedTo: "Ayşe Temsilci" };
const order = { ...db.orders.find((o) => o.userId)!, adminNote: "İç not" };
const request: ReturnRequest = {
  id: "r1",
  code: "IAD-2026-0001",
  orderId: order.id,
  orderCode: order.code,
  userId: order.userId!,
  customerName: "Ad Soyad",
  email: "a@ornek.com",
  phone: "05550000000",
  items: [],
  reason: "other",
  status: "new",
  adminNote: "İç not",
  createdAt: "2026-11-10T10:00:00+03:00",
  updatedAt: "2026-11-10T10:00:00+03:00",
};

describe("Hesabım'a giden bilgi", () => {
  it("teklif: iç not ve atanan temsilci yok; geri kalanı aynı; paneldeki kayıt değişmez", () => {
    const view = memberQuote(quote);
    expect(view).not.toHaveProperty("adminNote");
    expect(view).not.toHaveProperty("assignedTo");
    expect({ ...view, adminNote: quote.adminNote, assignedTo: quote.assignedTo }).toEqual(quote);
    expect(quote.adminNote).toBe("İç not");
  });

  it("sipariş ve iade talebi: iç not yok", () => {
    expect(memberOrder(order)).not.toHaveProperty("adminNote");
    // Kartla sipariste POS ve komisyon da gitmez (IS-KURALLARI › 5); paneldeki kayit degismez.
    const card = db.orders.find((o) => o.userId && o.payment.method === "card" && o.payment.commissionPercent !== undefined)!;
    const view = memberOrder(card);
    for (const key of ["posId", "posName", "commissionPercent"]) expect(view.payment).not.toHaveProperty(key);
    expect(view.payment).toMatchObject({ method: "card", installments: card.payment.installments, cardLast4: card.payment.cardLast4 });
    expect(card.payment.posId).toBeTruthy();
    expect(memberOrder(order)).toMatchObject({ code: order.code, total: order.total, history: order.history });
    expect(memberReturnRequest(request)).not.toHaveProperty("adminNote");
    expect(memberReturnRequest(request)).toMatchObject({ code: request.code, status: "new" });
  });

  it("siteye giden POS: mağaza numarası, POS adı ve komisyonlar yok; taksitler aynı", () => {
    for (const pos of db.settings.shop.pos) {
      const view = publicPos(pos);
      expect([view.merchantNo, view.posName, view.commissions]).toEqual(["", "", []]);
      expect({ ...view, merchantNo: pos.merchantNo, posName: pos.posName, commissions: pos.commissions }).toEqual(pos);
    }
  });

  it("demo modu: üyenin teklif, sipariş ve iade listeleri de iç not ve temsilci olmadan gelir", () => {
    const data = { ...db, quotes: [quote], orders: [order], returnRequests: [request] };
    expect(quotesForUser(quote.userId!, data)).toEqual([memberQuote(quote)]);
    expect(ordersForUser(order.userId!, data)).toEqual([memberOrder(order)]);
    expect(returnRequestsForOrder(order.id, data)).toEqual([memberReturnRequest(request)]);
  });
});
