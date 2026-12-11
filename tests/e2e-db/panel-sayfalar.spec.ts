import { uploadTypeError } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { closeDatabase, expect, holdRefresh, panelLogin, rowField, sql, test } from "./yardimci";

/**
 * PANEL › YASAL METINLER, BELGELER, SAYFA SEO VE GÖRÜNÜM VERITABANINDA,
 * ADIM 5.3 (Asama 5, 5. alan; KARARLAR K-99, K-104)
 *
 * Bu ekranlar veritabanindan okunur ve yazilir; kayit sitede hemen gorunur.
 * Belgenin dosyasi dosya deposuna yuklenir (DOSYA_KLASORU,
 * scripts/e2e-db.mts; K-108); depo ayarli degilse adres girilir (K-104).
 */

const stamp = Date.now();
const DOC = { title: `Deneme MSDS ${stamp}`, file: `Deneme MSDS ${stamp}.pdf` };
const PDF = Buffer.from("%PDF-1.4\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF\n");

test.afterAll(async () => {
  await sql("DELETE FROM documents WHERE title LIKE $1", [`Deneme MSDS ${stamp}%`]);
  await closeDatabase();
});

test("yasal metin: başlık kaydedilir ve sitede görünür; hemen ardından eski haline döner (kendi kaydı uyarı vermez)", async ({ page, request }) => {
  const [{ title: original }] = await sql<{ title: string }>("SELECT title FROM legal_pages WHERE id = 'kvkk'");
  const changed = `KVKK Deneme ${stamp}`;
  await panelLogin(page);
  await page.goto("/yonetim/yasal-metinler/kvkk");
  await page.getByRole("tab", { name: "Başlık", exact: true }).click();
  const title = rowField(page.locator("body"), "Başlık");
  await title.fill(changed);
  await page.getByRole("button", { name: "Değişiklikleri Kaydet" }).click();
  await expect(page.getByText("Metin kaydedildi.")).toBeVisible();
  expect(await (await request.get("/yasal/kvkk")).text()).toContain(changed);

  await title.fill(original);
  // Ilk kaydin mesaji ekranda durur; ikinci kaydin sunucu yaniti beklenir.
  const second = page.waitForResponse((r) => r.url().endsWith("/api/yonetim/icerik/yasal-metin"));
  await page.getByRole("button", { name: "Değişiklikleri Kaydet" }).click();
  expect((await (await second).json()).ok).toBe(true);
  await expect(page.getByText("Metin kaydedildi.")).toBeVisible();
  await expect(page.getByText(tr.panel.staleRecord)).toHaveCount(0);
  expect((await sql<{ title: string }>("SELECT title FROM legal_pages WHERE id = 'kvkk'"))[0].title).toBe(original);
  const audit = await sql<{ action: string }>("SELECT action FROM audit_log WHERE entity_type = 'legal_pages' AND entity_id = 'kvkk' ORDER BY id DESC LIMIT 2");
  expect(audit.map((a) => a.action)).toEqual(["update", "update"]);
});

test("Sayfa SEO: başlık sayfada görünür; Varsayılana dön ile satır silinir", async ({ page, request }) => {
  await sql("DELETE FROM page_seo WHERE path = '/msds'");
  const changed = `MSDS Deneme ${stamp}`;
  await panelLogin(page);
  await page.goto("/yonetim/sayfa-seo");
  await page.getByRole("button", { name: "MSDS düzenle" }).click();
  const dialog = page.getByRole("dialog");
  await rowField(dialog, "Sayfa Başlığı").fill(changed);
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toHaveCount(0);
  expect(await sql("SELECT title FROM page_seo WHERE path = '/msds'")).toEqual([{ title: changed }]);
  expect(await (await request.get("/msds")).text()).toContain(`<title>${changed}</title>`);

  await expect(page.getByRole("button", { name: "MSDS düzenle" })).toBeEnabled();
  await page.getByRole("button", { name: "MSDS düzenle" }).click();
  await dialog.getByRole("button", { name: "Varsayılana dön" }).click();
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(async () => (await sql("SELECT 1 FROM page_seo WHERE path = '/msds'")).length).toBe(0);
  expect(await (await request.get("/msds")).text()).not.toContain(changed);
});

test("belgeler: dosya depoya yüklenir; eklenen belge sitede görünür ve açılır; yayından kaldırılır; silinir", async ({ page, request }) => {
  await panelLogin(page);
  await page.goto("/yonetim/belgeler");
  await page.getByRole("button", { name: "Belge Ekle" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(tr.panel.documentUploadDisabled)).toHaveCount(0);

  // Dosya secilmeden kaydedilmez; secilince (baslik bossa) baslik dosya adindan dolar.
  await rowField(dialog, "Başlık").fill("Geçici");
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog.getByText("Dosya seçin.")).toBeVisible();
  await rowField(dialog, "Başlık").fill("");
  // Kabul edilmeyen dosya: icerigi PDF degil.
  await dialog.locator("input[type=file]").setInputFiles({ name: "sahte.pdf", mimeType: "application/pdf", buffer: Buffer.from("<html></html>") });
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog.getByText(uploadTypeError("belge"))).toBeVisible();
  await dialog.locator("input[type=file]").setInputFiles({ name: DOC.file, mimeType: "application/pdf", buffer: PDF });
  await expect(rowField(dialog, "Başlık")).toHaveValue(DOC.title);
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toHaveCount(0);

  const [doc] = await sql<{ id: string; file_key: string; file_name: string; mime_type: string; size_bytes: string }>(
    "SELECT id, file_key, file_name, mime_type, size_bytes FROM documents WHERE title = $1",
    [DOC.title],
  );
  const fileName = `Deneme-MSDS-${stamp}.pdf`;
  expect(doc.file_key).toMatch(new RegExp(`^/dosya/belge/\\d{4}/\\d{2}/[0-9a-f]{16}/${fileName}$`));
  expect([doc.file_name, doc.mime_type, doc.size_bytes]).toEqual([fileName, "application/pdf", String(PDF.length)]);
  const row = page.locator("tr", { hasText: DOC.title });
  await expect(row.getByText(fileName)).toBeVisible();
  // Yukleme islem kaydinda.
  const uploads = await sql<{ entity_label: string }>("SELECT entity_label FROM audit_log WHERE entity_type = 'files' AND entity_id = $1", [
    doc.file_key.slice("/dosya/".length),
  ]);
  expect(uploads).toEqual([{ entity_label: DOC.file }]);

  const site = await page.context().newPage();
  await site.goto("/msds");
  await expect(site.getByText(DOC.title)).toBeVisible();
  // Belge kendi adresinde yeni sekmede acilir; dosya depodan gelir.
  const [opened] = await Promise.all([site.waitForEvent("popup"), site.locator("li", { hasText: DOC.title }).getByRole("button", { name: "Görüntüle" }).click()]);
  // Yeni sekmenin adresi yuklemeyle gelir; once beklenir (hemen okununca bos olabiliyor).
  await opened.waitForURL((url) => url.pathname === doc.file_key);
  await opened.close();
  const served = await request.get(doc.file_key);
  expect([served.status(), served.headers()["content-type"], served.headers()["content-disposition"]]).toEqual([
    200,
    "application/pdf",
    `inline; filename="${fileName}"`,
  ]);
  expect(Buffer.from(await served.body()).equals(PDF)).toBe(true);

  await row.getByTitle("Yayından kaldır").click();
  await expect.poll(async () => (await sql<{ active: boolean }>("SELECT active FROM documents WHERE id = $1", [doc.id]))[0].active).toBe(false);
  expect(await (await request.get("/msds")).text()).not.toContain(DOC.title);

  page.once("dialog", (d) => {
    expect(d.message()).toBe(`"${DOC.title}" silinsin mi?`);
    void d.accept();
  });
  await row.getByTitle("Sil").click();
  await expect.poll(async () => (await sql("SELECT id FROM documents WHERE id = $1", [doc.id])).length).toBe(0);
  const audit = await sql<{ action: string }>("SELECT action FROM audit_log WHERE entity_type = 'documents' AND entity_id = $1 ORDER BY id", [doc.id]);
  expect(audit.map((a) => a.action)).toEqual(["create", "update", "delete"]);
  await site.close();
});

test("belgeler: ürün seçimi veritabanındaki ürünlerden gelir", async ({ page }) => {
  // Urunun adi yalnizca veritabaninda degisir; Belge Ekle penceresi yeni adi gosterir.
  const [product] = await sql<{ id: string; name: string; sku: string }>("SELECT id, name, sku FROM products ORDER BY name LIMIT 1");
  const name = `Belge Ürünü ${stamp}`;
  await sql("UPDATE products SET name = $2 WHERE id = $1", [product.id, name]);
  try {
    await panelLogin(page);
    await page.goto("/yonetim/belgeler");
    await page.getByRole("button", { name: "Belge Ekle" }).click();
    await expect(rowField(page.getByRole("dialog"), "Ürün").locator(`option[value="${product.id}"]`)).toHaveText(`${name} · ${product.sku}`);
  } finally {
    await sql("UPDATE products SET name = $2 WHERE id = $1", [product.id, product.name]);
  }
});

test("belge sayfası: açıklama kaydedilir ve sitede görünür; eski haline döner", async ({ page, request }) => {
  const [{ subtitle: original }] = await sql<{ subtitle: string }>("SELECT subtitle FROM document_pages WHERE section = 'msds'");
  const changed = `MSDS açıklama ${stamp}`;
  await panelLogin(page);
  await page.goto("/yonetim/belgeler");
  const text = rowField(page.locator("body"), "Açıklama");
  await text.fill(changed);
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByText("Kaydedildi", { exact: true })).toBeVisible();
  expect(await (await request.get("/msds")).text()).toContain(changed);

  await text.fill(original);
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect.poll(async () => (await sql<{ subtitle: string }>("SELECT subtitle FROM document_pages WHERE section = 'msds'"))[0].subtitle).toBe(original);
  await expect(page.getByText(tr.panel.staleRecord)).toHaveCount(0);
});

test("Görünüm: yanlış renk kaydedilmez; punto kaydedilir ve eski haline döner", async ({ page }) => {
  const read = async () => (await sql<{ value: { headingSize: number; bodyColor: string } }>("SELECT value FROM settings WHERE key = 'rich_text'"))[0].value;
  const original = await read();
  await panelLogin(page);
  await page.goto("/yonetim/gorunum");
  const body = page.locator("body");
  const color = rowField(body, "Gövde rengi").locator("xpath=..").locator("input:not([type=color])");
  await color.fill("kırmızı");
  await page.getByRole("button", { name: "Ayarları Kaydet" }).click();
  await expect(page.getByText("Gövde rengi #RRGGBB biçiminde olmalı (örnek: #141619).")).toBeVisible();
  await color.fill(original.bodyColor);

  const size = page.locator("input[type=range]").first();
  await size.fill(String(original.headingSize === 20 ? 21 : 20));
  await page.getByRole("button", { name: "Ayarları Kaydet" }).click();
  await expect(page.getByText("Görünüm ayarları kaydedildi.")).toBeVisible();
  expect((await read()).headingSize).not.toBe(original.headingSize);

  await size.fill(String(original.headingSize));
  await page.getByRole("button", { name: "Ayarları Kaydet" }).click();
  await expect.poll(async () => (await read()).headingSize).toBe(original.headingSize);
  await expect(page.getByText(tr.panel.staleRecord)).toHaveCount(0);
});

test("Görünüm: kayıttan hemen sonra eski değere dönülürse, ekranın yenilenmesi bu düzeltmeyi ezmez (kayıt sırası)", async ({ page }) => {
  const read = async () => (await sql<{ value: { headingSize: number } }>("SELECT value FROM settings WHERE key = 'rich_text'"))[0].value;
  const original = (await read()).headingSize;
  const other = original === 20 ? 21 : 20;
  await panelLogin(page);
  await page.goto("/yonetim/gorunum");
  // Kayittan sonraki yenileme (sunucudan yeniden okuma) bekletilir: yavas baglantidaki gibi.
  const release = await holdRefresh(page, "/yonetim/gorunum");
  const size = page.locator("input[type=range]").first();
  const save = page.getByRole("button", { name: "Ayarları Kaydet" });
  await size.fill(String(other));
  await save.click();
  await expect(page.getByText("Görünüm ayarları kaydedildi.")).toBeVisible();
  await expect.poll(async () => (await read()).headingSize).toBe(other);
  // Yenileme gelmeden eski degere donulur; yenileme sonra gelir.
  await size.fill(String(original));
  release();
  await expect(save).toBeEnabled();
  await expect(size).toHaveValue(String(original));
  await save.click();
  await expect.poll(async () => (await read()).headingSize).toBe(original);
  await expect(page.getByText(tr.panel.staleRecord)).toHaveCount(0);
});

test("oturumsuz istekler reddedilir", async ({ request }) => {
  for (const path of ["/api/yonetim/icerik/belge-sil", "/api/yonetim/ayarlar/gorunum"]) {
    const answer = await request.post(path, { data: { id: "d1", updatedAt: "" } });
    expect([answer.status(), (await answer.json()).error]).toEqual([401, tr.panel.sessionEnded]);
  }
});
