import type { Page } from "@playwright/test";
import { turkeyDateKey } from "@zenweld/data";
import { SESSION, expect, field, serviceAccount, test } from "./yardimci";

/**
 * FATURA KONTROL, ADIM 2.3 (docs/IS-KURALLARI.md › 10; KARARLAR K-133, K-142)
 *
 * Faturayla yapilan garanti kaydini yonetici (panel) ya da merkez servis
 * (teknik servis paneli) kontrol eder: fatura, musterinin yazdiklari, SAP
 * satis kaydi ve uyarilar yan yana; karar onay, ret ya da yeni fatura
 * isteme. Musteri durumu garanti sorgulamada gorur; yeni fatura
 * istendiyse oradan, kayittaki e-postasiyla yukler. Reddedilen kaydin
 * garantisi gecersizdir. Demo modunda her sey ayni tarayicidadir.
 */

const PDF = Buffer.from("%PDF-1.4\n%%EOF\n");
const dayKey = (daysAgo: number) => turkeyDateKey(new Date(Date.now() - daysAgo * 86_400_000));
const EMAIL = "kontrol@ornek.com";

/** Bayiden alinmis makine faturayla kaydedilir; satici VKN bayininki degil (uyari). */
/** sellerTaxNumber: faturadaki satici VKN (varsayilan Force bayisi olmayan bir firma). */
async function registerWithInvoice(page: Page, serial: string, sellerTaxNumber = "4800000077") {
  await page.goto("/garanti/kayit");
  const main = page.locator("main");
  await field(main, "Seri Numarası").fill(serial);
  await expect(main.locator("[data-seri-sonuc]")).toHaveAttribute("data-seri-sonuc", "bayi");
  await field(main, "Ad Soyad").fill("Kontrol Müşterisi");
  await field(main, "E-posta").fill(EMAIL);
  await field(main, "Telefon").fill("05551112233");
  await field(main, "Şehir").fill("Ankara");
  await field(main, "Posta Kodu").fill("06370");
  await field(main, "Adres").fill("Deneme Mah. 1. Sok. No:1");
  await field(main, "Fatura No").fill("A-77");
  await field(main, "Fatura Tarihi").fill(dayKey(3));
  await field(main, "Satıcı VKN").fill(sellerTaxNumber);
  await main.locator('input[type="file"]').setInputFiles({ name: "fatura.pdf", mimeType: "application/pdf", buffer: PDF });
  await page.getByRole("button", { name: "Garanti Kaydı Oluştur" }).click();
  await expect(main.locator("[data-garanti-sonuc]")).toContainText("Faturanız Zenweld tarafından kontrol edilecek.");
}

async function lookUp(page: Page, serial: string) {
  await page.goto("/garanti/sorgulama");
  const main = page.locator("main");
  await field(main, "Seri Numarası").fill(serial);
  await main.getByRole("button", { name: "Sorgula", exact: true }).click();
  return main;
}

test.describe("yönetici", () => {
  test.use({ storageState: SESSION.admin });

  test("panel: uyarılar ve fatura yan yana; yeni fatura istenir, müşteri sorgulamadan yükler; onay; ret garantiyi geçersiz yapar", async ({ page, problems }) => {
    await registerWithInvoice(page, "ZW-2026-900005");

    await page.goto("/yonetim/fatura-kontrol");
    const row = page.locator('[data-fatura-kayit="ZW-2026-900005"]');
    await expect(row).toContainText("Kontrol bekliyor");
    await row.getByRole("button", { name: "İncele" }).click();
    const detail = page.locator('[data-fatura-detay="ZW-2026-900005"]');
    await expect(detail.locator('iframe[title="Fatura"]')).toHaveAttribute("src", /^blob:/);
    await expect(detail).toContainText("SAP satış kaydı");
    await expect(detail).toContainText("Zenweld'den çıkış");
    await expect(detail.locator('[data-uyari="seller-mismatch"]')).toContainText("Alt satıcı olabilir.");
    // Faturadaki VKN bir Force bayisinin degil (K-166).
    await expect(detail.locator("[data-force-satici]")).toHaveText("Force bayisi değil");

    // Ret ve yeni fatura isteminde not zorunlu.
    await detail.getByRole("button", { name: "Reddet" }).click();
    await expect(detail).toContainText("Reddetme nedenini yazın");
    await detail.getByLabel(/^Not/).fill("Faturanın tarihi okunmuyor.");
    await detail.getByRole("button", { name: "Yeni fatura iste" }).click();
    await expect(detail).toContainText("Karar kaydedildi: Yeni fatura bekleniyor.");
    await expect(detail.locator("[data-son-karar]")).toContainText("Yönetici ·");

    // Musteri: durumu ve notu gorur; yeni faturayi kayittaki e-postayla yukler.
    let main = await lookUp(page, "zw-2026-900005");
    await expect(main.locator("[data-kontrol-durumu]")).toHaveAttribute("data-kontrol-durumu", "invoice-requested");
    await expect(main.locator("[data-kontrol-notu]")).toContainText("Faturanın tarihi okunmuyor.");
    const upload = main.locator("[data-yeni-fatura]");
    await field(upload, "Kayıttaki e-posta adresi").fill("baska@ornek.com");
    await field(upload, "Fatura No").fill("A-78");
    await field(upload, "Fatura Tarihi").fill(dayKey(3));
    await field(upload, "Satıcı VKN").fill("4800000077");
    await upload.locator('input[type="file"]').setInputFiles({ name: "yeni.pdf", mimeType: "application/pdf", buffer: PDF });
    await upload.getByRole("button", { name: "Yeni Faturayı Gönder" }).click();
    await expect(upload).toContainText("Seri numarası ve e-posta adresi eşleşen bir garanti kaydı bulunamadı.");
    await field(upload, "Kayıttaki e-posta adresi").fill(EMAIL.toUpperCase());
    await upload.getByRole("button", { name: "Yeni Faturayı Gönder" }).click();
    await expect(main.locator("[data-yeni-fatura-sonuc]")).toContainText("Yeni faturanız alındı");

    // Yeniden kontrol bekliyor; onay.
    await page.goto("/yonetim/fatura-kontrol");
    await expect(row).toContainText("Kontrol bekliyor");
    await row.getByRole("button", { name: "İncele" }).click();
    await expect(detail).toContainText("A-78");
    await detail.getByRole("button", { name: "Onayla" }).click();
    await expect(detail).toContainText("Karar kaydedildi: Onaylı.");
    main = await lookUp(page, "ZW-2026-900005");
    await expect(main.locator("[data-kontrol-durumu]")).toHaveAttribute("data-kontrol-durumu", "approved");

    // Karar degistirilebilir: ret garantiyi gecersiz yapar.
    await page.goto("/yonetim/fatura-kontrol");
    await page.getByRole("tab", { name: /^Tümü/ }).click();
    await row.getByRole("button", { name: "İncele" }).click();
    await detail.getByLabel(/^Not/).fill("Fatura başka bir makineye ait.");
    await detail.getByRole("button", { name: "Reddet" }).click();
    await expect(detail).toContainText("Karar kaydedildi: Reddedildi.");
    main = await lookUp(page, "ZW-2026-900005");
    await expect(main).toContainText("Geçersiz");
    await expect(main).toContainText("bu kaydın garantisi geçerli değildir");
    await page.goto("/yonetim/garantiler?ara=ZW-2026-900005");
    await expect(page.locator("tbody")).toContainText("Geçersiz");
    await expect(page.locator("tbody")).toContainText("Not: Fatura başka bir makineye ait.");
    expect(problems).toEqual([]);
  });
});

test.describe("teknik servis paneli", () => {
  test("merkez servis Fatura Kontrol'de karar verir; yetkili servis göremez", async ({ page, browser }) => {
    // Basak Hirdavat'in faturasi: ornek veride Force bayisi (K-166).
    await registerWithInvoice(page, "ZW-2026-900004", "3900000001");
    const center = serviceAccount("Merkez Servis");
    await page.goto("/teknik-servis/giris");
    await field(page, "Kullanıcı adı").fill(center.username);
    await field(page, "Şifre").fill(center.password);
    await page.getByRole("button", { name: "Giriş Yap" }).click();
    await page.getByRole("link", { name: "Fatura Kontrol" }).first().click();
    await expect(page).toHaveURL(/\/teknik-servis\/fatura-kontrol$/);
    const row = page.locator('[data-fatura-kayit="ZW-2026-900004"]');
    await row.getByRole("button", { name: "İncele" }).click();
    const detail = page.locator('[data-fatura-detay="ZW-2026-900004"]');
    await expect(detail.locator("[data-force-satici]")).toHaveText("Force bayisi: Başak Hırdavat");
    await detail.getByRole("button", { name: "Onayla" }).click();
    await expect(detail).toContainText("Karar kaydedildi: Onaylı.");
    await expect(detail.locator("[data-son-karar]")).toContainText("Merkez servis ·");

    // Yetkili servis: menude yok, adres acilirsa yalnizca uyari.
    const other = await browser.newContext({ storageState: SESSION.service });
    const servicePage = await other.newPage();
    await servicePage.goto("/teknik-servis");
    await expect(servicePage.locator("#servis-menu, aside").first()).toBeVisible();
    await expect(servicePage.getByRole("link", { name: "Fatura Kontrol" })).toHaveCount(0);
    await servicePage.goto("/teknik-servis/fatura-kontrol");
    await expect(servicePage.locator("main")).toContainText("Fatura Kontrol yalnızca merkez servis içindir.");
    await other.close();
  });
});
