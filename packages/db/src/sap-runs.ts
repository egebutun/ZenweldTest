import { and, eq, lt, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { AuditDb } from "./audit";
import * as s from "./schema";
import { single } from "./rows";

/**
 * SAP OKUMA ISLERININ ORTAK ISKELETI (sap_sync_runs; depo stogu ve makine
 * seri numaralari; docs/SUNUCU.md › 11)
 *
 * 1. Ayni turden yarida kalan (30 dakikadan uzun "running") okuma
 *    "failed" yapilir.
 * 2. Okuma "running" olarak yazilir.
 * 3. Kaynak okunur ve kurallara gore donusturulur (read). Ulasilamazsa ya
 *    da okuma gecersizse hata atilir; tabloya dokunulmaz.
 * 4. Okunan satirlar tek islemde uygulanir (apply). Ayni turden iki okuma
 *    ayni anda calisirsa ikincisi beklemez, uygulanmaz (deneme kilidi).
 * 5. Okuma "success" (okunan satir sayisiyla) ya da "failed" (hata metniyle)
 *    olur.
 */

type Database = NodePgDatabase<typeof s>;
type SyncKind = "stock" | "serials";

const KINDS: Record<SyncKind, { lockKey: number; busy: string }> = {
  stock: { lockKey: 82084, busy: "Başka bir stok okuması sürüyor; bu okuma uygulanmadı." },
  serials: { lockKey: 82132, busy: "Başka bir seri numarası okuması sürüyor; bu okuma uygulanmadı." },
};

/** Bu sureden uzun "running" kalan okuma yarida kalmis sayilir (dakika). */
const ABANDONED_MINUTES = 30;

export type SapRunResult<T extends object> =
  | ({ status: "success"; runId: number; rowsRead: number } & T)
  | { status: "failed"; runId: number; error: string };

export async function runSapRead<R, T extends object>(
  db: Database,
  kind: SyncKind,
  read: () => Promise<R[]>,
  apply: (tx: AuditDb, rows: R[], runId: number) => Promise<T>,
): Promise<SapRunResult<T>> {
  const { lockKey, busy } = KINDS[kind];
  await db
    .update(s.sapSyncRuns)
    .set({ status: "failed", finishedAt: new Date(), error: "Yarıda kaldı (okuma tamamlanamadı)." })
    .where(
      and(
        eq(s.sapSyncRuns.kind, kind),
        eq(s.sapSyncRuns.status, "running"),
        lt(s.sapSyncRuns.startedAt, sql`now() - make_interval(mins => ${ABANDONED_MINUTES})`),
      ),
    );
  const run = single(await db.insert(s.sapSyncRuns).values({ kind }).returning({ id: s.sapSyncRuns.id }));
  const finish = (values: Partial<typeof s.sapSyncRuns.$inferInsert>) =>
    db
      .update(s.sapSyncRuns)
      .set({ finishedAt: new Date(), ...values })
      .where(eq(s.sapSyncRuns.id, run.id));

  try {
    const rows = await read();
    const result = await db.transaction(async (tx) => {
      const lock = await tx.execute<{ locked: boolean }>(sql`SELECT pg_try_advisory_xact_lock(${lockKey}) AS locked`);
      if (!single(lock.rows).locked) throw new Error(busy);
      return apply(tx, rows, run.id);
    });
    await finish({ status: "success", rowsRead: rows.length });
    return { status: "success", runId: run.id, rowsRead: rows.length, ...result };
  } catch (error) {
    // Drizzle sorgu hatasini sarar; asil hata (PostgreSQL) cause'tadir.
    const cause = (error as { cause?: unknown }).cause ?? error;
    const message = cause instanceof Error ? cause.message : String(cause);
    await finish({ status: "failed", error: message });
    return { status: "failed", runId: run.id, error: message };
  }
}
