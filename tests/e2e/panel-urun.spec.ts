import { PRODUCT_MANUAL_INVALID } from "@zenweld/data";
import type { Page } from "@playwright/test";
import { SESSION, changeDb, expect, field, readDb, test } from "./yardimci";

/** Rozetli sekme ("Kutu İçeriği 3"): ad rozetsiz baslangiciyla secilir. */
async function openTab(page: Page, name: string) {
  const tab = page.getByRole("tab", { name: new RegExp(`^${name}`) });
  await expect(async () => {
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true", { timeout: 1500 });
  }).toPass({ timeout: 20_000 });
}

/**
 * PANEL › URUN FORMU (demo modu; sunucudaki ayni kurallar:
 * tests/db/panel-katalog.test.ts)
 */
test.use({ storageState: SESSION.admin });

test("fiyat farkına eksiyle başlanır; boş kutu içeriği satırı kaydedilmez; şemasız kılavuz adresi kaydedilmez (kod incelemesi 7.12, 7.13, 7.16)", async ({ page }) => {
  await page.goto("/yonetim");
  const product = (await readDb(page)).products.find((p) => p.options?.variants.length);
  expect(product).toBeTruthy();
  await page.goto(`/yonetim/urunler/${product!.id}`);

  // Kilavuz adresi semasizsa kayit olmaz, uyari cikar.
  await field(page, "Kullanım Kılavuzu (PDF bağlantısı)").fill("www.zenweld.com/kilavuz.pdf");
  await page.getByRole("button", { name: "Değişiklikleri Kaydet" }).click();
  await expect(page.getByText(PRODUCT_MANUAL_INVALID)).toBeVisible();
  await field(page, "Kullanım Kılavuzu (PDF bağlantısı)").fill("https://zenweld.com/kilavuz.pdf");

  // Bos birakilan kutu icerigi maddesi kaydedilmez.
  await openTab(page, "Kutu İçeriği");
  await page.getByRole("button", { name: "Madde Ekle" }).click();

  // Fiyat farki: "-" yazilinca kutu sifirlanmaz; harf harf "-1500".
  await openTab(page, "Seçenekler");
  const delta = field(page, "Fiyat farkı (KDV hariç, ₺)").first();
  await delta.fill("");
  await delta.pressSequentially("-1500");
  await expect(delta).toHaveValue("-1500");

  await page.getByRole("button", { name: "Değişiklikleri Kaydet" }).click();
  await expect(page.getByText("Ürün kaydedildi.")).toBeVisible();
  const saved = (await readDb(page)).products.find((p) => p.id === product!.id)!;
  expect(saved.options?.variants[0].priceDeltaExVat).toBe(-1500);
  expect(saved.inTheBox).toEqual(product!.inTheBox);
  expect(saved.manualUrl).toBe("https://zenweld.com/kilavuz.pdf");
});

test("ürün listesinde kampanya rozeti bitişi \"Bitiş: <tarih>\" diye yazar (saate ek getirilmez)", async ({ page }) => {
  await page.goto("/yonetim");
  const ends = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  ends.setUTCHours(21, 30, 0, 0); // Turkiye'de 00:30: eskiden "00:30'e kadar" yaziyordu
  let name = "";
  await changeDb(page, (db) => {
    const product = db.products.find((p) => p.active)!;
    product.discount = { percent: 10, endsAt: ends.toISOString() };
    name = product.name;
  });
  await page.goto("/yonetim/urunler");
  await page.getByPlaceholder("Ürün adı veya SKU ara…").fill(name);
  const badge = page.getByText(/^Kampanya %10 · Bitiş: /).first();
  await expect(badge).toBeVisible();
  await expect(badge).toContainText("00:30");
  await expect(page.getByText(/'e kadar/)).toHaveCount(0);
});
