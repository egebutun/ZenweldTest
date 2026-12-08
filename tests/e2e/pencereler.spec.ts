import type { Page } from "@playwright/test";
import { SESSION, expect, test } from "./yardimci";

/**
 * PENCERELER VE KLAVYE ODAGI (demo modu; kalan notlar 6.10, 7.6 ve 7.19)
 *
 * Pencere acilinca odak icine gelir, Tab icinde doner, Esc kapatir ve odak
 * acan dugmeye doner. Karsilama penceresi giris ve odeme sayfasinda da
 * acilabilir: klavyeyle kapatilir, sonra form kullanilir.
 */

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

test.describe("karşılama penceresi (ilk ziyaret)", () => {
  for (const path of ["/giris", "/odeme"]) {
    test(`${path}: pencere açılır, odak içinde kalır, Esc kapatır; sonra sayfa kullanılır ve pencere yeniden açılmaz`, async ({ browser }) => {
      // Karsilama penceresi kapali gelmeyen, yeni bir ziyaretci.
      const context = await browser.newContext();
      try {
        const page = await context.newPage();
        await page.goto(path);
        const dialog = page.getByRole("dialog", { name: "Zenweld'e Hoş Geldiniz" });
        await expect(dialog).toBeVisible();
        await expect.poll(() => focusInside(page, "Zenweld'e Hoş Geldiniz")).toBe(true);
        await tabStaysInside(page, "Zenweld'e Hoş Geldiniz", 6);
        await tabStaysInside(page, "Zenweld'e Hoş Geldiniz", 3, "Shift+Tab");
        await page.keyboard.press("Escape");
        await expect(dialog).toHaveCount(0);

        if (path === "/giris") {
          const form = page.locator("main form").filter({ has: page.locator("input[type=password]") });
          await form.locator("input[type=email]").fill("ziyaretci@ornek.com");
          await expect(form.locator("input[type=email]")).toHaveValue("ziyaretci@ornek.com");
        } else {
          await expect(page.locator("main")).toBeVisible();
        }
        // Ayni oturumda baska sayfada yeniden acilmaz.
        await page.goto("/");
        await page.waitForTimeout(700);
        await expect(dialog).toHaveCount(0);
      } finally {
        await context.close();
      }
    });
  }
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
