import { SESSION, changeDb, expect, readDb, test } from "./yardimci";

/**
 * PANEL › SIPARIS DETAYI (demo modu; veritabani modundaki kargo ve teslim:
 * tests/e2e-db/panel-satis.spec.ts)
 */
test.use({ storageState: SESSION.admin });

test("iç not kaydedilince yazılmakta olan takip numarası silinmez (kod incelemesi 7.15)", async ({ page }) => {
  await page.goto("/yonetim");
  const order = (await readDb(page)).orders.find((o) => o.status === "preparing");
  expect(order).toBeTruthy();
  await page.goto(`/yonetim/siparisler/${order!.id}`);

  await page.getByLabel("Takip numarası").fill("TAKIP-YAZILIYOR");
  await page.getByPlaceholder("Yalnızca panelde görünür").fill("Müşteri aradı");
  await page.getByRole("button", { name: "Notu Kaydet" }).click();
  await expect(page.getByText("Kaydedildi", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Takip numarası")).toHaveValue("TAKIP-YAZILIYOR");

  // Kargoya verilince alanlar kayittan yeniden dolar.
  await page.getByRole("button", { name: "Kargoya Ver" }).click();
  await expect(page.getByRole("button", { name: "Teslim Edildi" })).toBeVisible();
  await expect(page.getByLabel("Takip numarası")).toHaveValue("TAKIP-YAZILIYOR");
  const saved = (await readDb(page)).orders.find((o) => o.id === order!.id);
  expect([saved?.status, saved?.shipment?.trackingNumber, saved?.adminNote]).toEqual(["shipped", "TAKIP-YAZILIYOR", "Müşteri aradı"]);
});

test("satırdaki kupon payı kuruşuyla yazılır (Not 3.7)", async ({ page }) => {
  await page.goto("/yonetim");
  const order = (await readDb(page)).orders.find((o) => o.items.length > 0);
  expect(order).toBeTruthy();
  await changeDb(page, (db) => {
    const target = db.orders.find((o) => o.id === order!.id)!;
    target.items[0]!.couponDiscount = 33.33;
  });
  await page.goto(`/yonetim/siparisler/${order!.id}`);
  await expect(page.getByText("Kupon payı −₺33,33")).toBeVisible();
});
