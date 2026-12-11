/**
 * GECERSIZ ORTAM DEGISKENININ SUNUCU KAYDI (docs/SUNUCU.md › 2)
 *
 * Gecersiz ortam degiskeni siteyi durdurmaz: yalnizca ona bagli is durur ve
 * nedeni sunucu kaydina yazilir. Mesaj her istekte degil, sunucu sureci
 * basina bir kez yazilir: site ayri derlenen parcalardan (istek kontrolu,
 * sayfalar, uclar) olusur; yazilan mesajlar globalThis'te ortaktir.
 * Gizli anahtarin degeri mesaja yazilmaz.
 */
const state = globalThis as unknown as { zenweldEnvWarnings?: Set<string> };

export function warnEnvOnce(message: string): void {
  state.zenweldEnvWarnings ??= new Set();
  if (state.zenweldEnvWarnings.has(message)) return;
  state.zenweldEnvWarnings.add(message);
  console.error(message);
}
