// @ts-check
import { callSite, fail } from "./site-ucu.mjs";

/**
 * npm run posta:oku
 *
 * Sitenin posta kutularini beklemeden bir kez okutur (zamanlanmis isin
 * yaptigini elle yapar): sitenin /api/posta/oku ucunu cagirir. Site
 * veritabani modunda calisiyor olmali. Sitenin e-postasina yanit olan ya da
 * kayit numarasi tasiyan e-postalar Panel › E-posta'ya alinir (KARARLAR
 * K-116).
 *
 * Ayarlar apps/zenweld-web/.env.local'dan okunur: CRON_SECRET (sitenin
 * calistigi sunucudakiyle ayni) ve SITE_URL (bossa NEXT_PUBLIC_SITE_URL,
 * o da bossa http://localhost:3000).
 */
if (process.argv.length > 2) fail("Kullanım: npm run posta:oku");

await callSite({
  secretName: "CRON_SECRET",
  readme: "Posta kutusu",
  path: "/api/posta/oku",
  failure: "Okuma başarısız",
  reasons: () => ({
    404: "Okuma ucu kapalı: sitenin çalıştığı sunucuda CRON_SECRET tanımlı değil ya da 32 karakterden kısa (nedeni sitenin sunucu kaydında yazar; düzeltip siteyi yeniden başlatın).",
    401: "Anahtar uyuşmuyor: buradaki CRON_SECRET sitenin sunucusundakiyle aynı olmalı.",
    409: "Site veritabanı modunda değil (DATA_SOURCE=database).",
    503: "Posta kutusu tanımlı değil: sunucuda IMAP_HOST, IMAP_USER, IMAP_PASSWORD (ya da denemek için POSTA_KLASORU) yok (README › Posta kutusu).",
    502: "Posta kutularından en az biri okunamadı (yukarıdaki hata).",
  }),
  fields: ["kutular"],
  // Kutularin sonucu hata kodunda da yazilir (okunamayan kutunun hatasi).
  always: (result) => {
    for (const box of Array.isArray(result.kutular) ? result.kutular : []) {
      console.log(`${box.kutu}: ${box.okunan} e-posta okundu, ${box.alinan} panele alındı${box.hata ? ` — okunamadı: ${box.hata}` : ""}.`);
    }
  },
  report: () => {},
});
