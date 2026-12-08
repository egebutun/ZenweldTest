import type { DealerStock, Product, RetailerStock, StockImport, StockRow, ZenweldDatabase } from "../types";
import { products } from "./products.seed";
import { retailers } from "./retailers.seed";
import { dealers } from "./dealers.seed";

/**
 * ORNEK STOK LISTELERI
 *
 * Her durumdan bir ornek (sahibinin karari): dort bayi (online magazasi
 * olan iki Force bayisi, Force bayisi olmayan ve dosyasinda iki kod
 * taninmayan bayi, bilerek 5 gun eski birakilan ve online magazasi olmayan
 * Force bayisi) ve kendi listesi
 * olan iki online satici (biri guncel, biri 5 gun eski). Diger bayilerin
 * listesi yoktur. Sanki son gunlerde stok dosyasi yuklenmis gibi adet ve
 * fiyatlar uretilir. Tarihler veritabaninin tarayicida kuruldugu ana gore
 * hesaplanir (aksi halde 3 gunluk sinir yuzunden stok hemen gizlenirdi).
 * Eski birakilan kaynaklarda panelde "guncellenmedi" uyarisi ve sitede
 * gizlenme boyle gorulur.
 *
 * Online magazasi olan bayilerin (Dealer.retailerId) dosyasinda urun
 * linkleri de vardir; bu magazalarin ayrica satici listesi yoktur.
 *
 * Demo modunda tarayicidaki kayit sonraki ziyaretlerde de kullanilir;
 * panelde dokunulmamis ornek kaynaklarin tarihleri her yuklemede bugune
 * kaydirilir (refreshSampleStockDates; kod incelemesi 9.2).
 *
 * Gercek kullanimda stok panelden (/yonetim/stok) dosya ile yuklenir.
 */

const DAY = 86_400_000;

/** Deterministik "rastgele": iki metinden sabit sayi uretir. */
function hash(a: string, b: string): number {
  let h = 7;
  const s = a + "|" + b;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

const iso = (ms: number) => new Date(ms).toISOString();

/** KDV dahil fiyat; kaynaga gore %4 alti ile %4 ustu arasi */
const samplePrice = (product: Product, h: number) =>
  Math.round((product.priceExVat * (1 + product.vatRate / 100) * (0.96 + (h % 9) / 100)) / 10) * 10;

/** Urunun (secenekli urunde varyantin) saticinin sitesindeki ornek sayfasi */
const productUrl = (websiteUrl: string, product: Product, variantId?: string) =>
  `${websiteUrl.replace(/\/$/, "")}/urun/${product.slug}${variantId ? `-${variantId}` : ""}`;

/** Ornek stok yuklemesinin kimligi: "si-ornek-<kaynak>"; panelde yapilan islemlerin kimligi farklidir. */
const SAMPLE_IMPORT_PREFIX = "si-ornek-";

/** Ornek stok listesi olan bayiler (online magazasi olan bayinin listesinde urun linkleri de var). */
const SAMPLE_DEALERS = ["d-ostim-kaynak", "d-basak-hirdavat", "d-anadolu-kaynak", "d-siteler-teknik"];

/** Kendi listesi olan online saticilardan ikisi (online magazasi bir bayiye bagli olanlarin listesi bayide). */
const SAMPLE_RETAILERS = ["r-kaynakmakinem", "r-kaynakekipmanlari"];

/** Dosyasinda iki kod taninmayan bayi (gecmiste "2 satır uygulanmadı"). */
const UNMATCHED_DEALER = "d-anadolu-kaynak";

/** Bilerek 5 gun eski birakilan bayi ve satici (panelde "guncellenmedi" uyarisi boyle gorulur). */
const staleSources = (): Record<StockImport["sourceType"], string> => ({ dealer: "d-siteler-teknik", retailer: "r-kaynakmakinem" });

/** Kaynagin son yukleme zamani: 0-1 gun once, eski birakilanlar 5 gun once */
const sampleUploadedAt = (sourceId: string, stale: boolean, nowMs: number) =>
  nowMs - (stale ? 5 * DAY : (hash(sourceId, "t") % 30) * 3_600_000) - 60_000;

export function createSampleStock(nowMs: number = Date.now()): {
  dealerStock: DealerStock[];
  retailerStock: RetailerStock[];
  stockImports: StockImport[];
} {
  const dealerStock: DealerStock[] = [];
  const retailerStock: RetailerStock[] = [];
  const stockImports: StockImport[] = [];
  const stale = staleSources();
  const uploadedAt = (sourceId: string, isStale: boolean) => sampleUploadedAt(sourceId, isStale, nowMs);

  const record = (sourceType: StockImport["sourceType"], sourceId: string, at: number, rows: StockRow[]) => {
    const unmatched = sourceId === UNMATCHED_DEALER ? 2 : 0;
    stockImports.push({
      id: `${SAMPLE_IMPORT_PREFIX}${sourceId}`,
      sourceType,
      sourceId,
      kind: "file",
      fileName: `${sourceId}-stok.csv`,
      createdAt: iso(at),
      createdBy: "Zenweld Yönetici",
      summary: {
        rows: rows.length + unmatched,
        matched: rows.length,
        unmatched,
        invalid: 0,
        added: rows.filter((r) => r.quantity > 0).length,
        changed: 0,
        zeroed: 0,
      },
    });
  };

  // Online saticilar: urun (secenekli urunde secenek) bazinda adet, fiyat ve urun linki
  retailers.filter((r) => SAMPLE_RETAILERS.includes(r.id)).forEach((retailer) => {
    const at = uploadedAt(retailer.id, retailer.id === stale.retailer);
    const rows: RetailerStock[] = [];
    products.forEach((product) => {
      const options = product.options?.variants ?? [undefined];
      options.forEach((option, index) => {
        const h = hash(`${product.id}${option ? `-${option.id}` : ""}`, retailer.id);
        if (h % 100 >= 92) return; // satici bu urunu hic satmiyor
        const inStock = h % 100 < 55 - index * 12;
        rows.push({
          retailerId: retailer.id,
          productId: product.id,
          variantId: option?.id,
          sku: option?.sku ?? product.sku,
          quantity: inStock ? (h % 17) + 1 : 0,
          price: samplePrice(product, h),
          url: productUrl(retailer.websiteUrl, product, option?.id),
          updatedAt: iso(at),
        });
      });
    });
    retailerStock.push(...rows);
    record("retailer", retailer.id, at, rows);
  });

  // Fiziksel bayiler: secenekli urunlerde secenek bazinda (3 m torc var, 5 m yok olabilir)
  dealers.filter((d) => SAMPLE_DEALERS.includes(d.id)).forEach((dealer) => {
    const at = uploadedAt(dealer.id, dealer.id === stale.dealer);
    const store = retailers.find((r) => r.id === dealer.retailerId);
    const rows: DealerStock[] = [];
    products.forEach((product) => {
      const options = product.options?.variants ?? [undefined];
      options.forEach((option, index) => {
        const h = hash(dealer.id, `${product.id}${option ? `-${option.id}` : ""}`);
        if (h % 100 >= 85) return; // bayi bu urunu hic tutmuyor
        // Uzun secenekler daha az bayide bulunur.
        const inStock = h % 100 < 62 - index * 14;
        rows.push({
          dealerId: dealer.id,
          productId: product.id,
          variantId: option?.id,
          sku: option?.sku ?? product.sku,
          quantity: inStock ? (h % 9) + 1 : 0,
          price: samplePrice(product, h),
          // Online magazasi olan bayi: urunlerin cogu sitesinde de satiliyor.
          url: store && h % 10 !== 0 ? productUrl(store.websiteUrl, product, option?.id) : undefined,
          updatedAt: iso(at),
        });
      });
    });
    dealerStock.push(...rows);
    record("dealer", dealer.id, at, rows);
  });

  return { dealerStock, retailerStock, stockImports };
}

type StockData = Pick<ZenweldDatabase, "dealerStock" | "retailerStock" | "stockImports">;

/**
 * ORNEK STOGUN TARIHLERI BUGUNE KAYAR (demo modu; kod incelemesi 9.2)
 *
 * Tarayicidaki kayit, veri surumu (DB_VERSION) degismedikce sonraki
 * ziyaretlerde de kullanilir. Ornek stogun tarihleri kaydin kuruldugu ana
 * gore oldugu icin siteyi bir kez acan ziyaretci 3 gun sonra (K-28) hicbir
 * urunde bayi ve satici stogu goremezdi.
 *
 * Panelde dokunulmamis ornek kaynaklarin (gecmisinde yalnizca ornek yukleme
 * olan bayi ve satici) yukleme ani ve satir tarihleri, kaydin bugun
 * kurulmus olsaydi alacagi tarihe getirilir: bilerek 5 gun eski birakilan
 * kaynak yine 5 gun eskidir. Panelden dosya yuklenmis, elle degistirilmis
 * ya da geri alinmis kaynaklara dokunulmaz. Tarih yalnizca ileri gider.
 *
 * Saf fonksiyon: degisen bir sey yoksa ayni nesneyi, varsa yeni bir kopya
 * dondurur (verilen kaydi degistirmez). Beklenmeyen sekildeki kayda
 * dokunmaz (hata verip ziyaretcinin panel degisikliklerini sildirmesin).
 */
export function refreshSampleStockDates<T extends StockData>(db: T, nowMs: number): T {
  if (![db.stockImports, db.dealerStock, db.retailerStock].every(Array.isArray)) return db;
  const stale = staleSources();
  const sourceKey = (type: StockImport["sourceType"], id: string) => `${type}:${id}`;
  // Kaynak basina gecmis kaydi sayisi: ornek yuklemeden sonra panelde islem yapilmissa 1'den fazla.
  const history = new Map<string, number>();
  db.stockImports.forEach((i) => {
    const key = sourceKey(i.sourceType, i.sourceId);
    history.set(key, (history.get(key) ?? 0) + 1);
  });

  const moved = new Map<string, { from: string; to: string }>();
  db.stockImports.forEach((i) => {
    const key = sourceKey(i.sourceType, i.sourceId);
    if (i.id !== `${SAMPLE_IMPORT_PREFIX}${i.sourceId}` || history.get(key) !== 1) return;
    const to = iso(sampleUploadedAt(i.sourceId, stale[i.sourceType] === i.sourceId, nowMs));
    if (Date.parse(to) > Date.parse(i.createdAt)) moved.set(key, { from: i.createdAt, to });
  });
  if (!moved.size) return db;

  const shift = <R extends StockRow>(rows: R[], type: StockImport["sourceType"], idOf: (row: R) => string): R[] =>
    rows.map((row) => {
      const move = moved.get(sourceKey(type, idOf(row)));
      return move && row.updatedAt === move.from ? { ...row, updatedAt: move.to } : row;
    });
  return {
    ...db,
    stockImports: db.stockImports.map((i) => {
      const move = moved.get(sourceKey(i.sourceType, i.sourceId));
      return move ? { ...i, createdAt: move.to } : i;
    }),
    dealerStock: shift(db.dealerStock, "dealer", (row) => row.dealerId),
    retailerStock: shift(db.retailerStock, "retailer", (row) => row.retailerId),
  };
}
