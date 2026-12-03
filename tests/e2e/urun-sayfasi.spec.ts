import { tr } from "@zenweld/i18n";
import { expect, readDb, setWarehouseStock, test } from "./yardimci";

/**
 * URUN SAYFASI: SATIN ALMA BOLUMU (docs/WEBSITE-KULLANIM.md › 6)
 *
 * Ad iki seviyede (model, tur) ama tek baslik; fiyatin altinda satin alma
 * bilgileri kurallardan (taksit, kargo, iade, garanti); bayi ve online
 * magaza ozeti; depoda yoksa once alternatif; telefonda teknik ozellikler
 * online magaza kutularindan once, asagi inince altta satin alma cubugu;
 * destek dugmesi satin alma dugmelerini ve pencereleri ortmez.
 */
const SLUG = "forcemig-200";

test("satın alma bölümü: iki seviyeli ad, satın alma bilgileri, bayi ve mağaza özeti, bayi penceresi", async ({ page, problems }) => {
  await page.goto(`/urun/${SLUG}`);
  const db = await readDb(page);
  const product = db.products.find((p) => p.slug === SLUG)!;
  const main = page.locator("main");

  // Baslik tam adi okur; model buyuk satir, tur altta.
  const h1 = main.getByRole("heading", { level: 1 });
  await expect(h1).toHaveText(product.name);
  await expect(h1.locator("span")).toHaveText("Çok Fonksiyonlu Kaynak Makinesi");

  // Satin alma bilgileri (ornek veride fiyat ucretsiz kargo sinirinin ustunde).
  const facts = main.getByRole("list", { name: tr.product.factsLabel });
  await expect(facts).toContainText("12 aya varan taksit");
  await expect(facts).toContainText(tr.product.factFreeShipping);
  await expect(facts).toContainText("14 gün iade hakkı");
  await expect(facts).toContainText(`${product.warrantyMonths} ay garanti`);
  await expect(facts.getByRole("link", { name: "Online kayıtla +12 ay" })).toHaveAttribute("href", "/garanti/kayit");
  // Eski genel rozetler ve ayri destek bandi yok.
  await expect(main).not.toContainText("Sanayinin Tercihi");

  // Bayi ozeti: sayi ve iller; online magaza sayisi asagidaki listeye atlar.
  const where = main.getByRole("region", { name: tr.product.whereToBuyLabel });
  await expect(where).toContainText(/\d+ bayide stokta/);
  const count = (await where.getByText(/\d+ bayide stokta/).textContent())!.match(/\d+/)![0];
  await expect(where.getByRole("link", { name: tr.product.seeRetailers })).toHaveAttribute("href", "#online-saticilar");
  await expect(main.locator("#online-saticilar")).toBeAttached();

  // Pencere: baslik urune ozel, sayi "N bayide stokta" (ozetle ayni).
  await where.getByRole("button", { name: tr.product.whereToBuy }).click();
  const dialog = page.getByRole("dialog", { name: tr.product.stockedDealersTitle });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(`${count} bayide stokta`);
  expect(problems).toEqual([]);
});

test("depoda yok: önce STOKTA YOK ve alternatif, bayi düğmesi birincil; taksit ve kargo satırı yok", async ({ page, problems }) => {
  await page.goto(`/urun/${SLUG}`);
  const db = await readDb(page);
  const product = db.products.find((p) => p.slug === SLUG)!;
  await setWarehouseStock(page, { [product.sku]: 0 });

  const main = page.locator("main");
  await expect(main.getByRole("button", { name: tr.product.outOfStock })).toBeDisabled();
  await expect(main).toContainText(tr.product.outOfStockNote);
  await expect(main).toContainText(tr.product.outOfStockBoth);
  const dealers = main.getByRole("button", { name: tr.product.whereToBuy });
  await expect(dealers).toHaveClass(/bg-zw-red-600/);
  const facts = main.getByRole("list", { name: tr.product.factsLabel });
  await expect(facts).toContainText(`${product.warrantyMonths} ay garanti`);
  await expect(facts).not.toContainText("taksit");
  await expect(facts).not.toContainText("kargo");
  expect(problems).toEqual([]);
});

test("telefonda: teknik özellikler mağazalardan önce; aşağıda satın alma çubuğu; pencere açılınca gizlenir; son içerik örtülmez", async ({ page, problems }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/urun/${SLUG}`);
  const main = page.locator("main");

  const specs = main.getByRole("table").first();
  const retailers = main.locator("#online-saticilar");
  expect((await specs.boundingBox())!.y).toBeLessThan((await retailers.boundingBox())!.y);

  const bar = page.getByRole("region", { name: tr.product.buyBarLabel });
  const launcher = page.locator("[data-destek-dugmesi]");
  // Ustte: cubuk yok; sag alttaki destek dugmesi de yok (satin alma bolumunde ayni dugme var).
  await expect(bar).toHaveCount(0);
  await expect(launcher).toHaveCount(0);
  await expect(main.getByRole("button", { name: tr.support.chatButton })).toBeVisible();

  await specs.scrollIntoViewIfNeeded();
  await expect(bar).toBeVisible();
  for (const button of await bar.getByRole("button").all()) {
    const box = (await button.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
  }
  // Destek dugmesi cubugun ustune binmez: cubuk varken gizli, sohbet cubuktan acilir.
  await expect(launcher).toBeHidden();
  await expect(bar.getByRole("button", { name: tr.support.chatButton })).toBeVisible();

  // Cubuktan sepete ekleme.
  await bar.getByRole("button", { name: tr.cart.addToCart }).click();
  await expect(bar).toContainText(tr.product.buyBarAdded);

  // Bayi penceresi cubuktan acilir; acikken cubuk gizli.
  await bar.getByRole("button", { name: tr.product.whereToBuy }).click();
  await expect(page.getByRole("dialog", { name: tr.product.stockedDealersTitle })).toBeVisible();
  await expect(bar).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(bar).toBeVisible();

  // Atlayarak kaydirmada da (ornegin dar ekranda Sepete Ekle ilk ekranin altindayken) cubuk gelir.
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/urun/ultimate-250-mtc");
  await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 3000));
  await expect(bar).toBeVisible();

  // En altta: sayfanin son satiri cubugun ustunde kalir.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(bar).toBeVisible();
  const barTop = (await bar.boundingBox())!.y;
  const lastBottom = await page.evaluate(() => {
    const last = document.querySelector("footer")!.lastElementChild!;
    return last.getBoundingClientRect().bottom;
  });
  expect(lastBottom).toBeLessThanOrEqual(barTop + 1);
  expect(problems).toEqual([]);
});

test("masaüstünde destek düğmesi: satın alma bölümü ekrandayken gizli, aşağıda görünür, pencere açıkken gizli", async ({ page, problems }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/urun/${SLUG}`);
  const main = page.locator("main");
  const launcher = page.locator("[data-destek-dugmesi]");
  await expect(main.getByRole("button", { name: tr.support.chatButton })).toBeVisible();
  await expect(launcher).toHaveCount(0);

  await main.locator("#online-saticilar").scrollIntoViewIfNeeded();
  await expect(launcher).toBeVisible();
  // Alt cubuk genis ekranda yok.
  await expect(page.getByRole("region", { name: tr.product.buyBarLabel })).toBeHidden();

  // Destek dugmesi pencerenin ustunde kalmaz: pencere (burada arama) acikken gizli.
  await page.locator("header").getByRole("button", { name: "Ara", exact: true }).click();
  await expect(page.getByRole("dialog").first()).toBeVisible();
  await expect(launcher).toBeHidden();
  expect(problems).toEqual([]);
});
