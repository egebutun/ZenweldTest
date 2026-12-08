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

test("havale bekleyen sipariş Ödeme Alındı ile hazırlanmaya geçer; iptal edilen siparişin kupon kullanımı geri sayılır (demo; ek not 11.5)", async ({ page }) => {
  await page.goto("/yonetim");
  const db = await readDb(page);
  const [transfer, couponed] = db.orders.filter((o) => o.status === "preparing");
  const coupon = db.coupons[0];
  if (!transfer || !couponed || !coupon) throw new Error("Örnek veride hazırlanan iki sipariş ya da kupon yok.");
  // Odeme suresi dolmamis havale siparisi ve kupon kullanimi acik bir siparis.
  await changeDb(page, (d) => {
    const t = d.orders.find((o) => o.id === transfer.id)!;
    t.status = "awaiting_payment";
    t.payment = { method: "transfer", dueAt: new Date(Date.now() + 2 * 86_400_000).toISOString() };
    const c = d.orders.find((o) => o.id === couponed.id)!;
    c.coupon = { couponId: coupon.id, code: coupon.code, discount: 100 };
    d.couponRedemptions.push({ id: "cr-e2e", couponId: coupon.id, couponCode: coupon.code, orderId: c.id, discountAmount: 100, createdAt: new Date().toISOString() });
  });

  await page.goto(`/yonetim/siparisler/${transfer.id}`);
  await page.getByRole("button", { name: "Ödeme Alındı" }).click();
  await expect(page.getByRole("button", { name: "Ödeme Alındı" })).toHaveCount(0);
  const paid = (await readDb(page)).orders.find((o) => o.id === transfer.id);
  expect([paid?.status, Boolean(paid?.payment.paidAt)]).toEqual(["preparing", true]);

  await page.goto(`/yonetim/siparisler/${couponed.id}`);
  await page.getByRole("button", { name: "Siparişi İptal Et" }).click();
  await page.getByLabel("İptal nedeni (müşteri görür)").fill("Stokta kalmadı");
  await page.getByRole("button", { name: "İptal Et", exact: true }).click();
  await expect(page.getByRole("button", { name: "Siparişi İptal Et" })).toHaveCount(0);
  const after = await readDb(page);
  const cancelled = after.orders.find((o) => o.id === couponed.id);
  expect([cancelled?.status, cancelled?.history.at(-1)?.note]).toEqual(["cancelled", "Stokta kalmadı"]);
  // Kupon kullanimi geri sayilir: siparisin kullanimi kapanir (sinirlarda sayilmaz).
  expect(after.couponRedemptions.find((r) => r.id === "cr-e2e")?.releasedAt).toBeTruthy();
});
