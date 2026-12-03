import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./yardimci";

/**
 * ILK ZIYARET: CEREZ BANDI VE KARSILAMA PENCERESI
 *
 * Yeni bir ziyaretci (bos tarayici) icin: once yalnizca cerez bandi cikar;
 * karsilama penceresi secim yapilana kadar bekler, ikisi hic ust uste
 * binmez. Telefonda bant kisadir ve Reddet ile Kabul Et esit boydadir.
 * "Tanımlama Bilgisi Ayarları" bandin ustunde acilir; Esc yalnizca o
 * pencereyi kapatir. Pencerelerde klavye odagi icerde kalir ve kapaninca
 * geri doner. Secim hatirlanir: sayfa yenilenince ikisi de cikmaz.
 */

/** Ust uste binme yok: bant ve karsilama penceresi ayni anda gorunmez. */
async function expectOneLayer(page: Page) {
  const banner = await page.getByRole("region", { name: "Tanımlama Bilgileri" }).isVisible();
  const welcome = await page.getByRole("dialog", { name: "Zenweld'e Hoş Geldiniz" }).isVisible();
  expect(banner && welcome, "çerez bandı ve karşılama penceresi aynı anda görünüyor").toBe(false);
}

/** Klavye odagi bu pencerenin icinde mi? */
const focusIn = (dialog: Locator) => dialog.evaluate((el) => el.contains(document.activeElement));

test("telefonda ilk ziyaret: önce kısa çerez bandı, seçimden sonra karşılama penceresi; seçim hatırlanır", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(e.message));

  await page.goto("/");
  const banner = page.getByRole("region", { name: "Tanımlama Bilgileri" });
  const welcome = page.getByRole("dialog", { name: "Zenweld'e Hoş Geldiniz" });
  await expect(banner).toBeVisible();

  // Karsilama penceresi eskiden yarim saniyede acilirdi; simdi secimi bekler.
  await page.waitForTimeout(1200);
  await expect(welcome).toHaveCount(0);
  await expectOneLayer(page);

  // Bant kisa; Reddet ve Kabul Et yan yana, esit boyda, en az 44 px.
  const bannerBox = (await banner.boundingBox())!;
  expect(bannerBox.height).toBeLessThanOrEqual(190);
  const reject = (await banner.getByRole("button", { name: "Tümünü Reddet" }).boundingBox())!;
  const accept = (await banner.getByRole("button", { name: "Tümünü Kabul Et" }).boundingBox())!;
  expect(Math.round(reject.width)).toBe(Math.round(accept.width));
  expect(Math.round(reject.y)).toBe(Math.round(accept.y));
  expect(reject.height).toBeGreaterThanOrEqual(44);

  // Klavye: ilk Tab cerez bandina gider (bant belgede en bastadir).
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => !!document.activeElement?.closest("[role=region]"))).toBe(true);

  // Ayarlar penceresi bandin ustunde acilir, odak icine gecer; Esc yalnizca onu kapatir.
  const settingsButton = banner.getByRole("button", { name: "Tanımlama Bilgisi Ayarları" });
  await settingsButton.click();
  const settings = page.getByRole("dialog", { name: "Tanımlama Bilgisi Ayarları" });
  await expect(settings).toBeVisible();
  const box = (await settings.boundingBox())!;
  const onTop = await page.evaluate(
    ([x, y]) => !!document.elementFromPoint(x, y)?.closest("[role=dialog]"),
    [box.x + box.width / 2, box.y + box.height / 2],
  );
  expect(onTop).toBe(true);
  expect(await focusIn(settings)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(settings).toHaveCount(0);
  await expect(banner).toBeVisible();
  await expect(settingsButton).toBeFocused();

  // Secim yapilinca bant kapanir, karsilama penceresi acilir; odak pencerede kalir.
  await banner.getByRole("button", { name: "Tümünü Reddet" }).click();
  await expect(banner).toHaveCount(0);
  await expect(welcome).toBeVisible();
  await expectOneLayer(page);
  expect(await focusIn(welcome)).toBe(true);
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    expect(await focusIn(welcome)).toBe(true);
  }
  // Pencerede baglantinin icinde dugme yoktur (gecersiz ic ice oge).
  await expect(welcome.locator("a button, button a")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(welcome).toHaveCount(0);

  // Secim hatirlanir: yenileyince ne bant ne pencere cikar.
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("zenweld.cookie-consent.v1") ?? "{}").choice)).toBe("necessary");
  await page.reload();
  await page.waitForTimeout(1200);
  await expect(banner).toHaveCount(0);
  await expect(welcome).toHaveCount(0);

  // Yeni sekmede (yeni oturum) bant sorulmaz; karsilama penceresi bir kez daha cikar.
  const second = await context.newPage();
  await second.goto("/ekipmanlar");
  await expect(second.getByRole("dialog", { name: "Zenweld'e Hoş Geldiniz" })).toBeVisible();
  await expect(second.getByRole("region", { name: "Tanımlama Bilgileri" })).toHaveCount(0);

  expect(problems).toEqual([]);
  await context.close();
});
