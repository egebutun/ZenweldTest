import { parseDigits, round2 } from "@zenweld/utils";
import { uploadKeyOf } from "./file-rules";
import { schematicsForProduct } from "./spare-parts";
import { simplifyCell } from "./csv";
import { findProductByCell, partCodeKey, toCsv } from "./spare-parts-import";
import type { Product, Schematic, SchematicPart, SparePart } from "./types";

/**
 * PATLAK SEMALARIN YUKLENMESI (teknik servis 4. asama; KARARLAR K-151;
 * docs/IS-KURALLARI.md › 30)
 *
 * - Semanin gorseli panelden dosya olarak yuklenir (JPG, PNG ya da WebP;
 *   PDF once gorsele cevrilir). Veritabani modunda dosya deposuna, demo
 *   modunda tarayici deposuna yazilir.
 * - Numaralar ve bagli olduklari parca kodlari Excel'le (Model, Şema Adı,
 *   Numara, Parça Kodu) yuklenir ya da panelde tek tek eklenir. Numaranin
 *   parcasi o modelin parca listesinde olmalidir.
 * - Numaranin gorseldeki yeri panelde gorsele tiklayarak isaretlenir;
 *   yeri isaretlenmemis numara semada gosterilmez.
 * - Gorseli yuklenmemis sema servise gosterilmez.
 */

export const SCHEMATIC_TITLE_MAX = 120;
export const SCHEMATIC_NUMBER_MAX = 999;
/** Bir semada en fazla numara */
const SCHEMATIC_NUMBERS_MAX = 300;
const SCHEMATIC_IMPORT_MAX_ROWS = 5000;

export const SCHEMATIC_ERRORS = {
  model: "Model bulunamadı.",
  title: "Şema adını yazın.",
  titleLength: `Şema adı en fazla ${SCHEMATIC_TITLE_MAX} karakter olabilir.`,
  titleTaken: "Bu modelde aynı adla bir şema var.",
  image: "Şema görseli yüklenemedi; JPG, PNG ya da WebP dosyası seçin.",
  number: `Numara 1 ile ${SCHEMATIC_NUMBER_MAX} arasında bir tam sayı olmalı.`,
  tooMany: `Bir şemada en fazla ${SCHEMATIC_NUMBERS_MAX} numara olabilir.`,
  part: "Parçayı seçin.",
  place: "Numaranın yeri görselin içinde olmalı.",
};

const schematicNumberTaken = (n: number) => `${n} numarası bu şemada zaten var.`;
const schematicPartNotForModel = (code: string) => `${code} bu modelin parça listesinde yok; önce parça listesinde modele ekleyin.`;

/** Sema adi karsilastirmasi: buyuk/kucuk harf ve fazla bosluk gozetilmez. */
export const schematicTitleKey = (title: string) => title.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr");

const isSchematicNumber = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= SCHEMATIC_NUMBER_MAX;

const inImage = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 100;

/** Yeri isaretlenmis numara mi. */
export const isPlaced = (p: SchematicPart): p is SchematicPart & { x: number; y: number } => typeof p.x === "number" && typeof p.y === "number";

/**
 * Sema gorselinin adresi uygun mu: panelden yuklenen gorsel (dosya
 * deposu, /dosya/gorsel/…), sitenin kendi sema gorseli (/images/sema/…)
 * ya da demo modunda tarayici deposundaki gorsel (data:image/…).
 */
export function isSchematicImage(url: string, allowDataUrl: boolean): boolean {
  const key = uploadKeyOf(url);
  if (key) return /^gorsel\/.+\.(jpg|png|webp|gif|avif)$/.test(key);
  if (/^\/images\/sema\/[a-z0-9][a-z0-9._-]*\.(svg|png|jpg|webp)$/.test(url)) return true;
  return allowDataUrl && /^data:image\/(png|jpeg|webp|gif|avif|svg\+xml)[;,]/.test(url);
}

/** Servisin gordugu semalar: modelin gorseli yuklenmis semalari. */
export const schematicsForService = (productId: string | undefined, schematics: readonly Schematic[]): Schematic[] =>
  schematicsForProduct(productId, schematics).filter((s) => Boolean(s.imageUrl));

/** Kaydedilecek numaralar: numara sirasiyla; yer iki haneye yuvarlanir. */
export function cleanSchematicParts(parts: readonly SchematicPart[]): SchematicPart[] {
  return parts
    .map((p) => (isPlaced(p) ? { number: p.number, partId: p.partId, x: round2(p.x), y: round2(p.y) } : { number: p.number, partId: p.partId }))
    .sort((a, b) => a.number - b.number);
}

/** Sunucuya gelen numaralar; bicim bozuksa null (degerler schematicDraftError ile denetlenir). */
export function parseSchematicParts(raw: unknown): SchematicPart[] | null {
  if (!Array.isArray(raw) || raw.length > SCHEMATIC_NUMBERS_MAX + 1) return null;
  const parts: SchematicPart[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const { number, partId, x, y } = item as Record<string, unknown>;
    if (typeof number !== "number" || typeof partId !== "string") return null;
    const placed = x !== undefined && x !== null;
    if (placed !== (y !== undefined && y !== null)) return null;
    if (placed && (typeof x !== "number" || typeof y !== "number")) return null;
    parts.push(placed ? { number, partId, x: x as number, y: y as number } : { number, partId });
  }
  return parts;
}

export interface SchematicDraft {
  productId: string;
  title: string;
  imageUrl?: string;
  parts: readonly SchematicPart[];
}

/**
 * Semanin denetimi; sorun yoksa null. others: ayni modelin diger semalari
 * (ad tekrar edemez). allowDataUrl: demo modu (gorsel tarayici deposunda).
 */
export function schematicDraftError(
  draft: SchematicDraft,
  context: { productExists: boolean; spareParts: readonly SparePart[]; others: readonly Pick<Schematic, "productId" | "title">[]; allowDataUrl: boolean },
): string | null {
  if (!context.productExists) return SCHEMATIC_ERRORS.model;
  const title = draft.title.trim();
  if (!title) return SCHEMATIC_ERRORS.title;
  if (title.length > SCHEMATIC_TITLE_MAX) return SCHEMATIC_ERRORS.titleLength;
  if (context.others.some((o) => o.productId === draft.productId && schematicTitleKey(o.title) === schematicTitleKey(title))) return SCHEMATIC_ERRORS.titleTaken;
  if (draft.imageUrl !== undefined && !isSchematicImage(draft.imageUrl, context.allowDataUrl)) return SCHEMATIC_ERRORS.image;
  if (draft.parts.length > SCHEMATIC_NUMBERS_MAX) return SCHEMATIC_ERRORS.tooMany;
  const seen = new Set<number>();
  for (const p of draft.parts) {
    if (!isSchematicNumber(p.number)) return SCHEMATIC_ERRORS.number;
    if (seen.has(p.number)) return schematicNumberTaken(p.number);
    seen.add(p.number);
    const part = context.spareParts.find((s) => s.id === p.partId);
    if (!part) return SCHEMATIC_ERRORS.part;
    if (!part.productIds.includes(draft.productId)) return schematicPartNotForModel(part.code);
    const hasX = p.x !== undefined;
    if (hasX !== (p.y !== undefined) || (hasX && !(inImage(p.x) && inImage(p.y)))) return SCHEMATIC_ERRORS.place;
  }
  return null;
}

/* ------------------------- Paneldeki duzenleme ------------------------- */

/** Siradaki bos numara (en buyuk numaranin bir fazlasi). */
export const nextSchematicNumber = (parts: readonly SchematicPart[]) =>
  Math.min(SCHEMATIC_NUMBER_MAX, parts.reduce((max, p) => Math.max(max, p.number), 0) + 1);

/** Numara ekler (yeri isaretlenmemis). */
export const addSchematicNumber = (parts: readonly SchematicPart[], number: number, partId: string): SchematicPart[] =>
  cleanSchematicParts([...parts, { number, partId }]);

/** Numaranin yeri (gorselin yuzdesi; gorselin disina tasmaz). */
export const placeSchematicNumber = (parts: readonly SchematicPart[], number: number, x: number, y: number): SchematicPart[] =>
  cleanSchematicParts(parts.map((p) => (p.number === number ? { number: p.number, partId: p.partId, x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)) } : p)));

export const removeSchematicNumber = (parts: readonly SchematicPart[], number: number): SchematicPart[] => parts.filter((p) => p.number !== number);

/** Gorselin uzerine tiklanan nokta: gorselin genisliginin ve yuksekliginin yuzdesi (iki hane). */
export function pointOnImage(box: { left: number; top: number; width: number; height: number }, clientX: number, clientY: number): { x: number; y: number } {
  const clamp = (n: number) => round2(Math.min(100, Math.max(0, n)));
  return { x: clamp(((clientX - box.left) / box.width) * 100), y: clamp(((clientY - box.top) / box.height) * 100) };
}

/* ------------------------- Excel'le numara yukleme ------------------------- */

const SCHEMATIC_TEMPLATE_HEADERS = ["Model", "Şema Adı", "Numara", "Parça Kodu"] as const;

const HEADERS = {
  model: ["model", "urun", "urun kodu", "model kodu", "makine"],
  title: ["sema adi", "sema", "patlak sema", "sema ismi"],
  number: ["numara", "no", "sema numarasi", "sema no", "poz", "pozisyon"],
  code: ["parca kodu", "kod", "parca kod", "kodu"],
};

export interface SchematicImportRow {
  /** Dosyadaki satir numarasi (1'den) */
  line: number;
  productId: string;
  title: string;
  number: number;
  partId: string;
}

export interface SchematicImportResult {
  rows: SchematicImportRow[];
  errors: { line: number; message: string }[];
  /** Yuklenince acilacak semalar ("Model · Şema adı"; gorselleri sonra yuklenir) */
  newSchematics: string[];
  /** Numaralar: eklenecek, parcasi degisecek, ayni kalacak */
  added: number;
  updated: number;
  unchanged: number;
}

const cellText = (value: unknown) => (value == null ? "" : String(value).trim());

function detectColumns(table: unknown[][]) {
  for (const [r, row] of table.slice(0, 10).entries()) {
    const cells = row.map((c) => simplifyCell(cellText(c)));
    const find = (names: string[]) => cells.findIndex((c) => names.includes(c));
    const columns = { headerRow: r, model: find(HEADERS.model), title: find(HEADERS.title), number: find(HEADERS.number), code: find(HEADERS.code) };
    if (columns.model >= 0 && columns.title >= 0 && columns.number >= 0 && columns.code >= 0) return columns;
  }
  return null;
}

const groupKey = (productId: string, title: string) => `${productId}|${schematicTitleKey(title)}`;
const findSchematic = (schematics: readonly Schematic[], productId: string, title: string) =>
  schematics.find((s) => s.productId === productId && schematicTitleKey(s.title) === schematicTitleKey(title));

/**
 * Tabloyu okur ve denetler. spareParts: bugunku parca listesi (kod
 * eslesmesi); schematics: bugunku semalar (eklenecek / degisecek ayrimi).
 */
export function readSchematicTable(
  table: unknown[][],
  products: readonly Pick<Product, "id" | "sku" | "name">[],
  spareParts: readonly SparePart[],
  schematics: readonly Schematic[],
): SchematicImportResult {
  const result: SchematicImportResult = { rows: [], errors: [], newSchematics: [], added: 0, updated: 0, unchanged: 0 };
  const columns = detectColumns(table);
  if (!columns) {
    result.errors.push({ line: 1, message: `Başlık bulunamadı. İlk satırda şu sütunlar olmalı: ${SCHEMATIC_TEMPLATE_HEADERS.join(", ")}.` });
    return result;
  }
  const seen = new Map<string, number>();
  table.forEach((cells, index) => {
    if (index <= columns.headerRow) return;
    if (cells.every((c) => cellText(c) === "")) return;
    const line = index + 1;
    const model = cellText(cells[columns.model]);
    const title = cellText(cells[columns.title]).replace(/\s+/g, " ");
    const rawNumber = cells[columns.number];
    // Metin hucresinde yalnizca rakam ("0x10", "1e2" numara degil).
    const number = typeof rawNumber === "number" ? rawNumber : parseDigits(cellText(rawNumber));
    const code = cellText(cells[columns.code]);
    const problems: string[] = [];
    const productId = model ? findProductByCell(model, products) : undefined;
    if (!model) problems.push("model boş");
    else if (!productId) problems.push(`model bulunamadı: “${model}”`);
    if (!title) problems.push("şema adı boş");
    else if (title.length > SCHEMATIC_TITLE_MAX) problems.push(`şema adı en fazla ${SCHEMATIC_TITLE_MAX} karakter`);
    if (!isSchematicNumber(number)) problems.push(`numara 1 ile ${SCHEMATIC_NUMBER_MAX} arasında tam sayı olmalı (${cellText(rawNumber) || "boş"})`);
    const part = code ? spareParts.find((p) => partCodeKey(p.code) === partCodeKey(code)) : undefined;
    if (!code) problems.push("parça kodu boş");
    else if (!part) problems.push(`parça bulunamadı: ${code} (önce yedek parça listesine ekleyin)`);
    else if (productId && !part.productIds.includes(productId)) problems.push(`${part.code} bu modelin parça listesinde yok`);
    if (productId && title && isSchematicNumber(number)) {
      const key = `${groupKey(productId, title)}|${number}`;
      const first = seen.get(key);
      if (first) problems.push(`aynı şemada aynı numara ${first}. satırda da var`);
      else seen.set(key, line);
    }
    if (problems.length || !productId || !part) {
      result.errors.push({ line, message: problems.join("; ") });
      return;
    }
    result.rows.push({ line, productId, title, number, partId: part.id });
  });
  if (result.rows.length + result.errors.length > SCHEMATIC_IMPORT_MAX_ROWS) {
    result.errors.unshift({ line: 1, message: `Dosyada en fazla ${SCHEMATIC_IMPORT_MAX_ROWS} satır olabilir.` });
  }
  if (!result.rows.length && !result.errors.length) result.errors.push({ line: 1, message: "Dosyada numara satırı yok." });

  const nameOf = (id: string) => products.find((p) => p.id === id)?.name ?? id;
  const opened = new Set<string>();
  for (const row of result.rows) {
    const found = findSchematic(schematics, row.productId, row.title);
    if (!found) {
      const key = groupKey(row.productId, row.title);
      if (!opened.has(key)) {
        opened.add(key);
        result.newSchematics.push(`${nameOf(row.productId)} · ${row.title}`);
      }
      result.added++;
      continue;
    }
    const before = found.parts.find((p) => p.number === row.number);
    if (!before) result.added++;
    else if (before.partId === row.partId) result.unchanged++;
    else result.updated++;
  }
  const tooBig = applySchematicImport(schematics, result.rows, (i) => `yeni-${i}`).find((s) => s.parts.length > SCHEMATIC_NUMBERS_MAX);
  if (tooBig) result.errors.unshift({ line: 1, message: `${nameOf(tooBig.productId)} · ${tooBig.title}: ${SCHEMATIC_ERRORS.tooMany}` });
  return result;
}

/**
 * Yuklemenin sonucu: modelde o adla sema yoksa acilir (gorselsiz); numara
 * varsa parcasi degisir (yeri korunur), yoksa yeri isaretlenmemis olarak
 * eklenir. Dosyada olmayan sema ve numara ayni kalir. newId(i): i. yeni
 * semanin kimligi.
 */
export function applySchematicImport(schematics: readonly Schematic[], rows: readonly Omit<SchematicImportRow, "line">[], newId: (index: number) => string): Schematic[] {
  const list: Schematic[] = schematics.map((s) => ({ ...s, parts: s.parts.map((p) => ({ ...p })) }));
  let created = 0;
  for (const row of rows) {
    let schematic = findSchematic(list, row.productId, row.title);
    if (!schematic) {
      schematic = { id: newId(created++), productId: row.productId, title: row.title.trim().replace(/\s+/g, " "), parts: [] };
      list.push(schematic);
    }
    const found = schematic.parts.find((p) => p.number === row.number);
    if (found) found.partId = row.partId;
    else schematic.parts.push({ number: row.number, partId: row.partId });
    schematic.parts.sort((a, b) => a.number - b.number);
  }
  return list;
}

/** Sablon (CSV; Excel acar): baslik ve ornek satir. */
export function schematicTemplateCsv(sample?: { model: string; title: string; number: number; code: string }): string {
  const rows: string[][] = [[...SCHEMATIC_TEMPLATE_HEADERS]];
  if (sample) rows.push([sample.model, sample.title, String(sample.number), sample.code]);
  return toCsv(rows);
}

/**
 * Sunucuya gelen satirlarin denetimi (tarayici dosyayi okuyup satirlari
 * gonderir): model, sema adi, numara, parca (modelin parcasi) ve ayni
 * semada tekrar eden numara. Sorun yoksa null.
 */
export function schematicRowsError(rows: readonly unknown[], productIds: ReadonlySet<string>, spareParts: readonly SparePart[]): string | null {
  if (!rows.length) return "Dosyada numara satırı yok.";
  if (rows.length > SCHEMATIC_IMPORT_MAX_ROWS) return `Dosyada en fazla ${SCHEMATIC_IMPORT_MAX_ROWS} satır olabilir.`;
  const seen = new Set<string>();
  for (const raw of rows) {
    const row = (raw ?? {}) as Partial<SchematicImportRow>;
    const title = typeof row.title === "string" ? row.title.trim() : "";
    if (typeof row.productId !== "string" || !productIds.has(row.productId)) return SCHEMATIC_ERRORS.model;
    if (!title || title.length > SCHEMATIC_TITLE_MAX) return SCHEMATIC_ERRORS.title;
    if (!isSchematicNumber(row.number)) return SCHEMATIC_ERRORS.number;
    const part = spareParts.find((p) => p.id === row.partId);
    if (!part) return SCHEMATIC_ERRORS.part;
    if (!part.productIds.includes(row.productId)) return schematicPartNotForModel(part.code);
    const key = `${groupKey(row.productId, title)}|${row.number}`;
    if (seen.has(key)) return `${title}: ${schematicNumberTaken(row.number)}`;
    seen.add(key);
  }
  return null;
}
