import type { Page } from "@playwright/test";
import { demoAccount, field, serviceAccount } from "../e2e/yardimci";
import { closeDatabase, expect, sql, test } from "./yardimci";

/**
 * YEDEK PARCA, PATLAK SEMA VE MALIYET LISTESI VERITABANINDA (KARARLAR
 * K-140, K-141, K-147)
 *
 * Sembolik parca ve semalar tablolardan okunur. Merkez servis ustlendigi
 * talepte semadan parcayi secip nedenle ekler: satir service_request_parts'a
 * ve islem kaydina yazilir; panelde salt okunur gorunur. Servis oturumu test
 * sonunda kapatilir. Panelde sema eklenir, gorseli dosya deposuna yuklenir,
 * numaranin yeri isaretlenir; numaralar Excel'le de yuklenir (K-151).
 * (Demo modundaki hali: tests/e2e/yedek-parca.spec.ts.)
 */
test.describe.configure({ mode: "serial" });

const admin = demoAccount("Yönetici");
const center = serviceAccount("Merkez Servis");

test.afterAll(async () => {
  await sql("DELETE FROM schematics WHERE title LIKE 'E2E %'");
  await sql("DELETE FROM service_request_parts WHERE actor LIKE 'Zenweld Merkez Servis%' AND note = 'e2e'");
  await sql("DELETE FROM service_sessions WHERE account_id IN (SELECT id FROM service_accounts WHERE username = $1)", [center.username]);
  await closeDatabase();
});

async function panelLogin(page: Page) {
  await page.goto("/yonetim/giris");
  await page.fill("#admin-email", admin.email);
  await page.fill("#admin-password", admin.password);
  await page.locator("form button[type=submit]").click();
  await expect(page.getByRole("button", { name: "Çıkış" })).toBeVisible();
}

test("merkez servis şemadan Dijital paneli seçip nedenle ekler; satır ve işlem kaydı veritabanında; panelde salt okunur", async ({ page, problems }) => {
  const [request] = await sql<{ id: string; code: string }>(
    "SELECT id, code FROM service_requests WHERE service_center AND status IN ('accepted', 'inspecting', 'in-progress') AND product_id IS NOT NULL ORDER BY created_at DESC LIMIT 1",
  );
  await page.goto("/teknik-servis/giris");
  await field(page, "Kullanıcı adı").fill(center.username);
  await field(page, "Şifre").fill(center.password);
  await page.getByRole("button", { name: "Giriş Yap" }).click();
  await expect(page).toHaveURL(/\/teknik-servis\/?$/);

  await page.goto(`/teknik-servis/talepler/${request.id}`);
  const list = page.locator("[data-maliyet-listesi]");
  await list.getByRole("button", { name: "Şemadan parça ekle" }).click();
  await list.locator('[data-sema-numara="1"]').hover();
  await expect(list.locator('[data-sema-onizleme="1"]')).toContainText("Dijital panel");
  await list.locator('[data-sema-numara="1"]').click();
  const picked = list.locator('[data-secilen-parca="YP-0001"]');
  await picked.getByRole("button", { name: "Maliyet listesine ekle" }).click();
  await expect(list).toContainText("Değişim nedenini seçin.");
  await picked.getByLabel("Değişim nedeni").selectOption("uretim-hatasi");
  await picked.getByRole("textbox", { name: "Açıklama" }).fill("e2e");
  await picked.getByRole("button", { name: "Maliyet listesine ekle" }).click();
  await expect(list.locator('[data-maliyet-satiri="YP-0001"]')).toBeVisible();
  await expect(list.locator('[data-maliyet-satiri="YP-0001"] [data-garanti-etkisi]')).toHaveText("Garanti kapsamında");

  expect(await sql("SELECT code, name, unit_price, quantity, reason, note, actor FROM service_request_parts WHERE request_id = $1", [request.id])).toEqual([
    { code: "YP-0001", name: "Dijital panel", unit_price: "1000.00", quantity: 1, reason: "uretim-hatasi", note: "e2e", actor: "Zenweld Merkez Servis · Murat Kaya" },
  ]);
  const [audit] = await sql<{ action: string; entity_label: string }>(
    "SELECT action, entity_label FROM audit_log WHERE entity_type = 'service_request_parts' ORDER BY id DESC LIMIT 1",
  );
  expect(audit).toEqual({ action: "create", entity_label: request.code });
  await page.getByRole("button", { name: "Çıkış" }).click();
  await expect(page).toHaveURL(/\/teknik-servis\/giris$/);

  await panelLogin(page);
  await page.goto("/yonetim/servis-talepleri");
  await page.locator(`tr[data-servis-kaydi="${request.code}"]`).click();
  const panelList = page.locator(`[data-servis-detay="${request.code}"] [data-maliyet-listesi]`);
  await expect(panelList.locator('[data-maliyet-satiri="YP-0001"]')).toBeVisible();
  await expect(panelList.getByRole("button", { name: "Sil" })).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("panel › Yedek Parça ve Şemalar veritabanından: parça, modelleri ve şema", async ({ page, problems }) => {
  const [{ models }] = await sql<{ models: number }>("SELECT count(*)::int AS models FROM spare_part_models WHERE part_id = 'yp-dijital-panel'");
  const [{ sheets }] = await sql<{ sheets: number }>("SELECT count(*)::int AS sheets FROM schematics");
  await panelLogin(page);
  await page.goto("/yonetim/yedek-parcalar");
  await expect(page.getByText(`1 parça · ${sheets} patlak şema`)).toBeVisible();
  const row = page.locator('[data-yedek-parca="YP-0001"]');
  await expect(row).toContainText("1.000");
  await expect(row.getByRole("button", { name: `${models} model` })).toBeVisible();
  const [product] = await sql<{ product_id: string }>("SELECT product_id FROM schematics ORDER BY product_id LIMIT 1");
  await page.getByLabel("Model").selectOption(product.product_id);
  await page.locator(`[data-model-parcalari="${product.product_id}"] [data-sema-numara="1"]`).hover();
  await expect(page.locator('[data-sema-onizleme="1"]')).toContainText("Dijital panel");
  expect(problems).toEqual([]);
});

test("panel › Excel'le yükleme veritabanına yazar: yeni parça ve modelleri", async ({ page, problems }) => {
  const [m1] = await sql<{ id: string; sku: string }>("SELECT p.id, p.sku FROM products p JOIN schematics s ON s.product_id = p.id ORDER BY p.id LIMIT 1");
  await panelLogin(page);
  await page.goto("/yonetim/yedek-parcalar");
  const box = page.locator("[data-excel-yukle]");
  await box.getByLabel("Yedek parça dosyası").setInputFiles({
    name: "parcalar.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(`Parça Kodu;Parça Adı;Fiyat (KDV dahil);Modeller\nE2E-YP-1;Deneme fanı;350,50;${m1.sku}\n`),
  });
  await expect(box.locator("[data-yukleme-onizleme]")).toContainText("1 yeni parça");
  await box.getByRole("button", { name: "Yükle" }).click();
  await expect(box).toContainText("Yüklendi: 1 yeni parça");
  expect(await sql("SELECT p.name, p.price, m.product_id FROM spare_parts p JOIN spare_part_models m ON m.part_id = p.id WHERE p.code = 'E2E-YP-1'")).toEqual([
    { name: "Deneme fanı", price: "350.50", product_id: m1.id },
  ]);
  await sql("DELETE FROM spare_parts WHERE code = 'E2E-YP-1'");
  expect(problems).toEqual([]);
});

/** 1x1 PNG. */
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

test("panel › şema veritabanına yazar: görsel dosya deposuna, numara ve yeri tabloya, işlem kaydına; Excel'le numara", async ({ page, problems }) => {
  const [m1] = await sql<{ id: string; sku: string }>("SELECT p.id, p.sku FROM products p JOIN spare_part_models m ON m.product_id = p.id WHERE m.part_id = 'yp-dijital-panel' ORDER BY p.id LIMIT 1");
  await panelLogin(page);
  await page.goto("/yonetim/yedek-parcalar");
  await page.getByLabel("Model").selectOption(m1.id);
  const model = page.locator(`[data-model-parcalari="${m1.id}"]`);
  await model.getByLabel("Yeni şemanın adı").fill("E2E Gövde");
  await model.getByRole("button", { name: "Şema ekle" }).click();
  const box = model.locator('[data-sema-kutusu="E2E Gövde"]');
  await expect(box.locator("[data-sema-gorsel-yok]")).toBeVisible();

  await box.getByLabel("E2E Gövde görseli").setInputFiles({ name: "sema.png", mimeType: "image/png", buffer: PNG });
  await expect(box).toContainText("Şemanın görseli kaydedildi.");
  const image = box.locator("[data-sema] img");
  await expect(image).toHaveAttribute("src", /^\/dosya\/gorsel\//);
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);

  await box.getByRole("combobox", { name: "Parça", exact: true }).selectOption({ label: "YP-0001 · Dijital panel" });
  await box.getByRole("button", { name: "Numara ekle" }).click();
  // Gorsel varken eklenen numaranin yeri hemen isaretlenir.
  await expect(box.locator("[data-isaretleme-notu]")).toContainText("1 numarasının yerini işaretlemek için");
  await expect(box.locator('[data-sema-isaretleme="1"]')).toBeVisible();
  const size = (await image.boundingBox())!;
  await image.click({ position: { x: size.width * 0.75, y: size.height * 0.25 } });
  await expect(box).toContainText("1 numarasının yeri kaydedildi.");
  await expect(box.locator('[data-sema-satiri="1"]')).toContainText("İşaretli");

  const [row] = await sql<{ id: string; image_url: string; x: string; y: string }>(
    "SELECT s.id, s.image_url, p.x, p.y FROM schematics s JOIN schematic_parts p ON p.schematic_id = s.id WHERE s.title = 'E2E Gövde' AND p.number = 1",
  );
  expect(row.image_url).toMatch(/^\/dosya\/gorsel\/\d{4}\/\d{2}\/[0-9a-f]{16}\.png$/);
  expect(Number(row.x)).toBeCloseTo(75, 0);
  expect(Number(row.y)).toBeCloseTo(25, 0);
  expect(await sql("SELECT action, changes FROM audit_log WHERE entity_type = 'schematics' AND entity_id = $1 ORDER BY id", [row.id])).toEqual([
    { action: "create", changes: { title: "E2E Gövde" } },
    { action: "update", changes: { imageUrl: [null, row.image_url] } },
    { action: "update", changes: { eklenen: [1] } },
    { action: "update", changes: { yer: [1] } },
  ]);

  // Numaralar Excel'le: yeni sema gorselsiz acilir; var olanin yeri korunur.
  const excel = page.locator("[data-sema-excel]");
  await excel.getByLabel("Şema numaraları dosyası").setInputFiles({
    name: "sema.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(`Model;Şema Adı;Numara;Parça Kodu\n${m1.sku};E2E Gövde;1;YP-0001\n${m1.sku};E2E Gövde;2;YP-0001\n${m1.sku};E2E Ön panel;1;YP-0001\n`),
  });
  await expect(excel.locator("[data-sema-onizleme]")).toContainText("1 yeni şema, 2 numara eklenecek, 0 numaranın parçası değişecek, 1 değişmeyecek");
  await excel.getByRole("button", { name: "Yükle" }).click();
  await expect(excel).toContainText("Yüklendi: 1 yeni şema, 2 numara eklendi");
  expect(
    await sql("SELECT s.title, s.image_url IS NULL AS no_image, p.number, p.x IS NULL AS unplaced FROM schematics s JOIN schematic_parts p ON p.schematic_id = s.id WHERE s.title LIKE 'E2E %' ORDER BY s.title, p.number"),
  ).toEqual([
    { title: "E2E Gövde", no_image: false, number: 1, unplaced: false },
    { title: "E2E Gövde", no_image: false, number: 2, unplaced: true },
    { title: "E2E Ön panel", no_image: true, number: 1, unplaced: true },
  ]);
  await expect(model.locator('[data-sema-kutusu="E2E Ön panel"] [data-sema-gorsel-yok]')).toBeVisible();

  page.once("dialog", (d) => void d.accept());
  await model.locator('[data-sema-kutusu="E2E Ön panel"]').getByRole("button", { name: "Şemayı sil" }).click();
  await expect(model.locator('[data-sema-kutusu="E2E Ön panel"]')).toHaveCount(0);
  expect(await sql("SELECT count(*)::int AS n FROM schematics WHERE title = 'E2E Ön panel'")).toEqual([{ n: 0 }]);
  expect(problems).toEqual([]);
});
