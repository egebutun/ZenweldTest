import { describe, expect, it } from "vitest";
import { defaultSettings, type Order, type Quote, type SiteDashboardData, type User } from "@zenweld/data";
import { makeRange, parseRange, parseTab, siteDashboard } from "@/lib/admin-stats";
import { product } from "./ornek";

/*
 * Panel ana sayfasi › Ana site sekmesi ve donem secimi (docs/IS-KURALLARI.md
 * › Panel ana sayfasi; KARARLAR K-157). Hesap tek yerdedir: demo modunda
 * tarayicida, veritabani modunda sunucuda (UTC) calisir. Gunler Turkiye
 * saatiyle baslar; tarayiciya yalnizca ekranda gorunen gider.
 */

/** 07.11.2026 10:00 Turkiye saati */
const now = new Date("2026-11-07T10:00:00+03:00");
const tr = (local: string) => Date.parse(`${local}+03:00`);

function order(id: string, createdAt: string, overrides: Partial<Order> = {}): Order {
  return {
    id,
    code: `SIP-2026-${id}`,
    userId: "u1",
    status: "preparing",
    customerName: "Deneme Kişi",
    email: "musteri@ornek.com",
    phone: "05551112233",
    shippingAddress: { city: "Konya" },
    items: [{ productId: "p1", productName: "Ürün", sku: "ZW", quantity: 1, unitPrice: 1200, unitPriceExVat: 1000, vatRate: 20 }],
    total: 1200,
    payment: { method: "card", installments: 1 },
    createdAt,
    ...overrides,
  } as Order;
}

const member = (id: string, createdAt: string, role: User["role"] = "individual"): User =>
  ({ id, role, email: `${id}@ornek.com`, phone: "05559998877", firstName: "Ad", lastName: "Soyad", createdAt }) as User;

const quote = (id: string, createdAt: string, status: Quote["status"]) =>
  ({ id, code: `TKL-${id}`, status, companyName: "Firma", contactName: "Yetkili", email: "teklif@ornek.com", phone: "05550000000", createdAt }) as Quote;

function data(overrides: Partial<SiteDashboardData> = {}): SiteDashboardData {
  return {
    products: [product()],
    categories: [],
    categoryGroups: [],
    retailers: [],
    dealers: [],
    retailerStock: [],
    dealerStock: [],
    settings: defaultSettings,
    orders: [],
    quotes: [],
    users: [],
    events: [],
    news: [],
    returnRequests: [],
    reviews: [],
    supportMessages: [],
    dealerApplications: [],
    ...overrides,
  };
}

describe("Dönem: Gün, Hafta, Ay, Yıl (hepsi son 1)", () => {
  it("bilinmeyen ya da eski seçim (Bugün, 7/30/90 gün) Ay olur", () => {
    expect(parseRange(undefined)).toBe("month");
    expect(parseRange("30")).toBe("month");
    expect(parseRange("today")).toBe("month");
    expect(parseRange("week")).toBe("week");
  });

  it("Gün: şimdiki saat dahil son 24 saat, saatlik; önceki gün aynı saate kadar", () => {
    const r = makeRange("day", now);
    expect(r.bins).toHaveLength(24);
    expect(r.start).toBe(tr("2026-11-06T11:00:00"));
    expect(r.end).toBe(tr("2026-11-07T11:00:00"));
    expect(r.bins[0].label).toBe("11:00");
    expect(r.bins[23].label).toBe("10:00");
    expect(r.prevStart).toBe(tr("2026-11-05T11:00:00"));
    expect(r.prevEnd).toBe(tr("2026-11-06T10:00:00"));
  });

  it("gün sınırı Türkiye saatiyledir (sunucu UTC'de olsa da)", () => {
    // 06.11.2026 22:30 UTC = 07.11.2026 01:30 Türkiye saati: hafta 1–7 Kasım.
    const r = makeRange("week", new Date("2026-11-06T22:30:00Z"));
    expect(r.start).toBe(tr("2026-11-01T00:00:00"));
    expect(r.end).toBe(tr("2026-11-08T00:00:00"));
    expect(r.bins.map((b) => b.label)).toEqual(["1 Kas", "2 Kas", "3 Kas", "4 Kas", "5 Kas", "6 Kas", "7 Kas"]);
    expect(r.bins[6].longLabel).toBe("7 Kasım 2026");
    // Önceki hafta: 25–31 Ekim, son gün 01:30'a kadar.
    expect(r.prevStart).toBe(tr("2026-10-25T00:00:00"));
    expect(r.prevEnd).toBe(tr("2026-10-31T01:30:00"));
  });

  it("Ay: geçen ayın aynı gününden sonraki gün ile bugün arası; kısa ayda ayın sonu sayılır", () => {
    const r = makeRange("month", now);
    expect(r.start).toBe(tr("2026-10-08T00:00:00"));
    expect(r.bins).toHaveLength(31);
    expect(r.text).toBe("8 Eki – 7 Kas 2026");
    // Önceki dönem aynı uzunlukta: 7 Eylül – 7 Ekim 10:00.
    expect(r.prevStart).toBe(tr("2026-09-07T00:00:00"));
    expect(r.prevEnd).toBe(tr("2026-10-07T10:00:00"));
    // 31 Mart: Şubat'ta 31 yok; dönem 1–31 Mart.
    const march = makeRange("month", new Date("2026-03-31T12:00:00+03:00"));
    expect(march.start).toBe(tr("2026-03-01T00:00:00"));
    expect(march.bins).toHaveLength(31);
  });

  it("Yıl: bu ay dahil 12 ay, aylık; önceki dönem bir yıl öncesinin aynı ayları", () => {
    const r = makeRange("year", now);
    expect(r.bins).toHaveLength(12);
    expect(r.start).toBe(tr("2025-12-01T00:00:00"));
    expect(r.end).toBe(tr("2026-12-01T00:00:00"));
    expect(r.bins[0].label).toBe("Ara");
    expect(r.bins[11].longLabel).toBe("Kasım 2026");
    expect(r.prevStart).toBe(tr("2024-12-01T00:00:00"));
    expect(r.prevEnd).toBe(tr("2025-11-07T10:00:00"));
    expect(r.bins[11].prevEnd).toBe(tr("2025-11-07T10:00:00"));
  });

  it("sekme adresten: ?sekme=teknik-servis, yoksa Ana site", () => {
    expect(parseTab("teknik-servis")).toBe("service");
    expect(parseTab(undefined)).toBe("site");
    expect(parseTab("baska")).toBe("site");
  });
});

describe("Ana site: özet şeridi", () => {
  it("ciro ve sipariş iptalleri saymaz; Gün son 24 saattir; önceki 24 saat aynı ana kadar", () => {
    const s = siteDashboard(
      data({
        orders: [
          order("1", "2026-11-06T22:00:00Z"), // 07.11 01:00 Türkiye saati
          order("2", "2026-11-07T06:00:00Z", { total: 800 }), // 07.11 09:00
          order("3", "2026-11-07T05:00:00Z", { status: "cancelled" }),
          order("5", "2026-11-06T08:00:00Z", { total: 5000 }), // 06.11 11:00: dönemin ilk anı
          order("4", "2026-11-06T05:00:00Z", { total: 1000 }), // 06.11 08:00: önceki 24 saatte
          order("6", "2026-11-05T08:00:00Z", { total: 300 }), // 05.11 11:00: önceki dönemin ilk anı
          order("7", "2026-11-06T07:30:00Z", { total: 9000 }), // 06.11 10:30: önceki dönem 10:00'da biter, dönem 11:00'de başlar
        ],
      }),
      "day",
      now,
    );
    expect(s.kpis.revenue).toMatchObject({ value: 7000, prev: 1300 });
    expect(s.kpis.orders).toMatchObject({ value: 3, prev: 2 });
    expect(s.kpis.basket).toMatchObject({ value: 2333.33, prev: 650 });
    // Saatlik dilimler: 07.11 01:00 siparişi "01:00" diliminde.
    const at1 = s.range.bins.findIndex((b) => b.label === "01:00");
    expect(s.revenue.orders[at1]).toBe(1);
    expect(s.revenue.cur.reduce((a, b) => a + b, 0)).toBe(7000);
    expect(s.revenue.prev.reduce((a, b) => a + b, 0)).toBe(1300);
  });

  it("iade oranı = dönemde açılan iade talebi ÷ sipariş; kazanma oranı = kazanılan ÷ (kazanılan + kapanan)", () => {
    const s = siteDashboard(
      data({
        orders: [order("1", "2026-11-05T09:00:00Z"), order("2", "2026-11-05T10:00:00Z"), order("3", "2026-11-05T11:00:00Z"), order("4", "2026-11-05T12:00:00Z")],
        returnRequests: [{ status: "new", createdAt: "2026-11-06T09:00:00Z" }],
        quotes: [quote("1", "2026-11-01T09:00:00Z", "won"), quote("2", "2026-11-01T09:00:00Z", "lost"), quote("3", "2026-11-01T09:00:00Z", "won"), quote("4", "2026-11-01T09:00:00Z", "sent")],
      }),
      "week",
      now,
    );
    expect(s.kpis.returnRate).toMatchObject({ value: 0.25, count: 1 });
    expect(s.kpis.winRate).toMatchObject({ won: 2, lost: 1 });
    expect(s.kpis.winRate.value).toBeCloseTo(2 / 3);
    expect(s.funnel.stages.map((x) => x.count)).toEqual([4, 4, 4, 2]);
    expect(s.funnel.open).toBe(1);
  });

  it("yeni üye: yöneticiler sayılmaz; bireysel ve kurumsal ayrı", () => {
    const s = siteDashboard(
      data({ users: [member("a", "2026-11-05T09:00:00Z"), member("b", "2026-11-05T09:00:00Z", "business"), member("c", "2026-11-05T09:00:00Z", "admin")] }),
      "week",
      now,
    );
    expect(s.kpis.members.value).toBe(2);
    expect(s.members.individual.reduce((a, b) => a + b, 0)).toBe(1);
    expect(s.members.business.reduce((a, b) => a + b, 0)).toBe(1);
  });
});

describe("Ana site: kırılımlar ve işlem bekleyenler", () => {
  it("tekrar alan müşteri: dönemde sipariş verenlerden toplamda birden çok siparişi olanlar", () => {
    const s = siteDashboard(
      data({
        orders: [
          order("1", "2026-11-05T09:00:00Z", { userId: "u1" }),
          order("2", "2026-08-01T09:00:00Z", { userId: "u1" }),
          order("3", "2026-11-05T09:00:00Z", { userId: "u2" }),
          order("4", "2026-08-01T09:00:00Z", { userId: "u2", status: "cancelled" }),
        ],
      }),
      "week",
      now,
    );
    expect(s.repeat).toMatchObject({ buyers: 2, repeat: 1, rate: 0.5 });
  });

  it("hesabını silmiş üyelerin siparişleri (üye kimliği boş) tek bir tekrar alan müşteri sayılmaz (Not 3.6)", () => {
    const s = siteDashboard(
      data({
        orders: [
          order("1", "2026-11-05T09:00:00Z", { userId: undefined }),
          order("2", "2026-08-01T09:00:00Z", { userId: undefined }),
          order("3", "2026-11-05T09:00:00Z", { userId: "u2" }),
        ],
      }),
      "week",
      now,
    );
    expect(s.repeat).toMatchObject({ buyers: 1, repeat: 0 });
  });

  it("kupon kullanımı: kuponlu sipariş, payı, toplam indirim, en çok kullanılan kodlar", () => {
    const coupon = (code: string, discount: number) => ({ couponId: code, code, discount });
    const s = siteDashboard(
      data({
        orders: [
          order("1", "2026-11-05T09:00:00Z", { coupon: coupon("YAZ10", 100) }),
          order("2", "2026-11-05T09:00:00Z", { coupon: coupon("YAZ10", 50) }),
          order("3", "2026-11-05T09:00:00Z", { coupon: coupon("ILK", 200) }),
          order("4", "2026-11-05T09:00:00Z"),
        ],
      }),
      "week",
      now,
    );
    expect(s.coupons).toEqual({ orders: 3, share: 0.75, discount: 350, top: [{ code: "YAZ10", count: 2, discount: 150 }, { code: "ILK", count: 1, discount: 200 }] });
  });

  it("işlem bekleyenler dönemden bağımsızdır", () => {
    const s = siteDashboard(
      data({
        orders: [order("1", "2025-01-01T09:00:00Z", { status: "awaiting_payment" }), order("2", "2025-01-01T09:00:00Z"), order("3", "2025-01-01T09:00:00Z", { status: "delivered" })],
        quotes: [quote("1", "2025-01-01T09:00:00Z", "new"), quote("2", "2025-01-01T09:00:00Z", "reviewing")],
        returnRequests: [
          { status: "new", createdAt: "2025-01-01T09:00:00Z" },
          { status: "reviewing", createdAt: "2025-01-01T09:00:00Z" },
          { status: "approved", createdAt: "2025-01-01T09:00:00Z" },
        ],
        reviews: [{ approved: false }, { approved: true }],
        supportMessages: [{ status: "new" }, { status: "answered" }],
        dealerApplications: [{ status: "new" }, { status: "reviewing" }],
      }),
      "day",
      now,
    );
    expect(s.pending).toEqual({ awaitingPayment: 1, preparing: 1, newQuotes: 1, returns: 2, reviews: 1, messages: 1, applications: 1, noOnlineStock: 1 });
  });
});

describe("Sonuç yalnızca ekranda görüneni taşır", () => {
  const s = siteDashboard(
    data({ orders: [order("1", "2026-11-05T09:00:00Z")], users: [member("u1", "2026-11-05T09:00:00Z")], quotes: [quote("q1", "2026-11-05T09:00:00Z", "new")] }),
    "month",
    now,
  );

  it("son kayıtlar ve toplamlar hesaplanır", () => {
    expect(s.totals).toEqual({ orders: 1, quotes: 1 });
    expect(s.members.total).toBe(1);
    expect(s.recentOrders).toEqual([{ id: "1", code: "SIP-2026-1", customerName: "Deneme Kişi", total: 1200, status: "preparing", createdAt: "2026-11-05T09:00:00Z" }]);
    expect(s.recentQuotes).toEqual([{ id: "q1", code: "TKL-q1", name: "Firma", status: "new", createdAt: "2026-11-05T09:00:00Z" }]);
  });

  it("e-posta, telefon ve adres sonuca girmez", () => {
    const json = JSON.stringify(s);
    for (const secret of ["musteri@ornek.com", "u1@ornek.com", "teklif@ornek.com", "05551112233", "05559998877", "05550000000"]) {
      expect(json).not.toContain(secret);
    }
  });

  it("online satıcıda stoğu olmayan aktif ürünler sayılır, ilk 12'si listelenir", () => {
    const products = Array.from({ length: 14 }, (_, i) => product({ id: `p${i}`, name: `Ürün ${i}` }));
    const r = siteDashboard(data({ products }), "month", now);
    expect(r.pending.noOnlineStock).toBe(14);
    expect(r.noOnlineStock).toHaveLength(12);
    expect(r.noOnlineStock[0]).toEqual({ id: "p0", name: "Ürün 0" });
  });
});
