import { expect, openMenu, test } from "./yardimci";

/**
 * HIZ KURALLARI (docs/SEO.md › 18)
 *
 * Önceden yükleme (9): sayfa açılınca ekrandaki bağlantıların sayfaları
 * indirilmez; ziyaretçi bağlantının üzerine gelince (masaüstü) ya da
 * dokununca (telefon) indirilir. Ölçüm: scripts/sayfa-olcumu.mjs.
 */
const prefetches = (page: import("@playwright/test").Page) => {
  const list: string[] = [];
  page.on("request", (r) => {
    if (r.headers()["next-router-prefetch"]) list.push(new URL(r.url()).pathname);
  });
  return list;
};

test("önceden yükleme: açılışta yok; masaüstünde bağlantının üzerine gelince o sayfa yüklenir", async ({ page, problems }) => {
  const list = prefetches(page);
  await page.goto("/ekipmanlar/kaynak-makineleri/mig-gazalti-kaynak-makineleri");
  await page.waitForLoadState("networkidle");
  expect(list).toEqual([]);
  const link = page.locator("main a[href^='/urun/']").first();
  const href = (await link.getAttribute("href"))!;
  await link.hover();
  await expect.poll(() => list).toContain(href);
  expect(problems).toEqual([]);
});

test.describe("telefon", () => {
  test.use({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
  test("önceden yükleme: telefonda bağlantıya dokununca sayfa yüklenir ve açılır", async ({ page, problems }) => {
    const list = prefetches(page);
    await page.goto("/ekipmanlar/kaynak-makineleri/mig-gazalti-kaynak-makineleri");
    await page.waitForLoadState("networkidle");
    expect(list).toEqual([]);
    const link = page.locator("main a[href^='/urun/']").first();
    const href = (await link.getAttribute("href"))!;
    await link.tap();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    expect(problems).toEqual([]);
  });
});

test("ilk ekrandaki görsel öncelikli, diğerleri ekrana yaklaşınca yüklenir (SEO.md › 18, madde 16)", async ({ page, problems }) => {
  await page.goto("/ekipmanlar/kaynak-makineleri/mig-gazalti-kaynak-makineleri");
  const images = page.locator("main a[href^='/urun/'] img");
  await expect(images.first()).toHaveAttribute("loading", "eager");
  await expect(images.first()).toHaveAttribute("fetchpriority", "high");
  await expect(images.nth(1)).toHaveAttribute("loading", "lazy");
  await page.goto("/ekipmanlar/kaynak-makineleri");
  await expect(page.locator("main img").first()).toHaveAttribute("fetchpriority", "high");
  await page.goto("/urun/evomig-205-p");
  await expect(page.locator("main img").first()).toHaveAttribute("fetchpriority", "high");
  expect(problems).toEqual([]);
});

test("yazı tipleri: gövde Inter ile çizilir; Türkçe harfler küçük dosyadan gelir, büyük latin-ext dosyaları inmez (SEO.md › 18, madde 10)", async ({ page, problems }) => {
  const fonts: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith(".woff2")) fonts.push(r.url().split("/").pop()!);
  });
  await page.goto("/haberler/zenweld-izmir-uretim-tesisi-acildi");
  await page.waitForLoadState("networkidle");
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toMatch(/^"Inter Variable", "Inter Fallback"/);
  expect(await page.evaluate(() => [...document.fonts].some((f) => f.family === "Inter Variable" && f.status === "loaded"))).toBe(true);
  expect(fonts.some((f) => f.startsWith("inter-turkce"))).toBe(true);
  expect(fonts.filter((f) => f.includes("latin-ext"))).toEqual([]);
  expect(problems).toEqual([]);
});

/**
 * Sayfanin indirdigi JavaScript dosyalarinda bir yazi geciyor mu. Dosyalar
 * indikce okunur; sayfa degismeden once sorulur.
 */
function scriptsContain(page: import("@playwright/test").Page) {
  const bodies: Promise<string>[] = [];
  page.on("response", (r) => {
    if (r.request().resourceType() === "script" && r.ok()) bodies.push(r.text().catch(() => ""));
  });
  return async (text: string) => (await Promise.all(bodies)).some((body) => body.includes(text));
}

/** Karsilama penceresinin koduna ozgu yazi (WelcomeOverlay.tsx). */
const WELCOME_CODE = "zw-welcome-title";

test("karşılama penceresinin kodu yalnızca anasayfada ve pencere açılacaksa iner (SEO.md › 18, madde 38)", async ({ browser, page, problems }) => {
  // Yeni ziyaretci (pencere kapali gelmez): baska sayfalarda kod inmez, anasayfada iner.
  const context = await browser.newContext();
  try {
    const visitor = await context.newPage();
    const loaded = scriptsContain(visitor);
    for (const path of ["/giris", "/urun/evomig-205-p", "/ekipmanlar"]) {
      await visitor.goto(path);
      await visitor.waitForLoadState("networkidle");
      await visitor.waitForTimeout(1000);
      expect(await loaded(WELCOME_CODE), path).toBe(false);
    }
    await visitor.goto("/");
    await expect(visitor.getByRole("dialog", { name: "Zenweld'e Hoş Geldiniz" })).toBeVisible();
    expect(await loaded(WELCOME_CODE)).toBe(true);
  } finally {
    await context.close();
  }

  // Pencereyi bu oturumda kapatmis ziyaretci (testlerin tarayicisi): anasayfada da inmez.
  const loaded = scriptsContain(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1000);
  expect(await loaded(WELCOME_CODE)).toBe(false);
  expect(problems).toEqual([]);
});

/**
 * Masaustu menu panelinin (MegaMenu.tsx: urun onizlemeleri dahil) ve menu
 * simgelerinin (MenuIcons.tsx: genel kutu simgesi) koduna ozgu yazilar.
 */
const MENU_PANEL_CODE = "zw-mega-content";
const MENU_ICON_CODE = "M3.75 7.5 12 3.25l8.25 4.25v9L12 20.75 3.75 16.5Z";

test("menü paneli ve menü simgelerinin kodu sayfa açılınca inmez; menü açılınca iner (SEO.md › 18, madde 39)", async ({ page, problems }) => {
  const loaded = scriptsContain(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1000);
  expect(await loaded(MENU_PANEL_CODE)).toBe(false);
  expect(await loaded(MENU_ICON_CODE)).toBe(false);
  await openMenu(page, page.locator("header nav").getByText("Ekipmanlar", { exact: true }).first(), page.locator(".zw-mega [data-grup-simge]").first());
  expect(await loaded(MENU_PANEL_CODE)).toBe(true);
  expect(await loaded(MENU_ICON_CODE)).toBe(true);
  expect(problems).toEqual([]);
});

test.describe("telefon menüsü", () => {
  test.use({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
  test("menü simgelerinin kodu telefon menüsü açılınca iner; masaüstü menü panelininki inmez (SEO.md › 18, madde 39)", async ({ page, problems }) => {
    const loaded = scriptsContain(page);
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(await loaded(MENU_ICON_CODE)).toBe(false);
    // Dokunarak acilir (sayfa hazir degilken dokunus bosa gidebilir; menu gorunene kadar yeniden).
    const drawer = page.getByRole("dialog", { name: "Menü" });
    await expect(async () => {
      await page.getByRole("button", { name: "Menü", exact: true }).tap();
      await expect(drawer).toBeVisible({ timeout: 1500 });
    }).toPass({ timeout: 20_000 });
    await drawer.getByRole("button", { name: "Ekipmanlar" }).tap();
    await expect(drawer.locator("[data-grup-simge]").first()).toBeVisible();
    expect(await loaded(MENU_ICON_CODE)).toBe(true);
    expect(await loaded(MENU_PANEL_CODE)).toBe(false);
    expect(problems).toEqual([]);
  });
});
