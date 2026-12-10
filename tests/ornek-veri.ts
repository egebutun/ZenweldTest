import { createSeedDatabase, type Product } from "@zenweld/data";

/**
 * TESTLERIN ORNEK VERIDEN SECTIGI URUNLER
 *
 * Ornek veri (packages/data/src/seed/) degisip bu urunler kalkarsa ya da
 * adresleri degisirse yalnizca burasi guncellenir; urunun kodu, adi ve
 * kimligi ornek veriden okunur. Konusu belli bir urun ya da seri olan
 * testler (or. Force sayfasi, force.spec) urunu kendileri adlandirir.
 */
const { products } = createSeedDatabase();

function seedProduct(slug: string): Product {
  const product = products.find((p) => p.slug === slug);
  if (!product) throw new Error(`Örnek veride ${slug} yok: tests/ornek-veri.ts güncellenmeli.`);
  return product;
}

/** Seceneksiz, stokta ve satista bir ekipman (sepet, odeme, teklif, stok denemeleri). */
export const PLAIN_EQUIPMENT = seedProduct("ultimate-255-mma");

/** Depoda stoklu, seceneksiz bir Force makinesi (urun sayfasi denemeleri). */
export const FORCE_MACHINE = seedProduct("forcemig-200");

/**
 * Ornek servis taleplerinin kimlik kalibi (SQL LIKE; sample-records.seed.ts).
 * Veritabani modunda testler ayni veritabanini sirayla kullanir; "en yeni
 * talep" aranirken onceki bir testin actigi talep secilmesin diye secim
 * ornek taleplerle sinirlanir.
 */
export const SAMPLE_REQUEST_IDS = "sr-ornek-%";
