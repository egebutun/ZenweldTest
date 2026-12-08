import { DEALER_TAX_NUMBER_INVALID } from "@zenweld/data";
import type { Page } from "@playwright/test";
import { SESSION, changeDb, expect, field, readDb, test } from "./yardimci";
import { addListVolume } from "../liste-hacmi";
import { PLAIN_EQUIPMENT } from "../ornek-veri";

/**
 * TEKNIK SERVIS MODULU, ADIM 2.1: SERI NUMARALARI (docs/TEKNIK-SERVIS.md,
 * IS-KURALLARI › 29, ADMIN-KULLANIM › 28; KARARLAR K-132)
 *
 * SAP'tan okunan seri numaralari sistemin arka plan verisidir. Demo
 * modunda panelde Teknik Servis › Seri Numaraları'nda salt okunur
 * listelenir (canlida ekran yoktur: tests/e2e-db). Bayilerin VKN'si SAP'taki
 * aliciyla eslesir. Veriler tarayicidadir; her test kendi tarayicisinda
 * calisir.
 */
test.use({ storageState: SESSION.admin });

const row = (page: Page, serial: string) => page.locator(`[data-seri-no="${serial}"]`);
const rows = (page: Page) => page.locator("[data-seri-no]");

test("liste: sayılar; süzgeç ve arama adreste; salt okunur (ekleme, düzenleme, silme, dosya yükleme yok)", async ({ page, problems }) => {
  await page.goto("/yonetim");
  // Liste 50'ser sayfalanir: ornek veride 50'den az kayit var (tests/liste-hacmi.ts).
  await changeDb(page, addListVolume);
  const menu = page.locator("#panel-menu");
  await menu.getByRole("button", { name: "Teknik Servis" }).click();
  await menu.getByRole("link", { name: "Seri Numaraları" }).click();
  await expect(page).toHaveURL(/\/yonetim\/seri-numaralari$/);
  await expect(page.getByRole("heading", { level: 1, name: "Seri Numaraları" })).toBeVisible();
  await expect(page.locator("main, body").first()).toContainText(/\d+ seri numarası · 1 eşleşmeyen/);
  await expect(page.locator("body")).toContainText("Kayıtlar SAP satış kayıtlarından okunur; bu ekrandan değiştirilmez.");
  await expect(rows(page)).toHaveCount(50);
  // Salt okunur: hicbir islem dugmesi yok.
  for (const name of ["Seri no ekle", "Eşleşmeleri yenile", "Dosya yükle"]) await expect(page.getByRole("button", { name })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /düzenle$|sil$/ })).toHaveCount(0);
  await expect(page.locator('input[type="file"]')).toHaveCount(0);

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
  // Alicisi Bayiler'de kayitli olmayan bayi: SAP'taki adiyla gorunur.
  await page.getByLabel("Seri numaralarında ara").fill("ZW-2026-900010");
  await expect(row(page, "ZW-2026-900010")).toContainText("Örnek Ticaret A.Ş.");
  expect(problems).toEqual([]);
});

test("Bayiler: VKN girilir, yanlış numara kaydedilmez", async ({ page }) => {
  await page.goto("/yonetim/bayiler");
  const dialog = page.getByRole("dialog");
  await page.locator("tr", { hasText: "Başak Hırdavat" }).getByRole("button", { name: "Düzenle" }).click();
  const vkn = field(dialog, "Vergi Kimlik No (VKN)");
  await expect(vkn).toHaveValue("3900000015");
  // Kisa numara ve bir hanesi yanlis numara (saglama tutmaz; kod incelemesi 4.1) kaydedilmez.
  for (const wrong of ["12345", "3900000994"]) {
    await vkn.fill(wrong);
    await dialog.getByRole("button", { name: "Kaydet" }).click();
    await expect(dialog).toContainText(DEALER_TAX_NUMBER_INVALID);
  }
  await vkn.fill("3900000993");
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toBeHidden();
  await expect.poll(async () => (await readDb(page)).dealers.find((d) => d.name === "Başak Hırdavat")?.taxNumber).toBe("3900000993");
});

test("bayi ya da ürün silinince seri numarası kalır, bağı boşalır; ürünü silinen kayıt eşleşmeyen olur", async ({ page }) => {
  page.on("dialog", (dialog) => void dialog.accept());
  await page.goto("/yonetim/seri-numaralari");
  const before = await readDb(page);
  const ofDealer = before.machineSerials.filter((m) => m.dealerId === "d-ege-kaynak").map((m) => m.serialNumber);
  const ofProduct = before.machineSerials.filter((m) => m.productId === PLAIN_EQUIPMENT.id).map((m) => m.serialNumber);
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
  await expect.poll(async () => (await readDb(page)).products.some((x) => x.id === PLAIN_EQUIPMENT.id)).toBe(false);
  serials = (await readDb(page)).machineSerials;
  expect(serials).toHaveLength(before.machineSerials.length);
  expect(serials.filter((m) => ofProduct.includes(m.serialNumber)).every((m) => !m.productId && !m.variantId)).toBe(true);

  await page.goto("/yonetim/seri-numaralari?ara=ZW-2026-900005");
  await expect(row(page, "ZW-2026-900005")).toContainText("Ürün eşleşmedi");
  await expect(page.locator("body")).toContainText(`${1 + ofProduct.length} eşleşmeyen`);
});
