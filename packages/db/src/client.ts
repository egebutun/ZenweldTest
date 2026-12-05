import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

/**
 * Veritabani baglantisi. Adres yalnizca sunucuda ortam degiskenidir
 * (DATABASE_URL); koda, panele ve tarayiciya yazilmaz.
 *
 * Site sinirlarla calisir (docs/SUNUCU.md › 6): takilan bir sorgu ya da
 * islem acikken yanit vermeyen bir dis servis baglantiyi ve kilitleri
 * suresiz tutup havuzu bitirmesin, site dursun. Betikler (db:migrate,
 * db:yukle ...) uzun surebildigi icin sinirsiz calisir.
 */

/** Sitenin baglanti sinirlari (saniye; 0 = sinirsiz). */
export interface DbLimits {
  /** Havuzdan baglanti alirken en cok bekleme; dolunca istek hata verir */
  connectSeconds: number;
  /** Tek sorgunun en uzun suresi (PostgreSQL statement_timeout) */
  statementSeconds: number;
  /** Islem acikken iki sorgu arasinda en uzun bosluk (idle_in_transaction_session_timeout); dolunca islem geri alinir */
  idleInTransactionSeconds: number;
}

/** Ortam degiskeni bossa kullanilan sinirlar. */
export const DEFAULT_DB_LIMITS: DbLimits = { connectSeconds: 5, statementSeconds: 30, idleInTransactionSeconds: 60 };

/** En fazla bir saat; bicimi bozuk deger varsayilana doner. */
function seconds(value: string | undefined, fallback: number): number {
  const text = value?.trim();
  if (!text || !/^\d+$/.test(text)) return fallback;
  return Math.min(Number(text), 3600);
}

/** Sitenin sinirlari ortam degiskenlerinden (docs/SUNUCU.md › 2). */
export function dbLimitsFromEnv(env: Record<string, string | undefined> = process.env): DbLimits {
  return {
    connectSeconds: seconds(env.VERITABANI_BAGLANTI_BEKLEME_SN, DEFAULT_DB_LIMITS.connectSeconds),
    statementSeconds: seconds(env.VERITABANI_SORGU_SURESI_SN, DEFAULT_DB_LIMITS.statementSeconds),
    idleInTransactionSeconds: seconds(env.VERITABANI_ISLEM_BEKLEME_SN, DEFAULT_DB_LIMITS.idleInTransactionSeconds),
  };
}

/** limits verilmezse sinirsiz (betikler). */
export function createDb(url = process.env.DATABASE_URL, limits?: DbLimits) {
  if (!url) throw new Error("DATABASE_URL tanimli degil (README › Veritabani).");
  const pool = new Pool({
    connectionString: url,
    ...(limits && {
      connectionTimeoutMillis: limits.connectSeconds * 1000,
      statement_timeout: limits.statementSeconds * 1000,
      idle_in_transaction_session_timeout: limits.idleInTransactionSeconds * 1000,
    }),
  });
  // Veritabani bir baglantiyi kapatirsa (yeniden baslama, islemde bosta
  // bekleme siniri) baglanti hata yayar; dinleyen olmazsa sunucu sureci
  // coker. Hata kayda yazilir; bozuk baglanti havuzdan atilir, o anki
  // islemin sonraki sorgusu hata verir.
  const logError = (error: Error) => console.error("Veritabanı bağlantısı kapandı:", error.message);
  pool.on("error", logError);
  pool.on("connect", (client) => client.on("error", logError));
  return { db: drizzle(pool, { schema }), pool };
}

export type Db = ReturnType<typeof createDb>["db"];
