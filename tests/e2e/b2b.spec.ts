import { expect, test } from "./yardimci";

/**
 * B2B GIRISI (KARARLAR K-165; docs/WEBSITE-KULLANIM.md › Giriş, B2B girişi)
 *
 * Asil B2B modulu en sonda kurulacak. Bugun ana sitenin giris sayfasinda
 * bir baglanti ve bembeyaz /b2b sayfasi: yalnizca "zenweld.com'a geri dön"
 * dugmesi; sitenin ust menusu ve alt bilgisi yok, arama motorlarina kapali.
 */
test("giriş sayfasındaki B2B Girişi beyaz /b2b sayfasını açar; yalnızca zenweld.com'a geri dön düğmesi anasayfaya gider", async ({ page, problems }) => {
  await page.goto("/giris");
  const main = page.locator("main");
  await expect(main).toContainText("Bayi ya da satış temsilcisi misiniz? B2B Girişi");
  // Teknik servis baglantisi yerinde, B2B onun altinda.
  await expect(main.getByRole("link", { name: "Teknik Servis Girişi" })).toHaveAttribute("href", "/teknik-servis/giris");
  await main.getByRole("link", { name: "B2B Girişi" }).click();
  await expect(page).toHaveURL(/\/b2b$/);
  await expect(page).toHaveTitle("Zenweld B2B");

  // Bembeyaz: ustte menu, altta alt bilgi yok; tek baglanti, tek dugme yok.
  expect(await page.locator("body").evaluate((b) => getComputedStyle(b).backgroundColor)).toBe("rgb(255, 255, 255)");
  // document sorgusu: gelistirme sunucusunun kendi gizli (shadow DOM) dugmesi sayilmaz.
  const parts = await page.evaluate(() => ({
    frame: document.querySelectorAll("header, footer, nav, form, input").length,
    buttons: document.querySelectorAll("button").length,
    links: [...document.querySelectorAll("a")].map((a) => [a.textContent?.trim(), a.getAttribute("href")]),
  }));
  expect(parts).toEqual({ frame: 0, buttons: 0, links: [["zenweld.com'a geri dön", "/"]] });
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex, nofollow/);

  await page.getByRole("link", { name: "zenweld.com'a geri dön" }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(problems).toEqual([]);
});
