import { withLuhn } from "../unit/ornek";
import { MAX_OPEN_TRANSFERS, salePriceExVat } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { fill, priceWithVat, round2 } from "@zenweld/utils";
import { SESSION, changeDb, expect, readDb, setWarehouseStock, test } from "./yardimci";
import { PLAIN_EQUIPMENT } from "../ornek-veri";

/**
 * SEPET VE ODEME (docs/IS-KURALLARI.md › 3–5, KABUL-KONTROL-LISTESI › 7–8)
 *
 * Kart numarasi README'deki test karti degildir; test kendi gecerli
 * numarasini uretir. Ilk 6 hanenin rakam toplami 8'in kati: demoda kart
 * programi Bonus secilir (taksitli POS).
 */
const card = withLuhn("440000000000123");
const expiry = `12/${String((new Date().getFullYear() + 2) % 100).padStart(2, "0")}`;
/** Algoritmaya uyan, kimseye ait olmayan deneme T.C. kimlik numarasi. */
const TEST_TC = "10000000146";

test.describe("üye", () => {
  test.use({ storageState: SESSION.member });

  // Odeme akisini dener; urunun icerigi ve fiyati onemli degil (seceneksiz bir ekipman).
  test("ürün kartla satın alınır", async ({ page, problems }) => {
    await page.goto(`/urun/${PLAIN_EQUIPMENT.slug}`);
    const main = page.locator("main");
    await expect(main).toContainText(PLAIN_EQUIPMENT.sku);
    await page.getByRole("button", { name: "Sepete Ekle" }).first().click();

    await page.goto("/sepet");
    await expect(main).toContainText(PLAIN_EQUIPMENT.sku);

    await page.goto("/odeme");
    // Bireysel uyede fatura her zaman T.C. kimlik no ister. Kutu sayfa
    // cizildikten sonra gelir; "varsa doldur" yazilinca bazen erken bakilip
    // doldurulmuyor, odeme uyariyla duruyordu. fill kutuyu bekler.
    await page.locator("input[maxlength='11']").first().fill(TEST_TC);
    await page.fill("input[autocomplete=cc-name]", "Deneme Kişi");
    await page.fill("input[autocomplete=cc-number]", card);
    await page.fill("input[autocomplete=cc-exp]", expiry);
    await page.fill("input[autocomplete=cc-csc]", "123");
    await expect(main).toContainText("Kart programı");
    await page.locator('label:has-text("okudum ve kabul ediyorum") input[type=checkbox]').check();
    await page.locator("button:has-text('Öde')").last().click();

    await expect(page).toHaveURL(/\/hesabim\/siparislerim\/SIP-\d{4}-\d{5}/, { timeout: 15_000 });
    await expect(main).toContainText("Hazırlanıyor");

    // Tutar: urunun KDV dahil satis fiyati (kampanya dahil, kurusuyla; K-180) + kargo (esigin altindaysa); tek cekim.
    const code = decodeURIComponent(new URL(page.url()).pathname.split("/").pop()!);
    const db = await readDb(page);
    const order = db.orders.find((o) => o.code === code);
    const product = db.products.find((p) => p.slug === PLAIN_EQUIPMENT.slug);
    if (!order || !product) throw new Error(`Sipariş (${code}) ya da ürün bulunamadı.`);
    const price = priceWithVat(salePriceExVat(product, new Date()), product.vatRate);
    const { freeShippingThreshold, shippingFee } = db.settings.shop;
    const shipping = price >= freeShippingThreshold ? 0 : shippingFee;
    expect({ subtotal: order.subtotal, shipping: order.shipping, installmentFee: order.installmentFee, total: order.total }).toEqual({
      subtotal: price,
      shipping,
      installmentFee: 0,
      total: price + shipping,
    });
    expect(problems).toEqual([]);
  });

  test("taksitle ödeme: 6 taksitte vade farkı (Bonus %4,5) toplama eklenir ve siparişe yazılır (ek not 11.5)", async ({ page, problems }) => {
    await page.goto(`/urun/${PLAIN_EQUIPMENT.slug}`);
    await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
    await page.goto("/odeme");
    await page.locator("input[maxlength='11']").first().fill(TEST_TC);
    await page.fill("input[autocomplete=cc-name]", "Deneme Kişi");
    await page.fill("input[autocomplete=cc-number]", card);
    await page.fill("input[autocomplete=cc-exp]", expiry);
    await page.fill("input[autocomplete=cc-csc]", "123");
    await page.locator("label", { hasText: "6 Taksit" }).locator("input[type=radio]").check();
    const main = page.locator("main");
    await expect(main).toContainText("Vade farkı");
    await page.locator('label:has-text("okudum ve kabul ediyorum") input[type=checkbox]').check();
    await page.locator("button:has-text('Öde')").last().click();
    await expect(page).toHaveURL(/\/hesabim\/siparislerim\/SIP-\d{4}-\d{5}/, { timeout: 15_000 });

    const code = decodeURIComponent(new URL(page.url()).pathname.split("/").pop()!);
    const db = await readDb(page);
    const order = db.orders.find((o) => o.code === code)!;
    const goods = round2(order.subtotal - (order.coupon?.discount ?? 0) + order.shipping);
    // Vade farki kurusuyla (K-180).
    const fee = round2((goods * 4.5) / 100);
    expect([order.payment.method, order.payment.installments, order.installmentFee, order.total]).toEqual(["card", 6, fee, round2(goods + fee)]);
    expect(fee).toBeGreaterThan(0);
    expect(problems).toEqual([]);
  });

  test("havale/EFT ile sipariş: ödeme bekleniyor, son ödeme günü ayardaki gün sayısı kadar sonra (demo; ek not 11.5)", async ({ page, problems }) => {
    await page.goto(`/urun/${PLAIN_EQUIPMENT.slug}`);
    await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
    await page.goto("/odeme");
    await page.locator("input[maxlength='11']").first().fill(TEST_TC);
    await page.getByText("Havale / EFT", { exact: true }).click();
    await page.locator('label:has-text("okudum ve kabul ediyorum") input[type=checkbox]').check();
    await page.getByRole("button", { name: "Siparişi Tamamla" }).click();
    await expect(page).toHaveURL(/\/hesabim\/siparislerim\/SIP-\d{4}-\d{5}/, { timeout: 15_000 });

    const code = decodeURIComponent(new URL(page.url()).pathname.split("/").pop()!);
    const db = await readDb(page);
    const order = db.orders.find((o) => o.code === code)!;
    expect([order.status, order.payment.method, order.installmentFee, order.payment.cardLast4]).toEqual(["awaiting_payment", "transfer", 0, undefined]);
    const days = (new Date(order.payment.dueAt!).getTime() - new Date(order.createdAt).getTime()) / 86_400_000;
    expect(Math.round(days)).toBe(db.settings.shop.transferDueDays);
    expect(problems).toEqual([]);
  });

  test("havale: ödemesi beklenen 2 havale siparişi varken üçüncüsü verilmez, uyarı çıkar; aynı sepet kartla verilir (K-179)", async ({ page, problems }) => {
    await page.goto(`/urun/${PLAIN_EQUIPMENT.slug}`);
    await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
    await page.goto("/odeme");
    // Uyenin (demo bireysel uye) odemesi beklenen, suresi dolmamis iki havale siparisi.
    const due = new Date(Date.now() + 2 * 86_400_000).toISOString();
    await changeDb(page, (db) => {
      const mine = db.orders.find((o) => o.userId === "u-bireysel")!;
      for (const n of [1, 2]) {
        db.orders.push({ ...mine, id: `o-e2e-havale-${n}`, code: `SIP-2026-9999${n}`, status: "awaiting_payment", payment: { method: "transfer", dueAt: due } });
      }
    });
    const before = (await readDb(page)).orders.length;
    await page.locator("input[maxlength='11']").first().fill(TEST_TC);
    await page.getByText("Havale / EFT", { exact: true }).click();
    await page.locator('label:has-text("okudum ve kabul ediyorum") input[type=checkbox]').check();
    await page.getByRole("button", { name: "Siparişi Tamamla" }).click();
    await expect(page.locator("main")).toContainText(fill(tr.checkout.transferLimit, { count: MAX_OPEN_TRANSFERS }));
    await expect(page).toHaveURL(/\/odeme$/);
    expect((await readDb(page)).orders.length).toBe(before);

    await page.getByText(tr.checkout.card, { exact: true }).click();
    await page.fill("input[autocomplete=cc-name]", "Deneme Kişi");
    await page.fill("input[autocomplete=cc-number]", card);
    await page.fill("input[autocomplete=cc-exp]", expiry);
    await page.fill("input[autocomplete=cc-csc]", "123");
    await page.locator("button:has-text('Öde')").last().click();
    await expect(page).toHaveURL(/\/hesabim\/siparislerim\/SIP-\d{4}-\d{5}/, { timeout: 15_000 });
    expect((await readDb(page)).orders.length).toBe(before + 1);
    expect(problems).toEqual([]);
  });

  test("3D Secure beklenirken Sepete dön'e basılırsa sipariş verilmez, sepet boşalmaz (kod incelemesi 8.6)", async ({ page }) => {
    await page.goto(`/urun/${PLAIN_EQUIPMENT.slug}`);
    await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
    await page.goto("/odeme");
    const before = (await readDb(page)).orders.length;
    await page.locator("input[maxlength='11']").first().fill(TEST_TC);
    await page.fill("input[autocomplete=cc-name]", "Deneme Kişi");
    await page.fill("input[autocomplete=cc-number]", card);
    await page.fill("input[autocomplete=cc-exp]", expiry);
    await page.fill("input[autocomplete=cc-csc]", "123");
    await page.locator('label:has-text("okudum ve kabul ediyorum") input[type=checkbox]').check();
    await page.locator("button:has-text('Öde')").last().click();
    await expect(page.getByRole("button", { name: "3D Secure doğrulanıyor…" })).toBeVisible();
    await page.getByRole("link", { name: /Sepete dön/ }).click();
    await expect(page).toHaveURL(/\/sepet$/);
    // Bekleme (1,5 sn) biter; sayfa yerinde kalir, siparis yazilmaz.
    await page.waitForTimeout(2_500);
    await expect(page).toHaveURL(/\/sepet$/);
    expect((await readDb(page)).orders.length).toBe(before);
    await expect(page.locator("main")).toContainText(PLAIN_EQUIPMENT.sku);
  });
});

test("sepette adet 1 ile 99 arasında tutulur", async ({ page, problems }) => {
  await page.goto(`/urun/${PLAIN_EQUIPMENT.slug}`);
  // Stok bol: siniri stok degil 99 koyar (stok siniri: stok.spec.ts, K-181).
  const sku = (await readDb(page)).products.find((p) => p.slug === PLAIN_EQUIPMENT.slug)!.sku;
  await setWarehouseStock(page, { [sku]: 500 });
  await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
  await page.goto("/sepet");
  const quantity = page.getByLabel("Adet").first();
  await quantity.fill("150");
  await expect(quantity).toHaveValue("99");
  await expect(page.getByRole("button", { name: "Artır" }).first()).toBeDisabled();
  await page.getByRole("button", { name: "Azalt" }).first().click();
  await expect(quantity).toHaveValue("98");
  expect(problems).toEqual([]);
});

test("sepet başka sekmedeki değişikliği alır; iki sekmenin değişikliği birbirini ezmez (ek not 7.14)", async ({ page, context, problems }) => {
  await page.goto(`/urun/${PLAIN_EQUIPMENT.slug}`);
  await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
  const badge = page.getByRole("link", { name: "Sepetim" });
  await expect(badge).toHaveText("1");

  // Ikinci sekme sepeti depodan okur; orada artirilan adet ilk sekmeye de gelir.
  const other = await context.newPage();
  await other.goto("/sepet");
  const quantity = other.getByLabel("Adet").first();
  await expect(quantity).toHaveValue("1");
  await other.getByRole("button", { name: "Artır" }).first().click();
  await expect(quantity).toHaveValue("2");
  await expect(badge).toHaveText("2");

  // Ilk sekmedeki ekleme guncel sepete yapilir: ikinci sekmenin artirdigi adet kaybolmaz.
  await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
  await expect(badge).toHaveText("3");
  await expect(quantity).toHaveValue("3");
  await other.close();
  expect(problems).toEqual([]);
});
