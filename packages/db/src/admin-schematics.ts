import { and, eq, max, ne, sql } from "drizzle-orm";
import {
  SCHEMATIC_TITLE_MAX,
  applySchematicImport,
  cleanSchematicParts,
  parseSchematicParts,
  schematicDraftError,
  schematicRowsError,
  schematicTitleKey,
  type SchematicImportRow,
  type SchematicPart,
} from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { writeAudit, type Actor, type AuditDb } from "./audit";
import { checkRow, fail, isFailure, newId, saved, text, unchanged, type PanelResult, type Saved } from "./panel";
import { readSchematics, readSpareParts } from "./read";
import * as s from "./schema";

/**
 * PANEL › YEDEK PARCA VE SEMALAR › PATLAK SEMALAR SUNUCUDA (veritabani
 * modu; KARARLAR K-151; kurallar packages/data › schematics.ts)
 *
 * Sema eklenir, adi, gorseli ve numaralari (parca, yer) degistirilir,
 * silinir; numaralar Excel'le de yuklenir. Gorsel once panelin dosya
 * yukleme ucuyla depoya yazilir (/api/yonetim/dosya), semaya adresi
 * kaydedilir. Ekran acildiktan sonra degismis sema kaydedilmez (409); her
 * degisiklik islem kaydina yazilir. Ayni anda gelen iki islem sirayla
 * yapilir.
 */

type Input = Record<string, unknown>;
const notFound = tr.panel.recordNotFound;
const stale = tr.panel.staleRecord;

/** Ayni anda gelen iki sema islemi sirayla yapilir (veritabani kilidi). */
const serialize = (db: AuditDb) => db.execute(sql`select pg_advisory_xact_lock(hashtext('service.schematics'))`);

/** Panel › Yedek Parca ve Semalar: butun parcalar ve semalar (semalar son degisiklik anlariyla). */
export async function readSparePartsPanel(db: AuditDb) {
  return { spareParts: await readSpareParts(db), schematics: await readSchematics(db, undefined, true) };
}

async function lockSchematic(db: AuditDb, input: Input) {
  const id = text(input.id, 100);
  const [found] = id ? await db.select().from(s.schematics).where(eq(s.schematics.id, id)).for("update") : [];
  return checkRow(found, input, notFound, stale);
}

async function partsOf(db: AuditDb, id: string): Promise<SchematicPart[]> {
  const rows = await db.select().from(s.schematicParts).where(eq(s.schematicParts.schematicId, id));
  return cleanSchematicParts(rows.map((p) => (p.x !== null && p.y !== null ? { number: p.number, partId: p.partId, x: p.x, y: p.y } : { number: p.number, partId: p.partId })));
}

/** Modelin bir sonraki sema sirasi. */
async function nextPosition(db: AuditDb, productId: string): Promise<number> {
  const [row] = await db.select({ last: max(s.schematics.position) }).from(s.schematics).where(eq(s.schematics.productId, productId));
  return (row?.last ?? -1) + 1;
}

/** Islem kaydi icin numaralardaki degisiklik: eklenen, silinen, parcasi ya da yeri degisen numaralar. */
function numberChanges(before: readonly SchematicPart[], after: readonly SchematicPart[]) {
  const changes = { eklenen: [] as number[], silinen: [] as number[], parca: [] as number[], yer: [] as number[] };
  for (const p of after) {
    const old = before.find((b) => b.number === p.number);
    if (!old) changes.eklenen.push(p.number);
    else {
      if (old.partId !== p.partId) changes.parca.push(p.number);
      if (old.x !== p.x || old.y !== p.y) changes.yer.push(p.number);
    }
  }
  for (const b of before) if (!after.some((p) => p.number === b.number)) changes.silinen.push(b.number);
  return Object.fromEntries(Object.entries(changes).filter(([, list]) => list.length));
}

const partRows = (schematicId: string, parts: readonly SchematicPart[]) =>
  parts.map((p) => ({ schematicId, number: p.number, partId: p.partId, x: p.x ?? null, y: p.y ?? null }));

/**
 * Sema: {productId, title, imageUrl?, parts: [{number, partId, x?, y?}]}
 * (+ id, updatedAt duzenlemede; model degismez). Numaralarin tamami gelir
 * ve kayittakilerin yerine yazilir.
 */
export async function adminSaveSchematic(db: AuditDb, actor: Actor, input: Input, at: Date): Promise<PanelResult<{ id: string } & Saved>> {
  const parts = parseSchematicParts(input.parts);
  const rawImage = input.imageUrl;
  if (!parts || (rawImage !== undefined && rawImage !== null && typeof rawImage !== "string")) return fail(400, tr.panel.invalidRequest);
  const imageUrl = typeof rawImage === "string" && rawImage.trim() ? rawImage.trim().slice(0, 500) : undefined;
  await serialize(db);
  const isNew = input.id === undefined || input.id === null || input.id === "";
  let row: typeof s.schematics.$inferSelect | undefined;
  if (!isNew) {
    const checked = await lockSchematic(db, input);
    if (isFailure(checked)) return checked;
    row = checked;
  }
  const productId = row?.productId ?? text(input.productId, 100);
  const [product] = productId ? await db.select({ name: s.products.name }).from(s.products).where(eq(s.products.id, productId)) : [];
  const id = row?.id ?? newId("sema");
  const others = await db
    .select({ productId: s.schematics.productId, title: s.schematics.title })
    .from(s.schematics)
    .where(and(eq(s.schematics.productId, productId), ne(s.schematics.id, id)));
  const draft = { productId, title: text(input.title, SCHEMATIC_TITLE_MAX + 10).replace(/\s+/g, " "), imageUrl, parts };
  const problem = schematicDraftError(draft, { productExists: Boolean(product), spareParts: await readSpareParts(db), others, allowDataUrl: false });
  if (problem) return fail(400, problem);
  // schematicDraftError urunun varligini denetledi.
  if (!product) return fail(400, tr.panel.invalidRequest);

  const next = cleanSchematicParts(parts);
  const before = row ? await partsOf(db, id) : [];
  const changes: Record<string, unknown> = { ...numberChanges(before, next) };
  if (row?.title !== draft.title) changes.title = row ? [row.title, draft.title] : draft.title;
  if ((row?.imageUrl ?? undefined) !== imageUrl) changes.imageUrl = row ? [row.imageUrl, imageUrl ?? null] : (imageUrl ?? null);
  if (row && !Object.keys(changes).length) return { ...unchanged(row), id };

  if (row) await db.update(s.schematics).set({ title: draft.title, imageUrl: imageUrl ?? null, updatedAt: at }).where(eq(s.schematics.id, id));
  else {
    const position = await nextPosition(db, productId);
    await db.insert(s.schematics).values({ id, productId, title: draft.title, imageUrl: imageUrl ?? null, position, createdAt: at, updatedAt: at });
  }
  await db.delete(s.schematicParts).where(eq(s.schematicParts.schematicId, id));
  if (next.length) await db.insert(s.schematicParts).values(partRows(id, next));
  await writeAudit(db, actor, { action: row ? "update" : "create", entityType: "schematics", entityId: id, entityLabel: `${product.name} · ${draft.title}`, changes }, at);
  return { ...saved(at), id };
}

/** {id, updatedAt}: sema numaralariyla birlikte silinir. Gorsel dosyasi depoda kalir. */
export async function adminDeleteSchematic(db: AuditDb, actor: Actor, input: Input, at: Date): Promise<PanelResult> {
  await serialize(db);
  const row = await lockSchematic(db, input);
  if (isFailure(row)) return row;
  const numbers = (await partsOf(db, row.id)).length;
  const [product] = await db.select({ name: s.products.name }).from(s.products).where(eq(s.products.id, row.productId));
  await db.delete(s.schematics).where(eq(s.schematics.id, row.id));
  await writeAudit(
    db,
    actor,
    { action: "delete", entityType: "schematics", entityId: row.id, entityLabel: `${product?.name ?? row.productId} · ${row.title}`, changes: { title: row.title, imageUrl: row.imageUrl, numaralar: numbers } },
    at,
  );
  return { ok: true };
}

/**
 * Panel › Yedek Parca ve Semalar › sema numaralarini Excel'le yukleme:
 * {rows: [{productId, title, number, partId}]}. Tarayici dosyayi okur;
 * sunucu satirlari yeniden denetler. Modelde o adla sema yoksa gorselsiz
 * acilir; numara varsa parcasi degisir (yeri korunur), yoksa yeri
 * isaretlenmemis olarak eklenir. Dosyada olmayan sema ve numara silinmez.
 * Hata varsa hicbir satir yazilmaz.
 */
export async function adminImportSchematicNumbers(
  db: AuditDb,
  actor: Actor,
  input: Input,
  at: Date,
): Promise<PanelResult<{ schematics: number; added: number; updated: number; unchanged: number }>> {
  const rows = Array.isArray(input.rows) ? input.rows : [];
  await serialize(db);
  const productIds = new Set((await db.select({ id: s.products.id }).from(s.products)).map((p) => p.id));
  const problem = schematicRowsError(rows, productIds, await readSpareParts(db));
  if (problem) return fail(400, problem);
  const typed = (rows as SchematicImportRow[]).map((r) => ({ productId: r.productId, title: r.title.trim().replace(/\s+/g, " "), number: r.number, partId: r.partId }));
  const existing = await readSchematics(db, [...new Set(typed.map((r) => r.productId))]);
  const next = applySchematicImport(existing, typed, () => newId("sema"));
  const counts = { schematics: 0, added: 0, updated: 0, unchanged: 0 };
  for (const row of typed) {
    const old = existing.find((e) => e.productId === row.productId && schematicTitleKey(e.title) === schematicTitleKey(row.title))?.parts.find((p) => p.number === row.number);
    if (!old) counts.added++;
    else if (old.partId === row.partId) counts.unchanged++;
    else counts.updated++;
  }
  const positions = new Map<string, number>();
  for (const schematic of next) {
    const before = existing.find((e) => e.id === schematic.id);
    if (!before) {
      const position = positions.get(schematic.productId) ?? (await nextPosition(db, schematic.productId));
      positions.set(schematic.productId, position + 1);
      await db.insert(s.schematics).values({ id: schematic.id, productId: schematic.productId, title: schematic.title, imageUrl: null, position, createdAt: at, updatedAt: at });
      await db.insert(s.schematicParts).values(partRows(schematic.id, schematic.parts));
      counts.schematics++;
      continue;
    }
    const added = schematic.parts.filter((p) => !before.parts.some((b) => b.number === p.number));
    const changed = schematic.parts.filter((p) => before.parts.some((b) => b.number === p.number && b.partId !== p.partId));
    if (added.length) await db.insert(s.schematicParts).values(partRows(schematic.id, added));
    for (const part of changed) {
      await db
        .update(s.schematicParts)
        .set({ partId: part.partId })
        .where(and(eq(s.schematicParts.schematicId, schematic.id), eq(s.schematicParts.number, part.number)));
    }
    if (added.length || changed.length) await db.update(s.schematics).set({ updatedAt: at }).where(eq(s.schematics.id, schematic.id));
  }
  await writeAudit(
    db,
    actor,
    {
      action: "update",
      entityType: "schematics",
      entityId: "excel",
      entityLabel: "Excel yüklemesi",
      changes: { yeni_sema: counts.schematics, eklenen: counts.added, guncellenen: counts.updated, degismeyen: counts.unchanged },
    },
    at,
  );
  return { ok: true, ...counts };
}
