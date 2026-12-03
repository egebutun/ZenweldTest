import type { Locator, Page } from "@playwright/test";
import { tr } from "@zenweld/i18n";
import { SESSION, expect, field, test } from "./yardimci";

/**
 * FORM HATALARI: SITEDE TEK DUZEN
 *
 * Gonderimde butun sorunlar birden gosterilir: mesaj alanin altinda ve alana
 * bagli (aria-invalid, aria-describedby), formun basinda duyurulan kisa ozet
 * (role="alert"), odak ilk hatali alanda ve alan yapiskan ust menunun
 * altinda kalmaz. Alan duzeltilince mesaji kalkar. Telefonda alan yazisi
 * 16 px (iPhone odaklaninca sayfayi buyutmez).
 */

test.use({ viewport: { width: 360, height: 800 } });

/** Alan hatali: isaretli ve mesaji alana bagli (ekran okuyucu alanla birlikte okur). */
async function expectError(input: Locator, message: string) {
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(input).toHaveAccessibleDescription(message);
}

/** Alan duzeldi: isaret ve mesaj kalkti; aciklamasi varsa yine o okunur. */
async function expectFixed(input: Locator, hint = "") {
  await expect(input).not.toHaveAttribute("aria-invalid", "true");
  await expect(input).toHaveAccessibleDescription(hint);
}

/** Odaktaki alan gorunur ve ust menunun altinda degil; yazisi 16 px. */
async function expectFocusedInView(page: Page, input: Locator) {
  await expect(input).toBeFocused();
  const { top, headerBottom, fontSize } = await input.evaluate((el) => ({
    top: el.getBoundingClientRect().top,
    headerBottom: document.querySelector("header")!.getBoundingClientRect().bottom,
    fontSize: getComputedStyle(el).fontSize,
  }));
  expect(top).toBeGreaterThan(headerBottom);
  expect(top).toBeLessThan(800);
  expect(fontSize).toBe("16px");
}

const summary = (scope: Locator) => scope.getByRole("alert");

test("iletişim: bütün hatalar birden, özet duyurulur, odak ilk alanda, düzeltilen alanın mesajı kalkar", async ({ page, problems }) => {
  await page.goto("/iletisim");
  const form = page.locator("main form");
  await form.getByRole("button", { name: tr.support.send }).click();

  await expect(summary(form)).toHaveText(tr.form.summary);
  const name = field(form, tr.support.name);
  const email = field(form, tr.support.email);
  for (const label of [tr.support.name, tr.support.email, tr.support.subject, tr.support.message]) {
    await expectError(field(form, label), tr.form.required);
  }
  await expectFocusedInView(page, name);

  await name.fill("Ayşe Deneme");
  await expectFixed(name);
  await email.fill("ayse@ornek");
  await form.getByRole("button", { name: tr.support.send }).click();
  await expectError(email, tr.form.invalidEmail);
  await expect(email).toBeFocused();
  await email.fill("ayse@ornek.com");
  await expectFixed(email);
  expect(problems).toEqual([]);
});

test("servis talebi: seri numarası, neden, il ve onay alanın altında; odak seri numarasında; makine türü seri numarasından sonra", async ({ page, problems }) => {
  await page.goto("/servis-talebi");
  const form = page.locator("main form");
  await form.getByRole("button", { name: tr.service.submit }).click();

  await expect(summary(form)).toHaveText(tr.form.summary);
  const serial = field(form, tr.service.serial);
  await expectError(serial, tr.service.serialRequired);
  await expectFocusedInView(page, serial);
  // Makine turu ve model seri numarasinin sonucuna bagli: once sorulmaz.
  await expect(field(form, tr.service.machine)).toHaveCount(0);
  await expectError(field(form, tr.service.city), tr.form.choose);
  await expectError(field(form, tr.service.complaint), tr.form.required);
  await expect(form.getByRole("group", { name: tr.service.reason })).toHaveAccessibleDescription(tr.service.reasonRequired);
  await expectError(form.getByRole("checkbox", { name: new RegExp(tr.service.consentLink) }), tr.service.consentRequired);

  await serial.fill("ZW-2026-123456");
  await expectFixed(serial, tr.service.serialHint);
  // Kayitlarda olmayan makine: makine turu ve model sorulur; gonderimde isaretlenir.
  await expect(form.locator("[data-servis-seri]")).toHaveAttribute("data-servis-seri", "none");
  await form.getByRole("button", { name: tr.service.submit }).click();
  await expectError(field(form, tr.service.machine), tr.form.choose);
  await form.getByLabel(tr.service.reasons.onarim, { exact: true }).check();
  await expect(form.getByRole("group", { name: tr.service.reason })).toHaveAccessibleDescription("");
  // Ozet, alanlarin hepsi duzelene kadar kalir.
  await expect(summary(form)).toBeVisible();
  expect(problems).toEqual([]);
});

test("teklif al: ilk adım eksikse alanlar işaretlenir; e-posta biçimi alanın altında", async ({ page, problems }) => {
  await page.goto("/teklif-al");
  const main = page.locator("main");
  await main.getByRole("button", { name: tr.common.next, exact: true }).click();

  await expect(summary(main)).toHaveText(tr.form.summary);
  const company = field(main, tr.quote.companyName);
  await expectError(company, tr.form.required);
  await expectFocusedInView(page, company);
  await company.fill("Deneme Metal");
  await field(main, tr.quote.contactName).fill("Deneme Kişi");
  await field(main, tr.quote.phone).fill("0312 555 00 00");
  const email = field(main, tr.quote.email);
  await email.fill("deneme");
  await main.getByRole("button", { name: tr.common.next, exact: true }).click();
  await expectError(email, tr.quote.invalidEmail);
  await expect(email).toBeFocused();
  await email.fill("deneme@ornek.com");
  await expect(summary(main)).toHaveCount(0);
  await main.getByRole("button", { name: tr.common.next, exact: true }).click();
  await expect(main.getByRole("heading", { name: tr.quote.pickTitle })).toBeVisible();
  expect(problems).toEqual([]);
});

test("giriş: boş alanlar alanın altında; yanlış şifre özette yazar ve odak özete gider", async ({ page, problems }) => {
  await page.goto("/giris");
  const form = page.locator("main form");
  await form.getByRole("button", { name: tr.auth.submitLogin }).click();
  const email = field(form, tr.auth.email);
  await expectError(email, tr.form.required);
  await expectError(field(form, tr.auth.password), tr.form.required);
  await expectFocusedInView(page, email);

  await email.fill(`yok-${Date.now()}@ornek.com`);
  await field(form, tr.auth.password).fill("yanlis-sifre");
  await form.getByRole("button", { name: tr.auth.submitLogin }).click();
  await expect(summary(form)).toHaveText(tr.auth.errors.invalidLogin);
  await expect(summary(form)).toBeFocused();
  expect(problems).toEqual([]);
});

test("üye ol: şifre tekrarı ve Kullanım Koşulları kendi alanının altında; odak şifre tekrarında", async ({ page, problems }) => {
  await page.goto("/kayit");
  const form = page.locator("main form");
  await field(form, "Ad").fill("Deneme");
  await field(form, "Soyad").fill("Kişi");
  await field(form, "E-posta").fill(`kayit-hata-${Date.now()}@ornek.com`);
  await field(form, "Telefon").fill("05551112233");
  await field(form, "Şifre").fill("ilksifre1");
  const again = field(form, "Şifre (Tekrar)");
  await again.fill("baskasifre1");
  await form.getByRole("button", { name: tr.auth.submitRegister }).click();

  await expect(summary(form)).toHaveText(tr.form.summary);
  await expectError(again, tr.auth.passwordMismatch);
  await expectFocusedInView(page, again);
  await expectError(form.getByRole("checkbox", { name: new RegExp(tr.legal.termsLink) }), tr.legal.termsRequired);
  await again.fill("ilksifre1");
  await expectFixed(again);
  await expect(page).toHaveURL(/\/kayit/);
  expect(problems).toEqual([]);
});

test("garanti kaydı: boş gönderimde alanlar işaretlenir; odak seri numarasında; fatura ve model seri numarasından sonra", async ({ page, problems }) => {
  await page.goto("/garanti/kayit");
  const form = page.locator("main form");
  await form.getByRole("button", { name: tr.warranty.submit }).click();
  await expect(summary(form)).toHaveText(tr.form.summary);
  const serial = field(form, tr.warranty.serialNumber);
  await expectError(serial, tr.form.required);
  await expectFocusedInView(page, serial);
  // Fatura ve model seri numarasinin sonucuna bagli: once sorulmaz.
  await expect(field(form, tr.warranty.invoiceNo)).toHaveCount(0);
  await expect(field(form, tr.warranty.category)).toHaveCount(0);
  await serial.fill("YOK-123456");
  await expect(form.locator("[data-seri-sonuc]")).toHaveAttribute("data-seri-sonuc", "yok");
  await form.getByRole("button", { name: tr.warranty.submit }).click();
  await expectError(field(form, tr.warranty.category), tr.form.choose);
  await expectError(field(form, tr.warranty.invoiceNo), tr.warranty.invoiceNoRequired);
  await expectError(field(form, tr.warranty.invoiceFile), tr.warranty.invoiceFileRequired);
  await field(form, tr.warranty.postalCode).fill("123");
  await expectError(field(form, tr.warranty.postalCode), tr.warranty.invalidPostalCode);
  await field(form, tr.warranty.postalCode).fill("06370");
  await expectFixed(field(form, tr.warranty.postalCode));
  expect(problems).toEqual([]);
});

test.describe("üye", () => {
  test.use({ storageState: SESSION.member });

  test("ödeme: eksik alanlar adımlarında işaretlenir, özet duyurulur; onay kutusunun hatası altında", async ({ page, problems }) => {
    await page.goto("/urun/ultimate-255-mma");
    await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
    await page.goto("/odeme");
    const main = page.locator("main");
    await main.getByRole("button", { name: /Öde/ }).last().click();

    await expect(summary(main)).toHaveText(tr.form.summary);
    const focused = page.locator(":focus");
    await expect(focused).toHaveAttribute("aria-invalid", "true");
    await expectFocusedInView(page, focused);
    const cardNumber = main.locator("input[autocomplete=cc-number]");
    await expectError(cardNumber, tr.checkout.invalidCard);
    await expectError(main.locator("input[autocomplete=cc-exp]"), tr.checkout.invalidExpiry);
    await expectError(main.getByRole("checkbox", { name: /okudum ve kabul ediyorum/ }), tr.checkout.consentRequired);
    await main.getByRole("checkbox", { name: /okudum ve kabul ediyorum/ }).check();
    await expectFixed(main.getByRole("checkbox", { name: /okudum ve kabul ediyorum/ }));
    await expect(page).toHaveURL(/\/odeme$/);
    expect(problems).toEqual([]);
  });
});
