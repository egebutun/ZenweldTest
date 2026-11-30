import type { Page } from "@playwright/test";
import { SESSION, expect, field, readDb, test } from "./yardimci";

/**
 * TEKNIK SERVIS MODULU, ADIM 2.1: SERI NUMARALARI (docs/TEKNIK-SERVIS.md,
 * IS-KURALLARI › 29, ADMIN-KULLANIM › 28; KARARLAR K-132)
 *
 * Satilmis makinelerin seri numaralari panelde Teknik Servis › Seri
 * Numaraları'nda listelenir: dosyayla yuklenir, elle eklenir, eslesmeyen
 * kayit duzeltilir. Bayilerin VKN'si SAP'taki aliciyla eslesir. Demo modunda
 * veriler tarayicidadir; her test kendi tarayicisinda calisir.
 */
test.use({ storageState: SESSION.admin });

const row = (page: Page, serial: string) => page.locator(`[data-seri-no="${serial}"]`);
const rows = (page: Page) => page.locator("[data-seri-no]");

async function upload(page: Page, name: string, text: string) {
  await page.getByLabel("Seri numarası dosyası").setInputFiles({ name, mimeType: "text/csv", buffer: Buffer.from(text, "utf8") });
}

test("liste: sayılar; süzgeç ve arama adreste; SAP'tan gelen kayıtta Sil yok", async ({ page, problems }) => {
  await page.goto("/yonetim");
  const menu = page.locator("#panel-menu");
  await menu.getByRole("button", { name: "Teknik Servis" }).click();
  await menu.getByRole("link", { name: "Seri Numaraları" }).click();
  await expect(page).toHaveURL(/\/yonetim\/seri-numaralari$/);
  await expect(page.getByRole("heading", { level: 1, name: "Seri Numaraları" })).toBeVisible();
  await expect(page.locator("main, body").first()).toContainText(/\d+ seri numarası · 3 eşleşmeyen/);
  await expect(rows(page)).toHaveCount(50);

  await page.getByLabel("Durum").selectOption("unmatched");
  await expect(page).toHaveURL(/durum=unmatched/);
  await expect(rows(page)).toHaveCount(3);
  await expect(row(page, "ZW-2026-900011")).toContainText("Ürün eşleşmedi");
  await expect(row(page, "ZW-2026-900011")).toContainText("ZW39900000001");
  await expect(row(page, "ZW-2026-900009")).toContainText("Belirsiz");

  await page.getByLabel("Durum").selectOption("customer");
  await expect(row(page, "ZW-2026-900007")).toContainText("Son kullanıcı");
  await page.getByLabel("Durum").selectOption("");

  await page.getByLabel("Seri numaralarında ara").fill("zw-2026-900001");
  await expect(page).toHaveURL(/ara=zw-2026-900001/);
  await expect(rows(page)).toHaveCount(1);
  await expect(row(page, "ZW-2026-900001")).toContainText("Ultimate 250 MTC");
  await expect(row(page, "ZW-2026-900001")).toContainText("Bayi");
  await expect(row(page, "ZW-2026-900001")).toContainText("SAP");
  await expect(page.getByRole("button", { name: "ZW-2026-900001 sil" })).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("eşleşmeyen kayıt düzeltilir: ürün seçilir, alıcı türü belirlenir; SAP alanları değişmez", async ({ page }) => {
  await page.goto("/yonetim/seri-numaralari?durum=unmatched");
  const dialog = page.getByRole("dialog");

  await page.getByRole("button", { name: "ZW-2026-900011 düzenle" }).click();
  await expect(dialog).toContainText("Bu kayıt SAP'tan geldi");
  await expect(field(dialog, "Seri numarası")).toBeDisabled();
  await expect(field(dialog, "Çıkış tarihi")).toBeDisabled();
  // Kodu eslesmeyen kayitta urunu yonetici secer.
  await expect(field(dialog, "Ürün")).toBeEnabled();
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toContainText("Ürünü seçin.");
  await field(dialog, "Ürün").selectOption({ label: "Ultimate 255 MMA Elektrot Kaynak Makinesi" });
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toBeHidden();
  // Artik eslesmeyen degil: suzgecli listeden cikar.
  await expect(row(page, "ZW-2026-900011")).toHaveCount(0);
  await expect(page.locator("body")).toContainText("2 eşleşmeyen");

  await page.getByRole("button", { name: "ZW-2026-900009 düzenle" }).click();
  // Urunu koddan bulunmus SAP kaydinda urun degistirilemez.
  await expect(field(dialog, "Ürün")).toBeDisabled();
  await expect(dialog).toContainText("SAP kalem kodundan bulundu; değiştirilemez");
  await field(dialog, "Alıcı türü").selectOption({ label: "Son kullanıcı" });
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator("body")).toContainText("1 eşleşmeyen");

  await page.goto("/yonetim/seri-numaralari?ara=ZW-2026-9000");
  await expect(row(page, "ZW-2026-900011")).toContainText("Ultimate 255 MMA");
  // SAP kalem kodu oldugu gibi kalir.
  await expect(row(page, "ZW-2026-900011")).toContainText("ZW39900000001");
  await expect(row(page, "ZW-2026-900009")).toContainText("Son kullanıcı");
  await expect(row(page, "ZW-2026-900009")).toContainText("elle belirlendi");
});

test("dosya yükleme: yeni kayıt eklenir, var olan güncellenir; bozuk dosya hiç uygulanmaz", async ({ page }) => {
  await page.goto("/yonetim/seri-numaralari");
  await upload(page, "bozuk.csv", "ad;tarih\nMakine;01.11.2026\n");
  await expect(page.locator("body")).toContainText("Dosyanın ilk satırı başlık olmalı: seri;kod;ad;tarih;belge;alici;vkn;siparis;tur");
  await upload(page, "tarih.csv", "seri;kod;tarih\nDENEME-1;ZW30100000001;31.02.2026\nDENEME-2;ZW30100000001;01.11.2026\n");
  await expect(page.locator("body")).toContainText("DENEME-1: tarih okunamadı (31.02.2026).");
  await page.getByLabel("Seri numaralarında ara").fill("DENEME");
  await expect(page.locator("body")).toContainText("Aramanıza uygun kayıt yok.");

  await upload(
    page,
    "sap-seri.csv",
    "seri;kod;ad;tarih;belge;alici;vkn;siparis;tur\n" +
      "deneme-1;ZW30100000001;Ultimate 255 MMA;05.11.2026;SF-90001;Ostim Kaynak;3900000003;;\n" +
      "deneme-2;ZW30100000001;Ultimate 255 MMA;06.11.2026;SF-90002;Atölye Sahibi;;;son kullanıcı\n" +
      "ZW-2026-900001;ZW30100000024;Ultimate 250 MTC;01.01.2026;SF-1;Başka Alıcı;4800000099;;\n",
  );
  await expect(page.locator("body")).toContainText("Dosya okundu: 2 yeni, 1 güncellendi, 0 değişmedi.");
  await expect(rows(page)).toHaveCount(2);
  await expect(row(page, "DENEME-1")).toContainText("Ostim Kaynak Ekipmanları");
  await expect(row(page, "DENEME-1")).toContainText("Panel");
  await expect(row(page, "DENEME-1")).toContainText("05.11.2026");
  await expect(row(page, "DENEME-2")).toContainText("Son kullanıcı");
  // Dosyadan gelen kayit silinebilir (panel kaydi); SAP kaydi guncellenir ama SAP kaydi kalir.
  await expect(page.getByRole("button", { name: "DENEME-1 sil" })).toBeVisible();
  await page.getByLabel("Seri numaralarında ara").fill("ZW-2026-900001");
  await expect(row(page, "ZW-2026-900001")).toContainText("01.01.2026");
  await expect(row(page, "ZW-2026-900001")).toContainText("SAP");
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

test("Bayiler: VKN girilir, yanlış numara kaydedilmez; Eşleşmeleri yenile belirsiz alıcıyı bayiye bağlar", async ({ page }) => {
  await page.goto("/yonetim/bayiler");
  const dialog = page.getByRole("dialog");
  await page.locator("tr", { hasText: "Başak Hırdavat" }).getByRole("button", { name: "Düzenle" }).click();
  const vkn = field(dialog, "Vergi Kimlik No (VKN)");
  await expect(vkn).toHaveValue("3900000001");
  await vkn.fill("12345");
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toContainText("Vergi kimlik numarası 10 haneli (şahıs firmalarında 11 haneli) olmalıdır.");
  // Belirsiz alicili ornek kaydin VKN'si bu bayiye yazilir.
  await vkn.fill("4800000018");
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toBeHidden();

  await page.goto("/yonetim/seri-numaralari?ara=ZW-2026-900009");
  await expect(row(page, "ZW-2026-900009")).toContainText("Belirsiz");
  await page.getByRole("button", { name: "Eşleşmeleri yenile" }).click();
  await expect(page.locator("body")).toContainText("1 kaydın eşleşmesi tamamlandı.");
  await expect(row(page, "ZW-2026-900009")).toContainText("Bayi");
  await expect(row(page, "ZW-2026-900009")).toContainText("Başak Hırdavat");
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
  await expect(page.locator("body")).toContainText(`${3 + ofProduct.length} eşleşmeyen`);
});
