import { isValidDateKey, normalizeSerial } from "./forms";
import { normalizeCode } from "./stock";
import type { Dealer, MachineSerial, Product, SerialBuyerKind, SerialSource } from "./types";
import { sapItemCode } from "./warehouse";

/**
 * MAKINE SERI NUMARALARI — KURALLAR (docs/IS-KURALLARI.md › 29; KARARLAR
 * K-132)
 *
 * Satilmis makinelerin seri numarasi, Zenweld'den cikis tarihi ve alicisi
 * SAP satis kayitlarindan okunur (SAP baglanana kadar deneme dosyasi).
 * Okunan kayit sitedeki urunle (kalem kodu), bayiyle (VKN) ve site
 * siparisiyle (siparis numarasi) eslesir. Panelden dosya yuklenmez; SAP'ta
 * olmayan makine elle eklenir. Tarayici (panel, demo modu) ve sunucu
 * (packages/db › serials.ts) ayni kurallari kullanir.
 */

export const SERIAL_BUYER_LABELS: Record<SerialBuyerKind, string> = {
  dealer: "Bayi",
  customer: "Son kullanıcı",
  unknown: "Belirsiz",
};

export const SERIAL_SOURCE_LABELS: Record<SerialSource, string> = { sap: "SAP", panel: "Panel" };

export const SERIAL_ERRORS = {
  empty: "Dosyada hiç seri numarası yok.",
  header: "Dosyanın ilk satırı başlık olmalı: seri;kod;ad;tarih;belge;alici;vkn;siparis;tur",
  serialRequired: "Seri numarasını yazın.",
  serialTaken: "Bu seri numarası zaten kayıtlı.",
  productRequired: "Ürünü seçin.",
  date: "Geçerli bir tarih girin.",
  dealerRequired: "Alıcı bayiyse bayiyi seçin.",
  taxNumber: "Vergi kimlik numarası 10 haneli (şahıs firmalarında 11 haneli) olmalıdır.",
  sapNotDeletable: "SAP'tan gelen kayıt silinemez; bir sonraki okumada yeniden gelir.",
};

/** SAP satis gorunumunden (bugun deneme dosyasindan) gelen satir; kolonlarin kesin adi SAP ekibinden gelecek. */
export interface SapSerialLine {
  serial: string;
  code: string;
  name?: string;
  /** Belge tarihi: 2026-11-30, 30.11.2026 ya da 30/11/2026 */
  date?: string;
  docNo?: string;
  buyerName?: string;
  buyerTaxNumber?: string;
  /** Site siparis numarasi (SIP-...) */
  orderCode?: string;
  /** Alici turu SAP'tan gelirse: "bayi" ya da "son kullanici" */
  buyerKind?: string;
}

/** Okunup kurallara gore duzeltilmis satir. */
export interface SerialDraft {
  serialNumber: string;
  sapItemCode: string;
  itemName?: string;
  soldAt?: string;
  sapDocNo?: string;
  buyerName?: string;
  buyerTaxNumber?: string;
  orderCode?: string;
  /** Kaynak alici turunu verdiyse */
  buyerKind?: Exclude<SerialBuyerKind, "unknown">;
}

/** "2026-11-30", "30.11.2026", "30/11/2026" -> "2026-11-30"; bos ise undefined, okunamazsa null. */
export function parseSerialDate(value: string | undefined): string | undefined | null {
  const text = (value ?? "").trim();
  if (!text) return undefined;
  const local = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(text);
  const key = local ? `${local[3]}-${local[2].padStart(2, "0")}-${local[1].padStart(2, "0")}` : text.slice(0, 10);
  return isValidDateKey(key) ? key : null;
}

const digits = (value: string | undefined) => (value ?? "").replace(/\D/g, "");
const clean = (value: string | undefined) => value?.trim() || undefined;
const TR_LETTERS: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
/** Baslik ve tur yazilari icin: kucuk harf, Turkce harfler sade, yalnizca harf ve rakam ("Sipariş No" -> "siparisno"). */
const fold = (value: string) =>
  value
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşü]/g, (ch) => TR_LETTERS[ch])
    .replace(/[^a-z0-9]/g, "");

/** Kaynaktaki alici turu yazisi: "Bayi", "Son Kullanıcı", "müşteri" ... */
function readBuyerKind(value: string | undefined): SerialDraft["buyerKind"] {
  const text = fold(value ?? "");
  if (text === "bayi" || text === "dealer") return "dealer";
  if (["sonkullanici", "musteri", "customer"].includes(text)) return "customer";
  return undefined;
}

/**
 * Okumayi kayitlara cevirir. Okuma butun olarak kabul ya da reddedilir: bos
 * okuma, seri numarasi ya da kalem kodu bos, tarihi okunamayan satir hata
 * firlatir.
 * - Seri numarasi buyuk harf ve kirpilmis; kalem kodu bosluksuz, buyuk harf.
 * - Ayni seri numarasi birden fazla satirda gelirse (iade edilip yeniden
 *   satilan makine) tarihi en yeni olan satir gecerlidir.
 * - Vergi numarasinda yalnizca rakamlar kalir.
 */
export function readSapSerials(lines: readonly SapSerialLine[]): SerialDraft[] {
  if (lines.length === 0) throw new Error(SERIAL_ERRORS.empty);
  const rows = new Map<string, SerialDraft>();
  lines.forEach((line, index) => {
    const serialNumber = normalizeSerial(String(line.serial ?? ""));
    if (!serialNumber) throw new Error(`${index + 1}. satırda seri numarası boş.`);
    const code = normalizeCode(String(line.code ?? ""));
    if (!code) throw new Error(`${serialNumber}: kalem kodu boş.`);
    const soldAt = parseSerialDate(line.date);
    if (soldAt === null) throw new Error(`${serialNumber}: tarih okunamadı (${line.date}).`);
    const draft: SerialDraft = {
      serialNumber,
      sapItemCode: code,
      itemName: clean(line.name),
      soldAt,
      sapDocNo: clean(line.docNo),
      buyerName: clean(line.buyerName),
      buyerTaxNumber: digits(line.buyerTaxNumber) || undefined,
      orderCode: clean(line.orderCode)?.toUpperCase(),
      buyerKind: readBuyerKind(line.buyerKind),
    };
    const seen = rows.get(serialNumber);
    if (!seen || (draft.soldAt ?? "") >= (seen.soldAt ?? "")) rows.set(serialNumber, draft);
  });
  return [...rows.values()];
}

/* ------------------------------ Dosya ------------------------------ */

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted && ch === '"' && line[i + 1] === '"') {
      cell += '"';
      i++;
    } else if (ch === '"') {
      quoted = !quoted;
    } else if (!quoted && ch === delimiter) {
      cells.push(cell.trim());
      cell = "";
    } else {
      cell += ch;
    }
  }
  cells.push(cell.trim());
  return cells;
}

/**
 * Deneme dosyasi (SAP baglanana kadar okuma isinin kaynagi; Excel'in "CSV"
 * olarak kaydettigi dosya): ilk satir baslik, sonra makine basina bir satir.
 * Ayirac noktali virgul, virgul ya da sekme. Zorunlu sutunlar: seri ve kod;
 * digerleri istege bagli (ad, tarih, belge, alici, vkn, siparis, tur).
 */
export function parseSerialCsv(text: string): SapSerialLine[] {
  const lines = text
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "");
  if (lines.length === 0) return [];
  const delimiter = [";", "\t", ","].find((d) => lines[0].includes(d)) ?? ";";
  const header = splitCsvLine(lines[0], delimiter).map(fold);
  const column = (names: string[]) => header.findIndex((h) => names.includes(h));
  const at = {
    serial: column(["seri", "serino", "serinumarasi", "serialnumber", "serial"]),
    code: column(["kod", "kalemkodu", "urunkodu", "itemcode"]),
    name: column(["ad", "kalemadi", "urun", "itemname"]),
    date: column(["tarih", "belgetarihi", "cikistarihi", "docdate"]),
    docNo: column(["belge", "belgeno", "docnum"]),
    buyerName: column(["alici", "cariadi", "musteri", "cardname"]),
    buyerTaxNumber: column(["vkn", "vergino", "tckn", "licenseno"]),
    orderCode: column(["siparis", "siparisno", "sitesiparisno"]),
    buyerKind: column(["tur", "alicituru", "caritipi"]),
  };
  if (at.serial < 0 || at.code < 0) throw new Error(SERIAL_ERRORS.header);
  return lines.slice(1).map((line) => {
    const cells = splitCsvLine(line, delimiter);
    const cell = (index: number) => (index >= 0 ? cells[index] : undefined);
    return {
      serial: cells[at.serial] ?? "",
      code: cells[at.code] ?? "",
      name: cell(at.name),
      date: cell(at.date),
      docNo: cell(at.docNo),
      buyerName: cell(at.buyerName),
      buyerTaxNumber: cell(at.buyerTaxNumber),
      orderCode: cell(at.orderCode),
      buyerKind: cell(at.buyerKind),
    };
  });
}

/* ------------------------------ Esleme ------------------------------ */

type CatalogProduct = Pick<Product, "id" | "sku" | "options">;

/**
 * Kalem kodunun sitedeki urunu (depo stogundaki kod kurali, K-72): seceneksiz
 * urunde urun kodu; secenekli urunde secenegin SAP kodu. Kod tek bir
 * secenegi gosteriyorsa secenek de doner; ayni SAP kalemini paylasan
 * seceneklerde (yalnizca torc uzunlugu farkli) secenek belli degildir.
 */
export function productOfSapCode(code: string, products: readonly CatalogProduct[]): { productId: string; variantId?: string } | undefined {
  const wanted = normalizeCode(code);
  for (const product of products) {
    const variants = product.options?.variants ?? [];
    if (variants.length === 0) {
      if (sapItemCode(product.sku) === wanted) return { productId: product.id };
      continue;
    }
    const matching = variants.filter((v) => sapItemCode(v.sku) === wanted);
    if (matching.length > 0) return { productId: product.id, variantId: matching.length === 1 ? matching[0].id : undefined };
  }
  return undefined;
}

export interface SerialMatchContext {
  products: readonly CatalogProduct[];
  dealers: readonly Pick<Dealer, "id" | "taxNumber">[];
  /** Sitedeki siparis numaralari (buyuk harf) */
  orderCodes: ReadonlySet<string>;
}

/**
 * Alicinin turu:
 * 1. Kaynak turu verdiyse o (bayiyse VKN'si eslesen bayi baglanir).
 * 2. VKN bir bayinin VKN'siyse bayi (ayni VKN tek bir bayideyse o bayi).
 * 3. Site siparis numarasi sitede varsa son kullanici (Zenweld'in kendi satisi).
 * 4. Yoksa belirsiz: panelde "Eşleşmeyen" listesinde durur, yonetici belirler.
 */
export function classifyBuyer(
  draft: Pick<SerialDraft, "buyerTaxNumber" | "orderCode" | "buyerKind">,
  context: Pick<SerialMatchContext, "dealers" | "orderCodes">,
): { buyerKind: SerialBuyerKind; dealerId?: string } {
  const sameTax = draft.buyerTaxNumber ? context.dealers.filter((d) => d.taxNumber && d.taxNumber === draft.buyerTaxNumber) : [];
  const dealerId = sameTax.length === 1 ? sameTax[0].id : undefined;
  if (draft.buyerKind === "customer") return { buyerKind: "customer" };
  if (draft.buyerKind === "dealer" || sameTax.length > 0) return { buyerKind: "dealer", dealerId };
  if (draft.orderCode && context.orderCodes.has(draft.orderCode)) return { buyerKind: "customer" };
  return { buyerKind: "unknown" };
}

const SAP_FIELDS = ["sapItemCode", "itemName", "soldAt", "sapDocNo", "buyerName", "buyerTaxNumber", "orderCode"] as const;
const MATCH_FIELDS = ["productId", "variantId", "buyerKind", "dealerId"] as const;

/**
 * Okunan satiri var olan kayitla birlestirir (SAP okumasi):
 * - Kaynaktan gelen alanlar (kod, tarih, alici...) okunanla degisir.
 * - Okunan kayit SAP kaydidir: panelden elle eklenmis seri numarasi SAP'tan
 *   da gelince SAP kaydi olur.
 * - Urun: kod sitede bir urunle eslesiyorsa o; eslesmiyorsa yoneticinin elle
 *   sectigi urun korunur.
 * - Alici turu: yonetici elle belirlediyse korunur; degilse yeniden bulunur.
 * Kayit degismediyse null doner (yazilmaz).
 */
export function mergeSerial(
  existing: MachineSerial | undefined,
  draft: SerialDraft,
  context: SerialMatchContext,
  now: string,
  newId: () => string,
): MachineSerial | null {
  const product = productOfSapCode(draft.sapItemCode, context.products);
  const buyer = existing?.buyerKindManual
    ? { buyerKind: existing.buyerKind, dealerId: existing.dealerId }
    : classifyBuyer(draft, context);
  const next: MachineSerial = {
    id: existing?.id ?? newId(),
    serialNumber: draft.serialNumber,
    sapItemCode: draft.sapItemCode,
    itemName: draft.itemName,
    productId: product ? product.productId : existing?.productId,
    variantId: product ? product.variantId : existing?.variantId,
    soldAt: draft.soldAt,
    sapDocNo: draft.sapDocNo,
    buyerName: draft.buyerName,
    buyerTaxNumber: draft.buyerTaxNumber,
    buyerKind: buyer.buyerKind,
    buyerKindManual: existing?.buyerKindManual || undefined,
    dealerId: buyer.dealerId,
    orderCode: draft.orderCode,
    source: "sap",
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  if (existing && [...SAP_FIELDS, ...MATCH_FIELDS, "source" as const].every((key) => (existing[key] ?? null) === (next[key] ?? null))) {
    return null;
  }
  return next;
}

/**
 * "Eşleşmeleri yenile": eksik eslesmeleri tamamlar, var olani bozmaz.
 * - Urun: kod sitede bir urunle eslesiyorsa o (yeni eklenen urun, degisen kod).
 * - Alici: turu belirsizse (ve elle belirlenmediyse) yeniden bulunur; turu
 *   bayi olup bayisi bagli degilse VKN'si eslesen bayi baglanir.
 * Degisiklik yoksa null doner.
 */
export function rematchSerial(existing: MachineSerial, context: SerialMatchContext, now: string): MachineSerial | null {
  const product = productOfSapCode(existing.sapItemCode, context.products);
  const found = classifyBuyer(draftOfSerial(existing), context);
  let buyer: { buyerKind: SerialBuyerKind; dealerId?: string } = { buyerKind: existing.buyerKind, dealerId: existing.dealerId };
  if (!existing.buyerKindManual) {
    if (existing.buyerKind === "unknown") buyer = found;
    else if (existing.buyerKind === "dealer" && !existing.dealerId && found.buyerKind === "dealer") buyer = found;
  }
  const next: MachineSerial = {
    ...existing,
    productId: product ? product.productId : existing.productId,
    variantId: product ? product.variantId : existing.variantId,
    buyerKind: buyer.buyerKind,
    dealerId: buyer.dealerId,
    updatedAt: now,
  };
  return MATCH_FIELDS.every((key) => (existing[key] ?? null) === (next[key] ?? null)) ? null : next;
}

/** Kaydin okunmus hali (eslesmeler yeniden hesaplanirken kullanilir). */
export const draftOfSerial = (serial: MachineSerial): SerialDraft => ({
  serialNumber: serial.serialNumber,
  sapItemCode: serial.sapItemCode,
  itemName: serial.itemName,
  soldAt: serial.soldAt,
  sapDocNo: serial.sapDocNo,
  buyerName: serial.buyerName,
  buyerTaxNumber: serial.buyerTaxNumber,
  orderCode: serial.orderCode,
});

export interface SerialImportResult {
  /** Yazilacak kayitlar (yeni ve degisen) */
  rows: MachineSerial[];
  added: number;
  updated: number;
  unchanged: number;
}

/** Okunan satirlari var olan kayitlara uygular; yalnizca yeni ve degisen kayitlari dondurur. */
export function applySerialRead(
  current: readonly MachineSerial[],
  drafts: readonly SerialDraft[],
  context: SerialMatchContext,
  now: string,
  newId: () => string,
): SerialImportResult {
  const bySerial = new Map(current.map((s) => [s.serialNumber, s]));
  const result: SerialImportResult = { rows: [], added: 0, updated: 0, unchanged: 0 };
  for (const draft of drafts) {
    const existing = bySerial.get(draft.serialNumber);
    const merged = mergeSerial(existing, draft, context, now, newId);
    if (!merged) result.unchanged++;
    else {
      result.rows.push(merged);
      if (existing) result.updated++;
      else result.added++;
    }
  }
  return result;
}

/** Urunu ya da alicisi belli olmayan kayit: panelde "Eşleşmeyen" listesinde durur. */
export const isUnmatchedSerial = (serial: Pick<MachineSerial, "productId" | "buyerKind">) =>
  !serial.productId || serial.buyerKind === "unknown";

/* ------------------------------ Panel formu ------------------------------ */

/** Panelde elle eklenen ya da duzeltilen kaydin alanlari. */
export interface SerialForm {
  serialNumber: string;
  productId?: string;
  soldAt?: string;
  sapDocNo?: string;
  buyerName?: string;
  buyerTaxNumber?: string;
  buyerKind: SerialBuyerKind;
  dealerId?: string;
  orderCode?: string;
}

/** Form dogrulamasi; sorun yoksa null. serialTaken: numara baska bir kayitta var mi. */
export function serialFormError(form: SerialForm, check: { serialTaken: boolean; productExists: boolean; dealerExists: boolean }): string | null {
  if (!normalizeSerial(form.serialNumber)) return SERIAL_ERRORS.serialRequired;
  if (check.serialTaken) return SERIAL_ERRORS.serialTaken;
  if (!form.productId || !check.productExists) return SERIAL_ERRORS.productRequired;
  if (form.soldAt && !isValidDateKey(form.soldAt)) return SERIAL_ERRORS.date;
  const tax = digits(form.buyerTaxNumber);
  if (tax && tax.length !== 10 && tax.length !== 11) return SERIAL_ERRORS.taxNumber;
  if (form.buyerKind === "dealer" && form.dealerId && !check.dealerExists) return SERIAL_ERRORS.dealerRequired;
  return null;
}

/**
 * SAP'tan gelen kayitta kalem kodu sitede bir urunle eslesiyorsa urun koddan
 * gelir ve panelde degistirilemez (degistirilse bir sonraki okuma geri
 * alirdi); o urunun kimligini dondurur. Kod eslesmiyorsa ya da kayit
 * panelden eklendiyse undefined: urunu yonetici secer.
 */
export function serialProductLock(existing: Pick<MachineSerial, "source" | "sapItemCode"> | undefined, products: readonly CatalogProduct[]): string | undefined {
  if (existing?.source !== "sap") return undefined;
  return productOfSapCode(existing.sapItemCode, products)?.productId;
}

/**
 * SAP'tan gelen kayitta alicinin vergi numarasi tek bir bayinin VKN'siyse
 * bayi VKN'den gelir ve panelde degistirilemez; o bayinin kimligini
 * dondurur. VKN eslesmiyorsa, birden cok bayide varsa (subeler) ya da kayit
 * panelden eklendiyse undefined: bayiyi yonetici secer.
 */
export function serialDealerLock(
  existing: Pick<MachineSerial, "source" | "buyerTaxNumber"> | undefined,
  dealers: readonly Pick<Dealer, "id" | "taxNumber">[],
): string | undefined {
  if (existing?.source !== "sap" || !existing.buyerTaxNumber) return undefined;
  const sameTax = dealers.filter((d) => d.taxNumber === existing.buyerTaxNumber);
  return sameTax.length === 1 ? sameTax[0].id : undefined;
}

/** Formdan kayit: urunun SAP kodu, kirpilmis alanlar; alici turu elle belirlenmis sayilir. */
export function serialFromForm(
  form: SerialForm,
  product: CatalogProduct,
  existing: MachineSerial | undefined,
  now: string,
  newId: () => string,
): MachineSerial {
  // SAP'tan gelen kaydin kalem kodu degismez (yonetici yalnizca urunu esler).
  const sameProduct = existing?.productId === product.id;
  const keepCode = existing && (existing.source === "sap" || sameProduct);
  const firstVariant = product.options?.variants[0];
  return {
    id: existing?.id ?? newId(),
    serialNumber: normalizeSerial(form.serialNumber),
    sapItemCode: keepCode ? existing.sapItemCode : sapItemCode(firstVariant?.sku ?? product.sku),
    itemName: existing?.itemName,
    productId: product.id,
    variantId: sameProduct ? existing?.variantId : undefined,
    soldAt: form.soldAt || undefined,
    sapDocNo: clean(form.sapDocNo),
    buyerName: clean(form.buyerName),
    buyerTaxNumber: digits(form.buyerTaxNumber) || undefined,
    buyerKind: form.buyerKind,
    buyerKindManual: true,
    dealerId: form.buyerKind === "dealer" ? form.dealerId || undefined : undefined,
    orderCode: clean(form.orderCode)?.toUpperCase(),
    source: existing?.source ?? "panel",
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}
