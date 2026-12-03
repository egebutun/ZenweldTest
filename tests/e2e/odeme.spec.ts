import { withLuhn } from "../unit/ornek";
import { SESSION, changeDb, expect, field, test } from "./yardimci";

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

  test("masaüstünde tutar çubuğu yok; havale onayında banka hesapları; eski onay adresi detaya döner", async ({ page, problems }) => {
    await page.goto("/urun/ultimate-255-mma");
    await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
    await page.goto("/odeme");
    const main = page.locator("main");
    await expect(main).toContainText("1 × Ultimate 255 MMA");
    await expect(page.getByTestId("checkout-bar")).toBeHidden();
    // Odeme dugmesinin altinda: iade hakki ve iletisim (kartta guvenli odeme de).
    const assurance = page.locator("aside").getByTestId("payment-assurance");
    await expect(assurance).toContainText("3D Secure");
    await expect(assurance).toContainText("14 gün");
    await expect(assurance.getByRole("link", { name: "İade ve Değişim" })).toHaveAttribute("target", "_blank");
    await expect(assurance.locator('a[href^="tel:"]')).toHaveCount(1);

    const tc = page.locator("input[maxlength='11']").first();
    if (await tc.count()) await tc.fill(TEST_TC);
    await page.getByRole("button", { name: "Havale / EFT" }).click();
    await expect(assurance).not.toContainText("3D Secure");
    await page.locator('label:has-text("okudum ve kabul ediyorum") input[type=checkbox]').check();
    await page.locator("button:has-text('Siparişi Tamamla')").last().click();

    await expect(page).toHaveURL(/\/hesabim\/siparislerim\/SIP-\d{4}-\d{5}\?yeni=1$/, { timeout: 15_000 });
    const code = decodeURIComponent(new URL(page.url()).pathname.split("/").pop()!);
    const confirmation = page.getByTestId("order-confirmation");
    await expect(page.getByRole("heading", { level: 1, name: "Siparişiniz alındı" })).toBeVisible();
    await expect(confirmation).toContainText("Ödeme Bekleniyor");
    await expect(confirmation).toContainText(`açıklamaya ${code} yazın`);
    await expect(confirmation.getByRole("button", { name: "Kopyala" }).nth(1)).toBeVisible();
    await expect(main.locator("nav[aria-label='Hesabım']")).toHaveCount(0);

    // Siparis ilerledikten sonra onay adresi acilirsa detay gorunur.
    await changeDb(page, (db) => {
      const order = db.orders.find((o) => o.code === code)!;
      order.status = "preparing";
    });
    await page.goto(`/hesabim/siparislerim/${code}?yeni=1`);
    await expect(page).toHaveURL(new RegExp(`/hesabim/siparislerim/${code}$`));
    await expect(main.locator("nav[aria-label='Hesabım']")).toBeVisible();
    await expect(page.getByTestId("order-confirmation")).toHaveCount(0);
    expect(problems).toEqual([]);
  });

  test.describe("telefonda", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test("tutar çubuğu: toplam özetle aynı, özet açılır, sipariş çubuktan verilir; onay sıradaki adımları gösterir", async ({ page, problems }) => {
      await page.goto("/urun/ultimate-255-mma");
      await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
      await page.goto("/odeme");
      const main = page.locator("main");
      const bar = page.getByTestId("checkout-bar");
      const barTotal = page.getByTestId("checkout-bar-total");
      const summaryTotal = page.locator("aside dt", { hasText: /^Toplam$/ }).locator("xpath=following-sibling::dd");
      await expect(bar).toBeVisible();
      await expect(barTotal).toHaveText((await summaryTotal.textContent())!);

      // Ozet cubugun ustunde acilir, Esc kapatir.
      const toggle = bar.getByRole("button", { name: /Toplam · 1 ürün/ });
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      const sheet = bar.getByRole("region", { name: "Sipariş Özeti" });
      await expect(sheet).toContainText("1 × Ultimate 255 MMA");
      await expect(sheet).toContainText("İade hakkı");
      await page.keyboard.press("Escape");
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(toggle).toBeFocused();

      // Yazi alanina odaklaninca (klavye acikken) cubuk alani ortmez.
      const tc = page.locator("input[maxlength='11']").first();
      if (await tc.count()) await tc.fill(TEST_TC);
      await page.fill("input[autocomplete=cc-name]", "Deneme Kişi");
      await expect(bar).toBeHidden();
      await page.fill("input[autocomplete=cc-number]", card);
      await page.fill("input[autocomplete=cc-exp]", expiry);
      await page.fill("input[autocomplete=cc-csc]", "123");
      // Vade farkli taksit: cubuktaki tutar ozetle birlikte degisir.
      await page.locator("input[name=installments]").last().check();
      await expect(page.locator("aside")).toContainText("Vade farkı");
      await expect(bar).toBeVisible();
      await expect(barTotal).toHaveText((await summaryTotal.textContent())!);

      // Onay kutusu bossa cubuktaki dugme onay kutusuna goturur.
      await bar.getByRole("button", { name: "Öde", exact: true }).click();
      const consent = page.locator('label:has-text("okudum ve kabul ediyorum") input[type=checkbox]');
      await expect(consent).toBeFocused();
      await expect(main).toContainText("Devam etmek için Ön Bilgilendirme Formu");
      await consent.check();
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect(bar).toBeVisible();
      await bar.getByRole("button", { name: "Öde", exact: true }).click();

      await expect(page).toHaveURL(/\/hesabim\/siparislerim\/SIP-\d{4}-\d{5}\?yeni=1$/, { timeout: 15_000 });
      const confirmation = page.getByTestId("order-confirmation");
      await expect(page.getByRole("heading", { level: 1, name: "Siparişiniz alındı" })).toBeVisible();
      await expect(confirmation).toContainText("Hazırlanıyor");
      await expect(confirmation).toContainText("Sırada ne var?");
      await expect(confirmation).toContainText("12 taksit");
      await expect(confirmation).toContainText("Vade farkı");
      await expect(main.locator("nav[aria-label='Hesabım']")).toHaveCount(0);
      await expect(confirmation.getByRole("link", { name: "Garanti Kaydına Git" })).toHaveAttribute("href", "/garanti/kayit");
      await expect(confirmation.getByRole("link", { name: "Alışverişe Devam Et" })).toBeVisible();
      await confirmation.getByRole("link", { name: "Sipariş Detayını Gör" }).click();
      await expect(page).toHaveURL(/\/hesabim\/siparislerim\/SIP-\d{4}-\d{5}$/);
      await expect(main.locator("nav[aria-label='Hesabım']")).toBeVisible();
      await expect(main).toContainText("Sözleşmeler");
      expect(problems).toEqual([]);
    });

    test("tutar çubuğu: en alttan en üste atlayınca geri gelir; klavyede formdan sonra, özetten önce", async ({ page, problems }) => {
      await page.goto("/urun/ultimate-255-mma");
      await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
      await page.goto("/odeme");
      const bar = page.getByTestId("checkout-bar");
      await expect(bar).toBeVisible();

      // En alta atla: asil dugme gecildi, cubuk gizlenir.
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
      await expect(bar).toBeHidden();
      // En uste atla: asil dugme yeniden ekranin altinda, cubuk geri gelir.
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await expect(bar).toBeVisible();

      // Sayfadaki sira (Tab sirasi): formun son alani, cubugun dugmesi, ozetteki onay kutusu.
      const order = await page.evaluate(() => {
        const note = document.querySelector("main textarea")!;
        const pay = document.querySelector("[data-testid=checkout-bar] button:last-of-type")!;
        const consent = document.querySelector('aside input[type=checkbox]')!;
        const after = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
        return { payAfterForm: after(note, pay), consentAfterPay: after(pay, consent) };
      });
      expect(order).toEqual({ payAfterForm: true, consentAfterPay: true });
      expect(problems).toEqual([]);
    });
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
