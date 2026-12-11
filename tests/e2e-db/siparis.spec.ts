import type { Page } from "@playwright/test";
import { tr } from "@zenweld/i18n";
import { fill, formatPrice } from "@zenweld/utils";
import { sapItemCode } from "@zenweld/data";
import { withLuhn } from "../unit/ornek";
import { newEmail } from "../e2e/yardimci";
import { catalog, closeDatabase, expect, expectedOffer, loginViaForm, newVisitor, plainProductInStock, refreshSite, registerMember, sql, test } from "./yardimci";

/**
 * SIPARISLER SUNUCUDA (Asama 5.2; KARARLAR K-97, IS-KURALLARI › Sipariş)
 *
 * Veritabani modunda siparisi sunucu kaydeder: tutar, stok ve kupon
 * sunucuda yeniden hesaplanir; Siparislerim sunucudan okunur; odeme suresi
 * dolan havale okunurken iptal edilir; iade talebi sunucuda acilir.
 */
test.afterAll(closeDatabase);

const PASSWORD = "uzun-sifre-1";

async function addToCart(page: Page, slug: string) {
  await page.goto(`/urun/${slug}`);
  await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("zenweld.cart.v1") ?? "[]")).not.toBe("[]");
}

/** Odeme formu: yeni adres, bireysel fatura, sozlesme onayi; kartta kart bilgileri. */
async function fillCheckout(page: Page, method: "card" | "transfer") {
  await page.goto("/odeme");
  await expect(page.locator("input[autocomplete=name]").first()).toBeVisible();
  // Teslimat adresi alanlari: Ad Soyad, Telefon, Il, Ilce, Acik adres.
  const address = page.locator("input[autocomplete=name]").first().locator("xpath=ancestor::div[.//textarea][1]");
  const inputs = address.locator("input");
  await inputs.nth(0).fill("Deneme Üye");
  await inputs.nth(1).fill("05551112233");
  await inputs.nth(2).fill("Konya");
  await inputs.nth(3).fill("Selçuklu");
  await address.locator("textarea").fill("Örnek Cad. No:1");
  await page.locator("input[maxlength='11']").first().fill("10000000146");
  if (method === "card") {
    await page.fill("input[autocomplete=cc-name]", "Deneme Üye");
    await page.fill("input[autocomplete=cc-number]", CARD);
    await page.fill("input[autocomplete=cc-exp]", `12/${String((new Date().getFullYear() + 2) % 100).padStart(2, "0")}`);
    await page.fill("input[autocomplete=cc-csc]", "123");
  } else {
    await page.getByText("Havale / EFT", { exact: true }).click();
  }
  await page.locator('label:has-text("okudum ve kabul ediyorum") input[type=checkbox]').check();
}

const pay = (page: Page, method: "card" | "transfer") =>
  page.locator(method === "card" ? "button:has-text('Öde')" : "button:has-text('Siparişi Tamamla')").last().click();

const CARD = withLuhn("440000000000123");

/** Magaza ayarlarindaki kargo kurali (veritabanindan). */
async function shippingFor(goods: number): Promise<number> {
  const [{ value }] = await sql<{ value: { freeShippingThreshold: number; shippingFee: number } }>(
    "SELECT value FROM settings WHERE key = 'shop'",
  );
  return goods >= value.freeShippingThreshold ? 0 : value.shippingFee;
}

const orderOf = async (code: string) =>
  (
    await sql<{ status: string; total: number; coupon_code: string | null; card_last4: string | null; email: string }>(
      "SELECT status, total::float AS total, coupon_code, card_last4, email FROM orders WHERE code = $1",
      [code],
    )
  )[0];

test("kartla sipariş sunucuda; sepette kupon sunucuda denetlenir; başka cihazda görünür; iade talebi", async ({ page, browser, problems }) => {
  const { product, offer } = await plainProductInStock();
  const email = newEmail("siparis");
  await registerMember(page.request, email, PASSWORD);
  await sql("INSERT INTO coupons (id, code, discount_type, discount_value) VALUES ('e2e-kupon', 'E2E100', 'amount', 100) ON CONFLICT DO NOTHING");

  await addToCart(page, product.slug);
  await page.goto("/sepet");
  await page.fill("#coupon-code", "yok-boyle-kod");
  await page.getByRole("button", { name: "Uygula" }).click();
  await expect(page.locator("main")).toContainText("Bu kupon kodu geçerli değil.");
  await page.fill("#coupon-code", "e2e100");
  await page.getByRole("button", { name: "Uygula" }).click();
  await expect(page.getByTestId("coupon-applied")).toContainText("E2E100 kuponu uygulandı.");

  await fillCheckout(page, "card");
  await pay(page, "card");
  await expect(page).toHaveURL(/\/hesabim\/siparislerim\/SIP-\d{4}-\d{5}\?yeni=1/, { timeout: 15_000 });
  const code = decodeURIComponent(new URL(page.url()).pathname.split("/").pop()!);
  await expect(page.locator("main")).toContainText(code);
  await expect(page.locator("main")).toContainText("Hazırlanıyor");

  expect(await orderOf(code)).toEqual({
    status: "preparing",
    total: offer.price - 100 + (await shippingFor(offer.price - 100)),
    coupon_code: "E2E100",
    card_last4: CARD.slice(-4),
    email,
  });
  // Kart numarasinin tamami hicbir yere yazilmaz; yeni adres adreslere kaydedildi.
  expect((await sql("SELECT 1 FROM addresses a JOIN users u ON u.id = a.user_id WHERE u.email = $1", [email])).length).toBe(1);
  expect((await sql("SELECT 1 FROM coupon_redemptions WHERE coupon_code = 'E2E100' AND released_at IS NULL")).length).toBeGreaterThan(0);

  // Baska cihaz: Siparislerim sunucudan.
  const other = await newVisitor(browser);
  try {
    const second = await other.newPage();
    await loginViaForm(second, email, PASSWORD);
    await expect(second).toHaveURL(/\/hesabim/);
    await second.goto("/hesabim/siparislerim");
    await expect(second.locator("main")).toContainText(code);
  } finally {
    await other.close();
  }

  // Teslim edildi (panel Asama 5.5'e kadar tarayicida; burada veritabanindan).
  await sql("UPDATE orders SET status = 'delivered' WHERE code = $1", [code]);
  await sql("INSERT INTO order_status_history (order_id, seq, status, at) SELECT id, 1, 'delivered', now() FROM orders WHERE code = $1", [code]);
  await page.goto(`/hesabim/siparislerim/${code}`);
  await page.getByRole("button", { name: "İade Talebi Oluştur" }).click();
  await page.getByLabel(/İade adedi/).first().selectOption("1");
  await page.getByRole("button", { name: "Talebi Gönder" }).click();
  await expect(page.locator("main")).toContainText(/İade talebiniz alındı\. Talep numaranız IAD-\d{4}-\d{4}/);
  expect(
    await sql("SELECT status, reason FROM return_requests WHERE order_code = $1", [code]),
  ).toEqual([{ status: "new", reason: "changed_mind" }]);
  await expect(page.getByRole("button", { name: "İade Talebi Oluştur" })).toHaveCount(0);

  // Panelin ic notlari uyenin yanitinda yok.
  await sql("UPDATE orders SET admin_note = 'Sipariş iç notu e2e' WHERE code = $1", [code]);
  await sql("UPDATE return_requests SET admin_note = 'İade iç notu e2e' WHERE order_code = $1", [code]);
  const answer = await (await page.request.get("/api/siparis/liste")).text();
  expect(answer).toContain(code);
  for (const hidden of ["adminNote", "Sipariş iç notu e2e", "İade iç notu e2e"]) expect(answer).not.toContain(hidden);
  expect(problems).toEqual([]);
});

test("kupon sunucuda denetlenemezse “geçersiz” denmez; birkaç saniye sonra yeniden sorulur ve uygulanır (kod incelemesi 1.6)", async ({ page }) => {
  const { product } = await plainProductInStock();
  await sql("INSERT INTO coupons (id, code, discount_type, discount_value) VALUES ('e2e-kupon', 'E2E100', 'amount', 100) ON CONFLICT DO NOTHING");
  await addToCart(page, product.slug);
  let failing = true;
  await page.route("**/api/siparis/kupon", (route) => (failing ? route.fulfill({ status: 500, body: "{}" }) : route.continue()));
  const main = page.locator("main");

  // Uygula'ya basildiginda sunucu cevap veremiyor: kupon saklanir, yeniden sorulur.
  await page.goto("/sepet");
  await page.fill("#coupon-code", "e2e100");
  await page.getByRole("button", { name: "Uygula" }).click();
  await expect(main).toContainText("Kupon şu an doğrulanamadı");
  await expect(main).not.toContainText("Bu kupon kodu geçerli değil.");
  failing = false;
  await expect(page.getByTestId("coupon-applied")).toContainText("E2E100 kuponu uygulandı.", { timeout: 15_000 });

  // Sayfa yenilenirken de: sepetteki kupon dogrulanamazsa gecersiz sayilmaz.
  failing = true;
  await page.reload();
  await expect(main).toContainText("Kupon şu an doğrulanamadı");
  failing = false;
  await expect(page.getByTestId("coupon-applied")).toContainText("E2E100 kuponu uygulandı.", { timeout: 15_000 });
});

test("Siparişlerim okunamazsa “sipariş yok” denmez; hata ve Tekrar Dene gösterilir (kod incelemesi 1.8)", async ({ page }) => {
  // registerMember sayfanin cerez kavanozuyla oturum acar.
  await registerMember(page.request, newEmail("liste-hata"), PASSWORD);
  let failing = true;
  await page.route("**/api/siparis/liste", (route) => (failing ? route.fulfill({ status: 500, body: "{}" }) : route.continue()));
  await page.goto("/hesabim/siparislerim");
  const main = page.locator("main");
  await expect(main).toContainText("Siparişleriniz şu an okunamadı.");
  await expect(main).not.toContainText("Henüz siparişiniz yok.");
  failing = false;
  await main.getByRole("button", { name: "Tekrar Dene" }).click();
  await expect(main).toContainText("Henüz siparişiniz yok.");
});

test("3D Secure beklenirken Sepete dön'e basılırsa sunucuya sipariş gitmez, sepet kalır (kod incelemesi 8.6)", async ({ page }) => {
  const { product } = await plainProductInStock();
  const email = newEmail("3ds-geri");
  await registerMember(page.request, email, PASSWORD);
  let orderRequests = 0;
  await page.route("**/api/siparis/ver", (route) => {
    orderRequests += 1;
    return route.continue();
  });
  await addToCart(page, product.slug);
  await fillCheckout(page, "card");
  await pay(page, "card");
  await expect(page.getByRole("button", { name: "3D Secure doğrulanıyor…" })).toBeVisible();
  await page.getByRole("link", { name: /Sepete dön/ }).click();
  await expect(page).toHaveURL(/\/sepet$/);
  // Bekleme (1,5 sn) biter; istek gitmez, sayfa sepette kalir.
  await page.waitForTimeout(2_500);
  await expect(page).toHaveURL(/\/sepet$/);
  expect(orderRequests).toBe(0);
  expect((await sql<{ n: number }>("SELECT count(*)::int AS n FROM orders WHERE email = $1", [email]))[0].n).toBe(0);
  await expect(page.locator("main")).toContainText(product.name);
});

test("fiyat değiştiyse sipariş alınmaz ve yeni tutar söylenir", async ({ page }) => {
  const { product, offer } = await plainProductInStock();
  const email = newEmail("fiyat");
  await registerMember(page.request, email, PASSWORD);
  await addToCart(page, product.slug);
  await fillCheckout(page, "transfer");
  // Musteri sayfayi actiktan sonra fiyat degisti (sayfa eski fiyati gosteriyor).
  await sql("UPDATE products SET price_ex_vat = price_ex_vat + 100 WHERE id = $1", [product.id]);
  try {
    await pay(page, "transfer");
    // Yeni fiyat sitenin kurallariyla (kampanya dahil) veritabanindan hesaplanir.
    const fresh = await catalog();
    const newPrice = expectedOffer(fresh.products.find((p) => p.id === product.id)!, fresh.warehouseStock).price;
    expect(newPrice).not.toBe(offer.price);
    const total = newPrice + (await shippingFor(newPrice));
    await expect(page.locator("main")).toContainText(`Fiyatlar güncellendi; ödenecek tutar artık ${formatPrice(total)}.`);
    await expect(page).toHaveURL(/\/odeme$/);
    expect((await sql("SELECT 1 FROM orders o JOIN users u ON u.id = o.user_id WHERE u.email = $1", [email])).length).toBe(0);
  } finally {
    await sql("UPDATE products SET price_ex_vat = price_ex_vat - 100 WHERE id = $1", [product.id]);
  }
});

/**
 * Panelde fiyat degisince (kod incelemesi 8.1): sayfanin katalogu uyaridan
 * sonra sunucudan yeniden alinir, ozet yeni tutari gosterir; yeniden
 * basinca siparis yeni tutarla gecer. Yuzdelik kupon da yeni fiyatla
 * yeniden hesaplanir. Formdaki bilgiler korunur.
 */
test("fiyat panelde değişince sayfa yeni tutarı gösterir; yeniden basınca sipariş geçer", async ({ page }) => {
  const { product } = await plainProductInStock();
  const email = newEmail("fiyat-yenile");
  await registerMember(page.request, email, PASSWORD);
  await sql(
    "INSERT INTO coupons (id, code, discount_type, discount_value) VALUES ('e2e-kupon-yuzde', 'E2EYUZDE10', 'percent', 10) ON CONFLICT DO NOTHING",
  );
  await addToCart(page, product.slug);
  await page.goto("/sepet");
  await page.fill("#coupon-code", "e2eyuzde10");
  await page.getByRole("button", { name: "Uygula" }).click();
  await expect(page.getByTestId("coupon-applied")).toContainText("E2EYUZDE10 kuponu uygulandı.");
  await fillCheckout(page, "transfer");
  // Ozetin tutar satirlari (uyari mesaji da yeni tutari yazdigi icin onun disinda).
  const summary = page.locator("main aside dl");
  const before = (await summary.textContent()) ?? "";
  // Panel kaydi gibi: fiyat degisir, site onbellegi yenilenir.
  await sql("UPDATE products SET price_ex_vat = price_ex_vat + 100 WHERE id = $1", [product.id]);
  await refreshSite(page.request, ["katalog"]);
  try {
    await pay(page, "transfer");
    const notice = page.locator("main").getByText(/Fiyatlar güncellendi; ödenecek tutar artık/);
    await expect(notice).toBeVisible();
    const amount = /artık (.+?)\. Sepetinizi/.exec((await notice.textContent()) ?? "")?.[1] ?? "";
    expect(before).not.toContain(amount);
    // Ozet sunucunun soyledigi yeni tutari gosterir; kupon yeni fiyatla hesaplandi.
    await expect(summary).toContainText(amount);
    await expect(page.locator("button:has-text('Siparişi Tamamla')").last()).toBeEnabled();
    await pay(page, "transfer");
    await expect(page).toHaveURL(/\/hesabim\/siparislerim\/SIP-\d{4}-\d{5}\?yeni=1/, { timeout: 15_000 });
    const code = decodeURIComponent(new URL(page.url()).pathname.split("/").pop()!);
    const order = await orderOf(code);
    expect(formatPrice(order.total)).toBe(amount);
    expect(order.coupon_code).toBe("E2EYUZDE10");
  } finally {
    await sql("UPDATE products SET price_ex_vat = price_ex_vat - 100 WHERE id = $1", [product.id]);
    await refreshSite(page.request, ["katalog"]);
  }
});

test("havale: ödemesi beklenen 2 havale siparişi varken üçüncüsü alınmaz, uyarı çıkar; aynı sepet kartla alınır (K-179)", async ({ page }) => {
  const { product } = await plainProductInStock();
  const email = newEmail("havale-siniri");
  await registerMember(page.request, email, PASSWORD);
  const [{ id }] = await sql<{ id: string }>("SELECT id FROM users WHERE email = $1", [email]);
  // Uyenin odemesi beklenen, suresi dolmamis iki havale siparisi.
  const codes = [1, 2].map((n) => `SIP-E2E-${Date.now()}-${n}`);
  for (const code of codes) {
    await sql(
      `INSERT INTO orders (id, code, user_id, status, customer_name, email, phone, shipping_address, invoice,
                           subtotal, vat, shipping, total, payment_method, due_at, terms_accepted_at)
       VALUES ($1, $1, $2, 'awaiting_payment', 'Deneme Üye', $3, '05551112233', '{}', '{}', 0, 0, 0, 100, 'transfer', now() + interval '2 days', now())`,
      [code, id, email],
    );
  }
  try {
    await addToCart(page, product.slug);
    await fillCheckout(page, "transfer");
    await pay(page, "transfer");
    await expect(page.locator("main")).toContainText(fill(tr.checkout.transferLimit, { count: 2 }));
    await expect(page).toHaveURL(/\/odeme$/);
    expect((await sql("SELECT 1 FROM orders WHERE user_id = $1", [id])).length).toBe(2);

    await fillCheckout(page, "card");
    await pay(page, "card");
    await expect(page).toHaveURL(/\/hesabim\/siparislerim\/SIP-\d{4}-\d{5}\?yeni=1/, { timeout: 15_000 });
    expect((await sql("SELECT 1 FROM orders WHERE user_id = $1", [id])).length).toBe(3);
  } finally {
    await sql("DELETE FROM orders WHERE code = ANY($1)", [codes]);
  }
});

test("adet depo stoğuyla sınırlı (K-181): stokta 3 varken en çok 3 eklenir; stok sonradan azalırsa sunucu siparişi almaz", async ({ page }) => {
  const { product } = await plainProductInStock();
  const code = sapItemCode(product.sku);
  const [{ quantity }] = await sql<{ quantity: number }>("SELECT quantity FROM warehouse_stock WHERE sap_item_code = $1", [code]);
  const email = newEmail("stok-siniri");
  await registerMember(page.request, email, PASSWORD);
  try {
    await sql("UPDATE warehouse_stock SET quantity = 3 WHERE sap_item_code = $1", [code]);
    await refreshSite(page.request, ["depo-stogu"]);
    await page.goto(`/urun/${product.slug}`);
    const main = page.locator("main");
    const amount = main.getByLabel("Adet").first();
    await amount.fill("5");
    await expect(amount).toHaveValue("3");
    await expect(main).toContainText(fill(tr.cart.stockLimit, { count: 3 }));
    await main.getByRole("button", { name: "Sepete Ekle" }).first().click();
    await expect(main).toContainText("Sepete eklendi");
    await expect
      .poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem("zenweld.cart.v1") ?? "[]") as { quantity: number }[])[0]?.quantity))
      .toBe(3);

    // Sayfa 3 adedi gosterirken depoda 2 kalir: siparisi sunucu almaz.
    await fillCheckout(page, "transfer");
    await sql("UPDATE warehouse_stock SET quantity = 2 WHERE sap_item_code = $1", [code]);
    await pay(page, "transfer");
    await expect(main).toContainText(tr.cart.stockLimitBlock);
    await expect(page).toHaveURL(/\/odeme$/);
    expect((await sql("SELECT 1 FROM orders o JOIN users u ON u.id = o.user_id WHERE u.email = $1", [email])).length).toBe(0);
  } finally {
    await sql("UPDATE warehouse_stock SET quantity = $2 WHERE sap_item_code = $1", [code, quantity]);
    await refreshSite(page.request, ["depo-stogu"]);
  }
});

test("havale: ödeme süresi dolunca Siparişlerim açılırken iptal edilir", async ({ page }) => {
  const { product } = await plainProductInStock();
  const email = newEmail("havale");
  await registerMember(page.request, email, PASSWORD);
  await addToCart(page, product.slug);
  await fillCheckout(page, "transfer");
  await pay(page, "transfer");
  await expect(page).toHaveURL(/\/hesabim\/siparislerim\/SIP-/, { timeout: 15_000 });
  await expect(page.locator("main")).toContainText("Ödeme Bekleniyor");
  const code = decodeURIComponent(new URL(page.url()).pathname.split("/").pop()!);

  await sql("UPDATE orders SET due_at = now() - interval '2 days' WHERE code = $1", [code]);
  await page.goto("/hesabim/siparislerim");
  await expect(page.locator("main")).toContainText("İptal Edildi");
  expect((await orderOf(code)).status).toBe("cancelled");
  expect(await sql("SELECT note FROM order_status_history h JOIN orders o ON o.id = h.order_id WHERE o.code = $1 AND h.status = 'cancelled'", [code])).toEqual([
    { note: "Ödeme süresi doldu" },
  ]);
});
