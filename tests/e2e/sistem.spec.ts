import type { Locator, Page } from "@playwright/test";
import { tr } from "@zenweld/i18n";
import { SESSION, expect, field, test } from "./yardimci";

/**
 * TEK SISTEM: SAYFA BASI, SONUC KUTUSU, DUGME GIBI BAGLANTI, SECIM VE ROZET
 * (docs/WEBSITE-KULLANIM.md › 14 Hesabım ve 16 Formlar;
 * docs/KABUL-KONTROL-LISTESI.md › 2 Genel, "Tek sistem")
 *
 * - Bir sayfaya goturen dugme gorunumlu eylem tek bir baglantidir; icinde
 *   ayrica <button> yoktur (klavyede tek Tab duragi).
 * - Yasal metinlerde ve ortali formlu sayfalarda bandin basligi alttaki
 *   sutunla ayni soldan baslar.
 * - Formlar gonderilince ayni sonuc kutusu acilir: baslik odakta ve
 *   duyurulur (role="status").
 * - Secili kutucuk hatadan ayri gorunur (murekkep cerceve); odaklanan alan
 *   da hata renginde degildir.
 * - Hesabim'da normal bir durum siyah rozetle gosterilmez.
 */

const INK = "rgb(20, 22, 25)";
const RED = "rgb(184, 36, 41)";

/** Sayfadaki baglantilarin icinde dugme yok; varsa hangisi oldugu yazar. */
async function noButtonInLink(page: Page) {
  const nested = await page.locator("a button, a [role=button], button a").evaluateAll((els) => els.map((e) => e.outerHTML.slice(0, 120)));
  expect(nested).toEqual([]);
}

const left = (el: Locator) => el.evaluate((e) => Math.round(e.getBoundingClientRect().left));

test.describe("ziyaretçi", () => {
  test("düğme gibi görünen bağlantılar tek Tab durağıdır", async ({ page, problems }) => {
    await page.goto("/sepet");
    const shop = page.getByRole("link", { name: tr.cart.continueShopping });
    await expect(shop).toBeVisible();
    await noButtonInLink(page);
    // Klavyede: bagalantiya gelinir, bir Tab sonra baska bir ogeye gecilir.
    await shop.focus();
    await page.keyboard.press("Tab");
    await expect(shop).not.toBeFocused();
    expect(await page.evaluate(() => document.activeElement?.closest("a")?.textContent ?? "")).not.toContain(tr.cart.continueShopping);

    // Sepete urun eklenince Odemeye Gec de bir baglantidir.
    await page.goto("/urun/forcemig-200");
    await page.locator("main").getByRole("button", { name: /Sepete Ekle/i }).first().click();
    await page.goto("/sepet");
    await expect(page.getByRole("link", { name: tr.cart.checkout })).toHaveAttribute("href", "/odeme");
    await noButtonInLink(page);

    // Ziyaretci odemede: Giris Yap ve Uye Ol baglantilari.
    await page.goto("/odeme");
    await expect(page.getByRole("link", { name: tr.nav.login })).toHaveAttribute("href", "/giris?next=/odeme");
    await noButtonInLink(page);

    await page.goto("/bu-sayfa-yok");
    await expect(page.locator("main h1")).toBeVisible();
    await noButtonInLink(page);
    expect(problems).toEqual([]);
  });

  for (const width of [1440, 390]) {
    test(`bandın başlığı alttaki sütunla aynı hizada (${width} px)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const main = page.locator("main");

      await page.goto("/yasal/kvkk");
      const legal = main.getByText(/^Son güncelleme/);
      await expect(legal).toBeVisible();
      expect(await left(main.locator("h1"))).toBe(await left(legal));

      await page.goto("/servis-talebi");
      const formTitle = main.getByRole("heading", { level: 2, name: tr.service.formTitle });
      await expect(formTitle).toBeVisible();
      expect(await left(main.locator("h1"))).toBe(await left(formTitle));

      await page.goto("/teklif-al");
      const firm = field(main, "Firma Ünvanı");
      await expect(firm).toBeVisible();
      expect(await left(main.locator("h1"))).toBe(await left(firm));

      await page.goto("/bayilik-basvurusu");
      const form = main.locator("form");
      await expect(form).toBeVisible();
      expect(await left(main.locator("h1"))).toBe(await left(form));
    });
  }

  test("iletişim ve bayilik formu gönderilince aynı sonuç kutusu açılır", async ({ page, problems }) => {
    const main = page.locator("main");
    await page.goto("/iletisim");
    await field(main, tr.support.name).fill("Deneme Kişi");
    await field(main, tr.support.email).fill("deneme@ornek.com");
    await field(main, tr.support.subject).fill("Katalog");
    await field(main, tr.support.message).fill("Katalog rica ediyorum.");
    await main.getByRole("button", { name: tr.support.send }).click();
    let box = main.locator("[role=status][data-form-sonuc]");
    await expect(box.getByRole("heading", { level: 2, name: tr.support.sentTitle })).toBeFocused();
    await expect(box).toContainText(tr.support.sentText);
    await expect(box.getByRole("link", { name: tr.common.backHome })).toHaveAttribute("href", "/");

    await page.goto("/bayilik-basvurusu");
    await field(main, tr.dealerApply.company).fill("Deneme Hırdavat");
    await field(main, tr.dealerApply.city).fill("Konya");
    await field(main, tr.dealerApply.contactName).fill("Deneme Kişi");
    await field(main, tr.dealerApply.email).fill("deneme@ornek.com");
    await field(main, tr.dealerApply.phone).fill("05551112233");
    await main.getByRole("button", { name: tr.dealerApply.send }).click();
    box = main.locator("[role=status][data-form-sonuc]");
    await expect(box.getByRole("heading", { level: 2, name: tr.dealerApply.thanksTitle })).toBeFocused();
    await expect(box.getByRole("link", { name: tr.common.backHome })).toBeVisible();
    // Sayfanin basligi yerinde kalir.
    await expect(main.locator("h1")).toHaveText(tr.dealerApply.title);
    expect(problems).toEqual([]);
  });

  test("seçim mürekkep, hata kırmızı; odaklanan alan hata renginde değil", async ({ page }) => {
    await page.goto("/kayit");
    const tile = page.locator("main").getByRole("button", { name: /Bireysel/ }).first();
    await tile.click();
    await expect(tile).toHaveCSS("border-top-color", INK);

    await page.goto("/iletisim");
    const name = field(page.locator("main"), tr.support.name);
    await name.focus();
    await expect(name).toHaveCSS("border-top-color", INK);
    // Bos gonderince alan hatali: cercevesi kirmizi (odakta da).
    await page.locator("main").getByRole("button", { name: tr.support.send }).click();
    await expect(name).toHaveAttribute("aria-invalid", "true");
    await expect(name).toHaveCSS("border-top-color", RED);
  });
});

test.describe("üye", () => {
  test.use({ storageState: SESSION.member });

  test("Hesabım: bağlantıda düğme yok, normal durumda siyah rozet yok", async ({ page, problems }) => {
    for (const path of ["/hesabim/siparislerim", "/hesabim/servis-taleplerim", "/hesabim/garantilerim", "/hesabim/mesajlarim", "/hesabim/tekliflerim"]) {
      await page.goto(path);
      await expect(page.getByText(tr.common.loading)).toHaveCount(0);
      await noButtonInLink(page);
      // Hesap turu rozeti (Bireysel) durum degildir; listedeki rozetler siyah olmaz.
      const dark = await page
        .locator("main span.uppercase")
        .evaluateAll((els, ink) => els.filter((e) => getComputedStyle(e).backgroundColor === ink && !e.closest("p")).map((e) => e.textContent), INK);
      expect(dark, path).toEqual([]);
    }
    expect(problems).toEqual([]);
  });
});
