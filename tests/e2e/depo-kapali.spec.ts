import { expect, test } from "./yardimci";
import { FORCE_MACHINE } from "../ornek-veri";

/**
 * TARAYICI DEPOSU KAPALI (demo modu)
 *
 * Ziyaretci cerezleri/site verisini engellediyse (ornegin iPhone'da "Tum
 * Cerezleri Engelle") tarayicinin deposuna (localStorage, sessionStorage)
 * erismek hata firlatir. Site yine acilir; veri, sepet ve tercihler yalnizca
 * o sayfa acikken bellekte tutulur. Onceden site bu durumda acilmiyor,
 * beyaz sayfada "Bir sorun oluştu" cikiyordu.
 */
test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    for (const key of ["localStorage", "sessionStorage"]) {
      Object.defineProperty(window, key, {
        configurable: true,
        get() {
          throw new DOMException("The operation is insecure.", "SecurityError");
        },
      });
    }
  });
});

test("depo kapalıyken sayfalar açılır; sepete ekleme bellekte çalışır", async ({ page, problems }) => {
  for (const path of ["/", "/force", "/ekipmanlar", `/urun/${FORCE_MACHINE.slug}`, "/sepet", "/yetkili-bayi-ve-servis-agi", "/yonetim/giris"]) {
    await page.goto(path);
    await expect(page.locator("body")).not.toContainText("Bir sorun oluştu");
    await expect(page.locator("main, form").first()).toBeVisible();
  }

  // Karsilama penceresi (yalnizca anasayfada) hatirlanamadigi icin her acilista cikar; kapatilir.
  await page.goto("/");
  await page.getByRole("dialog", { name: "Zenweld'e Hoş Geldiniz" }).getByRole("button", { name: "Kapat" }).click();
  await expect(page.getByRole("dialog", { name: "Zenweld'e Hoş Geldiniz" })).toHaveCount(0);

  await page.goto(`/urun/${FORCE_MACHINE.slug}`);
  // Cerez bandi hatirlanamadigi icin her acilista cikar.
  await page.getByRole("button", { name: "Tümünü Kabul Et" }).click();
  await page.getByRole("button", { name: /Sepete Ekle/i }).first().click();
  await expect(page.getByRole("link", { name: /Sepete Git/i }).first()).toBeVisible();
  expect(problems).toEqual([]);
});
