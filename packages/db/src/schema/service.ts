import { sql } from "drizzle-orm";
import { bigint, boolean, check, date, index, inet, integer, numeric, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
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
