/**
 * TESTLERIN ACTIGI SITENIN ORTAMI (playwright.config.ts,
 * playwright.db.config.ts, scripts/e2e-db.mts)
 *
 * Next, apps/zenweld-web/.env.local'i kendisi de okur. Orada gercek
 * anahtarlar varsa testlerdeki formlar gercek e-posta gondermesin, site
 * gercek posta kutusunu okumasin, gercek odeme saglayicisini kullanmasin,
 * baglantilar canli adrese gitmesin. Bos verilen degisken .env.local'daki
 * degerin yerine gecer: Next dosyadaki degeri yalnizca degisken hic tanimli
 * degilse kullanir (denendi).
 */
export const EXTERNAL_SERVICES_OFF: Record<string, string> = {
  RESEND_API_KEY: "",
  IMAP_HOST: "",
  IMAP_USER: "",
  IMAP_PASSWORD: "",
  IMAP_HOST_2: "",
  IMAP_USER_2: "",
  IMAP_PASSWORD_2: "",
  // Bos: temsili odeme (para cekilmez).
  ODEME_SAGLAYICI: "",
  NEXT_PUBLIC_SITE_URL: "",
  NEXT_PUBLIC_MAIN_SITE_URL: "",
};

/**
 * Demo testleri: site veritabanina da baglanmaz; dosya deposu, SAP deneme
 * dosyalari, posta klasoru ve zamanlanmis is anahtarlari kapali.
 */
export const DEMO_TEST_ENV: Record<string, string> = {
  ...EXTERNAL_SERVICES_OFF,
  DATA_SOURCE: "",
  DATABASE_URL: "",
  // Demo derlemesi (.next); .next-db veritabani modunun derlemesidir.
  NEXT_DIST_DIR: "",
  DOSYA_KLASORU: "",
  POSTA_KLASORU: "",
  SAP_STOK_DOSYASI: "",
  SAP_SIPARIS_DOSYASI: "",
  SAP_SERI_DOSYASI: "",
  REVALIDATE_SECRET: "",
  CRON_SECRET: "",
};
