import type { Page } from "@playwright/test";
import { SESSION, expect, field, readDb, test } from "./yardimci";

/**
 * TEKNIK SERVIS MODULU, ADIM 2.1: SERI NUMARALARI (docs/TEKNIK-SERVIS.md,
 * IS-KURALLARI › 29, ADMIN-KULLANIM › 28; KARARLAR K-132)
 *
 * Satilmis makinelerin seri numaralari panelde Teknik Servis › Seri
 * Numaraları'nda listelenir: eslesmeyen kayit duzeltilir, SAP'ta olmayan
 * makine elle eklenir (panelden dosya yuklenmez; kayitlar SAP'tan gelir).
 * Bayilerin VKN'si SAP'taki aliciyla eslesir. Demo modunda veriler
 * tarayicidadir; her test kendi tarayicisinda calisir.
 */
test.use({ storageState: SESSION.admin });

const row = (page: Page, serial: string) => page.locator(`[data-seri-no="${serial}"]`);
const rows = (page: Page) => page.locator("[data-seri-no]");

test("liste: sayılar; süzgeç ve arama adreste; SAP'tan gelen kayıtta Sil yok", async ({ page, problems }) => {
  await page.goto("/yonetim");
  const menu = page.locator("#panel-menu");
  await menu.getByRole("button", { name: "Teknik Servis" }).click();
  await menu.getByRole("link", { name: "Seri Numaraları" }).click();
  await expect(page).toHaveURL(/\/yonetim\/seri-numaralari$/);
  await expect(page.getByRole("heading", { level: 1, name: "Seri Numaraları" })).toBeVisible();
  await expect(page.locator("main, body").first()).toContainText(/\d+ seri numarası · 1 eşleşmeyen/);
  await expect(rows(page)).toHaveCount(50);

  await page.getByLabel("Durum").selectOption("unmatched");
  await expect(page).toHaveURL(/durum=unmatched/);
  await expect(rows(page)).toHaveCount(1);
  await expect(row(page, "ZW-2026-900011")).toContainText("Ürün eşleşmedi");
  await expect(row(page, "ZW-2026-900011")).toContainText("ZW39900000001");
  // Alicinin turu SAP'tan gelir: "Belirsiz" diye bir tur ya da suzgec yoktur.
  await expect(page.getByLabel("Durum").locator("option")).toHaveText(["Tüm kayıtlar", "Eşleşmeyen", "Bayiye satılan", "Son kullanıcıya satılan"]);

  await page.getByLabel("Durum").selectOption("customer");
  await expect(row(page, "ZW-2026-900007")).toContainText("Son kullanıcı");
  // Fiziki satisla dogrudan son kullaniciya satilan makine (site siparisi yok).
  await expect(row(page, "ZW-2026-900009")).toContainText("Son kullanıcı");
  await expect(page.locator("body")).not.toContainText("Belirsiz");
  await page.getByLabel("Durum").selectOption("");

  await page.getByLabel("Seri numaralarında ara").fill("zw-2026-900001");
  await expect(page).toHaveURL(/ara=zw-2026-900001/);
  await expect(rows(page)).toHaveCount(1);
  await expect(row(page, "ZW-2026-900001")).toContainText("Ultimate 250 MTC");
  await expect(row(page, "ZW-2026-900001")).toContainText("Bayi");
  await expect(row(page, "ZW-2026-900001")).toContainText("SAP");
  await expect(page.getByRole("button", { name: "ZW-2026-900001 sil" })).toHaveCount(0);
  // Urunu koddan, bayisi VKN'den bulunmus SAP kaydinda duzenlenecek bir sey yoktur.
  await expect(page.getByRole("button", { name: "ZW-2026-900001 düzenle" })).toHaveCount(0);
  // Panelden dosya yuklenmez: kayitlar SAP okumasindan gelir.
  await expect(page.getByRole("button", { name: "Dosya yükle" })).toHaveCount(0);
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("eşleşmeyen kayıt düzeltilir: ürün seçilir; SAP alanları ve alıcı türü değişmez", async ({ page }) => {
  await page.goto("/yonetim/seri-numaralari?durum=unmatched");
  const dialog = page.getByRole("dialog");

  await page.getByRole("button", { name: "ZW-2026-900011 düzenle" }).click();
  await expect(dialog).toContainText("Bu kayıt SAP'tan geldi");
  await expect(field(dialog, "Seri numarası")).toBeDisabled();
  await expect(field(dialog, "Çıkış tarihi")).toBeDisabled();
  // Alicinin turu SAP'tan gelir; bayisi VKN'den bulunmus.
  await expect(field(dialog, "Alıcı türü")).toBeDisabled();
  await expect(field(dialog, "Alıcı türü")).toHaveValue("dealer");
  await expect(field(dialog, "Bayi")).toBeDisabled();
  await expect(dialog).toContainText("VKN'den bulundu; değiştirilemez");
  // Kodu eslesmeyen kayitta urunu yonetici secer.
  await expect(field(dialog, "Ürün")).toBeEnabled();
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toContainText("Ürünü seçin.");
  await field(dialog, "Ürün").selectOption({ label: "Ultimate 255 MMA Elektrot Kaynak Makinesi" });
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toBeHidden();
  // Artik eslesmeyen degil: suzgecli listeden cikar.
  await expect(row(page, "ZW-2026-900011")).toHaveCount(0);
  await expect(page.locator("body")).toContainText("0 eşleşmeyen");

  await page.goto("/yonetim/seri-numaralari?ara=ZW-2026-9000");
  await expect(row(page, "ZW-2026-900011")).toContainText("Ultimate 255 MMA");
  // SAP kalem kodu oldugu gibi kalir; kod eslesmedigi icin urun yine degistirilebilir.
  await expect(row(page, "ZW-2026-900011")).toContainText("ZW39900000001");
  await expect(page.getByRole("button", { name: "ZW-2026-900011 düzenle" })).toBeVisible();
});

test("SAP kaydında bayi: VKN'den bulunduysa düzenlenmez; VKN eşleşmiyorsa yönetici seçer", async ({ page }) => {
  const dialog = page.getByRole("dialog");
  // Son kullaniciya satilan makinede secilecek bir sey yoktur.
  await page.goto("/yonetim/seri-numaralari?ara=ZW-2026-900009");
  await expect(row(page, "ZW-2026-900009")).toContainText("Son kullanıcı");
  await expect(page.getByRole("button", { name: "ZW-2026-900009 düzenle" })).toHaveCount(0);

  // Alici bayi ama VKN'si Bayiler'de yok: urun ve tur kilitli, bayiyi yonetici secer.
  await page.goto("/yonetim/seri-numaralari?ara=ZW-2026-900010");
  await expect(row(page, "ZW-2026-900010")).toContainText("Bayi");
  await expect(row(page, "ZW-2026-900010")).toContainText("Örnek Ticaret A.Ş.");
  await page.getByRole("button", { name: "ZW-2026-900010 düzenle" }).click();
  await expect(field(dialog, "Ürün")).toBeDisabled();
  await expect(dialog).toContainText("SAP kalem kodundan bulundu; değiştirilemez");
  await expect(field(dialog, "Alıcı türü")).toBeDisabled();
  await expect(field(dialog, "Bayi")).toBeEnabled();
  await expect(dialog).toContainText("Bayiler'de kayıtlı değilse boş bırakın");
  const dealers = await field(dialog, "Bayi").locator("option").allTextContents();
  await field(dialog, "Bayi").selectOption({ label: dealers.find((d) => d.startsWith("Ege Kaynak Sanayi"))! });
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toBeHidden();
  await expect(row(page, "ZW-2026-900010")).toContainText("Ege Kaynak Sanayi");
});

test("elle ekleme ve silme", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  await page.goto("/yonetim/seri-numaralari");
  const dialog = page.getByRole("dialog");
  await page.getByRole("button", { name: "Seri no ekle" }).click();
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toContainText("Seri numarasını yazın.");
  await field(dialog, "Seri numarası").fill("zw-2026-900001");
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toContainText("Bu seri numarası zaten kayıtlı.");
  await field(dialog, "Seri numarası").fill(" el-0001 ");
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toContainText("Ürünü seçin.");
  await field(dialog, "Ürün").selectOption({ label: "Ultimate 255 MMA Elektrot Kaynak Makinesi" });
  await field(dialog, "Çıkış tarihi").fill("2026-11-15");
  await field(dialog, "Alıcı VKN / T.C.").fill("12345");
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toContainText("Vergi kimlik numarası 10 haneli");
  await field(dialog, "Alıcı VKN / T.C.").fill("");
  const dealers = await field(dialog, "Bayi").locator("option").allTextContents();
  await field(dialog, "Bayi").selectOption({ label: dealers.find((d) => d.startsWith("Ege Kaynak Sanayi"))! });
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toBeHidden();

  await page.getByLabel("Seri numaralarında ara").fill("EL-0001");
  await expect(row(page, "EL-0001")).toContainText("Ultimate 255 MMA");
  await expect(row(page, "EL-0001")).toContainText("Ege Kaynak Sanayi");
  await expect(row(page, "EL-0001")).toContainText("15.11.2026");
  await expect(row(page, "EL-0001")).toContainText("Panel");
  await page.getByRole("button", { name: "EL-0001 sil" }).click();
  await expect(row(page, "EL-0001")).toHaveCount(0);
});

test("Bayiler: VKN girilir, yanlış numara kaydedilmez; Eşleşmeleri yenile bayisi bağlı olmayan kaydı bayiye bağlar", async ({ page }) => {
  await page.goto("/yonetim/bayiler");
  const dialog = page.getByRole("dialog");
  await page.locator("tr", { hasText: "Başak Hırdavat" }).getByRole("button", { name: "Düzenle" }).click();
  const vkn = field(dialog, "Vergi Kimlik No (VKN)");
  await expect(vkn).toHaveValue("3900000001");
  await vkn.fill("12345");
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toContainText("Vergi kimlik numarası 10 haneli (şahıs firmalarında 11 haneli) olmalıdır.");
  // Bayisi bagli olmayan ornek kaydin (alicisi Bayiler'de kayitli olmayan bayi) VKN'si bu bayiye yazilir.
  await vkn.fill("4800000019");
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toBeHidden();

  await page.goto("/yonetim/seri-numaralari?ara=ZW-2026-900010");
  await expect(row(page, "ZW-2026-900010")).toContainText("Örnek Ticaret A.Ş.");
  await page.getByRole("button", { name: "Eşleşmeleri yenile" }).click();
  await expect(page.locator("body")).toContainText("1 kaydın eşleşmesi tamamlandı.");
  await expect(row(page, "ZW-2026-900010")).toContainText("Bayi");
  await expect(row(page, "ZW-2026-900010")).toContainText("Başak Hırdavat");
  // Bayisi VKN'den bulundu: artik duzenlenecek bir sey yok.
  await expect(page.getByRole("button", { name: "ZW-2026-900010 düzenle" })).toHaveCount(0);
  await page.getByRole("button", { name: "Eşleşmeleri yenile" }).click();
  await expect(page.locator("body")).toContainText("Tamamlanacak yeni eşleşme yok.");
});

test("bayi ya da ürün silinince seri numarası kalır, bağı boşalır; ürünü silinen kayıt eşleşmeyen olur", async ({ page }) => {
  page.on("dialog", (dialog) => void dialog.accept());
  await page.goto("/yonetim/seri-numaralari");
  const before = await readDb(page);
  const ofDealer = before.machineSerials.filter((m) => m.dealerId === "d-ege-kaynak").map((m) => m.serialNumber);
  const ofProduct = before.machineSerials.filter((m) => m.productId === "p-ultimate-255-mma").map((m) => m.serialNumber);
  expect(ofDealer.length).toBeGreaterThan(0);
  expect(ofProduct).toContain("ZW-2026-900005");

  await page.goto("/yonetim/bayiler");
  await page.getByRole("button", { name: "Ege Kaynak Sanayi sil" }).click();
  await expect.poll(async () => (await readDb(page)).dealers.some((d) => d.id === "d-ege-kaynak")).toBe(false);
  let serials = (await readDb(page)).machineSerials;
  expect(serials).toHaveLength(before.machineSerials.length);
  for (const m of serials.filter((x) => ofDealer.includes(x.serialNumber))) {
    expect([m.serialNumber, m.dealerId, m.buyerKind]).toEqual([m.serialNumber, undefined, "dealer"]);
  }

  await page.goto("/yonetim/urunler");
  await page.getByRole("button", { name: "Ultimate 255 MMA Elektrot Kaynak Makinesi sil" }).click();
  await expect.poll(async () => (await readDb(page)).products.some((x) => x.id === "p-ultimate-255-mma")).toBe(false);
  serials = (await readDb(page)).machineSerials;
  expect(serials).toHaveLength(before.machineSerials.length);
  expect(serials.filter((m) => ofProduct.includes(m.serialNumber)).every((m) => !m.productId && !m.variantId)).toBe(true);

  await page.goto("/yonetim/seri-numaralari?ara=ZW-2026-900005");
  await expect(row(page, "ZW-2026-900005")).toContainText("Ürün eşleşmedi");
  await expect(page.locator("body")).toContainText(`${1 + ofProduct.length} eşleşmeyen`);
});
