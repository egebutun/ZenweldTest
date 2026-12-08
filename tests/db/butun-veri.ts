import { asc, desc } from "drizzle-orm";
import { DB_VERSION, type ZenweldDatabase } from "@zenweld/data";
import {
  dealerStockRow,
  readCatalog,
  readContent,
  readCoupons,
  readDealers,
  readMachineSerials,
  readOrders,
  readQuotes,
  readRetailers,
  readReturnRequests,
  readSchematics,
  readServiceAccounts,
  readServicePrices,
  readServiceRequests,
  readSettings,
  readSpareParts,
  readUsers,
  readWarehouseStock,
  readWarranties,
  retailerStockRow,
  reviewRecord,
  stockImportRow,
  type ReadDb,
} from "../../packages/db/src/read";
import * as s from "../../packages/db/src/schema";

/**
 * Butun veritabani, sitenin tarayicida (demo modu) tuttugu sekilde. Yalnizca
 * gidis-donus testleri kullanir (okuma.test, yukleme.test): ornek veri
 * yazilip geri okununca ayni kayitlar donmeli. Site ve panel yalnizca
 * ihtiyac duydugu parcalari okur (packages/db/src/read.ts).
 *
 * Sorgular sirayla calisir: islem (transaction) tek baglantidir.
 */
export async function readWholeDatabase(db: ReadDb): Promise<ZenweldDatabase> {
  const catalog = await readCatalog(db);
  const dealers = await readDealers(db);
  const retailers = await readRetailers(db);
  const dealerStock = await db
    .select()
    .from(s.dealerStock)
    .orderBy(asc(s.dealerStock.dealerId), asc(s.dealerStock.productId), asc(s.dealerStock.variantId));
  const retailerStock = await db
    .select()
    .from(s.retailerStock)
    .orderBy(asc(s.retailerStock.retailerId), asc(s.retailerStock.productId), asc(s.retailerStock.variantId));
  const stockImports = await db.select().from(s.stockImports).orderBy(desc(s.stockImports.createdAt));
  const skuAliases = await db.select().from(s.skuAliases);
  const warehouseStock = await readWarehouseStock(db);
  const settings = await readSettings(db);
  const people = await readUsers(db);
  const service = await readServiceAccounts(db);
  const machineSerials = await readMachineSerials(db);
  const spareParts = await readSpareParts(db);
  const schematics = await readSchematics(db);
  const servicePrices = await readServicePrices(db);
  const quotes = await readQuotes(db);
  const orders = await readOrders(db);
  const returnRequests = await readReturnRequests(db);
  const coupons = await readCoupons(db);
  const serviceRequests = await readServiceRequests(db);
  const warranties = await readWarranties(db);
  const reviews = await db.select().from(s.reviews).orderBy(desc(s.reviews.createdAt));
  const content = await readContent(db);
  const counters = await db.select().from(s.recordCounters);
  return {
    version: DB_VERSION,
    ...catalog,
    dealers,
    retailers,
    dealerStock: dealerStock.map(dealerStockRow),
    retailerStock: retailerStock.map(retailerStockRow),
    stockImports: stockImports.map(stockImportRow),
    skuAliases: skuAliases.map((a) => ({
      sourceId: a.sourceId,
      code: a.code,
      productId: a.productId,
      variantId: a.variantId || undefined,
    })),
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
    serviceRequests,
    warranties,
    reviews: reviews.map(reviewRecord),
    returnRequests,
    recordCounters: Object.fromEntries(counters.map((r) => [r.prefix, r.lastNumber])),
    settings,
  };
}
