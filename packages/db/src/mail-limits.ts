import { and, eq, gt, like, sql } from "drizzle-orm";
import type { ReadDb } from "./read";
import * as s from "./schema";

/**
 * Bir adrese son donemde giden e-posta sayisi (e-posta kaydindan;
 * KARARLAR K-171). Sunucu yeniden baslasa da sayim surer. subjectPrefix
 * verilirse yalnizca o konuyla baslayanlar sayilir (ayni turdeki baska
 * e-postalar, or. panelden yazilan yanit, sayilmaz). Ornek: servis talebi
 * formu ayni adrese saatte en cok 3 "Servis talebiniz alindi" gonderir.
 */
export async function sentMailsTo(db: ReadDb, type: string, email: string, since: Date, subjectPrefix?: string): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(s.emailLog)
    .where(
      and(
        eq(s.emailLog.type, type),
        eq(s.emailLog.direction, "out"),
        gt(s.emailLog.createdAt, since),
        subjectPrefix ? like(s.emailLog.subject, `${subjectPrefix.replace(/[\\%_]/g, "\\$&")}%`) : undefined,
        sql`exists (select 1 from unnest(${s.emailLog.recipients}) r where lower(r) = lower(${email.trim()}))`,
      ),
    );
  return row?.n ?? 0;
}
