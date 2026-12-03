import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./yardimci";

/**
 * BAYI VE SERVIS AGI HARITASI (demo modu; docs/WEBSITE-KULLANIM.md › Bayi
 * ve servis ağı)
 *
 * Telefonda: once harita, hemen altinda secili nokta karti, sonra liste
 * sayfayla birlikte akar (icinde ayrica kayan kutu yok). Haritada bir
 * isaretciye dokununca o noktanin karti haritanin altinda acilir ve ekranda
 * gorunur. Genis ekranda isaretci listedeki karti secer ve gorunur alana
 * getirir; harita sayfa kayarken yanda kalir. Ara / WhatsApp / Yol Tarifi en
 * az 44 px yuksekliktedir; kartta baglanti dugmenin icinde degildir.
 * Anasayfadaki bolum ve urun sayfasindaki "Stoktaki Bayileri Gör" penceresi
 * ayni bileseni kullanir.
 */

const DEALER = "Ostim Kaynak Ekipmanları";

/** Leaflet isaretcisine dokunma (isaretcinin kutusu 0x0; olay dogrudan verilir). */
async function tapMarker(scope: Page | Locator, name: string) {
  const marker = scope.locator(`.leaflet-marker-icon[title="${name}"]`);
  await expect(marker).toHaveCount(1);
  await marker.dispatchEvent("click");
}

/** Icinde ayrica kayan (dikey) kutu sayisi. */
const innerScrollers = (root: Locator) =>
  root.evaluate((el) =>
    [...el.querySelectorAll("*")].filter((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 2).length,
  );

test("telefonda: harita önce, işaretçiye dokununca bayi kartı haritanın altında; liste kaydırma kutusu değil; düğmeler 44 px", async ({ page, problems }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/yetkili-bayi-ve-servis-agi");
  const main = page.locator("main");
  await expect(main.locator(".leaflet-marker-icon").first()).toBeAttached();

  // Liste sayfayla akar; harita listenin ustunde
  expect(await innerScrollers(main)).toBe(0);
  const mapTop = (await main.locator(".leaflet-container").boundingBox())!.y;
  const firstCard = main.locator("ul > li").first();
  expect(mapTop).toBeLessThan((await firstCard.boundingBox())!.y);

  // Gecerli yapi: baglanti dugmenin icinde, dugme baglantinin icinde degil
  await expect(main.locator("button a, a button")).toHaveCount(0);
  for (const link of await firstCard.getByRole("link").all()) {
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }

  // Isaretciye dokunma: kart haritanin altinda, ekranda
  await tapMarker(main, DEALER);
  const panel = main.locator("[aria-live=polite]").filter({ visible: true });
  await expect(panel.getByRole("heading", { name: DEALER })).toBeVisible();
  await expect(panel.getByRole("heading", { name: DEALER })).toBeInViewport();
  await expect(panel.getByRole("link", { name: /Ara/ })).toHaveAttribute("href", /^tel:/);
  await expect(panel.getByRole("link", { name: /Yol Tarifi/ })).toHaveAttribute("href", /google\.com\/maps\/dir/);

  // Listeden klavyeyle secim: bayinin adi secim dugmesidir
  const pick = main.locator("ul > li").getByRole("button", { name: "Adana Kaynak Dünyası" });
  await pick.focus();
  await page.keyboard.press("Enter");
  await expect(pick).toHaveAttribute("aria-pressed", "true");
  await expect(panel.getByRole("heading", { name: "Adana Kaynak Dünyası" })).toBeInViewport();
  expect(problems).toEqual([]);
});

test("geniş ekranda: işaretçi listedeki kartı seçip görünür yapar; harita sayfa kayarken yanda kalır", async ({ page, problems }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/yetkili-bayi-ve-servis-agi");
  const main = page.locator("main");
  await expect(main.locator(".leaflet-marker-icon").first()).toBeAttached();
  expect(await innerScrollers(main)).toBe(0);

  const last = "Gaziantep Sanayi Kaynak";
  await tapMarker(main, last);
  const card = main.locator("ul > li").filter({ has: page.getByRole("button", { name: last }) });
  await expect(card.getByRole("button", { name: last })).toHaveAttribute("aria-pressed", "true");
  await expect(card).toBeInViewport();
  // Harita yapiskan: kart gorunur alana kaydiginda harita da ekranda
  await expect(main.locator(".leaflet-container")).toBeInViewport();
  expect(problems).toEqual([]);
});

test("anasayfa bölümü ve ürün sayfasındaki pencere: işaretçiye dokununca bayi kartı açılır; pencerede kayan kutu yok", async ({ page, problems }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const home = page.locator("section").filter({ has: page.getByRole("heading", { name: /Size En Yakın Zenweld Bayi/ }) });
  await home.scrollIntoViewIfNeeded();
  await expect(home.locator(".leaflet-marker-icon").first()).toBeAttached();
  await tapMarker(home, DEALER);
  await expect(home.getByRole("heading", { name: DEALER })).toBeInViewport();
  for (const link of await home.locator("[aria-live=polite]").getByRole("link").all()) {
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }

  await page.goto("/urun/forcemig-200");
  await page.getByRole("button", { name: "Stoktaki Bayileri Gör" }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator(".leaflet-marker-icon").first()).toBeAttached();
  expect(await innerScrollers(dialog)).toBe(0);
  await expect(dialog.locator("button a, a button")).toHaveCount(0);
  const name = await dialog.locator(".leaflet-marker-icon").first().getAttribute("title");
  await tapMarker(dialog, name!);
  await expect(dialog.locator("[aria-live=polite]").filter({ visible: true }).getByRole("heading", { name: name! })).toBeInViewport();
  expect(problems).toEqual([]);
});
