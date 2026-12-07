import { productOfSapCode } from "../serials";
import type { Dealer, MachineSerial, Product, WarrantyRecord } from "../types";
import { productSapCodes } from "../warehouse";
import { itemAt } from "./list";

/**
 * ORNEK seri numaralari (KARARLAR K-132): SAP satis kayitlarindan okunmus
 * gibi. Ornek garanti kayitlarinin her birinin makinesi ve henuz garanti
 * kaydi yapilmamis birkac makine. Canliya ve denemeye yuklenmez (K-91);
 * gercek kayitlar SAP'tan okunur.
 */

const DAY = 86_400_000;
const dateKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/**
 * Ornek alici: Bayiler'de kayitli bayi, son kullanici (Zenweld'in dogrudan
 * satisi) ya da VKN'si Bayiler'de olmayan bayi (bayisini yonetici secer).
 */
type SampleBuyer = "dealer" | "customer" | "unlisted-dealer";

/**
 * Garanti kaydi olmayan ornek makineler: [seri no, urun kimligi, kac gun
 * once cikti, alici, site siparisi]. Sitede satilan iki makine ornek
 * siparislere baglidir (siparisteki e-postayla kayit; K-152): 900007
 * SIP-2026-00002 (kurumsal@demo.com), 900008 SIP-2026-00001
 * (bireysel@demo.com).
 */
const UNREGISTERED: [string, string, number, SampleBuyer, string?][] = [
  ["ZW-2026-900001", "p-ultimate-250-mtc", 6, "dealer"],
  ["ZW-2026-900002", "p-ultimate-250-mtc", 12, "dealer"],
  ["ZW-2026-900003", "p-forcearc-200-mma", 20, "dealer"],
  ["ZW-2026-900004", "p-evomig-205-p", 25, "dealer"],
  ["ZW-2026-900005", "p-ultimate-255-mma", 40, "dealer"],
  ["ZW-2026-900006", "p-forcearc-200-mma", 75, "dealer"],
  ["ZW-2026-900007", "p-evomig-205-p", 9, "customer", "SIP-2026-00002"],
  ["ZW-2026-900008", "p-ultimate-255-mma", 130, "customer", "SIP-2026-00001"],
  // Fiziki satisla dogrudan son kullaniciya (site siparisi yok).
  ["ZW-2026-900009", "p-ultimate-250-mtc", 15, "customer"],
  ["ZW-2026-900010", "p-forcearc-200-mma", 50, "unlisted-dealer"],
];

export function createSampleSerials(
  data: { warranties: WarrantyRecord[]; products: Product[]; dealers: Dealer[] },
  now: number,
): MachineSerial[] {
  const products = new Map(data.products.map((p) => [p.id, p]));
  const dealers = data.dealers.filter((d) => d.taxNumber);
  const createdAt = new Date(now).toISOString();
  const rows: MachineSerial[] = [];
  const add = (serialNumber: string, productId: string, soldMs: number, buyer: SampleBuyer, index: number, orderCode?: string) => {
    const product = products.get(productId);
    if (!product) return;
    const dealer = itemAt(dealers, index % dealers.length);
    const sapItemCode = itemAt(productSapCodes(product), 0);
    rows.push({
      id: `ms-${rows.length + 1}`,
      serialNumber,
      sapItemCode,
      itemName: product.name,
      productId,
      // Kod tek bir secenegi gosteriyorsa secenek de bellidir (okumadaki kuralla ayni).
      variantId: productOfSapCode(sapItemCode, data.products)?.variantId,
      soldAt: dateKey(soldMs),
      sapDocNo: `SF-${String(50_000 + rows.length + 1)}`,
      buyerName: buyer === "dealer" ? dealer.name : buyer === "customer" ? "Örnek Müşteri Sanayi Ltd. Şti." : "Örnek Ticaret A.Ş.",
      buyerTaxNumber: buyer === "dealer" ? dealer.taxNumber : `48000000${String(10 + (index % 80))}`,
      buyerKind: buyer === "customer" ? "customer" : "dealer",
      dealerId: buyer === "dealer" ? dealer.id : undefined,
      ...(orderCode ? { orderCode } : {}),
      createdAt,
    });
  };

  // Garanti kaydi olan makineler: kayittan 5–45 gun once cikmis; cogu bayiye, bir kismi dogrudan musteriye.
  data.warranties.forEach((w, i) => {
    const registered = Date.parse(w.registeredAt);
    add(w.serialNumber, w.productId, registered - (5 + ((i * 7) % 41)) * DAY, i % 6 === 5 ? "customer" : "dealer", i);
  });
  UNREGISTERED.forEach(([serial, productId, daysAgo, buyer, orderCode], i) => add(serial, productId, now - daysAgo * DAY, buyer, i, orderCode));

  // Urunu sitede olmayan bir kalem (panelde "Eşleşmeyen").
  rows.push({
    id: `ms-${rows.length + 1}`,
    serialNumber: "ZW-2026-900011",
    sapItemCode: "ZW39900000001",
    itemName: "Zenweld Özel Üretim Kaynak Makinesi",
    soldAt: dateKey(now - 18 * DAY),
    sapDocNo: `SF-${String(50_000 + rows.length + 1)}`,
    buyerName: dealers[0]?.name,
    buyerTaxNumber: dealers[0]?.taxNumber,
    buyerKind: "dealer",
    dealerId: dealers[0]?.id,
    createdAt,
  });
  return rows;
}
