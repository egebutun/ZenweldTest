import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import {
  applySerialRead,
  parseSerialCsv,
  readSapSerials,
  rematchSerial,
  type MachineSerial,
  type SapSerialLine,
  type SerialDraft,
  type SerialMatchContext,
} from "@zenweld/data";
import type { AuditDb } from "./audit";
import { newId } from "./panel";
import { readCatalog, readMachineSerials } from "./read";
import * as s from "./schema";
import { runSapRead, type SapRunResult } from "./sap-runs";

/**
 * MAKINE SERI NUMARALARI SUNUCUDA (veritabani modu; KARARLAR K-132;
 * docs/SUNUCU.md › 11 › SAP seri numarasi okuma, IS-KURALLARI › 29)
 *
 * Satilmis makinelerin seri numarasi, Zenweld'den cikis tarihi ve alicisi
 * SAP satis kayitlarindan okunur ve machine_serials'a yazilir. Sistemin
 * arka plan verisidir: veritabani modunda panelde gosterilmez, panelden
 * eklenmez ve duzenlenmez; garanti kaydi ve servis kullanir.
 * - Zamanlanmis is (syncMachineSerials): kaynak bir kez okunur; okuma
 *   sap_sync_runs'a "serials" turuyle yazilir (ortak iskelet: sap-runs.ts). Gecersiz okumada ya da
 *   kaynaga ulasilamazsa tabloya dokunulmaz.
 * - Okuma kayit silmez: satis gecmisi kaybolmaz. Yeni seri numarasi eklenir,
 *   degisen kayit guncellenir (packages/data › serials.ts › mergeSerial).
 *   Okumada gelmeyen kayitlarin eslesmesi de yenilenir (siteye sonradan
 *   eklenen urun, Bayiler'e sonradan girilen VKN).
 * - Kaynak bugun deneme dosyasidir (SAP_SERI_DOSYASI); SAP ekibi SAP'nin
 *   veritabaninda satis kayitlarinin gorunumunu (view) hazirlayinca oradan
 *   okuyan kaynak eklenir, gerisi degismez.
 */

const BATCH = 500;

/** Eslemenin baktigi kayitlar: sitenin urunleri ve bayilerin VKN'leri. */
async function matchContext(db: AuditDb): Promise<SerialMatchContext> {
  const { products } = await readCatalog(db);
  const dealers = await db.select({ id: s.dealers.id, taxNumber: s.dealers.taxNumber }).from(s.dealers);
  return { products, dealers: dealers.map((d) => ({ id: d.id, taxNumber: d.taxNumber ?? undefined })) };
}

const columnsOf = (m: MachineSerial, at: Date, runId?: number) => ({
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
  dealerId: m.dealerId ?? null,
  orderCode: m.orderCode ?? null,
  ...(runId === undefined ? {} : { syncRunId: runId }),
  createdAt: new Date(m.createdAt),
  updatedAt: at,
});

async function writeSerials(db: AuditDb, rows: MachineSerial[], at: Date, runId?: number): Promise<void> {
  const t = s.machineSerials;
  for (let i = 0; i < rows.length; i += BATCH) {
    await db
      .insert(t)
      .values(rows.slice(i, i + BATCH).map((m) => columnsOf(m, at, runId)))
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
          ...(runId === undefined ? {} : { syncRunId: sql`excluded.sync_run_id` }),
          updatedAt: sql`excluded.updated_at`,
        },
      });
  }
}

/**
 * Okunan satirlari tabloya uygular ve okumada gelmeyen kayitlarin
 * eslesmesini yeniler. Cagiran bir islem (transaction) icinde cagirir. Kayit
 * silinmez. updated: okumayla degisen ve eslesmesi yenilenen kayitlar.
 */
export async function importSerials(
  db: AuditDb,
  drafts: SerialDraft[],
  at: Date,
  runId?: number,
): Promise<{ added: number; updated: number; unchanged: number }> {
  const current = await readMachineSerials(db);
  const context = await matchContext(db);
  const result = applySerialRead(current, drafts, context, at.toISOString(), () => newId("ms"));
  const read = new Set(drafts.map((d) => d.serialNumber));
  const rematched = current.flatMap((m) => (read.has(m.serialNumber) ? [] : (rematchSerial(m, context) ?? [])));
  await writeSerials(db, result.rows, at, runId);
  await writeSerials(db, rematched, at);
  return { added: result.added, updated: result.updated + rematched.length, unchanged: result.unchanged };
}

/* ------------------------------ SAP okumasi ------------------------------ */

/** Seri numaralarinin okundugu yer. */
interface SerialReadSource {
  read(): Promise<SapSerialLine[]>;
}

export function syncMachineSerials(
  db: NodePgDatabase<typeof s>,
  source: SerialReadSource,
): Promise<SapRunResult<{ added: number; updated: number }>> {
  return runSapRead(
    db,
    "serials",
    async () => readSapSerials(await source.read()),
    async (tx, drafts, runId) => {
      const { added, updated } = await importSerials(tx, drafts, new Date(), runId);
      return { added, updated };
    },
  );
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
 * - SAP_SERI_DOSYASI: deneme dosyasi; goreli yol sitenin calistigi
 *   klasore (apps/zenweld-web) gore.
 * SAP baglantisi gelince onun ayarlari burada once denenir.
 */
export function serialSourceFromEnv(env: Record<string, string | undefined> = process.env): SerialReadSource | null {
  if (env.SAP_SERI_DOSYASI) return fileSerialSource(resolve(env.SAP_SERI_DOSYASI));
  return null;
}
