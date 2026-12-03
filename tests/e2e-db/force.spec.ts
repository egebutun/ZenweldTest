import { defaultSettings, isInStock } from "@zenweld/data";
import { catalog, closeDatabase, expect, expectedOffer, sql, test } from "./yardimci";

/**
 * FORCE SAYFASI (veritabani modu; docs/WEBSITE-KULLANIM.md › Force Serisi)
 *
 * Teknik ozelliklerdeki dort makinenin fiyati ve stok durumu veritabanindaki
 * urunlerden gelir; teknik degerler Force katalogundan (koddan) gelir, urun
 * kaydindaki teknik ozellikler kullanilmaz. Force bayileri haritasi dealers
 * tablosundan (aktif ve force_dealer). Anasayfa tanitim alanindaki Force dugmesi
 * settings('home_hero') kaydindan gelir. Demo modundaki hali:
 * tests/e2e/force.spec.ts.
 */
test.afterAll(closeDatabase);
test.use({ viewport: { width: 1440, height: 900 } });

type Hero = { slides: { id: string; primary: { label: string; href: string }; secondary?: { label: string; href: string } }[] };

test("/force: teknik özelliklerde dört makine; fiyat ve stok veritabanıyla aynı, teknik değerler katalogdan; sepete eklenir", async ({ page, problems }) => {
  const { products, warehouseStock } = await catalog();
  const slugs = ["forcemig-200", "forcetig-200", "forcearc-200-mma", "forcecut-45"];

  await page.goto("/force#karsilastirma");
  const table = page.locator("#karsilastirma table");
  await expect(table.locator("thead [data-model]")).toHaveText(["ForceMIG 200", "ForceTIG 200", "ForceArc 200", "ForceCut 45"]);

  const cells = table.locator("tfoot td");
  for (const [i, slug] of slugs.entries()) {
    const product = products.find((p) => p.slug === slug && p.active);
    expect(product, `${slug}: veritabanında yayında değil`).toBeTruthy();
    const offer = expectedOffer(product!, warehouseStock);
    await expect(cells.nth(i)).toContainText(offer.price.toLocaleString("tr-TR"));
    await expect(cells.nth(i).getByRole("button", { name: /Sepete Ekle/i })).toHaveCount(offer.inStock ? 1 : 0);
  }

  // Teknik degerler katalogdan: ForceTIG 200'un net agirligi katalogda 5,00 kg
  const weight = table.locator("tbody tr").filter({ has: page.getByRole("rowheader", { name: "Net ağırlık" }) }).locator("td");
  await expect(weight).toHaveText(["11,00 kg", "5,00 kg", "3,56 kg", "4,60 kg"]);

  await cells.nth(0).getByRole("button", { name: /Sepete Ekle/i }).click();
  await expect(cells.nth(0).getByRole("button", { name: /Sepete eklendi/i })).toBeVisible();
  expect(problems).toEqual([]);
});

test("/force: haritadaki iller ve listedeki bayiler veritabanındaki aktif Force bayileri", async ({ page, problems }) => {
  const rows = await sql<{ id: string; city: string }>("SELECT id, city FROM dealers WHERE active AND force_dealer ORDER BY id");
  expect(rows.length).toBeGreaterThan(0);
  await page.goto("/force");
  const map = page.locator("#force-bayileri");
  await map.scrollIntoViewIfNeeded();
  const listed = map.locator("[data-force-dealer]");
  await expect(listed).toHaveCount(rows.length);
  const ids = await listed.evaluateAll((els) => els.map((e) => e.getAttribute("data-force-dealer")).sort());
  expect(ids).toEqual(rows.map((r) => r.id).sort());
  await expect(map.locator("[data-force-city]")).toHaveCount(new Set(rows.map((r) => r.city)).size);
  expect(problems).toEqual([]);
});

test("Force yetkilileri: haritadaki bayi kartında veritabanındaki sırayla (dealers.force_contacts)", async ({ page, problems }) => {
  // KARARLAR K-164: ornek veride Ostim'de 2, Kocaeli'nde 3 yetkili.
  const [dealer] = await sql<{ name: string; contacts: { name: string; phone: string }[] }>(
    "SELECT name, force_contacts AS contacts FROM dealers WHERE active AND force_dealer AND jsonb_array_length(force_contacts) > 1 ORDER BY id LIMIT 1",
  );
  expect(dealer).toBeTruthy();
  await page.goto("/force");
  const map = page.locator("#force-bayileri");
  await map.scrollIntoViewIfNeeded();
  await map.locator("[data-force-dealer]", { hasText: dealer.name }).click();
  const people = map.locator("[data-force-yetkilileri] [data-yetkili]");
  await expect(people).toHaveCount(dealer.contacts.length);
  for (const [i, c] of dealer.contacts.entries()) {
    await expect(people.nth(i)).toContainText(c.name);
    await expect(people.nth(i)).toContainText(c.phone);
  }
  expect(problems).toEqual([]);
});

test("bayi haritası: Force bayileri F işaretiyle, diğerleri normal iğneyle; listede Force Bayi rozeti (veritabanındaki işaret)", async ({ page, problems }) => {
  // KARARLAR K-163: Force Bayi isareti bayi haritalarinda da gorunur.
  const rows = await sql<{ force: boolean }>("SELECT force_dealer AS force FROM dealers WHERE active");
  const force = rows.filter((r) => r.force).length;
  expect(force).toBeGreaterThan(0);
  expect(rows.length - force).toBeGreaterThan(0);
  await page.goto("/yetkili-bayi-ve-servis-agi");
  const main = page.locator("main");
  await expect(main.locator('[data-bayi-isaret="force"]')).toHaveCount(force);
  await expect(main.locator('[data-bayi-isaret="bayi"]')).toHaveCount(rows.length - force);
  await expect(main.locator("button").filter({ hasText: "Force Bayi" })).toHaveCount(force);
  await expect(main.locator("[data-harita-aciklama]")).toBeVisible();
  expect(problems).toEqual([]);
});

test("/force Bayi Bul: makineyi güncel stokta tutan bütün aktif bayiler (veritabanındaki bayi stoğu)", async ({ page, problems }) => {
  // Stokta sayilan satir: adet > 0 ve guncel (stok ayarindaki gun siniri; KARARLAR K-82).
  const [setting] = await sql<{ value: { staleDays?: number } }>("SELECT value FROM settings WHERE key = 'stock'");
  const staleDays = setting?.value.staleDays ?? defaultSettings.stock.staleDays;
  const rows = await sql<{ name: string; product_id: string; sku: string; quantity: number; updated_at: Date }>(
    `SELECT d.name, s.product_id, s.sku, s.quantity, s.updated_at
       FROM dealer_stock s JOIN dealers d ON d.id = s.dealer_id JOIN products p ON p.id = s.product_id
      WHERE p.slug = 'forcemig-200' AND d.active`,
  );
  const stocked = rows.filter((r) =>
    isInStock({ productId: r.product_id, sku: r.sku, quantity: r.quantity, updatedAt: r.updated_at.toISOString() }, staleDays),
  );
  // Urun sayfasindaki gibi: Force isareti aranmaz.
  const expected = [...new Set(stocked.map((r) => r.name))].sort((a, b) => a.localeCompare(b, "tr"));
  expect(expected.length).toBeGreaterThan(0);

  await page.goto("/force");
  await page.locator("#force-mig").getByRole("button", { name: "Bayi Bul" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Aranan ürün: ForceMIG 200");
  await expect(dialog.getByText(`${expected.length} nokta bulundu`)).toBeVisible();
  const names = await dialog.locator("h3").allInnerTexts();
  expect(names.sort((a, b) => a.localeCompare(b, "tr"))).toEqual(expected);
  expect(problems).toEqual([]);
});

test("üst menüde FORCE ilk başlık; anasayfa Force sayfasında tek düğme, kayıttaki adrese (/force) gider; Garantini Başlat Garanti Kaydı'nı açar", async ({ page, problems }) => {
  const [{ value: hero }] = await sql<{ value: Hero }>("SELECT value FROM settings WHERE key = 'home_hero'");
  const forceSlide = hero.slides.find((s) => s.id === "force")!;
  expect(forceSlide.primary.href).toBe("/force");
  // Force sayfasinda tek dugme (Teklif Al yok).
  expect(forceSlide.secondary).toBeUndefined();

  await page.goto("/");
  await expect(page.locator("header nav > *").first()).toHaveText("FORCE");
  const carousel = page.locator('section[aria-roledescription="carousel"]');
  await carousel.getByRole("button", { name: "Force Serisi" }).click();
  await carousel.getByRole("link", { name: forceSlide.primary.label }).click();
  await expect(page).toHaveURL(/\/force$/);
  await expect(page.getByRole("heading", { level: 1, name: "Zenweld Force Serisi", exact: true })).toBeVisible();
  // Garanti vurgusu (K-114): Garantini Baslat, veritabani modundaki Garanti Kaydi'ni acar.
  const warranty = page.getByRole("complementary", { name: /2\syıl garantili.*Force bayiden al, \+1\syıl\skazan/ });
  await expect(warranty).toBeVisible();
  await warranty.getByRole("link", { name: /Garantini Başlat/ }).click();
  await expect(page).toHaveURL(/\/garanti\/kayit$/);
  expect(problems).toEqual([]);
});
