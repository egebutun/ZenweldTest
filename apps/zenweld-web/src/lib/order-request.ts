/**
 * SIPARIS ISTEGININ KIMLIGI (veritabani modu; docs/IS-KURALLARI.md › 4)
 *
 * Odeme sayfasi siparisi bu kimlikle gonderir. Siparis kaydedilir ama yanit
 * tarayiciya ulasmazsa (baglanti koptu) musteri yeniden basar ya da sayfayi
 * yeniler; ayni kimlik gider ve sunucu ikinci siparis acmaz, ilkini dondurur
 * (packages/db/src/orders.ts › placeOrder). Siparis alininca kimlik silinir.
 *
 * Kimlik sepete baglidir: sepetteki urun, secenek ya da adet degisirse yeni
 * kimlik uretilir (degisen sepet yeni bir siparistir; eski kimlik onu eski
 * siparise baglamasin). Adres, fatura ve odeme yontemi degisse de kimlik
 * ayni kalir.
 *
 * Kimlik sekmede saklanir (sessionStorage); saklanamazsa sayfa acik kaldikca
 * bellekte durur.
 */

const STORAGE_KEY = "zenweld.siparis-istegi";
/** Sunucunun kabul ettigi bicim (orders.ts › REQUEST_ID). */
const FORMAT = /^[A-Za-z0-9_-]{16,100}$/;

type Saved = { id: string; cart: string };
let inMemory: Saved | undefined;

type CartLine = { productId: string; variantId?: string; quantity: number };
const cartKey = (lines: readonly CartLine[]) => JSON.stringify(lines.map((l) => [l.productId, l.variantId ?? "", l.quantity]));

function newId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function read(): Saved | undefined {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    const saved = raw ? (JSON.parse(raw) as Partial<Saved>) : undefined;
    if (saved && typeof saved.id === "string" && FORMAT.test(saved.id) && typeof saved.cart === "string") return { id: saved.id, cart: saved.cart };
  } catch {
    /* saklanamiyor ya da bozuk: bellekteki */
  }
  return inMemory;
}

/**
 * Bu sepetin siparis kimligi: ayni sepetle yaniti alinamayan istek varsa
 * onunki, yoksa yeni.
 */
export function orderRequestId(lines: readonly CartLine[]): string {
  const cart = cartKey(lines);
  const saved = read();
  if (saved?.cart === cart) return saved.id;
  inMemory = { id: newId(), cart };
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(inMemory));
  } catch {
    /* yok say */
  }
  return inMemory.id;
}

/** Siparis alindi: sonraki siparis yeni kimlikle gider. */
export function clearOrderRequestId(): void {
  inMemory = undefined;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* yok say */
  }
}
