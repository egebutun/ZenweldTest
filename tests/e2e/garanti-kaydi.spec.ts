import type { Page } from "@playwright/test";
import { SESSION, changeDb, expect, field, readDb, test } from "./yardimci";
import { turkeyDateKey } from "@zenweld/data";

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
/** N gun onceki gun, sitenin hesapladigi gibi Istanbul saatine gore (UTC'ye gore gece 00:00-03:00 arasi bir gun kayardi). */
const dayKey = (daysAgo: number) => turkeyDateKey(new Date(Date.now() - daysAgo * 86_400_000));

async function fillOwner(page: Page) {
  const main = page.locator("main");
  await field(main, "Şehir").fill("Ankara");
  await field(main, "Posta Kodu").fill("06370");
  await field(main, "Adres").fill("Deneme Mah. 1. Sok. No:1");
  await field(main, "Telefon").fill("05551112233");
}

/** Varsayilan satici: Basak Hirdavat (ornek veride Force bayisi; K-166). */
async function fillInvoice(page: Page, date: string, sellerTaxNumber = "3900000015") {
  const main = page.locator("main");
  await field(main, "Fatura No").fill("A-2026-7");
  await field(main, "Fatura Tarihi").fill(date);
  await field(main, "Satıcı VKN").fill(sellerTaxNumber);
  await main.locator('input[type="file"]').setInputFiles({ name: "fatura.pdf", mimeType: "application/pdf", buffer: PDF });
  await expect(main).toContainText("Seçilen dosya: fatura.pdf");
}

test("bayiden alınan makine: model seri numarasından gelir; fatura zorunlu; kayıt Kontrol bekliyor ve panelde faturasıyla görünür; Force bayisinin faturasıyla Force serisine +1 yıl kendiliğinden", async ({ page, problems }) => {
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
  await field(main, "Satıcı VKN").fill("3900000015");
  await page.getByRole("button", { name: "Garanti Kaydı Oluştur" }).click();
  await expect(main).toContainText("Faturanızın fotoğrafını ya da PDF'ini ekleyin.");
  await fillInvoice(page, dayKey(3));
  // Musteri +1 yil secmez (K-166): kutu yok; Force serisinde kosullari yazar.
  await expect(main.getByRole("checkbox", { name: /uzatma/i })).toHaveCount(0);
  await expect(main.locator("[data-force-garanti]")).toContainText("Force bayisinden ya da doğrudan Zenweld'den");
  await page.getByRole("button", { name: "Garanti Kaydı Oluştur" }).click();
  await expect(main.locator("[data-garanti-sonuc]")).toContainText("Force serisi +1 yıl garanti eklendi.");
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

test("Force serisi ama Force bayisi olmayan satıcının faturası: +1 yıl yok", async ({ page }) => {
  await page.goto("/garanti/kayit");
  const main = page.locator("main");
  await field(main, "Seri Numarası").fill("ZW-2026-900006");
  await expect(main.locator("[data-seri-sonuc]")).toContainText("ForceArc 200 MMA");
  await fillOwner(page);
  // Bornova Hirdavat: ornek veride Force bayisi degil.
  await fillInvoice(page, dayKey(3), "3900000064");
  await page.getByRole("button", { name: "Garanti Kaydı Oluştur" }).click();
  await expect(main.locator("[data-garanti-sonuc]")).toBeVisible();
  await expect(main.locator("[data-garanti-sonuc]")).not.toContainText("+1 yıl");
  const saved = (await readDb(page)).warranties.find((w) => w.serialNumber === "ZW-2026-900006")!;
  expect([saved.extended, saved.expiresAt.slice(0, 4)]).toEqual([false, String(Number(saved.startsAt!.slice(0, 4)) + 2)]);
});

test("geç kayıt: fatura 30 günden eskiyse garanti fatura tarihinden başlar; Force serisi olmayan makinede +1 yıl notu yok", async ({ page }) => {
  await page.goto("/garanti/kayit");
  const main = page.locator("main");
  await field(main, "Seri Numarası").fill("ZW-2026-900004");
  await fillOwner(page);
  const invoiceDate = dayKey(60);
  await fillInvoice(page, invoiceDate);
  await expect(main.locator("[data-gec-kayit]")).toContainText("Faturanız 60 gün önce kesilmiş.");
  await expect(main.locator("[data-gec-kayit]")).not.toContainText("Force");
  await expect(main.locator("[data-force-garanti]")).toHaveCount(0);
  await page.getByRole("button", { name: "Garanti Kaydı Oluştur" }).click();
  await expect(main.locator("[data-garanti-sonuc]")).toBeVisible();
  const saved = (await readDb(page)).warranties.find((w) => w.serialNumber === "ZW-2026-900004")!;
  expect([saved.startsAt, saved.extended]).toEqual([invoiceDate, false]);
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

  test("Satıştan kalktı (K-169): panelde işaretlenen, yayında olmayan makine garanti kaydında seçilir; taslak seçilmez", async ({ page, problems }) => {
    await page.goto("/garanti/kayit");
    const before = await readDb(page);
    // Ekipmanlar'da en az iki yayindaki makinesi olan kategori.
    const machines = new Set(before.categories.filter((c) => c.section === "ekipmanlar").map((c) => c.slug));
    const active = before.products.filter((p) => p.active && machines.has(p.categorySlug));
    const category = [...machines].find((slug) => active.filter((p) => p.categorySlug === slug).length >= 2)!;
    const [kept, draft] = active.filter((p) => p.categorySlug === category);

    await page.goto(`/yonetim/urunler/${kept.id}`);
    await expect(page.getByLabel("Yayında (aktif)")).toBeChecked();
    await page.getByLabel("Yayında (aktif)").uncheck();
    await page.getByLabel("Satıştan kalktı").check();
    await page.getByRole("button", { name: "Değişiklikleri Kaydet" }).click();
    await expect.poll(async () => (await readDb(page)).products.find((p) => p.id === kept.id)).toMatchObject({ active: false, discontinued: true });
    // Taslak: yayinda degil, isaretsiz.
    await changeDb(page, (db) => {
      db.products.find((p) => p.id === draft.id)!.active = false;
    });

    await page.goto("/garanti/kayit");
    const main = page.locator("main");
    await field(main, "Seri Numarası").fill("YOK-169169");
    await expect(main.locator("[data-seri-sonuc]")).toHaveAttribute("data-seri-sonuc", "yok");
    await field(main, "Ürün Kategorisi").selectOption(category);
    const models = await field(main, "Model").locator("option").allTextContents();
    expect(models).toContain(kept.name);
    expect(models).not.toContain(draft.name);
    expect(problems).toEqual([]);
  });

  test("Garantiler: bitiş tarihi yazarken kaydedilmez; alandan çıkınca ya da Enter ile bir kez kaydedilir (kod incelemesi 7.3)", async ({ page }) => {
    const serial = "ZW250-2026-004821";
    await page.goto(`/yonetim/garantiler?ara=${serial}`);
    const stored = async () => (await readDb(page)).warranties.find((w) => w.serialNumber === serial)!.expiresAt;
    const before = await stored();
    const input = page.getByLabel("Garanti bitiş tarihi");
    await expect(input).toHaveValue(before);
    // Yazarken (degisiklik olayi) kaydedilmez.
    await input.fill("2031-01-01");
    expect(await stored()).toBe(before);
    // Alandan cikinca kaydedilir. (Tarih kutusunda Tab once gun, ay ve yil
    // bolumleri arasinda gezer; kutudan cikis dogrudan yapilir.)
    await input.blur();
    await expect.poll(stored).toBe("2031-01-01");
    // Enter ile de kaydedilir; kutu ayni kalir.
    await input.fill("2031-02-15");
    expect(await stored()).toBe("2031-01-01");
    await input.press("Enter");
    await expect.poll(stored).toBe("2031-02-15");
    await expect(input).toHaveValue("2031-02-15");
  });

  test("Garantiler: eski kayıtlar 'Eski kayıt'; kontrol durumu ve fatura sütunu", async ({ page }) => {
    await page.goto("/yonetim/garantiler?ara=ZW250-2026-004821");
    await expect(page.locator("[data-kontrol]")).toHaveAttribute("data-kontrol", "legacy");
    await expect(page.locator("[data-kontrol]")).toContainText("Eski kayıt");
    await expect(page.locator("thead")).toContainText("Dayanak / Kayıt");
  });
});
