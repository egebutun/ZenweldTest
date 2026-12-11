import { tr } from "@zenweld/i18n";
import { closeDatabase, expect, holdRefresh, panelLogin, rowField, sql, test } from "./yardimci";

/**
 * PANEL › MAGAZA AYARLARI VERITABANINDA, ADIM 5.1 (Asama 5, 5. alan;
 * KARARLAR K-99)
 *
 * Kargo ve Ödeme sekmesi sunucuya yazilir ve sitede hemen gecerli olur.
 * E-posta adresleri: eposta.spec.ts.
 */

const shippingFee = async () =>
  (await sql<{ value: { shippingFee: number } }>("SELECT value FROM settings WHERE key = 'shop'"))[0].value.shippingFee;

test.afterAll(closeDatabase);

test("Kargo ve Ödeme: kargo ücreti kaydedilir ve sitede hemen geçerli olur; hemen ardından eski haline döner (kendi kaydı uyarı vermez)", async ({
  page,
  request,
}) => {
  const original = await shippingFee();
  await panelLogin(page);
  await page.goto("/yonetim/magaza");
  // Kayittan sonraki yenileme bekletilir: hemen ardindan yapilan donus ezilmemeli.
  const release = await holdRefresh(page, "/yonetim/magaza");
  const fee = rowField(page.locator("body"), "Kargo ücreti (₺, KDV dahil)");
  await fee.fill("151.37");
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByText("Mağaza ayarları kaydedildi.")).toBeVisible();
  await expect.poll(shippingFee).toBe(151.37);
  // Site sepet hesabinda ayari sayfa cercevesinden alir.
  expect(await (await request.get("/sepet")).text()).toMatch(/shippingFee\\?":151\.37/);

  await fee.fill(String(original));
  release();
  await expect(page.getByRole("button", { name: "Kaydet", exact: true })).toBeEnabled();
  await expect(fee).toHaveValue(String(original));
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect.poll(shippingFee).toBe(original);
  await expect(page.getByText(tr.panel.staleRecord)).toHaveCount(0);
  await expect(page.getByText("Kaydedilmemiş değişiklikler var.", { exact: false })).toHaveCount(0);
  const audit = await sql<{ changes: { shippingFee: [number, number] } }>(
    "SELECT changes FROM audit_log WHERE entity_type = 'settings' AND entity_id = 'shop' ORDER BY id DESC LIMIT 2",
  );
  expect(audit.map((a) => a.changes.shippingFee).reverse()).toEqual([
    [original, 151.37],
    [151.37, original],
  ]);
});

test("oturumsuz ayar isteği reddedilir", async ({ request }) => {
  const answer = await request.post("/api/yonetim/ayarlar/magaza", { data: { shop: {} } });
  expect([answer.status(), (await answer.json()).error]).toEqual([401, tr.panel.sessionEnded]);
});
