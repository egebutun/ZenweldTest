import { sql } from "drizzle-orm";
import { boolean, check, index, inet, integer, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { oneOf, timestamps, trKey, tstz } from "./columns";
import { dealers } from "./network";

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
