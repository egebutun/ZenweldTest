import { expect, test } from "./yardimci";

/**
 * URUN SECICI (docs/WEBSITE-KULLANIM.md › 9; KARARLAR K-69)
 *
 * Sorular ve suzme mantigi en sona kaldi; hicbir urun cikmayinca sayfa
 * "0 urun" demez, cevaplara gore kategori ve sonraki adimlari gosterir.
 */
test("sonuç boşsa '0 ürün' yazmaz; kategori, tüm makineler, Teklif Al ve iletişim yolları gösterir", async ({ page, problems }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/urun-secici?malzeme=aluminyum");
  await page.getByRole("button", { name: "Küçük Atölye" }).click();
  await page.getByRole("button", { name: "İleri" }).click();
  await page.getByRole("button", { name: "380V Trifaze" }).click();
  await page.getByRole("button", { name: "Sonuçları Gör" }).click();

  const main = page.locator("main");
  await expect(main.locator("[data-secici-sonuc]")).toBeVisible();
  await expect(main).not.toContainText("0 ürün");
  await expect(main).not.toContainText("Sonuç Bulunamadı");
  await expect(main).toContainText("Seçtikleriniz: Alüminyum · Küçük Atölye · 380V Trifaze");
  await expect(main.getByRole("link", { name: "TIG (GTAW) Argon Kaynak Makineleri" })).toBeVisible();
  await expect(main.getByRole("link", { name: "Tüm Kaynak Makineleri" })).toBeVisible();
  await expect(main.getByRole("link", { name: "Teklif Al" })).toBeVisible();
  await expect(main.getByRole("link", { name: "satış ekibimize yazın" })).toBeVisible();
  // Yeniden basla ilk soruya doner.
  await main.getByRole("button", { name: "Yeniden başla" }).click();
  await expect(main).toContainText("Adım 1 / 3");

  expect(problems).toEqual([]);
});
