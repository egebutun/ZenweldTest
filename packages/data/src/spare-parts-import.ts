import { isValidPrice, parsePrice } from "./service-prices";
import type { Product, SparePart } from "./types";

/**
 * YEDEK PARCA LISTESINI EXCEL'LE YUKLEME (teknik servis 4. asama;
 * KARARLAR K-147; docs/IS-KURALLARI.md › 30)
 *
 * Dosya (.xlsx ya da .csv) tarayicida tabloya cevrilir; bu kural tabloyu
 * okur. Sunucu ayni kurali gelen satirlarla yeniden denetler.
 *
 * - Basliklar ilk 10 satirda aranir: Parça Kodu, Parça Adı, Fiyat (KDV
 *   dahil), Modeller. Sira onemsiz; buyuk/kucuk harf ve Turkce karakter
 *   farki gozetilmez.
 * - Modeller: sitedeki urun kodu ya da urun adi; virgul ya da noktali
 *   virgulle ayrilir.
 * - Parca koduyla eslesir: yeni kod eklenir, var olan kodun adi, fiyati ve
 *   modelleri guncellenir. Dosyada olmayan parca silinmez.
 * - Hatali satir varsa hicbir satir yazilmaz (yarim yukleme olmaz).
 */

export const SPARE_PART_TEMPLATE_HEADERS = ["Parça Kodu", "Parça Adı", "Fiyat (KDV dahil)", "Modeller"] as const;
export const SPARE_PART_IMPORT_MAX_ROWS = 5000;
const NAME_MAX = 200;
const CODE_MAX = 60;

const text = (value: unknown) => (value == null ? "" : String(value).trim());
/** Hucre karsilastirmasi: kucuk harf, Turkce karakterler sadelesir, isaretler bosluk olur. */
export const simplifyCell = (s: string) =>
  s
    .toLocaleLowerCase("tr")
    .replace(/[ıi̇]/g, "i")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const HEADERS = {
  code: ["parca kodu", "kod", "parca kod", "kodu", "code"],
  name: ["parca adi", "ad", "adi", "parca", "name"],
  price: ["fiyat kdv dahil", "fiyat", "kdv dahil fiyat", "fiyat tl", "price"],
  models: ["modeller", "model", "kullanildigi modeller", "urunler", "models"],
};

export interface SparePartImportRow {
  /** Dosyadaki satir numarasi (1'den) */
  line: number;
  code: string;
  name: string;
  price: number;
  productIds: string[];
}

export interface SparePartImportResult {
  rows: SparePartImportRow[];
  errors: { line: number; message: string }[];
  /** Yuklenince: yeni eklenecek, guncellenecek ve degismeyecek parca kodlari */
  added: string[];
  updated: string[];
  unchanged: string[];
}

/**
 * Parca kodu karsilastirmasi: buyuk harf, bastaki ve sondaki bosluksuz.
 * Turkce buyutme kullanilmaz: veritabaninin tekil dizini upper(code) ile
 * "i"yi "I" yapar; Turkce buyutmede "i" "İ" olur ve kayitli "Kit-i1" dosyada
 * gelen "KIT-I1" ile eslesmezdi (kod incelemesi 3.6; seri numarasi ve urun
 * koduyla ayni kural).
 */
export const partCodeKey = (code: string) => code.trim().toUpperCase();

/** Model hucresindeki bir deger: urun kodu ya da adi (buyuk/kucuk harf ve Turkce karakter farki gozetilmez). */
export function findProductByCell(value: string, products: readonly Pick<Product, "id" | "sku" | "name">[]): string | undefined {
  const key = simplifyCell(value);
  return products.find((p) => simplifyCell(p.sku) === key || simplifyCell(p.name) === key)?.id;
}

/** Tablonun basligi; bulunamazsa null. */
function detectColumns(table: unknown[][]) {
  for (let r = 0; r < Math.min(table.length, 10); r++) {
    const cells = table[r].map((c) => simplifyCell(text(c)));
    const find = (names: string[]) => cells.findIndex((c) => names.includes(c));
    const columns = { headerRow: r, code: find(HEADERS.code), name: find(HEADERS.name), price: find(HEADERS.price), models: find(HEADERS.models) };
    if (columns.code >= 0 && columns.name >= 0 && columns.price >= 0 && columns.models >= 0) return columns;
  }
  return null;
}

/** Fiyat hucresi: Excel sayisi ya da Turkce yazim ("1.250,50"). */
function priceOf(value: unknown): number {
  if (typeof value === "number") return Math.round(value * 100) / 100;
  return parsePrice(text(value));
}

/**
 * Tabloyu okur ve denetler. existing: bugunku parcalar (eklenecek /
 * guncellenecek ayrimi icin).
 */
export function readSparePartTable(
  table: unknown[][],
  products: readonly Pick<Product, "id" | "sku" | "name">[],
  existing: readonly SparePart[],
): SparePartImportResult {
  const result: SparePartImportResult = { rows: [], errors: [], added: [], updated: [], unchanged: [] };
  const columns = detectColumns(table);
  if (!columns) {
    result.errors.push({ line: 1, message: `Başlık bulunamadı. İlk satırda şu sütunlar olmalı: ${SPARE_PART_TEMPLATE_HEADERS.join(", ")}.` });
    return result;
  }
  const seen = new Map<string, number>();
  table.forEach((cells, index) => {
    if (index <= columns.headerRow) return;
    if (cells.every((c) => text(c) === "")) return;
    const line = index + 1;
    const code = text(cells[columns.code]);
    const name = text(cells[columns.name]);
    const price = priceOf(cells[columns.price]);
    const modelNames = text(cells[columns.models])
      .split(/[,;\n]/)
      .map((m) => m.trim())
      .filter(Boolean);
    const problems: string[] = [];
    if (!code) problems.push("parça kodu boş");
    else if (code.length > CODE_MAX) problems.push(`parça kodu en fazla ${CODE_MAX} karakter`);
    if (!name) problems.push("parça adı boş");
    else if (name.length > NAME_MAX) problems.push(`parça adı en fazla ${NAME_MAX} karakter`);
    if (!isValidPrice(price)) problems.push(`fiyat okunamadı (${text(cells[columns.price]) || "boş"})`);
    if (!modelNames.length) problems.push("model yok");
    const productIds: string[] = [];
    for (const m of modelNames) {
      const id = findProductByCell(m, products);
      if (id) {
        if (!productIds.includes(id)) productIds.push(id);
      } else problems.push(`model bulunamadı: “${m}”`);
    }
    if (code) {
      const first = seen.get(partCodeKey(code));
      if (first) problems.push(`aynı parça kodu ${first}. satırda da var`);
      else seen.set(partCodeKey(code), line);
    }
    if (problems.length) {
      result.errors.push({ line, message: problems.join("; ") });
      return;
    }
    result.rows.push({ line, code, name, price, productIds: productIds.sort() });
  });
  if (result.rows.length + result.errors.length > SPARE_PART_IMPORT_MAX_ROWS) {
    result.errors.unshift({ line: 1, message: `Dosyada en fazla ${SPARE_PART_IMPORT_MAX_ROWS} parça olabilir.` });
  }
  if (!result.rows.length && !result.errors.length) result.errors.push({ line: 1, message: "Dosyada parça satırı yok." });
  for (const row of result.rows) {
    const before = existing.find((p) => partCodeKey(p.code) === partCodeKey(row.code));
    if (!before) result.added.push(row.code);
    else if (before.name === row.name && before.price === row.price && [...before.productIds].sort().join() === row.productIds.join()) result.unchanged.push(row.code);
    else result.updated.push(row.code);
  }
  return result;
}

/**
 * Yuklemenin sonucu: dosyadaki parcalar eklenir ya da guncellenir (kimligi
 * korunur), digerleri ayni kalir. newId: yeni parcanin kimligi.
 */
export function applySparePartImport(existing: readonly SparePart[], rows: readonly SparePartImportRow[], newId: () => string): SparePart[] {
  const list = existing.map((p) => ({ ...p }));
  for (const row of rows) {
    const found = list.find((p) => partCodeKey(p.code) === partCodeKey(row.code));
    if (found) Object.assign(found, { code: row.code, name: row.name, price: row.price, productIds: row.productIds });
    else list.push({ id: newId(), code: row.code, name: row.name, price: row.price, productIds: row.productIds });
  }
  return list.sort((a, b) => a.code.localeCompare(b.code, "tr"));
}

/** Tablo CSV olarak (Excel acar): noktali virgul, Turkce karakterler icin BOM. */
export function toCsv(rows: readonly (readonly string[])[]): string {
  const cell = (v: string) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return "\uFEFF" + rows.map((r) => r.map(cell).join(";")).join("\r\n") + "\r\n";
}

/** Sablon (CSV; Excel acar): baslik ve ornek satir. */
export function sparePartTemplateCsv(sample?: { code: string; name: string; price: number; models: string[] }): string {
  const rows: string[][] = [[...SPARE_PART_TEMPLATE_HEADERS]];
  if (sample) rows.push([sample.code, sample.name, String(sample.price).replace(".", ","), sample.models.join(", ")]);
  return toCsv(rows);
}

/**
 * Sunucuya gelen satirlarin denetimi (tarayici dosyayi okuyup satirlari
 * gonderir): kod, ad, fiyat, modeller ve tekrar eden kod. Sorun yoksa null.
 */
export function importRowsError(rows: readonly unknown[], productIds: ReadonlySet<string>): string | null {
  if (!rows.length) return "Dosyada parça satırı yok.";
  if (rows.length > SPARE_PART_IMPORT_MAX_ROWS) return `Dosyada en fazla ${SPARE_PART_IMPORT_MAX_ROWS} parça olabilir.`;
  const seen = new Set<string>();
  for (const raw of rows) {
    const row = (raw ?? {}) as Partial<SparePartImportRow>;
    const code = typeof row.code === "string" ? row.code.trim() : "";
    const name = typeof row.name === "string" ? row.name.trim() : "";
    if (!code || code.length > CODE_MAX || !name || name.length > NAME_MAX) return "Satırlardan birinde parça kodu ya da adı eksik.";
    if (!isValidPrice(row.price)) return `Fiyat okunamadı: ${code}`;
    if (!Array.isArray(row.productIds) || !row.productIds.length || row.productIds.some((id) => typeof id !== "string" || !productIds.has(id))) {
      return `Model bulunamadı: ${code}`;
    }
    if (seen.has(partCodeKey(code))) return `Aynı parça kodu iki kez: ${code}`;
    seen.add(partCodeKey(code));
  }
  return null;
}
