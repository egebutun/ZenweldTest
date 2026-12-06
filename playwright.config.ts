import { existsSync, readFileSync } from "node:fs";
import { defineConfig } from "@playwright/test";
import { DEMO_TEST_ENV } from "./tests/test-ortam";

/**
 * TARAYICI TESTLERI (Playwright)
 *
 * Sitenin ve panelin gercek tarayicida calistigini dener. Once derleme
 * gerekir: npm run build && npm run test:e2e. Sunucu (localhost:3000)
 * aciksa o kullanilir, degilse burada baslatilir. Testler tests/e2e
 * altindadir; giris bilgileri README'deki Demo Hesaplar tablosundan okunur.
 * Site .env.local'daki gercek anahtarlari ve veritabanini kullanmaz
 * (tests/test-ortam.ts).
 */

// Derleme veritabani modunda yapildiysa (.env.local'da DATA_SOURCE=database)
// demo testleri gelistirme veritabanina bagli siteyle calisirdi.
const builtFor = "apps/zenweld-web/.next/required-server-files.json";
if (existsSync(builtFor) && JSON.parse(readFileSync(builtFor, "utf8")).config?.env?.NEXT_PUBLIC_DATA_SOURCE === "database") {
  throw new Error("Demo testleri demo derlemesiyle çalışır; site veritabanı moduyla derlenmiş. DATA_SOURCE= npm run build ile yeniden derleyin.");
}

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  // Bir hata tekrar denenerek gizlenmesin.
  retries: 0,
  // Unutulan test.only turu tek testle "gecti" yapmasin: tur hata verir.
  forbidOnly: true,
  // Ayni anda iki tarayici; sonuc makineden makineye degismesin.
  workers: 2,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:3000",
    // Tam Chromium (PDF goruntuleyici dahil), yeni headless modunda.
    channel: "chromium",
    viewport: { width: 1366, height: 900 },
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "giris", testMatch: /giris\.kurulum\.ts/ },
    { name: "testler", testMatch: /\.spec\.ts/, dependencies: ["giris"] },
  ],
  webServer: {
    command: "npm run start --workspace apps/zenweld-web",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: DEMO_TEST_ENV,
  },
});
