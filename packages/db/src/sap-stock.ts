import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { inArray, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { csvRows, diffWarehouseStock, looksLikePartialSapRead, parseNumber, readSapStock, type SapStockLine } from "@zenweld/data";
import * as s from "./schema";
import { runSapRead, type SapRunResult } from "./sap-runs";

/**
 * SAP DEPO STOGU OKUMA ISI (KARARLAR K-82, K-84; docs/SUNUCU.md › 11,
 * IS-KURALLARI › 20)
 *
 * Her calismada stok kaynagi bir kez okunur:
 * 1. Okuma sap_sync_runs'a "running" olarak yazilir (ortak iskelet:
 *    sap-runs.ts).
 * 2. Kaynak okunur ve kurallara gore donusturulur (readSapStock). Okuma
 *    gecersizse ya da kaynaga ulasilamazsa okuma "failed" olur, hata metni
 *    kaydedilir ve warehouse_stock'a dokunulmaz: son iyi stok kalir.
 * 3. Gecerli okuma warehouse_stock'u tek islemde yeniler: okumada olmayan
 *    kalem silinir, olan eklenir ya da guncellenir. Ayni anda iki okuma
 *    calisirsa ikincisi uygulanmaz (veritabani kilidi). Stoktaki kalem
 *    sayisi oncekinin yarisinin altina duserse okuma yarim sayilir ve
 *    uygulanmaz (K-93); dogruysa force ile uygulanir.
 * 4. Okuma "success" olur; donen fark (eklenen, cikan, degisen kalem)
 *    sayfalarin yenilenip yenilenmeyecegini belirler.
 *
 * Kaynak bugun deneme dosyasidir (SAP_STOK_DOSYASI); SAP baglanti bilgileri
 * gelince SAP'tan okuyan kaynak eklenir, gerisi degismez.
 */

/** Stogun okundugu yer. */
export interface StockSource {
  read(): Promise<SapStockLine[]>;
}

const BATCH = 500;

export async function syncWarehouseStock(
  db: NodePgDatabase<typeof s>,
  source: StockSource,
  options: { force?: boolean } = {},
): Promise<SapRunResult<{ added: string[]; removed: string[]; changed: string[] }>> {
  return runSapRead(
    db,
    "stock",
    async () => readSapStock(await source.read()),
    async (tx, rows, runId) => {
      const current = await tx
        .select({ sapItemCode: s.warehouseStock.sapItemCode, quantity: s.warehouseStock.quantity })
        .from(s.warehouseStock);
      const partial = options.force ? null : looksLikePartialSapRead(current, rows);
      if (partial) {
        throw new Error(
          `Yarım okuma olabilir: önceki okumada ${partial.before} kalem stoktaydı, bu okumada ${partial.after}. ` +
            "Okuma uygulanmadı; doğruysa elle zorla uygulanır (npm run sap:stok zorla).",
        );
      }
      const diff = diffWarehouseStock(current, rows);
      for (let i = 0; i < diff.removed.length; i += BATCH) {
        await tx.delete(s.warehouseStock).where(inArray(s.warehouseStock.sapItemCode, diff.removed.slice(i, i + BATCH)));
      }
      const syncedAt = new Date();
      for (let i = 0; i < rows.length; i += BATCH) {
        await tx
          .insert(s.warehouseStock)
          .values(rows.slice(i, i + BATCH).map((r) => ({ ...r, itemName: r.itemName ?? null, syncedAt, syncRunId: runId })))
          .onConflictDoUpdate({
            target: s.warehouseStock.sapItemCode,
            set: {
              itemName: sql`excluded.item_name`,
              quantity: sql`excluded.quantity`,
              syncedAt: sql`excluded.synced_at`,
              syncRunId: sql`excluded.sync_run_id`,
            },
          });
      }
      return diff;
    },
  );
}

/* ---------------------------- Deneme kaynagi ---------------------------- */

/**
 * Deneme dosyasi (SAP baglanmadan once): ilk satir baslik (kod, ad, miktar;
 * "ad" istege bagli), sonra kalem basina bir satir. Ayirac noktali virgul,
 * virgul ya da sekme; tirnak icindeki ayirac hucreye aittir. Excel'in
 * "CSV" olarak kaydettigi dosya okunur. Miktar Turkce yazilir ("12",
 * "12,5", "1.250" bin iki yuz elli) ve burada sayiya cevrilir; okunamayan
 * hucre oldugu gibi kalir, okuma readSapStock'ta reddedilir.
 */
export function parseStockCsv(text: string): SapStockLine[] {
  const rows = csvRows(text);
  const [first] = rows;
  if (!first) return [];
  const header = first.map((h) =>
    h
      .toLocaleLowerCase("tr")
      .replace(/ı/g, "i")
      .replace(/[^a-z0-9 ]/g, "")
      .trim(),
  );
  const column = (names: string[]) => header.findIndex((h) => names.includes(h));
  const code = column(["kod", "kalem kodu", "itemcode"]);
  const name = column(["ad", "kalem adi", "itemname"]);
  const quantity = column(["miktar", "kullanilabilir", "available", "quantity"]);
  if (code < 0 || quantity < 0) throw new Error("Deneme dosyasının ilk satırı başlık olmalı: kod;ad;miktar");
  return rows.slice(1).map((cells) => {
    return { code: cells[code] ?? "", name: name >= 0 ? cells[name] : undefined, quantity: parseNumber(cells[quantity]) ?? cells[quantity] };
  });
}

export function fileStockSource(path: string): StockSource {
  return {
    async read() {
      let text: string;
      try {
        text = await readFile(path, "utf8");
      } catch (error) {
        throw new Error(`Deneme dosyası okunamadı: ${path} (${(error as NodeJS.ErrnoException).code ?? "hata"}).`);
      }
      return parseStockCsv(text);
    },
  };
}

/**
 * Ayarlardaki stok kaynagi; tanimli degilse null (okuma calismaz).
 * - SAP_STOK_DOSYASI: deneme dosyasi; goreli yol sitenin calistigi
 *   klasore (apps/zenweld-web) gore.
 * SAP baglantisi gelince onun ayarlari burada once denenir.
 */
export function stockSourceFromEnv(env: Record<string, string | undefined> = process.env): StockSource | null {
  if (env.SAP_STOK_DOSYASI) return fileStockSource(resolve(env.SAP_STOK_DOSYASI));
  return null;
}
