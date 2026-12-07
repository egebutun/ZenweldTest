import type { Page } from "@playwright/test";
import { expect, test } from "./yardimci";

/**
 * ILETISIM › OFIS HARITALARI VE CEREZ SECIMI (kod incelemesi 8.12)
 *
 * Google haritasi cerezleri kabul eden ziyaretcide hemen yuklenir; kabul
 * etmeyende ya da henuz secmeyende "Haritayi goster"e basilinca. Testte
 * Google'a gidilmez: harita istekleri bos yanitla karsilanir ve sayilir.
 */
const KEY = "zenweld.cookie-consent.v1";

async function watchGoogle(page: Page): Promise<string[]> {
  const requests: string[] = [];
  await page.route(/^https:\/\/(maps|www)\.google\.com\//, (route) => {
    requests.push(route.request().url());
    return route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>harita</title>" });
  });
  return requests;
}

/** Yardimci her sayfada "Tumunu Kabul Et" secimini yazar; bu testler kendi secimini yazar. */
async function setChoice(page: Page, choice: "necessary" | null) {
  await page.addInitScript(
    ([key, value]) => {
      if (value) localStorage.setItem(key, JSON.stringify({ choice: value, at: "test" }));
      else localStorage.removeItem(key);
    },
    [KEY, choice] as const,
  );
}

const maps = (page: Page) => page.locator('main iframe[src*="google.com/maps"]');
const showButtons = (page: Page) => page.getByRole("button", { name: "Haritayı göster" });

test("çerezleri kabul eden ziyaretçide ofis haritaları hemen yüklenir", async ({ page }) => {
  const google = await watchGoogle(page);
  await page.goto("/iletisim");
  await expect(maps(page)).toHaveCount(2);
  await expect(showButtons(page)).toHaveCount(0);
  // Harita gec yuklenir (loading="lazy"): goruse girince Google'a gidilir.
  await maps(page).last().scrollIntoViewIfNeeded();
  await expect.poll(() => google.length).toBeGreaterThan(0);
});

test("çerez seçimi kaydı bozuksa seçim yok sayılır: harita kapalı, Haritayı göster çıkar", async ({ page }) => {
  await watchGoogle(page);
  await page.addInitScript((key) => localStorage.setItem(key, "{}"), KEY);
  await page.goto("/iletisim");
  await expect(showButtons(page)).toHaveCount(2);
  await expect(maps(page)).toHaveCount(0);
});

test("çerezleri reddeden ziyaretçide Google'a gidilmez; Haritayı göster o ofisin haritasını açar", async ({ page }) => {
  const google = await watchGoogle(page);
  await setChoice(page, "necessary");
  await page.goto("/iletisim");
  await expect(showButtons(page)).toHaveCount(2);
  await expect(page.getByText("Harita Google Haritalar'dan yüklenir.").first()).toBeVisible();
  await expect(maps(page)).toHaveCount(0);
  expect(google).toEqual([]);

  await showButtons(page).first().click();
  await expect(maps(page)).toHaveCount(1);
  await expect(showButtons(page)).toHaveCount(1);
  // Yol tarifi baglantisi haritadan bagimsiz hep durur.
  await expect(page.getByRole("link", { name: /Yol tarifi al/ })).toHaveCount(2);
});

test("seçim yapmamış ziyaretçide harita kapalı gelir; bantta Tümünü Kabul Et'e basınca sayfa yenilenmeden açılır", async ({ page }) => {
  const google = await watchGoogle(page);
  await setChoice(page, null);
  await page.goto("/iletisim");
  await expect(showButtons(page)).toHaveCount(2);
  expect(google).toEqual([]);

  await page.getByRole("button", { name: "Tümünü Kabul Et" }).click();
  await expect(maps(page)).toHaveCount(2);
  await expect(showButtons(page)).toHaveCount(0);
});
