/**
 * Ornek veride listenin ogesi. Ornek veri sabit listelerden kurulur; oge
 * yoksa (bos liste, yanlis sira) yazim hatasidir ve kurulum durur.
 */
export function itemAt<T>(list: readonly T[], index: number): T {
  const item = list[index];
  if (item === undefined) throw new Error(`Örnek veri: listede ${index}. öğe yok.`);
  return item;
}
