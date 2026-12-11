import type { Page } from "@playwright/test";
import { SESSION, expect, test } from "./yardimci";
import { PLAIN_EQUIPMENT } from "../ornek-veri";

/**
 * PENCERELER VE KLAVYE ODAGI (demo modu; kalan notlar 6.10, 7.6 ve 7.19)
 *
 * Pencere acilinca odak icine gelir, Tab icinde doner, Esc kapatir ve odak
 * acan dugmeye doner. Karsilama penceresi yalnizca anasayfada acilir:
 * siteye giris, odeme ya da urun sayfasindan girilirse cikmaz, form hemen
 * kullanilir; ayni oturumda sonra anasayfaya gelinince (kapatilmadiysa)
 * cikar.
 */

const WELCOME = "Zenweld'e Hoş Geldiniz";

/** Odak su an verilen pencerenin icinde mi. */
const focusInside = (page: Page, name: string) =>
  page.getByRole("dialog", { name }).evaluate((node) => node.contains(document.activeElement));

/** Tab'a (ileri ya da geri) n kez basilir; her seferinde odak pencerede kalir. */
async function tabStaysInside(page: Page, name: string, times = 12, key = "Tab") {
  for (let i = 0; i < times; i++) {
    await page.keyboard.press(key);
    expect(await focusInside(page, name)).toBe(true);
  }
}

test.describe("karşılama penceresi (ilk ziyaret; yalnızca anasayfada)", () => {
  test("anasayfa: pencere açılır, odak içinde kalır, Esc kapatır; aynı oturumda yeniden açılmaz", async ({ browser }) => {
    // Karsilama penceresi kapali gelmeyen, yeni bir ziyaretci.
    const context = await browser.newContext();
    try {
      const page = await context.newPage();
      await page.goto("/");
      const dialog = page.getByRole("dialog", { name: WELCOME });
      await expect(dialog).toBeVisible();
      await expect.poll(() => focusInside(page, WELCOME)).toBe(true);
      await tabStaysInside(page, WELCOME, 6);
      await tabStaysInside(page, WELCOME, 3, "Shift+Tab");
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);

      // Ayni oturumda anasayfa yeniden acilinca pencere cikmaz.
      await page.reload();
      await expect(page.locator("main")).toBeVisible();
      await page.waitForTimeout(1000);
      await expect(dialog).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test("başka sayfadan girilince (ürün, ödeme, giriş) pencere çıkmaz, form hemen kullanılır; aynı oturumda anasayfaya gelince çıkar", async ({ browser }) => {
    // Karsilama penceresi kapali gelmeyen, yeni bir ziyaretci.
    const context = await browser.newContext();
    try {
      const page = await context.newPage();
      const dialog = page.getByRole("dialog", { name: WELCOME });
      for (const path of [`/urun/${PLAIN_EQUIPMENT.slug}`, "/odeme", "/giris"]) {
        await page.goto(path);
        await expect(page.locator("main")).toBeVisible();
        // Anasayfada pencere yarim saniye sonra acilir; burada bu sure gecse de acilmaz.
        await page.waitForTimeout(1000);
        await expect(dialog, path).toHaveCount(0);
      }

      const form = page.locator("main form").filter({ has: page.locator("input[type=password]") });
      await form.locator("input[type=email]").fill("ziyaretci@ornek.com");
      await expect(form.locator("input[type=email]")).toHaveValue("ziyaretci@ornek.com");

      // Ayni oturumda sitenin icinden anasayfaya gecilir (logo): pencere henuz
      // gosterilmedigi icin cikar.
      await page.locator('header a[href="/"]').first().click();
      await expect(page).toHaveURL(/\/$/);
      await expect(dialog).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
    } finally {
      await context.close();
    }
  });
});

test("arama penceresi: odak içinde döner; Esc nerede olursa olsun kapatır, odak Ara düğmesine döner", async ({ page, problems }) => {
  await page.goto("/");
  const opener = page.getByRole("button", { name: "Ara" }).first();
  await opener.click();
  await expect(page.getByRole("dialog", { name: "Ara" })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Ara" }).getByRole("textbox")).toBeFocused();
  await tabStaysInside(page, "Ara", 4);
  // Esc yalnizca arama kutusundayken degil, kapat dugmesindeyken de kapatir.
  await page.getByRole("dialog", { name: "Ara" }).getByRole("button", { name: "Kapat" }).focus();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Ara" })).toHaveCount(0);
  await expect(opener).toBeFocused();
  expect(problems).toEqual([]);
});

test.describe("telefon", () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test("menü penceresi: Esc kapatır, odak Menü düğmesine döner; açık/kapalı bilgisi okunur", async ({ page, problems }) => {
    await page.goto("/");
    const opener = page.getByRole("button", { name: "Menü", exact: true });
    await expect(opener).toHaveAttribute("aria-expanded", "false");
    await opener.click();
    await expect(page.getByRole("dialog", { name: "Menü" })).toBeVisible();
    await expect.poll(() => focusInside(page, "Menü")).toBe(true);
    await tabStaysInside(page, "Menü", 5, "Shift+Tab");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Menü" })).toHaveCount(0);
    await expect(opener).toBeFocused();
    expect(problems).toEqual([]);
  });
});

test.describe("panel", () => {
  test.use({ storageState: SESSION.admin });

  test("pencere klavyeyle açılır; başlığı adıdır; odak içinde döner; Esc kapatır ve odak açan düğmeye döner", async ({ page, problems }) => {
    await page.goto("/yonetim/bayiler");
    const opener = page.getByRole("button", { name: "Yeni Bayi" });
    await opener.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Yeni Bayi" });
    await expect(dialog).toBeVisible();
    await expect.poll(() => focusInside(page, "Yeni Bayi")).toBe(true);
    await tabStaysInside(page, "Yeni Bayi", 40);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
    expect(problems).toEqual([]);
  });
});
