import { afterAll, describe, expect, it, vi } from "vitest";
import { sql } from "drizzle-orm";
import type { PoolClient } from "pg";
import { createDb, dbLimitsFromEnv, DEFAULT_DB_LIMITS } from "../../packages/db/src";
import { closePool, testDatabaseUrl } from "./ortak";

/*
 * BAGLANTI SINIRLARI (packages/db/src/client.ts; docs/SUNUCU.md › 2 ve 6).
 * Site baglanti bekleme, sorgu suresi ve islemde bosta bekleme sinirlariyla
 * calisir; betikler sinirsiz. Veritabani baglantiyi kapatinca sunucu
 * sureci cokmez, havuz yeni baglantiyla devam eder.
 */

afterAll(closePool);

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("bağlantı sınırları", () => {
  it("ortam değişkenleri: boşsa 5 / 30 / 60 sn; 0 sınırsız; bozuk değer varsayılan; en çok bir saat", () => {
    expect(dbLimitsFromEnv({})).toEqual(DEFAULT_DB_LIMITS);
    expect(DEFAULT_DB_LIMITS).toEqual({ connectSeconds: 5, statementSeconds: 30, idleInTransactionSeconds: 60 });
    expect(
      dbLimitsFromEnv({ VERITABANI_BAGLANTI_BEKLEME_SN: "2", VERITABANI_SORGU_SURESI_SN: "0", VERITABANI_ISLEM_BEKLEME_SN: " 90 " }),
    ).toEqual({ connectSeconds: 2, statementSeconds: 0, idleInTransactionSeconds: 90 });
    expect(
      dbLimitsFromEnv({ VERITABANI_BAGLANTI_BEKLEME_SN: "-1", VERITABANI_SORGU_SURESI_SN: "1.5", VERITABANI_ISLEM_BEKLEME_SN: "99999" }),
    ).toEqual({ connectSeconds: 5, statementSeconds: 30, idleInTransactionSeconds: 3600 });
  });

  it("geçersiz ya da bir saatten büyük değer site çalışırken sunucu kaydına bir kez yazılır (K-193)", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const env = { VERITABANI_BAGLANTI_BEKLEME_SN: "beş", VERITABANI_SORGU_SURESI_SN: "7200" };
      expect(dbLimitsFromEnv(env)).toEqual({ connectSeconds: 5, statementSeconds: 3600, idleInTransactionSeconds: 60 });
      dbLimitsFromEnv(env);
      const lines = log.mock.calls.map((c) => String(c[0]));
      expect(lines.filter((l) => l.startsWith("VERITABANI_BAGLANTI_BEKLEME_SN geçersiz: \"beş\""))).toHaveLength(1);
      expect(lines.filter((l) => l.startsWith("VERITABANI_SORGU_SURESI_SN en çok 3600 olabilir (şu an 7200)"))).toHaveLength(1);
      // Gecerli ve bos degerler yazilmaz.
      log.mockClear();
      dbLimitsFromEnv({ VERITABANI_BAGLANTI_BEKLEME_SN: "2", VERITABANI_SORGU_SURESI_SN: "" });
      expect(log).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });

  it("betikler sınırsız: sorgu süresi ve işlemde bekleme sınırı yok", async () => {
    const { db, pool } = createDb(testDatabaseUrl());
    try {
      const rows = await db.execute<{ s: string; i: string }>(
        sql`SELECT current_setting('statement_timeout') AS s, current_setting('idle_in_transaction_session_timeout') AS i`,
      );
      expect(rows.rows[0]).toEqual({ s: "0", i: "0" });
    } finally {
      await pool.end();
    }
  });

  it("site: uzun sorgu kesilir; işlemde bosta bekleyen bağlantı kapanır, süreç çökmez, havuz devam eder; dolu havuzda bekleme sınırlı", async () => {
    const { db, pool } = createDb(testDatabaseUrl(), { connectSeconds: 1, statementSeconds: 1, idleInTransactionSeconds: 1 });
    const held: PoolClient[] = [];
    try {
      const rows = await db.execute<{ s: string; i: string }>(
        sql`SELECT current_setting('statement_timeout') AS s, current_setting('idle_in_transaction_session_timeout') AS i`,
      );
      expect(rows.rows[0]).toEqual({ s: "1s", i: "1s" });

      // Sorgu suresi: 1 sn'den uzun sorgu iptal edilir.
      await expect(db.execute(sql`SELECT pg_sleep(2)`)).rejects.toMatchObject({ cause: { code: "57014" } });

      // Islemde bosta bekleme: islem acikken 1 sn'den uzun beklenirse
      // veritabani baglantiyi kapatir; islemin sonraki sorgusu hata verir.
      await expect(
        db.transaction(async (tx) => {
          await tx.execute(sql`SELECT 1`);
          await sleep(1_500);
          await tx.execute(sql`SELECT 1`);
        }),
      ).rejects.toThrow();
      // Havuz yeni baglantiyla devam eder.
      expect((await db.execute<{ n: number }>(sql`SELECT 1 AS n`)).rows).toEqual([{ n: 1 }]);

      // Dolu havuz: baglanti bekleyen istek 1 sn sonra hata verir.
      for (let i = 0; i < 10; i++) held.push(await pool.connect());
      const started = Date.now();
      await expect(pool.connect()).rejects.toThrow(/timeout/i);
      expect(Date.now() - started).toBeLessThan(3_000);
    } finally {
      held.forEach((client) => client.release());
      await pool.end();
    }
  });
});
