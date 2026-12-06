import { sapItemCode } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { formatPrice } from "@zenweld/utils";
import { demoAccount } from "../e2e/yardimci";
import { withLuhn } from "../unit/ornek";
import {
  catalog,
  closeDatabase,
  countInPayload,
  expect,
  expectedOffer,
  memberLogin,
  offerOnPage,
  plainProductInStock,
  refreshSite,
  sapStockRead,
  sql,
  test,
} from "./yardimci";

/**
 * VERITABANI MODU (DATA_SOURCE=database; KARARLAR K-88, Asama 3.7)
 *
 * Site test veritabanindan okurken: butun sayfalar acilir, fiyat ve stok
 * veritabaniyla ayni, degisiklik yenilemeden sonra hemen gorunur, SAP stok
 * okumasi sayfaya hemen yansir, agir veri yalnizca gereken sayfaya gider,
 * ornek veri tarayiciya gonderilmez (Asama 5.6), uye kartla satin alabilir.
 * Veriyi degistiren testler sonunda eski haline dondurur.
 */
test.describe.configure({ mode: "serial" });
test.afterAll(closeDatabase);

const ONLINE = "https://schema.org/InStock";
const OUT = "https://schema.org/OutOfStock";

/** Seceneksiz ve depoda stogu olan bir urun (fiyat ve odeme testleri icin). */

test("bütün sayfalar hatasız açılır", async ({ page, problems, request }) => {
  test.setTimeout(10 * 60_000);
  // Sunucu ile tarayicinin ilk cizimi farkli veri gorurse React hata yazar.
  page.on("console", (m) => {
    if (m.type() === "error" && /hydrat|Minified React error #(418|423|425)/i.test(m.text())) {
      problems.push(`React: ${m.text().slice(0, 200)}`);
    }
  });
  const xml = await (await request.get("/sitemap.xml")).text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  expect(paths.length).toBeGreaterThan(100);
  for (const path of [...paths, "/sepet", "/giris", "/arama?q=kaynak"]) {
    problems.length = 0;
    const response = await page.goto(path);
    await page.waitForLoadState("networkidle").catch(() => {});
    expect.soft(response?.status() ?? 0, `${path}: HTTP durumu`).toBeLessThan(400);
    expect.soft(await page.locator("h1", { hasText: "Sayfa bulunamadı" }).count(), `${path}: 404 sayfası`).toBe(0);
    expect.soft(problems, `${path}: JS hatası`).toEqual([]);
  }
});

test("bütün ürünlerin fiyatı ve stok durumu veritabanıyla aynı", async ({ request }) => {
  const { products, warehouseStock } = await catalog();
  const active = products.filter((p) => p.active);
  expect(active.length).toBeGreaterThan(10);
  for (const product of active) {
    const got = await offerOnPage(request, `/urun/${product.slug}`);
    // Secenekli urun: her secenek kendi fiyati ve stoguyla (ProductGroup, K-123).
    const ids = product.options?.variants.map((v) => v.id) ?? [];
    if (ids.length) expect.soft(got.variants.map((v) => v.id).sort(), `${product.slug}: secenekler`).toEqual([...ids].sort());
    for (const id of ids.length ? ids : [undefined]) {
      const want = expectedOffer(product, warehouseStock, new Date(), id);
      const offer = id ? got.variants.find((v) => v.id === id) : got;
      expect.soft(offer?.price, `${product.slug} ${id ?? ""}: fiyat`).toBe(want.price);
      expect.soft(offer?.availability, `${product.slug} ${id ?? ""}: stok`).toBe(want.inStock ? ONLINE : OUT);
    }
  }
});

test("sayfada görünen fiyat ve stok; depo stoğu 0 olunca STOKTA YOK", async ({ page, request }) => {
  const { product, offer } = await plainProductInStock();
  const code = sapItemCode(product.sku);
  const [{ quantity }] = await sql<{ quantity: number }>(
    "SELECT quantity FROM warehouse_stock WHERE sap_item_code = $1",
    [code],
  );
  try {
    await page.goto(`/urun/${product.slug}`);
    const main = page.locator("main");
    await expect(main).toContainText(formatPrice(offer.price));
    await expect(page.getByRole("button", { name: "Sepete Ekle" }).first()).toBeEnabled();

    await sql("UPDATE warehouse_stock SET quantity = 0 WHERE sap_item_code = $1", [code]);
    await refreshSite(request, ["depo-stogu"]);
    await page.goto(`/urun/${product.slug}`);
    await expect(page.getByRole("button", { name: /stokta yok/i }).first()).toBeDisabled();
    expect((await offerOnPage(request, `/urun/${product.slug}`)).availability).toBe(OUT);
  } finally {
    await sql("UPDATE warehouse_stock SET quantity = $2 WHERE sap_item_code = $1", [code, quantity]);
    await refreshSite(request, ["depo-stogu"]);
  }
});

test("kampanya, yayından sonra başlasa ya da bitse de sayfanın HTML'inde o anın fiyatıyla (kod incelemesi 8.2)", async ({
  browser,
  request,
}) => {
  const { products, warehouseStock } = await catalog();
  const product = products.find(
    (p) => p.active && !p.discount && !(p.options?.variants.length ?? 0) && expectedOffer(p, warehouseStock).inStock,
  );
  if (!product) throw new Error("Test için kampanyasız, seçeneksiz, stokta bir ürün yok.");
  const path = `/urun/${product.slug}`;
  const normal = expectedOffer(product, warehouseStock).price;
  const discounted = expectedOffer({ ...product, discount: { percent: 20 } }, warehouseStock).price;
  // Sayfanin sunucuda hazirlanan hali: tarayici kodu calismadan gorunen fiyat.
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  try {
    // Derlemeden sonra baslayan kampanya: derleme anina gore hesaplansaydi indirimsiz gorunurdu.
    await sql(
      "UPDATE products SET discount_percent = 20, discount_starts_at = now() - interval '1 second', discount_ends_at = NULL WHERE id = $1",
      [product.id],
    );
    await refreshSite(request, ["katalog"]);
    await page.goto(path);
    await expect(page.locator("main")).toContainText(formatPrice(discounted));
    expect((await offerOnPage(request, path)).price).toBe(discounted);

    // Derlemeden sonra biten kampanya: derleme anina gore hesaplansaydi hala indirimli gorunurdu.
    await sql(
      "UPDATE products SET discount_percent = 20, discount_starts_at = NULL, discount_ends_at = now() - interval '1 second' WHERE id = $1",
      [product.id],
    );
    await refreshSite(request, ["katalog"]);
    await page.goto(path);
    await expect(page.locator("main")).toContainText(formatPrice(normal));
    await expect(page.locator("main")).not.toContainText(formatPrice(discounted));
    expect((await offerOnPage(request, path)).price).toBe(normal);
  } finally {
    await context.close();
    await sql(
      "UPDATE products SET discount_percent = NULL, discount_starts_at = NULL, discount_ends_at = NULL WHERE id = $1",
      [product.id],
    );
    await refreshSite(request, ["katalog"]);
  }
});

test("SAP stok okuması: stok 0 gelince sayfa hemen STOKTA YOK; hatalı ya da yarım okumada son stok kalır", async ({
  page,
  request,
}) => {
  const { product } = await plainProductInStock();
  const code = sapItemCode(product.sku);
  const before = await sql<{ code: string; name: string | null; quantity: number }>(
    "SELECT sap_item_code AS code, item_name AS name, quantity::float AS quantity FROM warehouse_stock ORDER BY 1",
  );
  const lastRun = async () =>
    (await sql<{ status: string; error: string | null }>("SELECT status, error FROM sap_sync_runs ORDER BY id DESC LIMIT 1"))[0];
  try {
    // Anahtarsiz okuma yapilamaz.
    expect((await request.post("/api/sap/stok", { headers: { authorization: "Bearer yanlis" } })).status()).toBe(401);

    const read = await sapStockRead(request, before.map((r) => (r.code === code ? { ...r, quantity: 0 } : r)));
    expect(read).toMatchObject({ status: 200, body: { ok: true, kalem: before.length, degisen: 1, yenilendi: true } });
    await page.goto(`/urun/${product.slug}`);
    await expect(page.getByRole("button", { name: /stokta yok/i }).first()).toBeDisabled();
    expect((await offerOnPage(request, `/urun/${product.slug}`)).availability).toBe(OUT);

    // Ayni okuma tekrar: degisiklik yok, sayfalar yenilenmez.
    expect((await sapStockRead(request, before.map((r) => (r.code === code ? { ...r, quantity: 0 } : r)))).body).toMatchObject({
      degisen: 0,
      yenilendi: false,
    });

    // Hatali okuma: son iyi stok kalir, hata kaydedilir.
    const bad = await sapStockRead(request, "kod;ad;miktar\n;;5\n");
    expect(bad).toMatchObject({ status: 502, body: { ok: false, error: "1. satırda kalem kodu boş." } });
    expect(await lastRun()).toEqual({ status: "failed", error: "1. satırda kalem kodu boş." });
    const [row] = await sql<{ quantity: number }>("SELECT quantity::float AS quantity FROM warehouse_stock WHERE sap_item_code = $1", [code]);
    expect(row.quantity).toBe(0);

    // Yarim okuma (K-93): uygulanmaz; zorla uygulanir.
    const few = before.filter((r) => r.quantity > 0).slice(0, 5);
    expect((await sapStockRead(request, few)).body).toMatchObject({ ok: false, error: expect.stringMatching(/^Yarım okuma olabilir/) });
    expect((await sql("SELECT 1 FROM warehouse_stock")).length).toBe(before.length);
    expect(await sapStockRead(request, few, { force: true })).toMatchObject({ status: 200, body: { ok: true, kalem: 5 } });
  } finally {
    expect((await sapStockRead(request, before)).status).toBe(200);
    expect(await lastRun()).toEqual({ status: "success", error: null });
  }
  await page.goto(`/urun/${product.slug}`);
  await expect(page.getByRole("button", { name: "Sepete Ekle" }).first()).toBeEnabled();
});

test("veritabanındaki değişiklik yenilemeden sonra hemen görünür", async ({ page, request }) => {
  const { product } = await plainProductInStock();
  const [before] = await sql<{ price: string }>("SELECT price_ex_vat AS price FROM products WHERE id = $1", [
    product.id,
  ]);
  const [blog] = await sql<{ id: string; title: string }>(
    "SELECT id, title FROM blog_posts WHERE active ORDER BY published_at DESC LIMIT 1",
  );
  const [faq] = await sql<{ id: string; question: string }>("SELECT id, question FROM faqs ORDER BY position LIMIT 1");
  try {
    await sql("UPDATE products SET price_ex_vat = 12345 WHERE id = $1", [product.id]);
    await sql("UPDATE blog_posts SET title = 'Veritabanı Testi Blog Başlığı' WHERE id = $1", [blog.id]);
    await sql("UPDATE faqs SET question = 'Veritabanı testi sorusu?' WHERE id = $1", [faq.id]);
    await refreshSite(request);

    const { products, warehouseStock } = await catalog();
    const changed = products.find((p) => p.id === product.id)!;
    expect((await offerOnPage(request, `/urun/${product.slug}`)).price).toBe(expectedOffer(changed, warehouseStock).price);
    await page.goto("/blog");
    await expect(page.locator("main")).toContainText("Veritabanı Testi Blog Başlığı");
    await page.goto("/sss");
    await expect(page.locator("main")).toContainText("Veritabanı testi sorusu?");
  } finally {
    await sql("UPDATE products SET price_ex_vat = $2 WHERE id = $1", [product.id, before.price]);
    await sql("UPDATE blog_posts SET title = $2 WHERE id = $1", [blog.id, blog.title]);
    await sql("UPDATE faqs SET question = $2 WHERE id = $1", [faq.id, faq.question]);
    await refreshSite(request);
  }
});

test("ağır ve sayfaya özel veri yalnızca gereken sayfaya gider", async ({ request }) => {
  // Bayi stogu en kalabalik urun: sayfasina yalnizca kendi stoktaki satirlari gider.
  const [busiest] = await sql<{ slug: string; rows: number }>(
    `SELECT p.slug, count(*)::int AS rows FROM dealer_stock d JOIN products p ON p.id = d.product_id
      WHERE d.quantity > 0 AND p.active GROUP BY p.slug ORDER BY rows DESC LIMIT 1`,
  );
  const productPage = await (await request.get(`/urun/${busiest.slug}`)).text();
  expect(countInPayload(productPage, "dealerId")).toBe(busiest.rows);

  // Bayinin/saticinin fiyati tarayiciya gonderilmez: ayirt edici bir fiyat
  // yazilir, sayfada gecmemeli.
  const where = "product_id = (SELECT id FROM products WHERE slug = $1)";
  const prices = await sql<{ dealer_id: string; variant_id: string; price: string | null }>(
    `SELECT dealer_id, variant_id, price FROM dealer_stock WHERE ${where}`,
    [busiest.slug],
  );
  try {
    await sql(`UPDATE dealer_stock SET price = 987654 WHERE ${where}`, [busiest.slug]);
    await refreshSite(request, ["stok"]);
    const withSellerPrice = await (await request.get(`/urun/${busiest.slug}`)).text();
    expect(countInPayload(withSellerPrice, "dealerId")).toBe(busiest.rows);
    expect(withSellerPrice).not.toContain("987654");
  } finally {
    for (const row of prices) {
      await sql(
        `UPDATE dealer_stock SET price = $4 WHERE ${where} AND dealer_id = $2 AND variant_id = $3`,
        [busiest.slug, row.dealer_id, row.variant_id, row.price],
      );
    }
    await refreshSite(request, ["stok"]);
  }

  const home = await (await request.get("/")).text();
  expect(countInPayload(home, "dealerId")).toBe(0);

  // Yasal metnin govdesi yalnizca kendi sayfasinda.
  const marker = "VERITABANI-TESTI-KVKK-ISARETI";
  await sql("UPDATE legal_pages SET body = body || $1 WHERE id = 'kvkk'", [` ${marker}`]);
  try {
    await refreshSite(request, ["icerik"]);
    expect(await (await request.get("/yasal/kvkk")).text()).toContain(marker);
    expect(await (await request.get("/")).text()).not.toContain(marker);
    expect(await (await request.get(`/urun/${busiest.slug}`)).text()).not.toContain(marker);
  } finally {
    await sql("UPDATE legal_pages SET body = replace(body, $1, '') WHERE id = 'kvkk'", [` ${marker}`]);
    await refreshSite(request, ["icerik"]);
  }
});

test("ziyaretçiye yalnızca sitede görünen gider: POS'un mağaza numarası ve komisyonu, yayında olmayan ürün, bayi vergi no, yorumun üye kimliği gitmez", async ({ request }) => {
  const [pos] = await sql<{ merchant_no: string; pos_name: string }>("SELECT merchant_no, pos_name FROM payment_pos WHERE active LIMIT 1");
  const [dealer] = await sql<{ tax_number: string }>("SELECT tax_number FROM dealers WHERE active AND tax_number IS NOT NULL LIMIT 1");
  const [warranty] = await sql<{ serial_number: string; product_id: string; name: string; slug: string; sku: string }>(
    `SELECT w.serial_number, w.product_id, p.name, p.slug, p.sku FROM warranties w JOIN products p ON p.id = w.product_id
      WHERE p.active ORDER BY w.serial_number LIMIT 1`,
  );
  const [review] = await sql<{ id: string; product_id: string; slug: string }>(
    "SELECT r.id, r.product_id, p.slug FROM reviews r JOIN products p ON p.id = r.product_id WHERE r.approved AND p.active AND p.id <> $1 LIMIT 1",
    [warranty.product_id],
  );

  // Kayit verisi: POS adi ve magaza numarasi, bayinin vergi numarasi.
  const home = await (await request.get("/")).text();
  for (const hidden of [pos.merchant_no, pos.pos_name, dealer.tax_number]) expect(home).not.toContain(hidden);
  expect(home).not.toMatch(/\\"commissions\\":\[\{/);
  const dealers = await (await request.get("/yetkili-bayi-ve-servis-agi")).text();
  expect(dealers).not.toContain(dealer.tax_number);

  try {
    // Yayindan kaldirilan urun sayfa verisine girmez; garanti sorgulamasi ve
    // uyenin garantileri urunun adini yine sunucudan alir.
    await sql("UPDATE products SET active = false WHERE id = $1", [warranty.product_id]);
    await sql("UPDATE reviews SET user_id = 'u-bireysel' WHERE id = $1", [review.id]);
    await refreshSite(request);
    expect(await (await request.get("/sss")).text()).not.toContain(warranty.sku);
    const lookup = await (await request.get(`/api/formlar/garanti?seri=${encodeURIComponent(warranty.serial_number)}`)).json();
    expect([lookup.warranty.productId, lookup.warranty.productName]).toEqual([warranty.product_id, warranty.name]);
    expect(await (await request.get(`/urun/${review.slug}`)).text()).not.toContain("u-bireysel");
  } finally {
    await sql("UPDATE products SET active = true WHERE id = $1", [warranty.product_id]);
    await sql("UPDATE reviews SET user_id = NULL WHERE id = $1", [review.id]);
    await refreshSite(request);
  }
});

test("örnek veri tarayıcıya gönderilmez; tarayıcı deposuna veri yazılmaz (Aşama 5.6)", async ({ page }) => {
  // Sitenin ve panelin yukledigi JavaScript dosyalari toplanir.
  const scripts = new Set<string>();
  page.on("response", (r) => {
    if (/\/_next\/static\/.+\.js$/.test(new URL(r.url()).pathname)) scripts.add(r.url());
  });
  const stored = () => page.evaluate(() => localStorage.getItem("zenweld.db.v1"));

  // Ayni adreste daha once calismis demo sitesinden kalan veri silinir.
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("zenweld.db.v1", JSON.stringify({ version: 0 })));
  const { products } = await catalog();
  for (const path of ["/", `/urun/${products[0].slug}`, "/sepet", "/hakkimizda", "/satis-temsilcilerimiz"]) {
    await page.goto(path);
    await expect.poll(stored).toBeNull();
  }
  await memberLogin(page);
  await page.goto("/hesabim/siparislerim");
  const admin = demoAccount("Yönetici");
  await page.goto("/yonetim/giris");
  await page.fill("#admin-email", admin.email);
  await page.fill("#admin-password", admin.password);
  await page.locator("form button[type=submit]").click();
  await expect(page.getByRole("button", { name: "Çıkış" })).toBeVisible();
  for (const path of ["/yonetim/belgeler", "/yonetim/hakkimizda", "/yonetim/uyeler"]) await page.goto(path);
  expect(await stored()).toBeNull();

  // Ornek veriden isaretler: demo hesap, ornek teklif, urun ve temsilci adlari.
  // Bunlar sayfaya sunucudan veri olarak gelir; JavaScript dosyalarinda gecmez.
  const [rep] = await sql<{ name: string }>("SELECT name FROM sales_reps ORDER BY name LIMIT 1");
  const markers = [demoAccount("Bireysel").email, "TKL-2026-0001", products[0].name, rep.name];
  expect(scripts.size).toBeGreaterThan(0);
  for (const url of scripts) {
    const body = await (await page.request.get(url)).text();
    for (const marker of markers) expect(body.includes(marker), `${url} › ${marker}`).toBe(false);
  }
});

test("üye ürünü veritabanındaki fiyatla kartla satın alır; yanıt ulaşmayınca yeniden basarsa ikinci sipariş açılmaz", async ({ page, problems }) => {
  const { product, offer } = await plainProductInStock();
  await memberLogin(page);
  await page.goto(`/urun/${product.slug}`);
  await page.getByRole("button", { name: "Sepete Ekle" }).first().click();

  await page.goto("/sepet");
  const main = page.locator("main");
  await expect(main).toContainText(product.sku);
  await expect(main).toContainText(formatPrice(offer.price));

  await page.goto("/odeme");
  // Uye sunucudan okunduktan sonra form acilir.
  await expect(page.locator("input[autocomplete=cc-name]")).toBeVisible();
  const tc = page.locator("input[maxlength='11']").first();
  if (await tc.count()) await tc.fill("10000000146");
  await page.fill("input[autocomplete=cc-name]", "Deneme Kişi");
  await page.fill("input[autocomplete=cc-number]", withLuhn("440000000000123"));
  await page.fill("input[autocomplete=cc-exp]", `12/${String((new Date().getFullYear() + 2) % 100).padStart(2, "0")}`);
  await page.fill("input[autocomplete=cc-csc]", "123");
  await page.locator('label:has-text("okudum ve kabul ediyorum") input[type=checkbox]').check();
  // Ilk istek sunucuya ulasir, siparis kaydedilir ama yanit tarayiciya gelmez
  // (baglanti koptu); musteri hatayi gorup yeniden basar.
  const requestIds: string[] = [];
  await page.route("**/api/siparis/ver", async (route) => {
    requestIds.push((route.request().postDataJSON() as { requestId: string }).requestId);
    if (requestIds.length > 1) return route.continue();
    await route.fetch();
    await route.abort("connectionreset");
  });
  await page.locator("button:has-text('Öde')").last().click();
  await expect(main).toContainText(tr.checkout.failed, { timeout: 15_000 });
  await page.locator("button:has-text('Öde')").last().click();

  await expect(page).toHaveURL(/\/hesabim\/siparislerim\/SIP-\d{4}-\d{5}/, { timeout: 15_000 });
  await expect(main).toContainText("Hazırlanıyor");
  // Iki istek ayni kimlikle gitti; tek siparis, tek tahsilat, tek bildirim.
  expect(requestIds).toHaveLength(2);
  expect(requestIds[1]).toBe(requestIds[0]);
  const same = await sql<{ id: string; code: string }>("SELECT id, code FROM orders WHERE request_id = $1", [requestIds[0]]);
  expect(same).toHaveLength(1);
  expect(page.url()).toContain(same[0].code);
  expect(await sql("SELECT kind FROM payment_transactions WHERE order_id = $1", [same[0].id])).toEqual([{ kind: "sale" }]);
  const notices = () => sql("SELECT id FROM email_log WHERE entity_type = 'orders' AND entity_id = $1", [same[0].id]);
  await expect.poll(async () => (await notices()).length).toBe(1);
  await page.waitForTimeout(500);
  expect(await notices()).toHaveLength(1);
  // Uyenin siparis listesinde cekilen POS ve komisyon yok (IS-KURALLARI › 5).
  const code = page.url().match(/SIP-\d{4}-\d{5}/)![0];
  const [saved] = await sql<{ pos_id: string | null }>("SELECT pos_id FROM orders WHERE code = $1", [code]);
  expect(saved.pos_id).toBeTruthy();
  const list = await (await page.request.get("/api/siparis/liste")).text();
  expect(list).toContain(code);
  for (const hidden of ["commissionPercent", "posId", "posName"]) expect(list).not.toContain(hidden);
  expect(problems).toEqual([]);
});
