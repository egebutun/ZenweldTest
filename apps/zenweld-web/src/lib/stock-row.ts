import { STOCK_QUANTITY_MAX, parseNumber, type StockRow } from "@zenweld/data";

/**
 * PANEL › STOK › KAYNAK SAYFASI: BIR SATIRIN ELLE DUZELTILMESI (ADMIN-KULLANIM › Stok listesi)
 *
 * Satirin adedi, fiyati ve linki alandan cikinca kaydedilir. Veritabani
 * modunda kayittan sonra ekran sunucudan yenilenir (router.refresh) ve
 * yenileme gec gelebilir:
 * - Satirin dayandigi deger (base): son alinan kayit ya da bu sekmenin
 *   gonderdigi son deger. Degisiklik buna gore aranir (fieldChange): kayittan
 *   hemen sonra, yenileme gelmeden eski degere donulurse bu da degisikliktir
 *   ve gonderilir.
 * - Ayni satirin kayitlari sirayla gider (saveQueue): ikinci kayit birincinin
 *   yanitini bekler ve onun dondurdugu son degisiklik anini tasir
 *   (lib/admin-panel › recordRef); kendi kaydi "baskasinin degisikligi"
 *   sayilmaz. Baska sekmenin degisikligi yine reddedilir.
 * - Gelen kayit (syncRow) satirin kaydi surerken beklenir; bu sekmenin son
 *   kaydindan eskiyse (gec gelen yenileme) alinmaz. Yeni kayit (baska sekme,
 *   dosya yukleme, geri alma) odakta olmayan ve yoneticinin degistirmedigi
 *   kutulara yazilir.
 * Demo modunda kayit tarayicidaki veriye hemen yazilir; ayni kurallar gecer.
 */

export type StockField = "qty" | "price" | "url";
export type StockValues = Pick<StockRow, "quantity" | "price" | "url">;
export type StockPatch = Partial<StockValues>;
export type StockTexts = Record<StockField, string>;
/** Satirin dayandigi degerler ve dayandigi kaydin son degisiklik ani (at). */
export type StockBase = StockValues & { at: string };

const FIELDS: StockField[] = ["qty", "price", "url"];
const KEY = { qty: "quantity", price: "price", url: "url" } as const satisfies Record<StockField, keyof StockValues>;

/** Kayittaki degerler; bos fiyat ve link yok sayilir. */
export const baseOf = (level: StockRow): StockBase => ({
  at: level.updatedAt,
  quantity: level.quantity,
  price: level.price ?? undefined,
  url: level.url || undefined,
});

/** Kutulardaki metinler. */
export const textsOf = (values: StockValues): StockTexts => ({
  qty: String(values.quantity),
  price: values.price != null ? String(values.price) : "",
  url: values.url ?? "",
});

type FieldRead = { value: number | string | undefined } | { error: "empty" | "invalid" };

/** Kutudaki metnin degeri. Bos adet 0 sayilmaz ("empty"); bos fiyat ve link silinir. */
function readField(field: StockField, text: string): FieldRead {
  const t = text.trim();
  if (field === "qty") {
    if (!t) return { error: "empty" };
    const n = Number(t);
    return Number.isInteger(n) && n >= 0 && n <= STOCK_QUANTITY_MAX ? { value: n } : { error: "invalid" };
  }
  if (!t) return { value: undefined };
  if (field === "url") return /^https?:\/\//i.test(t) ? { value: t } : { error: "invalid" };
  // Dosyadaki okuyucuyla ayni: "1.250" bin iki yuz elli, "1.250,50" kuruslu (kod incelemesi 7.9).
  const n = parseNumber(t);
  return n !== null && n >= 0 && n < 1e10 ? { value: n } : { error: "invalid" };
}

/**
 * Alandan cikinca gonderilecek degisiklik: kutudaki deger satirin dayandigi
 * degerden farkliysa patch, ayniysa null. Bos adet ("empty") ve okunamayan
 * deger ("invalid") kaydedilmez; kutuya dayanilan deger geri gelir.
 */
export function fieldChange(field: StockField, text: string, base: StockValues): { patch: StockPatch } | { error: "empty" | "invalid" } | null {
  const read = readField(field, text);
  if ("error" in read) return read;
  const key = KEY[field];
  return read.value === base[key] ? null : { patch: { [key]: read.value } };
}

/**
 * Gelen kaydin (level) satira alinmasi. Alinmayacaksa null: kayit zaten
 * alinmis, satirin kaydi suruyor (busy) ya da kayit bu sekmenin son
 * kaydindan (ownAt) eski. Alinirsa satir bu kayda dayanir; degisen deger
 * yalnizca odakta olmayan ve yoneticinin degistirmedigi kutuya yazilir.
 */
export function syncRow(
  row: { base: StockBase; texts: StockTexts },
  level: StockRow,
  { focused, busy, ownAt }: { focused: StockField | null; busy: boolean; ownAt: string },
): { base: StockBase; texts: StockTexts } | null {
  if (busy || level.updatedAt === row.base.at || level.updatedAt < ownAt) return null;
  const base = baseOf(level);
  const stored = textsOf(base);
  const texts = { ...row.texts };
  for (const field of FIELDS) {
    if (base[KEY[field]] === row.base[KEY[field]]) continue;
    if (field !== focused && fieldChange(field, row.texts[field], row.base) === null) texts[field] = stored[field];
  }
  return { base, texts };
}

/**
 * Satirin kayit sirasi: her kayit oncekinin yaniti gelince gonderilir. Kayit
 * reddedilirse (gorev false doner ya da hata atar) sirada bekleyenler
 * gonderilmez; ekran kayitli degeri geri getirir. Sonra eklenen kayit gider.
 */
export function saveQueue() {
  let tail: Promise<unknown> = Promise.resolve();
  let round = 0;
  return {
    push(task: () => Promise<boolean>): Promise<void> {
      const mine = round;
      const run = tail.then(async () => {
        if (mine !== round) return;
        let ok = false;
        try {
          ok = await task();
        } finally {
          if (!ok) round++;
        }
      });
      tail = run.catch(() => undefined);
      return run;
    },
  };
}
