import { SESSION, expect, field, readDb, test } from "./yardimci";

/**
 * PANEL › TEKNIK SERVIS › FIYAT LISTELERI (demo modu; KARARLAR K-146, K-150)
 *
 * Iscilik islem basina (ekle, duzenle, sil; ayni ad iki kez yok), kurulum
 * modele gore, km ucreti. Ornek degerler; Turkce tutar yazimi ("1.250,50").
 * Veritabani modundaki hali: tests/e2e-db/fiyat-listeleri.spec.ts.
 */
test.use({ storageState: SESSION.admin });

test("işçilik: işlem eklenir, aynı ad kaydedilmez, düzenlenir, silinir", async ({ page, problems }) => {
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/yonetim");
  const menu = page.locator("#panel-menu");
  await menu.getByRole("button", { name: "Teknik Servis" }).click();
  await menu.getByRole("link", { name: "Fiyat Listeleri" }).click();
  await expect(page).toHaveURL(/\/yonetim\/fiyat-listeleri$/);
  await expect(page.locator("[data-ornek-uyarisi]")).toContainText("örnek");
  await expect(page.locator('[data-islem="Arıza tespiti"]')).toContainText("750");

  const dialog = page.getByRole("dialog");
  await page.getByRole("button", { name: "İşlem ekle" }).click();
  await field(dialog, "İşlem adı").fill("arıza TESPİTİ");
  await field(dialog, "Müşteri fiyatı (₺)").fill("100");
  await field(dialog, "Servis hakedişi (₺)").fill("80");
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toContainText("Bu adla bir işlem var.");
  await field(dialog, "İşlem adı").fill("Torç değişimi");
  await field(dialog, "Müşteri fiyatı (₺)").fill("1.250,50");
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toBeHidden();
  const row = page.locator('[data-islem="Torç değişimi"]');
  await expect(row).toContainText("1.250,50");
  expect((await readDb(page)).servicePrices.operations.find((o) => o.name === "Torç değişimi")).toMatchObject({ customerPrice: 1250.5, servicePay: 80, active: true });

  await row.getByRole("button", { name: "Torç değişimi düzenle" }).click();
  await dialog.getByLabel("Aktif (yeni işte seçilebilir)").uncheck();
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(row).toContainText("Pasif");
  await row.getByRole("button", { name: "Torç değişimi sil" }).click();
  await expect(page.locator('[data-islem="Torç değişimi"]')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("kurulum modele göre ve km ücreti kaydedilir; yanlış tutar kaydedilmez", async ({ page, problems }) => {
  await page.goto("/yonetim/fiyat-listeleri");
  const db = await readDb(page);
  const machine = db.products.filter((p) => p.section === "ekipmanlar")[0];
  const install = page.locator(`[data-kurulum="${machine.id}"]`);
  await install.getByLabel(`${machine.name} müşteri fiyatı`).fill("-5");
  await install.getByRole("button", { name: "Kaydet" }).click();
  await expect(install).toContainText("Fiyatlar 0 ya da daha büyük");
  await install.getByLabel(`${machine.name} müşteri fiyatı`).fill("2.750");
  await install.getByRole("button", { name: "Kaydet" }).click();
  await expect(install).toContainText("kurulum fiyatı kaydedildi");

  const km = page.locator("[data-km-ucreti]");
  await expect(field(km, "Km ücreti (₺/km)")).toHaveValue("15");
  await field(km, "Km ücreti (₺/km)").fill("17,5");
  await km.getByRole("button", { name: "Kaydet" }).click();
  await expect(km).toContainText("Km ücreti kaydedildi.");
  const saved = (await readDb(page)).servicePrices;
  expect(saved.kmPrice).toBe(17.5);
  expect(saved.installations.find((i) => i.productId === machine.id)).toMatchObject({ customerPrice: 2750, servicePay: 1600 });
  expect(problems).toEqual([]);
});
