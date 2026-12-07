import type { Page } from "@playwright/test";
import { demoAccount, expect, field, test } from "./yardimci";

/**
 * GIRISTEN VE UYELIKTEN SONRA GELINEN YERE DONUS (kod incelemesi 8.10)
 *
 * Odemede "Uye Ol" diyen musteri uyelikten sonra odemeye doner; oturumu
 * kapaliyken Hesabim'daki bir sayfayi acan uye giristen sonra o sayfaya
 * gelir. Baska siteye donus adresi kabul edilmez.
 */
async function register(page: Page, email: string) {
  const main = page.locator("main");
  await field(main, "Ad").fill("Deneme");
  await field(main, "Soyad").fill("Üye");
  await field(main, "E-posta").fill(email);
  await field(main, "Telefon").fill("05551112233");
  await field(main, "Şifre").fill("uzun-sifre-1");
  await field(main, "Şifre (Tekrar)").fill("uzun-sifre-1");
  await page.locator('label:has-text("okudum ve kabul ediyorum") input[type=checkbox]').check();
  await page.getByRole("button", { name: "Hesap Oluştur" }).click();
}

const newEmail = (name: string) => `${name}-${Date.now()}@ornek.com`;

test("ödemede Üye Ol: üyelikten sonra ödeme sayfasına dönülür", async ({ page, problems }) => {
  await page.goto("/urun/ultimate-255-mma");
  await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
  await page.goto("/odeme");
  await page.locator("main").getByRole("link", { name: "Üye Ol" }).click();
  await expect(page).toHaveURL(/\/kayit\?next=(%2F|\/)odeme$/);
  // Girise gecerken de donus adresi korunur.
  await expect(page.locator("main").getByRole("link", { name: "Giriş Yap" })).toHaveAttribute("href", "/giris?next=%2Fodeme");
  await register(page, newEmail("odeme-uye"));
  await expect(page).toHaveURL(/\/odeme$/);
  await expect(page.locator("main")).toContainText("Ultimate 255 MMA");
  expect(problems).toEqual([]);
});

test("oturum kapalıyken Hesabım'daki sayfa: girişten sonra o sayfa açılır; girişteki Üye Ol da adresi taşır", async ({ page, problems }) => {
  await page.goto("/hesabim/siparislerim");
  await page.locator("main").getByRole("link", { name: "Giriş Yap" }).click();
  await expect(page).toHaveURL(/\/giris\?next=%2Fhesabim%2Fsiparislerim$/);
  await expect(page.locator("main").getByRole("link", { name: "Üye Ol" })).toHaveAttribute("href", "/kayit?next=%2Fhesabim%2Fsiparislerim");

  const { email, password } = demoAccount("Bireysel");
  const form = page.locator("main form").filter({ has: page.locator("input[type=password]") });
  await form.locator("input[type=email]").fill(email);
  await form.locator("input[type=password]").fill(password);
  await form.locator("button[type=submit]").click();
  await expect(page).toHaveURL(/\/hesabim\/siparislerim$/);
  expect(problems).toEqual([]);
});

test("başka siteye dönüş adresi kabul edilmez: üyelikten sonra Hesabım açılır", async ({ page }) => {
  await page.goto("/kayit?next=https://ornek-baska-site.com/sayfa");
  await expect(page.locator("main").getByRole("link", { name: "Giriş Yap" })).toHaveAttribute("href", "/giris");
  await register(page, newEmail("dis-adres"));
  await expect(page).toHaveURL(/\/hesabim$/);
});
