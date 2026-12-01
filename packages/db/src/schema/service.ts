import { sql } from "drizzle-orm";
import { bigint, boolean, check, date, index, inet, integer, numeric, pgTable, primaryKey, text, uniqueIndex } from "drizzle-orm/pg-core";
import { products } from "./catalog";
import { oneOf, timestamps, trKey, tstz } from "./columns";
import { dealers } from "./network";
import { sapSyncRuns } from "./sap";

/**
 * TEKNIK SERVIS MODULU (docs/VERITABANI.md › 8; docs/TEKNIK-SERVIS.md;
 * KARARLAR K-131)
 *
 * Teknik servis panelinin (/teknik-servis) hesaplari, teknisyen isimleri,
 * oturumlari ve sifre sifirlama anahtarlari. Site uyeliginden (users,
 * sessions) tamamen ayridir.
 */

/** Servis paneli hesabi: kullanici adiyla girilir; hesabi yonetici acar. */
export const serviceAccounts = pgTable(
  "service_accounts",
  {
    id: text("id").primaryKey(),
    /** Kucuk harfle saklanir */
    username: text("username").notNull(),
    /** Guclu ozet (argon2id) */
    passwordHash: text("password_hash").notNull(),
    kind: text("kind").notNull(),
    /** Yetkili servis hesabinda Bayiler'deki kayit; merkez serviste bos */
    dealerId: text("dealer_id").references(() => dealers.id, { onDelete: "cascade" }),
    /** Hesabi kullanan kisi */
    contactName: text("contact_name").notNull(),
    /** Sifre sifirlama baglantisi buraya gider */
    email: text("email").notNull(),
    /** Merkez servis noktasinin adresi ve konumu (en yakin servis siralamasi; K-134, K-143); yetkili serviste bos */
    address: text("address"),
    city: text("city"),
    district: text("district"),
    phone: text("phone"),
    lat: numeric("lat", { precision: 9, scale: 6, mode: "number" }),
    lng: numeric("lng", { precision: 9, scale: 6, mode: "number" }),
    status: text("status").notNull().default("active"),
    ...timestamps(),
    lastLoginAt: tstz("last_login_at"),
    passwordChangedAt: tstz("password_changed_at"),
    /** Yanlis sifre sayaci (uyelikteki kural, KARARLAR K-94) */
    failedLoginCount: integer("failed_login_count").notNull().default(0),
    failedLoginSince: tstz("failed_login_since"),
    loginLockedUntil: tstz("login_locked_until"),
  },
  (t) => [
    uniqueIndex("service_accounts_username").on(sql`lower(${t.username})`),
    index("service_accounts_dealer").on(t.dealerId),
    check("service_accounts_kind", oneOf(t.kind, ["center", "authorized"])),
    check("service_accounts_status", oneOf(t.status, ["active", "suspended"])),
    // Yetkili servis hesabi bir bayiye bagli olmali; merkez servis hesabi olmamali.
    check("service_accounts_dealer_kind", sql`(${t.kind} = 'authorized') = (${t.dealerId} IS NOT NULL)`),
  ],
);

/** Teknisyen isimleri: servis noktasina bagli (bayi; merkez serviste bos). Giris yapmazlar. */
export const serviceTechnicians = pgTable(
  "service_technicians",
  {
    id: text("id").primaryKey(),
    dealerId: text("dealer_id").references(() => dealers.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    active: boolean("active").notNull().default(true),
    ...timestamps(),
  },
  (t) => [
    // Ayni serviste ayni ad iki kez olmaz (buyuk/kucuk harf farki gozetilmez).
    uniqueIndex("service_technicians_name").on(sql`coalesce(${t.dealerId}, '')`, trKey(t.name)),
  ],
);

/** Servis paneli oturumu; anahtarin ozeti saklanir (sessions tablosundaki gibi). */
export const serviceSessions = pgTable(
  "service_sessions",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id")
      .notNull()
      .references(() => serviceAccounts.id, { onDelete: "cascade" }),
    createdAt: tstz("created_at").notNull().defaultNow(),
    expiresAt: tstz("expires_at").notNull(),
    ip: inet("ip"),
    userAgent: text("user_agent"),
  },
  (t) => [index("service_sessions_account").on(t.accountId)],
);

/** Servis hesabinin sifre sifirlama anahtari: tek kullanimlik, 1 saat. */
export const servicePasswordResetTokens = pgTable("service_password_reset_tokens", {
  tokenHash: text("token_hash").primaryKey(),
  accountId: text("account_id")
    .notNull()
    .references(() => serviceAccounts.id, { onDelete: "cascade" }),
  createdAt: tstz("created_at").notNull().defaultNow(),
  expiresAt: tstz("expires_at").notNull(),
  usedAt: tstz("used_at"),
});

/**
 * Satilmis makinelerin seri numaralari (KARARLAR K-132): Zenweld'den ne
 * zaman, kime ciktigi. Yalnizca SAP satis kayitlarindan okunur (packages/db
 * › serials.ts); panelden eklenmez, duzenlenmez. Garanti kaydi ve servis
 * talebi seri numarasiyla bu kayda baglanir.
 */
export const machineSerials = pgTable(
  "machine_serials",
  {
    id: text("id").primaryKey(),
    /** Buyuk harf, kirpilmis */
    serialNumber: text("serial_number").notNull(),
    /** SAP kalem kodu: bosluksuz, buyuk harf */
    sapItemCode: text("sap_item_code").notNull(),
    /** SAP'taki kalem adi (urun eslesmediginde tanimak icin) */
    itemName: text("item_name"),
    productId: text("product_id").references(() => products.id, { onDelete: "set null" }),
    /** Kod tek bir secenegi gosteriyorsa (urunle birlikte anlamli) */
    variantId: text("variant_id"),
    /** Zenweld'den cikis: SAP belge tarihi */
    soldAt: date("sold_at", { mode: "string" }),
    sapDocNo: text("sap_doc_no"),
    buyerName: text("buyer_name"),
    buyerTaxNumber: text("buyer_tax_number"),
    /** Bayi ya da son kullanici; SAP kaydindan gelir */
    buyerKind: text("buyer_kind").notNull(),
    dealerId: text("dealer_id").references(() => dealers.id, { onDelete: "set null" }),
    /** Site siparis numarasi (SAP kaydinda varsa) */
    orderCode: text("order_code"),
    /** Kaydi en son yazan SAP okumasi */
    syncRunId: bigint("sync_run_id", { mode: "number" }).references(() => sapSyncRuns.id, { onDelete: "set null" }),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("machine_serials_serial").on(sql`upper(${t.serialNumber})`),
    index("machine_serials_product").on(t.productId),
    index("machine_serials_created").on(t.createdAt.desc()),
    check("machine_serials_buyer_kind", oneOf(t.buyerKind, ["dealer", "customer"])),
  ],
);

/* ------------------------- Yedek parca ve patlak sema ------------------------- */

/**
 * Yedek parca listesi (KARARLAR K-140, K-147). Kod benzersizdir: sahibinin
 * Excel dosyasi panelden yuklenince parca koduyla bulunur (yeni eklenir,
 * var olan guncellenir). Fiyat TL, KDV dahil.
 */
export const spareParts = pgTable(
  "spare_parts",
  {
    id: text("id").primaryKey(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    price: numeric("price", { precision: 12, scale: 2, mode: "number" }).notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex("spare_parts_code").on(sql`upper(${t.code})`), check("spare_parts_price", sql`${t.price} >= 0`)],
);

/** Parcanin kullanildigi modeller (cok-cok: bir parca birden cok modelde). */
export const sparePartModels = pgTable(
  "spare_part_models",
  {
    partId: text("part_id")
      .notNull()
      .references(() => spareParts.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.partId, t.productId] }), index("spare_part_models_product").on(t.productId)],
);

/** Modelin patlak semasi; bir modelin birden cok semasi olabilir. */
export const schematics = pgTable(
  "schematics",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    /** Gorselin adresi (dosya deposu ya da sitenin sabit gorseli); Excel'le acilip gorseli yuklenmemis semada bos (K-151) */
    imageUrl: text("image_url"),
    position: integer("position").notNull().default(0),
    ...timestamps(),
  },
  (t) => [index("schematics_product").on(t.productId, t.position)],
);

/** Semadaki numara: yedek parcaya bagli; yeri gorselin yuzdesiyle (panelde isaretlenene kadar bos; K-151). */
export const schematicParts = pgTable(
  "schematic_parts",
  {
    schematicId: text("schematic_id")
      .notNull()
      .references(() => schematics.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    partId: text("part_id")
      .notNull()
      .references(() => spareParts.id, { onDelete: "cascade" }),
    x: numeric("x", { precision: 5, scale: 2, mode: "number" }),
    y: numeric("y", { precision: 5, scale: 2, mode: "number" }),
  },
  (t) => [
    primaryKey({ columns: [t.schematicId, t.number] }),
    check("schematic_parts_number", sql`${t.number} BETWEEN 1 AND 999`),
    // Yer ya ikisiyle birden isaretlidir ya da hic isaretli degildir; isaretliyse gorselin icinde.
    check("schematic_parts_place", sql`(${t.x} IS NULL) = (${t.y} IS NULL) AND (${t.x} IS NULL OR (${t.x} BETWEEN 0 AND 100 AND ${t.y} BETWEEN 0 AND 100))`),
  ],
);

/* ------------------------- Servis fiyat listeleri ------------------------- */

/** Iscilik: islem basina fiyat (K-146). Tutarlar TL, KDV dahil. */
export const serviceOperations = pgTable(
  "service_operations",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    customerPrice: numeric("customer_price", { precision: 12, scale: 2, mode: "number" }).notNull(),
    servicePay: numeric("service_pay", { precision: 12, scale: 2, mode: "number" }).notNull(),
    active: boolean("active").notNull().default(true),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("service_operations_name").on(trKey(t.name)),
    check("service_operations_prices", sql`${t.customerPrice} >= 0 AND ${t.servicePay} >= 0`),
  ],
);

/** Kurulum: modele gore fiyat. */
export const installationPrices = pgTable(
  "installation_prices",
  {
    productId: text("product_id")
      .primaryKey()
      .references(() => products.id, { onDelete: "cascade" }),
    customerPrice: numeric("customer_price", { precision: 12, scale: 2, mode: "number" }).notNull(),
    servicePay: numeric("service_pay", { precision: 12, scale: 2, mode: "number" }).notNull(),
    updatedAt: tstz("updated_at").notNull().defaultNow(),
  },
  (t) => [check("installation_prices_prices", sql`${t.customerPrice} >= 0 AND ${t.servicePay} >= 0`)],
);

/** Tek degerli servis ucretleri; bugun yalnizca km ucreti ("km", TL/km; K-146). */
export const serviceRates = pgTable(
  "service_rates",
  {
    key: text("key").primaryKey(),
    price: numeric("price", { precision: 12, scale: 2, mode: "number" }).notNull(),
    updatedAt: tstz("updated_at").notNull().defaultNow(),
  },
  (t) => [check("service_rates_key", oneOf(t.key, ["km"])), check("service_rates_price", sql`${t.price} >= 0`)],
);
