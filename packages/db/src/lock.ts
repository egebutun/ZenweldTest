import { sql } from "drizzle-orm";
import type { AuditDb } from "./audit";

/**
 * Islem kilidi (pg_advisory_xact_lock): ayni ada ayni anda yalnizca bir
 * islem girer; ikincisi birincinin islemi bitene (kayit ya da geri alma)
 * kadar bekler. Yalnizca bir islemin (transaction) icinde cagrilir; kilit
 * islem bitince kendiliginden kalkar.
 *
 * Ad hashtext ile 32 bitlik sayiya cevrilir. Ayni siparis isteginin kilidi
 * (orders.ts) uye ve istek kimligiyle sayisizca farkli ad urettigi icin 64
 * bitlik hashtextextended kullanir; o ayri kalir.
 */
export const lockName = (db: AuditDb, name: string) => db.execute(sql`select pg_advisory_xact_lock(hashtext(${name}))`);
