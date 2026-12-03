import { expect, test } from "./yardimci";

/**
 * CIKMAZ SAYFALAR VE BOS DURUMLAR (docs/WEBSITE-KULLANIM.md › 22)
 *
 * 404, sik sorulan sorular, belge sayfalari, bos kategoriler, etkinlikler ve
 * bos arama sonucu bir sonraki adimi baglantiyla gosterir; gecmis
 * etkinlikler "Tamamlandı" der. Sitede "demo" yazisi gecmez (K-02).
 */
test("404: arama kutusu, ekipman kategorileri ve destek kısayolları var", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/olmayan-bir-sayfa");
  const main = page.locator("main");
  await expect(main.getByRole("heading", { name: "Sayfa bulunamadı" })).toBeVisible();
  await expect(main.getByRole("link", { name: "TIG (GTAW) Argon Kaynak Makineleri" })).toBeVisible();
  for (const name of ["Garanti Kaydı", "Servis Talebi", "Yetkili Bayi ve Servis Bul", "İletişim", "Sık Sorulan Sorular"]) {
    await expect(main.getByRole("link", { name })).toBeVisible();
  }
  await main.getByRole("searchbox").fill("mig");
  await main.getByRole("button", { name: "Ara" }).click();
  await expect(page).toHaveURL(/\/arama\?q=mig/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("SSS: cevaplardaki sayfa adları bağlantı; cevap bulunamazsa iletişim yolları", async ({ page }) => {
  await page.goto("/sss");
  const main = page.locator("main");
  await main.getByRole("button", { name: "Garanti kaydımı nasıl yaparım?" }).click();
  await expect(main.getByRole("link", { name: "Destek ve Garanti > Garanti Kaydı" })).toHaveAttribute("href", "/garanti/kayit");
  await expect(main.getByRole("heading", { name: "Cevabı bulamadınız mı?" })).toBeVisible();
  await expect(main.getByRole("link", { name: "İletişim" })).toBeVisible();
  await expect(main.getByRole("link", { name: "Yetkili Bayi ve Servis Bul" })).toBeVisible();
  await expect(main.locator('a[href^="tel:"]')).toBeVisible();
});

test("belge sayfası boşsa söz vaat etmez, iletişim ve servis talebine yönlendirir", async ({ page }) => {
  for (const path of ["/msds", "/kaynak-rehberi", "/parti-sertifikalari"]) {
    await page.goto(path);
    const main = page.locator("main");
    await expect(main.locator("[data-belge-bos]")).toBeVisible();
    await expect(main.getByRole("link", { name: "İletişim" })).toBeVisible();
    await expect(main.getByRole("link", { name: "Servis Talebi" })).toBeVisible();
    await expect(main).not.toContainText("sorgulayabilirsiniz");
    await expect(main).not.toContainText("sipariş edin");
  }
});

test("boş kategori: filtre yok, bayi ve ekipman yolları var; boş kartlar '0 ürün' demez", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/guvenlik");
  const main = page.locator("main");
  await expect(main).not.toContainText("0 ürün");
  await expect(main.locator("[data-bos]").first()).toContainText("Yakında");

  await page.goto("/guvenlik/kaynak-maskeleri");
  await expect(main.locator("[data-bos]").first()).toContainText("Yakında");
  await page.goto("/guvenlik/kaynak-maskeleri/otomatik-kararan-bas-maskeleri");
  await expect(main.locator("[data-kategori-bos]")).toBeVisible();
  await expect(page.getByRole("button", { name: /Filtreler/ })).toHaveCount(0);
  await expect(main).not.toContainText("0 ürün");
  await main.getByRole("link", { name: "Bayiden Sorun" }).click();
  await expect(page).toHaveURL(/yetkili-bayi-ve-servis-agi/);
});

test("etkinlikler: geçmiş etkinlik 'Tamamlandı' der; yaklaşan yoksa liste bunu söyler", async ({ page }) => {
  await page.goto("/etkinlikler");
  const main = page.locator("main");
  await expect(main.locator("[data-etkinlik-yaklasan-yok]")).toContainText("planlanmış yeni etkinlik yok");
  await expect(main.getByText("Tamamlandı").first()).toBeVisible();
  await page.goto("/etkinlikler/win-eurasia-2026");
  await expect(main.locator("[data-etkinlik-bitti]")).toContainText("sona erdi");
});

test("boş arama sonucu: dört bölüm ve sık aranan konular bağlantı olarak gelir", async ({ page }) => {
  await page.goto("/arama?q=qqqqzzzz");
  const block = page.locator("[data-arama-bos]");
  await expect(block).toBeVisible();
  for (const name of ["Ekipmanlar", "Güvenlik", "Aksesuarlar", "Dolgu Metalleri"]) {
    await expect(block.getByRole("link", { name })).toBeVisible();
  }
  await block.getByRole("link", { name: "MIG", exact: true }).click();
  await expect(page).toHaveURL(/q=MIG/);
  await expect(page.locator("main")).not.toContainText("Sonuç bulunamadı");
});
