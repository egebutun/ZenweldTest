import type { Page } from "@playwright/test";
import { SESSION, expect, test } from "./yardimci";

/**
 * EKRAN GENISLIKLERI (telefon, tablet, dizustu)
 *
 * Sayfa yana tasmaz; sekme cubuklarinda ([data-sekmeler]) hicbir sekme
 * ekranin disinda kalmaz: sigmayan sekmeler alt satira gecer. Genis tablolar
 * kendi kutusunda yana kayar, sayfa kaymaz. Telefonda butun panel sayfalari,
 * tablet ve dizustunde sekmeli sayfalar denenir. Telefonda ve tablette panel
 * menusu tek "Menu" dugmesidir; sayfa ilk ekranda gorunur.
 */
const TABBED = [
  "/yonetim/magaza",
  "/yonetim/urunler/p-evomig-205-p",
  "/yonetim/urunler/yeni",
  "/yonetim/kategoriler/yeni",
  "/yonetim/kuponlar/yeni",
  "/yonetim/haberler/yeni",
  "/yonetim/etkinlikler/yeni",
  "/yonetim/blog/yeni",
  "/yonetim/belgeler",
];
const PANEL = [
  ...TABBED,
  "/yonetim",
  "/yonetim/siparisler",
  "/yonetim/siparisler/o-ornek-129",
  "/yonetim/teklifler",
  "/yonetim/iade-talepleri",
  "/yonetim/kuponlar",
  "/yonetim/urunler",
  "/yonetim/kategoriler",
  "/yonetim/secenekler",
  "/yonetim/stok",
  "/yonetim/yorumlar",
  "/yonetim/bayiler",
  "/yonetim/saticilar",
  "/yonetim/satis-temsilcileri",
  "/yonetim/uyeler",
  "/yonetim/servis-talepleri",
  "/yonetim/garantiler",
  "/yonetim/servis-hesaplari",
  "/yonetim/yedek-parcalar",
  "/yonetim/fiyat-listeleri",
  "/yonetim/seri-numaralari",
  "/yonetim/mesajlar",
  "/yonetim/bayilik-basvurulari",
  "/yonetim/haberler",
  "/yonetim/etkinlikler",
  "/yonetim/blog",
  "/yonetim/hakkimizda",
  "/yonetim/sss",
  "/yonetim/yasal-metinler",
  "/yonetim/sayfa-seo",
  "/yonetim/gorunum",
];
const SITE = ["/", "/urun/evomig-205-p", "/sepet", "/teklif-al", "/servis-talebi", "/garanti/kayit", "/iletisim", "/bayilik-basvurusu", "/hakkimizda"];

/** Sayfanin tasmasi ve ekran disindaki sekmeler. */
async function problems(page: Page, path: string): Promise<string[]> {
  await page.goto(path);
  // Panel ekrani basligiyla, site sayfasi ana icerigiyle cizilmis olur.
  await expect(page.locator(path.startsWith("/yonetim") ? "h1" : "main").first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  const found = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const out: string[] = [];
    const overflow = document.documentElement.scrollWidth - width;
    if (overflow > 0) out.push(`sayfa ${overflow} px yana taşıyor`);
    for (const bar of document.querySelectorAll("[data-sekmeler]")) {
      for (const tab of bar.querySelectorAll("button")) {
        const box = tab.getBoundingClientRect();
        if (box.width > 0 && (box.left < 0 || box.right > width)) out.push(`sekme ekran dışında: ${tab.textContent?.trim()}`);
      }
    }
    return out;
  });
  return found.map((p) => `${path}: ${p}`);
}

async function check(page: Page, width: number, paths: string[]) {
  await page.setViewportSize({ width, height: 900 });
  const found: string[] = [];
  for (const path of paths) found.push(...(await problems(page, path)));
  expect(found).toEqual([]);
}

test.describe("panel", () => {
  test.use({ storageState: SESSION.admin });
  test("telefonda (390 px) sayfalar taşmaz, sekmeler ekranda", async ({ page }) => {
    test.setTimeout(180_000);
    await check(page, 390, PANEL);
  });
  test("telefonda menü tek düğme: sayfa ilk ekranda; menü açılır, sayfa seçilince kapanır", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/yonetim/magaza");
    const toggle = page.getByRole("button", { name: /^Menü/ });
    const nav = page.locator("#panel-menu");
    await expect(toggle).toContainText("Mağaza Ayarları");
    await expect(nav).toBeHidden();
    // Sayfanin basligi ilk ekranda (menunun altinda kalmaz).
    const title = await page.getByRole("heading", { name: "Mağaza Ayarları" }).boundingBox();
    expect(title!.y + title!.height).toBeLessThan(844);

    await toggle.click();
    await expect(nav).toBeVisible();
    // Acik sayfanin grubu (Satis) acik gelir.
    await nav.getByRole("link", { name: "Siparişler" }).click();
    await expect(page).toHaveURL(/\/yonetim\/siparisler$/);
    await expect(nav).toBeHidden();
    await expect(toggle).toContainText("Siparişler");
  });

  test("dizüstünde menü solda açık, Menü düğmesi yok", async ({ page }) => {
    await page.goto("/yonetim/magaza");
    await expect(page.locator("#panel-menu")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Menü/ })).toBeHidden();
  });

  for (const width of [768, 1280]) {
    test(`${width} px'te sekmeli sayfalar taşmaz, sekmeler ekranda`, async ({ page }) => {
      test.setTimeout(120_000);
      await check(page, width, TABBED);
    });
  }
});

test("site: telefonda ve tablette sayfalar taşmaz, ürün sekmeleri ekranda", async ({ page }) => {
  test.setTimeout(120_000);
  await check(page, 390, SITE);
  await check(page, 768, SITE);
});

test("sepet: dolu sepet 320 ve 360 px'te kesilmez; tutar, adet ve silme düğmeleri ekranda", async ({ page }) => {
  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/urun/evomig-205-p");
    await page.locator("main").getByRole("button", { name: "Sepete Ekle" }).first().click();
    await page.goto("/sepet");
    await expect(page.getByRole("button", { name: "Kaldır" }).first()).toBeVisible();
    await page.waitForLoadState("networkidle");
    const clipped = await page.evaluate(() => {
      const view = document.documentElement.clientWidth;
      const out: string[] = [];
      for (const el of document.querySelectorAll("main button, main a, main input, main dd, main dt")) {
        const box = el.getBoundingClientRect();
        if (box.width > 0 && (box.left < -0.5 || box.right > view + 0.5)) {
          out.push(`${el.tagName} ${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 24)} ${Math.round(box.right)}`);
        }
      }
      const main = document.querySelector("main")!;
      if (main.scrollWidth > main.clientWidth) out.push(`main ${main.scrollWidth - main.clientWidth} px kırpılıyor`);
      return out;
    });
    expect(clipped, `${width} px`).toEqual([]);
  }
});

test.describe("üye", () => {
  test.use({ storageState: SESSION.member });

  test("ödeme: 320 ve 360 px'te tutar çubuğu ekranda; toplam ve düğme kesilmez, sayfa taşmaz", async ({ page }) => {
    await page.goto("/urun/evomig-205-p");
    await page.locator("main").getByRole("button", { name: "Sepete Ekle" }).first().click();
    for (const width of [320, 360]) {
      await page.setViewportSize({ width, height: 640 });
      await page.goto("/odeme");
      const bar = page.getByTestId("checkout-bar");
      await expect(bar).toBeVisible();
      await page.waitForLoadState("networkidle");
      const clipped = await page.evaluate(() => {
        const view = document.documentElement.clientWidth;
        const out: string[] = [];
        const els = document.querySelectorAll("main button, main a, main input, main dd, main dt, [data-testid=checkout-bar] *");
        for (const el of els) {
          if (el.closest("[aria-hidden=true]") || !el.checkVisibility({ visibilityProperty: true })) continue;
          const box = el.getBoundingClientRect();
          if (box.width > 0 && (box.left < -0.5 || box.right > view + 0.5)) {
            out.push(`${el.tagName} ${(el.textContent ?? "").trim().slice(0, 24)} ${Math.round(box.right)}`);
          }
        }
        const main = document.querySelector("main")!;
        if (main.scrollWidth > main.clientWidth) out.push(`main ${main.scrollWidth - main.clientWidth} px kırpılıyor`);
        return out;
      });
      expect(clipped, `${width} px`).toEqual([]);
      // Cubugun dugmeleri en az 44 px yuksekliginde.
      for (const button of await bar.getByRole("button").all()) {
        expect((await button.boundingBox())!.height, `${width} px`).toBeGreaterThanOrEqual(44);
      }
    }
  });
});

test("ürün listesi telefonda: kartlar satır halinde, bir ekranda en az iki ürün; adet, Sepete Ekle ve kalp kartta", async ({ page }) => {
  const path = "/ekipmanlar/kaynak-makineleri/mig-gazalti-kaynak-makineleri";
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(path);
    const cards = page.locator("main div.group").filter({ has: page.getByRole("button", { name: "Favori" }) });
    await expect(cards.first()).toBeVisible();
    const [first, second] = [await cards.nth(0).boundingBox(), await cards.nth(1).boundingBox()];
    // Iki kart, 72 px'lik ust menunun altindaki tek ekrana sigar.
    expect(second!.y + second!.height - first!.y, `${width} px`).toBeLessThanOrEqual(800 - 72);
    // Fotograf solda ve kucuk, ad yaninda (satir kart).
    const photo = await cards.nth(0).locator("a[aria-hidden]").boundingBox();
    const title = await cards.nth(0).getByRole("heading").boundingBox();
    expect(photo!.width).toBeLessThan(first!.width / 2);
    expect(title!.x).toBeGreaterThan(photo!.x + photo!.width);
    // K-126: her kartta adet kutusu ve Sepete Ekle (ya da STOKTA YOK); kalp kartta.
    for (let i = 0; i < (await cards.count()); i++) {
      const card = cards.nth(i);
      await expect(card.getByRole("button", { name: "Favori" })).toHaveCount(1);
      const add = card.getByRole("button", { name: "Sepete Ekle" });
      if (await add.count()) await expect(card.getByRole("spinbutton", { name: "Adet" })).toHaveCount(1);
      else await expect(card).toContainText("STOKTA YOK");
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  // Genis ekranda normal kart: fotograf ustte, kart genisliginde.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(path);
  const card = page.locator("main div.group").filter({ has: page.getByRole("button", { name: "Favori" }) }).first();
  const photo = await card.locator("a[aria-hidden]").boundingBox();
  const box = await card.boundingBox();
  expect(photo!.width).toBeGreaterThan(box!.width * 0.9);
});

test.describe("teknik servis paneli", () => {
  test.use({ storageState: SESSION.service });

  test("telefonda ve tablette sayfalar taşmaz; telefonda menü düğmeyle açılır", async ({ page }) => {
    const pages = ["/teknik-servis/giris", "/teknik-servis", "/teknik-servis/hesap", "/teknik-servis/talepler", "/teknik-servis/talepler/yeni"];
    await check(page, 390, pages);
    await check(page, 768, pages);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/teknik-servis");
    const nav = page.locator("#servis-menu");
    await expect(nav).toBeHidden();
    await page.getByRole("button", { name: "Menü" }).click();
    await nav.getByRole("link", { name: "Hesabım" }).click();
    await expect(page).toHaveURL(/\/teknik-servis\/hesap$/);
    await expect(nav).toBeHidden();
  });
});
