import { SESSION, expect, readDb, test } from "./yardimci";

/**
 * PANEL › KLAVYE VE EKRAN OKUYUCU (demo modu; kalan notlar 6.10)
 *
 * Acilir satirlar klavyeyle de acilir; "Dosya Yükle" Tab ile secilir;
 * simge dugmelerinin adi vardir; hata kutusu ekran okuyucuya hemen okunur.
 */
test.use({ storageState: SESSION.admin });

test("açılır satır ok düğmesiyle klavyeden açılır ve kapanır; açık olduğu duyurulur", async ({ page, problems }) => {
  await page.goto("/yonetim/mesajlar");
  // Yalnizca ana tablonun satirlari (ayrintida e-postalarin kendi tablosu var).
  const rows = page.locator("table").first().locator(":scope > tbody > tr");
  const toggle = page.getByRole("button", { name: /^Ayrıntılar: / }).first();
  // Liste cizildikten sonra sayilir (sayim beklemez).
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  const before = await rows.count();

  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(rows).toHaveCount(before + 1);

  await page.keyboard.press(" ");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(rows).toHaveCount(before);

  // Satira fareyle tiklamak ayni isi yapar.
  await rows.first().locator("td").first().click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  expect(problems).toEqual([]);
});

test("ürün görselleri: Dosya Yükle klavyeyle seçilir; sıra ve sil düğmelerinin adı var", async ({ page, problems }) => {
  await page.goto("/yonetim/urunler");
  const product = (await readDb(page)).products.find((p) => p.images.length >= 2)!;
  await page.goto(`/yonetim/urunler/${product.id}`);
  await page.getByRole("tab", { name: /Görseller/ }).click();

  const picker = page.getByLabel("Dosya Yükle");
  await picker.focus();
  await expect(picker).toBeFocused();

  await expect(page.getByRole("button", { name: "1. görseli bir öne al" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "2. görseli bir öne al" })).toBeEnabled();
  await page.getByRole("button", { name: `${product.images.length}. görseli sil` }).click();
  await expect(page.getByRole("button", { name: /\. görseli sil$/ })).toHaveCount(product.images.length - 1);
  expect(problems).toEqual([]);
});

test("kayıt hatası ekran okuyucuya hemen okunur (role=alert)", async ({ page, problems }) => {
  await page.goto("/yonetim/kuponlar/yeni");
  await page.getByLabel("Kupon Kodu").fill("AB");
  await page.getByLabel("İndirim Oranı (%)").fill("10");
  await page.getByRole("button", { name: "Kuponu Oluştur" }).click();
  // Next.js'in sayfa gecis duyurucusu da role="alert" tasir; hata kutusu metniyle secilir.
  await expect(page.getByRole("alert").filter({ hasText: "3–30 karakter" })).toBeVisible();
  expect(problems).toEqual([]);
});

test("uzun formda Kaydet'e alttan basılınca ekran üstteki hataya kayar; aynı hata yeniden çıkınca da", async ({ page, problems }) => {
  await page.goto("/yonetim/urunler");
  const [first, second] = (await readDb(page)).products;
  // Kisa ekran (dizustu): form ekrana sigmaz, Kaydet altta yapisik kalir.
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto(`/yonetim/urunler/${first!.id}`);
  await page.getByLabel("Ürün Kodu (SKU)").fill(second!.sku);
  const error = page.getByRole("alert").filter({ hasText: "Ürün kodu" });
  for (let i = 0; i < 2; i++) {
    await page.mouse.wheel(0, 5000);
    // Formun ustu (sekmeler; hata kutusu onlarin ustunde) ekranin disinda.
    await expect(page.getByRole("tablist")).not.toBeInViewport();
    await page.getByRole("button", { name: "Değişiklikleri Kaydet" }).click();
    await expect(error).toBeInViewport();
  }
  expect(problems).toEqual([]);
});
