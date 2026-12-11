import { defaultSettings } from "./seed/settings.seed";
import type {
  OptionDefinition,
  Product,
  Retailer,
  SkuAlias,
  StockImport,
  StockImportSummary,
  StockRow,
  StockSettings,
  StockSourceType,
  ZenweldDatabase,
} from "./types";
import { simplifyCell } from "./csv";
import { productOptionsView } from "./variants";
import { newestFirst } from "@zenweld/utils";

/**
 * STOK DOSYASI — OKUMA, ESLESTIRME, FARK
 *
 * Bayilerden ve online saticilardan gelen gunluk stok listesinin isleme
 * adimlari. Hepsi saf fonksiyondur (tarayiciya ya da veritabanina bagli
 * degil); backend kuruldugunda sunucuda aynen kullanilabilir:
 *
 *   1. readStockSheet()   tablo (satir x hucre) -> ham satirlar + hatalar
 *   2. matchStockRows()   kod -> urun/secenek (SKU, secenek SKU'su, eslestirme tablosu)
 *   3. diffStock()        mevcut stok <-> dosya: giren, degisen, cikan
 *
 * Her dosya o kaynagin TAM listesidir: dosyada olmayan urun stoktan cikar.
 */

/* ------------------------------------------------------------------ */
/* Yardimcilar                                                         */
/* ------------------------------------------------------------------ */

/** Kod karsilastirmasi: bosluklar atilir, buyuk harf (Turkce i/I donusumu yapilmaz). */
export const normalizeCode = (code: string) => code.replace(/\s+/g, "").toUpperCase();

/** Ayni urun/secenek satirini tanimlayan anahtar */
export const stockKey = (row: { productId: string; variantId?: string }) =>
  `${row.productId}|${row.variantId ?? ""}`;

/** Kayit sitede gosterilecek kadar yeni mi? staleDays 0 ise sinir yok. */
function isStockFresh(updatedAt: string, staleDays: number, now: number = Date.now()): boolean {
  if (!staleDays) return true;
  return now - new Date(updatedAt).getTime() <= staleDays * 86_400_000;
}

/** Bir bayinin ya da saticinin stok listesinin ozeti (panelde Stok Matrisi listesi). */
export interface StockSourceSummary {
  type: StockSourceType;
  id: string;
  /** Satir sayisi */
  rows: number;
  /** Adedi 0'dan buyuk satir */
  inStock: number;
  /** En son guncellenen satirin ani */
  lastUpdate?: string;
}

/** Kaynagin durumu: sitede gorunur mu (son guncelleme sinir icinde) ve kac gundur guncellenmedi. */
export function stockSourceStatus(summary: Pick<StockSourceSummary, "rows" | "inStock" | "lastUpdate">, staleDays: number, now: number) {
  const { rows, inStock, lastUpdate } = summary;
  return {
    rows,
    inStock,
    lastUpdate,
    fresh: lastUpdate ? isStockFresh(lastUpdate, staleDays, now) : false,
    ageDays: lastUpdate ? Math.floor((now - new Date(lastUpdate).getTime()) / 86_400_000) : undefined,
  };
}

/** Sitede "stokta" sayilir mi: adet > 0 ve guncel. */
export const isInStock = (row: StockRow, staleDays: number, now?: number) =>
  row.quantity > 0 && isStockFresh(row.updatedAt, staleDays, now);

/* ------------------------------------------------------------------ */
/* Online saticilarda stok (urun sayfasindaki kartlar, panel ozeti)    */
/* ------------------------------------------------------------------ */

/** Stok ayari: kaydedilmeyen alanlar varsayilandir. */
export function stockSettingsOf(data: Pick<ZenweldDatabase, "settings">): StockSettings {
  return { ...defaultSettings.stock, ...(data.settings?.stock ?? {}) };
}

/** Online saticisi bir bayiye bagli mi (stogu bayinin dosyasindan gelir) */
export const isDealerStore = (retailerId: string, data: Pick<ZenweldDatabase, "dealers">) =>
  data.dealers.some((d) => d.retailerId === retailerId);

export interface RetailerInStock {
  retailer: Retailer;
  stock: StockRow;
}

type OnlineStockData = Pick<ZenweldDatabase, "retailers" | "dealers" | "retailerStock" | "dealerStock" | "settings">;

/**
 * Sitede gosterilen online satici satirlari: aktif satici, adet > 0, guncel,
 * linki olan. Saticinin kendi listesinden ya da online magazasi olan
 * bayinin listesinden gelir.
 */
export function onlineStock(
  data: OnlineStockData,
  now: number,
  filter: { productId?: string; retailerId?: string } = {},
): RetailerInStock[] {
  const { staleDays } = stockSettingsOf(data);
  const visible = (row: StockRow) =>
    (!filter.productId || row.productId === filter.productId) && Boolean(row.url) && isInStock(row, staleDays, now);
  const activeRetailer = (id?: string) => data.retailers.find((r) => r.id === id && r.active);

  const result: RetailerInStock[] = [];
  data.retailerStock.forEach((row) => {
    if (!visible(row) || isDealerStore(row.retailerId, data)) return;
    const retailer = activeRetailer(row.retailerId);
    if (retailer) result.push({ retailer, stock: row });
  });
  data.dealers
    .filter((d) => d.active && d.retailerId)
    .forEach((dealer) => {
      const retailer = activeRetailer(dealer.retailerId);
      if (!retailer) return;
      data.dealerStock.forEach((row) => {
        if (row.dealerId === dealer.id && visible(row)) result.push({ retailer, stock: row });
      });
    });
  return filter.retailerId ? result.filter((r) => r.retailer.id === filter.retailerId) : result;
}

/** Hicbir online saticida stokta (adet > 0, guncel, linkli) gorunmeyen aktif urunler. */
export function productsWithoutOnlineStock(data: OnlineStockData & Pick<ZenweldDatabase, "products">, now: number): Product[] {
  const inStock = new Set(onlineStock(data, now).map((r) => r.stock.productId));
  return data.products.filter((p) => p.active && !inStock.has(p.id));
}

/**
 * Turkce ve Ingilizce sayi bicimleri: "12", "1.234", "1.234,50", "12,5",
 * "12.5", "₺ 1.250", "1.250 TL", "1.250 TRY". Para birimi ve bosluklar atilir; geriye
 * yalnizca rakam, nokta, virgul ve bastaki eksi kalmali. Excel'in tarih
 * bicimli hucresi, "1E3", "12 adet" gibi degerler okunamaz (null; kod
 * incelemesi 7.10). 0 ile (ya da ayiracla) baslayan sayida binlik ayiraci
 * olmaz: "0.500" ve ".500" 0,5'tir; "0.500.000" ve "0.500,25" okunamaz.
 */
export function parseNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  let s = value.replace(/\s|₺|TRY|TL/gi, "");
  if (!/^-?[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
  // Binlik ayiracindan once 0 olmayan bir rakam gelir.
  const canGroup = /^-?[1-9]/.test(s);
  const lastDot = s.lastIndexOf(".");
  const lastComma = s.lastIndexOf(",");
  if (lastDot >= 0 && lastComma >= 0) {
    // Hangisi sondaysa ondalik ayiracidir, oteki binlik.
    if (!canGroup) return null;
    s = lastComma > lastDot ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (lastComma >= 0) {
    s = s.replace(",", ".");
  } else if (lastDot >= 0) {
    // "1.234" binlik; "12.5" ve "0.500" ondalik
    const decimals = s.length - lastDot - 1;
    if (canGroup && (decimals === 3 || s.split(".").length > 2)) s = s.replace(/\./g, "");
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const asText = (value: unknown) =>
  value == null ? "" : value instanceof Date ? value.toISOString() : String(value).trim();


/* ------------------------------------------------------------------ */
/* 1. Dosyayi okuma                                                    */
/* ------------------------------------------------------------------ */

/** Taninan sutun basliklari (sadelestirilmis hali). */
const HEADERS = {
  code: ["sku", "urun kodu", "stok kodu", "kod", "urun kod", "malzeme kodu", "model kodu", "code", "product code"],
  quantity: ["adet", "stok", "stok adedi", "miktar", "mevcut", "stok miktari", "quantity", "qty", "stock"],
  price: ["fiyat", "satis fiyati", "fiyat tl", "kdv dahil fiyat", "price"],
  url: ["link", "url", "urun linki", "urun adresi", "adres", "baglanti", "urun url"],
};

export interface StockColumns {
  /** Basligin bulundugu satir (0'dan) */
  headerRow: number;
  code: number;
  quantity: number;
  price?: number;
  url?: number;
}

/**
 * Sutun numarasinin (0'dan) Excel'deki harfi: 0 -> A, 25 -> Z, 26 -> AA,
 * 27 -> AB. Stok onizlemesinde hangi sutunun okundugunu gosterir.
 */
export function columnLetter(index: number): string {
  let letters = "";
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    letters = String.fromCharCode(65 + ((n - 1) % 26)) + letters;
  }
  return letters;
}

/**
 * Ilk 10 satirda basligi arar. Bulunamazsa null: sutun sirasi tahmin
 * edilmez (sablonda 2. sutun urun adi; tahmin adet yerine adi okurdu).
 */
function detectStockColumns(rows: unknown[][]): StockColumns | null {
  for (const [r, row] of rows.slice(0, 10).entries()) {
    const cells = row.map((c) => simplifyCell(asText(c)));
    const find = (names: string[]) => cells.findIndex((c) => names.includes(c));
    const code = find(HEADERS.code);
    const quantity = find(HEADERS.quantity);
    if (code >= 0 && quantity >= 0) {
      const price = find(HEADERS.price);
      const url = find(HEADERS.url);
      return { headerRow: r, code, quantity, price: price >= 0 ? price : undefined, url: url >= 0 ? url : undefined };
    }
  }
  return null;
}

interface StockFileRow {
  /** Dosyadaki satir numarasi (1'den, Excel'deki gibi) */
  line: number;
  code: string;
  quantity: number;
  price?: number;
  url?: string;
  /** Satir kullanilamaz (kod bos, adet okunamadi ...) */
  error?: string;
  /** Satir kullanildi ama dikkat (eksi adet 0 sayildi ...) */
  warning?: string;
}

interface StockSheet {
  /** Baslik satiri bulunamadiysa null; satir okunmaz, dosya uygulanamaz. */
  columns: StockColumns | null;
  rows: StockFileRow[];
}

/** Stok adedinin en buyuk degeri (dosyada ve elle duzeltmede). */
export const STOCK_QUANTITY_MAX = 1_000_000;

/**
 * Okunan tabloyu satirlara cevirir. Link sutunu yalnizca withUrl ise okunur
 * (online saticilar ve online magazasi olan bayiler).
 */
export function readStockSheet(table: unknown[][], options: { withUrl: boolean }): StockSheet {
  const columns = detectStockColumns(table);
  const rows: StockFileRow[] = [];
  if (!columns) return { columns, rows };
  table.forEach((cells, index) => {
    if (index <= columns.headerRow) return;
    if (cells.every((c) => asText(c) === "")) return;
    const line = index + 1;
    const code = asText(cells[columns.code]);
    const rawQty = cells[columns.quantity];
    const qty = parseNumber(rawQty);
    const row: StockFileRow = { line, code, quantity: 0 };

    if (!code) row.error = "Ürün kodu boş";
    else if (qty === null) row.error = `Adet okunamadı (${asText(rawQty) || "boş"})`;
    else if (!Number.isInteger(qty)) row.error = `Adet tam sayı olmalı (${asText(rawQty)})`;
    else if (qty > STOCK_QUANTITY_MAX) row.error = `Adet çok büyük (${asText(rawQty)}; en fazla ${STOCK_QUANTITY_MAX.toLocaleString("tr-TR")})`;
    else if (qty < 0) {
      row.warning = `Eksi adet (${qty}) 0 sayıldı`;
    } else row.quantity = qty;

    if (columns.price !== undefined) {
      const price = parseNumber(cells[columns.price]);
      // Para kolonunun siniri (MAX_PRICE); eksi ya da okunamayan fiyat alinmaz.
      if (price !== null && price >= 0 && price < 1e10) row.price = price;
    }
    if (options.withUrl && columns.url !== undefined) {
      const url = asText(cells[columns.url]);
      if (url) {
        if (/^https?:\/\//i.test(url)) row.url = url;
        else row.warning = [row.warning, "Link http(s):// ile başlamıyor, alınmadı"].filter(Boolean).join(" · ");
      }
    }
    rows.push(row);
  });
  return { columns, rows };
}

/* ------------------------------------------------------------------ */
/* 2. Eslestirme                                                       */
/* ------------------------------------------------------------------ */

interface StockMatch {
  productId: string;
  variantId?: string;
  /** Eslestirme tablosundan mi bulundu */
  viaAlias?: boolean;
}

/** Kod -> urun/secenek sozlugu: urun SKU'lari, secenek SKU'lari, kaynaga ozel eslestirmeler. */
export function buildCodeIndex(products: Product[], aliases: SkuAlias[], sourceId: string) {
  const index = new Map<string, StockMatch>();
  products.forEach((p) => {
    index.set(normalizeCode(p.sku), { productId: p.id });
    p.options?.variants.forEach((v) => {
      if (v.sku) index.set(normalizeCode(v.sku), { productId: p.id, variantId: v.id });
    });
  });
  aliases
    .filter((a) => a.sourceId === sourceId)
    .forEach((a) => index.set(normalizeCode(a.code), { productId: a.productId, variantId: a.variantId, viaAlias: true }));
  return index;
}

interface MatchedStockRow extends StockFileRow {
  match?: StockMatch;
  /** Ayni urun dosyada birden fazla kez geciyorsa ilk satirlar devre disi kalir */
  duplicateOf?: number;
}

export interface MatchedStockFile {
  rows: MatchedStockRow[];
  /** Uygulanacak stok satirlari (dosyanin son hali) */
  incoming: StockRow[];
  unmatched: MatchedStockRow[];
  invalid: MatchedStockRow[];
  duplicates: MatchedStockRow[];
}

export function matchStockRows(
  sheet: StockSheet,
  ctx: {
    sourceId: string;
    products: Product[];
    aliases: SkuAlias[];
    at: string;
  },
): MatchedStockFile {
  const index = buildCodeIndex(ctx.products, ctx.aliases, ctx.sourceId);
  const rows: MatchedStockRow[] = sheet.rows.map((r) =>
    r.error ? { ...r } : { ...r, match: index.get(normalizeCode(r.code)) },
  );

  // Ayni urun birden fazla satirdaysa son satir gecerlidir.
  const lastLine = new Map<string, number>();
  rows.forEach((r) => r.match && lastLine.set(stockKey(r.match), r.line));
  rows.forEach((r) => {
    if (!r.match) return;
    const last = lastLine.get(stockKey(r.match))!;
    if (last !== r.line) r.duplicateOf = last;
  });

  const incoming: StockRow[] = rows
    .filter((r) => r.match && !r.duplicateOf)
    .map((r) => ({
      productId: r.match!.productId,
      variantId: r.match!.variantId,
      sku: r.code,
      quantity: r.quantity,
      price: r.price,
      url: r.url,
      updatedAt: ctx.at,
    }));

  return {
    rows,
    incoming,
    unmatched: rows.filter((r) => !r.error && !r.match),
    invalid: rows.filter((r) => r.error),
    duplicates: rows.filter((r) => r.duplicateOf),
  };
}

/* ------------------------------------------------------------------ */
/* 3. Fark                                                             */
/* ------------------------------------------------------------------ */

export interface StockChange {
  key: string;
  productId: string;
  variantId?: string;
  before?: StockRow;
  after?: StockRow;
}

interface StockDiff {
  /** 0 -> adet (ya da yeni satir) */
  added: StockChange[];
  /** Adet, fiyat ya da link degisti (stokta kalmaya devam) */
  changed: StockChange[];
  /** Adet -> 0 ya da dosyada yok */
  zeroed: StockChange[];
  unchanged: number;
}

/** Tam liste mantigi: incoming, kaynagin yeni stogunun tamamidir. */
export function diffStock(current: StockRow[], incoming: StockRow[]): StockDiff {
  const before = new Map(current.map((l) => [stockKey(l), l]));
  const after = new Map(incoming.map((l) => [stockKey(l), l]));
  const diff: StockDiff = { added: [], changed: [], zeroed: [], unchanged: 0 };

  after.forEach((a, key) => {
    const b = before.get(key);
    const change = { key, productId: a.productId, variantId: a.variantId, before: b, after: a };
    const wasIn = (b?.quantity ?? 0) > 0;
    const isIn = a.quantity > 0;
    if (!wasIn && isIn) diff.added.push(change);
    else if (wasIn && !isIn) diff.zeroed.push(change);
    else if (b && (b.quantity !== a.quantity || b.price !== a.price || b.url !== a.url)) diff.changed.push(change);
    else diff.unchanged += 1;
  });
  before.forEach((b, key) => {
    if (!after.has(key) && b.quantity > 0) {
      diff.zeroed.push({ key, productId: b.productId, variantId: b.variantId, before: b });
    }
  });
  return diff;
}

export function summarizeImport(file: MatchedStockFile, diff: StockDiff): StockImportSummary {
  return {
    rows: file.rows.length,
    matched: file.incoming.length,
    unmatched: file.unmatched.length,
    invalid: file.invalid.length,
    added: diff.added.length,
    changed: diff.changed.length,
    zeroed: diff.zeroed.length,
  };
}

/**
 * Dosya oncekinden cok kisaysa (yarim gonderilmis olabilir) uyari.
 * Onceki listede en az 10 stoklu urun varken yeni dosya bunun yarisindan
 * azini iceriyorsa true.
 */
export function looksTruncated(current: StockRow[], incoming: StockRow[]): boolean {
  const prev = current.filter((l) => l.quantity > 0).length;
  return prev >= 10 && incoming.length < prev / 2;
}

/** Elle duzeltme: okunamayan adet ya da fiyat kaydedilmez, onceki deger geri gelir (kod incelemesi 7.9). */
export const STOCK_QUANTITY_INVALID = `Adet 0 ile ${STOCK_QUANTITY_MAX.toLocaleString("tr-TR")} arasında tam sayı olmalı; önceki değer geri geldi.`;
export const STOCK_PRICE_INVALID = "Fiyat okunamadı (ör. 1.250 ya da 1.250,50 yazın); önceki değer geri geldi.";

/** Uygulanamayan dosya: baslik satiri yok. */
export const STOCK_FILE_NO_HEADER =
  'Dosyada başlık satırı bulunamadı; uygulanamaz. İlk satırlardan birinde "Kod" (veya SKU) ve "Adet" başlıkları olmalı. Şablon İndir ile alınan dosyadaki başlık satırını silmeyin.';
/** Uygulanamayan dosya: eslesen urun yok. */
export const STOCK_FILE_NO_MATCH = "Dosyada eşleşen ürün yok; uygulanamaz. Sütun başlıklarını ve kodları kontrol edin.";
/** Yarim gonderilmis olabilecek dosya onaysiz uygulanmaz (looksTruncated). */
export const STOCK_FILE_TRUNCATED =
  'Bu dosya öncekinden çok daha kısa; yarım gönderilmiş olabilir. "Dosyanın tam liste olduğunu kontrol ettim" işaretlenmeden uygulanmaz.';

/**
 * Kaynagin stok listesinin o anki hali (onizleme ile uygulama arasinda
 * degisti mi): son islem kaydi, satir sayisi ve en son guncellenen satir.
 * Panel ekrani ve sunucu ayni fonksiyonla hesaplar.
 */
export function stockVersion(rows: Pick<StockRow, "updatedAt">[], history: Pick<StockImport, "id" | "createdAt">[]): string {
  const last = [...history].sort((a, b) => newestFirst(a.createdAt, b.createdAt) || b.id.localeCompare(a.id))[0];
  const latest = rows.map((r) => r.updatedAt).sort().pop() ?? "";
  return `${last?.id ?? ""}|${rows.length}|${latest}`;
}

/* ------------------------------------------------------------------ */
/* Sablon                                                              */
/* ------------------------------------------------------------------ */

/**
 * Bayiye gonderilecek sablon: bizim SKU'larimiz, urun adi ve kaynagin
 * mevcut adet ve fiyatlari (withUrl ise linkleri). Secenekli urunlerde her
 * secenek ayri satirdir; kaynakta urunun ana koduyla girilmis satir varsa o
 * da ana kodla ayri bir satirdir.
 */
export function stockTemplateRows(
  products: Product[],
  current: StockRow[],
  options: { withUrl: boolean; definitions: OptionDefinition[] },
): string[][] {
  const byKey = new Map(current.map((l) => [stockKey(l), l]));
  const header = ["SKU", "Ürün Adı", "Adet", "Fiyat", ...(options.withUrl ? ["Link"] : [])];
  const rows: string[][] = [header];
  products.forEach((p) => {
    const variants = productOptionsView(p, options.definitions)?.variants;
    const productLine = { sku: p.sku, name: p.name, variantId: undefined };
    // Urunun ana koduyla girilmis adet (butun secenekler icin gecerli) tek
    // satirdir; seceneklere ayrica yazilmaz, yoksa sablon geri yuklenince
    // adet secenek sayisi kadar katlanirdi (kod incelemesi 7.11).
    const lines = variants?.length
      ? [
          ...(byKey.has(stockKey({ productId: p.id })) ? [productLine] : []),
          ...variants.map((v) => ({ sku: v.sku, name: `${p.name} (${v.label})`, variantId: v.id as string | undefined })),
        ]
      : [productLine];
    lines.forEach((l) => {
      const level = byKey.get(stockKey({ productId: p.id, variantId: l.variantId }));
      const row = [l.sku, l.name, String(level?.quantity ?? 0), level?.price != null ? String(level.price) : ""];
      if (options.withUrl) row.push(level?.url ?? "");
      rows.push(row);
    });
  });
  return rows;
}
