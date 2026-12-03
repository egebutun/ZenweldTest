import type { Locator, Page } from "@playwright/test";
import { SESSION, expect, test } from "./yardimci";

/**
 * KLAVYE ODAGI VE PENCERELER (demo modu; docs/WEBSITE-KULLANIM.md › 1
 * Klavyeyle kullanim, 2 Ust menu)
 *
 * - "Icerige atla" ilk Tab duragi; ust menuyu atlayip ana icerige gider.
 * - Butun dugme ve baglantilarda ayni iki renkli odak halkasi (beyaz, koyu
 *   ve kirmizi zeminde gorunur); adet kutusunda kutunun cevresinde.
 * - Ust menuler klavyeyle acilir; panel basliktan hemen sonra gelir.
 * - Arama penceresi, telefon menusu ve Modal ayni pencere davranisinda:
 *   odak iceri gecer ve icinde doner, Esc kapatir, arkadaki sayfa
 *   etkisizdir ve kaymaz, odak acan dugmeye doner.
 */

test.use({ viewport: { width: 1440, height: 900 } });

const focused = (page: Page) => page.evaluateHandle(() => document.activeElement);
const focusIn = (box: Locator) => box.evaluate((el) => el.contains(document.activeElement));
/** Odaktaki ogenin halkasi: dis cizgi (outline) ve icteki beyaz halka (box-shadow). */
const ring = (page: Page) =>
  page.evaluate(() => {
    const cs = getComputedStyle(document.activeElement!);
    return { style: cs.outlineStyle, width: cs.outlineWidth, shadow: cs.boxShadow };
  });

test("İçeriğe atla: ilk Tab durağı, görünür; Enter ana içeriğe götürür", async ({ page, problems }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "İçeriğe atla" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#icerik")).toBeFocused();
  // Sonraki Tab ust menuye degil, ana icerige gider.
  await page.keyboard.press("Tab");
  expect(await (await focused(page)).evaluate((el) => !!(el as Element).closest("main"))).toBe(true);
  expect(problems).toEqual([]);
});

test("odak halkası: kırmızı düğmede, koyu zeminde ve adet kutusunda görünür", async ({ page, problems }) => {
  await page.goto("/");
  // Klavyeyle gelinen dugme (kirmizi, koyu tanitim alaninda): 2 px dis cizgi + beyaz ic halka.
  const cta = page.locator("main").getByRole("link", { name: "Ürünleri Keşfet" }).first();
  await page.keyboard.press("Tab");
  await cta.focus();
  const r = await ring(page);
  expect(r.style).toBe("solid");
  expect(r.width).toBe("2px");
  expect(r.shadow).toContain("rgb(255, 255, 255)");

  // Adet kutusu: kutunun kendisi degil, butun adet kutusu halka alir.
  await page.goto("/urun/forcemig-200");
  const qty = page.locator("main").getByRole("spinbutton", { name: "Adet" }).first();
  await qty.focus();
  const wrapper = await qty.evaluate((el) => {
    const cs = getComputedStyle(el.parentElement!);
    return { style: cs.outlineStyle, width: cs.outlineWidth };
  });
  expect(wrapper).toEqual({ style: "solid", width: "2px" });
  expect(problems).toEqual([]);
});

test("üst menü klavyeyle: ok düğmesi menüyü açar, panel sıradaki Tab durağı; Esc kapatır, odak düğmeye döner", async ({ page, problems }) => {
  await page.goto("/");
  const nav = page.locator("header nav");
  const toggle = nav.getByRole("button", { name: "Destek ve Garanti menüsü" });
  const panel = page.locator("#zw-mega-panel");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toHaveAttribute("aria-controls", "zw-mega-panel");

  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(panel).toBeVisible();
  // Tab panelin ilk baglantisina gider (Tumunu Gor).
  await page.keyboard.press("Tab");
  await expect(panel.getByRole("link", { name: "Tümünü Gör" })).toBeFocused();
  // Panelin sonundan Tab bir sonraki basliga (Kesfet) gider, menu kapanir.
  const links = await panel.locator("a").count();
  for (let i = 0; i < links; i++) await page.keyboard.press("Tab");
  await expect(nav.getByRole("button", { name: "Keşfet" })).toBeFocused();
  await expect(panel).toHaveCount(0);

  // Kesfet basligi dugmedir: Enter acar; Esc kapatir ve odak dugmeye doner.
  const explore = nav.getByRole("button", { name: "Keşfet" });
  await page.keyboard.press("Enter");
  await expect(explore).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  expect(await focusIn(panel)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(explore).toBeFocused();
  await expect(explore).toHaveAttribute("aria-expanded", "false");

  // Urun menusu: Tab gruptan o grubun kategorilerine gider.
  const equipment = nav.getByRole("button", { name: "Ekipmanlar menüsü" });
  await equipment.focus();
  await page.keyboard.press("Enter");
  // Panelin ilk duragi ana sayfa baglantisi (Tumunu Gor), sonra gruplar.
  await page.keyboard.press("Tab");
  await expect(panel.getByRole("link", { name: "Tümünü Gör: Ekipmanlar" })).toBeFocused();
  await page.keyboard.press("Tab");
  const group = await (await focused(page)).evaluate((el) => (el as HTMLElement).hasAttribute("data-mega-group"));
  expect(group).toBe(true);
  await page.keyboard.press("Tab");
  expect(await (await focused(page)).evaluate((el) => !!(el as Element).closest("[data-mega-detail]"))).toBe(true);
  // Shift+Tab ilk kategoriden gruba, oradan Tumunu Gor'e, sonra ok dugmesine doner.
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(equipment).toBeFocused();
  expect(problems).toEqual([]);
});

test("arama penceresi: odak kutuda, Tab içinde döner, arkadaki sayfa etkisiz; Esc kapatır, odak Ara'ya döner", async ({ page, problems }) => {
  await page.goto("/");
  // Anasayfanin tanitim alaninda gorunmeyen slaytlar zaten etkisizdir.
  const inertBefore = await page.locator("[inert]").count();
  const open = page.locator("header").getByRole("button", { name: "Ara", exact: true });
  await open.click();
  const dialog = page.getByRole("dialog", { name: "Ara", exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("textbox", { name: "Ürün, kategori veya model ara…" })).toBeFocused();
  await page.keyboard.type("kaynak");
  await expect(dialog.getByRole("button").nth(3)).toBeVisible();
  for (let i = 0; i < 40; i++) await page.keyboard.press("Tab");
  expect(await focusIn(dialog)).toBe(true);
  expect(await page.locator("main").evaluate((el) => !!el.closest("[inert]"))).toBe(true);
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(open).toBeFocused();
  expect(await page.locator("[inert]").count()).toBe(inertBefore);
  expect(problems).toEqual([]);
});

test("pencere (Modal): odak içeri geçer, arkadaki sayfa etkisiz; Esc kapatır, odak açan düğmeye döner", async ({ page, problems }) => {
  await page.goto("/urun/forcemig-200");
  const opener = page.getByRole("button", { name: "Stoktaki Bayileri Gör" }).first();
  await opener.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  expect(await focusIn(dialog)).toBe(true);
  expect(await opener.evaluate((el) => !!el.closest("[inert]"))).toBe(true);
  expect(await page.locator("header").evaluate((el) => !!el.closest("[inert]"))).toBe(true);
  for (let i = 0; i < 15; i++) await page.keyboard.press("Tab");
  expect(await focusIn(dialog)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
  expect(await page.locator("[inert]").count()).toBe(0);
  expect(problems).toEqual([]);
});

test("telefon menüsü: pencere; odak içinde, Esc kapatır ve odak Menü düğmesine döner, sayfa kaymaz", async ({ page, problems }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Menü", exact: true });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  // Klavyeyle: Icerige atla, sonra Menu.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(toggle).toBeFocused();
  await page.keyboard.press("Enter");
  const drawer = page.getByRole("dialog", { name: "Menü" });
  await expect(drawer).toBeVisible();
  expect(await focusIn(drawer)).toBe(true);
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");

  const section = drawer.getByRole("button", { name: "Ekipmanlar" });
  await expect(section).toHaveAttribute("aria-expanded", "false");
  await section.click();
  await expect(section).toHaveAttribute("aria-expanded", "true");
  for (let i = 0; i < 60; i++) await page.keyboard.press("Tab");
  expect(await focusIn(drawer)).toBe(true);

  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(toggle).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
  expect(problems).toEqual([]);
});

test.describe("girişli üye", () => {
  test.use({ storageState: SESSION.member });
  test("hesap düğmesinin okunan adında görünen ad da var; Esc menüyü kapatır", async ({ page, problems }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto("/");
    const account = page.locator("header").getByRole("button", { name: /^Hesabım \(/ });
    const visible = (await account.innerText()).trim();
    expect(visible.length).toBeGreaterThan(0);
    await expect(account).toHaveAccessibleName(`Hesabım (${visible})`);
    await account.click();
    await expect(account).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Escape");
    await expect(account).toHaveAttribute("aria-expanded", "false");
    await expect(account).toBeFocused();
    expect(problems).toEqual([]);
  });
});
