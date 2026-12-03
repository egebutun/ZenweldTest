import type { Locator, Page } from "@playwright/test";
import { expect, openDrawer, test } from "./yardimci";

/**
 * DOKUNMATIK EKRAN (demo modu; docs/WEBSITE-KULLANIM.md › 1 Dokunmatik
 * ekranda, 2 Ust menu)
 *
 * - Tablette (1024 px ve ustu, parmakla) ust menu basligina ilk dokunus
 *   menuyu acar, sayfaya gitmez; acik basliga ikinci dokunus ya da panelin
 *   ustundeki "Tumunu Gor" bolum sayfasina gider. Fareyle tiklama eskisi
 *   gibi dogrudan gider.
 * - Parmakla kullanilan ekranda ust bar simgeleri, telefon menusunun
 *   satirlari ve kapatma dugmesi, urun kartindaki kalp, adet kutusu,
 *   sepetteki silme dugmesi, kartta urunun adi, alt bilgi baglantilari,
 *   bulten onay kutusunun satiri ve KVKK baglantisi ve iletisim sayfasindaki
 *   telefonlar en az 44 px'lik dokunma alani tasir.
 * - Force haritasinda noktanin yanina (22 px icine) dokunmak en yakin ili
 *   secer.
 */

test.use({ hasTouch: true });

/** Ogenin dokunma alani (px). */
const size = (el: Locator) => el.evaluate((e) => {
  const r = e.getBoundingClientRect();
  return { w: Math.round(r.width), h: Math.round(r.height) };
});
async function atLeast44(el: Locator) {
  const s = await size(el);
  expect(s.w, await el.evaluate((e) => e.outerHTML.slice(0, 80))).toBeGreaterThanOrEqual(44);
  expect(s.h, await el.evaluate((e) => e.outerHTML.slice(0, 80))).toBeGreaterThanOrEqual(44);
}
/** Sayfa hazir olana kadar (ilk dokunuslar bosa gidebilir) menuyu acmayi dener. */
async function tapUntilOpen(page: Page, title: Locator, trigger: Locator) {
  await expect(async () => {
    if ((await trigger.getAttribute("aria-expanded")) !== "true") await title.tap();
    await expect(trigger).toHaveAttribute("aria-expanded", "true", { timeout: 1500 });
  }).toPass({ timeout: 20_000 });
}

for (const viewport of [{ width: 1024, height: 768 }, { width: 1180, height: 820 }]) {
  test(`tablet ${viewport.width} px: ilk dokunuş menüyü açar, sayfada kalır; Tümünü Gör ve ikinci dokunuş bölüme gider`, async ({ page, problems }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const nav = page.locator("header nav");
    const title = nav.getByRole("link", { name: "Ekipmanlar", exact: true });
    const trigger = nav.getByRole("button", { name: "Ekipmanlar menüsü" });
    const href = await title.getAttribute("href");
    expect(href).toBeTruthy();

    await tapUntilOpen(page, title, trigger);
    await expect(page).toHaveURL(/\/$/);
    const panel = page.locator("#zw-mega-panel");
    const hub = panel.getByRole("link", { name: "Tümünü Gör: Ekipmanlar" });
    await expect(hub).toBeVisible();
    await expect(hub).toHaveAttribute("href", href!);
    await atLeast44(hub);

    // Acik basliga ikinci dokunus bolum sayfasina gider.
    await title.tap();
    await expect(page).toHaveURL(new RegExp(`${href}$`));

    // Kesfet'in sayfasi yok: dokunus acar, ikinci dokunus kapatir.
    const explore = nav.getByRole("button", { name: "Keşfet" });
    await tapUntilOpen(page, explore, explore);
    await explore.tap();
    await expect(explore).toHaveAttribute("aria-expanded", "false");

    // Panelin ustundeki Tumunu Gor de bolume gider.
    await page.goto("/");
    await tapUntilOpen(page, title, trigger);
    await hub.tap();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    expect(problems).toEqual([]);
  });
}

test.describe("fareli bilgisayar", () => {
  test.use({ hasTouch: false, viewport: { width: 1440, height: 900 } });
  test("fareyle tıklama başlığın sayfasına doğrudan gider", async ({ page, problems }) => {
    await page.goto("/");
    const title = page.locator("header nav").getByRole("link", { name: "Ekipmanlar", exact: true });
    const href = await title.getAttribute("href");
    await title.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    expect(problems).toEqual([]);
  });
});

test.describe("telefon (390 px, parmakla)", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true });

  test("üst bar, telefon menüsü ve alt bilgi: dokunma alanları en az 44 px", async ({ page, problems }) => {
    await page.goto("/");
    const header = page.locator("header");
    for (const name of ["Menü", "Ara", "Sepetim"]) await atLeast44(header.getByRole("button", { name, exact: true }).or(header.getByRole("link", { name, exact: true })).first());
    await atLeast44(header.getByRole("link", { name: /Yetkili Bayi/ }).first());
    await atLeast44(header.getByRole("button", { name: /^Hesabım/ }).or(header.getByRole("link", { name: /^Hesabım/ })).first());

    const footer = page.locator("footer");
    // Yasal bağlantılar telefonda kapalı gelir; açılınca onlar da 44 px olmalı.
    await footer.getByRole("button", { name: "Politikalar & Yasal" }).tap();
    const links = footer.locator("ul a");
    const count = await links.count();
    expect(count).toBeGreaterThan(5);
    for (let i = 0; i < count; i++) expect((await size(links.nth(i))).h).toBeGreaterThanOrEqual(44);
    // Bulten: onay kutusunun satiri (etiketin tamami kutuyu isaretler) ve KVKK baglantisi.
    await atLeast44(footer.locator("label").filter({ has: page.locator("input[type=checkbox]") }));
    await atLeast44(footer.locator("p a[href='/yasal/kvkk']"));

    const drawer = await openDrawer(page);
    const dialog = page.getByRole("dialog", { name: "Menü" });
    await atLeast44(dialog.getByRole("button", { name: "Kapat" }));
    const section = drawer.getByRole("button", { name: "Ekipmanlar" });
    await section.tap();
    await expect(section).toHaveAttribute("aria-expanded", "true");
    const rows = page.locator("#zw-drawer-ekipmanlar a");
    expect(await rows.count()).toBeGreaterThan(2);
    for (let i = 0; i < (await rows.count()); i++) expect((await size(rows.nth(i))).h).toBeGreaterThanOrEqual(44);
    expect(problems).toEqual([]);
  });

  test("ürün kartı ve sepet: kalp, ad, adet kutusu, Sepete Ekle ve Kaldır en az 44 px; satır taşmaz", async ({ page, problems }) => {
    await page.goto("/ekipmanlar/kaynak-makineleri/mig-gazalti-kaynak-makineleri");
    const favourite = page.locator("main").getByRole("button", { name: "Favori" }).first();
    const card = favourite.locator("..");
    await atLeast44(favourite);
    await atLeast44(card.getByRole("button", { name: "Azalt" }));
    await atLeast44(card.getByRole("button", { name: "Artır" }));
    expect((await size(card.getByRole("spinbutton", { name: "Adet" }))).h).toBeGreaterThanOrEqual(44);
    const add = card.getByRole("button", { name: "Sepete Ekle" });
    expect((await size(add)).h).toBeGreaterThanOrEqual(44);
    // Urunun adi (kartin tek baglantisi).
    await atLeast44(card.getByRole("link").filter({ has: page.locator("h3") }));

    await page.goto("/urun/evomig-205-p");
    await page.locator("main").getByRole("button", { name: "Sepete Ekle" }).first().tap();
    await page.goto("/sepet");
    await expect(page.getByRole("button", { name: "Kaldır" }).first()).toBeVisible();
    await atLeast44(page.locator("main").getByRole("button", { name: "Kaldır" }).first());
    await atLeast44(page.locator("main").getByRole("button", { name: "Artır" }).first());
    for (const width of [320, 360]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    expect(problems).toEqual([]);
  });

  test("iletişim: telefon ve e-posta bağlantıları en az 44 px yüksek", async ({ page, problems }) => {
    await page.goto("/iletisim");
    const phones = page.locator('main a[href^="tel:"], main a[href^="mailto:"]');
    expect(await phones.count()).toBeGreaterThan(1);
    for (let i = 0; i < (await phones.count()); i++) expect((await size(phones.nth(i))).h).toBeGreaterThanOrEqual(44);
    expect(problems).toEqual([]);
  });

  test("Force haritası: noktanın yanına dokunmak en yakın ili seçer", async ({ page, context, problems }) => {
    await context.route(/openstreetmap/, (r) => r.abort());
    await page.goto("/force");
    const dot = page.locator('[data-force-city="Samsun"]');
    await dot.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
    // Konum sabitlenene kadar (gec yuklenen gorseller) bekle.
    let box = await dot.boundingBox();
    await expect(async () => {
      const now = await dot.boundingBox();
      const same = now!.y === box!.y;
      box = now;
      expect(same).toBe(true);
    }).toPass({ intervals: [300], timeout: 10_000 });
    await expect(dot).toHaveAttribute("aria-pressed", "false");
    // Noktanin 15 px sagi: dugmenin disi, haritanin ustu.
    await page.touchscreen.tap(box!.x + box!.width / 2 + 15, box!.y + box!.height / 2);
    await expect(dot).toHaveAttribute("aria-pressed", "true");
    expect(problems).toEqual([]);
  });
});
