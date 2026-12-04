import { and, asc, desc, eq, gt, inArray, isNotNull, sql, type SQL } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import {
  warrantyInvoiceAddress,
  DB_VERSION,
  defaultSettings,
  emptyAboutContent,
  type Category,
  type CategoryGroup,
  type Coupon,
  type CouponRedemption,
  type Dealer,
  type DealerStock,
  type OptionDefinition,
  type Order,
  type Product,
  type ProductReview,
  type ProductFilterValues,
  type ProductVariant,
  type Quote,
  type Retailer,
  type RetailerStock,
  type ReturnRequest,
  type ShopSettings,
  type SiteSettings,
  type StockImport,
  type StockRow,
  type ZenweldDatabase,
} from "@zenweld/data";
import * as s from "./schema";

/**
 * VERITABANINDAN OKUMA (docs/SUNUCU.md › 6)
 *
 * Tablolardaki kayitlari sitenin kullandigi kayit sekline cevirir
 * (packages/data › types.ts); ornek veriyi yazan src/seed.ts'in tersidir.
 * Site ve panel boylece kendi kurallarini (packages/data, packages/store)
 * degistirmeden veritabanindaki veriyle calisir.
 *
 * - Bos kolon alana yazilmaz (undefined); siteye giden veri kucuk kalir.
 * - Tarih ve saatler ISO metin olarak doner (UTC).
 * - Kopya kayitlarda silinmis urun ya da uyeye bag bos ise kimlik "" olur;
 *   ad ve kod kopyasi durur.
 * - Her kayit turu ayri fonksiyonla okunur; sitenin ihtiyacina gore
 *   bunlarin bir kismi kullanilir (readDatabase hepsini birlestirir).
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- hem baglanti hem islem (transaction) kabul edilir
export type ReadDb = PgDatabase<PgQueryResultHKT, any>;

/** Bos kolonu (null) alan yok sayar. */
const opt = <T>(value: T | null): T | undefined => (value === null ? undefined : value);
const iso = (value: Date): string => value.toISOString();
const isoOpt = (value: Date | null): string | undefined => (value ? value.toISOString() : undefined);
/** Bos liste alan yok sayilir (urunde secenek ya da filtre yoksa). */
const list = <T>(items: T[]): T[] | undefined => (items.length > 0 ? items : undefined);

/**
 * Sorgulari sirayla calistirir: islem (transaction) icinde tek baglanti
 * vardir ve ayni baglantida es zamanli sorgu pg 9'da kalkiyor.
 */
type Tasks = readonly (() => PromiseLike<unknown>)[];
async function serial<T extends Tasks>(...tasks: T): Promise<{ [K in keyof T]: Awaited<ReturnType<T[K]>> }> {
  const results: unknown[] = [];
  for (const task of tasks) results.push(await task());
  return results as { [K in keyof T]: Awaited<ReturnType<T[K]>> };
}

/** Bir anahtara gore gruplar; siralama korunur. */
function groupBy<T, K>(rows: T[], key: (row: T) => K): Map<K, T[]> {
  const map = new Map<K, T[]>();
  for (const row of rows) {
    const k = key(row);
    const bucket = map.get(k);
    if (bucket) bucket.push(row);
    else map.set(k, [row]);
  }
  return map;
}

/** Eski linkler: hedef turu ve kimligine gore. */
async function readRedirects(db: ReadDb) {
  const rows = await db.select().from(s.redirects).orderBy(asc(s.redirects.createdAt), asc(s.redirects.oldPath));
  return groupBy(rows, (r) => `${r.targetType}:${r.targetId}`);
}

/**
 * Eski adresten bugunku adrese yonlendirme listesi (KARARLAR K-120): her eski
 * adres kaydin bugunku adresine gider (zincir olusmaz). Yayinda olmayan
 * urun, yazi, haber ve etkinligin eski adresi listede yer almaz (sayfa
 * yok). Secenege donusen eski urun o secenekle acilir.
 */
export async function readMovedPaths(db: ReadDb): Promise<Map<string, string>> {
  type Row = { old_path: string; href: string | null; variant_id: string | null };
  const result = (await db.execute(sql`
    select r.old_path, r.variant_id,
      case r.target_type
        when 'product' then '/urun/' || p.slug
        when 'category' then '/' || cg.section || '/' || cg.slug || '/' || c.slug
        when 'group' then '/' || g.section || '/' || g.slug
        when 'blog' then '/blog/' || b.slug
        when 'news' then '/haberler/' || n.slug
        when 'event' then '/etkinlikler/' || e.slug
      end as href
    from ${s.redirects} r
    left join ${s.products} p on r.target_type = 'product' and p.id = r.target_id and p.active
    left join ${s.categories} c on r.target_type = 'category' and c.id = r.target_id
    left join ${s.categoryGroups} cg on cg.id = c.group_id
    left join ${s.categoryGroups} g on r.target_type = 'group' and g.id = r.target_id
    left join ${s.blogPosts} b on r.target_type = 'blog' and b.id = r.target_id and b.active
    left join ${s.news} n on r.target_type = 'news' and n.id = r.target_id and n.active
    left join ${s.events} e on r.target_type = 'event' and e.id = r.target_id and e.active`)) as unknown as { rows: Row[] };
  const moved = new Map<string, string>();
  for (const row of result.rows) {
    if (!row.href) continue;
    moved.set(row.old_path, row.variant_id ? `${row.href}?secenek=${encodeURIComponent(row.variant_id)}` : row.href);
  }
  return moved;
}

const slugOf = (path: string, prefix: string) => (path.startsWith(prefix) ? path.slice(prefix.length) : path);

/* ------------------------------ Katalog ------------------------------ */

export interface Catalog {
  categoryGroups: CategoryGroup[];
  categories: Category[];
  optionDefinitions: OptionDefinition[];
  products: Product[];
}

/** Gruplar, kategoriler (secenek ve filtreleriyle), secenek tanimlari ve urunler. */
export async function readCatalog(db: ReadDb): Promise<Catalog> {
  const [groups, categories, definitions, values, categoryOptions, filters, filterValues, redirects] =
    await serial(
      () => db.select().from(s.categoryGroups).orderBy(asc(s.categoryGroups.section), asc(s.categoryGroups.position)),
      () => db.select().from(s.categories).orderBy(asc(s.categories.groupId), asc(s.categories.position)),
      () => db.select().from(s.optionDefinitions).orderBy(asc(s.optionDefinitions.position)),
      () => db.select().from(s.optionValues).orderBy(asc(s.optionValues.position)),
      () => db.select().from(s.categoryOptionDefinitions).orderBy(asc(s.categoryOptionDefinitions.position)),
      () => db.select().from(s.categoryFilters).orderBy(asc(s.categoryFilters.position)),
      () => db.select().from(s.categoryFilterValues).orderBy(asc(s.categoryFilterValues.position)),
      () => readRedirects(db),
    );

  const groupById = new Map(groups.map((g) => [g.id, g]));
  const valuesByDefinition = groupBy(values, (v) => v.optionDefinitionId);
  const optionsByCategory = groupBy(categoryOptions, (o) => o.categoryId);
  const filtersByCategory = groupBy(filters, (f) => f.categoryId);
  const valuesByFilter = groupBy(filterValues, (v) => `${v.categoryId}/${v.filterId}`);
  const paths = (type: string, id: string) => redirects.get(`${type}:${id}`)?.map((r) => r.oldPath);

  const categoryGroups: CategoryGroup[] = groups.map((g) => ({
    id: g.id,
    code: opt(g.code),
    slug: g.slug,
    section: g.section as CategoryGroup["section"],
    name: g.name,
    image: opt(g.image),
    order: g.position,
    description: opt(g.description),
    aboutText: opt(g.aboutText),
    seo: opt(g.seo),
    previousPaths: paths("group", g.id),
  }));

  const categoryList: Category[] = categories.map((c) => {
    const group = groupById.get(c.groupId)!;
    return {
      id: c.id,
      code: opt(c.code),
      slug: c.slug,
      section: group.section as Category["section"],
      group: group.slug,
      name: c.name,
      description: c.description,
      icon: opt(c.icon),
      image: opt(c.image),
      order: c.position,
      aboutText: opt(c.aboutText),
      optionIds: list((optionsByCategory.get(c.id) ?? []).map((o) => o.optionDefinitionId)),
      filters: list(
        (filtersByCategory.get(c.id) ?? []).map((f) => ({
          id: f.id,
          name: f.name,
          values: (valuesByFilter.get(`${c.id}/${f.id}`) ?? []).map((v) => ({ id: v.id, label: v.label })),
        })),
      ),
      seo: opt(c.seo),
      previousPaths: paths("category", c.id),
    };
  });

  const optionDefinitions: OptionDefinition[] = definitions.map((d) => ({
    id: d.id,
    name: d.name,
    values: (valuesByDefinition.get(d.id) ?? []).map((v) => ({ id: v.id, label: v.label })),
  }));

  const categoryById = new Map(categoryList.map((c) => [c.id, c]));
  const products = await readProducts(db, categoryById, redirects);
  return { categoryGroups, categories: categoryList, optionDefinitions, products };
}

async function readProducts(
  db: ReadDb,
  categoryById: Map<string, Category>,
  redirects: Awaited<ReturnType<typeof readRedirects>>,
): Promise<Product[]> {
  const [rows, options, variants, variantValues, filterValues] = await serial(
    () => db.select().from(s.products).orderBy(asc(s.products.categoryId), asc(s.products.position), asc(s.products.name)),
    () => db.select().from(s.productOptions).orderBy(asc(s.productOptions.position)),
    () => db.select().from(s.productVariants).orderBy(asc(s.productVariants.position)),
    () => db.select().from(s.productVariantValues),
    () => db.select().from(s.productFilterValues),
  );
  const optionsByProduct = groupBy(options, (o) => o.productId);
  const variantsByProduct = groupBy(variants, (v) => v.productId);
  const valuesByVariant = groupBy(variantValues, (v) => `${v.productId}/${v.variantId}`);
  const filtersByProduct = groupBy(filterValues, (v) => v.productId);

  return rows.map((p) => {
    const category = categoryById.get(p.categoryId)!;
    const optionIds = (optionsByProduct.get(p.id) ?? []).map((o) => o.optionDefinitionId);
    const productRedirects = redirects.get(`product:${p.id}`) ?? [];
    const variantList: ProductVariant[] = (variantsByProduct.get(p.id) ?? []).map((v) => ({
      id: v.id,
      values: Object.fromEntries(
        (valuesByVariant.get(`${p.id}/${v.id}`) ?? []).map((x) => [x.optionDefinitionId, x.optionValueId]),
      ),
      sku: v.sku,
      priceDeltaExVat: v.priceDeltaExVat,
      specOverrides: opt(v.specOverrides),
      inTheBox: opt(v.inTheBox),
      image: opt(v.image),
      previousSlugs: list(productRedirects.filter((r) => r.variantId === v.id).map((r) => slugOf(r.oldPath, "/urun/"))),
    }));
    const filterValueMap: ProductFilterValues = {};
    for (const f of filtersByProduct.get(p.id) ?? []) (filterValueMap[f.filterId] ??= []).push(f.valueId);

    return {
      id: p.id,
      slug: p.slug,
      sku: p.sku,
      name: p.name,
      modelCode: opt(p.modelCode),
      brand: opt(p.brand),
      section: category.section,
      categorySlug: category.slug,
      processes: (p.processes ?? []) as Product["processes"],
      shortDescription: p.shortDescription,
      description: p.description,
      priceExVat: p.priceExVat,
      vatRate: p.vatRate,
      currency: "TRY",
      images: p.images,
      specs: p.specs,
      inTheBox: p.inTheBox,
      highlights: p.highlights,
      discount: p.discountPercent
        ? { percent: p.discountPercent, startsAt: isoOpt(p.discountStartsAt), endsAt: isoOpt(p.discountEndsAt) }
        : undefined,
      options: optionIds.length > 0 ? { optionIds, variants: variantList } : undefined,
      filterValues: Object.keys(filterValueMap).length > 0 ? filterValueMap : undefined,
      order: opt(p.position),
      manualUrl: opt(p.manualUrl),
      warrantyMonths: p.warrantyMonths,
      createdAt: iso(p.createdAt),
      updatedAt: iso(p.updatedAt),
      active: p.active,
      discontinued: p.discontinued || undefined,
      seo: opt(p.seo),
      previousSlugs: list(productRedirects.filter((r) => !r.variantId).map((r) => slugOf(r.oldPath, "/urun/"))),
    };
  });
}

/* ------------------------- Bayi, satici ve stok ------------------------- */

export async function readDealers(db: ReadDb): Promise<Dealer[]> {
  const rows = await db.select().from(s.dealers).orderBy(asc(s.dealers.id));
  return rows.map((d) => ({
    id: d.id,
    name: d.name,
    city: d.city,
    district: d.district,
    address: d.address,
    phone: d.phone,
    whatsapp: opt(d.whatsapp),
    lat: d.lat,
    lng: d.lng,
    badges: d.badges as Dealer["badges"],
    workingHours: d.workingHours,
    retailerId: opt(d.retailerId),
    forceDealer: d.forceDealer,
    // Yetkilisi olmayan bayide alan hic yoktur (ornek veriyle ayni sekil).
    ...(d.forceContacts.length && { forceContacts: d.forceContacts }),
    taxNumber: opt(d.taxNumber),
    active: d.active,
  }));
}

export async function readRetailers(db: ReadDb): Promise<Retailer[]> {
  const rows = await db.select().from(s.retailers).orderBy(asc(s.retailers.id));
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    websiteUrl: r.websiteUrl,
    logoText: r.logoText,
    logoUrl: opt(r.logoUrl),
    isOwnStore: r.isOwnStore,
    city: opt(r.city),
    active: r.active,
  }));
}

type StockColumns = {
  productId: string;
  variantId: string;
  sku: string;
  quantity: number;
  price: number | null;
  url: string | null;
  updatedAt: Date;
};

const stockRow = (r: StockColumns): StockRow => ({
  productId: r.productId,
  variantId: r.variantId || undefined,
  sku: r.sku,
  quantity: r.quantity,
  price: opt(r.price),
  url: opt(r.url),
  updatedAt: iso(r.updatedAt),
});

type DealerStockColumns = StockColumns & { dealerId: string };
type RetailerStockColumns = StockColumns & { retailerId: string };
export const dealerStockRow = (r: DealerStockColumns): DealerStock => ({ dealerId: r.dealerId, ...stockRow(r) });
export const retailerStockRow = (r: RetailerStockColumns): RetailerStock => ({ retailerId: r.retailerId, ...stockRow(r) });

/**
 * Bir urunun bayi ve online satici stogu; yalnizca adedi 0'dan buyuk
 * satirlar (sitede gorunebilecekler; urun sayfasi, KARARLAR K-88).
 * Tazelik (son guncelleme) sitede hesaplanir.
 */
export async function readProductStock(
  db: ReadDb,
  productId: string,
): Promise<{ dealerStock: DealerStock[]; retailerStock: RetailerStock[] }> {
  const [dealer, retailer] = await serial(
    () => db
      .select()
      .from(s.dealerStock)
      .where(and(eq(s.dealerStock.productId, productId), gt(s.dealerStock.quantity, 0)))
      .orderBy(asc(s.dealerStock.dealerId), asc(s.dealerStock.variantId)),
    () => db
      .select()
      .from(s.retailerStock)
      .where(and(eq(s.retailerStock.productId, productId), gt(s.retailerStock.quantity, 0)))
      .orderBy(asc(s.retailerStock.retailerId), asc(s.retailerStock.variantId)),
  );
  return { dealerStock: dealer.map(dealerStockRow), retailerStock: retailer.map(retailerStockRow) };
}

/** Stok islemi (dosya yukleme, elle duzeltme, geri alma) kaydi. */
export const stockImportRow = (i: typeof s.stockImports.$inferSelect): StockImport => ({
  id: i.id,
  sourceType: i.sourceType as StockImport["sourceType"],
  sourceId: i.sourceId,
  kind: i.kind as StockImport["kind"],
  fileName: opt(i.fileName),
  createdAt: iso(i.createdAt),
  createdBy: opt(i.createdBy),
  note: opt(i.note),
  summary: {
    rows: i.rows,
    matched: i.matched,
    unmatched: i.unmatched,
    invalid: i.invalid,
    added: i.added,
    changed: i.changed,
    zeroed: i.zeroed,
  },
  previous: opt(i.previous),
  revertedAt: isoOpt(i.revertedAt),
});

/** Bayi ve online satici stoklari ile stok islemleri. */
export async function readStock(db: ReadDb): Promise<{
  dealerStock: DealerStock[];
  retailerStock: RetailerStock[];
  stockImports: StockImport[];
  skuAliases: ZenweldDatabase["skuAliases"];
}> {
  const [dealer, retailer, imports, aliases] = await serial(
    () => db.select().from(s.dealerStock).orderBy(asc(s.dealerStock.dealerId), asc(s.dealerStock.productId), asc(s.dealerStock.variantId)),
    () => db
      .select()
      .from(s.retailerStock)
      .orderBy(asc(s.retailerStock.retailerId), asc(s.retailerStock.productId), asc(s.retailerStock.variantId)),
    () => db.select().from(s.stockImports).orderBy(desc(s.stockImports.createdAt)),
    () => db.select().from(s.skuAliases),
  );
  return {
    dealerStock: dealer.map(dealerStockRow),
    retailerStock: retailer.map(retailerStockRow),
    stockImports: imports.map(stockImportRow),
    skuAliases: aliases.map((a) => ({
      sourceId: a.sourceId,
      code: a.code,
      productId: a.productId,
      variantId: a.variantId || undefined,
    })),
  };
}

/** Zenweld depo stogu (SAP). */
export async function readWarehouseStock(db: ReadDb): Promise<ZenweldDatabase["warehouseStock"]> {
  const rows = await db.select().from(s.warehouseStock).orderBy(asc(s.warehouseStock.sapItemCode));
  return rows.map((r) => ({
    sapItemCode: r.sapItemCode,
    itemName: opt(r.itemName),
    quantity: r.quantity,
    syncedAt: iso(r.syncedAt),
  }));
}

/* ------------------------------ Ayarlar ------------------------------ */

export async function readSettings(db: ReadDb): Promise<SiteSettings> {
  const [rows, pos, banks, carriers] = await serial(
    () => db.select().from(s.settings),
    () => db.select().from(s.paymentPos).orderBy(asc(s.paymentPos.position)),
    () => db.select().from(s.bankAccounts).orderBy(asc(s.bankAccounts.position)),
    () => db.select().from(s.carriers).orderBy(asc(s.carriers.position)),
  );
  const value = (key: string) => rows.find((r) => r.key === key)?.value;
  const shop = (value("shop") ?? {}) as Pick<
    ShopSettings,
    "freeShippingThreshold" | "shippingFee" | "minInstallmentAmount" | "transferDueDays"
  >;
  return {
    shop: {
      freeShippingThreshold: shop.freeShippingThreshold,
      shippingFee: shop.shippingFee,
      minInstallmentAmount: shop.minInstallmentAmount,
      transferDueDays: shop.transferDueDays,
      pos: pos.map((p) => ({
        id: p.id,
        bankShortName: p.bankShortName,
        name: p.name,
        program: opt(p.program) as ShopSettings["pos"][number]["program"],
        merchantNo: p.merchantNo,
        posName: p.posName,
        active: p.active,
        isDefault: p.isDefault,
        installments: p.installments,
        commissions: p.commissions,
      })),
      bankAccounts: banks.map((b) => ({ id: b.id, bankName: b.bankName, accountHolder: b.accountHolder, iban: b.iban })),
      carriers: carriers.map((c) => ({ name: c.name, ...(c.trackingUrl && { trackingUrl: c.trackingUrl }) })),
    },
    stock: value("stock") as SiteSettings["stock"],
    richText: value("rich_text") as SiteSettings["richText"],
    homeHero: (value("home_hero") as SiteSettings["homeHero"] | undefined) ?? defaultSettings.homeHero,
    homeVideos: (value("home_videos") as SiteSettings["homeVideos"] | undefined) ?? defaultSettings.homeVideos,
    company: value("company") as SiteSettings["company"],
  };
}

/* ------------------------------ Uyeler ------------------------------ */

/** Uye satiri -> sitenin uye kaydi (sifre ozetiyle; tarayiciya gonderilecekse ozet bosaltilir). */
export function userRecord(u: typeof s.users.$inferSelect): ZenweldDatabase["users"][number] {
  return {
    id: u.id,
    role: u.role as ZenweldDatabase["users"][number]["role"],
    status: u.status as ZenweldDatabase["users"][number]["status"],
    email: u.email,
    passwordHash: u.passwordHash,
    firstName: u.firstName,
    lastName: u.lastName,
    phone: u.phone,
    companyName: opt(u.companyName),
    taxOffice: opt(u.taxOffice),
    taxNumber: opt(u.taxNumber),
    sector: opt(u.sector),
    city: opt(u.city),
    createdAt: iso(u.createdAt),
    lastLoginAt: isoOpt(u.lastLoginAt),
    newsletter: u.newsletter,
  };
}

/** Adres satiri -> sitenin adres kaydi. */
export function addressRecord(a: typeof s.addresses.$inferSelect): ZenweldDatabase["addresses"][number] {
  return {
    id: a.id,
    userId: a.userId,
    title: a.title,
    fullName: a.fullName,
    phone: a.phone,
    city: a.city,
    district: a.district,
    line: a.line,
    isDefault: a.isDefault,
  };
}

export async function readUsers(db: ReadDb): Promise<Pick<ZenweldDatabase, "users" | "addresses">> {
  const [users, addresses] = await serial(
    () => db.select().from(s.users).orderBy(asc(s.users.createdAt), asc(s.users.id)),
    () => db.select().from(s.addresses).orderBy(asc(s.addresses.userId), desc(s.addresses.isDefault), asc(s.addresses.id)),
  );
  return {
    users: users.map(userRecord),
    addresses: addresses.map(addressRecord),
  };
}

/* --------------------------- Teknik servis --------------------------- */

/** Servis hesabi satiri -> hesap kaydi (sifre ozetiyle; tarayiciya gonderilmeden once bosaltilir). */
export function serviceAccountRecord(a: typeof s.serviceAccounts.$inferSelect): ZenweldDatabase["serviceAccounts"][number] {
  return {
    id: a.id,
    username: a.username,
    passwordHash: a.passwordHash,
    kind: a.kind as ZenweldDatabase["serviceAccounts"][number]["kind"],
    dealerId: opt(a.dealerId),
    contactName: a.contactName,
    email: a.email,
    address: opt(a.address),
    city: opt(a.city),
    district: opt(a.district),
    phone: opt(a.phone),
    lat: opt(a.lat),
    lng: opt(a.lng),
    status: a.status as ZenweldDatabase["serviceAccounts"][number]["status"],
    createdAt: iso(a.createdAt),
    lastLoginAt: isoOpt(a.lastLoginAt),
  };
}

export function serviceTechnicianRecord(t: typeof s.serviceTechnicians.$inferSelect): ZenweldDatabase["serviceTechnicians"][number] {
  return { id: t.id, dealerId: opt(t.dealerId), name: t.name, active: t.active };
}

/** Seri numarasi satiri -> kayit (son degisiklik anini panel ayrica ekler). */
export function machineSerialRecord(m: typeof s.machineSerials.$inferSelect): ZenweldDatabase["machineSerials"][number] {
  return {
    id: m.id,
    serialNumber: m.serialNumber,
    sapItemCode: m.sapItemCode,
    itemName: opt(m.itemName),
    productId: opt(m.productId),
    // Secenek urunle birlikte anlamlidir (urun silinince bagi bosalir).
    variantId: m.productId ? opt(m.variantId) : undefined,
    soldAt: opt(m.soldAt),
    sapDocNo: opt(m.sapDocNo),
    buyerName: opt(m.buyerName),
    buyerTaxNumber: opt(m.buyerTaxNumber),
    buyerKind: m.buyerKind as ZenweldDatabase["machineSerials"][number]["buyerKind"],
    dealerId: opt(m.dealerId),
    orderCode: opt(m.orderCode),
    createdAt: iso(m.createdAt),
  };
}

/** Satilmis makinelerin seri numaralari, yeniden eskiye (KARARLAR K-132). */
export async function readMachineSerials(db: ReadDb): Promise<ZenweldDatabase["machineSerials"]> {
  const rows = await db.select().from(s.machineSerials).orderBy(desc(s.machineSerials.createdAt), desc(s.machineSerials.serialNumber));
  return rows.map(machineSerialRecord);
}

/** Teknik servis panelinin hesaplari ve teknisyen isimleri (KARARLAR K-131). */
export async function readServiceAccounts(db: ReadDb): Promise<Pick<ZenweldDatabase, "serviceAccounts" | "serviceTechnicians">> {
  const [accounts, technicians] = await serial(
    () => db.select().from(s.serviceAccounts).orderBy(asc(s.serviceAccounts.createdAt), asc(s.serviceAccounts.id)),
    () => db.select().from(s.serviceTechnicians).orderBy(asc(s.serviceTechnicians.id)),
  );
  return { serviceAccounts: accounts.map(serviceAccountRecord), serviceTechnicians: technicians.map(serviceTechnicianRecord) };
}

/* ------------------------- Yedek parca ve patlak sema ------------------------- */

/** Yedek parcalar (koda gore) ve kullanildiklari modeller; productIds verilirse yalnizca o modellerde kullanilanlar. */
export async function readSpareParts(db: ReadDb, productIds?: readonly string[]): Promise<ZenweldDatabase["spareParts"]> {
  if (productIds && !productIds.length) return [];
  const links = await db
    .select()
    .from(s.sparePartModels)
    .where(productIds ? inArray(s.sparePartModels.productId, [...productIds]) : undefined);
  const partIds = productIds ? [...new Set(links.map((l) => l.partId))] : undefined;
  if (partIds && !partIds.length) return [];
  const [parts, allLinks] = await serial(
    // Koda gore (buyuk/kucuk harf farki gozetilmeden; Excel'deki yazim korunur).
    () => db.select().from(s.spareParts).where(partIds ? inArray(s.spareParts.id, partIds) : undefined).orderBy(sql`upper(${s.spareParts.code})`, asc(s.spareParts.id)),
    () => (partIds ? db.select().from(s.sparePartModels).where(inArray(s.sparePartModels.partId, partIds)) : Promise.resolve(links)),
  );
  const modelsOf = new Map<string, string[]>();
  for (const l of allLinks) modelsOf.set(l.partId, [...(modelsOf.get(l.partId) ?? []), l.productId]);
  return parts.map((p) => ({ id: p.id, code: p.code, name: p.name, price: p.price, productIds: (modelsOf.get(p.id) ?? []).sort() }));
}

/** Patlak semalar ve numaralari; productIds verilirse yalnizca o modellerinkiler. */
/**
 * Patlak semalar ve numaralari. Gorseli yuklenmemis semada imageUrl,
 * yeri isaretlenmemis numarada x ve y yoktur (K-151). stamps: paneldeki
 * "baskasi degistirdi" denetimi icin son degisiklik ani da okunur.
 */
export async function readSchematics(db: ReadDb, productIds?: readonly string[], stamps = false): Promise<ZenweldDatabase["schematics"]> {
  if (productIds && !productIds.length) return [];
  const rows = await db
    .select()
    .from(s.schematics)
    .where(productIds ? inArray(s.schematics.productId, [...productIds]) : undefined)
    .orderBy(asc(s.schematics.productId), asc(s.schematics.position), asc(s.schematics.id));
  const parts = rows.length
    ? await db
        .select()
        .from(s.schematicParts)
        .where(inArray(s.schematicParts.schematicId, rows.map((r) => r.id)))
        .orderBy(asc(s.schematicParts.number))
    : [];
  return rows.map((r) => ({
    id: r.id,
    productId: r.productId,
    title: r.title,
    ...(r.imageUrl ? { imageUrl: r.imageUrl } : {}),
    parts: parts
      .filter((p) => p.schematicId === r.id)
      .map((p) => ({ number: p.number, partId: p.partId, ...(p.x !== null && p.y !== null ? { x: p.x, y: p.y } : {}) })),
    ...(stamps ? { updatedAt: r.updatedAt.toISOString() } : {}),
  }));
}

/**
 * Servis fiyat listeleri: iscilik islemleri (eklenme sirasiyla), kurulum
 * (modele gore), km ucreti. stamps: paneldeki "baskasi degistirdi" denetimi
 * icin son degisiklik anlari da okunur.
 */
export async function readServicePrices(db: ReadDb, stamps = false): Promise<ZenweldDatabase["servicePrices"]> {
  const [operations, installations, rates] = await serial(
    () => db.select().from(s.serviceOperations).orderBy(asc(s.serviceOperations.createdAt), asc(s.serviceOperations.id)),
    () => db.select().from(s.installationPrices).orderBy(asc(s.installationPrices.productId)),
    () => db.select().from(s.serviceRates),
  );
  const km = rates.find((r) => r.key === "km");
  return {
    operations: operations.map((o) => ({
      id: o.id,
      name: o.name,
      customerPrice: o.customerPrice,
      servicePay: o.servicePay,
      active: o.active,
      ...(stamps ? { updatedAt: iso(o.updatedAt) } : {}),
    })),
    installations: installations.map((i) => ({
      productId: i.productId,
      customerPrice: i.customerPrice,
      servicePay: i.servicePay,
      ...(stamps ? { updatedAt: iso(i.updatedAt) } : {}),
    })),
    kmPrice: km?.price ?? 0,
    ...(stamps && km ? { kmUpdatedAt: iso(km.updatedAt) } : {}),
  };
}

/* ------------------------- Teklif, siparis, iade ------------------------- */

/** Teklifler, yeniden eskiye; where verilirse yalnizca o teklifler (or. bir uyeninkiler; Asama 5.3). */
export async function readQuotes(db: ReadDb, where?: SQL, window?: RowWindow): Promise<Quote[]> {
  const query = db.select().from(s.quotes).where(where).orderBy(desc(s.quotes.createdAt), desc(s.quotes.code));
  const quotes = window ? await query.limit(window.limit).offset(window.offset) : await query;
  const scoped = where !== undefined || window !== undefined;
  if (scoped && quotes.length === 0) return [];
  const items = await db
    .select()
    .from(s.quoteItems)
    .where(scoped ? inArray(s.quoteItems.quoteId, quotes.map((q) => q.id)) : undefined)
    .orderBy(asc(s.quoteItems.line));
  const itemsByQuote = groupBy(items, (i) => i.quoteId);
  return quotes.map((q) => ({
    id: q.id,
    code: q.code,
    userId: opt(q.userId),
    status: q.status as Quote["status"],
    companyName: q.companyName,
    contactName: q.contactName,
    email: q.email,
    phone: q.phone,
    taxNumber: opt(q.taxNumber),
    city: q.city,
    paymentPreference: q.paymentPreference as Quote["paymentPreference"],
    termDays: opt(q.termDays),
    items: (itemsByQuote.get(q.id) ?? []).map((i) => ({
      productId: i.productId ?? "",
      productName: i.productName,
      sku: opt(i.sku),
      variantLabel: opt(i.variantLabel),
      quantity: i.quantity,
      note: opt(i.note),
    })),
    message: opt(q.message),
    assignedTo: opt(q.assignedTo),
    adminNote: opt(q.adminNote),
    createdAt: iso(q.createdAt),
    updatedAt: iso(q.updatedAt),
  }));
}

/**
 * Siparisler, yeniden eskiye. where verilirse yalnizca o siparisler ve
 * onlarin satirlari (or. bir uyenin siparisleri; Asama 5.2).
 */
/** Sayfali okuma: yalnizca bu kadar kayit (panel listeleri). */
export interface RowWindow {
  limit: number;
  offset: number;
}

export async function readOrders(db: ReadDb, where?: SQL, window?: RowWindow): Promise<Order[]> {
  const query = db.select().from(s.orders).where(where).orderBy(desc(s.orders.createdAt), desc(s.orders.code));
  const orders = window ? await query.limit(window.limit).offset(window.offset) : await query;
  const scoped = where !== undefined || window !== undefined;
  if (scoped && orders.length === 0) return [];
  const ids = orders.map((o) => o.id);
  const own = <T>(column: T) => (scoped ? inArray(column as never, ids) : undefined);
  const [items, history, shipments, redemptions] = await serial(
    () => db.select().from(s.orderItems).where(own(s.orderItems.orderId)).orderBy(asc(s.orderItems.line)),
    () => db.select().from(s.orderStatusHistory).where(own(s.orderStatusHistory.orderId)).orderBy(asc(s.orderStatusHistory.seq)),
    () => db.select().from(s.shipments).where(own(s.shipments.orderId)).orderBy(asc(s.shipments.shippedAt)),
    () =>
      db
        .select({ orderId: s.couponRedemptions.orderId, couponId: s.couponRedemptions.couponId })
        .from(s.couponRedemptions)
        .where(own(s.couponRedemptions.orderId)),
  );
  const itemsByOrder = groupBy(items, (i) => i.orderId);
  const historyByOrder = groupBy(history, (h) => h.orderId);
  const outbound = new Map(shipments.filter((x) => x.kind === "outbound").map((x) => [x.orderId, x]));
  const couponIdByOrder = new Map(redemptions.map((r) => [r.orderId, r.couponId]));

  return orders.map((o) => {
    const shipment = outbound.get(o.id);
    return {
      id: o.id,
      code: o.code,
      userId: o.userId ?? "",
      status: o.status as Order["status"],
      customerName: o.customerName,
      email: o.email,
      phone: o.phone,
      shippingAddress: o.shippingAddress,
      invoice: o.invoice,
      items: (itemsByOrder.get(o.id) ?? []).map((i) => ({
        productId: i.productId ?? "",
        productName: i.productName,
        sku: i.sku,
        variantLabel: opt(i.variantLabel),
        quantity: i.quantity,
        unitPriceExVat: i.unitPriceExVat,
        vatRate: i.vatRate,
        unitPrice: i.unitPrice,
        couponDiscount: i.couponDiscount > 0 ? i.couponDiscount : undefined,
      })),
      subtotal: o.subtotal,
      coupon: o.couponCode
        ? { couponId: couponIdByOrder.get(o.id) ?? "", code: o.couponCode, discount: o.couponDiscount }
        : undefined,
      vat: o.vat,
      shipping: o.shipping,
      installmentFee: o.installmentFee,
      total: o.total,
      payment: {
        method: o.paymentMethod as Order["payment"]["method"],
        installments: opt(o.installments),
        cardBrand: opt(o.cardBrand),
        cardProgram: opt(o.cardProgram),
        cardLast4: opt(o.cardLast4),
        posId: opt(o.posId),
        posName: opt(o.posName),
        commissionPercent: opt(o.commissionPercent),
        paidAt: isoOpt(o.paidAt),
        dueAt: isoOpt(o.dueAt),
      },
      shipment: shipment
        ? {
            carrier: shipment.carrierName,
            trackingNumber: shipment.trackingNumber,
            shippedAt: iso(shipment.shippedAt),
            deliveredAt: isoOpt(shipment.deliveredAt),
          }
        : undefined,
      history: (historyByOrder.get(o.id) ?? []).map((h) => ({
        status: h.status as Order["status"],
        at: iso(h.at),
        note: opt(h.note),
      })),
      customerNote: opt(o.customerNote),
      adminNote: opt(o.adminNote),
      termsAcceptedAt: iso(o.termsAcceptedAt),
      createdAt: iso(o.createdAt),
      updatedAt: iso(o.updatedAt),
    };
  });
}

/** Iade talepleri, yeniden eskiye; where verilirse yalnizca o talepler. */
export async function readReturnRequests(db: ReadDb, where?: SQL, window?: RowWindow): Promise<ReturnRequest[]> {
  const query = db.select().from(s.returnRequests).where(where).orderBy(desc(s.returnRequests.createdAt), desc(s.returnRequests.code));
  const requests = window ? await query.limit(window.limit).offset(window.offset) : await query;
  const scoped = where !== undefined || window !== undefined;
  if (scoped && requests.length === 0) return [];
  const ids = requests.map((r) => r.id);
  const items = await db
    .select()
    .from(s.returnRequestItems)
    .where(scoped ? inArray(s.returnRequestItems.returnRequestId, ids) : undefined)
    .orderBy(asc(s.returnRequestItems.orderLine));
  const itemsByRequest = groupBy(items, (i) => i.returnRequestId);
  return requests.map((r) => ({
    id: r.id,
    code: r.code,
    orderId: r.orderId,
    orderCode: r.orderCode,
    userId: r.userId ?? "",
    customerName: r.customerName,
    email: r.email,
    phone: r.phone,
    items: (itemsByRequest.get(r.id) ?? []).map((i) => ({
      line: i.orderLine,
      productId: i.productId ?? "",
      productName: i.productName,
      sku: i.sku,
      variantLabel: opt(i.variantLabel),
      quantity: i.quantity,
    })),
    reason: r.reason as ReturnRequest["reason"],
    note: opt(r.note),
    status: r.status as ReturnRequest["status"],
    adminNote: opt(r.adminNote),
    createdAt: iso(r.createdAt),
    updatedAt: iso(r.updatedAt),
  }));
}

/* ------------------------------ Kuponlar ------------------------------ */

/** Kuponlar ve kullanimlari; where verilirse yalnizca o kuponlar (or. koda gore; Asama 5.2). */
export async function readCoupons(
  db: ReadDb,
  where?: SQL,
): Promise<{ coupons: Coupon[]; couponRedemptions: CouponRedemption[] }> {
  const coupons = await db.select().from(s.coupons).where(where).orderBy(desc(s.coupons.createdAt));
  if (where && coupons.length === 0) return { coupons: [], couponRedemptions: [] };
  const ids = coupons.map((c) => c.id);
  const own = <T>(column: T) => (where ? inArray(column as never, ids) : undefined);
  const [targets, customers, redemptions] = await serial(
    () => db.select().from(s.couponTargets).where(own(s.couponTargets.couponId)).orderBy(asc(s.couponTargets.id)),
    () => db.select().from(s.couponCustomers).where(own(s.couponCustomers.couponId)).orderBy(asc(s.couponCustomers.id)),
    () =>
      db.select().from(s.couponRedemptions).where(own(s.couponRedemptions.couponId)).orderBy(asc(s.couponRedemptions.createdAt)),
  );
  const targetsByCoupon = groupBy(targets, (t) => t.couponId);
  const customersByCoupon = groupBy(customers, (c) => c.couponId);
  return {
    coupons: coupons.map((c) => {
      const own = targetsByCoupon.get(c.id) ?? [];
      return {
        id: c.id,
        code: c.code,
        name: opt(c.name),
        discountType: c.discountType as Coupon["discountType"],
        discountValue: c.discountValue,
        minCartTotal: opt(c.minCartTotal),
        startsAt: isoOpt(c.startsAt),
        endsAt: isoOpt(c.endsAt),
        totalUsageLimit: opt(c.totalUsageLimit),
        perUserLimit: opt(c.perUserLimit),
        scope: c.scope as Coupon["scope"],
        productIds: own.flatMap((t) => (t.productId ? [t.productId] : [])),
        categoryIds: own.flatMap((t) => (t.categoryId ? [t.categoryId] : [])),
        audience: c.audience as Coupon["audience"],
        customerEmails: (customersByCoupon.get(c.id) ?? []).map((x) => x.email),
        active: c.active,
        createdAt: iso(c.createdAt),
        updatedAt: iso(c.updatedAt),
      };
    }),
    couponRedemptions: redemptions.map((r) => ({
      id: String(r.id),
      couponId: r.couponId,
      couponCode: r.couponCode,
      userId: opt(r.userId),
      orderId: r.orderId,
      discountAmount: r.discountAmount,
      createdAt: iso(r.createdAt),
      releasedAt: isoOpt(r.releasedAt),
    })),
  };
}

/* --------------------- Servis, garanti ve yorumlar --------------------- */

export async function readSupport(
  db: ReadDb,
): Promise<Pick<ZenweldDatabase, "serviceRequests" | "warranties" | "reviews">> {
  const reviews = await db.select().from(s.reviews).orderBy(desc(s.reviews.createdAt));
  return {
    serviceRequests: await readServiceRequests(db),
    warranties: await readWarranties(db),
    reviews: reviews.map(reviewRecord),
  };
}

/** Servis talepleri, yeniden eskiye; where verilirse yalnizca o talepler (Asama 5.3). */
export async function readServiceRequests(db: ReadDb, where?: SQL, window?: RowWindow): Promise<ZenweldDatabase["serviceRequests"]> {
  const [services, categories] = await serial(
    () => {
      const query = db.select().from(s.serviceRequests).where(where).orderBy(desc(s.serviceRequests.createdAt), desc(s.serviceRequests.code));
      return window ? query.limit(window.limit).offset(window.offset) : query;
    },
    () => db.select({ id: s.categories.id, slug: s.categories.slug }).from(s.categories),
  );
  const slugOfCategory = (id: string | null) => (id ? (categories.find((c) => c.id === id)?.slug ?? "") : "");
  // Degisiklik kaydi (K-134), eskiden yeniye.
  const ids = services.map((r) => r.id);
  const events = ids.length
    ? await db
        .select()
        .from(s.serviceRequestEvents)
        .where(inArray(s.serviceRequestEvents.requestId, ids))
        .orderBy(asc(s.serviceRequestEvents.at), asc(s.serviceRequestEvents.id))
    : [];
  type Request = ZenweldDatabase["serviceRequests"][number];
  const eventsOf = new Map<string, NonNullable<Request["events"]>>();
  for (const e of events) {
    const list = eventsOf.get(e.requestId) ?? [];
    list.push({
      at: iso(e.at),
      actor: e.actor,
      action: e.action as NonNullable<Request["events"]>[number]["action"],
      status: e.status as Request["status"],
      ...(e.point ? { point: e.point } : {}),
      ...(e.note ? { note: e.note } : {}),
    });
    eventsOf.set(e.requestId, list);
  }
  // Maliyet listesi (K-140, K-147), eklenme sirasiyla.
  const lines = ids.length
    ? await db
        .select()
        .from(s.serviceRequestParts)
        .where(inArray(s.serviceRequestParts.requestId, ids))
        .orderBy(asc(s.serviceRequestParts.at), asc(s.serviceRequestParts.id))
    : [];
  const partsOf = new Map<string, NonNullable<Request["parts"]>>();
  for (const l of lines) {
    const list = partsOf.get(l.requestId) ?? [];
    list.push({
      id: l.id,
      ...(l.partId ? { partId: l.partId } : {}),
      code: l.code,
      name: l.name,
      unitPrice: l.unitPrice,
      quantity: l.quantity,
      reason: l.reason as NonNullable<Request["parts"]>[number]["reason"],
      ...(l.note ? { note: l.note } : {}),
      at: iso(l.at),
      actor: l.actor,
    });
    partsOf.set(l.requestId, list);
  }
  // Ucret satirlari (iscilik, kurulum, yol; K-153), eklenme sirasiyla.
  const charges = ids.length
    ? await db
        .select()
        .from(s.serviceRequestCharges)
        .where(inArray(s.serviceRequestCharges.requestId, ids))
        .orderBy(asc(s.serviceRequestCharges.at), asc(s.serviceRequestCharges.id))
    : [];
  const chargesOf = new Map<string, NonNullable<Request["charges"]>>();
  for (const l of charges) {
    const list = chargesOf.get(l.requestId) ?? [];
    list.push({
      id: l.id,
      kind: l.kind as NonNullable<Request["charges"]>[number]["kind"],
      ...(l.operationId ? { operationId: l.operationId } : {}),
      name: l.name,
      customerUnit: l.customerUnit,
      serviceUnit: l.serviceUnit,
      quantity: l.quantity,
      at: iso(l.at),
      actor: l.actor,
    });
    chargesOf.set(l.requestId, list);
  }
  // Ucret onaylari (5.2; K-153), gonderilme sirasiyla.
  const approvalRows = ids.length
    ? await db
        .select()
        .from(s.serviceRequestApprovals)
        .where(inArray(s.serviceRequestApprovals.requestId, ids))
        .orderBy(asc(s.serviceRequestApprovals.sentAt), asc(s.serviceRequestApprovals.id))
    : [];
  const approvalsOf = new Map<string, NonNullable<Request["approvals"]>>();
  for (const a of approvalRows) {
    const list = approvalsOf.get(a.requestId) ?? [];
    list.push({
      id: a.id,
      sentAt: iso(a.sentAt),
      sentBy: a.sentBy,
      lines: a.lines,
      total: a.total,
      ...(a.decision
        ? {
            decision: a.decision as "approved" | "rejected",
            decidedAt: isoOpt(a.decidedAt),
            decidedBy: opt(a.decidedBy),
            channel: (a.channel ?? undefined) as NonNullable<Request["approvals"]>[number]["channel"],
          }
        : {}),
    });
    approvalsOf.set(a.requestId, list);
  }
  const workOf = (r: (typeof services)[number]): Request["work"] => {
    const work = {
      ...(r.workTechnician ? { technician: r.workTechnician } : {}),
      ...(r.workFinding ? { finding: r.workFinding } : {}),
      ...(r.workLaborMinutes !== null ? { laborMinutes: r.workLaborMinutes } : {}),
      ...(r.workCoverage ? { coverage: r.workCoverage as NonNullable<Request["work"]>["coverage"] } : {}),
    };
    return Object.keys(work).length ? work : undefined;
  };
  return services.map((r) => ({
    id: r.id,
    code: r.code,
    status: r.status as Request["status"],
    categorySlug: slugOfCategory(r.categoryId),
    productId: r.productId ?? "",
    productName: r.productName,
    reasons: r.reasons as ZenweldDatabase["serviceRequests"][number]["reasons"],
    complaint: r.complaint,
    companyName: r.companyName,
    address: r.address,
    city: r.city,
    district: r.district,
    email: r.email,
    phone: r.phone,
    contactName: r.contactName,
    contactGsm: r.contactGsm,
    userId: opt(r.userId),
    serialNumber: opt(r.serialNumber),
    serviceDealerId: opt(r.serviceDealerId),
    serviceCenter: r.serviceCenter,
    assignedAt: isoOpt(r.assignedAt),
    origin: r.origin as Request["origin"],
    events: eventsOf.get(r.id) ?? [],
    ...(partsOf.has(r.id) ? { parts: partsOf.get(r.id) } : {}),
    ...(workOf(r) ? { work: workOf(r) } : {}),
    ...(chargesOf.has(r.id) ? { charges: chargesOf.get(r.id) } : {}),
    ...(approvalsOf.has(r.id) ? { approvals: approvalsOf.get(r.id) } : {}),
    adminNote: opt(r.adminNote),
    createdAt: iso(r.createdAt),
    updatedAt: iso(r.updatedAt),
  }));
}

/** Garanti kayitlari, yeniden eskiye; where verilirse yalnizca o kayitlar (or. bir e-postanin; Asama 5.3). */
export async function readWarranties(db: ReadDb, where?: SQL, window?: RowWindow): Promise<ZenweldDatabase["warranties"]> {
  const [rows, categories] = await serial(
    () => {
      const query = db.select().from(s.warranties).where(where).orderBy(desc(s.warranties.registeredAt), desc(s.warranties.id));
      return window ? query.limit(window.limit).offset(window.offset) : query;
    },
    () => db.select({ id: s.categories.id, slug: s.categories.slug }).from(s.categories),
  );
  const slugOfCategory = (id: string | null) => (id ? (categories.find((c) => c.id === id)?.slug ?? "") : "");
  return rows.map((w) => ({
    id: w.id,
    serialNumber: w.serialNumber,
    categorySlug: slugOfCategory(w.categoryId),
    productId: w.productId ?? "",
    ownerName: w.ownerName,
    email: w.email,
    phone: w.phone,
    city: w.city,
    postalCode: w.postalCode,
    address: w.address,
    sellerTaxNumber: w.sellerTaxNumber,
    registeredAt: iso(w.registeredAt),
    expiresAt: w.expiresAt,
    extended: w.extended,
    proof: opt(w.proof) as ZenweldDatabase["warranties"][number]["proof"],
    check: opt(w.checkStatus) as ZenweldDatabase["warranties"][number]["check"],
    purchaseDate: opt(w.purchaseDate),
    startsAt: opt(w.startsAt),
    invoiceNo: opt(w.invoiceNo),
    invoiceFile: w.invoiceFileKey
      ? { url: warrantyInvoiceAddress(w.id), name: w.invoiceFileName ?? "fatura", size: w.invoiceFileSize ?? 0 }
      : undefined,
    checkNote: opt(w.checkNote),
    checkedAt: w.checkedAt ? iso(w.checkedAt) : undefined,
    checkedBy: opt(w.checkedBy),
  }));
}

export const reviewRecord = (r: typeof s.reviews.$inferSelect): ProductReview => ({
  id: r.id,
  productId: r.productId ?? "",
  userId: opt(r.userId),
  authorName: r.authorName,
  rating: r.rating,
  title: opt(r.title),
  body: r.body,
  media: r.media,
  verifiedPurchase: opt(r.verifiedPurchase),
  approved: r.approved,
  featured: r.featured,
  createdAt: iso(r.createdAt),
});

/**
 * Sitede yayinda olan (onayli) yorumlar, en yeni once: bir urunun
 * yorumlari (urun sayfasi) ya da anasayfada one cikarilanlar. Onay
 * bekleyenler siteye gitmez.
 */
export async function readPublishedReviews(
  db: ReadDb,
  filter: { productId: string } | { featured: true },
): Promise<ProductReview[]> {
  const where: SQL[] = [eq(s.reviews.approved, true), isNotNull(s.reviews.productId)];
  if ("productId" in filter) where.push(eq(s.reviews.productId, filter.productId));
  else where.push(eq(s.reviews.featured, true));
  const rows = await db
    .select()
    .from(s.reviews)
    .where(and(...where))
    .orderBy(desc(s.reviews.createdAt));
  return rows.map(reviewRecord);
}

/* ------------------------------ Icerik ------------------------------ */

export type Content = Pick<
  ZenweldDatabase,
  | "blogPosts"
  | "news"
  | "events"
  | "faqs"
  | "videos"
  | "salesReps"
  | "legalPages"
  | "about"
  | "pageSeo"
  | "documentPages"
  | "documents"
>;

/** Video satiri -> sitenin video kaydi (KARARLAR K-125). */
export function videoRecord(v: typeof s.videos.$inferSelect): ZenweldDatabase["videos"][number] {
  return {
    id: v.id,
    source: v.source as ZenweldDatabase["videos"][number]["source"],
    youtubeId: opt(v.youtubeId),
    ...(v.fileStatus && {
      file: {
        status: v.fileStatus as NonNullable<ZenweldDatabase["videos"][number]["file"]>["status"],
        hd: opt(v.fileHd),
        sd: opt(v.fileSd),
        poster: opt(v.filePoster),
        durationSeconds: opt(v.durationSeconds),
        width: opt(v.width),
        height: opt(v.height),
      },
    }),
    title: opt(v.title),
    productId: opt(v.productId),
    cover: opt(v.coverUrl),
    showOnHome: v.showOnHome,
    showOnProduct: v.showOnProduct,
    active: v.active,
    createdAt: iso(v.createdAt),
  };
}

export async function readContent(db: ReadDb): Promise<Content> {
  const [blog, news, events, faqs, videos, reps, legal, about, pageSeo, documentPages, documents, redirects] = await serial(
    () => db.select().from(s.blogPosts).orderBy(desc(s.blogPosts.publishedAt)),
    () => db.select().from(s.news).orderBy(desc(s.news.publishedAt)),
    () => db.select().from(s.events).orderBy(desc(s.events.startDate)),
    () => db.select().from(s.faqs).orderBy(asc(s.faqs.position)),
    () => db.select().from(s.videos).orderBy(asc(s.videos.position), asc(s.videos.id)),
    () => db.select().from(s.salesReps).orderBy(asc(s.salesReps.position)),
    () => db.select().from(s.legalPages),
    () => db.select().from(s.aboutPage),
    () => db.select().from(s.pageSeo),
    () => db.select().from(s.documentPages),
    () => db.select().from(s.documents).orderBy(asc(s.documents.position)),
    () => readRedirects(db),
  );
  const slugs = (type: string, id: string, prefix: string) =>
    list((redirects.get(`${type}:${id}`) ?? []).map((r) => slugOf(r.oldPath, prefix)));
  const page = about[0];

  return {
    blogPosts: blog.map((b) => ({
      id: b.id,
      slug: b.slug,
      title: b.title,
      excerpt: b.excerpt,
      body: b.body,
      coverUrl: b.coverUrl,
      category: b.category,
      author: b.author,
      publishedAt: iso(b.publishedAt),
      active: b.active,
      seo: opt(b.seo),
      previousSlugs: slugs("blog", b.id, "/blog/"),
    })),
    news: news.map((n) => ({
      id: n.id,
      slug: n.slug,
      title: n.title,
      summary: n.summary,
      body: n.body,
      coverUrl: n.coverUrl,
      images: n.images,
      publishedAt: iso(n.publishedAt),
      active: n.active,
      seo: opt(n.seo),
      previousSlugs: slugs("news", n.id, "/haberler/"),
    })),
    events: events.map((e) => ({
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
      websiteUrl: opt(e.websiteUrl),
      active: e.active,
      seo: opt(e.seo),
      previousSlugs: slugs("event", e.id, "/etkinlikler/"),
    })),
    faqs: faqs.map((f) => ({
      id: f.id,
      question: f.question,
      answer: f.answer,
      topic: f.topic as ZenweldDatabase["faqs"][number]["topic"],
    })),
    videos: videos.map(videoRecord),
    salesReps: reps.map((r) => ({
      id: r.id,
      name: r.name,
      region: r.region,
      phone: r.phone,
      email: r.email,
      photoUrl: opt(r.photoUrl),
      order: r.position,
      active: r.active,
    })),
    legalPages: legal.map((l) => ({ id: l.id, title: l.title, body: l.body, updatedAt: iso(l.updatedAt) })),
    // Kayit yoksa (or. 0035 gecisinden sonra, db:yukle'den once) bolumler gizli.
    about: page
      ? { ...page.content, updatedAt: iso(page.updatedAt) }
      : { ...emptyAboutContent(), updatedAt: new Date(0).toISOString() },
    pageSeo: Object.fromEntries(
      pageSeo.map((p) => [p.path, { title: opt(p.title), description: opt(p.description) }]),
    ),
    documentPages: documentPages.map((p) => ({
      section: p.section as ZenweldDatabase["documentPages"][number]["section"],
      title: p.title,
      subtitle: p.subtitle,
    })),
    documents: documents.map((d) => ({
      id: d.id,
      section: d.section as ZenweldDatabase["documents"][number]["section"],
      title: d.title,
      productId: opt(d.productId),
      lotNumber: opt(d.lotNumber),
      fileName: d.fileName,
      mimeType: d.mimeType,
      size: d.sizeBytes,
      fileKey: d.fileKey,
      active: d.active,
      createdAt: iso(d.createdAt),
      updatedAt: iso(d.updatedAt),
    })),
  };
}

/** Son verilen kayit numaralari. */
export async function readRecordCounters(db: ReadDb): Promise<Record<string, number>> {
  const rows = await db.select().from(s.recordCounters);
  return Object.fromEntries(rows.map((r) => [r.prefix, r.lastNumber]));
}

/**
 * Butun veritabani, sitenin bugun tarayicida tuttugu sekilde. Panel
 * veritabanina baglanirken ve gidis-donus testinde kullanilir; site
 * sayfalari yalnizca ihtiyac duydugu parcalari okur.
 */
export async function readDatabase(db: ReadDb): Promise<ZenweldDatabase> {
  const [catalog, dealers, retailers, stock, warehouseStock, settings, people, service, machineSerials, spareParts, schematics, servicePrices, quotes, orders, returns, coupons, support, content, recordCounters] =
    await serial(
      () => readCatalog(db),
      () => readDealers(db),
      () => readRetailers(db),
      () => readStock(db),
      () => readWarehouseStock(db),
      () => readSettings(db),
      () => readUsers(db),
      () => readServiceAccounts(db),
      () => readMachineSerials(db),
      () => readSpareParts(db),
      () => readSchematics(db),
      () => readServicePrices(db),
      () => readQuotes(db),
      () => readOrders(db),
      () => readReturnRequests(db),
      () => readCoupons(db),
      () => readSupport(db),
      () => readContent(db),
      () => readRecordCounters(db),
    );
  return {
    version: DB_VERSION,
    ...catalog,
    dealers,
    retailers,
    ...stock,
    warehouseStock,
    ...people,
    ...service,
    machineSerials,
    spareParts,
    schematics,
    servicePrices,
    quotes,
    orders,
    ...coupons,
    ...content,
    ...support,
    returnRequests: returns,
    recordCounters,
    settings,
  };
}
