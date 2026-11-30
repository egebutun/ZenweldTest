import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { and, desc, eq, inArray, isNull, lt, ne, or, sql, type SQL } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import {
  SERIAL_ERRORS,
  SERIAL_FILE_MAX_CHARS,
  applySerialRead,
  normalizeSerial,
  parseSerialCsv,
  readSapSerials,
  rematchSerial,
  serialFormError,
  serialFromForm,
  serialProductLock,
  type MachineSerial,
  type SapSerialLine,
  type SerialBuyerKind,
  type SerialDraft,
  type SerialForm,
  type SerialMatchContext,
  type SerialSource,
} from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { pageWindow, type ListPage } from "@zenweld/utils";
import { changedFields, writeAudit, type Actor, type AuditDb } from "./audit";
import { checkRow, fail, isFailure, newId, saved, text, type PanelResult, type Saved } from "./panel";
import { countRows, searchLike } from "./panel-lists";
import { machineSerialRecord, readCatalog, readMachineSerials } from "./read";
import * as s from "./schema";

/**
 * MAKINE SERI NUMARALARI SUNUCUDA (veritabani modu; KARARLAR K-132;
 * docs/SUNUCU.md › 11 › SAP seri numarasi okuma, IS-KURALLARI › 29)
 *
 * Satilmis makinelerin seri numarasi, Zenweld'den cikis tarihi ve alicisi
 * SAP satis kayitlarindan okunur ve machine_serials'a yazilir:
 * - Zamanlanmis is (syncMachineSerials): kaynak bir kez okunur; okuma
 *   sap_sync_runs'a "serials" turuyle yazilir. Gecersiz okumada ya da
 *   kaynaga ulasilamazsa tabloya dokunulmaz.
 * - Okuma kayit silmez: satis gecmisi kaybolmaz. Yeni seri numarasi eklenir,
 *   degisen kayit guncellenir (packages/data › serials.ts › mergeSerial).
 * - Kaynak bugun deneme dosyasidir (SAP_SERI_DOSYASI); SAP baglanti
 *   bilgileri gelince SAP'tan okuyan kaynak eklenir, gerisi degismez.
 * - Panel ayni kurallarla dosya yukler, elle kayit ekler ve duzeltir
 *   (Teknik Servis › Seri Numaralari).
 */

type Database = NodePgDatabase<typeof s>;
type Input = Record<string, unknown>;
type Row = typeof s.machineSerials.$inferSelect;

/** Ayni anda tek okuma uygulansin diye veritabani kilidinin numarasi. */
const LOCK_KEY = 82132;
const ABANDONED_MINUTES = 30;
const BATCH = 500;

const stale = tr.panel.staleRecord;
const notFound = tr.panel.recordNotFound;
const invalid = () => fail(400, tr.panel.invalidRequest);
const bySerial = (serials: string[]) => inArray(sql`upper(${s.machineSerials.serialNumber})`, serials);

/* ------------------------------ Yazma ------------------------------ */

/** Eslemenin baktigi kayitlar: sitenin urunleri, bayilerin VKN'leri, okumadaki siparis numaralarindan sitede olanlar. */
async function matchContext(db: AuditDb, orderCodes: string[]): Promise<SerialMatchContext> {
  const { products } = await readCatalog(db);
  const dealers = await db.select({ id: s.dealers.id, taxNumber: s.dealers.taxNumber }).from(s.dealers);
  const found = new Set<string>();
  for (let i = 0; i < orderCodes.length; i += BATCH) {
    const rows = await db.select({ code: s.orders.code }).from(s.orders).where(inArray(s.orders.code, orderCodes.slice(i, i + BATCH)));
    rows.forEach((r) => found.add(r.code));
  }
  return { products, dealers: dealers.map((d) => ({ id: d.id, taxNumber: d.taxNumber ?? undefined })), orderCodes: found };
}

const columnsOf = (m: MachineSerial, runId?: number) => ({
  id: m.id,
  serialNumber: m.serialNumber,
  sapItemCode: m.sapItemCode,
  itemName: m.itemName ?? null,
  productId: m.productId ?? null,
  variantId: m.variantId ?? null,
  soldAt: m.soldAt ?? null,
  sapDocNo: m.sapDocNo ?? null,
  buyerName: m.buyerName ?? null,
  buyerTaxNumber: m.buyerTaxNumber ?? null,
  buyerKind: m.buyerKind,
  buyerKindManual: m.buyerKindManual ?? false,
  dealerId: m.dealerId ?? null,
  orderCode: m.orderCode ?? null,
  source: m.source,
  ...(runId === undefined ? {} : { syncRunId: runId }),
  createdAt: new Date(m.createdAt),
  updatedAt: new Date(m.updatedAt ?? m.createdAt),
});

async function writeSerials(db: AuditDb, rows: MachineSerial[], runId?: number): Promise<void> {
  const t = s.machineSerials;
  for (let i = 0; i < rows.length; i += BATCH) {
    await db
      .insert(t)
      .values(rows.slice(i, i + BATCH).map((m) => columnsOf(m, runId)))
      .onConflictDoUpdate({
        target: t.id,
        set: {
          sapItemCode: sql`excluded.sap_item_code`,
          itemName: sql`excluded.item_name`,
          productId: sql`excluded.product_id`,
          variantId: sql`excluded.variant_id`,
          soldAt: sql`excluded.sold_at`,
          sapDocNo: sql`excluded.sap_doc_no`,
          buyerName: sql`excluded.buyer_name`,
          buyerTaxNumber: sql`excluded.buyer_tax_number`,
          buyerKind: sql`excluded.buyer_kind`,
          dealerId: sql`excluded.dealer_id`,
          orderCode: sql`excluded.order_code`,
          source: sql`excluded.source`,
          ...(runId === undefined ? {} : { syncRunId: sql`excluded.sync_run_id` }),
          updatedAt: sql`excluded.updated_at`,
        },
      });
  }
}

/**
 * Okunan satirlari tabloya uygular (SAP okumasi ve panelden dosya yukleme).
 * Cagiran bir islem (transaction) icinde cagirir. Kayit silinmez.
 */
export async function importSerials(
  db: AuditDb,
  drafts: SerialDraft[],
  source: SerialSource,
  at: Date,
  runId?: number,
): Promise<{ added: number; updated: number; unchanged: number }> {
  const serials = drafts.map((d) => d.serialNumber);
  const current: MachineSerial[] = [];
  for (let i = 0; i < serials.length; i += BATCH) {
    const rows = await db.select().from(s.machineSerials).where(bySerial(serials.slice(i, i + BATCH)));
    current.push(...rows.map(machineSerialRecord));
  }
  const orderCodes = [...new Set(drafts.flatMap((d) => (d.orderCode ? [d.orderCode] : [])))];
  const context = await matchContext(db, orderCodes);
  const result = applySerialRead(current, drafts, context, source, at.toISOString(), () => newId("ms"));
  await writeSerials(db, result.rows, runId);
  return { added: result.added, updated: result.updated, unchanged: result.unchanged };
}

/* ------------------------------ SAP okumasi ------------------------------ */

/** Seri numaralarinin okundugu yer. */
export interface SerialReadSource {
  read(): Promise<SapSerialLine[]>;
}

export type SerialSyncResult =
  | { status: "success"; runId: number; rowsRead: number; added: number; updated: number }
  | { status: "failed"; runId: number; error: string };

export async function syncMachineSerials(db: Database, source: SerialReadSource): Promise<SerialSyncResult> {
  await db
    .update(s.sapSyncRuns)
    .set({ status: "failed", finishedAt: new Date(), error: "Yarıda kaldı (okuma tamamlanamadı)." })
    .where(
      and(
        eq(s.sapSyncRuns.kind, "serials"),
        eq(s.sapSyncRuns.status, "running"),
        lt(s.sapSyncRuns.startedAt, sql`now() - make_interval(mins => ${ABANDONED_MINUTES})`),
      ),
    );
  const [run] = await db.insert(s.sapSyncRuns).values({ kind: "serials" }).returning({ id: s.sapSyncRuns.id });
  const finish = (values: Partial<typeof s.sapSyncRuns.$inferInsert>) =>
    db
      .update(s.sapSyncRuns)
      .set({ finishedAt: new Date(), ...values })
      .where(eq(s.sapSyncRuns.id, run.id));

  try {
    const drafts = readSapSerials(await source.read());
    const counts = await db.transaction(async (tx) => {
      const lock = await tx.execute<{ locked: boolean }>(sql`SELECT pg_try_advisory_xact_lock(${LOCK_KEY}) AS locked`);
      if (!lock.rows[0].locked) throw new Error("Başka bir seri numarası okuması sürüyor; bu okuma uygulanmadı.");
      return importSerials(tx, drafts, "sap", new Date(), run.id);
    });
    await finish({ status: "success", rowsRead: drafts.length });
    return { status: "success", runId: run.id, rowsRead: drafts.length, added: counts.added, updated: counts.updated };
  } catch (error) {
    // Drizzle sorgu hatasini sarar; asil hata (PostgreSQL) cause'tadir.
    const cause = (error as { cause?: unknown }).cause ?? error;
    const message = cause instanceof Error ? cause.message : String(cause);
    await finish({ status: "failed", error: message });
    return { status: "failed", runId: run.id, error: message };
  }
}

/** Deneme dosyasi (SAP baglanmadan once); bicimi packages/data › parseSerialCsv. */
export function fileSerialSource(path: string): SerialReadSource {
  return {
    async read() {
      let content: string;
      try {
        content = await readFile(path, "utf8");
      } catch {
        throw new Error(`Seri numarası dosyası okunamadı: ${path}`);
      }
      return parseSerialCsv(content);
    },
  };
}

/**
 * Ortam degiskenlerinden kaynak; tanimli degilse null (is calismaz).
 * - SAP_SERI_DOSYASI: deneme dosyasi; goreli yol sitenin klasorune gore.
 * SAP baglantisi gelince onun ayarlari burada once denenir.
 */
export function serialSourceFromEnv(env: Record<string, string | undefined> = process.env): SerialReadSource | null {
  if (env.SAP_SERI_DOSYASI) return fileSerialSource(resolve(env.SAP_SERI_DOSYASI));
  return null;
}

/* ------------------------------ Panel: okuma ------------------------------ */

export type SerialListState = "unmatched" | SerialBuyerKind;

export interface SerialListFilter {
  /** Seri no, kalem kodu ve adi, alici, VKN, belge no */
  q?: string;
  state?: SerialListState;
  page: number;
}

export interface SerialListPage extends ListPage<MachineSerial> {
  /** Butun kayitlar */
  all: number;
  /** Urunu ya da alicisi belli olmayan kayitlar */
  unmatched: number;
  /** Son SAP okumasi (yalnizca veritabani modunda) */
  lastRead?: { at: string; status: string; rowsRead?: number; error?: string };
}

const unmatchedWhere = () => or(isNull(s.machineSerials.productId), eq(s.machineSerials.buyerKind, "unknown"));

function serialWhere(filter: Omit<SerialListFilter, "page">): SQL | undefined {
  const t = s.machineSerials;
  return and(
    filter.state === "unmatched" ? unmatchedWhere() : filter.state ? eq(t.buyerKind, filter.state) : undefined,
    searchLike([t.serialNumber, t.sapItemCode, t.itemName, t.buyerName, t.buyerTaxNumber, t.sapDocNo], filter.q),
  );
}

/** Seri Numaralari ekrani: bir sayfa (yeniden eskiye), sayilar ve son SAP okumasi. */
export async function readSerialsPage(db: AuditDb, filter: SerialListFilter): Promise<SerialListPage> {
  const where = serialWhere(filter);
  const total = await countRows(db, s.machineSerials, where);
  const w = pageWindow(total, filter.page);
  const [run] = await db
    .select()
    .from(s.sapSyncRuns)
    .where(and(eq(s.sapSyncRuns.kind, "serials"), ne(s.sapSyncRuns.status, "running")))
    .orderBy(desc(s.sapSyncRuns.startedAt))
    .limit(1);
  const t = s.machineSerials;
  const rows = total
    ? await db.select().from(t).where(where).orderBy(desc(t.createdAt), desc(t.serialNumber)).limit(w.limit).offset(w.offset)
    : [];
  return {
    // Panelin okudugu kayit son degisiklik aniyla gelir (K-99).
    rows: rows.map((r) => ({ ...machineSerialRecord(r), updatedAt: r.updatedAt.toISOString() })),
    total,
    page: w.page,
    all: await countRows(db, s.machineSerials),
    unmatched: await countRows(db, s.machineSerials, unmatchedWhere()),
    lastRead: run && {
      at: (run.finishedAt ?? run.startedAt).toISOString(),
      status: run.status,
      rowsRead: run.rowsRead ?? undefined,
      error: run.error ?? undefined,
    },
  };
}

/* ------------------------------ Panel: yazma ------------------------------ */

/** Panelden dosya yukleme: {text, fileName}. Dosya butun olarak kabul ya da reddedilir. */
export async function adminImportSerials(
  db: AuditDb,
  actor: Actor,
  input: Input,
  at: Date,
): Promise<PanelResult<{ added: number; updated: number; unchanged: number }>> {
  if (typeof input.text !== "string") return invalid();
  if (input.text.length > SERIAL_FILE_MAX_CHARS) return fail(400, SERIAL_ERRORS.tooLarge);
  let drafts: SerialDraft[];
  try {
    drafts = readSapSerials(parseSerialCsv(input.text));
  } catch (error) {
    return fail(400, error instanceof Error ? error.message : SERIAL_ERRORS.header);
  }
  const counts = await importSerials(db, drafts, "panel", at);
  await writeAudit(
    db,
    actor,
    { action: "create", entityType: "machine_serials", entityId: "dosya", entityLabel: text(input.fileName, 200) || "dosya", changes: counts },
    at,
  );
  return { ok: true, ...counts };
}

const FORM_FIELDS = [
  "serialNumber",
  "productId",
  "soldAt",
  "sapDocNo",
  "buyerName",
  "buyerTaxNumber",
  "buyerKind",
  "dealerId",
  "orderCode",
] as const satisfies readonly (keyof MachineSerial)[];

const KINDS: SerialBuyerKind[] = ["dealer", "customer", "unknown"];

/**
 * Elle ekleme (id yok) ya da duzeltme. SAP'tan gelen kayitta yalnizca urun
 * eslesmesi ve alici turu (bayisiyle) degisir; diger alanlar SAP'tan gelir
 * ve tarayicidan geleni yok sayilir. Kodu sitede bir urunle eslesen SAP
 * kaydinda urun de koddan gelir (serialProductLock).
 */
export async function adminSaveSerial(db: AuditDb, actor: Actor, input: Input, at: Date): Promise<PanelResult<{ id: string } & Saved>> {
  const buyerKind = KINDS.find((k) => k === input.buyerKind);
  if (!buyerKind) return invalid();
  await db.execute(sql`select pg_advisory_xact_lock(hashtext('service.serials'))`);

  const isNew = input.id === undefined || input.id === null || input.id === "";
  let row: Row | undefined;
  if (!isNew) {
    const id = text(input.id, 100);
    const [found] = id ? await db.select().from(s.machineSerials).where(eq(s.machineSerials.id, id)).for("update") : [];
    const checked = checkRow(found, input, notFound, stale);
    if (isFailure(checked)) return checked;
    row = checked;
  }
  const existing = row && machineSerialRecord(row);
  const fromSap = existing?.source === "sap";
  const { products } = await readCatalog(db);
  const form: SerialForm = {
    serialNumber: fromSap ? existing.serialNumber : text(input.serialNumber, 100),
    productId: serialProductLock(existing, products) ?? (text(input.productId, 100) || undefined),
    soldAt: fromSap ? existing.soldAt : text(input.soldAt, 10) || undefined,
    sapDocNo: fromSap ? existing.sapDocNo : text(input.sapDocNo, 100) || undefined,
    buyerName: fromSap ? existing.buyerName : text(input.buyerName, 200) || undefined,
    buyerTaxNumber: fromSap ? existing.buyerTaxNumber : text(input.buyerTaxNumber, 20) || undefined,
    buyerKind,
    dealerId: buyerKind === "dealer" ? text(input.dealerId, 100) || undefined : undefined,
    orderCode: fromSap ? existing.orderCode : text(input.orderCode, 50) || undefined,
  };

  const serialNumber = normalizeSerial(form.serialNumber);
  const [taken] = serialNumber
    ? await db
        .select({ id: s.machineSerials.id })
        .from(s.machineSerials)
        .where(and(bySerial([serialNumber]), ne(s.machineSerials.id, row?.id ?? "")))
    : [];
  const product = form.productId ? products.find((p) => p.id === form.productId) : undefined;
  const [dealer] = form.dealerId ? await db.select({ id: s.dealers.id }).from(s.dealers).where(eq(s.dealers.id, form.dealerId)) : [];
  const problem = serialFormError(form, { serialTaken: Boolean(taken), productExists: Boolean(product), dealerExists: Boolean(dealer) });
  if (problem || !product) return fail(400, problem ?? SERIAL_ERRORS.productRequired);

  const next = serialFromForm(form, product, existing, at.toISOString(), () => newId("ms"));
  const changes = existing
    ? changedFields(existing, next, FORM_FIELDS)
    : Object.fromEntries(FORM_FIELDS.map((key) => [key, next[key] ?? null]));
  if (row && !Object.keys(changes).length) return { ok: true, updatedAt: row.updatedAt.toISOString(), id: row.id };

  if (row) {
    // Kimlik ve olusturulma ani degismez (bos birakilan kolon yazilmaz).
    await db
      .update(s.machineSerials)
      .set({ ...columnsOf(next), id: undefined, createdAt: undefined })
      .where(eq(s.machineSerials.id, row.id));
  } else {
    await db.insert(s.machineSerials).values(columnsOf(next));
  }
  await writeAudit(
    db,
    actor,
    { action: row ? "update" : "create", entityType: "machine_serials", entityId: next.id, entityLabel: next.serialNumber, changes },
    at,
  );
  return { ...saved(at), id: next.id };
}

/** Yalnizca panelden eklenen kayit silinir; SAP'tan gelen bir sonraki okumada yeniden gelirdi. */
export async function adminDeleteSerial(db: AuditDb, actor: Actor, input: Input, at: Date): Promise<PanelResult> {
  const id = text(input.id, 100);
  const [found] = id ? await db.select().from(s.machineSerials).where(eq(s.machineSerials.id, id)).for("update") : [];
  const row = checkRow(found, input, notFound, stale);
  if (isFailure(row)) return row;
  if (row.source === "sap") return fail(400, SERIAL_ERRORS.sapNotDeletable);
  await db.delete(s.machineSerials).where(eq(s.machineSerials.id, row.id));
  await writeAudit(
    db,
    actor,
    {
      action: "delete",
      entityType: "machine_serials",
      entityId: row.id,
      entityLabel: row.serialNumber,
      changes: { ...machineSerialRecord(row), updatedAt: undefined },
    },
    at,
  );
  return { ok: true };
}

/** "Eşleşmeleri yenile": butun kayitlarda eksik urun ve alici eslesmelerini tamamlar (rematchSerial). */
export async function adminRematchSerials(db: AuditDb, actor: Actor, _input: Input, at: Date): Promise<PanelResult<{ updated: number }>> {
  await db.execute(sql`select pg_advisory_xact_lock(hashtext('service.serials'))`);
  const current = await readMachineSerials(db);
  const orderCodes = [...new Set(current.flatMap((m) => (m.orderCode ? [m.orderCode] : [])))];
  const context = await matchContext(db, orderCodes);
  const changed = current.flatMap((m) => rematchSerial(m, context, at.toISOString()) ?? []);
  await writeSerials(db, changed);
  if (changed.length) {
    await writeAudit(
      db,
      actor,
      { action: "update", entityType: "machine_serials", entityId: "esleme", entityLabel: "Eşleşmeleri yenile", changes: { updated: changed.length } },
      at,
    );
  }
  return { ok: true, updated: changed.length };
}
