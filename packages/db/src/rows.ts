/**
 * Hep tek satir donen sorgular: sayim ve en buyuk deger (count, max),
 * INSERT ... RETURNING ve ayni islemde az once yazilan kaydi geri okuma.
 * Satir gelmezse programlama hatasidir: hata atilir, islem geri alinir.
 */
export function single<T>(rows: readonly T[]): T {
  const [row] = rows;
  if (row === undefined) throw new Error("Sorgu beklenen satırı döndürmedi.");
  return row;
}
