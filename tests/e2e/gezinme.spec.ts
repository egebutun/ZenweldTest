import type { Locator, Page } from "@playwright/test";
import { expect, openDrawer, test } from "./yardimci";

/**
 * UST MENU VE ARAMA PENCERESI (demo modu; docs/WEBSITE-KULLANIM.md › 2 Ust
 * menu, 8 Arama)
 *
 * - Fareyle menu: basligin ustunden gecip giden fare menu acmaz; basligin
 *   uzerinde kisa bir an duran fare acar. Acik menuden panele inerken yoldaki
 *   baslik menuyu degistirmez. Fare cikinca menu biraz bekleyip kapanir.
 *   Arkadaki sayfa soluklasir, bulaniklasmaz.
 * - Ust menu bulunulan bolumu gosterir (aria-current); telefon menusunde
 *   bolum acik gelir, sayfanin baglantisi isaretlidir.
 * - 1024 px'te urun adlari kelime kelime alt alta kirilmaz.
 * - Urunu olmayan bolumun menusunde sayi ve urun bolmesi yok; durumu
 *   anlatan not, Bayiden Sorun ve Ekipmanlara Goz At var.
 * - Klavyeyle gelinen ok dugmesi ust barin alt cizgisine degmez.
 * - Telefonda (320, 360 px) logo ile Ara kutusu arasinda bosluk var.
 * - Arama penceresi: adi yazilan sonuc en ustte (En iyi eslesme); gruplar en
 *   iyi sonuclarinin sirasiyla; kutu bosken ve sonuc yokken yol gosterir;
 *   telefonda ekranin tamami.
 */

const nav = (page: Page) => page.locator("header nav");
const panel = (page: Page) => page.locator("#zw-mega-panel");

/** Elemanin ortasi (fareyi oraya goturmek icin). */
async function center(el: Locator) {
  const b = (await el.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

/**
 * Fareyi basliga goturup menunun acilmasini bekler. Sayfa henuz hazir
 * degilken fare olayi bosa gidebilir; menu acilana kadar fare basliktan
 * cikip yeniden girer.
 */
async function hoverOpen(page: Page, title: Locator, shows: Locator) {
  const { x, y } = await center(title);
  await expect(async () => {
    await page.mouse.move(x, y + 28);
    await page.mouse.move(x, y);
    await expect(shows).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 20_000 });
}

test.describe("masaüstü (1440 px, fare)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("menü: geçip giden fare açmaz, duran fare açar; panele inerken yoldaki başlık menüyü değiştirmez; çıkınca kapanır; sayfa bulanıklaşmaz", async ({ page, problems }) => {
    await page.goto("/");
    const equipment = nav(page).getByRole("link", { name: "Ekipmanlar", exact: true });
    const safety = nav(page).getByRole("link", { name: "Güvenlik", exact: true });
    const support = nav(page).getByRole("link", { name: "Destek ve Garanti", exact: true });
    await expect(equipment).toBeVisible();
    const [a, b, c] = await Promise.all([center(equipment), center(safety), center(support)]);
    const hub = panel(page).getByRole("link", { name: "Tümünü Gör: Ekipmanlar" });
    // Sayfa hazir: menu bir kez acilip kapanir. Arkadaki sayfa yalnizca soluklasir.
    await hoverOpen(page, equipment, hub);
    await expect(page.locator(".zw-mega-backdrop")).toHaveCSS("backdrop-filter", "none");
    await page.mouse.move(700, 880);
    await expect(panel(page)).toHaveCount(0);

    // Basliklarin ustunden hizla gecen fare (her baslikta tek adim) menu
    // acmaz. Yuklu makinede adim gecikip menu acildiysa kapanip tekrar denenir.
    await expect(async () => {
      await page.mouse.move(700, 880);
      await expect(panel(page)).toHaveCount(0, { timeout: 1500 });
      await page.mouse.move(a.x - 200, a.y);
      await page.mouse.move(c.x + 300, c.y, { steps: 4 });
      await page.waitForTimeout(400);
      await expect(panel(page)).toHaveCount(0, { timeout: 100 });
    }).toPass({ timeout: 15_000 });

    // Basligin uzerinde duran fare acar.
    await page.mouse.move(a.x, a.y);
    await expect(hub).toBeVisible();

    // Acik menuden capraz inerken Guvenlik'in ustunden kisa gecis (bir
    // atlama, ~40 ms) menuyu degistirmez. Yuklu makinede fare adimi
    // gecikebilir: menu degistiyse Ekipmanlar yeniden acilip tekrar denenir.
    await expect(async () => {
      if (!(await hub.isVisible())) {
        await page.mouse.move(a.x, a.y + 28);
        await page.mouse.move(a.x, a.y);
        await expect(hub).toBeVisible({ timeout: 1500 });
      }
      await page.mouse.move(b.x, b.y);
      await page.mouse.move(b.x + 40, b.y + 160);
      await page.waitForTimeout(400);
      await expect(hub).toBeVisible({ timeout: 100 });
    }).toPass({ timeout: 15_000 });


    // Fare ust bardan ve panelden cikinca menu kapanir.
    await page.mouse.move(700, 880);
    await expect(panel(page)).toHaveCount(0);
    expect(problems).toEqual([]);
  });

  test("bulunulan bölüm üst menüde işaretli (aria-current); anasayfada hiçbiri", async ({ page, problems }) => {
    const cases: [string, string, "page" | "true"][] = [
      ["/ekipmanlar", "Ekipmanlar", "page"],
      ["/ekipmanlar/kaynak-makineleri", "Ekipmanlar", "true"],
      ["/urun/y300-qcw", "Ekipmanlar", "true"],
      ["/guvenlik", "Güvenlik", "page"],
      ["/garanti/kayit", "Destek ve Garanti", "true"],
      ["/destek", "Destek ve Garanti", "page"],
      ["/hakkimizda", "Keşfet", "true"],
      ["/force", "FORCE", "page"],
    ];
    for (const [path, label, value] of cases) {
      await page.goto(path);
      const current = nav(page).locator("[aria-current]");
      await expect(current, path).toHaveCount(1);
      await expect(current, path).toHaveText(label);
      await expect(current, path).toHaveAttribute("aria-current", value);
    }
    await page.goto("/");
    await expect(nav(page).locator("[aria-current]")).toHaveCount(0);
    expect(problems).toEqual([]);
  });

  test("ürünü olmayan bölümün menüsü: sayı ve ürün bölmesi yok; yakında notu, Bayiden Sorun ve Ekipmanlara Göz At", async ({ page, problems }) => {
    await page.goto("/");
    const empty = panel(page).locator("[data-menu-bos]");
    await hoverOpen(page, nav(page).getByRole("link", { name: "Güvenlik", exact: true }), empty);
    await expect(empty.locator("[data-menu-yakinda]")).toContainText("Bu bölümün ürünleri yakında eklenecek.");
    await expect(empty.getByRole("link", { name: "Bayiden Sorun" })).toHaveAttribute("href", "/yetkili-bayi-ve-servis-agi");
    await expect(empty.getByRole("link", { name: "Ekipmanlara Göz At" })).toHaveAttribute("href", "/ekipmanlar");
    // Kategoriler aciklamalariyla; "0" ve "Tumunu Gor (N)" yok.
    await expect(empty.getByRole("link", { name: /Otomatik Kararan Baş Maskeleri/ })).toBeVisible();
    await expect(empty.getByText(/^0$/)).toHaveCount(0);
    await expect(empty.getByRole("link", { name: /Tümünü Gör \(/ })).toHaveCount(0);

    // Urunlu bolumde sayilar ve urunler yerinde.
    await page.mouse.move(700, 880);
    await expect(panel(page)).toHaveCount(0);
    await hoverOpen(page, nav(page).getByRole("link", { name: "Ekipmanlar", exact: true }), panel(page).getByRole("link", { name: "Tümünü Gör: Ekipmanlar" }));
    await expect(panel(page).locator("[data-menu-bos]")).toHaveCount(0);
    await expect(panel(page).getByRole("link", { name: /Y300 QCW Lazer Kaynak Makinesi/ })).toBeVisible();
    expect(problems).toEqual([]);
  });
});

test("1024 px: menüde ürün adları kelime kelime alt alta kırılmaz; klavyeyle gelinen ok düğmesi üst barın alt çizgisine değmez", async ({ page, problems }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/ekipmanlar");
  await hoverOpen(page, nav(page).getByRole("link", { name: "Ekipmanlar", exact: true }), panel(page).getByRole("link", { name: "Tümünü Gör: Ekipmanlar" }));
  // Uc urunlu kategori secilir (fare kisa bir an durur).
  await panel(page).getByRole("link", { name: /^Lazer Temizleme/ }).hover();
  const names = panel(page).locator("[data-mega-detail] a[href^='/urun/'] .font-semibold");
  await expect(names).toHaveCount(3);
  for (const width of await names.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width))) {
    expect(width).toBeGreaterThan(120);
  }

  // Ok dugmesi: odak halkasi (4 px) dahil ust barin icinde kalir.
  await page.mouse.move(500, 740);
  await expect(panel(page)).toHaveCount(0);
  const toggle = nav(page).getByRole("button", { name: "Güvenlik menüsü" });
  await toggle.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveCSS("opacity", "1");
  const [box, header] = await Promise.all([toggle.boundingBox(), page.locator("header").first().boundingBox()]);
  expect(box!.y + box!.height + 4).toBeLessThanOrEqual(header!.y + 72 - 2);
  expect(problems).toEqual([]);
});

test.describe("telefon (parmakla)", () => {
  test.use({ hasTouch: true, isMobile: true });

  for (const width of [320, 360]) {
    test(`${width} px: logo ile Ara kutusu arasında en az 16 px; üst bar düğmeleri 44 px`, async ({ page, problems }) => {
      await page.setViewportSize({ width, height: 740 });
      await page.goto("/");
      const header = page.locator("header").first();
      const logo = (await header.getByRole("link").first().boundingBox())!;
      const search = header.getByRole("button", { name: "Ara", exact: true });
      const box = (await search.boundingBox())!;
      expect(box.x - (logo.x + logo.width)).toBeGreaterThanOrEqual(16);
      for (const el of [search, header.getByRole("button", { name: "Menü", exact: true }), header.getByRole("link", { name: "Sepetim" })]) {
        const b = (await el.boundingBox())!;
        expect(Math.round(b.width)).toBeGreaterThanOrEqual(44);
        expect(Math.round(b.height)).toBeGreaterThanOrEqual(44);
      }
      expect(problems).toEqual([]);
    });
  }

  test("telefon menüsü bulunulan bölümle açılır; sayfanın bağlantısı işaretli", async ({ page, problems }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/garanti/kayit");
    const drawer = await openDrawer(page);
    const section = drawer.getByRole("button", { name: /Destek ve Garanti/ });
    await expect(section).toHaveAttribute("aria-expanded", "true");
    const here = drawer.locator("[aria-current]");
    await expect(here).toHaveCount(1);
    await expect(here).toHaveText("Garanti Kaydı");
    await expect(here).toHaveAttribute("aria-current", "page");
    expect(problems).toEqual([]);
  });

  test("arama penceresi telefonda ekranın tamamı; sonuç yokken bölümler, sık aranan konular ve kısayollar", async ({ page, problems }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: "Ara", exact: true }).tap();
    const dialog = page.getByRole("dialog", { name: "Ara", exact: true });
    await dialog.locator("input").fill("qxqzv");
    await expect(dialog.locator("[data-arama-sonucsuz]")).toContainText("Sonuç bulunamadı");
    const ways = dialog.locator("[data-arama-yollar]");
    for (const [name, href] of [
      ["Ekipmanlar", "/ekipmanlar"],
      ["Dolgu Metalleri", "/dolgu-metalleri"],
      ["Garanti Kaydı", "/garanti/kayit"],
      ["Servis Talebi", "/servis-talebi"],
      ["Yetkili Bayi ve Servis Bul", "/yetkili-bayi-ve-servis-agi"],
    ]) {
      await expect(ways.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
    }
    const box = (await dialog.boundingBox())!;
    expect(Math.round(box.height)).toBeGreaterThanOrEqual(844 - 1);
    // Sik aranan konu basinca aranir.
    await ways.getByRole("button", { name: "TIG", exact: true }).tap();
    await expect(dialog.locator("input")).toHaveValue("TIG");
    await expect(dialog.getByRole("button", { name: /Tümünü Gör/ })).toBeVisible();
    expect(problems).toEqual([]);
  });
});

test.describe("arama penceresi (1440 px)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  async function openSearch(page: Page) {
    await page.goto("/");
    const dialog = page.getByRole("dialog", { name: "Ara", exact: true });
    await expect(async () => {
      await page.locator("header").getByRole("button", { name: "Ara", exact: true }).click();
      await expect(dialog).toBeVisible({ timeout: 1500 });
    }).toPass({ timeout: 20_000 });
    return dialog;
  }

  test("adı yazılan sonuç en üstte (En iyi eşleşme); gruplar en iyi sonuçlarının sırasıyla; Enter onu açar", async ({ page, problems }) => {
    const dialog = await openSearch(page);
    const input = dialog.locator("input");
    const best = dialog.locator("[data-arama-en-iyi]");

    await input.fill("garanti kaydı");
    await expect(best).toContainText("En iyi eşleşme");
    await expect(best).toContainText("Garanti Kaydı");

    await input.fill("ForceArc 200");
    await expect(best).toContainText("ForceArc 200 MMA");

    // "garanti": garanti sayfalari urunlerden (aciklamasinda "garanti" gecen) once gelir.
    await input.fill("garanti");
    await expect(best).toContainText("Garanti");
    const titles = dialog.locator("div.bg-zw-grey-50");
    await expect(titles.nth(1)).toHaveText("Sayfalar");
    await expect(dialog.getByText("Ürünler", { exact: true })).toBeVisible();

    // Kutu bosken yol gosterir; Enter en iyi eslesmeyi acar.
    await input.fill("");
    await expect(dialog.locator("[data-arama-yollar]")).toBeVisible();
    await input.fill("garanti kaydı");
    await expect(best).toContainText("Garanti Kaydı");
    await input.press("Enter");
    await expect(page).toHaveURL(/\/garanti\/kayit$/);
    expect(problems).toEqual([]);
  });
});
