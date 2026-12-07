/**
 * STOK DOSYASINI OKUMA (tarayici)
 *
 * Bayiden gelen .csv ya da .xlsx dosyasini satir x hucre tablosuna cevirir.
 * Tablonun yorumlanmasi (basliklar, adetler, eslestirme) @zenweld/data
 * icindeki readStockSheet() ile yapilir; backend'de ayni fonksiyon
 * sunucuda okunan tabloyla kullanilir.
 */

import { parseCsv } from "@zenweld/data";

const MAX_BYTES = 5 * 1024 * 1024;

export class StockFileError extends Error {}

/** UTF-8 degilse Turkce Windows kodlamasi (Excel'in eski CSV kaydi) denenir. */
function decodeText(buffer: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer).replace(/^﻿/, "");
  } catch {
    return new TextDecoder("windows-1254").decode(buffer);
  }
}

export async function readStockFile(file: File): Promise<unknown[][]> {
  if (file.size > MAX_BYTES) throw new StockFileError("Dosya 5 MB'tan büyük.");
  const name = file.name.toLowerCase();
  if (name.endsWith(".xls")) {
    throw new StockFileError("Eski Excel (.xls) biçimi okunamıyor. Dosyayı Excel'de .xlsx ya da .csv olarak kaydedip yükleyin.");
  }
  if (name.endsWith(".xlsx")) {
    // Kutuphane yalnizca Excel dosyasi secilince indirilir.
    const { readSheet } = await import("read-excel-file/browser");
    try {
      return (await readSheet(file)) as unknown[][];
    } catch {
      throw new StockFileError("Excel dosyası okunamadı. Dosyanın bozuk olmadığından emin olun.");
    }
  }
  if (name.endsWith(".csv") || name.endsWith(".txt")) {
    return parseCsv(decodeText(await file.arrayBuffer()));
  }
  throw new StockFileError("Yalnızca .csv ve .xlsx dosyaları yüklenebilir.");
}
