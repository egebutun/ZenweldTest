import type {
  Order,
  OrderAddress,
  OrderItem,
  OrderStatus,
  OrderStatusEvent,
  Quote,
  QuoteStatus,
  PartChangeReason,
  ServiceReason,
  ServiceRequest,
  ServiceRequestEvent,
  ServiceRequestStatus,
  User,
  WarrantyRecord,
} from "../types";
import { salePriceExVat } from "../discount";
import { DEFAULT_WARRANTY_MONTHS, warrantyExpiryDate } from "../forms";
import { forceDealerTaxNumbers, isForceSeries, turkeyDateKey } from "../warranty";
import { dealers as seedDealers } from "./dealers.seed";
import { isQuotable } from "../catalog";
import { productOptionsView } from "../variants";
import { CARD_PROGRAMS, cardInstallments, installmentQuote, posCommission } from "../checkout";
import { itemAt } from "./list";
import { products } from "./products.seed";
import { categories } from "./categories.seed";
import { optionDefinitions } from "./options.seed";
import { defaultSettings } from "./settings.seed";
import { dealers } from "./dealers.seed";
import { users as demoUsers } from "./users.seed";
import { SERVICE_STATUS_LIST, pointFields, serviceCandidates, servicePoints } from "../service";
import { SYSTEM_ACTOR, CUSTOMER_ACTOR, serialWarranty } from "../service-flow";
import { partLine } from "../spare-parts";
import { chargeLine, serviceCosts } from "../service-work";
import { approvalLines } from "../service-approval";
import { serviceAccounts, serviceTechnicians } from "./service-accounts.seed";
import { createSampleServicePrices, createSampleSpareParts } from "./spare-parts.seed";

/**
 * ORNEK SATIS HAREKETLERI
 *
 * Yonetim panelindeki grafikler bos gorunmesin diye son 90 gune yayilmis
 * ornek uye, siparis, teklif, servis talebi ve garanti kaydi uretir.
 *
 * - Sabit tohumlu rastgele sayi uretecidir: dagilim her kurulumda aynidir.
 * - Tarihler veritabaninin tarayicida ilk kuruldugu ana gore hesaplanir;
 *   boylece "Bugun" ve "Son 7 gun" hicbir zaman bos kalmaz.
 * - Ornek uyelerin sifresi yoktur, siteye giris yapamazlar.
 *
 * Gercek kullanimda bu dosya ve index.ts'teki cagrisi silinir.
 */

const DAYS = 90;
const DAY = 86_400_000;

/** mulberry32 — kucuk, tohumlu rastgele sayi ureteci */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Diger kayitlarla ayni bicim: "2026-10-09T09:15:00+03:00" */
function isoTR(ms: number): string {
  const d = new Date(ms + 3 * 3_600_000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}T${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:00+03:00`;
}

const FIRST = ["Mehmet", "Mustafa", "Ali", "Hüseyin", "Hasan", "İbrahim", "Murat", "Emre", "Burak", "Serkan", "Okan", "Kemal", "Ayşe", "Fatma", "Zeynep", "Elif", "Merve", "Selin", "Gökhan", "Cem", "Volkan", "Tolga", "Deniz", "Onur"];
const LAST = ["Kaya", "Demir", "Şahin", "Çelik", "Yıldız", "Yıldırım", "Öztürk", "Aydın", "Özdemir", "Arslan", "Doğan", "Kılıç", "Aslan", "Çetin", "Kara", "Koç", "Kurt", "Özkan", "Şimşek", "Polat"];
const COMPANY = ["Metal", "Çelik Konstrüksiyon", "Makina", "Endüstri", "Kaynak Atölyesi", "Mühendislik", "Otomotiv", "Tersanecilik", "Yapı", "Tarım Makinaları"];
const SUFFIX = ["Ltd. Şti.", "A.Ş.", "San. ve Tic. Ltd. Şti."];

/** Agirlikli sehir listesi (siparis yogunluguna gore) */
const CITIES: [string, string, number][] = [
  ["İstanbul", "Başakşehir", 26], ["Ankara", "Ostim", 11], ["İzmir", "Bornova", 10],
  ["Bursa", "Nilüfer", 9], ["Kocaeli", "Gebze", 8], ["Konya", "Selçuklu", 6],
  ["Kayseri", "Melikgazi", 5], ["Gaziantep", "Şehitkamil", 5], ["Antalya", "Kepez", 4],
  ["Adana", "Seyhan", 4], ["Manisa", "Yunusemre", 3], ["Tekirdağ", "Çorlu", 3],
  ["Sakarya", "Adapazarı", 3], ["Eskişehir", "Odunpazarı", 2], ["Denizli", "Merkezefendi", 2],
];

const CARRIERS = ["Yurtiçi Kargo", "Aras Kargo", "MNG Kargo", "Sürat Kargo"];

const COMPLAINTS: Record<ServiceReason, string> = {
  kurulum: "Yeni aldığımız makinenin kurulumu ve ilk ayarları için destek istiyoruz.",
  bakim: "Periyodik bakım zamanı geldi, servis randevusu almak istiyoruz.",
  onarim: "Makine çalışırken ark kesiliyor, hata kodu veriyor.",
  egitim: "Operatörlerimiz için kullanım eğitimi talep ediyoruz.",
};

interface SampleActivity {
  users: User[];
  orders: Order[];
  quotes: Quote[];
  serviceRequests: ServiceRequest[];
  warranties: WarrantyRecord[];
}

export function createSampleActivity(nowMs: number = Date.now()): SampleActivity {
  const r = rng(20261018);
  const pick = <T>(list: readonly T[]): T => itemAt(list, Math.floor(r() * list.length));
  const between = (min: number, max: number) => min + Math.floor(r() * (max - min + 1));
  const weighted = <T>(list: [T, number][]): T => {
    const total = list.reduce((s, [, w]) => s + w, 0);
    let x = r() * total;
    for (const [v, w] of list) if ((x -= w) < 0) return v;
    return itemAt(list, list.length - 1)[0];
  };
  const city = () => weighted(CITIES.map(([c, d, w]) => [[c, d] as [string, string], w]));
  const phone = () => `+90 5${between(30, 59)} ${between(100, 999)} ${between(10, 99)} ${between(10, 99)}`;
  /** Bugunden `daysAgo` gun once, mesai saatlerine yakin bir an (gelecekte olamaz). */
  const at = (daysAgo: number) => {
    const ms = nowMs - daysAgo * DAY - between(0, 10) * 3_600_000 - between(0, 59) * 60_000;
    return Math.min(ms, nowMs - 5 * 60_000);
  };
  /** Son 90 gun icinde, sona dogru hafifce artan yogunluk */
  const recentDay = () => Math.floor(DAYS * Math.pow(r(), 1.25));

  const sellable = products.filter((p) => p.active && p.priceExVat > 0);
  const machines = sellable.filter((p) => p.section === "ekipmanlar");
  // Teklif yalnizca Ekipmanlar'daki urunler icin (KARARLAR K-79).
  const quotable = products.filter(isQuotable);

  /* ---------------- Uyeler ---------------- */
  const users: User[] = Array.from({ length: 64 }, (_, i) => {
    const business = r() < 0.4;
    const [c] = city();
    const first = pick(FIRST);
    const last = pick(LAST);
    // Ilk 16 uye pencereden once kayitli (eski musteriler)
    const daysAgo = i < 16 ? between(DAYS + 5, 300) : recentDay();
    return {
      id: `u-ornek-${i + 1}`,
      role: business ? "business" : "individual",
      status: "active",
      email: `musteri${i + 1}@example.com`,
      passwordHash: "",
      firstName: first,
      lastName: last,
      phone: phone(),
      ...(business
        ? {
            companyName: `${last} ${pick(COMPANY)} ${pick(SUFFIX)}`,
            taxOffice: c,
            taxNumber: String(between(1_000_000_000, 9_999_999_999)),
          }
        : {}),
      city: c,
      createdAt: isoTR(at(daysAgo)),
      newsletter: r() < 0.5,
    } satisfies User;
  });

  /* ---------------- Siparisler ---------------- */
  const shop = defaultSettings.shop;
  // Once anlar uretilir, sonra eskiden yeniye siralanir: numaralar zamanla artar.
  const orderSeeds = Array.from({ length: 130 }, () => {
    const daysAgo = recentDay();
    return { daysAgo, ms: at(daysAgo) };
  }).sort((a, b) => a.ms - b.ms);
  const orders: Order[] = orderSeeds.map(({ daysAgo, ms: createdMs }, i) => {
    const created = isoTR(createdMs);
    const eligible = users.filter((u) => u.createdAt <= created);
    const user = eligible.length ? pick(eligible) : itemAt(users, 0);
    const [c, district] = [user.city ?? "İstanbul", pick(CITIES.filter(([x]) => x === user.city).map(([, d]) => d).concat("Merkez"))];
    const address: OrderAddress = {
      fullName: `${user.firstName} ${user.lastName}`,
      phone: user.phone,
      city: c,
      district,
      line: `Örnek Mah. ${between(1, 120)}. Sok. No:${between(1, 60)}`,
    };

    // 1-3 kalem (ornek veride yalnizca ekipmanlar var); dolgu metali ve
    // aksesuar coklu adet alinir
    const lines = new Map<string, OrderItem>();
    const count = weighted<number>([[1, 60], [2, 30], [3, 10]]);
    for (let k = 0; k < count; k++) {
      const p = pick(sellable);
      // Secenekli urunde satilan kombinasyonlardan biri: kodu ve secenek yazisi onunki.
      const view = productOptionsView(p, optionDefinitions);
      const variant = view ? pick(view.variants) : undefined;
      const qty = p.section === "dolgu-metalleri" ? between(1, 6) : p.section === "ekipmanlar" ? 1 : between(1, 3);
      const unitPriceExVat = salePriceExVat({ ...p, priceExVat: p.priceExVat + (variant?.priceDeltaExVat ?? 0) });
      const key = `${p.id}|${variant?.id ?? ""}`;
      const prev = lines.get(key);
      lines.set(key, {
        productId: p.id,
        productName: p.name,
        sku: variant?.sku ?? p.sku,
        ...(variant ? { variantLabel: variant.fullLabel } : {}),
        quantity: (prev?.quantity ?? 0) + qty,
        unitPriceExVat,
        vatRate: p.vatRate,
        unitPrice: Math.round(unitPriceExVat * (1 + p.vatRate / 100)),
      });
    }
    const items = [...lines.values()];
    const subtotal = items.reduce((s, x) => s + x.unitPrice * x.quantity, 0);
    const exVat = items.reduce((s, x) => s + x.unitPriceExVat * x.quantity, 0);
    const shipping = subtotal >= shop.freeShippingThreshold ? 0 : shop.shippingFee;

    const byCard = r() < 0.58;
    // Kartin programi bankayi (POS) ve sunulabilecek taksitleri belirler.
    const cardProgram = pick([...CARD_PROGRAMS]);
    const { pos, options } = cardInstallments(subtotal + shipping, cardProgram, shop);
    const wanted = byCard ? weighted<number>([[1, 45], [3, 20], [6, 18], [9, 9], [12, 8]]) : 1;
    const option = options.find((o) => o.count === wanted) ?? options[0];
    const installments = option?.count ?? 1;
    const fee = byCard && option ? installmentQuote(subtotal + shipping, option).fee : 0;

    // Duruma siparisin yasina gore karar verilir
    const history: OrderStatusEvent[] = [];
    const push = (status: OrderStatus, ms: number) => history.push({ status, at: isoTR(Math.min(ms, nowMs - 60_000)) });
    let status: OrderStatus = "awaiting_payment";
    let paidMs: number | undefined;
    if (byCard) {
      paidMs = createdMs;
      push("preparing", createdMs);
    } else {
      push("awaiting_payment", createdMs);
      const unpaid = daysAgo >= 3 ? r() < 0.12 : daysAgo < 1 || r() < 0.4;
      if (unpaid) {
        status = daysAgo >= 3 ? "cancelled" : "awaiting_payment";
        if (status === "cancelled") {
          history.push({ status: "cancelled", at: isoTR(createdMs + 3 * DAY), note: "Ödeme süresi doldu" });
        }
      } else {
        paidMs = createdMs + between(2, 30) * 3_600_000;
        push("preparing", paidMs);
      }
    }
    let shipment: Order["shipment"];
    if (paidMs !== undefined) {
      status = "preparing";
      const shippedMs = paidMs + between(18, 40) * 3_600_000;
      if (shippedMs < nowMs && daysAgo >= 1) {
        status = "shipped";
        push("shipped", shippedMs);
        const deliveredMs = shippedMs + between(1, 3) * DAY;
        shipment = {
          carrier: pick(CARRIERS),
          trackingNumber: `${between(1000, 9999)} ${between(1000, 9999)} ${between(10, 99)}`,
          shippedAt: isoTR(shippedMs),
        };
        if (deliveredMs < nowMs) {
          status = "delivered";
          push("delivered", deliveredMs);
          shipment.deliveredAt = isoTR(deliveredMs);
        }
      }
    }
    const last = itemAt(history, history.length - 1).at;
    const year = created.slice(0, 4);

    return {
      id: `o-ornek-${i + 1}`,
      code: `SIP-${year}-${String(i + 4).padStart(5, "0")}`,
      userId: user.id,
      status,
      customerName: address.fullName,
      email: user.email,
      phone: user.phone,
      shippingAddress: address,
      invoice:
        user.role === "business"
          ? { type: "corporate", companyName: user.companyName, taxOffice: user.taxOffice, taxNumber: user.taxNumber, address }
          : { type: "individual", fullName: address.fullName, tcKimlikNo: "10000000146", address },
      items,
      subtotal,
      vat: subtotal - Math.round(exVat),
      shipping,
      installmentFee: fee,
      total: subtotal + shipping + fee,
      payment: byCard
        ? {
            method: "card",
            installments,
            cardBrand: pick(["Visa", "Mastercard", "Troy"]),
            cardProgram,
            cardLast4: String(between(1000, 9999)),
            posId: pos?.id,
            posName: pos?.name,
            commissionPercent: pos ? posCommission(pos, installments) : undefined,
            paidAt: isoTR(createdMs),
          }
        : {
            method: "transfer",
            dueAt: isoTR(createdMs + 3 * DAY),
            ...(paidMs !== undefined ? { paidAt: isoTR(paidMs) } : {}),
          },
      ...(shipment ? { shipment } : {}),
      history,
      termsAcceptedAt: created,
      createdAt: created,
      updatedAt: last,
    } satisfies Order;
  });

  /* ---------------- Teklifler ---------------- */
  const quotes: Quote[] = Array.from({ length: 46 }, () => {
    const daysAgo = recentDay();
    return { daysAgo, ms: at(daysAgo) };
  })
    .sort((a, b) => a.ms - b.ms)
    .map(({ daysAgo, ms: createdMs }, i) => {
      const [c] = city();
      const status: QuoteStatus =
        daysAgo < 3
          ? weighted<QuoteStatus>([["new", 80], ["reviewing", 20]])
          : daysAgo < 12
            ? weighted<QuoteStatus>([["new", 10], ["reviewing", 40], ["sent", 50]])
            : weighted<QuoteStatus>([["reviewing", 8], ["sent", 22], ["won", 38], ["lost", 32]]);
      const items = Array.from({ length: between(1, 3) }, () => {
        const p = pick(quotable);
        return { productId: p.id, productName: p.name, quantity: between(2, 12) };
      });
      const last = pick(LAST);
      return {
        id: `q-ornek-${i + 1}`,
        code: `TKL-${isoTR(createdMs).slice(0, 4)}-${String(i + 3).padStart(4, "0")}`,
        status,
        companyName: `${last} ${pick(COMPANY)} ${pick(SUFFIX)}`,
        contactName: `${pick(FIRST)} ${last}`,
        email: `satinalma${i + 1}@example.com`,
        phone: phone(),
        city: c,
        paymentPreference: pick(["vadeli", "cek", "havale", "belirsiz"] as const),
        items,
        createdAt: isoTR(createdMs),
        updatedAt: isoTR(Math.min(createdMs + between(0, 6) * DAY, nowMs - 60_000)),
      } satisfies Quote;
    });

  /* ---------------- Servis talepleri ---------------- */
  const machineCategories = categories.filter((c) => c.section === "ekipmanlar");
  const serviceRequests: ServiceRequest[] = Array.from({ length: 34 }, () => recentDay())
    .sort((a, b) => b - a)
    .map((daysAgo, i) => {
      const createdMs = at(daysAgo);
      const p = pick(machines.length ? machines : sellable);
      const category = machineCategories.find((c) => c.slug === p.categorySlug) ?? itemAt(machineCategories, 0);
      const reason = weighted<ServiceReason>([["onarim", 45], ["bakim", 30], ["kurulum", 15], ["egitim", 10]]);
      // Rastgele sayi cagrilarinin sayisi eskisiyle ayni (oteki ornekler degismesin);
      // yeni durumlar siraya gore dagitilir (KARARLAR K-134).
      const drawn: string =
        daysAgo < 3 ? "new" : daysAgo < 12 ? weighted<string>([["assigned", 70], ["done", 30]]) : weighted<string>([["done", 90], ["assigned", 10]]);
      const status: ServiceRequestStatus =
        drawn === "new"
          ? daysAgo < 1 || i % 2 === 0
            ? "assigned"
            : "accepted"
          : drawn === "done"
            ? "done"
            : daysAgo < 12
              ? itemAt(["accepted", "inspecting", "in-progress"] as const, i % 3)
              : i % 2 === 0
                ? "cancelled"
                : "in-progress";
      const [c, district] = city();
      const name = `${pick(FIRST)} ${pick(LAST)}`;
      return {
        id: `sr-ornek-${i + 1}`,
        code: `SRV-${isoTR(createdMs).slice(0, 4)}-${String(i + 1).padStart(4, "0")}`,
        status,
        categorySlug: category.slug,
        productId: p.id,
        productName: p.name,
        reasons: [reason],
        complaint: COMPLAINTS[reason],
        companyName: `${pick(LAST)} ${pick(COMPANY)} ${pick(SUFFIX)}`,
        address: `Örnek Sanayi Sitesi ${between(1, 40)}. Blok No:${between(1, 30)}`,
        city: c,
        district,
        email: `servis${i + 1}@example.com`,
        phone: phone(),
        contactName: name,
        contactGsm: phone(),
        createdAt: isoTR(createdMs),
        updatedAt: isoTR(Math.min(createdMs + between(0, 5) * DAY, nowMs - 60_000)),
      } satisfies ServiceRequest;
    });

  // Demo bireysel uye: Hesabim › Servis Taleplerim bos gorunmesin; her durumdan
  // en yeni talep onun olur (ikinci en yeni talep haric: ornek yazismalarda
  // musteriyle yazismasi var). Rastgele sayi kullanilmaz; dagilim degismez.
  const member = demoUsers.find((u) => u.id === "u-bireysel");
  const newestFirst = [...serviceRequests].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const secondNewest = newestFirst[1];
  for (const status of SERVICE_STATUS_LIST) {
    const r = newestFirst.find((x) => x.status === status && x !== secondNewest && !x.userId);
    if (!r || !member) continue;
    const name = `${member.firstName} ${member.lastName}`;
    Object.assign(r, {
      userId: member.id,
      companyName: name,
      contactName: name,
      email: member.email,
      phone: member.phone ?? r.phone,
      contactGsm: member.phone ?? r.contactGsm,
      city: member.city ?? r.city,
      district: "Maltepe",
    });
  }
  // Servis noktasi ve degisiklik kaydi (KARARLAR K-134): talep en yakin
  // noktaya atanir; ucuncu en yeni talepte ilk nokta reddetti, talep
  // sonrakine gecti. Zamanlar talebin anindan sabit araliklarla.
  // Adimlarin suresi talepten talebe degisir (0,5–2 kat): panelin ana
  // sayfasindaki ustlenme ve tamir sureleri tek bir deger olmasin.
  const points = servicePoints(dealers, serviceAccounts);
  const thirdNewest = newestFirst[2];
  const sampleWork = sampleWorkWriter();
  // Is kayitlari makinelerin seri numarasi belli olunca yazilir (garanti
  // karari makinenin garantisine bagli; K-153); rastgele sayi kullanmazlar.
  const closedWork: [ServiceRequest, number, ServicePointRef, (plus: number) => string][] = [];
  for (const [i, r] of serviceRequests.entries()) {
    const candidates = serviceCandidates(r, points);
    const rejected = r === thirdNewest && candidates.length > 1 ? itemAt(candidates, 0).point : undefined;
    const point = itemAt(candidates, rejected ? 1 : 0).point;
    const created = Date.parse(r.createdAt);
    const end = nowMs - 60_000;
    const pace = 0.5 + ((i * 7) % 10) / 6;
    const stamp = (plus: number) => new Date(Math.min(created + plus * pace, end)).toISOString();
    const events: ServiceRequestEvent[] = [{ at: stamp(0), actor: CUSTOMER_ACTOR, action: "created", status: "received" }];
    if (rejected) {
      events.push({ at: stamp(60_000), actor: SYSTEM_ACTOR, action: "assigned", status: "assigned", point: rejected.id });
      events.push({ at: stamp(2 * 3_600_000), actor: `${rejected.name} · Servis`, action: "rejected", status: "assigned", point: rejected.id, note: "Bu hafta ekibimiz dolu." });
    }
    const assignedAt = stamp(rejected ? 2 * 3_600_000 + 60_000 : 60_000);
    events.push({ at: assignedAt, actor: SYSTEM_ACTOR, action: "assigned", status: "assigned", point: point.id });
    const by = `${point.name} · Servis`;
    const steps: [ServiceRequestStatus, number][] = [["accepted", 4 * 3_600_000], ["inspecting", DAY], ["in-progress", 2 * DAY]];
    const reached = r.status === "done" || r.status === "cancelled" ? 3 : ["accepted", "inspecting", "in-progress"].indexOf(r.status) + 1;
    for (const [status, plus] of steps.slice(0, reached)) events.push({ at: stamp(plus), actor: by, action: status === "accepted" ? "accepted" : "status", status, point: point.id });
    if (r.status === "done") events.push({ at: stamp(3 * DAY), actor: by, action: "status", status: "done", point: point.id });
    if (r.status === "cancelled") events.push({ at: stamp(3 * DAY), actor: by, action: "cancelled", status: "cancelled", point: point.id, note: "Müşteri makineyi kendisi tamir ettirdi." });
    Object.assign(r, pointFields(point.id), { assignedAt, origin: "site", events, updatedAt: events.at(-1)!.at });
    // Uye olmayan musterinin kapanan isleri: is kaydi, maliyet listesi, ucret onayi.
    if (!r.userId) closedWork.push([r, i, point, stamp]);
  }

  /* ---------------- Garanti kayitlari ---------------- */
  // +1 yil yalnizca Force serisinde, Force bayisinin faturasiyla (KARARLAR K-166);
  // rastgele sayilar ayni sirada cekilir ki diger ornek kayitlar degismesin.
  const forceVkns = forceDealerTaxNumbers(seedDealers);
  const warranties: WarrantyRecord[] = Array.from({ length: 52 }, () => recentDay())
    .sort((a, b) => b - a)
    .map((daysAgo, i) => {
      const ms = at(daysAgo);
      const p = pick(machines.length ? machines : sellable);
      const extended = r() < 0.55 && isForceSeries(p);
      const [c, district] = city();
      // Sitedeki kuralla ayni hesap (Turkiye gunu; IS-KURALLARI › 10).
      const expiresAt = warrantyExpiryDate(new Date(ms), p.warrantyMonths ?? DEFAULT_WARRANTY_MONTHS, extended);
      return {
        id: `w-ornek-${i + 1}`,
        serialNumber: `ZW-${isoTR(ms).slice(0, 4)}-${String(between(100000, 999999))}`,
        categorySlug: p.categorySlug,
        productId: p.id,
        ownerName: `${pick(FIRST)} ${pick(LAST)}`,
        email: `garanti${i + 1}@example.com`,
        phone: phone(),
        city: c,
        postalCode: String(between(1000, 81999)).padStart(5, "0"),
        address: `Örnek Mah. ${between(1, 90)}. Sok. No:${between(1, 50)} ${district}`,
        sellerTaxNumber: ((vkn) => (extended ? itemAt(forceVkns, i % forceVkns.length) : vkn))(String(between(1_000_000_000, 9_999_999_999))),
        registeredAt: isoTR(ms),
        expiresAt,
        extended,
      } satisfies WarrantyRecord;
    });

  // Talebin makinesi: ayni modelin ornek garanti kaydindaki seri numarasi
  // (garanti durumu gorunsun); yoksa garanti kaydi olmayan bir makine.
  const used = new Set<string>();
  serviceRequests.forEach((sr, i) => {
    const w = warranties.find((x) => x.productId === sr.productId && !used.has(x.serialNumber));
    if (w) used.add(w.serialNumber);
    sr.serialNumber = w?.serialNumber ?? `ZW-${sr.createdAt.slice(0, 4)}-${String(700001 + i)}`;
  });
  // Garantisi gecerli olmayan makinenin isi "Garanti disi" kapanir (K-153).
  const today = turkeyDateKey(new Date(nowMs));
  for (const [r, i, point, stamp] of closedWork) {
    sampleWork(r, i, point, stamp, serialWarranty(r.serialNumber, warranties, today).state === "valid");
  }

  return { users, orders, quotes, serviceRequests, warranties };
}

/* ---------------- Ornek is kayitlari (teknik servis 5. asama) ---------------- */

const SAMPLE_PRICES = createSampleServicePrices(products);
const SAMPLE_PART = itemAt(createSampleSpareParts(products), 0);
const COVERED_REASONS: PartChangeReason[] = ["uretim-hatasi", "baska-parca", "uretim-hatasi"];
const PAID_REASONS: PartChangeReason[] = ["asiri-yuk", "sebeke", "darbe", "nem"];
const FINDINGS: Record<ServiceReason, string> = {
  onarim: "Dijital panel arızalı; panel değiştirildi, makine denendi.",
  bakim: "Periyodik bakım yapıldı; fan ve bağlantılar temizlendi.",
  kurulum: "Makine kuruldu, ilk ayarlar yapıldı.",
  egitim: "Operatörlere kullanım ve bakım eğitimi verildi.",
};
const HOUR = 3_600_000;

type ServicePointRef = { id: string; name: string; center: boolean };

/**
 * Tamamlanan islerin is kaydi ve maliyet listesi; garanti disi iste
 * (her dorduncu is ve garantisi gecerli olmayan makinenin isi; K-153)
 * musterinin onayladigi ucret listesi. Rastgele sayi kullanilmaz (oteki
 * ornekler degismesin); dagilim talebin sirasina gore. Panelin ana
 * sayfasindaki Teknik Servis sekmesi bos gorunmesin diye.
 */
function sampleWorkWriter() {
  let seq = 0;
  const lineId = (prefix: string) => `${prefix}-ornek-${++seq}`;

  return (r: ServiceRequest, i: number, point: ServicePointRef, stamp: (plus: number) => string, warrantyValid: boolean) => {
    if (r.status !== "done") return;
    const actor = `${point.name} · Servis`;
    const reason = itemAt(r.reasons, 0);
    const paid = i % 4 === 3 || !warrantyValid;
    const technicians = serviceTechnicians.filter((t) => (point.center ? !t.dealerId : t.dealerId === point.id));
    const minutes = { onarim: 60 + ((i * 23) % 120), bakim: 45 + ((i * 11) % 45), kurulum: 90, egitim: 60 }[reason];
    r.work = {
      ...(technicians.length ? { technician: itemAt(technicians, i % technicians.length).name } : {}),
      finding: FINDINGS[reason],
      laborMinutes: minutes,
      coverage: paid ? "paid" : "warranty",
    };
    const at = new Date(stamp(26 * HOUR));
    const partReason = paid ? itemAt(PAID_REASONS, i % PAID_REASONS.length) : itemAt(COVERED_REASONS, i % COVERED_REASONS.length);
    if (reason === "onarim" && i % 6 !== 1) {
      r.parts = [partLine(SAMPLE_PART, { partId: SAMPLE_PART.id, quantity: i % 5 === 0 ? 2 : 1, reason: partReason }, actor, at, lineId("yp"))];
    }
    const op = (operationId: string) => chargeLine(r, { kind: "operation", operationId, quantity: 1 }, SAMPLE_PRICES, actor, at, lineId("ucret"));
    r.charges = [
      ...(reason === "onarim" ? [op("islem-ariza-tespiti"), ...(r.parts ? [op("islem-kart-degisimi")] : [])] : []),
      ...(reason === "bakim" ? [op("islem-periyodik-bakim")] : []),
      ...(reason === "kurulum" ? [chargeLine(r, { kind: "installation" }, SAMPLE_PRICES, actor, at, lineId("ucret"))] : []),
      ...(reason === "egitim" ? [op("islem-kullanim-egitimi")] : []),
      ...(i % 3 === 0 ? [chargeLine(r, { kind: "travel", km: 12 + ((i * 7) % 48) }, SAMPLE_PRICES, actor, at, lineId("ucret"))] : []),
    ];
    // Garanti disi iste "İşlemde"ye musterinin onayiyla gecilir.
    const events = (r.events ?? []).filter((e) => !(paid && e.action === "status" && e.status === "in-progress"));
    if (paid) {
      const sentAt = stamp(27 * HOUR);
      const decidedAt = stamp((29 + (i % 9)) * HOUR);
      const byPhone = i % 2 === 1;
      r.approvals = [
        {
          id: lineId("onay"),
          sentAt,
          sentBy: actor,
          lines: approvalLines(r),
          total: serviceCosts(r).customerPays ?? 0,
          decision: "approved",
          decidedAt,
          decidedBy: byPhone ? actor : CUSTOMER_ACTOR,
          channel: byPhone ? "phone" : "site",
        },
      ];
      const decider = byPhone ? actor : CUSTOMER_ACTOR;
      events.push({ at: sentAt, actor, action: "price-sent", status: "price-pending", point: point.id });
      events.push({ at: decidedAt, actor: decider, action: "price-approved", status: "in-progress", point: point.id });
    }
    // Ayni andaki olaylarda "Tamamlandı" en sonda (ornek zamanlar "simdi"ye kirpilabiliyor).
    const closing = (e: ServiceRequestEvent) => (e.status === "done" ? 1 : 0);
    r.events = events.sort((a, b) => a.at.localeCompare(b.at) || closing(a) - closing(b));
    r.updatedAt = r.events.at(-1)!.at;
  };
}
