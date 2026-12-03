import { expect, test } from "./yardimci";

/**
 * ALT BILGI (docs/WEBSITE-KULLANIM.md › Alt bilgi; KARARLAR K-45, K-48)
 *
 * Yasal metinler alttaki seritte: telefonda kapali bir baslik, genis ekranda
 * sarilan satir. Telefon ve e-posta tiklanabilir. Bulten formunun basligi var,
 * dugmesi "Abone Ol" der; izin kutusu bos ve zorunlu kalir.
 */
test("telefonda yasal liste kapalı gelir, açılınca 11 metin vardır; alt bilgi iki ekrandan kısa", async ({ page, problems }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const footer = page.locator("footer");
  const toggle = footer.getByRole("button", { name: "Politikalar & Yasal" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(footer.locator("#footer-legal")).toBeHidden();
  const closed = (await footer.boundingBox())!.height;
  expect(closed).toBeLessThan(1350);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(footer.locator("#footer-legal a")).toHaveCount(11);
  await expect(footer.locator("#footer-legal")).toBeVisible();
  expect(problems).toEqual([]);
});

test("geniş ekranda yasal metinler alttaki şeritte görünür; sütunlarda değil", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const footer = page.locator("footer");
  await expect(footer.locator("#footer-legal a")).toHaveCount(11);
  await expect(footer.locator("#footer-legal")).toBeVisible();
  await expect(footer.getByRole("button", { name: "Politikalar & Yasal" })).toBeHidden();
  // Sütunlar: Destek, Garanti, Kurumsal, Güncel, Diğer (yasal sütun yok).
  await expect(footer.locator("h2", { hasText: /^(Destek|Garanti|Kurumsal|Güncel|Diğer)$/ })).toHaveCount(5);
  // K-26: alt bilgide Teklif Al yok.
  await expect(footer.getByRole("link", { name: "Teklif Al" })).toHaveCount(0);
});

test("telefon ve e-posta bağlantıdır; bülten formunun başlığı ve 'Abone Ol' düğmesi var, izin boş ve zorunlu", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator("footer");
  await expect(footer.locator('a[href^="tel:"]')).toHaveAttribute("href", /^tel:\+?\d+$/);
  await expect(footer.locator('a[href^="mailto:"]')).toBeVisible();
  await expect(footer.getByRole("heading", { name: "Kampanya ve yeni ürün duyuruları" })).toBeVisible();
  const email = footer.getByRole("textbox", { name: "Kampanya ve yeni ürün duyuruları" });
  await email.fill("deneme@ornek.com");
  const consent = footer.getByRole("checkbox");
  await expect(consent).not.toBeChecked();
  await footer.getByRole("button", { name: "Abone Ol" }).click();
  await expect(footer).toContainText("Bülten kaydı için onay kutusunu işaretleyin.");
  await consent.check();
  await footer.getByRole("button", { name: "Abone Ol" }).click();
  await expect(footer).toContainText("Teşekkürler! Bültenimize kaydoldunuz.");
});
