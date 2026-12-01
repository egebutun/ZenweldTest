import {
  productsWithoutOnlineStock,
  type DealerApplication,
  type Order,
  type ProductReview,
  type ReturnRequest,
  type SupportMessage,
  type ZenweldDatabase,
} from "@zenweld/data";
import { newestFirst as byNewest } from "@zenweld/utils";

/**
 * YONETIM PANELI ANA SAYFASI — DONEM VE ANA SITE HESAPLARI
 *
 * Ana sayfada iki sekme vardir: Ana site (bu dosya) ve Teknik Servis
 * (lib/service-stats.ts). Ikisi de sayfanin ustundeki ayni donem
 * seciminden beslenir: Gun, Hafta, Ay, Yil; hepsi "son 1" (KARARLAR K-157).
 * Degisimler bir onceki esit donemin ayni anina kadarki kismiyla
 * karsilastirilir.
 *
 * Ciro: iptal edilmeyen siparislerin musteriden tahsil edilen toplami
 * (KDV ve vade farki dahil). Siparisin tarihi: olusturuldugu an.
 *
 * Hesap tek yerdedir: demo modunda tarayicida, veritabani modunda sunucuda
 * calisir; tarayiciya yalnizca sonuc gider. Gunler Turkiye saatiyle
 * baslar (UTC+3; Turkiye 2016'dan beri yaz-kis saati uygulamaz); sunucu
 * (UTC) ile tarayici ayni sonucu verir.
 */

/* ------------------------------------------------------------------ */
/* Donem                                                               */
/* ------------------------------------------------------------------ */

export type RangeKey = "day" | "week" | "month" | "year";

/** Secimin hatirlandigi cerez: sunucu da okur (veritabani modunda hesap orada). */
export const RANGE_COOKIE = "zw_panel_aralik";
export const DEFAULT_RANGE: RangeKey = "month";

/** Bilinmeyen ya da eski secim (Bugun, 7/30/90 gun) varsayilana doner. */
export function parseRange(value: string | undefined): RangeKey {
  return value === "day" || value === "week" || value === "month" || value === "year" ? value : DEFAULT_RANGE;
}

export const RANGES: { key: RangeKey; label: string; title: string }[] = [
  { key: "day", label: "Gün", title: "Son 1 gün (24 saat)" },
  { key: "week", label: "Hafta", title: "Son 1 hafta (bugün dahil 7 gün)" },
  { key: "month", label: "Ay", title: "Son 1 ay" },
  { key: "year", label: "Yıl", title: "Son 1 yıl (bu ay dahil 12 ay)" },
];

export interface Bin {
  start: number;
  end: number;
  /** Onceki donemde karsiligi; son dilim, simdiki anin karsiligina kadar */
  prevStart: number;
  prevEnd: number;
  /** Eksende: "14:00", "18 Eki", "Oca" */
  label: string;
  /** Ipucunda: "1 Ara 14:00–15:00", "18 Ekim 2026", "Ocak 2026" */
  longLabel: string;
}

export interface DateRange {
  key: RangeKey;
  /** "Son 1 ay" */
  name: string;
  start: number;
  end: number;
  /**
   * Karsilastirilan onceki donem: ayni uzunlukta ve simdiki anin
   * karsiligina kadar. Ay secilip bugun 09:00'sa onceki ayin ayni gununun
   * 09:00'ina kadar; boylece suren gun tam bir gunle karsilastirilmaz.
   */
  prevStart: number;
  prevEnd: number;
  bins: Bin[];
  /** "Saatlik" | "Günlük" | "Aylık" */
  binName: string;
  /** Ekranda: "2 Kas – 1 Ara 2026" */
  text: string;
  prevText: string;
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const OFFSET = 3 * HOUR;
const TIME_ZONE = "Europe/Istanbul";
const dayFmt = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: TIME_ZONE });
const longDayFmt = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: TIME_ZONE });
const monthFmt = new Intl.DateTimeFormat("tr-TR", { month: "short", timeZone: TIME_ZONE });
const monthYearFmt = new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric", timeZone: TIME_ZONE });
const shortMonthYearFmt = new Intl.DateTimeFormat("tr-TR", { month: "short", year: "numeric", timeZone: TIME_ZONE });
const dateKeyFmt = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: TIME_ZONE });

/** Turkiye saatiyle tarih: "YYYY-AA-GG". */
export const istanbulDateKey = (at: Date | number) => dateKeyFmt.format(at);

/** Turkiye saatinin alanlari (yil, ay 0'dan, gun, saat). */
function local(ms: number) {
  const d = new Date(ms + OFFSET);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours(), rest: d.getUTCMinutes() * 60_000 + d.getUTCSeconds() * 1000 + d.getUTCMilliseconds() };
}

/** Turkiye saatiyle verilen an (tasan ay ve gun bir sonrakine gecer). */
const fromLocal = (y: number, m: number, d: number, h = 0) => Date.UTC(y, m, d, h) - OFFSET;

const pad = (n: number) => String(n).padStart(2, "0");
const hourOf = (ms: number) => `${pad(local(ms).h)}:00`;
const clock = (ms: number) => {
  const l = local(ms);
  return `${pad(l.h)}:${pad(Math.floor(l.rest / 60_000))}`;
};

/** "2 Kas – 1 Ara 2026"; yillar farkliysa iki tarafta da yil. */
function daySpan(from: number, to: number) {
  const a = local(from).y;
  const b = local(to).y;
  return a === b ? `${dayFmt.format(from)} – ${dayFmt.format(to)} ${b}` : `${dayFmt.format(from)} ${a} – ${dayFmt.format(to)} ${b}`;
}

export function makeRange(key: RangeKey, now: Date): DateRange {
  const t = now.getTime();
  const n = local(t);
  const spans: [number, number][] = [];
  let shift: (ms: number) => number;

  if (key === "day") {
    // Son 24 saat: simdiki saat dahil 24 saatlik dilim.
    const end = fromLocal(n.y, n.m, n.d, n.h + 1);
    for (let s = end - 24 * HOUR; s < end; s += HOUR) spans.push([s, s + HOUR]);
    shift = (ms) => ms - DAY;
  } else if (key === "week") {
    // Bugun dahil 7 gun.
    const end = fromLocal(n.y, n.m, n.d + 1);
    for (let s = end - 7 * DAY; s < end; s += DAY) spans.push([s, s + DAY]);
    shift = (ms) => ms - 7 * DAY;
  } else if (key === "month") {
    // Gecen ayin ayni gununden sonraki gun ile bugun arasi (o ay kisaysa ayin son gunu sayilir).
    const end = fromLocal(n.y, n.m, n.d + 1);
    const lastOfPrevMonth = new Date(Date.UTC(n.y, n.m, 0)).getUTCDate();
    const start = fromLocal(n.y, n.m - 1, Math.min(n.d, lastOfPrevMonth) + 1);
    for (let s = start; s < end; s += DAY) spans.push([s, s + DAY]);
    const length = end - start;
    shift = (ms) => ms - length;
  } else {
    // Bu ay dahil 12 ay; onceki donem bir yil oncesinin ayni aylari.
    for (let i = 11; i >= 0; i--) spans.push([fromLocal(n.y, n.m - i, 1), fromLocal(n.y, n.m - i + 1, 1)]);
    shift = (ms) => {
      const l = local(ms);
      return fromLocal(l.y - 1, l.m, l.d, l.h) + l.rest;
    };
  }

  const start = spans[0][0];
  const end = spans[spans.length - 1][1];
  const prevStart = shift(start);
  const prevEnd = shift(Math.min(t, end));
  const bins: Bin[] = spans.map(([s, e]) => ({
    start: s,
    end: e,
    prevStart: shift(s),
    prevEnd: Math.min(shift(e), prevEnd),
    label: key === "day" ? hourOf(s) : key === "year" ? monthFmt.format(s) : dayFmt.format(s),
    longLabel:
      key === "day"
        ? `${dayFmt.format(s)} ${hourOf(s)}–${hourOf(e)}`
        : key === "year"
          ? monthYearFmt.format(s)
          : longDayFmt.format(s),
  }));

  const text =
    key === "day"
      ? `${dayFmt.format(start)} ${hourOf(start)} – ${dayFmt.format(t)} ${clock(t)}`
      : key === "year"
        ? `${shortMonthYearFmt.format(start)} – ${shortMonthYearFmt.format(t)}`
        : daySpan(start, t);
  const prevText =
    key === "day"
      ? `${dayFmt.format(prevStart)} ${hourOf(prevStart)} – ${dayFmt.format(prevEnd)} ${clock(prevEnd)}`
      : key === "year"
        ? `${shortMonthYearFmt.format(prevStart)} – ${shortMonthYearFmt.format(prevEnd)}`
        : daySpan(prevStart, prevEnd);

  return {
    key,
    name: { day: "Son 1 gün", week: "Son 1 hafta", month: "Son 1 ay", year: "Son 1 yıl" }[key],
    start,
    end,
    prevStart,
    prevEnd,
    bins,
    binName: key === "day" ? "Saatlik" : key === "year" ? "Aylık" : "Günlük",
    text,
    prevText,
  };
}

/* ------------------------------------------------------------------ */
/* Ortak yardimcilar (Teknik Servis sekmesi de kullanir)               */
/* ------------------------------------------------------------------ */

const time = (iso: string) => Date.parse(iso);
export const within = (iso: string | undefined, a: number, b: number) => {
  if (!iso) return false;
  const t = time(iso);
  return t >= a && t < b;
};
export const inPeriod = (range: DateRange, iso: string | undefined) => within(iso, range.start, range.end);
export const inPrevPeriod = (range: DateRange, iso: string | undefined) => within(iso, range.prevStart, range.prevEnd);

export const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
export const round2 = (n: number) => Math.round(n * 100) / 100;
export const average = (xs: number[]) => (xs.length ? sum(xs) / xs.length : null);
export const ratio = (a: number, b: number) => (b > 0 ? a / b : null);

export const top = <T>(entries: [string, T][], by: (v: T) => number, n: number) =>
  entries.sort((a, b) => by(b[1]) - by(a[1]) || a[0].localeCompare(b[0], "tr")).slice(0, n);

/** Bir sayi: bu donem, onceki donem ve donem dilimlerindeki degerler (kucuk cizgi). */
export interface Metric {
  value: number;
  prev: number;
  spark: number[];
}

/** Oran ya da ortalama: kayit yoksa null. */
export interface RateMetric {
  value: number | null;
  prev: number | null;
}

/**
 * Kayitlarin donem dilimlerine ve onceki donemin karsilik gelen dilimlerine
 * dagitilmasi. value verilmezse kayit sayilir.
 */
export function binned<T>(range: DateRange, items: readonly T[], at: (x: T) => string | undefined, value: (x: T) => number = () => 1) {
  const cur = range.bins.map(() => 0);
  const prev = range.bins.map(() => 0);
  for (const x of items) {
    const iso = at(x);
    if (!iso) continue;
    const ms = time(iso);
    if (ms >= range.start && ms < range.end) {
      const i = range.bins.findIndex((b) => ms >= b.start && ms < b.end);
      if (i >= 0) cur[i] += value(x);
    } else if (ms >= range.prevStart && ms < range.prevEnd) {
      const i = range.bins.findIndex((b) => ms >= b.prevStart && ms < b.prevEnd);
      if (i >= 0) prev[i] += value(x);
    }
  }
  return { cur, prev };
}

export const metricOf = (b: { cur: number[]; prev: number[] }): Metric => ({
  value: round2(sum(b.cur)),
  prev: round2(sum(b.prev)),
  spark: b.cur.map(round2),
});

/* ------------------------------------------------------------------ */
/* Ana site sekmesi                                                    */
/* ------------------------------------------------------------------ */

/** Ana site sekmesinin hesabinda kullanilan kayitlar. Form kayitlarindan yalnizca durum gerekir. */
export type SiteDashboardData = Pick<
  ZenweldDatabase,
  | "products"
  | "categories"
  | "categoryGroups"
  | "retailers"
  | "dealers"
  | "retailerStock"
  | "dealerStock"
  | "settings"
  | "orders"
  | "quotes"
  | "users"
  | "events"
  | "news"
> & {
  returnRequests: Pick<ReturnRequest, "status" | "createdAt">[];
  reviews: Pick<ProductReview, "approved">[];
  supportMessages: Pick<SupportMessage, "status">[];
  dealerApplications: Pick<DealerApplication, "status">[];
};

const newestFirst = <T extends { createdAt: string }>(xs: readonly T[]) => [...xs].sort((a, b) => byNewest(a.createdAt, b.createdAt));
const isSold = (o: Pick<Order, "status">) => o.status !== "cancelled";

/**
 * Ana site sekmesinin tamami. Yalnizca ekranda gorunenler doner: uyelerin
 * ve musterilerin e-posta, telefon ve adresleri donmez.
 */
export function siteDashboard(data: SiteDashboardData, rangeKey: RangeKey, now: Date) {
  const range = makeRange(rangeKey, now);
  const cur = (iso: string | undefined) => inPeriod(range, iso);
  const prev = (iso: string | undefined) => inPrevPeriod(range, iso);

  /* Siparis ve ciro */
  const sold = data.orders.filter(isSold);
  const soldCur = sold.filter((o) => cur(o.createdAt));
  const soldPrev = sold.filter((o) => prev(o.createdAt));
  const revenueBins = binned(range, sold, (o) => o.createdAt, (o) => o.total);
  const orderBins = binned(range, sold, (o) => o.createdAt);
  const revenue = metricOf(revenueBins);
  const orders = metricOf(orderBins);
  const basketSpark = revenueBins.cur.map((r, i) => (orderBins.cur[i] ? round2(r / orderBins.cur[i]) : 0));

  /* Iade orani: donemde acilan iade talebi ÷ donemdeki siparis (iptal haric) */
  const returnsCur = data.returnRequests.filter((r) => cur(r.createdAt)).length;
  const returnsPrev = data.returnRequests.filter((r) => prev(r.createdAt)).length;

  /* Yeni uyeler (yoneticiler sayilmaz) */
  const members = data.users.filter((u) => u.role !== "admin");
  const memberBins = binned(range, members, (u) => u.createdAt);
  const individualBins = binned(range, members.filter((u) => u.role === "individual"), (u) => u.createdAt).cur;
  const businessBins = binned(range, members.filter((u) => u.role === "business"), (u) => u.createdAt).cur;

  /* Teklif hunisi: donemde gelen tekliflerin bugunku durumu */
  const funnelOf = (quotes: typeof data.quotes) => {
    const won = quotes.filter((q) => q.status === "won").length;
    const lost = quotes.filter((q) => q.status === "lost").length;
    return {
      stages: [
        { label: "Gelen talep", count: quotes.length },
        { label: "İncelenen", count: quotes.filter((q) => q.status !== "new").length },
        { label: "Teklif verilen", count: quotes.filter((q) => q.status === "sent" || q.status === "won" || q.status === "lost").length },
        { label: "Kazanılan", count: won },
      ],
      won,
      lost,
      open: quotes.filter((q) => q.status === "sent").length,
      /** Sonuclanan tekliflerde kazanma orani */
      winRate: ratio(won, won + lost),
    };
  };
  const funnel = funnelOf(data.quotes.filter((q) => cur(q.createdAt)));
  const funnelPrev = funnelOf(data.quotes.filter((q) => prev(q.createdAt)));

  /* Urun ve grup bazinda satis */
  const productById = new Map(data.products.map((p) => [p.id, p]));
  const groupOf = new Map(data.categories.map((c) => [c.slug, c.group]));
  const groupName = new Map(data.categoryGroups.map((g) => [g.slug, g.name]));
  const byProduct = new Map<string, { name: string; qty: number; revenue: number }>();
  const byGroup = new Map<string, number>();
  for (const o of soldCur) {
    for (const i of o.items) {
      const line = i.unitPrice * i.quantity;
      const row = byProduct.get(i.productId) ?? { name: i.productName, qty: 0, revenue: 0 };
      row.qty += i.quantity;
      row.revenue += line;
      byProduct.set(i.productId, row);
      const slug = productById.get(i.productId)?.categorySlug ?? "";
      const g = groupName.get(groupOf.get(slug) ?? "") ?? "Diğer";
      byGroup.set(g, (byGroup.get(g) ?? 0) + line);
    }
  }
  const productRows = [...byProduct.entries()];
  const topByRevenue = top([...productRows], (v) => v.revenue, 8).map(([id, v]) => ({ id, ...v, revenue: round2(v.revenue) }));
  const topByQty = top([...productRows], (v) => v.qty, 8).map(([id, v]) => ({ id, ...v, revenue: round2(v.revenue) }));
  const groups = top([...byGroup.entries()], (v) => v, 12).map(([name, value]) => ({ name, value: round2(value) }));

  /* Odeme yontemi ve taksit */
  const card1 = soldCur.filter((o) => o.payment.method === "card" && (o.payment.installments ?? 1) === 1);
  const cardN = soldCur.filter((o) => o.payment.method === "card" && (o.payment.installments ?? 1) > 1);
  const transfer = soldCur.filter((o) => o.payment.method === "transfer");
  const payment = {
    parts: [
      { key: "card1", label: "Kart, tek çekim", count: card1.length, revenue: round2(sum(card1.map((o) => o.total))) },
      { key: "cardN", label: "Kart, taksitli", count: cardN.length, revenue: round2(sum(cardN.map((o) => o.total))) },
      { key: "transfer", label: "Havale / EFT", count: transfer.length, revenue: round2(sum(transfer.map((o) => o.total))) },
    ],
    installments: [...new Set(cardN.map((o) => o.payment.installments ?? 1))]
      .sort((a, b) => a - b)
      .map((n) => ({ n, count: cardN.filter((o) => o.payment.installments === n).length })),
  };

  /* Kupon kullanimi */
  const withCoupon = soldCur.filter((o) => o.coupon);
  const byCoupon = new Map<string, { count: number; discount: number }>();
  for (const o of withCoupon) {
    const row = byCoupon.get(o.coupon!.code) ?? { count: 0, discount: 0 };
    row.count += 1;
    row.discount += o.coupon!.discount;
    byCoupon.set(o.coupon!.code, row);
  }
  const coupons = {
    orders: withCoupon.length,
    share: ratio(withCoupon.length, soldCur.length),
    discount: round2(sum(withCoupon.map((o) => o.coupon!.discount))),
    top: top([...byCoupon.entries()], (v) => v.count, 5).map(([code, v]) => ({ code, count: v.count, discount: round2(v.discount) })),
  };

  /* Tekrar alan musteri: donemde siparis veren uyelerden donemin sonuna kadar birden cok siparisi olanlar */
  const buyers = new Set(soldCur.map((o) => o.userId));
  const lifetime = new Map<string, number>();
  for (const o of sold) if (time(o.createdAt) < range.end) lifetime.set(o.userId, (lifetime.get(o.userId) ?? 0) + 1);
  const repeatBuyers = [...buyers].filter((u) => (lifetime.get(u) ?? 0) > 1).length;

  /* Iller (teslimat adresi) */
  const byCity = new Map<string, { orders: number; revenue: number }>();
  for (const o of soldCur) {
    const c = o.shippingAddress.city;
    const row = byCity.get(c) ?? { orders: 0, revenue: 0 };
    row.orders += 1;
    row.revenue += o.total;
    byCity.set(c, row);
  }
  const cities = top([...byCity.entries()], (v) => v.orders, 8).map(([name, v]) => ({ name, orders: v.orders, revenue: round2(v.revenue) }));

  /* Islem bekleyenler: tarihten bagimsiz, su anki durum */
  const noOnlineStock = productsWithoutOnlineStock(data, now.getTime());
  const pending = {
    awaitingPayment: data.orders.filter((o) => o.status === "awaiting_payment").length,
    preparing: data.orders.filter((o) => o.status === "preparing").length,
    newQuotes: data.quotes.filter((q) => q.status === "new").length,
    returns: data.returnRequests.filter((r) => r.status === "new" || r.status === "reviewing").length,
    reviews: data.reviews.filter((r) => !r.approved).length,
    messages: data.supportMessages.filter((m) => m.status === "new").length,
    applications: data.dealerApplications.filter((a) => a.status === "new").length,
    noOnlineStock: noOnlineStock.length,
  };

  const today = istanbulDateKey(now);
  return {
    range,
    kpis: {
      revenue,
      orders,
      basket: {
        value: soldCur.length ? round2(revenue.value / soldCur.length) : null,
        prev: soldPrev.length ? round2(revenue.prev / soldPrev.length) : null,
        spark: basketSpark,
      },
      returnRate: { value: ratio(returnsCur, soldCur.length), prev: ratio(returnsPrev, soldPrev.length), count: returnsCur },
      members: metricOf(memberBins),
      winRate: { value: funnel.winRate, prev: funnelPrev.winRate, won: funnel.won, lost: funnel.lost },
    },
    revenue: { cur: revenueBins.cur.map(round2), prev: revenueBins.prev.map(round2), orders: orderBins.cur },
    pending,
    noOnlineStock: noOnlineStock.slice(0, 12).map((p) => ({ id: p.id, name: p.name })),
    groups,
    topByRevenue,
    topByQty,
    payment,
    coupons,
    funnel,
    members: {
      individual: individualBins,
      business: businessBins,
      total: members.length,
    },
    repeat: { buyers: buyers.size, repeat: repeatBuyers, rate: ratio(repeatBuyers, buyers.size) },
    cities,
    recentOrders: newestFirst(data.orders)
      .slice(0, 6)
      .map((o) => ({ id: o.id, code: o.code, customerName: o.customerName, total: o.total, status: o.status, createdAt: o.createdAt })),
    recentQuotes: newestFirst(data.quotes)
      .slice(0, 6)
      .map((q) => ({ id: q.id, code: q.code, name: q.companyName || q.contactName, status: q.status, createdAt: q.createdAt })),
    totals: { orders: data.orders.length, quotes: data.quotes.length },
    catalog: {
      products: data.products.filter((p) => p.active).length,
      retailers: data.retailers.filter((r) => r.active).length,
      events: data.events.filter((e) => e.active).length,
      upcomingEvents: data.events.filter((e) => e.active && e.endDate >= today).length,
      news: data.news.filter((n) => n.active).length,
    },
  };
}

export type SiteSummary = ReturnType<typeof siteDashboard>;

/* ------------------------------------------------------------------ */
/* Sekme                                                               */
/* ------------------------------------------------------------------ */

/** Ana sayfanin sekmesi; adreste ?sekme=teknik-servis (yoksa Ana site). */
export type DashboardTab = "site" | "service";
export const TAB_PARAM = "sekme";
export const SERVICE_TAB_VALUE = "teknik-servis";
export const parseTab = (value: string | string[] | undefined): DashboardTab => (value === SERVICE_TAB_VALUE ? "service" : "site");
