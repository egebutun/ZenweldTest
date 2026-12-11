import { SESSION, addTestOptions, changeDb, expect, readDb, setWarehouseStock, test } from "./yardimci";
import { PLAIN_EQUIPMENT } from "../ornek-veri";

/**
 * ZENWELD DEPO STOGU (docs/IS-KURALLARI.md › 20, KARARLAR K-82)
 *
 * Stok test icinde ayarlanir (ornek veriden bagimsiz): depoda olmayan urun
 * ve secenek "STOKTA YOK" gosterir ve sepete eklenmez; sepete eklendikten
 * sonra stogu biten urunle odemeye gecilmez; adet stokla sinirli (K-181);
 * panelde depo stogu gorunur.
 */
test.use({ storageState: SESSION.admin });

test("depoda olmayan ürün STOKTA YOK gösterir ve sepete eklenmez", async ({ page, problems }) => {
  await page.goto(`/urun/${PLAIN_EQUIPMENT.slug}`);
  const db = await readDb(page);
  const product = db.products.find((p) => p.slug === PLAIN_EQUIPMENT.slug)!;
  await setWarehouseStock(page, { [product.sku]: 0 });

  const main = page.locator("main");
  // Sayfanın sepet düğmesi yerine devre dışı STOKTA YOK (alttaki önerilen
  // ürünlerin kendi düğmeleri kalır).
  await expect(page.getByRole("button", { name: "STOKTA YOK" })).toBeDisabled();

  // Kategori sayfasındaki kartında da STOKTA YOK yazar.
  const category = db.categories.find((c) => c.slug === product.categorySlug)!;
  const group = db.categoryGroups.find((g) => g.slug === category.group)!;
  await page.goto(`/${group.section}/${group.slug}/${category.slug}`);
  const card = main.locator("div.group", { hasText: product.name }).first();
  await expect(card).toContainText("STOKTA YOK");
  expect(problems).toEqual([]);
});

test("seçenekli üründe yalnızca stoksuz seçenek sepete eklenmez", async ({ page, problems }) => {
  const slug = PLAIN_EQUIPMENT.slug;
  await page.goto(`/urun/${slug}`);
  await addTestOptions(page, slug);
  await setWarehouseStock(page, { "ZW-E2E-S4": 0 });

  const outOfStock = page.getByRole("button", { name: "STOKTA YOK" });
  await expect(outOfStock).toHaveCount(0);
  await page.getByRole("button", { name: "Su Soğutmalı", exact: true }).click();
  await expect(outOfStock).toBeDisabled();
  await page.getByRole("button", { name: "Hava Soğutmalı", exact: true }).click();
  await expect(outOfStock).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("sepete eklendikten sonra stoğu biten ürünle ödemeye geçilmez", async ({ page, problems }) => {
  await page.goto(`/urun/${PLAIN_EQUIPMENT.slug}`);
  // İlk "Sepete Ekle" sayfanın kendi düğmesidir (önerilen ürünler altta).
  await page.locator("main").getByRole("button", { name: "Sepete Ekle" }).first().click();
  await expect(page.locator("main")).toContainText("Sepete eklendi");
  const db = await readDb(page);
  const sku = db.products.find((p) => p.slug === PLAIN_EQUIPMENT.slug)!.sku;
  await setWarehouseStock(page, { [sku]: 0 });

  await page.goto("/sepet");
  const main = page.locator("main");
  await expect(main).toContainText("STOKTA YOK");
  await expect(page.getByRole("button", { name: "Ödemeye Geç" })).toBeDisabled();
  await expect(main).toContainText("Sepetinizde stokta olmayan ürün var");

  // Stok gelince yeniden ödemeye geçilebilir.
  await setWarehouseStock(page, { [sku]: 3 });
  // Engel kalkinca dugme degil, odeme sayfasina giden baglanti (kalan notlar 7.8).
  await expect(page.getByRole("link", { name: "Ödemeye Geç" })).toBeVisible();
  expect(problems).toEqual([]);
});

test("adet depo stoğuyla sınırlı: stokta 3 adet varken en çok 3 eklenir, fazlasında uyarı; stok azalırsa ödemeye geçilmez (K-181)", async ({ page, problems }) => {
  const warning = "Bu ürün için stokta yalnızca 3 adet bulunuyor.";
  await page.goto(`/urun/${PLAIN_EQUIPMENT.slug}`);
  const db = await readDb(page);
  const sku = db.products.find((p) => p.slug === PLAIN_EQUIPMENT.slug)!.sku;
  await setWarehouseStock(page, { [sku]: 3 });

  // Urun sayfasi: + ile 3'e kadar cikar; 4. basista adet 3'te kalir, uyari cikar.
  const main = page.locator("main");
  const quantity = main.getByLabel("Adet").first();
  const plus = main.getByRole("button", { name: "Artır" }).first();
  await plus.click();
  await plus.click();
  await expect(quantity).toHaveValue("3");
  await expect(main).not.toContainText(warning);
  await plus.click();
  await expect(quantity).toHaveValue("3");
  await expect(main).toContainText(warning);
  // Adet azalinca uyari kalkar; yazarak da stoktan fazlasi girilemez.
  await main.getByRole("button", { name: "Azalt" }).first().click();
  await expect(main).not.toContainText(warning);
  await quantity.fill("7");
  await expect(quantity).toHaveValue("3");
  await expect(main).toContainText(warning);

  await main.getByRole("button", { name: "Sepete Ekle" }).first().click();
  await expect(main).toContainText("Sepete eklendi");
  await expect(main).not.toContainText(warning);
  // Sepette 3 adet var: bir daha eklenmek istenince eklenmez, uyari cikar.
  await main.getByRole("button", { name: "Sepete Ekle" }).first().click();
  await expect(main).toContainText(warning);
  await expect(main).not.toContainText("Sepete eklendi");
  const cartQuantity = () => page.evaluate(() => (JSON.parse(localStorage.getItem("zenweld.cart.v1") ?? "[]") as { quantity: number }[])[0]?.quantity);
  expect(await cartQuantity()).toBe(3);

  // Sepet: + ile 4 istenince adet 3'te kalir, uyari cikar; odemeye gecilir.
  await page.goto("/sepet");
  const line = main.getByLabel("Adet").first();
  await expect(line).toHaveValue("3");
  await expect(main).not.toContainText(warning);
  await main.getByRole("button", { name: "Artır" }).first().click();
  await expect(line).toHaveValue("3");
  await expect(main).toContainText(warning);
  await expect(page.getByRole("link", { name: "Ödemeye Geç" })).toBeVisible();

  // Stok sonradan 2'ye inerse satir isaretlenir, odemeye gecilmez; adet azalinca gecilir.
  await setWarehouseStock(page, { [sku]: 2 });
  await expect(main).toContainText("Bu ürün için stokta yalnızca 2 adet bulunuyor.");
  await expect(page.getByRole("button", { name: "Ödemeye Geç" })).toBeDisabled();
  await expect(main).toContainText("Sepetinizdeki bir ürünün adedi stoktakinden fazla.");
  // + adedi degistirmez (azaltmaz da), yalnizca uyari kalir.
  await main.getByRole("button", { name: "Artır" }).first().click();
  await expect(main.getByLabel("Adet").first()).toHaveValue("3");
  await main.getByRole("button", { name: "Azalt" }).first().click();
  await expect(main.getByLabel("Adet").first()).toHaveValue("2");
  await expect(page.getByRole("link", { name: "Ödemeye Geç" })).toBeVisible();
  // Adet stoga inince uyari kalkar.
  await expect(main).not.toContainText("stokta yalnızca");
  expect(problems).toEqual([]);
});

test("panelde Ürünler listesinde depo stoğu görünür", async ({ page, problems }) => {
  await page.goto("/yonetim/urunler");
  const db = await readDb(page);
  const product = db.products.find((p) => p.slug === PLAIN_EQUIPMENT.slug)!;
  await changeDb(page, (d) => {
    d.warehouseStock = d.warehouseStock.filter((r) => r.sapItemCode !== product.sku);
    d.warehouseStock.push({ sapItemCode: product.sku, quantity: 7, syncedAt: new Date().toISOString() });
  });
  await expect(page.locator("th", { hasText: "Depo Stoğu" })).toBeVisible();
  await expect(page.locator("body")).toContainText("SAP'tan okunur");
  await expect(page.locator("tr", { hasText: product.sku })).toContainText("7 adet");

  await setWarehouseStock(page, { [product.sku]: 0 });
  await expect(page.locator("tr", { hasText: product.sku })).toContainText("Stokta yok");
  expect(problems).toEqual([]);
});

test("örnek bayi ve satıcı stoğu sonraki ziyarette de güncel: 4 gün sonra panelde yalnızca bilerek eski bırakılanlar uyarıda (kod incelemesi 9.2)", async ({
  page,
  problems,
}) => {
  const warning = page.getByText(/kaynağın stoğu \d+ günden eski/);
  await page.goto("/yonetim/stok");
  await readDb(page); // ornek veri tarayicinin deposuna yazildi
  await expect(warning).toBeVisible();
  const today = await warning.textContent();

  // Ayni tarayici 4 gun sonra (veri surumu ayni): kayit depodan okunur; ornek
  // stok bugune kaydirilmasaydi butun kaynaklar 3 gunluk siniri asardi (K-28).
  await page.clock.setFixedTime(Date.now() + 4 * 86_400_000);
  await page.goto("/yonetim/stok");
  await expect(page.locator("tbody tr").first()).toBeVisible();
  await expect(warning).toHaveText(today!);
  expect(problems).toEqual([]);
});

test("tarayıcı deposu doluyken stok süresi ve haber yayını “kaydedildi” demez; hata yazar (kalan notlar 6.1)", async ({ page, problems }) => {
  await page.goto("/yonetim/stok");
  const days = page.getByLabel("Gün");
  const current = Number(await days.inputValue());
  // Depo dolu: bundan sonraki yazmalar hata verir.
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Depo dolu", "QuotaExceededError");
    };
  });
  await days.fill(String(current === 30 ? 31 : 30));
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "İşlem yapılamadı" })).toBeVisible();
  await expect(page.getByText("Kaydedildi", { exact: true })).toHaveCount(0);

  // Ortak yol (localAnswer): liste dugmeleri de hata gosterir.
  await page.goto("/yonetim/haberler");
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Depo dolu", "QuotaExceededError");
    };
  });
  await page.getByRole("button", { name: "Yayından kaldır" }).first().click();
  await expect(page.getByRole("alert").filter({ hasText: "İşlem yapılamadı" })).toBeVisible();
  expect(problems).toEqual([]);
});
