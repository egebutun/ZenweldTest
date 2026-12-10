export * from "./types";
export * from "./highlights";
export * from "./discount";
export * from "./checkout";
export * from "./legal";
export * from "./stock";
export * from "./catalog";
export * from "./variants";
export * from "./filters";
export * from "./returns";
export * from "./pagination";
export * from "./warehouse";
export * from "./coupon";
export * from "./catalog-rules";
export * from "./network-rules";
export * from "./settings-rules";
export * from "./email";
export * from "./email-address";
export * from "./service";
export * from "./service-accounts";
export * from "./serials";
export * from "./messages";
export * from "./hero-rules";
export * from "./video-rules";
export * from "./shipping";
export * from "./content-rules";
export * from "./file-rules";
export * from "./cart";
export * from "./payment";
export * from "./orders";
export * from "./forms";
export * from "./warranty";
export * from "./invoice-check";
export * from "./service-flow";
export * from "./spare-parts";
export * from "./service-prices";
export * from "./csv";
// Adiyla verilir: tsx ile calisan ESM betikleri (npm run db:seed) "export *" ile gelen adi goremez.
export { demoHash } from "./demo-hash";
export * from "./spare-parts-import";
export * from "./schematics";
export * from "./service-work";
export * from "./service-approval";
export { SAMPLE_PART_ID, SAMPLE_SCHEMATIC_IMAGE } from "./seed/spare-parts.seed";
export { categories, categoryGroups } from "./seed/categories.seed";
export { products } from "./seed/products.seed";
export { dealers } from "./seed/dealers.seed";
export { retailers } from "./seed/retailers.seed";
export { users, addresses } from "./seed/users.seed";
export { SAMPLE_PASSWORDS } from "./seed/sample-passwords";
export { serviceAccounts, serviceTechnicians } from "./seed/service-accounts.seed";
export { blogPosts, faqs, quotes, warranties } from "./seed/content.seed";
export { orders } from "./seed/orders.seed";
export { reviews } from "./seed/reviews.seed";
export { events, news } from "./seed/events.seed";
export { videos } from "./seed/videos.seed";
export { defaultSettings } from "./seed/settings.seed";
export { legalPages } from "./seed/legal.seed";
export { DOCUMENT_SECTIONS, documentPages } from "./seed/documents.seed";
export { refreshSampleStockDates } from "./seed/stock.seed";

import type { ZenweldDatabase } from "./types";
import { categories, categoryGroups } from "./seed/categories.seed";
import { optionDefinitions } from "./seed/options.seed";
import { products } from "./seed/products.seed";
import { dealers } from "./seed/dealers.seed";
import { retailers } from "./seed/retailers.seed";
import { createSampleStock } from "./seed/stock.seed";
import { users, addresses } from "./seed/users.seed";
import { serviceAccounts, serviceTechnicians } from "./seed/service-accounts.seed";
import { blogPosts, faqs, quotes, warranties } from "./seed/content.seed";
import { orders } from "./seed/orders.seed";
import { reviews } from "./seed/reviews.seed";
import { events, news } from "./seed/events.seed";
import { videos } from "./seed/videos.seed";
import { defaultSettings } from "./seed/settings.seed";
import { about, salesReps } from "./seed/company.seed";
import { emptyAboutContent } from "./content-rules";
import { legalPages } from "./seed/legal.seed";
import { documentPages } from "./seed/documents.seed";
import { createSampleRecords } from "./seed/sample-records.seed";
import { createSampleWarehouseStock } from "./seed/warehouse.seed";
import { createSampleCoupons } from "./seed/coupons.seed";
import { createSampleEmails } from "./seed/emails.seed";
import { createSampleMessages } from "./seed/messages.seed";
import { createSampleApplications } from "./seed/applications.seed";
import { createSampleSerials } from "./seed/serials.seed";
import { createSampleSchematics, createSampleServicePrices, createSampleSpareParts } from "./seed/spare-parts.seed";

/** localStorage'a yuklenecek baslangic veritabani. */
export const DB_VERSION = 124;

/**
 * now: ornek hareketlerin (siparis, stok ...) tarihlendigi an. Tarayicida
 * kurulum ani; sunucu anlik goruntusunde derleme ani (hydration tutarli kalsin).
 */
export function createSeedDatabase(now: number = Date.now()): ZenweldDatabase {
  // Her kayit turunun her durumundan bir ornek (bkz. sample-records.seed.ts)
  const coupons = createSampleCoupons(now);
  const sample = createSampleRecords(now, coupons);
  const stock = createSampleStock(now);
  const supportMessages = createSampleMessages({ users, products }, now);
  const dealerApplications = createSampleApplications(now);
  const allWarranties = [...warranties, ...sample.warranties];
  return JSON.parse(
    JSON.stringify({
      version: DB_VERSION,
      products,
      categories,
      categoryGroups,
      optionDefinitions,
      dealers,
      retailers,
      dealerStock: stock.dealerStock,
      retailerStock: stock.retailerStock,
      stockImports: stock.stockImports,
      skuAliases: [],
      warehouseStock: createSampleWarehouseStock(now),
      users,
      addresses,
      quotes,
      orders: [...orders, ...sample.orders],
      coupons,
      couponRedemptions: sample.couponRedemptions,
      blogPosts,
      events,
      news,
      faqs,
      videos,
      documentPages,
      documents: [],
      reviews,
      warranties: allWarranties,
      about,
      salesReps,
      legalPages,
      serviceRequests: sample.serviceRequests,
      serviceAccounts,
      serviceTechnicians,
      machineSerials: createSampleSerials({ warranties: allWarranties, sold: sample.sold, products, dealers }, now),
      spareParts: createSampleSpareParts(products),
      schematics: createSampleSchematics(products),
      servicePrices: createSampleServicePrices(products),
      returnRequests: sample.returnRequests,
      dealerApplications,
      supportMessages,
      emailMessages: createSampleEmails(
        {
          supportMessages,
          dealerApplications,
          serviceRequests: sample.serviceRequests,
          quotes,
          orders: [...orders, ...sample.orders],
          users,
          warranties: allWarranties,
          returnRequests: sample.returnRequests,
          reviews,
          products,
        },
        now,
      ),
      // Ornek kayitlarin numaralari nextCode'da mevcut en buyuk numaradan okunur.
      recordCounters: {},
      settings: defaultSettings,
    }),
  ) as ZenweldDatabase;
}

/**
 * Bos veritabani: veri kaynagi veritabaniyken tarayicidaki kopya (Asama
 * 5.6). Butun kayitlar sunucudan gelir; ornek veri tarayiciya gonderilmez.
 * Ayarlar yalnizca kaydin tamam olmasi icin varsayilandir; sayfalar
 * ayarlari sunucudan alir.
 */
export function createEmptyDatabase(): ZenweldDatabase {
  return {
    version: DB_VERSION,
    products: [],
    categories: [],
    categoryGroups: [],
    optionDefinitions: [],
    dealers: [],
    retailers: [],
    dealerStock: [],
    retailerStock: [],
    stockImports: [],
    skuAliases: [],
    warehouseStock: [],
    users: [],
    addresses: [],
    quotes: [],
    orders: [],
    coupons: [],
    couponRedemptions: [],
    blogPosts: [],
    events: [],
    news: [],
    faqs: [],
    videos: [],
    documentPages: [],
    documents: [],
    reviews: [],
    warranties: [],
    about: emptyAboutContent(),
    salesReps: [],
    legalPages: [],
    serviceRequests: [],
    serviceAccounts: [],
    serviceTechnicians: [],
    machineSerials: [],
    spareParts: [],
    schematics: [],
    servicePrices: { operations: [], installations: [], kmPrice: 0 },
    returnRequests: [],
    recordCounters: {},
    settings: structuredClone(defaultSettings),
  };
}
