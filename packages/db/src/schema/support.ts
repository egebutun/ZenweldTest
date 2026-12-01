import { sql } from "drizzle-orm";
import { bigint, boolean, check, date, index, integer, jsonb, numeric, pgTable, smallint, text, uniqueIndex } from "drizzle-orm/pg-core";
import type { ReviewMedia, ServiceApprovalLine } from "@zenweld/data";
import { oneOf, subsetOf, timestamps, tstz } from "./columns";
import { categories, products } from "./catalog";
import { dealers } from "./network";
import { spareParts } from "./service";
import { users } from "./users";

/**
 * SERVIS TALEPLERI, GARANTILER, YORUMLAR (docs/VERITABANI.md › 8)
 */

export const serviceRequests = pgTable(
  "service_requests",
  {
    id: text("id").primaryKey(),
    /** SRV-<yil>-<4 hane> */
    code: text("code").notNull().unique("service_requests_code"),
    /** Durum (K-134): received, assigned, accepted, inspecting, in-progress, done, cancelled */
    status: text("status").notNull().default("received"),
    categoryId: text("category_id").references(() => categories.id, { onDelete: "set null" }),
    productId: text("product_id").references(() => products.id, { onDelete: "set null" }),
    /** Kopya */
    productName: text("product_name").notNull(),
    reasons: text("reasons").array().notNull(),
    complaint: text("complaint").notNull(),
    companyName: text("company_name").notNull(),
    address: text("address").notNull(),
    city: text("city").notNull(),
    district: text("district").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    contactName: text("contact_name").notNull(),
    contactGsm: text("contact_gsm").notNull(),
    /** Giris yapmissa */
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    /** Makinenin seri numarasi (buyuk harf); 3. asamadan onceki taleplerde bos */
    serialNumber: text("serial_number"),
    /** Talebin servis noktasi: yetkili servis (bayi) ya da merkez servis (K-134); servis ustlenmeden musteriye gosterilmez */
    serviceDealerId: text("service_dealer_id").references(() => dealers.id, { onDelete: "set null" }),
    serviceCenter: boolean("service_center").notNull().default(false),
    /** Servise atandigi an (24 saat yanitsiz uyarisi; K-143) */
    assignedAt: tstz("assigned_at"),
    /** Talebi acan: site (musteri) ya da service (servis, elden getirilen makine) */
    origin: text("origin").notNull().default("site"),
    adminNote: text("admin_note"),
    /** Is kaydi (5. asama; K-135, K-153): teknisyenin adi (kopya), tespit, iscilik suresi (dakika), garanti karari */
    workTechnician: text("work_technician"),
    workFinding: text("work_finding"),
    workLaborMinutes: integer("work_labor_minutes"),
    workCoverage: text("work_coverage"),
    ...timestamps(),
  },
  (t) => [
    index("service_requests_created").on(t.createdAt.desc()),
    index("service_requests_user").on(t.userId),
    index("service_requests_dealer").on(t.serviceDealerId),
    index("service_requests_serial").on(sql`upper(${t.serialNumber})`),
    check("service_requests_status", oneOf(t.status, ["received", "assigned", "accepted", "inspecting", "price-pending", "in-progress", "done", "cancelled"])),
    check("service_requests_origin", oneOf(t.origin, ["site", "service"])),
    // Talep ya yetkili servise ya merkeze atanir; ikisine birden degil.
    check("service_requests_point", sql`NOT (${t.serviceCenter} AND ${t.serviceDealerId} IS NOT NULL)`),
    check("service_requests_reasons", subsetOf(t.reasons, ["kurulum", "bakim", "onarim", "egitim"])),
    check("service_requests_work_minutes", sql`${t.workLaborMinutes} BETWEEN 0 AND 6000`),
    check("service_requests_work_coverage", oneOf(t.workCoverage, ["warranty", "paid"])),
  ],
);

/**
 * Servis talebinin degisiklik kaydi (K-134): kim, ne zaman, ne yapti.
 * Talep silinince kaydi da silinir. point: bayi kimligi ya da "merkez"
 * (bayiye baglanmaz: bayi silinse de kayit okunur).
 */
export const serviceRequestEvents = pgTable(
  "service_request_events",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    requestId: text("request_id")
      .notNull()
      .references(() => serviceRequests.id, { onDelete: "cascade" }),
    at: tstz("at").notNull(),
    /** "Müşteri", "Yönetici · Ad", "<nokta> · Ad", "Sistem" */
    actor: text("actor").notNull(),
    action: text("action").notNull(),
    /** Degisiklikten sonraki durum */
    status: text("status").notNull(),
    point: text("point"),
    note: text("note"),
  },
  (t) => [
    index("service_request_events_request").on(t.requestId, t.at, t.id),
    check(
      "service_request_events_action",
      oneOf(t.action, ["created", "assigned", "accepted", "rejected", "status", "transferred", "cancelled", "price-sent", "price-approved", "price-rejected", "closed-unrepaired"]),
    ),
    check("service_request_events_status", oneOf(t.status, ["received", "assigned", "accepted", "inspecting", "price-pending", "in-progress", "done", "cancelled"])),
  ],
);

/**
 * Servis talebinin maliyet listesi ve parca degisim kaydi (K-140, K-147):
 * servisin degistirdigi parca, adet, eklendigi anki birim fiyat (TL, KDV
 * dahil), degisim nedeni (sabit liste, K-141) ve aciklama. Kod ve ad
 * kopyadir; parca listeden silinse de satir okunur.
 */
export const serviceRequestParts = pgTable(
  "service_request_parts",
  {
    id: text("id").primaryKey(),
    requestId: text("request_id")
      .notNull()
      .references(() => serviceRequests.id, { onDelete: "cascade" }),
    partId: text("part_id").references(() => spareParts.id, { onDelete: "set null" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    unitPrice: numeric("unit_price", { precision: 12, scale: 2, mode: "number" }).notNull(),
    quantity: integer("quantity").notNull(),
    reason: text("reason").notNull(),
    note: text("note"),
    at: tstz("at").notNull(),
    /** "<servis noktasi> · <yetkili kisi>" */
    actor: text("actor").notNull(),
  },
  (t) => [
    index("service_request_parts_request").on(t.requestId, t.at),
    check("service_request_parts_quantity", sql`${t.quantity} BETWEEN 1 AND 99`),
    check(
      "service_request_parts_reason",
      oneOf(t.reason, ["uretim-hatasi", "asinma", "asiri-yuk", "sebeke", "hatali-kullanim", "darbe", "nem", "toz", "yetkisiz-mudahale", "baska-parca", "onleyici", "diger"]),
    ),
  ],
);

/**
 * Ucret onaylari (5.2; K-153): garanti disi iste musteriye onaya gonderilen
 * liste. Satirlar gonderildigi anki listenin kopyasidir (musteri
 * tutarlari; hakedis yok); karar verilince degismez. Reddedilen liste de
 * kalir.
 */
export const serviceRequestApprovals = pgTable(
  "service_request_approvals",
  {
    id: text("id").primaryKey(),
    requestId: text("request_id")
      .notNull()
      .references(() => serviceRequests.id, { onDelete: "cascade" }),
    sentAt: tstz("sent_at").notNull(),
    /** "<servis noktasi> · <yetkili kisi>" */
    sentBy: text("sent_by").notNull(),
    /** [{ref, kind, name, quantity, amount}] */
    lines: jsonb("lines").$type<ServiceApprovalLine[]>().notNull(),
    /** Musteriden alinacak toplam (TL, KDV dahil) */
    total: numeric("total", { precision: 12, scale: 2, mode: "number" }).notNull(),
    decision: text("decision"),
    decidedAt: tstz("decided_at"),
    /** "Müşteri" ya da musteri adina isleyen servis */
    decidedBy: text("decided_by"),
    channel: text("channel"),
  },
  (t) => [
    index("service_request_approvals_request").on(t.requestId, t.sentAt),
    check("service_request_approvals_decision", oneOf(t.decision, ["approved", "rejected"])),
    check("service_request_approvals_channel", oneOf(t.channel, ["site", "phone", "in-person"])),
    // Karar ya tam (an, kim, kanal) ya da hic yok.
    check(
      "service_request_approvals_decided",
      sql`(${t.decision} IS NULL) = (${t.decidedAt} IS NULL) AND (${t.decision} IS NULL) = (${t.decidedBy} IS NULL) AND (${t.decision} IS NULL) = (${t.channel} IS NULL)`,
    ),
    check("service_request_approvals_total", sql`${t.total} >= 0`),
  ],
);

/**
 * Maliyet listesindeki ucretler (5. asama; K-146, K-153): iscilik islemi,
 * kurulum ve yol. Birim tutarlar eklendigi andaki fiyat listesinin
 * kopyasidir (TL, KDV dahil); fiyat listesi degisse de satir degismez.
 * Yolda adet gidis-donus km'dir.
 */
export const serviceRequestCharges = pgTable(
  "service_request_charges",
  {
    id: text("id").primaryKey(),
    requestId: text("request_id")
      .notNull()
      .references(() => serviceRequests.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    /** Iscilik isleminin kimligi (islem fiyat listesinden silinse de satir kalir) */
    operationId: text("operation_id"),
    name: text("name").notNull(),
    customerUnit: numeric("customer_unit", { precision: 12, scale: 2, mode: "number" }).notNull(),
    serviceUnit: numeric("service_unit", { precision: 12, scale: 2, mode: "number" }).notNull(),
    quantity: numeric("quantity", { precision: 8, scale: 1, mode: "number" }).notNull(),
    at: tstz("at").notNull(),
    /** "<servis noktasi> · <yetkili kisi>" */
    actor: text("actor").notNull(),
  },
  (t) => [
    index("service_request_charges_request").on(t.requestId, t.at),
    check("service_request_charges_kind", oneOf(t.kind, ["operation", "installation", "travel"])),
    check("service_request_charges_quantity", sql`${t.quantity} > 0 AND ${t.quantity} <= 4000`),
    check("service_request_charges_amounts", sql`${t.customerUnit} >= 0 AND ${t.serviceUnit} >= 0`),
  ],
);

export const warranties = pgTable(
  "warranties",
  {
    id: text("id").primaryKey(),
    serialNumber: text("serial_number").notNull(),
    categoryId: text("category_id").references(() => categories.id, { onDelete: "set null" }),
    productId: text("product_id").references(() => products.id, { onDelete: "set null" }),
    /** Kopya; urun silinse de model okunur */
    productName: text("product_name"),
    ownerName: text("owner_name").notNull(),
    /** Uyeye e-postayla eslesir */
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    city: text("city").notNull(),
    postalCode: text("postal_code").notNull(),
    address: text("address").notNull(),
    /** Satan firmanin vergi no; Zenweld'in dogrudan satisinda bos */
    sellerTaxNumber: text("seller_tax_number").notNull(),
    registeredAt: tstz("registered_at").notNull(),
    expiresAt: date("expires_at", { mode: "string" }).notNull(),
    extended: boolean("extended").notNull().default(false),
    /** Garantinin dayanagi (K-133): sap (dogrudan satis) ya da invoice (fatura); bossa eski kayit */
    proof: text("proof"),
    /** Fatura Kontrol durumu: approved, pending, rejected (garanti gecersiz), invoice-requested; bossa eski kayit */
    checkStatus: text("check_status"),
    /** Fatura Kontrol kararinin notu (ret nedeni ya da musteriden istenen; musteri gorur) */
    checkNote: text("check_note"),
    checkedAt: tstz("checked_at"),
    /** Karari veren: "Yönetici · Ad" ya da "Merkez servis · Ad" */
    checkedBy: text("checked_by"),
    /** Fatura tarihi ya da SAP satis tarihi */
    purchaseDate: date("purchase_date", { mode: "string" }),
    /** Garanti baslangici: 30 gun icinde kayitta kayit gunu, gec kayitta fatura tarihi */
    startsAt: date("starts_at", { mode: "string" }),
    invoiceNo: text("invoice_no"),
    /** Faturanin depodaki anahtari (fatura/…); herkese acik adresi yoktur */
    invoiceFileKey: text("invoice_file_key"),
    invoiceFileName: text("invoice_file_name"),
    invoiceFileSize: integer("invoice_file_size"),
    updatedAt: tstz("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("warranties_serial").on(sql`upper(${t.serialNumber})`),
    index("warranties_email").on(sql`lower(${t.email})`),
    check("warranties_proof", oneOf(t.proof, ["sap", "invoice"])),
    check("warranties_check_status", oneOf(t.checkStatus, ["approved", "pending", "rejected", "invoice-requested"])),
  ],
);

export const reviews = pgTable(
  "reviews",
  {
    id: text("id").primaryKey(),
    productId: text("product_id").references(() => products.id, { onDelete: "set null" }),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    authorName: text("author_name").notNull(),
    rating: smallint("rating").notNull(),
    title: text("title"),
    body: text("body").notNull(),
    /** Dosyalar dosya deposunda */
    media: jsonb("media").$type<ReviewMedia[]>().notNull().default([]),
    verifiedPurchase: boolean("verified_purchase"),
    /** Yalnizca onaylilar yayinda */
    approved: boolean("approved").notNull().default(false),
    /** Anasayfa seridi (en fazla 10; kayit katmani saglar) */
    featured: boolean("featured").notNull().default(false),
    ...timestamps(),
  },
  (t) => [
    index("reviews_product").on(t.productId),
    check("reviews_rating", sql`${t.rating} BETWEEN 1 AND 5`),
  ],
);
