import type { Page } from "@playwright/test";
import { tr } from "@zenweld/i18n";
import { SESSION, expect, field, readDb, test } from "./yardimci";

/**
 * GARANTI KAYDI, ADIM 2.2 (docs/IS-KURALLARI.md › 10; KARARLAR K-133, K-139)
 *
 * Seri numarasi once yazilir: satis kayitlarinda (ornek veri) varsa model
 * kendiliginden gelir. Zenweld'in dogrudan sattigi makinede fatura
 * istenmez; digerinde fatura zorunludur ve kayit "Kontrol bekliyor" olur.
 * Fatura tarihinden 30 gunden sonraki kayitta garanti fatura tarihinden
 * baslar, uzatma kutusu kapanir. Demo modunda fatura kaydin icinde durur.
 */
test.use({ storageState: SESSION.member });

const PDF = Buffer.from("%PDF-1.4\n%%EOF\n");
const dayKey = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toISOString().slice(0, 10);

async function fillOwner(page: Page) {
  const main = page.locator("main");
  await field(main, "Şehir").fill("Ankara");
  await field(main, "Posta Kodu").fill("06370");
  await field(main, "Adres").fill("Deneme Mah. 1. Sok. No:1");
  await field(main, "Telefon").fill("05551112233");
}

async function fillInvoice(page: Page, date: string) {
  const main = page.locator("main");
  await field(main, "Fatura No").fill("A-2026-7");
  await field(main, "Fatura Tarihi").fill(date);
  await field(main, "Satıcı VKN").fill("3900000001");
  await main.locator('input[type="file"]').setInputFiles({ name: "fatura.pdf", mimeType: "application/pdf", buffer: PDF });
  await expect(main).toContainText("Seçilen dosya: fatura.pdf");
}

test("teklif üstte (24 ay + 12 ay = 36 ay); önce seri numarası, fatura, model ve uzatma sonucuna göre; uzatma kutusu boş gelir", async ({ page, problems }) => {
  await page.goto("/garanti");
  const main = page.locator("main");
  // Secim ekraninda kayit kartı teklifi soyler.
  await expect(main.getByRole("button", { name: new RegExp(tr.explore.registerWarranty) })).toContainText(tr.explore.registerWarrantyDesc);

  await page.goto("/garanti/kayit");
  const offer = main.locator("[data-garanti-teklifi]");
  await expect(offer.getByRole("heading", { name: tr.warranty.offerTitle })).toBeVisible();
  await expect(offer).toContainText("24 ay");
  await expect(offer).toContainText("+12 ay");
  await expect(offer).toContainText("36 ay");
  await expect(offer).toContainText(tr.warranty.offerNote);

  // Seri numarasi yazilmadan bagli bolumler yok; bolumler sirayla: Makine, Kisi Bilgileri.
  const headings = main.locator("form h3");
  await expect(headings).toHaveText([tr.warranty.sectionMachine, tr.warranty.sectionOwner]);
  await expect(main.locator("[data-fatura]")).toHaveCount(0);
  await expect(page.getByLabel(tr.warranty.extendOption)).toHaveCount(0);

  // Bayiden alinan makine: Makine, Fatura, Garanti Uzatmasi, Kisi Bilgileri.
  await field(main, "Seri Numarası").fill("ZW-2026-900003");
  await expect(main.locator("[data-seri-sonuc]")).toHaveAttribute("data-seri-sonuc", "bayi");
  await expect(headings).toHaveText([tr.warranty.sectionMachine, tr.warranty.invoiceTitle, tr.warranty.sectionExtension, tr.warranty.sectionOwner]);
  const extend = page.getByLabel(tr.warranty.extendOption);
  await expect(extend).not.toBeChecked();
  await expect(extend).toHaveAccessibleDescription(tr.warranty.extendOptionNote);

  // Dogrudan satis: fatura bolumu kalkar, uzatma kalir.
  await field(main, "Seri Numarası").fill("ZW-2026-900008");
  await expect(main.locator("[data-seri-sonuc]")).toHaveAttribute("data-seri-sonuc", "dogrudan");
  await expect(headings).toHaveText([tr.warranty.sectionMachine, tr.warranty.sectionExtension, tr.warranty.sectionOwner]);
  expect(problems).toEqual([]);
});

test("seri numarası yardımı: üç formda aynı örnek biçim; nerede yazdığı ve etiket okunmuyorsa İletişim", async ({ page, problems }) => {
  for (const path of ["/garanti/kayit", "/garanti/sorgulama", "/servis-talebi"]) {
    await page.goto(path);
    const form = page.locator("main form").first();
    await expect(field(form, "Seri Numarası")).toHaveAttribute("placeholder", tr.warranty.serialPlaceholder);
    const help = form.locator("[data-seri-yardim]");
    await expect(help.getByText(tr.warranty.serialHelp.where)).toBeHidden();
    await help.getByText(tr.warranty.serialHelp.title).click();
    await expect(help.getByText(tr.warranty.serialHelp.where)).toBeVisible();
    await expect(help).toContainText(tr.warranty.serialPlaceholder);
    await expect(help.getByRole("link", { name: tr.warranty.serialHelp.unreadableLink })).toHaveAttribute("href", "/iletisim");
  }
  expect(problems).toEqual([]);
});

test("bayiden alınan makine: model seri numarasından gelir; fatura zorunlu; kayıt Kontrol bekliyor ve panelde faturasıyla görünür", async ({ page, problems }) => {
  await page.goto("/garanti/kayit");
  const main = page.locator("main");
  await field(main, "Seri Numarası").fill("zw-2026-900003");
  await expect(main.locator("[data-seri-sonuc]")).toHaveAttribute("data-seri-sonuc", "bayi");
  await expect(main.locator("[data-seri-sonuc]")).toContainText("Makineniz kayıtlarımızda: ForceArc 200 MMA");
  await expect(field(main, "Model")).toHaveCount(0);
  await fillOwner(page);
  // Faturasiz kayit alinmaz.
  await field(main, "Fatura No").fill("A-2026-7");
  await field(main, "Fatura Tarihi").fill(dayKey(3));
  await field(main, "Satıcı VKN").fill("3900000001");
  await page.getByRole("button", { name: "Garanti Kaydı Oluştur" }).click();
  await expect(main).toContainText("Faturanızın fotoğrafını ya da PDF'ini ekleyin.");
  await fillInvoice(page, dayKey(3));
  await page.getByLabel("12 ay ücretsiz garanti uzatması istiyorum").check();
  await page.getByRole("button", { name: "Garanti Kaydı Oluştur" }).click();
  await expect(main.locator("[data-garanti-sonuc]")).toContainText("Faturanız Zenweld tarafından kontrol edilecek.");

  const saved = (await readDb(page)).warranties.find((w) => w.serialNumber === "ZW-2026-900003")!;
  expect(saved).toMatchObject({ productId: "p-forcearc-200-mma", proof: "invoice", check: "pending", invoiceNo: "A-2026-7", purchaseDate: dayKey(3), extended: true });
  expect(saved.invoiceFile?.url.startsWith("data:application/pdf;base64,")).toBe(true);
  // 24 + 12 ay, kayit gununden.
  expect(saved.expiresAt.slice(0, 4)).toBe(String(Number(saved.startsAt!.slice(0, 4)) + 3));

  // Musteri faturasini Hesabim › Garantilerim'den acar (K-133).
  await page.goto("/hesabim/garantilerim");
  const card = main.locator('[data-garanti="ZW-2026-900003"]');
  const popup = page.waitForEvent("popup");
  await card.getByRole("button", { name: "Faturayı aç" }).click();
  await (await popup).waitForURL(/^blob:/);
  expect(problems).toEqual([]);
});

test("geç kayıt: fatura 30 günden eskiyse garanti fatura tarihinden başlar, uzatma kutusu kapanır", async ({ page }) => {
  await page.goto("/garanti/kayit");
  const main = page.locator("main");
  await field(main, "Seri Numarası").fill("ZW-2026-900004");
  await fillOwner(page);
  const invoiceDate = dayKey(60);
  await fillInvoice(page, invoiceDate);
  await expect(main.locator("[data-gec-kayit]")).toContainText("Faturanız 60 gün önce kesilmiş.");
  await expect(page.getByLabel("12 ay ücretsiz garanti uzatması istiyorum")).toBeDisabled();
  await page.getByRole("button", { name: "Garanti Kaydı Oluştur" }).click();
  await expect(main.locator("[data-garanti-sonuc]")).toBeVisible();
  const saved = (await readDb(page)).warranties.find((w) => w.serialNumber === "ZW-2026-900004")!;
  expect([saved.startsAt, saved.extended]).toEqual([invoiceDate, false]);
});

test("telefonda kayıt tamamlanınca onay mesajı ekranda ve odaktadır, ekran okuyucuya duyurulur", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/garanti/kayit");
  const main = page.locator("main");
  await field(main, "Seri Numarası").fill("ZW-2026-900004");
  await fillOwner(page);
  await fillInvoice(page, dayKey(3));
  await page.getByRole("button", { name: "Garanti Kaydı Oluştur" }).click();

  const result = main.locator("[data-garanti-sonuc]");
  await expect(result).toBeVisible();
  const title = main.getByRole("heading", { name: "Garanti kaydınız oluşturuldu." });
  await expect(title).toBeFocused();
  await expect(main.locator('[role="status"]', { hasText: "Garanti kaydınız oluşturuldu." })).toHaveCount(1);
  // Onay mesaji ilk ekranda: baslik ve metin gorunen alanin icinde, altbilgiye dusmez.
  const inView = async (box: ReturnType<typeof main.locator>) => {
    const b = (await box.boundingBox())!;
    return b.y >= 0 && b.y + b.height <= 740;
  };
  expect(await inView(title)).toBe(true);
  expect(await inView(result)).toBe(true);
});

test("Zenweld'in doğrudan sattığı makine: fatura istenmez, kayıt onaylı; başkasının siparişindeki makine kaydedilmez; kayıtlarda olmayan seri numarasında model elle seçilir", async ({ page }) => {
  await page.goto("/garanti/kayit");
  const main = page.locator("main");
  // 900007 kurumsal uyenin siparisinde (SIP-2026-00002): bireysel uyenin e-postasiyla kaydedilmez (K-152).
  await field(main, "Seri Numarası").fill("ZW-2026-900007");
  await expect(main.locator("[data-seri-sonuc]")).toHaveAttribute("data-seri-sonuc", "dogrudan");
  await fillOwner(page);
  await page.getByRole("button", { name: "Garanti Kaydı Oluştur" }).click();
  await expect(main).toContainText("Bu makine sitemizden başka bir e-posta adresiyle satın alınmış.");
  expect((await readDb(page)).warranties.some((w) => w.serialNumber === "ZW-2026-900007")).toBe(false);

  // 900008 bireysel uyenin siparisinde (SIP-2026-00001).
  await page.goto("/garanti/kayit");
  await field(main, "Seri Numarası").fill("ZW-2026-900008");
  await expect(main.locator("[data-seri-sonuc]")).toHaveAttribute("data-seri-sonuc", "dogrudan");
  await expect(main.locator("[data-seri-sonuc]")).toContainText("fatura gerekmez");
  await expect(main.locator("[data-fatura]")).toHaveCount(0);
  await fillOwner(page);
  await page.getByRole("button", { name: "Garanti Kaydı Oluştur" }).click();
  await expect(main.locator("[data-garanti-sonuc]")).not.toContainText("kontrol edilecek");
  expect((await readDb(page)).warranties.find((w) => w.serialNumber === "ZW-2026-900008")).toMatchObject({
    proof: "sap",
    check: "approved",
    sellerTaxNumber: "",
  });

  await page.goto("/garanti/kayit");
  await field(main, "Seri Numarası").fill("YOK-123456");
  await expect(main.locator("[data-seri-sonuc]")).toHaveAttribute("data-seri-sonuc", "yok");
  await expect(main.locator("[data-seri-sonuc]")).toContainText("satış kayıtlarımızda bulunamadı");
  await expect(field(main, "Model")).toBeVisible();
  await expect(main.locator("[data-fatura]")).toBeVisible();
});

test.describe("panel", () => {
  test.use({ storageState: SESSION.admin });

  test("Garantiler: eski kayıtlar 'Eski kayıt'; kontrol durumu ve fatura sütunu", async ({ page }) => {
    await page.goto("/yonetim/garantiler?ara=ZW250-2026-004821");
    await expect(page.locator("[data-kontrol]")).toHaveAttribute("data-kontrol", "legacy");
    await expect(page.locator("[data-kontrol]")).toContainText("Eski kayıt");
    await expect(page.locator("thead")).toContainText("Dayanak / Kayıt");
  });
});
