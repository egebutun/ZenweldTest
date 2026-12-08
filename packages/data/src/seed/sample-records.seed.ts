import type {
  Coupon,
  CouponRedemption,
  Order,
  OrderInvoice,
  OrderStatus,
  OrderStatusEvent,
  PartChangeReason,
  ReturnReason,
  ReturnRequest,
  ReturnRequestStatus,
  ServiceApproval,
  ServiceReason,
  ServiceRequest,
  ServiceRequestEvent,
  ServiceRequestStatus,
  WarrantyRecord,
} from "../types";
import { cardInstallments, cartTotals, installmentQuote, posCommission } from "../checkout";
import { couponCartLines, orderItemsFromLines, priceCartLines } from "../cart";
import { evaluateCoupon } from "../coupon";
import { PAYMENT_EXPIRED_NOTE, orderCodePrefix, returnCodePrefix } from "../orders";
import { DEFAULT_WARRANTY_MONTHS, serviceCodePrefix } from "../forms";
import { forceBonusEligible, forceDealerTaxNumbers, warrantyTerms, turkeyDateKey } from "../warranty";
import { CENTER_POINT, pointFields, servicePoints } from "../service";
import { CUSTOMER_ACTOR, SYSTEM_ACTOR, adminActor, serviceActor } from "../service-flow";
import { partLine } from "../spare-parts";
import { chargeLine, serviceCosts } from "../service-work";
import { APPROVAL_CHANNEL_LABELS, UNREPAIRED_NOTE, approvalLines } from "../service-approval";
import { itemAt } from "./list";
import { products } from "./products.seed";
import { categories } from "./categories.seed";
import { optionDefinitions } from "./options.seed";
import { defaultSettings } from "./settings.seed";
import { dealers } from "./dealers.seed";
import { users } from "./users.seed";
import { ahmet as ahmetAddress, elif as elifAddress } from "./orders.seed";
import { serviceAccounts, serviceTechnicians } from "./service-accounts.seed";
import { createSampleServicePrices, createSampleSpareParts } from "./spare-parts.seed";
import type { SoldMachine } from "./serials.seed";

/**
 * ORNEK KAYITLAR (siparis, iade, garanti, servis talebi; sahibinin karari:
 * her kayit turunun her durumundan bir ornek)
 *
 * Siteyi ve paneli anlatirken liste kisa kalsin diye her durum tek kayitla
 * gosterilir. Kayitlar sitenin kendi kurallariyla kurulur (sepet, kupon,
 * taksit, garanti suresi, servis atamasi): kurallar degisince ornek de
 * onlara uyar. Tarihler kurulum anina gore verilir (havale suresi, 14 gun
 * iade, 30 gun garanti kurali bugune gore dogru kalsin).
 *
 * Testlerin dayandigi sabit ornekler (SIP-2026-00001–00003, TKL-2026-0001/2,
 * garanti w1–w2, satilmamis seri numaralari ZW-2026-900001–900011)
 * kendi dosyalarindadir; buradakiler onlarin yaninda eksik durumlari
 * tamamlar. Canliya ve denemeye yuklenmez (db:yukle; K-91).
 */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Ornek veride secilen urun (adresi degisirse kurulum durur). */
const product = (slug: string) => {
  const p = products.find((x) => x.slug === slug);
  if (!p) throw new Error(`Örnek veri: ${slug} ürünü yok.`);
  return p;
};
const member = (id: string) => {
  const u = users.find((x) => x.id === id);
  if (!u) throw new Error(`Örnek veri: ${id} üyesi yok.`);
  return u;
};

const AHMET = member("u-bireysel");
const ELIF = member("u-kurumsal");
const BUYERS = {
  bireysel: {
    user: AHMET,
    address: ahmetAddress,
    invoice: { type: "individual", fullName: "Ahmet Yılmaz", tcKimlikNo: "10000000146", address: ahmetAddress } satisfies OrderInvoice,
  },
  kurumsal: {
    user: ELIF,
    address: elifAddress,
    invoice: {
      type: "corporate",
      companyName: ELIF.companyName,
      taxOffice: ELIF.taxOffice,
      taxNumber: ELIF.taxNumber,
      address: elifAddress,
    } satisfies OrderInvoice,
  },
} as const;

export interface SampleRecords {
  orders: Order[];
  returnRequests: ReturnRequest[];
  couponRedemptions: CouponRedemption[];
  warranties: WarrantyRecord[];
  serviceRequests: ServiceRequest[];
  /** Bu kayitlarin makinelerinin SAP satis kayitlari (serials.seed.ts) */
  sold: SoldMachine[];
}

export function createSampleRecords(now: number, coupons: Coupon[]): SampleRecords {
  /** `days` gun (ve `hours` saat) once; gelecege dusmez. */
  const ago = (days: number, hours = 0) => new Date(Math.min(now - days * DAY - hours * HOUR, now - MINUTE));
  const sold: SoldMachine[] = [];

  /* ------------------------------ Siparisler ------------------------------ */

  const shop = defaultSettings.shop;
  const catalog = { products, optionDefinitions, categories, warehouseStock: [] };
  const couponRedemptions: CouponRedemption[] = [];

  /**
   * Sepetten siparis (sitedeki hesapla ayni): satirlar, kupon, kargo, taksit
   * farki. flow: olusturmadan sonraki durumlar.
   */
  const order = (spec: {
    n: number;
    buyer: keyof typeof BUYERS;
    lines: [string, number][];
    created: Date;
    card?: { installments: number; last4: string };
    couponCode?: string;
    paidAt?: Date;
    flow: [OrderStatus, Date, string?][];
    shipment?: { carrier: string; trackingNumber: string; shippedAt: Date; deliveredAt?: Date };
  }): Order => {
    const { user, address, invoice } = BUYERS[spec.buyer];
    const id = `o-ornek-${spec.n}`;
    const priced = priceCartLines(
      spec.lines.map(([slug, quantity]) => ({ productId: product(slug).id, quantity })),
      catalog,
      spec.created,
    );
    const coupon = spec.couponCode ? coupons.find((c) => c.code === spec.couponCode) : undefined;
    const applied = coupon
      ? evaluateCoupon(coupon, couponCartLines(priced), { redemptions: couponRedemptions, userId: user.id, userEmail: user.email, at: spec.created })
      : undefined;
    if (applied && !applied.ok) throw new Error(`Örnek veri: ${spec.couponCode} kuponu ${id} siparişinde geçmiyor (${applied.problem}).`);
    const lineDiscounts = applied?.ok ? applied.lineDiscounts : [];
    const totals = cartTotals({ lines: priced, lineDiscounts }, shop);
    let payment: Order["payment"];
    let fee = 0;
    if (spec.card) {
      const { pos, options } = cardInstallments(totals.total, "World", shop);
      const option = options.find((o) => o.count === spec.card!.installments) ?? itemAt(options, 0);
      fee = option.count > 1 ? installmentQuote(totals.total, option).fee : 0;
      payment = {
        method: "card",
        installments: option.count,
        cardBrand: "Mastercard",
        cardProgram: "World",
        cardLast4: spec.card.last4,
        posId: pos?.id,
        posName: pos?.name,
        commissionPercent: pos ? posCommission(pos, option.count) : undefined,
        paidAt: spec.created.toISOString(),
      };
    } else {
      payment = {
        method: "transfer",
        dueAt: new Date(spec.created.getTime() + shop.transferDueDays * DAY).toISOString(),
        ...(spec.paidAt ? { paidAt: spec.paidAt.toISOString() } : {}),
      };
    }
    if (applied?.ok && coupon) {
      couponRedemptions.push({
        id: `cr-ornek-${spec.n}`,
        couponId: coupon.id,
        couponCode: coupon.code,
        userId: user.id,
        orderId: id,
        discountAmount: applied.discount,
        createdAt: spec.created.toISOString(),
      });
    }
    const first: OrderStatus = spec.card ? "preparing" : "awaiting_payment";
    const history: OrderStatusEvent[] = [
      { status: first, at: spec.created.toISOString() },
      ...spec.flow.map(([status, at, note]) => ({ status, at: at.toISOString(), ...(note ? { note } : {}) })),
    ];
    const created = spec.created.toISOString();
    return {
      id,
      code: `${orderCodePrefix(spec.created)}${String(spec.n).padStart(5, "0")}`,
      userId: user.id,
      status: itemAt(history, history.length - 1).status,
      customerName: address.fullName,
      email: user.email,
      phone: address.phone,
      shippingAddress: address,
      invoice,
      items: orderItemsFromLines(priced, lineDiscounts),
      subtotal: totals.subtotal,
      ...(applied?.ok && coupon ? { coupon: { couponId: coupon.id, code: coupon.code, discount: applied.discount } } : {}),
      vat: totals.vat,
      shipping: totals.shipping,
      installmentFee: fee,
      total: totals.total + fee,
      payment,
      ...(spec.shipment
        ? {
            shipment: {
              carrier: spec.shipment.carrier,
              trackingNumber: spec.shipment.trackingNumber,
              shippedAt: spec.shipment.shippedAt.toISOString(),
              ...(spec.shipment.deliveredAt ? { deliveredAt: spec.shipment.deliveredAt.toISOString() } : {}),
            },
          }
        : {}),
      history,
      termsAcceptedAt: created,
      createdAt: created,
      updatedAt: itemAt(history, history.length - 1).at,
    };
  };

  // SIP-…-00001–00003 orders.seed.ts'te (teslim edildi kartla, kargoda taksitle, hazirlaniyor havaleyle).
  const preparingCard = order({
    n: 4,
    buyer: "kurumsal",
    lines: [["multicut-85-cnc", 1]],
    created: ago(1, 3),
    card: { installments: 1, last4: "5512" },
    flow: [],
  });
  const awaiting = order({ n: 5, buyer: "bireysel", lines: [["forcearc-200-mma", 1]], created: ago(1, 1), flow: [] });
  const expiredAt = ago(20);
  const cancelled = order({
    n: 6,
    buyer: "kurumsal",
    lines: [["ultimate-205-mte-pro", 1]],
    created: expiredAt,
    flow: [["cancelled", new Date(expiredAt.getTime() + shop.transferDueDays * DAY + HOUR), PAYMENT_EXPIRED_NOTE]],
  });
  // Havaleyle odenip teslim edilen siparis: iki iade talebi (onaylandi, inceleniyor).
  const transferCreated = ago(12);
  const deliveredTransfer = order({
    n: 7,
    buyer: "bireysel",
    lines: [
      ["evomig-205-p", 1],
      ["forcecut-45", 1],
    ],
    created: transferCreated,
    paidAt: ago(11, 20),
    flow: [
      ["preparing", ago(11, 20)],
      ["shipped", ago(10, 22)],
      ["delivered", ago(9, 20)],
    ],
    shipment: { carrier: "MNG Kargo", trackingNumber: "MNG 7781 2045 19", shippedAt: ago(10, 22), deliveredAt: ago(9, 20) },
  });
  // Kuponlu, taksitli Force siparisi: makinenin garanti kaydi siparisten (w7); iki iade talebi (reddedildi, yeni).
  const deliveredCoupon = order({
    n: 8,
    buyer: "kurumsal",
    lines: [
      ["forcemig-200", 1],
      ["forcetig-200", 1],
    ],
    created: ago(8),
    card: { installments: 3, last4: "2290" },
    couponCode: "HOSGELDIN5",
    flow: [
      ["shipped", ago(7, 4)],
      ["delivered", ago(5, 22)],
    ],
    shipment: { carrier: "Yurtiçi Kargo", trackingNumber: "YK 5521 7730 08", shippedAt: ago(7, 4), deliveredAt: ago(5, 22) },
  });
  const orders = [preparingCard, awaiting, cancelled, deliveredTransfer, deliveredCoupon];

  /* ------------------------------ Iade talepleri ------------------------------ */

  const returnRequest = (
    n: number,
    o: Order,
    line: number,
    status: ReturnRequestStatus,
    reason: ReturnReason,
    note: string,
    created: Date,
    updated: Date,
    adminNote?: string,
  ): ReturnRequest => {
    const item = itemAt(o.items, line);
    return {
      id: `iade-ornek-${n}`,
      code: `${returnCodePrefix(created)}${String(n).padStart(4, "0")}`,
      orderId: o.id,
      orderCode: o.code,
      userId: o.userId,
      customerName: o.customerName,
      email: o.email,
      phone: o.phone,
      items: [{ line, productId: item.productId, productName: item.productName, sku: item.sku, ...(item.variantLabel ? { variantLabel: item.variantLabel } : {}), quantity: 1 }],
      reason,
      note,
      status,
      ...(adminNote ? { adminNote } : {}),
      createdAt: created.toISOString(),
      updatedAt: updated.toISOString(),
    };
  };
  const returnRequests = [
    returnRequest(1, deliveredTransfer, 0, "approved", "changed_mind", "İhtiyacımızı karşılamadı.", ago(8, 6), ago(7, 2), "Ürün depoya ulaştı; para iadesi bankadan yapıldı."),
    returnRequest(2, deliveredTransfer, 1, "reviewing", "defective", "Kesme torcu çalışmıyor.", ago(3, 4), ago(2, 5), "Kargo şirketinden teslim alınacak."),
    returnRequest(3, deliveredCoupon, 0, "rejected", "changed_mind", "Vazgeçtik.", ago(5, 3), ago(4, 6), "Makine kullanılmış; garanti kaydı da açılmış."),
    returnRequest(4, deliveredCoupon, 1, "new", "wrong_item", "Sipariş ettiğimiz model yerine başka model geldi.", ago(0, 5), ago(0, 5)),
  ];

  /* ------------------------------ Garanti kayitlari ------------------------------ */

  // Sabit ornekler content.seed.ts'te: w1 (eski kayit, dayanaksiz) ve w2 (Force bayisinin faturasi, +1 yil).
  const forceTaxNumbers = forceDealerTaxNumbers(dealers);
  const dealerById = (id: string) => {
    const d = dealers.find((x) => x.id === id);
    if (!d?.taxNumber) throw new Error(`Örnek veri: ${id} bayisi ya da VKN'si yok.`);
    return d;
  };
  const day = (d: Date) => turkeyDateKey(d);
  const warranty = (spec: {
    id: string;
    serial: string;
    slug: string;
    owner: { name: string; email: string; phone: string; city: string; postalCode: string; address: string };
    registered: Date;
    sale: { kind: "dealer"; dealerId: string; soldAt: Date; invoiceNo: string; invoiceDate: Date } | { kind: "direct"; soldAt: Date; orderCode?: string; buyerName: string; buyerTaxNumber: string };
    check: NonNullable<WarrantyRecord["check"]>;
    checkNote?: string;
    checkedBy?: string;
    checkedAt?: Date;
  }): WarrantyRecord => {
    const p = product(spec.slug);
    const direct = spec.sale.kind === "direct";
    const seller = spec.sale.kind === "dealer" ? dealerById(spec.sale.dealerId) : undefined;
    const purchaseDate = day(spec.sale.kind === "dealer" ? spec.sale.invoiceDate : spec.sale.soldAt);
    const terms = warrantyTerms({
      registeredDay: day(spec.registered),
      purchaseDate,
      months: p.warrantyMonths ?? DEFAULT_WARRANTY_MONTHS,
      forceBonus: forceBonusEligible({ product: p, sellerTaxNumber: seller?.taxNumber ?? "", directSale: direct, forceTaxNumbers }),
    });
    sold.push(
      spec.sale.kind === "dealer"
        ? { serialNumber: spec.serial, productId: p.id, soldAt: spec.sale.soldAt, buyer: { kind: "dealer", dealerId: spec.sale.dealerId } }
        : {
            serialNumber: spec.serial,
            productId: p.id,
            soldAt: spec.sale.soldAt,
            buyer: { kind: "customer", name: spec.sale.buyerName, taxNumber: spec.sale.buyerTaxNumber },
            ...(spec.sale.orderCode ? { orderCode: spec.sale.orderCode } : {}),
          },
    );
    return {
      id: spec.id,
      serialNumber: spec.serial,
      categorySlug: p.categorySlug,
      productId: p.id,
      ownerName: spec.owner.name,
      email: spec.owner.email,
      phone: spec.owner.phone,
      city: spec.owner.city,
      postalCode: spec.owner.postalCode,
      address: spec.owner.address,
      sellerTaxNumber: seller?.taxNumber ?? "",
      registeredAt: spec.registered.toISOString(),
      expiresAt: terms.expiresAt,
      extended: terms.extended,
      proof: direct ? "sap" : "invoice",
      check: spec.check,
      purchaseDate,
      startsAt: terms.startsAt,
      ...(spec.sale.kind === "dealer" ? { invoiceNo: spec.sale.invoiceNo } : {}),
      ...(spec.checkNote ? { checkNote: spec.checkNote } : {}),
      ...(spec.checkedAt ? { checkedAt: spec.checkedAt.toISOString(), checkedBy: spec.checkedBy } : {}),
    };
  };
  const ELIF_OWNER = { name: "Elif Demir", email: ELIF.email, phone: ELIF.phone, city: "İstanbul", postalCode: "34957", address: "Tuzla OSB 3. Cadde No:17 Tuzla" };
  const ADMIN = adminActor("Zenweld Yönetici");
  const CENTER_CHECK = "Merkez servis · Murat Kaya";
  const warranties: WarrantyRecord[] = [
    // Zenweld'in dogrudan satisi (SAP): fatura istenmez, kendiliginden onayli.
    warranty({
      id: "w3",
      serial: "ZW-2026-900012",
      slug: "ultimate-255-mma",
      owner: ELIF_OWNER,
      registered: ago(40),
      sale: { kind: "direct", soldAt: ago(44), buyerName: "Demir Metal Sanayi A.Ş.", buyerTaxNumber: ELIF.taxNumber ?? "" },
      check: "approved",
    }),
    // Faturali kayit, Fatura Kontrol bekliyor; faturadan 30 gun sonra kaydedildi: garanti fatura tarihinden baslar.
    warranty({
      id: "w4",
      serial: "ZW-2026-900013",
      slug: "evomig-205-p",
      owner: { name: "Kemal Aydın", email: "kemal.aydin@example.com", phone: "+90 532 000 10 04", city: "İstanbul", postalCode: "34200", address: "Mahmutbey Mah. 4. Sok. No:11 Bağcılar" },
      registered: ago(2),
      sale: { kind: "dealer", dealerId: "d-anadolu-kaynak", soldAt: ago(60), invoiceNo: "ANK2026001233", invoiceDate: ago(48) },
      check: "pending",
    }),
    // Fatura Kontrol reddetti: garanti gecersiz; nedeni musteri gorur.
    warranty({
      id: "w5",
      serial: "ZW-2026-900014",
      slug: "multicut-85-cnc",
      owner: { name: "Selin Kara", email: "selin.kara@example.com", phone: "+90 532 000 10 06", city: "İzmir", postalCode: "35040", address: "Kazımdirik Mah. 372. Sok. No:8 Bornova" },
      registered: ago(18),
      sale: { kind: "dealer", dealerId: "d-bornova-hirdavat", soldAt: ago(30), invoiceNo: "BRN2026000871", invoiceDate: ago(25) },
      check: "rejected",
      checkNote: "Faturadaki seri numarası makinenin seri numarasıyla uyuşmuyor.",
      checkedBy: ADMIN,
      checkedAt: ago(16),
    }),
    // Musteriden yeni fatura istendi (Force bayisinin faturasi; onaylaninca +1 yil korunur).
    warranty({
      id: "w6",
      serial: "ZW-2026-900015",
      slug: "forcetig-200",
      owner: { name: "Okan Polat", email: "okan.polat@example.com", phone: "+90 532 000 10 07", city: "İzmir", postalCode: "35620", address: "Atatürk OSB 10003 Sok. No:4 Çiğli" },
      registered: ago(6),
      sale: { kind: "dealer", dealerId: "d-ege-kaynak", soldAt: ago(15), invoiceNo: "EGE2026004410", invoiceDate: ago(9) },
      check: "invoice-requested",
      checkNote: "Fatura fotoğrafı okunmuyor; faturanın tamamının net bir fotoğrafını yükleyin.",
      checkedBy: CENTER_CHECK,
      checkedAt: ago(5),
    }),
    // Sitedeki siparisten (SIP-…-00008, kuponlu Force): kaydi siparisi veren acar, +1 yil.
    warranty({
      id: "w7",
      serial: "ZW-2026-900016",
      slug: "forcemig-200",
      owner: ELIF_OWNER,
      registered: ago(4),
      sale: { kind: "direct", soldAt: ago(7, 4), orderCode: deliveredCoupon.code, buyerName: "Demir Metal Sanayi A.Ş.", buyerTaxNumber: ELIF.taxNumber ?? "" },
      check: "approved",
    }),
  ];

  /* ------------------------------ Servis talepleri ------------------------------ */

  const points = servicePoints(dealers, serviceAccounts);
  const point = (id: string) => {
    const p = points.find((x) => x.id === id);
    if (!p) throw new Error(`Örnek veri: ${id} servis noktası yok.`);
    return p;
  };
  const account = (pointId: string) => {
    const a = serviceAccounts.find((x) => (pointId === CENTER_POINT ? x.kind === "center" : x.dealerId === pointId));
    if (!a) throw new Error(`Örnek veri: ${pointId} noktasının servis hesabı yok.`);
    return a;
  };
  const technician = (pointId: string) =>
    itemAt(
      serviceTechnicians.filter((t) => t.active && (pointId === CENTER_POINT ? !t.dealerId : t.dealerId === pointId)),
      0,
    ).name;
  const by = (pointId: string) => serviceActor(point(pointId), account(pointId).contactName);
  const prices = createSampleServicePrices(products);
  const panel = itemAt(createSampleSpareParts(products), 0);
  let lineSeq = 0;
  const lineId = (prefix: string) => `${prefix}-ornek-${++lineSeq}`;

  /** Dosyadaki ornek satis: makine bayiye satilmis, garanti kaydi yok (garanti disi is). */
  const dealerSale = (serial: string, slug: string, dealerId: string, soldAt: Date) => {
    sold.push({ serialNumber: serial, productId: product(slug).id, soldAt, buyer: { kind: "dealer", dealerId } });
    return serial;
  };

  type Contact = Pick<ServiceRequest, "companyName" | "contactName" | "email" | "phone" | "contactGsm" | "address" | "city" | "district" | "userId">;
  const visitor = (company: string, name: string, email: string, phone: string, city: string, district: string, address: string): Contact => ({
    companyName: company,
    contactName: name,
    email,
    phone,
    contactGsm: phone,
    address,
    city,
    district,
  });
  const ahmetContact: Contact = {
    companyName: "Ahmet Yılmaz",
    contactName: "Ahmet Yılmaz",
    email: AHMET.email,
    phone: AHMET.phone,
    contactGsm: AHMET.phone,
    address: ahmetAddress.line,
    city: "İstanbul",
    district: "Maltepe",
    userId: AHMET.id,
  };
  const elifContact: Contact = {
    companyName: ELIF.companyName ?? "",
    contactName: "Elif Demir",
    email: ELIF.email,
    phone: ELIF.phone,
    contactGsm: ELIF.phone,
    address: elifAddress.line,
    city: "İstanbul",
    district: "Tuzla",
    userId: ELIF.id,
  };
  const COMPLAINTS: Record<ServiceReason, string> = {
    kurulum: "Yeni aldığımız makinenin kurulumu ve ilk ayarları için destek istiyoruz.",
    bakim: "Periyodik bakım zamanı geldi, servis randevusu almak istiyoruz.",
    onarim: "Makine çalışırken ark kesiliyor, ekranda hata kodu çıkıyor.",
    egitim: "Operatörlerimiz için kullanım eğitimi talep ediyoruz.",
  };

  /**
   * Talep: olaylar sirayla verilir; durum ve servis noktasi son olaydan,
   * atama ani son "assigned" olayindan okunur.
   */
  const request = (spec: {
    n: number;
    slug: string;
    serial: string;
    reason: ServiceReason;
    contact: Contact;
    origin?: "site" | "service";
    events: ServiceRequestEvent[];
    finish?: (r: ServiceRequest) => void;
  }): ServiceRequest => {
    const p = product(spec.slug);
    const created = new Date(itemAt(spec.events, 0).at);
    const last = itemAt(spec.events, spec.events.length - 1);
    const lastPoint = [...spec.events].reverse().find((e) => e.point !== undefined || e.status === "received");
    const assigned = [...spec.events].reverse().find((e) => e.action === "assigned" && e.status === "assigned");
    const r: ServiceRequest = {
      id: `sr-ornek-${spec.n}`,
      code: `${serviceCodePrefix(created)}${String(spec.n).padStart(4, "0")}`,
      status: last.status,
      categorySlug: p.categorySlug,
      productId: p.id,
      productName: p.name,
      reasons: [spec.reason],
      complaint: COMPLAINTS[spec.reason],
      ...spec.contact,
      serialNumber: spec.serial,
      ...pointFields(last.status === "received" ? undefined : lastPoint?.point),
      ...(last.status !== "received" ? { assignedAt: (assigned ?? itemAt(spec.events, 0)).at } : {}),
      origin: spec.origin ?? "site",
      events: spec.events,
      createdAt: created.toISOString(),
      updatedAt: last.at,
    };
    spec.finish?.(r);
    return r;
  };
  const ev = (at: Date, actor: string, action: ServiceRequestEvent["action"], status: ServiceRequestStatus, pointId?: string, note?: string): ServiceRequestEvent => ({
    at: at.toISOString(),
    actor,
    action,
    status,
    ...(pointId ? { point: pointId } : {}),
    ...(note ? { note } : {}),
  });
  /** Siteden acilan talebin ilk iki olayi: musteri acar, sistem en yakin noktaya atar. */
  const opened = (at: Date, pointId: string) => [ev(at, CUSTOMER_ACTOR, "created", "received"), ev(new Date(at.getTime() + MINUTE), SYSTEM_ACTOR, "assigned", "assigned", pointId)];
  /** Is kaydi, maliyet listesi; garanti disinda musteriye giden ucret listesi. */
  const work = (r: ServiceRequest, pointId: string, at: Date, opts: { paid: boolean; part?: PartChangeReason; operations: string[]; km?: number; installation?: boolean }) => {
    const actor = by(pointId);
    r.work = {
      technician: technician(pointId),
      finding: opts.part ? "Dijital panel arızalı; panel değiştirildi, makine denendi." : "Arıza tespit edildi; bağlantılar onarıldı.",
      laborMinutes: opts.part ? 90 : 60,
      coverage: opts.paid ? "paid" : "warranty",
    };
    if (opts.part) r.parts = [partLine(panel, { partId: panel.id, quantity: 1, reason: opts.part }, actor, at, lineId("yp"))];
    r.charges = [
      ...opts.operations.map((operationId) => chargeLine(r, { kind: "operation", operationId, quantity: 1 }, prices, actor, at, lineId("ucret"))),
      ...(opts.installation ? [chargeLine(r, { kind: "installation" }, prices, actor, at, lineId("ucret"))] : []),
      ...(opts.km ? [chargeLine(r, { kind: "travel", km: opts.km }, prices, actor, at, lineId("ucret"))] : []),
    ];
  };
  const approval = (r: ServiceRequest, pointId: string, sentAt: Date, decision?: { decision: "approved" | "rejected"; at: Date; channel: "site" | "phone" }): ServiceApproval => ({
    id: lineId("onay"),
    sentAt: sentAt.toISOString(),
    sentBy: by(pointId),
    lines: approvalLines(r),
    total: serviceCosts(r).customerPays ?? 0,
    ...(decision
      ? {
          decision: decision.decision,
          decidedAt: decision.at.toISOString(),
          decidedBy: decision.channel === "site" ? CUSTOMER_ACTOR : by(pointId),
          channel: decision.channel,
        }
      : {}),
  });

  const ostim = "d-ostim-kaynak";
  const ege = "d-ege-kaynak";
  const center = CENTER_POINT;

  // 1 · Iptal. Once servis reddetti, talep sistemde sonraki noktaya gecti (servis hesabi yok);
  // yonetici talebi yeniden ayni servise atadi, servis ustlendi; sonra musteri vazgecti.
  const s1 = (() => {
    const t = ago(40);
    const at = (hours: number) => new Date(t.getTime() + hours * HOUR);
    return request({
      n: 1,
      slug: "ultimate-405-cel-mma",
      serial: dealerSale("ZW-2026-900017", "ultimate-405-cel-mma", ostim, ago(200)),
      reason: "onarim",
      contact: visitor("Başkent Çelik Konstrüksiyon Ltd. Şti.", "Mustafa Kılıç", "mustafa.kilic@example.com", "+90 532 000 20 01", "Ankara", "Çankaya", "Kızılırmak Mah. 1443. Cad. No:7"),
      events: [
        ...opened(t, ostim),
        ev(at(3), by(ostim), "rejected", "assigned", ostim, "Bu hafta ekibimiz dolu."),
        ev(new Date(at(3).getTime() + MINUTE), SYSTEM_ACTOR, "assigned", "assigned", "d-eskisehir-kaynak"),
        ev(at(20), ADMIN, "assigned", "assigned", ostim),
        ev(at(26), by(ostim), "accepted", "accepted", ostim),
        ev(at(48), by(ostim), "cancelled", "cancelled", ostim, "Müşteri makineyi kendi atölyesinde onarttı."),
      ],
    });
  })();

  // 2 · Tamamlandi, garantili (merkez): parca degisti, musteri odemez. Demo bireysel uyenin
  // makinesi (garanti kaydi w1); uyenin Hesabim'inda servise atanmis (12), ustlenilmis (10)
  // ve kapanmis talebi olur.
  const s2 = (() => {
    const t = ago(25);
    const done = new Date(t.getTime() + 3 * DAY);
    return request({
      n: 2,
      slug: "ultimate-250-mtc",
      serial: "ZW250-2026-004821",
      reason: "onarim",
      contact: ahmetContact,
      events: [...opened(t, center), ev(new Date(t.getTime() + 2 * HOUR), by(center), "accepted", "accepted", center), ev(new Date(t.getTime() + DAY), by(center), "status", "inspecting", center), ev(new Date(t.getTime() + 2 * DAY), by(center), "status", "in-progress", center), ev(done, by(center), "status", "done", center)],
      finish: (r) => work(r, center, new Date(t.getTime() + 2 * DAY), { paid: false, part: "uretim-hatasi", operations: ["islem-ariza-tespiti", "islem-kart-degisimi"] }),
    });
  })();

  // 3 · Tamamlandi, garanti disi: musteri ucret listesini sitede onayladi.
  const s3 = (() => {
    const t = ago(20);
    const sent = new Date(t.getTime() + 27 * HOUR);
    const decided = new Date(t.getTime() + 30 * HOUR);
    return request({
      n: 3,
      slug: "evomig-205-p",
      serial: dealerSale("ZW-2026-900018", "evomig-205-p", ege, ago(500)),
      reason: "onarim",
      contact: visitor("Ege Tarım Makinaları San. ve Tic. Ltd. Şti.", "Hasan Özdemir", "hasan.ozdemir@example.com", "+90 532 000 20 03", "İzmir", "Bornova", "Işıklar Mah. 201. Sok. No:3"),
      events: [
        ...opened(t, ege),
        ev(new Date(t.getTime() + 2 * HOUR), by(ege), "accepted", "accepted", ege),
        ev(new Date(t.getTime() + DAY), by(ege), "status", "inspecting", ege),
        ev(sent, by(ege), "price-sent", "price-pending", ege),
        ev(decided, CUSTOMER_ACTOR, "price-approved", "in-progress", ege),
        ev(new Date(t.getTime() + 3 * DAY), by(ege), "status", "done", ege),
      ],
      finish: (r) => {
        work(r, ege, new Date(t.getTime() + 26 * HOUR), { paid: true, part: "asiri-yuk", operations: ["islem-ariza-tespiti", "islem-kart-degisimi"], km: 24 });
        r.approvals = [approval(r, ege, sent, { decision: "approved", at: decided, channel: "site" })];
      },
    });
  })();

  // 4 · Ucret reddedildi, makine onarilmadan iade edildi ("İptal", nedeni kendiliginden).
  const s4 = (() => {
    const t = ago(15);
    const sent = new Date(t.getTime() + 27 * HOUR);
    const decided = new Date(t.getTime() + 31 * HOUR);
    return request({
      n: 4,
      slug: "multicut-60-s",
      serial: dealerSale("ZW-2026-900019", "multicut-60-s", "d-anadolu-kaynak", ago(900)),
      reason: "onarim",
      contact: visitor("Yıldız Metal Sanayi A.Ş.", "Burak Yıldız", "burak.yildiz@example.com", "+90 532 000 20 04", "İstanbul", "Esenyurt", "Akçaburgaz Mah. 3015. Sok. No:2"),
      events: [
        ...opened(t, center),
        ev(new Date(t.getTime() + 2 * HOUR), by(center), "accepted", "accepted", center),
        ev(new Date(t.getTime() + DAY), by(center), "status", "inspecting", center),
        ev(sent, by(center), "price-sent", "price-pending", center),
        ev(decided, CUSTOMER_ACTOR, "price-rejected", "inspecting", center),
        ev(new Date(t.getTime() + 2 * DAY), by(center), "closed-unrepaired", "cancelled", center, UNREPAIRED_NOTE),
      ],
      finish: (r) => {
        work(r, center, new Date(t.getTime() + 26 * HOUR), { paid: true, operations: ["islem-ariza-tespiti"] });
        r.approvals = [approval(r, center, sent, { decision: "rejected", at: decided, channel: "site" })];
      },
    });
  })();

  // 5 · Islemde: makineyi musteri servise getirdi, talebi servis acti; ucreti musteri telefonda onayladi.
  const s5 = (() => {
    const t = ago(9);
    const sent = new Date(t.getTime() + 26 * HOUR);
    const decided = new Date(t.getTime() + 28 * HOUR);
    return request({
      n: 5,
      slug: "ultimate-205-mte-pro",
      serial: dealerSale("ZW-2026-900020", "ultimate-205-mte-pro", ostim, ago(400)),
      reason: "bakim",
      origin: "service",
      contact: visitor("Ostim Makina İmalat Ltd. Şti.", "Serkan Aslan", "serkan.aslan@example.com", "+90 532 000 20 05", "Ankara", "Yenimahalle", "Ostim OSB 1234. Cad. No:21"),
      events: [
        ev(t, by(ostim), "created", "accepted", ostim),
        ev(new Date(t.getTime() + 3 * HOUR), by(ostim), "status", "inspecting", ostim),
        ev(sent, by(ostim), "price-sent", "price-pending", ostim),
        ev(decided, by(ostim), "price-approved", "in-progress", ostim, APPROVAL_CHANNEL_LABELS.phone),
      ],
      finish: (r) => {
        work(r, ostim, new Date(t.getTime() + 25 * HOUR), { paid: true, operations: ["islem-periyodik-bakim"] });
        r.approvals = [approval(r, ostim, sent, { decision: "approved", at: decided, channel: "phone" })];
      },
    });
  })();

  // 6 · Ucret onayi bekliyor: liste musteriye gitti, karar yok.
  const s6 = (() => {
    const t = ago(6);
    const sent = new Date(t.getTime() + 27 * HOUR);
    return request({
      n: 6,
      slug: "multicut-105-cnc",
      serial: dealerSale("ZW-2026-900021", "multicut-105-cnc", ege, ago(700)),
      reason: "onarim",
      contact: visitor("Aliağa Gemi Söküm A.Ş.", "Deniz Şimşek", "deniz.simsek@example.com", "+90 532 000 20 06", "İzmir", "Karşıyaka", "Örnekköy Mah. 7184. Sok. No:12"),
      events: [
        ...opened(t, ege),
        ev(new Date(t.getTime() + 3 * HOUR), by(ege), "accepted", "accepted", ege),
        ev(new Date(t.getTime() + DAY), by(ege), "status", "inspecting", ege),
        ev(sent, by(ege), "price-sent", "price-pending", ege),
      ],
      finish: (r) => {
        work(r, ege, new Date(t.getTime() + 26 * HOUR), { paid: true, part: "nem", operations: ["islem-ariza-tespiti", "islem-kart-degisimi"], km: 18 });
        r.approvals = [approval(r, ege, sent)];
      },
    });
  })();

  // 7 · Inceleniyor (merkez): makinenin garantisi gecerli (sitedeki siparisten, w7).
  const s7 = (() => {
    const t = ago(3);
    return request({
      n: 7,
      slug: "forcemig-200",
      serial: "ZW-2026-900016",
      reason: "kurulum",
      contact: elifContact,
      events: [...opened(t, center), ev(new Date(t.getTime() + 2 * HOUR), by(center), "accepted", "accepted", center), ev(new Date(t.getTime() + DAY), by(center), "status", "inspecting", center)],
    });
  })();

  // 9 · Ustlenildi (merkez), uye olmayanin talebi; garanti kaydi yok.
  const s9 = (() => {
    const t = ago(2);
    return request({
      n: 9,
      slug: "forcemig-200",
      serial: dealerSale("ZW-2026-900022", "forcemig-200", "d-anadolu-kaynak", ago(600)),
      reason: "onarim",
      contact: visitor("Kaya Otomotiv Yan Sanayi Ltd. Şti.", "Emre Kaya", "emre.kaya@example.com", "+90 532 000 20 08", "İstanbul", "Başakşehir", "İkitelli OSB Metal İş San. Sit. 4. Blok No:18"),
      events: [...opened(t, center), ev(new Date(t.getTime() + 2 * HOUR), by(center), "accepted", "accepted", center)],
    });
  })();

  // 10 · Ustlenildi (merkez), demo bireysel uyenin talebi; garanti kaydi yok. Merkez
  // servisin ustlendigi en yeni talep (veritabani modunun ucret onayi testi bunu kullanir).
  const s10 = (() => {
    const t = ago(1, 12);
    return request({
      n: 10,
      slug: "forcemig-200",
      serial: dealerSale("ZW-2026-900023", "forcemig-200", "d-basak-hirdavat", ago(800)),
      reason: "onarim",
      contact: ahmetContact,
      events: [...opened(t, center), ev(new Date(t.getTime() + 4 * HOUR), by(center), "accepted", "accepted", center)],
    });
  })();

  // 11 · Servise atandi, 24 saattir yanitsiz (yetkili servis); musteriyle yazisma bu talepte.
  const s11 = (() => {
    const t = ago(1, 8);
    return request({
      n: 11,
      slug: "evomig-205-p",
      serial: dealerSale("ZW-2026-900024", "evomig-205-p", ostim, ago(300)),
      reason: "egitim",
      contact: visitor("Sincan Tarım Makinaları Ltd. Şti.", "Ali Doğan", "ali.dogan@example.com", "+90 532 000 20 10", "Ankara", "Sincan", "1. OSB Ahi Evran Cad. No:9"),
      events: opened(t, ostim),
    });
  })();

  // 8 · Talep alindi: yonetici talebi servisten geri aldi, kendisi atayacak.
  const s8 = (() => {
    const t = ago(2, 12);
    return request({
      n: 8,
      slug: "forcearc-200-mma",
      serial: dealerSale("ZW-2026-900025", "forcearc-200-mma", "d-basak-hirdavat", ago(100)),
      reason: "kurulum",
      contact: visitor("Menemen Plastik Ltd. Şti.", "Gökhan Çetin", "gokhan.cetin@example.com", "+90 532 000 20 11", "İzmir", "Menemen", "Ulukent Sanayi Sitesi 12. Sok. No:4"),
      events: [...opened(t, ege), ev(new Date(t.getTime() + 2 * HOUR), ADMIN, "status", "received", undefined, "Müşteri kurulum tarihini değiştirecek; yeniden atanacak.")],
    });
  })();

  // 12 · Servise atandi, yeni (merkez servis, 24 saat dolmadi): en yeni talep. Demo bireysel
  // uyenin: Hesabim'da servis ustlenmeden once servis bilgisi gorunmez (K-134).
  const s12 = (() => {
    const t = ago(0, 3);
    return request({
      n: 12,
      slug: "ultimate-255-mma",
      serial: dealerSale("ZW-2026-900026", "ultimate-255-mma", "d-basak-hirdavat", ago(150)),
      reason: "onarim",
      contact: ahmetContact,
      events: opened(t, center),
    });
  })();

  // Kayit numaralari acilis sirasiyla artar.
  const serviceRequests = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12];
  return { orders, returnRequests, couponRedemptions, warranties, serviceRequests, sold };
}
