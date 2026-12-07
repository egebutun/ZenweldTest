import type { Page } from "@playwright/test";
import { createSeedDatabase } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { expect, test } from "./yardimci";

/**
 * URUN SAYFASININ SEKMELERI (docs/WEBSITE-KULLANIM.md › Ürün sayfası;
 * docs/SEO.md › 16 › 3; kod incelemesi 8.3)
 *
 * Teknik Ozellikler, Urun Aciklamasi, Kutu Icerigi, Garanti ve SSS'nin
 * hepsi sunucunun gonderdigi sayfada (HTML) bulunur; secili olmayanlar
 * gizlidir. Arama motorlari sekmelere tiklamadan butun metni okur.
 */
const seed = createSeedDatabase(Date.now());
const product = seed.products.find((p) => p.active && !p.options?.variants.length && p.inTheBox.length > 0)!;
const panel = (page: Page, id: string) => page.locator(`#urun-icerik-${id}`);

test("bütün sekmelerin içeriği sunucunun HTML'inde; seçili olmayan gizli", async ({ browser }) => {
  // JavaScript kapali: yalnizca sunucunun gonderdigi HTML (arama motorunun ilk okudugu).
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(`/urun/${product.slug}`);
    await expect(page.getByRole("tab", { name: tr.product.specs })).toHaveAttribute("aria-selected", "true");
    await expect(panel(page, "specs")).toBeVisible();
    for (const id of ["description", "box", "warranty", "faq"]) await expect(panel(page, id)).toBeHidden();
    await expect(panel(page, "description")).toContainText(product.description.slice(0, 120));
    await expect(panel(page, "box")).toContainText(product.inTheBox[0]);
    await expect(panel(page, "warranty")).toContainText(tr.product.warrantyMonths.replace("{months}", String(product.warrantyMonths)));
    // SSS sekmesi: sitenin butun sorulari (SSS sayfasiyla ayni sira); cevaplar yalnizca soru acilinca eklenir.
    expect(await panel(page, "faq").locator("button").allTextContents()).toEqual(seed.faqs.map((f) => f.question));
    await expect(panel(page, "faq")).not.toContainText(seed.faqs[0].answer.slice(0, 40));
  } finally {
    await context.close();
  }
});

test("sekmeye basınca içeriği görünür, öncekisi gizlenir", async ({ page, problems }) => {
  await page.goto(`/urun/${product.slug}`);
  const description = page.getByRole("tab", { name: tr.product.description });
  await expect(async () => {
    await description.click();
    await expect(description).toHaveAttribute("aria-selected", "true", { timeout: 1500 });
  }).toPass({ timeout: 20_000 });
  await expect(description).toHaveAttribute("aria-controls", "urun-icerik-description");
  await expect(panel(page, "description")).toBeVisible();
  await expect(panel(page, "specs")).toBeHidden();
  await expect(page.getByRole("tabpanel")).toHaveCount(1);
  expect(problems).toEqual([]);
});
