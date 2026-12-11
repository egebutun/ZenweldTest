/**
 * CSV VE TABLO OKUMA YARDIMCILARI (kod incelemesi 0.5: tek okuyucu)
 *
 * Bayinin stok dosyasi (tarayicida), SAP'in seri numarasi ve depo stogu
 * deneme dosyalari (sunucuda) ayni okuyucuyla okunur:
 * - Ayirac ilk dolu satirda en cok gecen noktali virgul, virgul ya da
 *   sekmedir (esitlikte bu sirayla; hicbiri yoksa noktali virgul).
 * - Tirnakla baslayan hucrede (tirnaktan once bosluk olabilir) ayirac ve
 *   satir sonu hucreye aittir; "" tek tirnak sayilir.
 * - Bastaki BOM (Excel'in UTF-8 isareti) atilir.
 */
export function parseCsv(text: string): string[][] {
  const body = text.replace(/^﻿/, "");
  const firstLine = body.split(/\r?\n/).find((l) => l.trim()) ?? "";
  const counts = [";", ",", "\t"].map((d) => [d, firstLine.split(d).length - 1] as const);
  // En cok gecen ayirac; esitlikte listedeki ilki.
  const best = counts.reduce((a, b) => (b[1] > a[1] ? b : a));
  const delimiter = best[1] > 0 ? best[0] : ";";

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (quoted) {
      if (ch === '"' && body[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell.trim() === "") {
      // Ayiractan sonra bosluk birakilip tirnakla yazilan hucre de tirnaklidir.
      quoted = true;
      cell = "";
    } else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && body[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/** Baslikli dosyalar icin: hucreler kirpilir, bos satirlar atilir. */
export function csvRows(text: string): string[][] {
  return parseCsv(text)
    .map((row) => row.map((cell) => cell.trim()))
    .filter((row) => row.some((cell) => cell !== ""));
}

/**
 * Hucre ve baslik karsilastirmasi: kucuk harf, Turkce karakterler sadelesir,
 * isaretler bosluk olur. Ayrik yazilmis noktali i (i + U+0307; Mac'ten
 * kopyalanan metin) tek "i" sayilir.
 */
export const simplifyCell = (s: string) =>
  s
    .toLocaleLowerCase("tr")
    .replace(/\u0307/g, "")
    .replace(/ı/g, "i")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
