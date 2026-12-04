import {
  createSeedDatabase,
  isServiceableProduct,
  normalizeCode,
  productSapCodes,
  publicPos,
  type Dealer,
  type ProductReview,
  type StockRow,
} from "@zenweld/data";
import {
  readCatalog,
  readDealers,
  readProductStock,
  readPublishedReviews,
  readRetailers,
  readSettings,
  readWarehouseStock,
} from "@zenweld/db";
import type { CatalogData, ServerData } from "@zenweld/store";
import { getLayoutContent } from "./content";
import { buildTime, cached, usesDatabase } from "./db";
import { CACHE_TAGS } from "./tags";

/**
 * SITENIN KATALOGU — SUNUCU (KARARLAR K-88)
 *
 * Veritabani modunda (lib/server/db.ts) urunler, kategoriler, gruplar,
 * secenek tanimlari, Zenweld depo stogu ve magaza ayarlari veritabanindan
 * okunur; demo modunda sunucu koddaki ornek veriyi kullanir.
 *
 * Agir ya da sayfaya ozel veri (bayi ve satici stogu, bayiler, yorumlar)
 * her sayfaya gitmez; yalnizca gereken sayfa kendi verisini alir
 * (asagida "Sayfaya ozel veri"). Icerik (blog, yasal metinler...):
 * lib/server/content.ts.
 */

const { katalog: CATALOG_TAG, "depo-stogu": WAREHOUSE_TAG, stok: STOCK_TAG, bayiler: DEALERS_TAG, yorumlar: REVIEWS_TAG } =
  CACHE_TAGS;

/*
 * Katalog, depo stogu ve ayarlar ayri kayitlar olarak saklanir (bugun
 * katalogun tamami ~110 KB; 2 MB sinirina ~1.000 urunde yaklasilir).
 */
const cachedCatalog = cached("urunler", CATALOG_TAG, readCatalog);
const cachedWarehouseStock = cached("depo-stogu", WAREHOUSE_TAG, readWarehouseStock);
const cachedSettings = cached("ayarlar", CATALOG_TAG, readSettings);

/**
 * Veritabani modunda katalog (onbellekli); demo modunda null. Demo modunda
 * onbellek hic kullanilmaz: sayfalar bugunku gibi derlemede bir kez
 * hazirlanir, sonradan yenilenmez.
 */
export async function getDatabaseCatalog(): Promise<CatalogData | null> {
  if (!usesDatabase()) return null;
  const catalog = await cachedCatalog();
  const warehouseStock = await cachedWarehouseStock();
  const settings = await cachedSettings();
  return { ...catalog, warehouseStock, settings };
}

/**
 * Sayfa cercevesinin (site layout'u) tarayiciya verdigi veri. Veritabani
 * modunda katalog ve her sayfada kullanilan icerik (getLayoutContent);
 * sayfaya ozel kayit turleri (bayiler, saticilar, stoklar, yorumlar) bos
 * liste: boylece hicbir sayfa bunlari tarayicidaki eski kopyadan okumaz,
 * gereken sayfa kendi verisini ekler. Demo modunda null.
 *
 * Ziyaretcinin tarayicisina yalnizca sitede gorunen gider: hic
 * yayinlanmamis taslak urunler, yayinda olmayan urunlerin depo stogu ve
 * POS'un magaza numarasi, adi ve komisyonlari gitmez (sunucu bunlari tam
 * katalogdan, getDatabaseCatalog ile okur). Satistan kalkmis eski
 * makineler gider: garanti kaydi ve servis talebi formlarinda secilir
 * (KARARLAR K-169); vitrinde, sepette ve aramada yalnizca yayindakiler.
 */
export async function getLayoutData(): Promise<ServerData | null> {
  const catalog = await getDatabaseCatalog();
  if (!catalog) return null;
  const products = catalog.products.filter(isServiceableProduct);
  const codes = new Set(products.filter((p) => p.active).flatMap((p) => productSapCodes(p)));
  return {
    ...catalog,
    products,
    warehouseStock: catalog.warehouseStock.filter((row) => codes.has(normalizeCode(row.sapItemCode))),
    settings: { ...catalog.settings, shop: { ...catalog.settings.shop, pos: catalog.settings.shop.pos.map(publicPos) } },
    dealers: [],
    retailers: [],
    dealerStock: [],
    retailerStock: [],
    reviews: [],
    ...(await getLayoutContent()),
  };
}

let demo: CatalogData | undefined;

/** Demo modunda sunucunun bildigi katalog: koddaki ornek veri (derleme anina gore). */
function demoCatalog(): CatalogData {
  if (!demo) {
    const seed = createSeedDatabase(buildTime());
    demo = {
      products: seed.products,
      categories: seed.categories,
      categoryGroups: seed.categoryGroups,
      optionDefinitions: seed.optionDefinitions,
      warehouseStock: seed.warehouseStock,
      settings: seed.settings,
    };
  }
  return demo;
}

/**
 * Sunucuda uretilen sayfa bilgileri (baslik, yapisal veri, site haritasi,
 * onceden hazirlanan sayfalar) icin katalog: veritabani ya da ornek veri.
 */
export async function getServerCatalog(): Promise<CatalogData> {
  return (await getDatabaseCatalog()) ?? demoCatalog();
}

/* ------------------------------------------------------------------ */
/* Sayfaya ozel veri (Asama 3.4)                                       */
/* ------------------------------------------------------------------ */

/*
 * Yalnizca gereken sayfaya giden kayitlar. Her biri demo modunda null
 * doner (sayfa tarayicidaki veriyle calisir). Pasif bayi ve saticilar
 * siteye gitmez.
 */
/** Bayinin vergi numarasi sitede gosterilmez; tarayiciya da gonderilmez. */
function withoutTaxNumber(dealer: Dealer): Dealer {
  const copy = { ...dealer };
  delete copy.taxNumber;
  return copy;
}

/** Yorumu yazan uyenin kimligi tarayiciya gonderilmez. */
function withoutUser(review: ProductReview): ProductReview {
  const copy = { ...review };
  delete copy.userId;
  return copy;
}

const cachedDealers = cached("bayiler", DEALERS_TAG, async (db) =>
  (await readDealers(db)).filter((d) => d.active).map(withoutTaxNumber),
);
const cachedRetailers = cached("saticilar", DEALERS_TAG, async (db) =>
  (await readRetailers(db)).filter((r) => r.active),
);
const cachedProductStock = cached("urun-stogu", STOCK_TAG, readProductStock);
const cachedProductReviews = cached("urun-yorumlari", REVIEWS_TAG, async (db, productId: string) =>
  (await readPublishedReviews(db, { productId })).map(withoutUser),
);
const cachedFeaturedReviews = cached("one-cikan-yorumlar", REVIEWS_TAG, async (db) =>
  (await readPublishedReviews(db, { featured: true })).map(withoutUser),
);

/** Saticinin fiyati sitede gosterilmez; tarayiciya da gonderilmez. */
function withoutPrice<T extends StockRow>(row: T): T {
  const copy = { ...row };
  delete copy.price;
  return copy;
}

/**
 * Urun sayfasi: o urunun bayi ve online satici stogu (stoktaki satirlar),
 * bayiler ("Stoktaki bayileri gor" penceresi), online saticilar ve
 * urunun yayindaki yorumlari.
 */
export async function getProductPageData(productId: string): Promise<ServerData | null> {
  if (!usesDatabase()) return null;
  const stock = await cachedProductStock(productId);
  return {
    dealers: await cachedDealers(),
    retailers: await cachedRetailers(),
    dealerStock: stock.dealerStock.map(withoutPrice),
    retailerStock: stock.retailerStock.map(withoutPrice),
    reviews: await cachedProductReviews(productId),
  };
}

/**
 * Bayi Bul sayfasi: bayiler. Urun adresleri (slug) verilirse o urunlerin
 * bayi stogu da (Force sayfasi: haritanin yaninda dort makinenin Bayi Bul'u;
 * urun sayfasindaki stok okumasiyla ayni, satici fiyati gonderilmez).
 */
export async function getDealerPageData(stockOf: readonly string[] = []): Promise<ServerData | null> {
  if (!usesDatabase()) return null;
  const dealers = await cachedDealers();
  if (stockOf.length === 0) return { dealers };
  const { products } = await cachedCatalog();
  const ids = products.filter((p) => stockOf.includes(p.slug)).map((p) => p.id);
  const stocks = await Promise.all(ids.map((id) => cachedProductStock(id)));
  return { dealers, dealerStock: stocks.flatMap((st) => st.dealerStock).map(withoutPrice) };
}

/** Anasayfa: bayi bulucu icin bayiler ve kayan seritteki one cikan yorumlar. */
export async function getHomePageData(): Promise<ServerData | null> {
  if (!usesDatabase()) return null;
  return { dealers: await cachedDealers(), reviews: await cachedFeaturedReviews() };
}
