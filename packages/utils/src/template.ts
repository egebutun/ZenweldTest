/**
 * Metindeki yer tutuculari ({ad}) tek geciste doldurur (packages/i18n ›
 * tr.ts sablonlari). Deger oldugu gibi yazilir: icindeki "$" dizileri
 * ("$&", "$'") ozel anlam tasimaz ve degerdeki "{...}" bir sonraki yer
 * tutucu sanilmaz (kod incelemesi 10.4). Degeri verilmeyen yer tutucu
 * yerinde kalir.
 */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key];
    return value === undefined ? match : String(value);
  });
}
