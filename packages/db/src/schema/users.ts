import { sql } from "drizzle-orm";
import { boolean, check, index, inet, integer, pgTable, primaryKey, text, uniqueIndex } from "drizzle-orm/pg-core";
import { oneOf, timestamps, tstz } from "./columns";
import { products } from "./catalog";

/**
 * UYELER VE OTURUMLAR (docs/VERITABANI.md › 5)
 */

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    role: text("role").notNull(),
    status: text("status").notNull().default("active"),
    email: text("email").notNull(),
    /** Guclu ozet (argon2id) */
    passwordHash: text("password_hash").notNull(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    phone: text("phone").notNull(),
    companyName: text("company_name"),
    taxOffice: text("tax_office"),
    taxNumber: text("tax_number"),
    sector: text("sector"),
    city: text("city"),
    newsletter: boolean("newsletter").notNull().default(false),
    ...timestamps(),
    lastLoginAt: tstz("last_login_at"),
    /** Sifre degisince diger oturumlar kapanir */
    passwordChangedAt: tstz("password_changed_at"),
    /**
     * E-postanin dogrulandigi an (KARARLAR K-184); bossa dogrulanmamis:
     * e-postaya bagli bilgiler (garanti kayitlari, faturasi, kisiye ozel
     * kupon) kapali.
     */
    emailVerifiedAt: tstz("email_verified_at"),
  },
  (t) => [
    uniqueIndex("users_email").on(sql`lower(${t.email})`),
    check("users_role", oneOf(t.role, ["individual", "business", "admin"])),
    check("users_status", oneOf(t.status, ["active", "suspended"])),
  ],
);

export const addresses = pgTable(
  "addresses",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    fullName: text("full_name").notNull(),
    phone: text("phone").notNull(),
    city: text("city").notNull(),
    district: text("district").notNull(),
    line: text("line").notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    ...timestamps(),
  },
  (t) => [
    index("addresses_user").on(t.userId),
    // Uye basina en fazla bir varsayilan; "tam bir" kuralini kayit katmani saglar.
    uniqueIndex("addresses_one_default").on(t.userId).where(sql`${t.isDefault}`),
  ],
);

/** Sunucu oturumu; site ve panel oturumu ayridir. */
export const sessions = pgTable(
  "sessions",
  {
    /** Oturum belirtecinin ozeti; belirtecin kendisi yalnizca cerezde */
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    scope: text("scope").notNull(),
    createdAt: tstz("created_at").notNull().defaultNow(),
    expiresAt: tstz("expires_at").notNull(),
    lastSeenAt: tstz("last_seen_at").notNull().defaultNow(),
    ip: inet("ip"),
    userAgent: text("user_agent"),
  },
  (t) => [index("sessions_user").on(t.userId), check("sessions_scope", oneOf(t.scope, ["site", "admin"]))],
);

export const passwordResetTokens = pgTable("password_reset_tokens", {
  tokenHash: text("token_hash").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: tstz("created_at").notNull().defaultNow(),
  expiresAt: tstz("expires_at").notNull(),
  /** Tek kullanimlik */
  usedAt: tstz("used_at"),
});

/**
 * E-posta dogrulama baglantilari (KARARLAR K-184): anahtarin ozeti; uye
 * basina en fazla bir gecerli baglanti. email: baglantinin gittigi adres
 * (uyenin e-postasi o adresse dogrulanir).
 */
export const emailVerificationTokens = pgTable(
  "email_verification_tokens",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    createdAt: tstz("created_at").notNull().defaultNow(),
    expiresAt: tstz("expires_at").notNull(),
    /** Tek kullanimlik */
    usedAt: tstz("used_at"),
  },
  (t) => [index("email_verification_tokens_user").on(t.userId)],
);

export const favourites = pgTable(
  "favourites",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: tstz("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ name: "favourites_pk", columns: [t.userId, t.productId] })],
);

/**
 * Yanlis sifre sayaci ve kilit (KARARLAR K-94): hesap + ziyaretcinin adresi
 * (IP) basina. Bir adresten yapilan yanlis denemeler hesabi baska adresler
 * icin kilitlemez. Anahtar girilen e-posta ya da kullanici adidir; hesap
 * olmasa da sayilir (olmayan hesapta da ayni yanit). Site uyeleri, panel ve
 * teknik servis hesaplari ayni tabloyu kullanir (scope). Son yanlis
 * denemeden 15 dakika sonra satirin bir etkisi kalmaz ve silinir
 * (packages/auth › credentials.ts).
 */
export const loginAttempts = pgTable(
  "login_attempts",
  {
    /** Hangi giris: site, admin (panel) ya da service (teknik servis paneli) */
    scope: text("scope").notNull(),
    /** Girilen e-posta ya da kullanici adi; bosluksuz, kucuk harfle */
    login: text("login").notNull(),
    /** Ziyaretcinin adresi; bilinmiyorsa bos (bilinmeyenler tek sayacta) */
    ip: text("ip").notNull(),
    /** Penceredeki yanlis deneme sayisi */
    failedCount: integer("failed_count").notNull().default(0),
    /** Sayilan ilk yanlis denemenin ani; 15 dakikalik pencere buradan baslar */
    failedSince: tstz("failed_since"),
    /** Bu ana kadar bu adresten bu hesaba giris yapilamaz */
    lockedUntil: tstz("locked_until"),
    /** Son yanlis deneme */
    updatedAt: tstz("updated_at").notNull(),
  },
  (t) => [
    primaryKey({ name: "login_attempts_pk", columns: [t.scope, t.login, t.ip] }),
    index("login_attempts_updated").on(t.updatedAt),
    check("login_attempts_scope", oneOf(t.scope, ["site", "admin", "service"])),
  ],
);
