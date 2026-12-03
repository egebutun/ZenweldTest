import { expect, test } from "./yardimci";

/**
 * ARAMA SAYFASI (/arama; docs/WEBSITE-KULLANIM.md › 8. Arama)
 *
 * Sonuclar ture gore gruplanir; once Urunler. Sonuc sayisinin altindaki
 * satir her grubun adini ve sayisini gosterir ve gruba atlatir. Kutu bossa
 * dort bolum ve sik aranan konular gorunur (sonuc yoksa: bos-durumlar.spec.ts).
 */
test("sonuçlar türe göre: önce Ürünler; grup satırı sayıları gösterir ve gruba atlatır", async ({ page, problems }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/arama?q=mig");
  const nav = page.getByRole("navigation", { name: "Sonuç türleri" });
  await expect(nav.getByRole("link")).toHaveText([/^Ürünler\s*\d+$/, /^Kategoriler\s*\d+$/, /^Yazılar\s*\d+$/, /^Sayfalar\s*\d+$/]);

  // Bolumler ayni sirada; ilki urunler.
  const sections = page.locator("main section[id^='sonuc-']");
  await expect(sections).toHaveCount(4);
  expect(await sections.evaluateAll((s) => s.map((e) => e.id))).toEqual(["sonuc-urunler", "sonuc-kategoriler", "sonuc-yazilar", "sonuc-sayfalar"]);

  // Satirdaki sayi grubun sonuc sayisidir.
  const categoriesLink = nav.getByRole("link", { name: /^Kategoriler/ });
  const count = Number((await categoriesLink.textContent())!.replace(/\D/g, ""));
  const categories = page.locator("#sonuc-kategoriler li");
  await expect(categories).toHaveCount(count);
  await expect(categories.filter({ hasText: "MIG (GMAW) Gazaltı Kaynak Makineleri" })).toHaveCount(1);

  // Telefonda uzun urun listesinin altindaki gruba tek dokunusla gidilir.
  await categoriesLink.click();
  await expect(page).toHaveURL(/#sonuc-kategoriler$/);
  await expect(page.getByRole("heading", { name: /^Kategoriler/ })).toBeInViewport();
  // Yazilarin turu yazar (blog, haber ya da etkinlik).
  await expect(page.locator("#sonuc-yazilar li").first()).toContainText(/Blog|Haber|Etkinlik/);
  expect(problems).toEqual([]);
});

test("kutu boşken: dört bölüm ve sık aranan konular bağlantı olarak gelir; tür satırı yok", async ({ page, problems }) => {
  await page.goto("/arama");
  const main = page.locator("main");
  const block = main.locator("[data-arama-baslangic]");
  await expect(block.getByRole("link", { name: "Ekipmanlar" })).toHaveAttribute("href", "/ekipmanlar");
  await expect(block.getByRole("link", { name: "TIG", exact: true })).toHaveAttribute("href", "/arama?q=TIG");
  await expect(main.getByRole("heading", { name: "Sonuç bulunamadı" })).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Sonuç türleri" })).toHaveCount(0);
  expect(problems).toEqual([]);
});
