import type { Page } from "@playwright/test";
import { SESSION, expect, field, test } from "./yardimci";

/**
 * HESABIM › PROFIL: SIFRE DEGISTIRME VE HESABI SILME
 * (docs/IS-KURALLARI.md › 16, WEBSITE-KULLANIM › Hesabım; KARARLAR K-94:
 * en az 8 karakter, giriste tek hata mesaji)
 *
 * Demo hesaplar degismesin diye test kendi uyesini olusturur.
 */
async function login(page: Page, email: string, password: string) {
  await page.goto("/giris");
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click("form button[type=submit]");
}

test("üye şifresini değiştirir ve hesabını siler", async ({ page, problems }) => {
  page.on("dialog", (dialog) => dialog.accept());
  const email = `deneme-${Date.now()}@ornek.com`;
  const main = page.locator("main");

  await page.goto("/kayit");
  await field(main, "Ad").fill("Deneme");
  await field(main, "Soyad").fill("Kişi");
  await field(main, "E-posta").fill(email);
  await field(main, "Telefon").fill("05551112233");
  await field(main, "Şifre").fill("ilksifre1");
  await field(main, "Şifre (Tekrar)").fill("ilksifre1");
  await page.locator('label:has-text("okudum ve kabul ediyorum") input[type=checkbox]').check();
  await page.getByRole("button", { name: "Hesap Oluştur" }).click();
  await expect(page).toHaveURL(/\/hesabim/);

  // Sifre degistirme
  await page.goto("/hesabim/profil");
  const change = async (current: string, next: string, again = next) => {
    await page.fill("#current-password", current);
    await page.fill("#new-password", next);
    await page.fill("#new-password-again", again);
    await page.getByRole("button", { name: "Şifre Değiştir" }).click();
  };
  await change("yanlis", "yenisifre2");
  await expect(main).toContainText("Mevcut şifre hatalı.");
  await change("ilksifre1", "yenisifre2", "baska");
  await expect(main).toContainText("Şifreler eşleşmiyor.");
  await change("ilksifre1", "kisa");
  await expect(main).toContainText("Şifre en az 8 karakter olmalıdır.");
  await change("ilksifre1", "yenisifre2");
  await expect(main).toContainText("Şifreniz değiştirildi.");

  // Eski sifreyle girilemez, yenisiyle girilir.
  await page.goto("/cikis");
  await login(page, email, "ilksifre1");
  await expect(main).toContainText("E-posta ya da şifre hatalı.");
  await login(page, email, "yenisifre2");
  await expect(page).toHaveURL(/\/hesabim/);

  // Hesabi silme: sifre yanlissa silinmez.
  await page.goto("/hesabim/profil");
  await page.fill("#delete-password", "yanlis");
  await page.getByRole("button", { name: "Hesabımı Sil" }).click();
  await expect(main).toContainText("Şifre hatalı.");
  await page.fill("#delete-password", "yenisifre2");
  await page.getByRole("button", { name: "Hesabımı Sil" }).click();
  await expect(page).toHaveURL(/\/giris\?hesap=silindi/);
  await expect(main).toContainText("Hesabınız silindi.");

  await login(page, email, "yenisifre2");
  await expect(main).toContainText("E-posta ya da şifre hatalı.");
  expect(problems).toEqual([]);
});

/**
 * HESABIM MENUSU TELEFONDA
 * Menu 1024 px altinda basligin altinda tek satir, yana kayan sekmelerdir:
 * butun baglantilar ayni sirada, sayfa yana tasmaz, icerik ilk ekranda baslar.
 */
test.describe("hesap menüsü", () => {
  test.use({ storageState: SESSION.member });
  const SIRA = ["Genel Bakış", "Profil", "Tekliflerim", "Siparişlerim", "Favorilerim", "Garantilerim", "Servis Taleplerim", "Mesajlarım", "Adreslerim", "Çıkış Yap"];

  test("telefonda tek satır; seçili bölüm görünür, içerik ilk ekranda", async ({ page, problems }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/hesabim/siparislerim");
    const nav = page.getByRole("navigation", { name: "Hesabım" });
    await expect(nav.getByRole("link")).toHaveText(SIRA);
    const box = (await nav.boundingBox())!;
    expect(box.height).toBeLessThan(70);
    const current = nav.locator('[aria-current="page"]');
    await expect(current).toHaveText("Siparişlerim");
    await expect(current).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await nav.getByRole("link", { name: "Profil" }).click();
    await expect(page).toHaveURL(/\/hesabim\/profil/);
    expect(problems).toEqual([]);
  });

  test("masaüstünde menü soldaki dikey listedir", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/hesabim");
    const nav = page.getByRole("navigation", { name: "Hesabım" });
    await expect(nav.getByRole("link")).toHaveText(SIRA);
    const first = (await nav.getByRole("link").first().boundingBox())!;
    const last = (await nav.getByRole("link").last().boundingBox())!;
    expect(last.y).toBeGreaterThan(first.y + 200);
  });
});
