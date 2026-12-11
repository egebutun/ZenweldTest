import { and, eq, inArray, notInArray, sql } from "drizzle-orm";
import {
  INVOICE_NOTE_MAX,
  invoiceDecisionError,
  invoiceDecisionFields,
  normalizeSerial,
  isInvoiceDecision,
  type ForceSeller,
  type MachineSerial,
  type WarrantyRecord,
} from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { changedFields, writeAudit, type Actor, type AuditDb } from "./audit";
import { checkRow, fail, isFailure, saved, text, unchanged, type PanelResult, type Saved } from "./panel";
import { machineSerialRecord, readWarranties } from "./read";
import * as s from "./schema";

/**
 * FATURA KONTROL SUNUCUDA (veritabani modu; adim 2.3; KARARLAR K-133, K-142;
 * kurallar packages/data › invoice-check.ts)
 *
 * Yonetici (panel) ve merkez servis (teknik servis paneli) ayni veriyi
 * okur ve ayni karari yazar. Uyarilar ve liste sirasi ekranda, tarayicidaki
 * ortak kuralla hesaplanir; sunucu kayitlari ve makinelerin satis kayitlarini
 * verir. Karar kaydi kilitler (baskasi o arada degistirdiyse 409) ve islem
 * kaydina yazar.
 */

interface InvoiceCheckData {
  /** Faturayla yapilmis kayitlar (son degisiklik anlariyla) */
  warranties: WarrantyRecord[];
  /** Bu kayitlarin makinelerinin satis kayitlari */
  serials: MachineSerial[];
  /** Acik servis talebi olan makineler (buyuk harf): kontrol sirasinda once (K-143) */
  openSerials: string[];
  /** Listedeki faturalarda satici olarak gecen Force bayileri (ad, VKN; K-166) */
  forceSellers: ForceSeller[];
}

export async function readInvoiceChecks(db: AuditDb): Promise<InvoiceCheckData> {
  const t = s.warranties;
  const warranties = await readWarranties(db, eq(t.proof, "invoice"));
  if (!warranties.length) return { warranties: [], serials: [], openSerials: [], forceSellers: [] };
  const ids = warranties.map((w) => w.id);
  const stamps = await db.select({ id: t.id, updatedAt: t.updatedAt }).from(t).where(inArray(t.id, ids));
  const updatedAt = new Map(stamps.map((r) => [r.id, r.updatedAt.toISOString()]));
  const serialNumbers = [...new Set(warranties.map((w) => normalizeSerial(w.serialNumber)))];
  const serials = await db
    .select()
    .from(s.machineSerials)
    .where(inArray(sql`upper(${s.machineSerials.serialNumber})`, serialNumbers));
  const open = await db
    .select({ serial: sql<string>`upper(${s.serviceRequests.serialNumber})` })
    .from(s.serviceRequests)
    .where(and(inArray(sql`upper(${s.serviceRequests.serialNumber})`, serialNumbers), notInArray(s.serviceRequests.status, ["done", "cancelled"])));
  const sellerVkns = [...new Set(warranties.map((w) => w.sellerTaxNumber).filter((v): v is string => Boolean(v)))];
  const sellers = sellerVkns.length
    ? await db
        .select({ name: s.dealers.name, taxNumber: s.dealers.taxNumber })
        .from(s.dealers)
        .where(and(eq(s.dealers.forceDealer, true), inArray(s.dealers.taxNumber, sellerVkns)))
    : [];
  return {
    warranties: warranties.map((w) => ({ ...w, updatedAt: updatedAt.get(w.id) })),
    serials: serials.map(machineSerialRecord),
    openSerials: [...new Set(open.map((r) => r.serial))],
    forceSellers: sellers.map((d) => ({ name: d.name, taxNumber: d.taxNumber ?? "" })),
  };
}

/** Panelden yoneticinin karari. */
export const adminDecideInvoice = (db: AuditDb, actor: Actor, input: Record<string, unknown>, at: Date) =>
  decideInvoiceCheck(db, actor, `Yönetici · ${actor.name}`, input, at);

/**
 * Karar: {id, updatedAt, decision: approve | reject | request, note}. by:
 * kararin kayitta gorunen sahibi ("Yönetici · Ad", "Merkez servis · Ad").
 */
export async function decideInvoiceCheck(
  db: AuditDb,
  actor: Actor,
  by: string,
  input: Record<string, unknown>,
  at: Date,
): Promise<PanelResult<Saved>> {
  if (!isInvoiceDecision(input.decision)) return fail(400, tr.panel.invalidRequest);
  const note = text(input.note, INVOICE_NOTE_MAX);
  const id = text(input.id, 100);
  const [found] = id ? await db.select().from(s.warranties).where(eq(s.warranties.id, id)).for("update") : [];
  const row = checkRow(found, input, tr.panel.recordNotFound, tr.panel.staleRecord);
  if (isFailure(row)) return row;
  const problem = invoiceDecisionError({ proof: (row.proof ?? undefined) as WarrantyRecord["proof"] }, input.decision, note);
  if (problem) return fail(400, problem);
  const fields = invoiceDecisionFields(input.decision, note, by, at);
  const next = { checkStatus: fields.check, checkNote: fields.checkNote ?? null, checkedAt: at, checkedBy: fields.checkedBy };
  const changes = changedFields(row, { ...row, ...next }, ["checkStatus", "checkNote"]);
  if (Object.keys(changes).length === 0) return unchanged(row);
  await db
    .update(s.warranties)
    .set({ ...next, updatedAt: at })
    .where(eq(s.warranties.id, row.id));
  await writeAudit(
    db,
    actor,
    { action: "update", entityType: "warranties", entityId: row.id, entityLabel: row.serialNumber, changes: { ...changes, checkedBy: [row.checkedBy, by] } },
    at,
  );
  return saved(at);
}
