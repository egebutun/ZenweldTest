import type { Page } from "@playwright/test";
import { serviceAccount } from "../e2e/yardimci";
import { ACCOUNT_PAGES, PANEL_PAGES, SERVICE_PAGES, scan } from "../sayfa-taramasi";
import { closeDatabase, expect, memberLogin, panelLogin, serviceLogin, test } from "./yardimci";

/**
 * SAYFA TARAMASI, VERITABANI MODU (kod incelemesi 11.4)
 *
 * Demo modundaki taramanin (tests/e2e/tarama.spec.ts) panel, Hesabim ve
 * teknik servis paneli bolumu veritabani modunda da: her ekran istenen
 * adreste acilir (giris ekranina dusmez), hata kodu, JS hatasi, guvenlik
 * politikasi ihlali, "demo" yazisi ve alana bagli olmayan etiket yok.
 * Sayfa listeleri klasorlerden uretilir (tests/sayfa-taramasi.ts).
 */
test.afterAll(closeDatabase);

/**
 * Veritabani modunda bulunmayan panel ekrani: Seri Numaralari arka plan
 * verisidir (KARARLAR K-132); acilmadigini seri-numaralari.spec.ts dener.
 */
const NOT_IN_DATABASE_MODE = ["/yonetim/seri-numaralari"];

test("panel ekranları", async ({ page, problems }) => {
  test.setTimeout(5 * 60_000);
  expect(PANEL_PAGES).toEqual(expect.arrayContaining(NOT_IN_DATABASE_MODE));
  await panelLogin(page);
  await scan(page, problems, PANEL_PAGES.filter((path) => !NOT_IN_DATABASE_MODE.includes(path)));
});

test("Hesabım sayfaları", async ({ page, problems }) => {
  await memberLogin(page);
  await page.goto("/hesabim/siparislerim");
  const order = await page.locator('a[href^="/hesabim/siparislerim/SIP-"]').first().getAttribute("href", { timeout: 5_000 }).catch(() => null);
  await scan(page, problems, [...ACCOUNT_PAGES, ...(order ? [order] : [])]);
});

/** Servis paneli taranir, sonunda cikis yapilir (acik oturum sonraki testlerin oturum sayimini bozmasin). */
async function scanServicePanel(page: Page, problems: string[], role: "Yetkili Servis" | "Merkez Servis") {
  await serviceLogin(page, serviceAccount(role));
  await scan(page, problems, SERVICE_PAGES);
  await page.getByRole("button", { name: "Çıkış" }).click();
  await expect(page).toHaveURL(/\/teknik-servis\/giris$/);
}

test("teknik servis paneli: yetkili servis", async ({ page, problems }) => {
  await scanServicePanel(page, problems, "Yetkili Servis");
});

test("teknik servis paneli: merkez servis", async ({ page, problems }) => {
  await scanServicePanel(page, problems, "Merkez Servis");
});
