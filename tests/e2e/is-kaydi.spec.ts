import type { Page } from "@playwright/test";
import { isWorking, serialWarranty, turkeyDateKey, type ServiceRequest } from "@zenweld/data";
import { SESSION, expect, field, readDb, serviceAccount, test } from "./yardimci";

/**
 * IS KAYDI VE TUTARLAR (demo modu; teknik servis 5.1; KARARLAR K-135,
 * K-146, K-153)
 *
 * Merkez servis ustlendigi talepte teknisyeni, tespiti ve iscilik suresini
 * girer; garanti kararini verir; maliyet listesine iscilik, kurulum ve yol
 * ekler. "Garantili" yalnizca garantisi gecerli makinede ve kapsamdaki
 * nedenlerle secilir. Panelde Servis Kayitlari'nda salt okunur.
 * Veritabani modundaki hali: tests/e2e-db/is-kaydi.spec.ts.
 */
test.use({ storageState: SESSION.admin });

async function signInCenter(page: Page) {
  const { username, password } = serviceAccount("Merkez Servis");
  await page.goto("/teknik-servis/giris");
  await field(page, "Kullanıcı adı").fill(username);
  await field(page, "Şifre").fill(password);
  await page.getByRole("button", { name: "Giriş Yap" }).click();
  await expect(page).toHaveURL(/\/teknik-servis\/?$/);
}

/** Merkez servisin ustlendigi (bitmemis) ornek talep: garantisi gecerli ya da degil. */
async function centerRequest(page: Page, valid: boolean): Promise<ServiceRequest> {
  const db = await readDb(page);
  const today = turkeyDateKey(new Date());
  return db.serviceRequests.find((r) => r.serviceCenter && isWorking(r) && (serialWarranty(r.serialNumber, db.warranties, today).state === "valid") === valid)!;
}

test("garanti dışı iş: iş kaydı, işçilik, kurulum ve yol; müşteri öder; panelde salt okunur", async ({ page, problems }) => {
  await signInCenter(page);
  const request = await centerRequest(page, false);
  const db = await readDb(page);
  const installation = db.servicePrices.installations.find((p) => p.productId === request.productId);
  await page.goto(`/teknik-servis/talepler/${request.id}`);

  const work = page.locator("[data-is-kaydi]");
  // Garantisi gecerli olmayan makinede "Garantili" secilemez.
  await expect(work.getByLabel("Garantili")).toBeDisabled();
  await expect(work.locator("[data-garanti-engeli]")).toContainText("Makinenin garantisi geçerli değil");
  await work.getByLabel("Teknisyen").selectOption("Emre Şahin");
  await work.getByLabel("Tespit").fill("Güç kartında kısa devre");
  await work.getByLabel("Saat").fill("1");
  await work.getByLabel("Dakika").fill("75");
  await work.getByLabel("Garanti dışı").check();
  await work.getByRole("button", { name: "İş kaydını kaydet" }).click();
  await expect(work).toContainText("İşçilik süresi 0 ile 100 saat arasında olmalı.");
  await work.getByLabel("Dakika").fill("30");
  await work.getByRole("button", { name: "İş kaydını kaydet" }).click();
  await expect(work).toContainText("İş kaydı kaydedildi.");

  const charges = page.locator("[data-ucretler]");
  await charges.getByLabel("İşçilik işlemi").selectOption({ label: "Arıza tespiti · ₺750" });
  await charges.getByRole("button", { name: "İşçilik ekle" }).click();
  await expect(charges.locator('[data-ucret-satiri="Arıza tespiti"]')).toContainText("₺600");
  if (installation) {
    await charges.getByRole("button", { name: /Kurulum ücreti ekle/ }).click();
    await expect(charges.locator('[data-ucret-satiri="Kurulum"]')).toBeVisible();
    await expect(charges.getByRole("button", { name: /Kurulum ücreti ekle/ })).toBeDisabled();
  }
  await charges.getByLabel("Müşteriye mesafe (tek yön, km)").fill("0");
  await charges.getByRole("button", { name: "Yol ücreti ekle" }).click();
  await expect(charges).toContainText("Mesafe 0'dan büyük");
  await charges.getByLabel("Müşteriye mesafe (tek yön, km)").fill("35,5");
  await charges.getByRole("button", { name: "Yol ücreti ekle" }).click();
  await expect(charges.locator('[data-ucret-satiri="Yol ücreti"]')).toContainText("71 km");
  await expect(charges.locator("[data-yol-ucreti]")).toHaveCount(0);

  // Musteri: 750 + kurulum + 71 km × 15.
  const expected = 750 + (installation?.customerPrice ?? 0) + 71 * db.servicePrices.kmPrice;
  const summary = page.locator("[data-maliyet-ozeti]");
  await expect(summary).toHaveAttribute("data-maliyet-ozeti", "paid");
  await expect(summary.locator("[data-musteri-odeyecek]")).toHaveAttribute("data-musteri-odeyecek", String(expected));
  await expect(summary.locator("[data-zenweld-odeyecek]")).toHaveAttribute("data-zenweld-odeyecek", "0");

  const saved = (await readDb(page)).serviceRequests.find((r) => r.id === request.id)!;
  expect(saved.work).toEqual({ technician: "Emre Şahin", finding: "Güç kartında kısa devre", laborMinutes: 90, coverage: "paid" });
  expect(saved.charges?.map((l) => [l.kind, l.quantity])).toEqual([["operation", 1], ...(installation ? [["installation", 1]] : []), ["travel", 71]]);

  // Panel › Servis Kayitlari: salt okunur.
  await page.goto("/yonetim/servis-talepleri");
  await page.locator(`tr[data-servis-kaydi="${request.code}"]`).click();
  const detail = page.locator(`[data-servis-detay="${request.code}"]`);
  await expect(detail.locator("[data-is-kaydi]")).toContainText("Emre Şahin");
  await expect(detail.locator("[data-garanti-karari]")).toHaveText("Garanti dışı");
  await expect(detail.locator("[data-ucretler]").getByRole("button", { name: "Sil" })).toHaveCount(0);
  await expect(detail.locator("[data-ucret-ekle]")).toHaveCount(0);
  await expect(detail.locator("[data-musteri-odeyecek]")).toHaveAttribute("data-musteri-odeyecek", String(expected));
  expect(problems).toEqual([]);
});

test("garantili iş: kapsamdaki parçayla seçilir; kapsam dışı neden eklenmez; müşteri ödemez, Zenweld hakedişi öder", async ({ page, problems }) => {
  await signInCenter(page);
  const request = await centerRequest(page, true);
  await page.goto(`/teknik-servis/talepler/${request.id}`);

  // Kapsam disi nedenli parca varken "Garantili" secilemez.
  const list = page.locator("[data-maliyet-listesi]");
  const addPart = async (reason: string) => {
    // Secim kutusu ilk eklemeden sonra acik kalir.
    const open = list.getByRole("button", { name: "Şemadan parça ekle" });
    if (await open.isVisible()) await open.click();
    await list.locator('[data-sema-numara="1"]').click();
    const picked = list.locator('[data-secilen-parca="YP-0001"]');
    await picked.getByLabel("Değişim nedeni").selectOption(reason);
    await picked.getByRole("button", { name: "Maliyet listesine ekle" }).click();
  };
  await addPart("asinma");
  await expect(list.locator('[data-maliyet-satiri="YP-0001"]')).toBeVisible();
  const work = page.locator("[data-is-kaydi]");
  await expect(work.getByLabel("Garantili")).toBeDisabled();
  await expect(work.locator("[data-garanti-engeli]")).toContainText("Dijital panel (Normal aşınma (kullanım ömrü doldu)): garanti kapsamı dışında");
  await list.locator('[data-maliyet-satiri="YP-0001"]').getByRole("button", { name: "Sil" }).click();
  await expect(list).toContainText("Maliyet listesinde parça yok.");

  await addPart("uretim-hatasi");
  await expect(list.locator('[data-maliyet-satiri="YP-0001"]')).toBeVisible();
  await expect(work.getByLabel("Garantili")).toBeEnabled();
  await work.getByLabel("Garantili").check();
  await work.getByRole("button", { name: "İş kaydını kaydet" }).click();
  await expect(work).toContainText("İş kaydı kaydedildi.");

  // Garantili iste kapsam disi nedenle parca eklenmez.
  await addPart("darbe");
  await expect(list).toContainText("İş garantili seçili; bu neden garanti kapsamında değil.");

  const charges = page.locator("[data-ucretler]");
  await charges.getByLabel("İşçilik işlemi").selectOption({ label: "Kart değişimi işçiliği · ₺1.500" });
  await charges.getByRole("button", { name: "İşçilik ekle" }).click();
  await expect(charges.locator('[data-ucret-satiri="Kart değişimi işçiliği"]')).toBeVisible();
  const summary = page.locator("[data-maliyet-ozeti]");
  await expect(summary).toHaveAttribute("data-maliyet-ozeti", "warranty");
  await expect(summary.locator("[data-musteri-odeyecek]")).toHaveAttribute("data-musteri-odeyecek", "0");
  // Parca bedeli 1.000 + iscilik hakedisi 1.200 (K-149).
  await expect(summary.locator("[data-zenweld-odeyecek]")).toHaveAttribute("data-zenweld-odeyecek", "2200");
  await expect(summary).toContainText("parça yerine konmaz");
  expect(problems).toEqual([]);
});
