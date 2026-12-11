// @ts-check
import { callSite, site } from "./site-ucu.mjs";

/**
 * npm run site:yenile [kayit turleri]
 *
 * Veritabaninda (ornegin db:studio'da) yapilan degisiklikten sonra siteyi
 * beklemeden yeniler; degisiklik sayfa bir sonraki acilista gorunur.
 *   npm run site:yenile                  butun turler
 *   npm run site:yenile -- katalog icerik
 * Turler: katalog, depo-stogu, stok, bayiler, yorumlar, icerik.
 *
 * Ayarlar apps/zenweld-web/.env.local'dan okunur: REVALIDATE_SECRET (sitenin
 * calistigi sunucudakiyle ayni) ve SITE_URL (bossa NEXT_PUBLIC_SITE_URL,
 * o da bossa http://localhost:3000).
 */
const kinds = process.argv.slice(2);
await callSite({
  secretName: "REVALIDATE_SECRET",
  readme: "Veritabanı",
  path: "/api/yenile",
  body: kinds.length ? { kayitlar: kinds } : {},
  failure: "Yenileme başarısız",
  reasons: () => ({
    404: "Yenileme ucu kapalı: sitenin çalıştığı sunucuda REVALIDATE_SECRET tanımlı değil ya da 32 karakterden kısa (nedeni sitenin sunucu kaydında yazar; düzeltip siteyi yeniden başlatın).",
    401: "Anahtar uyuşmuyor: buradaki REVALIDATE_SECRET sitenin sunucusundakiyle aynı olmalı.",
    400: "Bilinmeyen kayıt türü. Geçerli türler: katalog, depo-stogu, stok, bayiler, yorumlar, icerik.",
  }),
  fields: ["yenilenen"],
  report: (result) => console.log(`Yenilendi: ${result.yenilenen.join(", ")}. Değişiklik sayfa bir sonraki açılışta görünür (${site}).`),
});
