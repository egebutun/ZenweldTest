/**
 * Listede iki ogenin yerini degistirir (listenin kendisinde). Siralardan
 * biri listenin disindaysa liste degismez: siralama oklarinda ilk oge
 * yukari, son oge asagi gitmez.
 */
export function swapItems<T>(list: T[], i: number, j: number): void {
  if (i < 0 || j < 0 || i >= list.length || j >= list.length) return;
  // Iki sira da yukarida denetlendi: ogeler listede var.
  [list[i], list[j]] = [list[j] as T, list[i] as T];
}
