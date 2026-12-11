import { STOCK_PRICE_INVALID, STOCK_QUANTITY_INVALID } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { closeDatabase, expect, holdRefresh, panelLogin, sql, test } from "./yardimci";

/**
 * PANEL › STOK MATRISI VERITABANINDA, ADIM 4.2 (Asama 5, 4. alan; KARARLAR K-99, K-103)
 *
 * Liste, kaynak sayfasi ve Ürün Bazında veritabanindan okunur; adet
 * duzeltme, satir ekleme ve silme ve "kac gunden eski stok gosterilmez"
 * ayari sunucuya yazilir, stok gecmisine ve islem kaydina duser.
 */
test.afterAll(closeDatabase);

/** Aktif bir bayinin, seceneksiz ve yayindaki bir urunde adedi olan satiri. */
async function dealerRow() {
  const [row] = await sql<{ dealer_id: string; dealer: string; product_id: string; product: string; quantity: number }>(
    `SELECT s.dealer_id, d.name AS dealer, s.product_id, p.name AS product, s.quantity
       FROM dealer_stock s JOIN dealers d ON d.id = s.dealer_id JOIN products p ON p.id = s.product_id
      WHERE d.active AND p.active AND s.variant_id = '' AND s.quantity > 0
        AND NOT EXISTS (SELECT 1 FROM product_options o WHERE o.product_id = p.id)
      ORDER BY s.dealer_id, s.product_id LIMIT 1`,
  );
  if (!row) throw new Error("Örnek veride uygun stok satırı yok.");
  return row;
}

test("liste: kaynakların stoktaki ürün sayısı veritabanındaki satırlarla aynı", async ({ page }) => {
  const row = await dealerRow();
  const [{ rows, in_stock }] = await sql<{ rows: number; in_stock: number }>(
    "SELECT count(*)::int AS rows, (count(*) FILTER (WHERE quantity > 0))::int AS in_stock FROM dealer_stock WHERE dealer_id = $1",
    [row.dealer_id],
  );
  await panelLogin(page);
  await page.goto("/yonetim/stok");
  await page.getByPlaceholder("Bayi/satıcı veya şehir ara…").fill(row.dealer);
  await expect(page.locator("tr", { hasText: row.dealer }).first()).toContainText(`${in_stock} / ${rows}`);
});

test("kaynak sayfası: adet düzeltilir, hemen ardından geri alınır (kendi kaydı uyarı vermez); geçmişe ve işlem kaydına yazılır", async ({ page }) => {
  const row = await dealerRow();
  await panelLogin(page);
  await page.goto(`/yonetim/stok?kaynak=dealer:${row.dealer_id}`);
  const quantity = page.getByLabel(`${row.product} adet`);
  await quantity.fill("0");
  await quantity.press("Enter");
  await expect
    .poll(async () => (await sql<{ quantity: number }>("SELECT quantity FROM dealer_stock WHERE dealer_id = $1 AND product_id = $2 AND variant_id = ''", [row.dealer_id, row.product_id]))[0].quantity)
    .toBe(0);
  await expect(page.getByText(`${row.product}: adet ${row.quantity} → 0`)).toBeVisible();

  await quantity.fill(String(row.quantity));
  await quantity.press("Enter");
  await expect
    .poll(async () => (await sql<{ quantity: number }>("SELECT quantity FROM dealer_stock WHERE dealer_id = $1 AND product_id = $2 AND variant_id = ''", [row.dealer_id, row.product_id]))[0].quantity)
    .toBe(row.quantity);
  await expect(page.getByText(tr.panel.staleRecord)).toHaveCount(0);
  const audit = await sql<{ changes: { quantity: [number, number] } }>(
    "SELECT changes FROM audit_log WHERE entity_type = 'dealer_stock' AND entity_id = $1 ORDER BY id DESC LIMIT 2",
    [`${row.dealer_id}/${row.product_id}|`],
  );
  expect(audit.map((a) => a.changes.quantity).reverse()).toEqual([
    [row.quantity, 0],
    [0, row.quantity],
  ]);
});

/** Satirin veritabanindaki adedi. */
const quantityOf = async (row: { dealer_id: string; product_id: string }) =>
  (
    await sql<{ quantity: number }>("SELECT quantity FROM dealer_stock WHERE dealer_id = $1 AND product_id = $2 AND variant_id = ''", [
      row.dealer_id,
      row.product_id,
    ])
  )[0].quantity;

/** Satirin son iki elle duzeltmesinin adet degisimi (islem kaydindan, eskiden yeniye). */
const lastQuantityChanges = async (row: { dealer_id: string; product_id: string }) =>
  (
    await sql<{ changes: { quantity: [number, number] } }>(
      "SELECT changes FROM audit_log WHERE entity_type = 'dealer_stock' AND entity_id = $1 ORDER BY id DESC LIMIT 2",
      [`${row.dealer_id}/${row.product_id}|`],
    )
  )
    .map((a) => a.changes.quantity)
    .reverse();

test("kaynak sayfası: adet kaydedilip ekran yenilenmeden eski değere döndürülürse bu da kaydedilir; geç gelen yenileme düzeltmeyi ezmez", async ({ page }) => {
  const row = await dealerRow();
  await panelLogin(page);
  await page.goto(`/yonetim/stok?kaynak=dealer:${row.dealer_id}`);
  const quantity = page.getByLabel(`${row.product} adet`);
  // Kayittan sonraki yenileme (sunucudan yeniden okuma) bekletilir: yavas baglantidaki gibi.
  const release = await holdRefresh(page, "/yonetim/stok");
  try {
    await quantity.fill(String(row.quantity + 3));
    await quantity.press("Enter");
    await expect.poll(() => quantityOf(row)).toBe(row.quantity + 3);
    // Yenileme gelmeden eski degere donulur: ekrandaki kayit henuz eski adedi gosterir.
    await quantity.fill(String(row.quantity));
    await quantity.press("Enter");
    await expect.poll(() => quantityOf(row)).toBe(row.quantity);
    expect(await lastQuantityChanges(row)).toEqual([
      [row.quantity, row.quantity + 3],
      [row.quantity + 3, row.quantity],
    ]);
    // Yenileme gelir (gecmiste ikinci kayit gorunur); kutu duzeltilen adette kalir.
    release();
    await expect(page.getByText(`${row.product}: adet ${row.quantity + 3} → ${row.quantity}`)).toBeVisible();
    await expect(quantity).toHaveValue(String(row.quantity));
    await expect(page.getByText(tr.panel.staleRecord)).toHaveCount(0);
  } finally {
    release();
    await sql("UPDATE dealer_stock SET quantity = $3 WHERE dealer_id = $1 AND product_id = $2 AND variant_id = ''", [
      row.dealer_id,
      row.product_id,
      row.quantity,
    ]);
  }
});

test("kaynak sayfası: ilk kayıt yanıtlanmadan yapılan ikinci düzeltme sırayla gönderilir; kendi kaydı uyarı vermez", async ({ page }) => {
  const row = await dealerRow();
  await panelLogin(page);
  await page.goto(`/yonetim/stok?kaynak=dealer:${row.dealer_id}`);
  const quantity = page.getByLabel(`${row.product} adet`);
  const release = await holdRefresh(page, "/yonetim/stok");
  // Yavas ag: her kayit gec yanitlanir. Ikinci kayit birincinin yaniti gelince gitmeli.
  const sent: { quantity: number; at: number }[] = [];
  const answered: number[] = [];
  page.on("response", (r) => {
    if (r.url().endsWith("/api/yonetim/stok/satir")) answered.push(Date.now());
  });
  await page.route("**/api/yonetim/stok/satir", async (route) => {
    sent.push({ quantity: route.request().postDataJSON().patch.quantity, at: Date.now() });
    await new Promise((done) => setTimeout(done, 1000));
    await route.continue();
  });
  try {
    await quantity.fill(String(row.quantity + 2));
    await quantity.press("Enter");
    // Ilk kayit yolda: hemen eski degere donulur.
    await quantity.fill(String(row.quantity));
    await quantity.press("Enter");
    await expect.poll(() => sent.length).toBe(2);
    expect(sent.map((s) => s.quantity)).toEqual([row.quantity + 2, row.quantity]);
    expect(answered.length).toBeGreaterThanOrEqual(1);
    expect(sent[1].at).toBeGreaterThanOrEqual(answered[0]);
    await expect.poll(() => quantityOf(row)).toBe(row.quantity);
    expect(await lastQuantityChanges(row)).toEqual([
      [row.quantity, row.quantity + 2],
      [row.quantity + 2, row.quantity],
    ]);
    release();
    await expect(page.getByText(`${row.product}: adet ${row.quantity + 2} → ${row.quantity}`)).toBeVisible();
    await expect(quantity).toHaveValue(String(row.quantity));
    await expect(page.getByText(tr.panel.staleRecord)).toHaveCount(0);
  } finally {
    release();
    await page.unroute("**/api/yonetim/stok/satir");
    await sql("UPDATE dealer_stock SET quantity = $3 WHERE dealer_id = $1 AND product_id = $2 AND variant_id = ''", [
      row.dealer_id,
      row.product_id,
      row.quantity,
    ]);
  }
});

test("kaynak sayfası: adet kaydedilirken Tab ile geçilip yazılan fiyat, yanıt gelince geri dönmez (kod incelemesi 7.4)", async ({ page }) => {
  const row = await dealerRow();
  const stored = async () =>
    (
      await sql<{ quantity: number; price: string | null }>(
        "SELECT quantity, price FROM dealer_stock WHERE dealer_id = $1 AND product_id = $2 AND variant_id = ''",
        [row.dealer_id, row.product_id],
      )
    )[0];
  const original = await stored();
  await panelLogin(page);
  await page.goto(`/yonetim/stok?kaynak=dealer:${row.dealer_id}`);
  const quantity = page.getByLabel(`${row.product} adet`);
  const price = page.getByLabel(`${row.product} fiyat`);
  // Yavas ag: adedin kaydi gec yanitlanir.
  await page.route("**/api/yonetim/stok/satir", async (route) => {
    await new Promise((done) => setTimeout(done, 1500));
    await route.continue();
  });
  try {
    await quantity.fill(String(row.quantity + 1));
    await quantity.press("Tab");
    await expect(price).toBeFocused();
    await price.fill("1234");
    // Adedin kaydi gelir, ekran yenilenir; yazilan fiyat yerinde kalir.
    await expect.poll(async () => (await stored()).quantity).toBe(row.quantity + 1);
    await expect(page.getByText(`${row.product}: adet ${row.quantity} → ${row.quantity + 1}`)).toBeVisible();
    await expect(price).toHaveValue("1234");
    await price.press("Enter");
    await expect.poll(async () => Number((await stored()).price)).toBe(1234);
  } finally {
    await page.unroute("**/api/yonetim/stok/satir");
    await sql("UPDATE dealer_stock SET quantity = $3, price = $4 WHERE dealer_id = $1 AND product_id = $2 AND variant_id = ''", [
      row.dealer_id,
      row.product_id,
      original.quantity,
      original.price,
    ]);
  }
});

test("kaynak sayfası: elle fiyat dosyadaki gibi okunur (1.250 bin iki yüz elli); okunamayan fiyat ve sınırı aşan adet uyarı verir (kod incelemesi 7.9, 7.10)", async ({ page }) => {
  const row = await dealerRow();
  const stored = async () =>
    (
      await sql<{ quantity: number; price: string | null }>(
        "SELECT quantity, price FROM dealer_stock WHERE dealer_id = $1 AND product_id = $2 AND variant_id = ''",
        [row.dealer_id, row.product_id],
      )
    )[0];
  const original = await stored();
  await panelLogin(page);
  await page.goto(`/yonetim/stok?kaynak=dealer:${row.dealer_id}`);
  const quantity = page.getByLabel(`${row.product} adet`);
  const price = page.getByLabel(`${row.product} fiyat`);
  try {
    await price.fill("1.250");
    await price.press("Enter");
    await expect.poll(async () => Number((await stored()).price)).toBe(1250);
    await price.fill("1.250,50");
    await price.press("Enter");
    await expect.poll(async () => Number((await stored()).price)).toBe(1250.5);

    await price.fill("bin");
    await price.press("Enter");
    await expect(page.getByText(STOCK_PRICE_INVALID)).toBeVisible();
    await expect(price).toHaveValue("1250.5");
    await quantity.fill("2000000");
    await quantity.press("Enter");
    await expect(page.getByText(STOCK_QUANTITY_INVALID)).toBeVisible();
    await expect(quantity).toHaveValue(String(row.quantity));
    const after = await stored();
    expect([after.quantity, Number(after.price)]).toEqual([row.quantity, 1250.5]);
  } finally {
    await sql("UPDATE dealer_stock SET quantity = $3, price = $4 WHERE dealer_id = $1 AND product_id = $2 AND variant_id = ''", [
      row.dealer_id,
      row.product_id,
      original.quantity,
      original.price,
    ]);
  }
});

test("kaynak sayfası: satır eklenir ve listeden çıkarılır", async ({ page }) => {
  const row = await dealerRow();
  const [missing] = await sql<{ id: string; name: string }>(
    `SELECT p.id, p.name FROM products p
      WHERE p.active AND NOT EXISTS (SELECT 1 FROM dealer_stock s WHERE s.dealer_id = $1 AND s.product_id = p.id)
      ORDER BY p.name LIMIT 1`,
    [row.dealer_id],
  );
  // Ornek veri degisip uygun urun kalmazsa test atlanmaz, duser (kod incelemesi 11.10).
  if (!missing) throw new Error("Bayinin listesinde olmayan ürün yok.");
  await panelLogin(page);
  await page.goto(`/yonetim/stok?kaynak=dealer:${row.dealer_id}`);
  await page.locator("select").filter({ hasText: "Ürün seçin…" }).selectOption(`${missing.id}|`);
  await page.getByLabel("Adet", { exact: true }).fill("3");
  await page.getByRole("button", { name: "Ekle" }).click();
  await expect
    .poll(async () => (await sql("SELECT 1 FROM dealer_stock WHERE dealer_id = $1 AND product_id = $2", [row.dealer_id, missing.id])).length)
    .toBe(1);

  page.once("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: `${missing.name} satırını sil` }).click();
  await expect
    .poll(async () => (await sql("SELECT 1 FROM dealer_stock WHERE dealer_id = $1 AND product_id = $2", [row.dealer_id, missing.id])).length)
    .toBe(0);
  await expect(page.getByText(`${missing.name}: listeden çıkarıldı (adet 3)`)).toBeVisible();
});

test("stok geçerlilik süresi kaydedilir ve hemen ardından eski haline döner", async ({ page }) => {
  const [setting] = await sql<{ value: { staleDays: number } }>("SELECT value FROM settings WHERE key = 'stock'");
  const original = setting?.value.staleDays ?? 3;
  await panelLogin(page);
  await page.goto("/yonetim/stok");
  const days = page.getByLabel("Gün");
  await days.fill(String(original + 7));
  await page.getByRole("button", { name: "Kaydet" }).click();
  await expect(page.getByText("Kaydedildi")).toBeVisible();
  expect((await sql<{ value: { staleDays: number } }>("SELECT value FROM settings WHERE key = 'stock'"))[0].value.staleDays).toBe(original + 7);

  await days.fill(String(original));
  await page.getByRole("button", { name: "Kaydet" }).click();
  await expect(page.getByText("Kaydedildi")).toBeVisible();
  await expect(page.getByText(tr.panel.staleRecord)).toHaveCount(0);
  expect((await sql<{ value: { staleDays: number } }>("SELECT value FROM settings WHERE key = 'stock'"))[0].value.staleDays).toBe(original);
});

test("Ürün Bazında: ürünün stokta olduğu bayi görünür", async ({ page }) => {
  const row = await dealerRow();
  await panelLogin(page);
  // Adresteki urun acik gelir.
  await page.goto(`/yonetim/stok?sekme=urun&urun=${row.product_id}`);
  await expect(page.getByRole("link", { name: row.dealer }).first()).toBeVisible();
});

test("oturumsuz stok isteği reddedilir", async ({ request }) => {
  const answer = await request.post("/api/yonetim/stok/ayar", { data: { staleDays: 5 } });
  expect([answer.status(), (await answer.json()).error]).toEqual([401, tr.panel.sessionEnded]);
});
