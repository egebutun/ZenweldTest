// @ts-check
import { callSite, fail } from "./site-ucu.mjs";

/**
 * npm run sap:stok [zorla]
 *
 * SAP depo stogunu beklemeden bir kez okutur (zamanlanmis isin yaptigini
 * elle yapar): sitenin /api/sap/stok ucunu cagirir. Site veritabani
 * modunda calisiyor olmali. "zorla": yarim okuma korumasina takilan
 * okumayi uygular (KARARLAR K-93; okumanin dogru oldugundan eminseniz).
 *
 * Ayarlar apps/zenweld-web/.env.local'dan okunur: CRON_SECRET (sitenin
 * calistigi sunucudakiyle ayni) ve SITE_URL (bossa NEXT_PUBLIC_SITE_URL,
 * o da bossa http://localhost:3000).
 */
const args = process.argv.slice(2);
if (args.some((a) => a !== "zorla")) fail("Kullanım: npm run sap:stok [zorla]");

await callSite({
  secretName: "CRON_SECRET",
  readme: "SAP stok okuma",
  path: "/api/sap/stok",
  body: args.includes("zorla") ? { zorla: true } : {},
  failure: "Okuma başarısız",
  reasons: (result) => ({
    404: "SAP okuma ucu kapalı: sitenin çalıştığı sunucuda CRON_SECRET tanımlı değil ya da 32 karakterden kısa (nedeni sitenin sunucu kaydında yazar; düzeltip siteyi yeniden başlatın).",
    401: "Anahtar uyuşmuyor: buradaki CRON_SECRET sitenin sunucusundakiyle aynı olmalı.",
    409: "Site veritabanı modunda değil (DATA_SOURCE=database).",
    503: "Stok kaynağı tanımlı değil: SAP bağlantısı henüz yok; denemek için SAP_STOK_DOSYASI (README › SAP stok okuma).",
    502: `Stok okunamadı, son stok korundu (okuma ${result.okuma}): ${result.error}`,
  }),
  fields: ["okuma", "kalem", "degisen"],
  report: (result) =>
    console.log(
      `Stok okundu (okuma ${result.okuma}): ${result.kalem} kalem, ${result.degisen} değişti.` +
        (result.yenilendi ? " Sayfalar yenilendi." : " Değişiklik yok; sayfalar yenilenmedi."),
    ),
});
