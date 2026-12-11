import { getTableName } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT, PgTable } from "drizzle-orm/pg-core";
import { SAMPLE_PASSWORDS, demoHash, type Product, type ZenweldDatabase } from "@zenweld/data";
import { logEmail } from "./email-log";
import * as s from "./schema";
import { single } from "./rows";

/**
 * ORNEK VERIYI TABLOLARA YUKLEME (npm run db:seed; docs/SUNUCU.md › 5)
 *
 * Sitenin bugun tarayicida kurdugu ornek verinin (packages/data,
 * createSeedDatabase) tamami tablolara yazilir. Esleme belgedeki "Bugunku
 * veriden farklar" tablosuna gore yapilir: linkle baglanan kategori ve
 * gruplar kimlige, urunun secenekleri ve filtreleri ayri tablolara,
 * siparisin odeme, kargo ve gecmisi kolonlara ve tablolara ayrilir.
 *
 * JSON kolonlarindaki alan adlari uygulamadaki gibidir (fullName,
 * ratePercent ...); kayit katmani donusturmeden okur.
 *
 * Silinmis bir urune ya da uyeye baglanan kopya kayitlarda (siparis satiri,
 * teklif satiri, yorum ...) bag bos birakilir; ad ve kod kopyasi kalir
 * (VERITABANI.md › Genel kurallar › Silme: bosalir).
 */

type Insert<T extends PgTable> = T["$inferInsert"];

/** Tablo ve satirlari; tablolar yabanci anahtar sirasiyla yazilir. */
interface SeedTable<T extends PgTable = PgTable> {
  table: T;
  rows: Insert<T>[];
}

const date = (iso: string | undefined): Date | undefined => (iso ? new Date(iso) : undefined);
const required = (iso: string): Date => new Date(iso);
const entry = <T extends PgTable>(table: T, rows: Insert<T>[]): SeedTable => ({ table, rows }) as unknown as SeedTable;

/** Kombinasyonun yazimi: urunun secenek sirasiyla "tanim=deger", "|" ile. */
export function combinationKey(optionIds: string[], values: Record<string, string>): string {
  return optionIds.map((id) => `${id}=${values[id]}`).join("|");
}

/** Kargo firmasinin kimligi adindan: "Yurtiçi Kargo" -> "yurtici-kargo". */
export function carrierId(name: string): string {
  const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
  return name
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşü]/g, (ch) => map[ch] ?? ch)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Ornek verinin tablolara karsiligi; veritabanina dokunmaz (test edilebilir). */
export function seedTables(data: ZenweldDatabase): SeedTable[] {
  const productIds = new Set(data.products.map((p) => p.id));
  const userIds = new Set(data.users.map((u) => u.id));
  const productOf = (id: string | undefined) => (id && productIds.has(id) ? id : null);
  const userOf = (id: string | undefined) => (id && userIds.has(id) ? id : null);
  const dealerIds = new Set(data.dealers.map((d) => d.id));
  const dealerOf = (id: string | undefined) => (id && dealerIds.has(id) ? id : null);
  const groupId = new Map(data.categoryGroups.map((g) => [`${g.section}/${g.slug}`, g.id]));
  const categoryId = new Map(data.categories.map((c) => [c.slug, c.id]));
  const categoryOf = (slug: string | undefined) => (slug ? (categoryId.get(slug) ?? null) : null);
  const productName = new Map(data.products.map((p) => [p.id, p.name]));
  const shop = data.settings.shop;
  const carrierIds = new Map(shop.carriers.map(({ name }) => [name, carrierId(name)]));

  /* ------------------------------ Katalog ------------------------------ */

  const groups = data.categoryGroups.map((g) => ({
    id: g.id,
    section: g.section,
    slug: g.slug,
    name: g.name,
    description: g.description,
    aboutText: g.aboutText,
    image: g.image,
    position: g.order,
    code: g.code,
    seo: g.seo,
  }));

  const categories = data.categories.map((c) => {
    const group = groupId.get(`${c.section}/${c.group}`);
    if (!group) throw new Error(`Kategorinin grubu yok: ${c.slug} (${c.section}/${c.group})`);
    return {
      id: c.id,
      groupId: group,
      slug: c.slug,
      name: c.name,
      description: c.description,
      aboutText: c.aboutText,
      image: c.image,
      icon: c.icon,
      code: c.code,
      position: c.order,
      seo: c.seo,
    };
  });

  const optionDefinitions = data.optionDefinitions.map((d, i) => ({ id: d.id, name: d.name, position: i }));
  const optionValues = data.optionDefinitions.flatMap((d) =>
    d.values.map((v, i) => ({ optionDefinitionId: d.id, id: v.id, label: v.label, position: i })),
  );
  const categoryOptionDefinitions = data.categories.flatMap((c) =>
    (c.optionIds ?? []).map((id, i) => ({ categoryId: c.id, optionDefinitionId: id, position: i })),
  );
  const categoryFilters = data.categories.flatMap((c) =>
    (c.filters ?? []).map((f, i) => ({ categoryId: c.id, id: f.id, name: f.name, position: i })),
  );
  const categoryFilterValues = data.categories.flatMap((c) =>
    (c.filters ?? []).flatMap((f) =>
      f.values.map((v, i) => ({ categoryId: c.id, filterId: f.id, id: v.id, label: v.label, position: i })),
    ),
  );

  const productCategory = (p: Product) => {
    const id = categoryId.get(p.categorySlug);
    if (!id) throw new Error(`Ürünün kategorisi yok: ${p.slug} (${p.categorySlug})`);
    return id;
  };

  const products = data.products.map((p) => {
    const discount = p.discount && p.discount.percent > 0 ? p.discount : undefined;
    return {
      id: p.id,
      slug: p.slug,
      sku: p.sku,
      name: p.name,
      categoryId: productCategory(p),
      modelCode: p.modelCode,
      brand: p.brand,
      shortDescription: p.shortDescription,
      description: p.description,
      priceExVat: p.priceExVat,
      vatRate: p.vatRate,
      currency: p.currency,
      discountPercent: discount?.percent,
      discountStartsAt: date(discount?.startsAt),
      discountEndsAt: date(discount?.endsAt),
      images: p.images,
      specs: p.specs,
      inTheBox: p.inTheBox,
      highlights: p.highlights,
      processes: p.processes,
      position: p.order,
      manualUrl: p.manualUrl,
      warrantyMonths: p.warrantyMonths,
      active: p.active,
      discontinued: p.discontinued ?? false,
      seo: p.seo,
      createdAt: required(p.createdAt),
      updatedAt: required(p.updatedAt),
    };
  });

  const productOptions = data.products.flatMap((p) =>
    (p.options?.optionIds ?? []).map((id, i) => ({ productId: p.id, optionDefinitionId: id, position: i })),
  );
  const productVariants = data.products.flatMap((p) =>
    (p.options?.variants ?? []).map((v, i) => ({
      productId: p.id,
      id: v.id,
      combinationKey: combinationKey(p.options!.optionIds, v.values),
      sku: v.sku,
      priceDeltaExVat: v.priceDeltaExVat,
      specOverrides: v.specOverrides,
      inTheBox: v.inTheBox,
      image: v.image,
      position: i,
    })),
  );
  const productVariantValues = data.products.flatMap((p) =>
    (p.options?.variants ?? []).flatMap((v) =>
      Object.entries(v.values).map(([definitionId, valueId]) => ({
        productId: p.id,
        variantId: v.id,
        optionDefinitionId: definitionId,
        optionValueId: valueId,
      })),
    ),
  );
  const productFilterValues = data.products.flatMap((p) =>
    Object.entries(p.filterValues ?? {}).flatMap(([filterId, valueIds]) =>
      valueIds.map((valueId) => ({ productId: p.id, categoryId: productCategory(p), filterId, valueId })),
    ),
  );

  const redirects = [
    ...data.products.flatMap((p) => [
      ...(p.previousSlugs ?? []).map((slug) => ({ oldPath: `/urun/${slug}`, targetType: "product", targetId: p.id })),
      ...(p.options?.variants ?? []).flatMap((v) =>
        (v.previousSlugs ?? []).map((slug) => ({
          oldPath: `/urun/${slug}`,
          targetType: "product",
          targetId: p.id,
          variantId: v.id,
        })),
      ),
    ]),
    ...data.categories.flatMap((c) =>
      (c.previousPaths ?? []).map((path) => ({ oldPath: path, targetType: "category", targetId: c.id })),
    ),
    ...data.categoryGroups.flatMap((g) =>
      (g.previousPaths ?? []).map((path) => ({ oldPath: path, targetType: "group", targetId: g.id })),
    ),
    ...data.blogPosts.flatMap((b) =>
      (b.previousSlugs ?? []).map((slug) => ({ oldPath: `/blog/${slug}`, targetType: "blog", targetId: b.id })),
    ),
    ...data.news.flatMap((n) =>
      (n.previousSlugs ?? []).map((slug) => ({ oldPath: `/haberler/${slug}`, targetType: "news", targetId: n.id })),
    ),
    ...data.events.flatMap((e) =>
      (e.previousSlugs ?? []).map((slug) => ({ oldPath: `/etkinlikler/${slug}`, targetType: "event", targetId: e.id })),
    ),
  ];

  /* --------------------------- Bayi ve stok --------------------------- */

  const retailers = data.retailers.map((r) => ({
    id: r.id,
    name: r.name,
    websiteUrl: r.websiteUrl,
    logoText: r.logoText,
    logoUrl: r.logoUrl,
    isOwnStore: r.isOwnStore,
    city: r.city,
    active: r.active,
  }));
  const dealers = data.dealers.map((d) => ({
    id: d.id,
    name: d.name,
    city: d.city,
    district: d.district,
    address: d.address,
    phone: d.phone,
    whatsapp: d.whatsapp,
    lat: d.lat,
    lng: d.lng,
    badges: d.badges,
    workingHours: d.workingHours,
    retailerId: d.retailerId,
    forceDealer: d.forceDealer,
    forceContacts: d.forceContacts ?? [],
    taxNumber: d.taxNumber,
    active: d.active,
  }));
  const stockImports = data.stockImports.map((i) => ({
    id: i.id,
    sourceType: i.sourceType,
    sourceId: i.sourceId,
    kind: i.kind,
    fileName: i.fileName,
    note: i.note,
    createdAt: required(i.createdAt),
    createdBy: i.createdBy,
    ...i.summary,
    previous: i.previous,
    revertedAt: date(i.revertedAt),
  }));
  const stockRow = (r: ZenweldDatabase["dealerStock"][number] | ZenweldDatabase["retailerStock"][number]) => ({
    productId: r.productId,
    variantId: r.variantId ?? "",
    sku: r.sku,
    quantity: r.quantity,
    price: r.price,
    url: r.url,
    updatedAt: required(r.updatedAt),
  });
  const dealerStock = data.dealerStock.map((r) => ({ dealerId: r.dealerId, ...stockRow(r) }));
  const retailerStock = data.retailerStock.map((r) => ({ retailerId: r.retailerId, ...stockRow(r) }));
  const skuAliases = data.skuAliases.map((a) => ({
    sourceId: a.sourceId,
    code: a.code,
    productId: a.productId,
    variantId: a.variantId ?? "",
  }));

  /* ------------------------------ Uyeler ------------------------------ */

  const users = data.users.map((u) => ({
    id: u.id,
    role: u.role,
    status: u.status,
    email: u.email,
    passwordHash: u.passwordHash,
    firstName: u.firstName,
    lastName: u.lastName,
    phone: u.phone,
    companyName: u.companyName,
    taxOffice: u.taxOffice,
    taxNumber: u.taxNumber,
    sector: u.sector,
    city: u.city,
    newsletter: u.newsletter,
    createdAt: required(u.createdAt),
    updatedAt: required(u.createdAt),
    lastLoginAt: date(u.lastLoginAt),
    // Ornek hesaplar e-postasi dogrulanmis yuklenir (KARARLAR K-184).
    emailVerifiedAt: u.emailVerified === false ? null : required(u.createdAt),
  }));
  // Teknik servis paneli (KARARLAR K-131): bayisi olmayan kayit yazilmaz.
  const serviceAccounts = data.serviceAccounts
    .filter((a) => a.kind === "center" || dealerOf(a.dealerId))
    .map((a) => ({
      id: a.id,
      username: a.username,
      passwordHash: a.passwordHash,
      kind: a.kind,
      dealerId: a.kind === "authorized" ? dealerOf(a.dealerId) : null,
      contactName: a.contactName,
      email: a.email,
      address: a.address,
      city: a.city,
      district: a.district,
      phone: a.phone,
      lat: a.lat,
      lng: a.lng,
      status: a.status,
      createdAt: required(a.createdAt),
      updatedAt: required(a.createdAt),
      lastLoginAt: date(a.lastLoginAt),
    }));
  const serviceTechnicians = data.serviceTechnicians
    .filter((t) => !t.dealerId || dealerOf(t.dealerId))
    .map((t) => ({ id: t.id, dealerId: dealerOf(t.dealerId), name: t.name, active: t.active }));
  // Satilmis makinelerin seri numaralari (KARARLAR K-132).
  const machineSerials = data.machineSerials.map((m) => ({
    id: m.id,
    serialNumber: m.serialNumber,
    sapItemCode: m.sapItemCode,
    itemName: m.itemName,
    productId: productOf(m.productId),
    variantId: m.variantId,
    soldAt: m.soldAt,
    sapDocNo: m.sapDocNo,
    buyerName: m.buyerName,
    buyerTaxNumber: m.buyerTaxNumber,
    buyerKind: m.buyerKind,
    dealerId: dealerOf(m.dealerId),
    orderCode: m.orderCode,
    createdAt: required(m.createdAt),
    updatedAt: required(m.createdAt),
  }));
  const addresses = data.addresses.map((a) => ({
    id: a.id,
    userId: a.userId,
    title: a.title,
    fullName: a.fullName,
    phone: a.phone,
    city: a.city,
    district: a.district,
    line: a.line,
    isDefault: a.isDefault,
  }));

  /* ---------------------- Ayarlar, odeme ve kargo ---------------------- */

  const paymentPos = shop.pos.map((p, i) => ({
    id: p.id,
    bankShortName: p.bankShortName,
    name: p.name,
    program: p.program,
    merchantNo: p.merchantNo,
    posName: p.posName,
    active: p.active,
    isDefault: p.isDefault,
    position: i,
    installments: p.installments,
    commissions: p.commissions,
  }));
  const posIds = new Set(shop.pos.map((p) => p.id));
  const bankAccounts = shop.bankAccounts.map((b, i) => ({
    id: b.id,
    bankName: b.bankName,
    accountHolder: b.accountHolder,
    iban: b.iban,
    position: i,
  }));
  const carriers = shop.carriers.map((c, i) => ({ id: carrierId(c.name), name: c.name, trackingUrl: c.trackingUrl ?? null, position: i }));
  const settings = [
    {
      key: "shop",
      value: {
        freeShippingThreshold: shop.freeShippingThreshold,
        shippingFee: shop.shippingFee,
        minInstallmentAmount: shop.minInstallmentAmount,
        transferDueDays: shop.transferDueDays,
      },
    },
    { key: "stock", value: data.settings.stock },
    { key: "rich_text", value: data.settings.richText },
    { key: "home_hero", value: data.settings.homeHero },
    { key: "home_videos", value: data.settings.homeVideos },
    { key: "company", value: data.settings.company },
  ];

  /* ------------------------ Teklif ve siparis ------------------------ */

  const quotes = data.quotes.map((q) => ({
    id: q.id,
    code: q.code,
    userId: userOf(q.userId),
    status: q.status,
    companyName: q.companyName,
    contactName: q.contactName,
    email: q.email,
    phone: q.phone,
    taxNumber: q.taxNumber,
    city: q.city,
    paymentPreference: q.paymentPreference,
    termDays: q.termDays,
    message: q.message,
    assignedTo: q.assignedTo,
    adminNote: q.adminNote,
    createdAt: required(q.createdAt),
    updatedAt: required(q.updatedAt),
  }));
  const quoteItems = data.quotes.flatMap((q) =>
    q.items.map((item, line) => ({
      quoteId: q.id,
      line,
      productId: productOf(item.productId),
      productName: item.productName,
      sku: item.sku,
      variantLabel: item.variantLabel,
      quantity: item.quantity,
      note: item.note,
    })),
  );

  const orders = data.orders.map((o) => ({
    id: o.id,
    code: o.code,
    userId: userOf(o.userId),
    status: o.status,
    customerName: o.customerName,
    email: o.email,
    phone: o.phone,
    shippingAddress: o.shippingAddress,
    invoice: o.invoice,
    subtotal: o.subtotal,
    vat: o.vat,
    shipping: o.shipping,
    installmentFee: o.installmentFee,
    couponCode: o.coupon?.code,
    couponDiscount: o.coupon?.discount ?? 0,
    total: o.total,
    paymentMethod: o.payment.method,
    installments: o.payment.installments,
    cardBrand: o.payment.cardBrand,
    cardProgram: o.payment.cardProgram,
    cardLast4: o.payment.cardLast4,
    posId: o.payment.posId && posIds.has(o.payment.posId) ? o.payment.posId : null,
    posName: o.payment.posName,
    commissionPercent: o.payment.commissionPercent,
    paidAt: date(o.payment.paidAt),
    dueAt: date(o.payment.dueAt),
    customerNote: o.customerNote,
    adminNote: o.adminNote,
    termsAcceptedAt: required(o.termsAcceptedAt),
    createdAt: required(o.createdAt),
    updatedAt: required(o.updatedAt),
  }));
  const orderItems = data.orders.flatMap((o) =>
    o.items.map((item, line) => ({
      orderId: o.id,
      line,
      productId: productOf(item.productId),
      productName: item.productName,
      sku: item.sku,
      variantLabel: item.variantLabel,
      quantity: item.quantity,
      unitPriceExVat: item.unitPriceExVat,
      vatRate: item.vatRate,
      unitPrice: item.unitPrice,
      couponDiscount: item.couponDiscount ?? 0,
    })),
  );
  const orderStatusHistory = data.orders.flatMap((o) =>
    o.history.map((h, seq) => ({ orderId: o.id, seq, status: h.status, at: required(h.at), note: h.note })),
  );
  const shipments = data.orders.flatMap((o) =>
    o.shipment
      ? [
          {
            id: `shp-${o.id}`,
            orderId: o.id,
            kind: "outbound",
            carrierId: carrierIds.get(o.shipment.carrier) ?? null,
            carrierName: o.shipment.carrier,
            trackingNumber: o.shipment.trackingNumber,
            shippedAt: required(o.shipment.shippedAt),
            deliveredAt: date(o.shipment.deliveredAt),
          },
        ]
      : [],
  );

  const returnRequests = data.returnRequests.map((r) => ({
    id: r.id,
    code: r.code,
    orderId: r.orderId,
    orderCode: r.orderCode,
    userId: userOf(r.userId),
    customerName: r.customerName,
    email: r.email,
    phone: r.phone,
    reason: r.reason,
    note: r.note,
    status: r.status,
    adminNote: r.adminNote,
    createdAt: required(r.createdAt),
    updatedAt: required(r.updatedAt),
  }));
  const returnRequestItems = data.returnRequests.flatMap((r) =>
    r.items.map((item) => ({
      returnRequestId: r.id,
      orderLine: item.line,
      productId: productOf(item.productId),
      productName: item.productName,
      sku: item.sku,
      variantLabel: item.variantLabel,
      quantity: item.quantity,
    })),
  );

  /* ------------------------------ Kuponlar ------------------------------ */

  const coupons = data.coupons.map((c) => ({
    id: c.id,
    code: c.code,
    name: c.name,
    discountType: c.discountType,
    discountValue: c.discountValue,
    minCartTotal: c.minCartTotal,
    startsAt: date(c.startsAt),
    endsAt: date(c.endsAt),
    totalUsageLimit: c.totalUsageLimit,
    perUserLimit: c.perUserLimit,
    scope: c.scope,
    audience: c.audience,
    active: c.active,
    createdAt: required(c.createdAt),
    updatedAt: required(c.updatedAt),
  }));
  const couponTargets = data.coupons.flatMap((c) => [
    ...c.productIds.filter((id) => productIds.has(id)).map((productId) => ({ couponId: c.id, productId })),
    ...c.categoryIds.map((categoryId) => ({ couponId: c.id, categoryId })),
  ]);
  const couponCustomers = data.coupons.flatMap((c) => c.customerEmails.map((email) => ({ couponId: c.id, email })));
  const couponRedemptions = data.couponRedemptions.map((r) => ({
    couponId: r.couponId,
    couponCode: r.couponCode,
    userId: userOf(r.userId),
    orderId: r.orderId,
    discountAmount: r.discountAmount,
    createdAt: required(r.createdAt),
    releasedAt: date(r.releasedAt),
  }));

  /* --------------------- Servis, garanti ve yorumlar --------------------- */

  // Ornek bayilik basvurulari (her durumdan bir; K-176). db:yukle yuklemez.
  const dealerApplications = (data.dealerApplications ?? []).map((a) => ({
    id: a.id,
    status: a.status,
    companyName: a.companyName,
    taxInfo: a.taxInfo ?? null,
    city: a.city ?? null,
    sector: a.sector ?? null,
    yearsInSector: a.yearsInSector ?? null,
    brands: a.brands ?? null,
    hasShowroom: a.hasShowroom ?? null,
    hasService: a.hasService ?? null,
    contactName: a.contactName ?? null,
    email: a.email,
    phone: a.phone ?? null,
    message: a.message ?? null,
    userId: userOf(a.userId),
    adminNote: a.adminNote ?? null,
    createdAt: required(a.createdAt),
    updatedAt: required(a.updatedAt),
  }));

  // Ornek mesajlar (iletisim formu, urun sorusu; K-130). db:yukle yuklemez.
  const supportMessages = (data.supportMessages ?? []).map((m) => ({
    id: m.id,
    type: m.type,
    status: m.status,
    name: m.name ?? null,
    email: m.email ?? null,
    phone: m.phone ?? null,
    subject: m.subject ?? null,
    message: m.message,
    productId: productOf(m.productId),
    productName: m.productName ?? null,
    productSku: m.productSku ?? null,
    pageUrl: m.pageUrl ?? null,
    userId: userOf(m.userId),
    adminNote: m.adminNote ?? null,
    createdAt: required(m.createdAt),
    updatedAt: required(m.updatedAt),
  }));
  const serviceRequests = data.serviceRequests.map((r) => ({
    id: r.id,
    code: r.code,
    status: r.status,
    categoryId: categoryOf(r.categorySlug),
    productId: productOf(r.productId),
    productName: r.productName,
    reasons: r.reasons,
    complaint: r.complaint,
    companyName: r.companyName,
    address: r.address,
    city: r.city,
    district: r.district,
    email: r.email,
    phone: r.phone,
    contactName: r.contactName,
    contactGsm: r.contactGsm,
    userId: userOf(r.userId),
    serialNumber: r.serialNumber,
    serviceDealerId: r.serviceCenter ? null : dealerOf(r.serviceDealerId),
    serviceCenter: Boolean(r.serviceCenter),
    assignedAt: date(r.assignedAt),
    origin: r.origin ?? "site",
    adminNote: r.adminNote,
    workTechnician: r.work?.technician,
    workFinding: r.work?.finding,
    workLaborMinutes: r.work?.laborMinutes,
    workCoverage: r.work?.coverage,
    createdAt: required(r.createdAt),
    updatedAt: required(r.updatedAt),
  }));
  // Talebin degisiklik kaydi (K-134).
  const serviceRequestEvents = data.serviceRequests.flatMap((r) =>
    (r.events ?? []).map((e) => ({ requestId: r.id, at: required(e.at), actor: e.actor, action: e.action, status: e.status, point: e.point, note: e.note })),
  );
  // Maliyet listesi satirlari (K-140, K-147).
  const sparePartIds = new Set(data.spareParts.map((p) => p.id));
  const serviceRequestParts = data.serviceRequests.flatMap((r) =>
    (r.parts ?? []).map((l) => ({
      id: l.id,
      requestId: r.id,
      partId: l.partId && sparePartIds.has(l.partId) ? l.partId : null,
      code: l.code,
      name: l.name,
      unitPrice: l.unitPrice,
      quantity: l.quantity,
      reason: l.reason,
      note: l.note,
      at: required(l.at),
      actor: l.actor,
    })),
  );
  // Maliyet listesindeki ucretler (iscilik, kurulum, yol; K-153).
  const serviceRequestCharges = data.serviceRequests.flatMap((r) =>
    (r.charges ?? []).map((l) => ({
      id: l.id,
      requestId: r.id,
      kind: l.kind,
      operationId: l.operationId,
      name: l.name,
      customerUnit: l.customerUnit,
      serviceUnit: l.serviceUnit,
      quantity: l.quantity,
      at: required(l.at),
      actor: l.actor,
    })),
  );
  // Ucret onaylari (5.2; K-153).
  const serviceRequestApprovals = data.serviceRequests.flatMap((r) =>
    (r.approvals ?? []).map((a) => ({
      id: a.id,
      requestId: r.id,
      sentAt: required(a.sentAt),
      sentBy: a.sentBy,
      lines: a.lines,
      total: a.total,
      decision: a.decision,
      decidedAt: date(a.decidedAt),
      decidedBy: a.decidedBy,
      channel: a.channel,
    })),
  );
  // Yedek parcalar ve patlak semalar (sembolik ornek; K-147).
  const spareParts = data.spareParts.map((p) => ({ id: p.id, code: p.code, name: p.name, price: p.price }));
  const sparePartModels = data.spareParts.flatMap((p) => p.productIds.filter((id) => productIds.has(id)).map((productId) => ({ partId: p.id, productId })));
  const schematics = data.schematics
    .filter((sc) => productIds.has(sc.productId))
    .map((sc, i) => ({ id: sc.id, productId: sc.productId, title: sc.title, imageUrl: sc.imageUrl ?? null, position: i }));
  const schematicParts = data.schematics
    .filter((sc) => productIds.has(sc.productId))
    .flatMap((sc) => sc.parts.filter((p) => sparePartIds.has(p.partId)).map((p) => ({ schematicId: sc.id, number: p.number, partId: p.partId, x: p.x ?? null, y: p.y ?? null })));
  // Servis fiyat listeleri (ornek; K-150).
  const serviceOperations = data.servicePrices.operations.map((o, i) => ({
    id: o.id,
    name: o.name,
    customerPrice: o.customerPrice,
    servicePay: o.servicePay,
    active: o.active,
    // Ekleme sirasi okunurken korunsun diye saniye arayla.
    createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, i)),
  }));
  const installationPrices = data.servicePrices.installations
    .filter((p) => productIds.has(p.productId))
    .map((p) => ({ productId: p.productId, customerPrice: p.customerPrice, servicePay: p.servicePay }));
  const serviceRates = [{ key: "km", price: data.servicePrices.kmPrice }];
  const warranties = data.warranties.map((w) => ({
    id: w.id,
    serialNumber: w.serialNumber,
    categoryId: categoryOf(w.categorySlug),
    productId: productOf(w.productId),
    productName: productName.get(w.productId),
    ownerName: w.ownerName,
    email: w.email,
    phone: w.phone,
    city: w.city,
    postalCode: w.postalCode,
    address: w.address,
    sellerTaxNumber: w.sellerTaxNumber,
    registeredAt: required(w.registeredAt),
    expiresAt: w.expiresAt.slice(0, 10),
    extended: w.extended,
    proof: w.proof,
    checkStatus: w.check,
    purchaseDate: w.purchaseDate,
    startsAt: w.startsAt,
    invoiceNo: w.invoiceNo,
    checkNote: w.checkNote,
    checkedAt: w.checkedAt ? new Date(w.checkedAt) : undefined,
    checkedBy: w.checkedBy,
    // Ornek kayitlarda fatura dosyasi yoktur (demo modunda dosya tarayicidadir).
  }));
  const reviews = data.reviews.map((r) => ({
    id: r.id,
    productId: productOf(r.productId),
    userId: userOf(r.userId),
    authorName: r.authorName,
    rating: r.rating,
    title: r.title,
    body: r.body,
    media: r.media,
    verifiedPurchase: r.verifiedPurchase,
    approved: r.approved,
    featured: r.featured,
    createdAt: required(r.createdAt),
    updatedAt: required(r.createdAt),
  }));

  /* ------------------------------ Icerik ------------------------------ */

  const blogPosts = data.blogPosts.map((b) => ({
    id: b.id,
    slug: b.slug,
    title: b.title,
    excerpt: b.excerpt,
    body: b.body,
    coverUrl: b.coverUrl,
    category: b.category,
    author: b.author,
    publishedAt: required(b.publishedAt),
    active: b.active ?? true,
    seo: b.seo,
  }));
  const news = data.news.map((n) => ({
    id: n.id,
    slug: n.slug,
    title: n.title,
    summary: n.summary,
    body: n.body,
    coverUrl: n.coverUrl,
    images: n.images,
    publishedAt: required(n.publishedAt),
    active: n.active,
    seo: n.seo,
  }));
  const events = data.events.map((e) => ({
    id: e.id,
    slug: e.slug,
    title: e.title,
    summary: e.summary,
    description: e.description,
    startDate: e.startDate,
    endDate: e.endDate,
    venue: e.venue,
    city: e.city,
    country: e.country,
    logoUrl: e.logoUrl,
    images: e.images,
    websiteUrl: e.websiteUrl,
    active: e.active,
    seo: e.seo,
  }));
  const faqs = data.faqs.map((f, i) => ({ id: f.id, question: f.question, answer: f.answer, topic: f.topic, position: i }));
  const videos = data.videos.map((v, i) => ({
    id: v.id,
    source: v.source,
    youtubeId: v.youtubeId ?? null,
    title: v.title ?? null,
    productId: v.productId ?? null,
    coverUrl: v.cover ?? null,
    showOnHome: v.showOnHome,
    showOnProduct: v.showOnProduct,
    active: v.active,
    position: i,
    fileStatus: v.file?.status ?? null,
    fileHd: v.file?.hd ?? null,
    fileSd: v.file?.sd ?? null,
    filePoster: v.file?.poster ?? null,
    durationSeconds: v.file?.durationSeconds ?? null,
    width: v.file?.width ?? null,
    height: v.file?.height ?? null,
    createdAt: new Date(v.createdAt),
    updatedAt: new Date(v.createdAt),
  }));
  const salesReps = data.salesReps.map((r) => ({
    id: r.id,
    name: r.name,
    region: r.region,
    phone: r.phone,
    email: r.email,
    photoUrl: r.photoUrl,
    position: r.order,
    active: r.active,
  }));
  const legalPages = data.legalPages.map((p) => ({ id: p.id, title: p.title, body: p.body, updatedAt: required(p.updatedAt) }));
  const { updatedAt: aboutUpdatedAt, ...aboutContent } = data.about;
  const aboutPage = [{ id: 1, content: aboutContent, updatedAt: required(aboutUpdatedAt) }];
  const pageSeo = Object.entries(data.pageSeo ?? {}).map(([path, f]) => ({
    path,
    title: f.title,
    description: f.description,
  }));
  const documentPages = data.documentPages.map((p) => ({ section: p.section, title: p.title, subtitle: p.subtitle }));
  const documents = data.documents.map((d, i) => ({
    id: d.id,
    section: d.section,
    title: d.title,
    productId: productOf(d.productId),
    lotNumber: d.lotNumber,
    fileName: d.fileName,
    mimeType: d.mimeType,
    sizeBytes: d.size,
    fileKey: d.fileKey,
    active: d.active,
    position: i,
    createdAt: required(d.createdAt),
    updatedAt: required(d.updatedAt),
  }));
  const recordCounters = Object.entries(data.recordCounters).map(([prefix, lastNumber]) => ({ prefix, lastNumber }));

  return [
    entry(s.categoryGroups, groups),
    entry(s.categories, categories),
    entry(s.optionDefinitions, optionDefinitions),
    entry(s.optionValues, optionValues),
    entry(s.categoryOptionDefinitions, categoryOptionDefinitions),
    entry(s.categoryFilters, categoryFilters),
    entry(s.categoryFilterValues, categoryFilterValues),
    entry(s.products, products),
    entry(s.productOptions, productOptions),
    entry(s.productVariants, productVariants),
    entry(s.productVariantValues, productVariantValues),
    entry(s.productFilterValues, productFilterValues),
    entry(s.redirects, redirects),
    entry(s.retailers, retailers),
    entry(s.dealers, dealers),
    entry(s.stockImports, stockImports),
    entry(s.dealerStock, dealerStock),
    entry(s.retailerStock, retailerStock),
    entry(s.skuAliases, skuAliases),
    entry(s.users, users),
    entry(s.addresses, addresses),
    entry(s.serviceAccounts, serviceAccounts),
    entry(s.serviceTechnicians, serviceTechnicians),
    entry(s.machineSerials, machineSerials),
    entry(s.paymentPos, paymentPos),
    entry(s.bankAccounts, bankAccounts),
    entry(s.carriers, carriers),
    entry(s.settings, settings),
    entry(s.quotes, quotes),
    entry(s.quoteItems, quoteItems),
    entry(s.orders, orders),
    entry(s.orderItems, orderItems),
    entry(s.orderStatusHistory, orderStatusHistory),
    entry(s.shipments, shipments),
    entry(s.returnRequests, returnRequests),
    entry(s.returnRequestItems, returnRequestItems),
    entry(s.coupons, coupons),
    entry(s.couponTargets, couponTargets),
    entry(s.couponCustomers, couponCustomers),
    entry(s.couponRedemptions, couponRedemptions),
    entry(s.serviceRequests, serviceRequests),
    entry(s.serviceRequestEvents, serviceRequestEvents),
    entry(s.spareParts, spareParts),
    entry(s.sparePartModels, sparePartModels),
    entry(s.schematics, schematics),
    entry(s.schematicParts, schematicParts),
    entry(s.serviceRequestParts, serviceRequestParts),
    entry(s.serviceRequestCharges, serviceRequestCharges),
    entry(s.serviceRequestApprovals, serviceRequestApprovals),
    entry(s.serviceOperations, serviceOperations),
    entry(s.installationPrices, installationPrices),
    entry(s.serviceRates, serviceRates),
    entry(s.dealerApplications, dealerApplications),
    entry(s.supportMessages, supportMessages),
    entry(s.warranties, warranties),
    entry(s.reviews, reviews),
    entry(s.blogPosts, blogPosts),
    entry(s.news, news),
    entry(s.events, events),
    entry(s.faqs, faqs),
    entry(s.videos, videos),
    entry(s.salesReps, salesReps),
    entry(s.legalPages, legalPages),
    entry(s.aboutPage, aboutPage),
    entry(s.pageSeo, pageSeo),
    entry(s.documentPages, documentPages),
    entry(s.documents, documents),
    entry(s.recordCounters, recordCounters),
  ];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- hem baglanti hem islem (transaction) kabul edilir
type Database = PgDatabase<PgQueryResultHKT, any>;

/** Bir seferde yazilan satir (PostgreSQL'in parametre sinirinin altinda kalir). */
const BATCH = 500;

/** Sifreyi guclu ozete (argon2id) ceviren islev; cagiran verir (@zenweld/auth › hashPassword). */
export type PasswordHasher = (plain: string) => Promise<string>;

/**
 * Ornek hesaplarin sifresi tabloya guclu ozetle yazilir: ornek verideki demo
 * ozeti ("zw1$..."; demo modu icin) bilinen ornek sifreden (SAMPLE_PASSWORDS)
 * yeniden ozetlenir. Veritabani modunda demo ozetiyle giris yapilamaz
 * (docs/SUNUCU.md › Sifre ve oturum). Sifresiz ornek uyenin bos ozeti bos
 * kalir.
 */
async function withStrongPasswords(data: ZenweldDatabase, hashPassword: PasswordHasher): Promise<ZenweldDatabase> {
  const plainOf = new Map<string, string>(Object.values(SAMPLE_PASSWORDS).map((plain) => [demoHash(plain), plain]));
  const strong = async <T extends { passwordHash: string }>(row: T): Promise<T> => {
    const plain = plainOf.get(row.passwordHash);
    return plain === undefined ? row : { ...row, passwordHash: await hashPassword(plain) };
  };
  return {
    ...data,
    users: await Promise.all(data.users.map(strong)),
    serviceAccounts: await Promise.all(data.serviceAccounts.map(strong)),
  };
}

/**
 * Ornek veriyi yazar; tablo basina yazilan satir sayisini dondurur. Islemi
 * (transaction) cagiran yonetir: yarida kalan yukleme geri alinsin.
 */
export async function seedDatabase(
  db: Database,
  data: ZenweldDatabase,
  hashPassword: PasswordHasher,
): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const { table, rows } of seedTables(await withStrongPasswords(data, hashPassword))) {
    for (let i = 0; i < rows.length; i += BATCH) {
      await db.insert(table).values(rows.slice(i, i + BATCH));
    }
    counts[getTableName(table)] = rows.length;
  }

  // Zenweld depo stogu: tek bir SAP okumasi olarak yazilir.
  if (data.warehouseStock.length > 0) {
    const syncedAt = data.warehouseStock.reduce((max, r) => (r.syncedAt > max ? r.syncedAt : max), "");
    const run = single(
      await db
        .insert(s.sapSyncRuns)
        .values({
          kind: "stock",
          startedAt: new Date(syncedAt),
          finishedAt: new Date(syncedAt),
          status: "success",
          rowsRead: data.warehouseStock.length,
        })
        .returning({ id: s.sapSyncRuns.id }),
    );
    const rows = data.warehouseStock.map((r) => ({
      sapItemCode: r.sapItemCode,
      itemName: r.itemName,
      quantity: r.quantity,
      syncedAt: new Date(r.syncedAt),
      syncRunId: run.id,
    }));
    for (let i = 0; i < rows.length; i += BATCH) await db.insert(s.warehouseStock).values(rows.slice(i, i + BATCH));
    counts.sap_sync_runs = 1;
    counts.warehouse_stock = rows.length;
  }

  // Ornek yazismalar (Panel › E-posta): numaralari veritabani verir; yanit,
  // yanitladigi e-postanin yeni numarasina baglanir. db:yukle yuklemez.
  const emails = [...(data.emailMessages ?? [])].sort((a, b) => a.at.localeCompare(b.at));
  const ids = new Map<string, number>();
  // Panelden yazilmis ornek e-postalar ornek verinin yoneticisine baglanir (Hesabim › Mesajlarim'daki yanitlar; K-130).
  const adminId = data.users.find((u) => u.role === "admin")?.id;
  for (const m of emails) {
    const id = await logEmail(
      db,
      {
        type: m.type,
        direction: m.direction,
        sourcePath: m.sourcePath,
        entityType: m.entityType,
        entityId: m.entityId,
        from: m.from,
        recipients: m.to,
        replyTo: m.replyTo,
        subject: m.subject,
        body: m.body,
        status: m.status,
        error: m.error,
        parentId: m.parentId ? ids.get(m.parentId) : undefined,
        attachments: m.attachments,
        actor: m.actorName && adminId ? { id: adminId, name: m.actorName } : undefined,
      },
      new Date(m.at),
    );
    ids.set(m.id, id);
  }
  if (emails.length) counts.email_log = emails.length;
  return counts;
}
