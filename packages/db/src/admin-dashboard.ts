import type { DealerApplication, ProductReview, ReturnRequest, SupportMessage, WarrantyCheck, ZenweldDatabase } from "@zenweld/data";
import type { AuditDb } from "./audit";
import { readRetailersPanel } from "./admin-network";
import { cancelExpiredTransfers } from "./orders";
import { readCatalog, readContent, readOrders, readQuotes, readServiceRequests, readUsers } from "./read";
import * as s from "./schema";

export type DashboardRecords = Pick<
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

/**
 * PANEL ANA SAYFASI SUNUCUDA — ANA SITE SEKMESI (veritabani modu; KARARLAR K-99, K-157)
 *
 * Sekmenin hesabinda kullanilan kayitlar. Ozet, grafikler ve listeler
 * sunucuda hesaplanir (apps/zenweld-web › lib/admin-stats.ts ›
 * siteDashboard); bu kayitlar tarayiciya gitmez, yalnizca sonuc gider.
 * Iade, yorum, mesaj ve bayilik basvurusundan yalnizca "islem bekleyen"
 * sayisi icin gereken alanlar okunur. Once suresi dolan havale siparisleri
 * iptal edilir (ciroda ve "islem bekliyor"da sayilmasin); bu yuzden bir
 * islem (transaction) icinde cagrilir.
 */
export async function readDashboardPanel(db: AuditDb, at: Date): Promise<DashboardRecords> {
  await cancelExpiredTransfers(db, at);
  const catalog = await readCatalog(db);
  const network = await readRetailersPanel(db);
  const content = await readContent(db);
  const { users } = await readUsers(db);
  return {
    products: catalog.products,
    categories: catalog.categories,
    categoryGroups: catalog.categoryGroups,
    // Online satis stogu olmayan urunler icin (yalnizca sitede gorunebilecek satirlar).
    retailers: network.retailers,
    dealers: network.dealers,
    retailerStock: network.retailerStock,
    dealerStock: network.dealerStock,
    settings: network.settings,
    orders: await readOrders(db),
    quotes: await readQuotes(db),
    // Sifre ozeti hesapta kullanilmaz.
    users: users.map((u) => ({ ...u, passwordHash: "" })),
    events: content.events,
    news: content.news,
    returnRequests: (
      await db.select({ status: s.returnRequests.status, createdAt: s.returnRequests.createdAt }).from(s.returnRequests)
    ).map((r) => ({ status: r.status as ReturnRequest["status"], createdAt: r.createdAt.toISOString() })),
    reviews: await db.select({ approved: s.reviews.approved }).from(s.reviews),
    supportMessages: (await db.select({ status: s.supportMessages.status }).from(s.supportMessages)).map((m) => ({
      status: m.status as SupportMessage["status"],
    })),
    dealerApplications: (await db.select({ status: s.dealerApplications.status }).from(s.dealerApplications)).map((a) => ({
      status: a.status as DealerApplication["status"],
    })),
  };
}

export type ServiceDashboardRecords = {
  serviceRequests: ZenweldDatabase["serviceRequests"];
  warranties: { registeredAt: string; check?: WarrantyCheck; checkedAt?: string }[];
  machineSerials: { productId?: string }[];
  dealers: { id: string; name: string }[];
};

/**
 * PANEL ANA SAYFASI SUNUCUDA — TEKNIK SERVIS SEKMESI (7. asama; K-135, K-157)
 *
 * Servis talepleri olaylari, parcalari, ucretleri ve onaylariyla; garanti
 * kayitlarindan, seri numaralarindan ve bayilerden yalnizca hesapta
 * kullanilan alanlar. Hesap apps/zenweld-web › lib/service-stats.ts ›
 * serviceDashboard; tarayiciya yalnizca sonuc gider.
 */
export async function readServiceDashboard(db: AuditDb): Promise<ServiceDashboardRecords> {
  const warranties = await db
    .select({ registeredAt: s.warranties.registeredAt, check: s.warranties.checkStatus, checkedAt: s.warranties.checkedAt })
    .from(s.warranties);
  const serials = await db.select({ productId: s.machineSerials.productId }).from(s.machineSerials);
  return {
    serviceRequests: await readServiceRequests(db),
    warranties: warranties.map((w) => ({
      registeredAt: w.registeredAt.toISOString(),
      ...(w.check ? { check: w.check as WarrantyCheck } : {}),
      ...(w.checkedAt ? { checkedAt: w.checkedAt.toISOString() } : {}),
    })),
    machineSerials: serials.map((m) => (m.productId ? { productId: m.productId } : {})),
    dealers: await db.select({ id: s.dealers.id, name: s.dealers.name }).from(s.dealers),
  };
}
