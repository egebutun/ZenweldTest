import { withLuhn } from "../unit/ornek";
import { SESSION, expect, readDb, test } from "./yardimci";

/**
 * SEPET VE ODEME (docs/IS-KURALLARI.md › 3–5, KABUL-KONTROL-LISTESI › 7–8)
 *
 * Kart numarasi README'deki test karti degildir; test kendi gecerli
 * numarasini uretir. Ilk 6 hanenin rakam toplami 8'in kati: demoda kart
 * programi Bonus secilir (taksitli POS).
 */
const card = withLuhn("440000000000123");
const expiry = `12/${String((new Date().getFullYear() + 2) % 100).padStart(2, "0")}`;
/** Algoritmaya uyan, kimseye ait olmayan deneme T.C. kimlik numarasi. */
const TEST_TC = "10000000146";

test.describe("üye", () => {
  test.use({ storageState: SESSION.member });

  // Odeme akisini dener; urunun icerigi ve fiyati onemli degil (seceneksiz bir ekipman).
  test("ürün kartla satın alınır", async ({ page, problems }) => {
    await page.goto("/urun/ultimate-255-mma");
    const main = page.locator("main");
    await expect(main).toContainText("ZW30100000001");
    await page.getByRole("button", { name: "Sepete Ekle" }).first().click();

    await page.goto("/sepet");
    await expect(main).toContainText("ZW30100000001");

    await page.goto("/odeme");
    // Bireysel uyede fatura her zaman T.C. kimlik no ister. Kutu sayfa
    // cizildikten sonra gelir; "varsa doldur" yazilinca bazen erken bakilip
    // doldurulmuyor, odeme uyariyla duruyordu. fill kutuyu bekler.
    await page.locator("input[maxlength='11']").first().fill(TEST_TC);
    await page.fill("input[autocomplete=cc-name]", "Deneme Kişi");
    await page.fill("input[autocomplete=cc-number]", card);
    await page.fill("input[autocomplete=cc-exp]", expiry);
    await page.fill("input[autocomplete=cc-csc]", "123");
    await expect(main).toContainText("Kart programı");
    await page.locator('label:has-text("okudum ve kabul ediyorum") input[type=checkbox]').check();
    await page.locator("button:has-text('Öde')").last().click();

    await expect(page).toHaveURL(/\/hesabim\/siparislerim\/SIP-\d{4}-\d{5}/, { timeout: 15_000 });
    await expect(main).toContainText("Hazırlanıyor");
    expect(problems).toEqual([]);
  });

  test("3D Secure beklenirken Sepete dön'e basılırsa sipariş verilmez, sepet boşalmaz (kod incelemesi 8.6)", async ({ page }) => {
    await page.goto("/urun/ultimate-255-mma");
    await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
    await page.goto("/odeme");
    const before = (await readDb(page)).orders.length;
    await page.locator("input[maxlength='11']").first().fill(TEST_TC);
    await page.fill("input[autocomplete=cc-name]", "Deneme Kişi");
    await page.fill("input[autocomplete=cc-number]", card);
    await page.fill("input[autocomplete=cc-exp]", expiry);
    await page.fill("input[autocomplete=cc-csc]", "123");
    await page.locator('label:has-text("okudum ve kabul ediyorum") input[type=checkbox]').check();
    await page.locator("button:has-text('Öde')").last().click();
    await expect(page.getByRole("button", { name: "3D Secure doğrulanıyor…" })).toBeVisible();
    await page.getByRole("link", { name: /Sepete dön/ }).click();
    await expect(page).toHaveURL(/\/sepet$/);
    // Bekleme (1,5 sn) biter; sayfa yerinde kalir, siparis yazilmaz.
    await page.waitForTimeout(2_500);
    await expect(page).toHaveURL(/\/sepet$/);
    expect((await readDb(page)).orders.length).toBe(before);
    await expect(page.locator("main")).toContainText("ZW30100000001");
  });
});

test("sepette adet 1 ile 99 arasında tutulur", async ({ page, problems }) => {
  await page.goto("/urun/ultimate-255-mma");
  await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
  await page.goto("/sepet");
  const quantity = page.getByLabel("Adet").first();
  await quantity.fill("150");
  await expect(quantity).toHaveValue("99");
  await expect(page.getByRole("button", { name: "Artır" }).first()).toBeDisabled();
  await page.getByRole("button", { name: "Azalt" }).first().click();
  await expect(quantity).toHaveValue("98");
  expect(problems).toEqual([]);
});

test("sepet başka sekmedeki değişikliği alır; iki sekmenin değişikliği birbirini ezmez (ek not 7.14)", async ({ page, context, problems }) => {
  await page.goto("/urun/ultimate-255-mma");
  await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
  const badge = page.getByRole("link", { name: "Sepetim" });
  await expect(badge).toHaveText("1");

  // Ikinci sekme sepeti depodan okur; orada artirilan adet ilk sekmeye de gelir.
  const other = await context.newPage();
  await other.goto("/sepet");
  const quantity = other.getByLabel("Adet").first();
  await expect(quantity).toHaveValue("1");
  await other.getByRole("button", { name: "Artır" }).first().click();
  await expect(quantity).toHaveValue("2");
  await expect(badge).toHaveText("2");

  // Ilk sekmedeki ekleme guncel sepete yapilir: ikinci sekmenin artirdigi adet kaybolmaz.
  await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
  await expect(badge).toHaveText("3");
  await expect(quantity).toHaveValue("3");
  await other.close();
  expect(problems).toEqual([]);
});
