import { clampQuantity, type CartStoredLine } from "@zenweld/data";

/**
 * TARAYICI DEPOSUNDAKI URUN SATIRLARI (sepet ve teklif listesi)
 *
 * Depodaki deger her zaman denetlenerek okunur: dizi degilse bos liste,
 * bicimi bozuk satir atilir, adet sinira cekilir. Bozuk bir kayit
 * site layout'undaki saglayiciyi dusurup her sayfayi hata sayfasina
 * gondermesin (kod incelemesi 8.9). `extra` satirin kendine ozgu
 * alanlarini okur (teklif listesinde urun adi); `clamp` adet sinirini verir
 * (sepette 1–99, teklifte 1–9.999).
 */
export function parseStoredLines<T extends object = object>(
  raw: string | null,
  extra?: (line: Record<string, unknown>) => T,
  clamp: (quantity: number) => number = clampQuantity,
): (CartStoredLine & T)[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.flatMap((l: unknown) => {
      if (!l || typeof l !== "object") return [];
      const line = l as Record<string, unknown>;
      if (typeof line.productId !== "string") return [];
      return [
        {
          productId: line.productId,
          variantId: storedVariantId(line),
          quantity: clamp(Number(line.quantity)),
          ...(extra ? extra(line) : ({} as T)),
        },
      ];
    });
  } catch {
    return [];
  }
}

/**
 * Varyant kimligi. Eski sepet satiri secimi "secenek -> deger" olarak
 * saklardi; tek secenekli urunde varyantin kimligi degerin kimligidir.
 */
function storedVariantId(line: { variantId?: unknown; selection?: unknown }): string | undefined {
  if (typeof line.variantId === "string") return line.variantId;
  if (line.selection && typeof line.selection === "object") {
    const values = Object.values(line.selection as Record<string, unknown>);
    if (values.length === 1 && typeof values[0] === "string") return values[0];
  }
  return undefined;
}
