import type { Page } from "@playwright/test";
import { tr } from "@zenweld/i18n";
import { SESSION, expect, field, test } from "./yardimci";
import { FORCE_MACHINE } from "../ornek-veri";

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

test.describe("giriş yapmış demo üye", () => {
  test.use({ storageState: SESSION.member });

  test("ürün sayfası doğrudan açılınca yorum formunda üyenin adı dolu gelir (kod incelemesi 10.2)", async ({ page, problems }) => {
    await page.goto(`/urun/${FORCE_MACHINE.slug}`);
    // Uye bilgisi sayfanin ilk ciziminden sonra gelir; ust menude adi gorunene kadar beklenir.
    await expect(page.locator("header")).toContainText("Ahmet");
    await page.getByRole("button", { name: tr.reviews.writeCta }).click();
    const form = page.locator("form").filter({ hasText: tr.reviews.formTitle });
    await expect(form.getByLabel(tr.reviews.yourName)).toHaveValue("Ahmet Yılmaz");
    expect(problems).toEqual([]);
  });

  test("tarayıcı deposu doluyken profil kaydedilmez; “güncellendi” denmez (kod incelemesi 10.3)", async ({ page }) => {
    await page.goto("/hesabim/profil");
    const main = page.locator("main");
    await expect(field(main, "Ad")).toHaveValue("Ahmet");
    // Depo dolu: bundan sonraki yazmalar hata verir.
    await page.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException("Depo dolu", "QuotaExceededError");
      };
    });
    await field(main, "Ad").fill("Değişti");
    await main.getByRole("button", { name: tr.common.save }).click();
    await expect(main).toContainText(tr.common.storageFull);
    await expect(main).not.toContainText(tr.account.profileSaved);
  });
});
