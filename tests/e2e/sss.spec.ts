import { HOME_FAQ_COUNT, createSeedDatabase } from "@zenweld/data";
import { expect, expectFaqAnswersInHtml, expectFaqMarkedOnlyOnSss, test } from "./yardimci";

/**
 * SSS CEVAPLARI SAYFANIN HTML'INDE (docs/SEO.md › 16; docs/WEBSITE-KULLANIM.md)
 *
 * Anasayfanin SSS bolumunde ve SSS sayfasinda butun cevaplar sunucunun
 * gonderdigi sayfada bulunur, kapali sorunun cevabi yalnizca gizlidir:
 * Google sorulara tiklamadan cevaplari okur. Ziyaretci icin gorunus ayni.
 * (Urun sayfasindaki SSS sekmesinde yalnizca sorular sayfadadir.)
 * Soru-cevap yapisal verisi (FAQPage) yalnizca SSS sayfasindan gider (K-123, K-160).
 * Veritabani modu: tests/e2e-db/sss.spec.ts.
 */
const { faqs } = createSeedDatabase(Date.now());

test.describe("JavaScript kapalıyken", () => {
  test.use({ javaScriptEnabled: false });

  test("anasayfadaki soruların cevapları sayfada; hepsi kapalı", async ({ page }) => {
    await page.goto("/");
    await expectFaqAnswersInHtml(page, faqs.slice(0, HOME_FAQ_COUNT), -1);
  });

  test("SSS sayfasındaki bütün cevaplar sayfada; ilki açık, diğerleri gizli", async ({ page }) => {
    await page.goto("/sss");
    await expectFaqAnswersInHtml(page, faqs, 0);
  });
});

test("SSS'de soruya basınca cevabı açılır, açık olanınki kapanır", async ({ page }) => {
  await page.goto("/sss");
  const second = page.getByRole("button", { name: faqs[1].question, exact: true });
  await expect(async () => {
    await second.click();
    await expect(second).toHaveAttribute("aria-expanded", "true", { timeout: 1500 });
  }).toPass({ timeout: 20_000 });
  const firstId = await page.getByRole("button", { name: faqs[0].question, exact: true }).getAttribute("aria-controls");
  const secondId = await second.getAttribute("aria-controls");
  await expect(page.locator(`[id="${secondId}"]`)).toBeVisible();
  await expect(page.locator(`[id="${firstId}"]`)).toBeHidden();
});

test("soru-cevap bilgisi (FAQPage) yalnızca SSS sayfasından, bütün sorularla gider; anasayfadan ve Hakkımızda'dan gitmez", async ({ request }) => {
  await expectFaqMarkedOnlyOnSss(request, faqs.map((f) => f.question));
});
