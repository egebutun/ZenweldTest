// @ts-check
import { callSite } from "./site-ucu.mjs";

/**
 * npm run sap:seri
 *
 * SAP satis kayitlarindaki makine seri numaralarini beklemeden bir kez
 * okutur (zamanlanmis isin yaptigini elle yapar): sitenin /api/sap/seri
 * ucunu cagirir. Site veritabani modunda calisiyor olmali (KARARLAR K-132).
 *
 * Ayarlar apps/zenweld-web/.env.local'dan okunur: CRON_SECRET (sitenin
 * calistigi sunucudakiyle ayni) ve SITE_URL (bossa NEXT_PUBLIC_SITE_URL,
 * o da bossa http://localhost:3000).
 */
await callSite({
  secretName: "CRON_SECRET",
  readme: "SAP seri numarası okuma",
  path: "/api/sap/seri",
  body: {},
  failure: "Okuma başarısız",
  reasons: (result) => ({
    404: "SAP okuma ucu kapalı: sitenin çalıştığı sunucuda CRON_SECRET tanımlı değil ya da 32 karakterden kısa (nedeni sitenin sunucu kaydında yazar; düzeltip siteyi yeniden başlatın).",
    401: "Anahtar uyuşmuyor: buradaki CRON_SECRET sitenin sunucusundakiyle aynı olmalı.",
    409: "Site veritabanı modunda değil (DATA_SOURCE=database).",
    503: "Seri numarası kaynağı tanımlı değil: SAP bağlantısı henüz yok; denemek için SAP_SERI_DOSYASI (README › SAP seri numarası okuma).",
    502: `Seri numaraları okunamadı, kayıtlara dokunulmadı (okuma ${result.okuma}): ${result.error}`,
  }),
  fields: ["okuma", "satir", "eklenen", "guncellenen"],
  report: (result) =>
    console.log(`Seri numaraları okundu (okuma ${result.okuma}): ${result.satir} satır, ${result.eklenen} yeni, ${result.guncellenen} güncellendi.`),
});
