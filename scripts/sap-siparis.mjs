// @ts-check
import { callSite, fail } from "./site-ucu.mjs";

/**
 * npm run sap:siparis
 *
 * Siradaki siparisleri beklemeden SAP'a gonderir (zamanlanmis isin
 * yaptigini elle yapar): sitenin /api/sap/siparis ucunu cagirir. Site
 * veritabani modunda calisiyor olmali (KARARLAR K-108).
 *
 * Ayarlar apps/zenweld-web/.env.local'dan okunur: CRON_SECRET (sitenin
 * calistigi sunucudakiyle ayni) ve SITE_URL (bossa NEXT_PUBLIC_SITE_URL,
 * o da bossa http://localhost:3000).
 */
if (process.argv.length > 2) fail("Kullanım: npm run sap:siparis");

/** @param {string[]} codes */
const list = (codes) => (codes.length ? ` (${codes.join(", ")})` : "");
await callSite({
  secretName: "CRON_SECRET",
  readme: "SAP sipariş aktarımı",
  path: "/api/sap/siparis",
  failure: "Aktarım başarısız",
  reasons: () => ({
    404: "SAP sipariş ucu kapalı: sitenin çalıştığı sunucuda CRON_SECRET tanımlı değil ya da 32 karakterden kısa (nedeni sitenin sunucu kaydında yazar; düzeltip siteyi yeniden başlatın).",
    401: "Anahtar uyuşmuyor: buradaki CRON_SECRET sitenin sunucusundakiyle aynı olmalı.",
    409: "Site veritabanı modunda değil (DATA_SOURCE=database).",
    503: "Sipariş aktarıcısı tanımlı değil: SAP bağlantısı henüz yok; denemek için SAP_SIPARIS_DOSYASI (README › SAP sipariş aktarımı).",
  }),
  fields: ["aktarici", "gonderildi", "yenidenDenenecek", "basarisiz", "atlandi"],
  report: (result) =>
    console.log(
      `Sipariş aktarımı (${result.aktarici}): ${result.gonderildi.length} gönderildi${list(result.gonderildi)}, ` +
        `${result.yenidenDenenecek.length} yeniden denenecek${list(result.yenidenDenenecek)}, ` +
        `${result.basarisiz.length} başarısız${list(result.basarisiz)}, ${result.atlandi.length} atlandı${list(result.atlandi)}.`,
    ),
});
