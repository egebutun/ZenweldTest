import { tr } from "@zenweld/i18n";
import { categoryHref, createSeedDatabase, groupHref } from "@zenweld/data";
import { PLAIN_EQUIPMENT } from "../ornek-veri";
import { changeDb, expect, openDrawer, openMenu, test } from "./yardimci";

/**
 * DESTEK VE GARANTI VE KESFET: UST MENU, /destek VE /yasal/iade (demo modu;
 * docs/WEBSITE-KULLANIM.md › 2 Ust menu, 19 Destek ve Garanti, 21 Yasal metinler)
 *
 * Urun menulerinin grup ve kategori baglantilari sayfanin HTML'inde
 * bastan durur, kapaliyken gizlidir (docs/SEO.md › 16 › B8.3).
 *
 * Veritabani modundaki hali: tests/e2e-db/destek.spec.ts.
 */

/** Destek ve Garanti: menudeki iki kolon (yukaridan asagi) ve /destek kartlari bu sirada. */
const LINKS: [string, string][] = [
  ["İletişim", "/iletisim"],
  ["Yetkili Bayi ve Servis Bul", "/yetkili-bayi-ve-servis-agi"],
  ["Servis Talebi", "/servis-talebi"],
  ["Sık Sorulan Sorular", "/sss"],
  ["Garanti Kaydı", "/garanti/kayit"],
  ["Garanti Sorgulama", "/garanti/sorgulama"],
  ["Garanti Koşulları", "/garanti/kosullar"],
  ["İade ve Değişim", "/yasal/iade"],
];

/** Kesfet: uc kolon ve sirayla baglantilari. */
const EXPLORE: [string, [string, string][]][] = [
  ["Kurumsal", [["Hakkımızda", "/hakkimizda"], ["Satış Temsilcilerimiz", "/satis-temsilcilerimiz"], ["Bayimiz Olun", "/bayilik-basvurusu"]]],
  ["Güncel", [["Haberler", "/haberler"], ["Etkinlikler", "/etkinlikler"], ["Blog", "/blog"], ["Videolar", "/videolar"]]],
  ["Diğer", [["Ürün Seçici", "/urun-secici"], ["Ultimate Kaynak Rehberi", "/kaynak-rehberi"], ["MSDS", "/msds"], ["Parti Sertifikaları", "/parti-sertifikalari"]]],
];

/** Iade ve Degisim sayfasinin basindaki sabit yazi (KARARLAR K-65). */
const RETURNS_NOTICE =
  "İade veya Değişim Talebi işlemleriniz için SİPARİŞLERİM menüsündeki ilgili siparişi (son 14 gün içerisinde teslim edilmiş) seçerek ilerleyebilirsiniz.";

test.use({ viewport: { width: 1440, height: 900 } });

test("üst menü sırası: FORCE, ürün bölümleri, Destek ve Garanti, en sonda Keşfet", async ({ page, problems }) => {
  await page.goto("/");
  await expect(page.locator("header nav > *")).toHaveText(["FORCE", "Ekipmanlar", "Güvenlik", "Aksesuarlar", "Dolgu Metalleri", "Destek ve Garanti", "Keşfet"]);
  expect(problems).toEqual([]);
});

test("Destek ve Garanti menüsü: iki kolonda sekiz sembollü bağlantı; Tümünü Gör /destek'i açar; Esc ve dışarı tıklama kapatır", async ({ page, problems }) => {
  await page.goto("/");
  const title = page.locator("header nav").getByRole("link", { name: "Destek ve Garanti" });
  await expect(title).toHaveAttribute("href", "/destek");

  const panel = page.locator(".zw-mega");
  await openMenu(page, title, panel.getByRole("link", { name: "Tümünü Gör" }));
  const links = panel.locator("ul a");
  await expect(links).toHaveCount(LINKS.length);
  for (const [i, [label, href]] of LINKS.entries()) {
    await expect(links.nth(i)).toHaveAttribute("href", href);
    await expect(links.nth(i)).toContainText(label);
    await expect(links.nth(i).locator("svg").first()).toBeVisible();
  }
  // Ilk dort sol kolonda, son dort sag kolonda (kolon basligi yok).
  await expect(panel.locator("ul").nth(0).locator("a")).toHaveCount(4);
  await expect(panel.locator("ul").nth(1).locator("a").first()).toContainText("Garanti Kaydı");

  // Esc menuyu kapatir; tekrar acilinca bulanik alana tiklamak da kapatir
  // (dokunmatik ekranda fare menuden cikmaz).
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await page.mouse.move(700, 600);
  await title.hover();
  await expect(panel).toBeVisible();
  await page.locator(".zw-mega-backdrop").dispatchEvent("click");
  await expect(panel).toHaveCount(0);

  await page.mouse.move(700, 600);
  await title.hover();
  await panel.getByRole("link", { name: "Tümünü Gör" }).click();
  await expect(page).toHaveURL(/\/destek$/);
  await expect(page.locator(".zw-mega")).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("Keşfet menüsü: başlığı sayfa açmaz; solda açıklama, sağda Kurumsal, Güncel, Diğer kolonlarında sembollü bağlantılar", async ({ page, problems }) => {
  await page.goto("/");
  const title = page.locator("header nav").getByRole("button", { name: "Keşfet" });
  await expect(page.locator("header nav").getByRole("link", { name: "Keşfet" })).toHaveCount(0);

  const panel = page.locator(".zw-mega");
  const intro = panel.getByText("Zenweld'i tanıyın; haberler, etkinlikler, rehberler ve belgeler tek yerde.");
  await openMenu(page, title, intro);
  // Fare panelin icine gecer: yavas makinede ust menu kayarsa baska basligin uzerine dusmesin.
  await intro.hover();
  await expect(panel.getByRole("link", { name: "Tümünü Gör" })).toHaveCount(0);
  for (const [i, [heading, links]] of EXPLORE.entries()) {
    const column = panel.locator("ul").nth(i).locator("..");
    await expect(column).toContainText(heading);
    const items = column.locator("a");
    await expect(items).toHaveCount(links.length);
    for (const [j, [label, href]] of links.entries()) {
      await expect(items.nth(j)).toHaveAttribute("href", href);
      await expect(items.nth(j)).toContainText(label);
      await expect(items.nth(j).locator("svg").first()).toBeVisible();
    }
  }

  // Basliga tiklamak bir sayfa acmaz.
  await title.click();
  await expect(page).toHaveURL(/\/$/);
  expect(problems).toEqual([]);
});

/** Urun menulerinin gruplari ve simgeleri (grubun adresi; KARARLAR K-161). */
const GROUPS: [string, string[]][] = [
  ["Ekipmanlar", ["lazer-makineleri", "kaynak-makineleri"]],
  ["Güvenlik", ["kaynak-maskeleri", "koruyucu-giyim"]],
  ["Aksesuarlar", ["lazer-aksesuarlari", "mig-aksesuarlari", "tig-aksesuarlari", "mma-aksesuarlari", "plazma-kesme-aksesuarlari", "diger-aksesuarlar"]],
  ["Dolgu Metalleri", ["mig-telleri", "tig-telleri"]],
];

test("ürün menüleri: her grubun yanında kendi simgesi; panelden eklenen grupta genel kutu simgesi; telefon menüsünde de", async ({ page, problems }) => {
  await page.goto("/");
  const nav = page.locator("header nav");
  const panel = page.locator(".zw-mega");
  for (const [menu, slugs] of GROUPS) {
    await openMenu(page, nav.getByText(menu, { exact: true }).first(), panel.locator(`[data-grup-simge="${slugs[0]}"]`));
    const icons = panel.locator("[data-grup-simge]");
    await expect(icons).toHaveCount(slugs.length);
    expect(await icons.evaluateAll((els) => els.map((e) => e.getAttribute("data-grup-simge")))).toEqual(slugs);
  }
  const kaynak = panel.locator('[data-grup-simge="kaynak-makineleri"]');

  // Panelden eklenen (adresi listede olmayan) grup: genel kutu simgesi.
  await changeDb(page, (db) => {
    db.categoryGroups.push({ id: "g-deneme", slug: "deneme-grubu", section: "ekipmanlar", name: "Deneme Grubu", order: 99 });
  });
  const fallback = panel.locator('[data-grup-simge="deneme-grubu"]');
  await openMenu(page, nav.getByText("Ekipmanlar", { exact: true }).first(), fallback);
  expect(await fallback.innerHTML()).toContain("M3.75 7.5 12 3.25");
  await expect(kaynak).toBeVisible();
  expect(await kaynak.innerHTML()).not.toContain("M3.75 7.5 12 3.25");

  // Telefon menusunde grup basliklarinin yaninda da.
  await page.setViewportSize({ width: 390, height: 844 });
  const drawer = await openDrawer(page);
  await drawer.getByRole("button", { name: "Aksesuarlar" }).click();
  await expect(drawer.locator('[data-grup-simge="mig-aksesuarlari"]')).toBeVisible();
  expect(problems).toEqual([]);
});

test("telefon menüsü: Destek ve Garanti'de kolon başlığı yok; Keşfet'te Kurumsal, Güncel, Diğer başlıkları var", async ({ page, problems }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const drawer = await openDrawer(page);

  await drawer.getByRole("button", { name: "Destek ve Garanti" }).click();
  for (const [label, href] of LINKS) await expect(drawer.getByRole("link", { name: label, exact: true })).toHaveAttribute("href", href);
  await expect(drawer.getByText("Destek", { exact: true })).toHaveCount(0);
  await expect(drawer.getByText("Garanti", { exact: true })).toHaveCount(0);

  await drawer.getByRole("button", { name: "Keşfet" }).click();
  for (const [heading] of EXPLORE) await expect(drawer.getByText(heading, { exact: true })).toBeVisible();
  expect(problems).toEqual([]);
});

/** Urun menulerindeki grup ve kategori baglantilari (ornek veriden). */
const seed = createSeedDatabase();
const PRODUCT_SECTIONS = ["ekipmanlar", "guvenlik", "aksesuarlar", "dolgu-metalleri"];
const menuGroups = seed.categoryGroups.filter((g) => PRODUCT_SECTIONS.includes(g.section));
const MENU_HREFS = [
  ...menuGroups.map(groupHref),
  ...seed.categories.filter((c) => menuGroups.some((g) => g.section === c.section && g.slug === c.group)).map(categoryHref),
];
/** Denemelerde kullanilan kategori: Ekipmanlar › Kaynak Makineleri (ilk grup degil). */
const MIG = seed.categories.find((c) => c.slug === "mig-gazalti-kaynak-makineleri")!;
const MIG_GROUP = seed.categoryGroups.find((g) => g.slug === MIG.group)!;

test("menü bağlantıları sayfanın HTML'inde: bütün bölüm, grup ve kategori bağlantıları JavaScript çalışmadan da var, gizli (SEO.md › 16 › B8.3)", async ({ browser, request }) => {
  expect(MENU_HREFS.length).toBeGreaterThan(50);
  // Sunucunun gonderdigi HTML (tarayici yok, JavaScript calismaz).
  for (const path of ["/", "/iletisim", `/urun/${PLAIN_EQUIPMENT.slug}`]) {
    const html = await (await request.get(path)).text();
    for (const section of PRODUCT_SECTIONS) expect.soft(html, `${path}: /${section}`).toContain(`href="/${section}"`);
    for (const href of MENU_HREFS) expect.soft(html, `${path}: ${href}`).toContain(`href="${href}"`);
    expect.soft(html, `${path}: kategori adı`).toContain(`>${MIG.name}</a>`);
  }

  // JavaScript kapali tarayicida: baglanti telefon menusunun icinde, gizli.
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto("/iletisim");
    const link = page.locator(`[role="dialog"][aria-label="Menü"] a[href="${categoryHref(MIG)}"]`);
    await expect(link).toHaveCount(1);
    await expect(link).toBeHidden();
  } finally {
    await context.close();
  }
});

test("kapalı menünün bağlantıları görünmez, ekran okuyucuya okunmaz, Tab'da durulmaz; menü açılınca kategori görünür ve sayfasını açar", async ({ page, problems }) => {
  await page.goto("/iletisim");
  const hidden = page.locator(`a[href="${categoryHref(MIG)}"]`);
  await expect(hidden).toHaveCount(1);
  await expect(hidden).toBeHidden();
  await expect(page.getByRole("link", { name: MIG.name })).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "Menü" })).toHaveCount(0);

  // Ilk Tab "Icerige atla" (K-191); sonra ust menunun ogelerinden dogrudan sayfanin icerigine gecer; gizli menude durmaz.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: tr.common.skipToContent })).toBeFocused();
  let inHeader = true;
  for (let i = 0; i < 30 && inHeader; i++) {
    await page.keyboard.press("Tab");
    inHeader = await page.evaluate(() => !!document.activeElement?.closest("header"));
  }
  expect(await page.evaluate(() => !!document.activeElement?.closest("main"))).toBe(true);

  // Menu acilinca: grubun uzerine gelince kategori gorunur, tiklayinca sayfasi acilir.
  const panel = page.locator(".zw-mega");
  const group = panel.getByRole("link", { name: MIG_GROUP.name, exact: true });
  await openMenu(page, page.locator("header nav").getByText("Ekipmanlar", { exact: true }).first(), group);
  await group.hover();
  const link = panel.getByRole("link", { name: MIG.name });
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(new RegExp(`${categoryHref(MIG)}$`));
  await expect(panel).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("telefon menüsü: kapalıyken bağlantıları gizli; açılınca bölümler kapalı gelir, Tab yalnızca görünenlerde durur; bölüm açılınca kategori görünür ve sayfasını açar", async ({ page, problems }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/iletisim");
  const hidden = page.locator(`a[href="${categoryHref(MIG)}"]`);
  await expect(hidden).toBeHidden();

  const drawer = await openDrawer(page);
  const dialog = page.getByRole("dialog", { name: "Menü" });
  await expect(dialog.getByRole("button", { name: "Kapat" })).toBeFocused();
  // Bolumler kapali: kategori baglantisi hala gizli, Tab yalnizca basliklarda ve Kapat'ta durur.
  await expect(hidden).toBeHidden();
  await expect(drawer.getByRole("link", { name: MIG.name })).toHaveCount(0);
  const stops: string[] = [];
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    stops.push(await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      return el.innerText.trim() || el.getAttribute("aria-label") || "";
    }));
  }
  expect(stops).toEqual(["FORCE", "Ekipmanlar", "Güvenlik", "Aksesuarlar", "Dolgu Metalleri", "Destek ve Garanti", "Keşfet", "Kapat"]);

  await drawer.getByRole("button", { name: "Ekipmanlar" }).click();
  const link = drawer.getByRole("link", { name: MIG.name });
  await expect(link).toBeVisible();
  await expect(drawer.getByRole("link", { name: MIG_GROUP.name, exact: true })).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(new RegExp(`${categoryHref(MIG)}$`));
  await expect(dialog).toHaveCount(0);

  // Yeniden acilinca bolumler yine kapali gelir.
  const again = await openDrawer(page);
  await expect(again.getByRole("link", { name: MIG.name })).toHaveCount(0);
  await expect(again.getByRole("button", { name: "Ekipmanlar" })).toBeVisible();
  expect(problems).toEqual([]);
});

test("/destek: başlık, menüdeki sekiz kart aynı sırada (İletişim ilk); kırmızı iletişim kutusu yok", async ({ page, problems }) => {
  await page.goto("/destek");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Zenweld\s*Destek ve Garanti/);
  await expect(page).toHaveTitle(/Destek ve Garanti/);

  const main = page.locator("main");
  const cards = main.locator("ul li a");
  await expect(cards).toHaveCount(LINKS.length);
  for (const [i, [label, href]] of LINKS.entries()) {
    await expect(cards.nth(i)).toHaveAttribute("href", href);
    await expect(cards.nth(i).getByRole("heading", { level: 3 })).toHaveText(label);
  }
  await expect(cards.first()).toContainText("Bize ulaşın");
  await expect(main).not.toContainText("Destek ekibimize ulaşın");

  await main.getByRole("link", { name: /^Servis Talebi/ }).click();
  await expect(page).toHaveURL(/\/servis-talebi$/);
  expect(problems).toEqual([]);
});

test("/yasal/iade: başlığın hemen altında koyu, sabit yönlendirme yazısı; diğer yasal metinlerde yok", async ({ page, problems }) => {
  await page.goto("/yasal/iade");
  const notice = page.locator("main").getByText(/^İade veya Değişim Talebi işlemleriniz için SİPARİŞLERİM menüsündeki ilgili siparişi/);
  await expect(notice).toHaveText(RETURNS_NOTICE);
  expect(Number(await notice.evaluate((el) => getComputedStyle(el).fontWeight))).toBeGreaterThanOrEqual(700);
  // Yazi "Son guncelleme"nin ve panelden gelen metnin ustundedir.
  const [top, updated] = await Promise.all([notice.boundingBox(), page.locator("main").getByText(/^Son güncelleme/).boundingBox()]);
  expect(top!.y).toBeLessThan(updated!.y);

  await page.goto("/yasal/kvkk");
  await expect(page.locator("main")).not.toContainText("SİPARİŞLERİM");
  expect(problems).toEqual([]);
});
