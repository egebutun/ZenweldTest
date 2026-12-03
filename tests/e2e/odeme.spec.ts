import { withLuhn } from "../unit/ornek";
import { SESSION, expect, field, test } from "./yardimci";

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
    const tc = page.locator("input[maxlength='11']").first();
    if (await tc.count()) await tc.fill(TEST_TC);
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

test("ödeme duvarından üye olan ziyaretçi sepetiyle ödemeye döner", async ({ page, problems }) => {
  const main = page.locator("main");
  await page.goto("/urun/ultimate-255-mma");
  await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
  await page.goto("/odeme");
  await page.getByRole("link", { name: "Üye Ol" }).click();
  await expect(page).toHaveURL(/\/kayit\?next=(\/odeme|%2Fodeme)$/);

  // Giris ve kayit sayfalari birbirine gecerken "next" kaybolmaz.
  await page.getByRole("link", { name: "Giriş Yap" }).last().click();
  await expect(page).toHaveURL(/\/giris\?next=/);
  await page.getByRole("link", { name: "Üye Ol" }).last().click();
  await expect(page).toHaveURL(/\/kayit\?next=/);

  await field(main, "Ad").fill("Deneme");
  await field(main, "Soyad").fill("Kişi");
  await field(main, "E-posta").fill(`odeme-${Date.now()}@ornek.com`);
  await field(main, "Telefon").fill("05551112233");
  await field(main, "Şifre").fill("ilksifre1");
  await field(main, "Şifre (Tekrar)").fill("ilksifre1");
  await page.locator('label:has-text("okudum ve kabul ediyorum") input[type=checkbox]').check();
  await page.getByRole("button", { name: "Hesap Oluştur" }).click();

  await expect(page).toHaveURL(/\/odeme$/);
  await expect(main).toContainText("1 × Ultimate 255 MMA");
  expect(problems).toEqual([]);
});

test("kayıttan sonra site dışı adrese gidilmez", async ({ page, problems }) => {
  await page.goto("/kayit?next=https://ornek.com/tuzak");
  const main = page.locator("main");
  await field(main, "Ad").fill("Deneme");
  await field(main, "Soyad").fill("Kişi");
  await field(main, "E-posta").fill(`tuzak-${Date.now()}@ornek.com`);
  await field(main, "Telefon").fill("05551112233");
  await field(main, "Şifre").fill("ilksifre1");
  await field(main, "Şifre (Tekrar)").fill("ilksifre1");
  await page.locator('label:has-text("okudum ve kabul ediyorum") input[type=checkbox]').check();
  await page.getByRole("button", { name: "Hesap Oluştur" }).click();
  await expect(page).toHaveURL(/\/hesabim/);
  expect(problems).toEqual([]);
});
