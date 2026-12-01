import { writeFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { demoAccount, field } from "../e2e/yardimci";
import { closeDatabase, expect, sql, test } from "./yardimci";

/**
 * TEKNIK SERVIS MODULU SUNUCUDA, ADIM 2.1: SERI NUMARALARI (docs/SUNUCU.md ›
 * 11 › SAP seri numarasi okuma; IS-KURALLARI › 29, KARARLAR K-132)
 *
 * Veritabani modunda seri numaralari SAP okuma isiyle (deneme dosyasi) gelir;
 * panel eslesmeyeni duzeltir ve SAP'ta olmayan makineyi elle ekler (panelden
 * dosya yuklenmez). Testler kendi seri numaralarini kullanir ve arkasini
 * temizler.
 */
test.describe.configure({ mode: "serial" });

const admin = demoAccount("Yönetici");
const stamp = Date.now();
const S = (n: number | string) => `E2E-${stamp}-${n}`;
const key = { authorization: `Bearer ${process.env.CRON_SECRET}` };

test.afterAll(async () => {
  await sql("DELETE FROM machine_serials WHERE serial_number LIKE $1", [`E2E-${stamp}-%`]);
  await closeDatabase();
});

async function panelLogin(page: Page) {
  await page.goto("/yonetim/giris");
  await page.fill("#admin-email", admin.email);
  await page.fill("#admin-password", admin.password);
  await page.locator("form button[type=submit]").click();
  await expect(page.getByRole("button", { name: "Çıkış" })).toBeVisible();
}

const row = (page: Page, serial: string) => page.locator(`[data-seri-no="${serial}"]`);
const stored = (serial: string) =>
  sql<{ product_id: string | null; buyer_kind: string; dealer_id: string | null; source: string; sold_at: string | null }>(
    "SELECT product_id, buyer_kind, dealer_id, source, sold_at::text AS sold_at FROM machine_serials WHERE serial_number = $1",
    [serial],
  );

test("SAP okuma ucu: anahtarla çalışır; deneme dosyasını okur; bozuk okumada kayıtlara dokunulmaz", async ({ request, page }) => {
  // Anahtarsiz ya da yanlis anahtarla calismaz.
  expect((await request.post("/api/sap/seri")).status()).toBe(401);
  expect((await request.post("/api/sap/seri", { headers: { authorization: "Bearer yanlis" } })).status()).toBe(401);

  const [dealer] = await sql<{ id: string; tax_number: string }>("SELECT id, tax_number FROM dealers WHERE tax_number IS NOT NULL ORDER BY id LIMIT 1");
  // Alicinin turu SAP kaydinda yazar: biri bayiye, biri fiziki satisla dogrudan son kullaniciya.
  await writeFile(
    process.env.SAP_SERI_DOSYASI!,
    "seri;kod;ad;tarih;belge;alici;vkn;siparis;tur\n" +
      `${S(1)};ZW30100000001;Ultimate 255 MMA;05.11.2026;SF-1;Bayi;${dealer.tax_number};;bayi\n` +
      `${S(2)};ZW39900000009;Sitede Olmayan Makine;06.11.2026;SF-2;Örnek A.Ş.;4800000011;;son kullanıcı\n`,
  );
  const read = await request.post("/api/sap/seri", { headers: key });
  expect(read.status()).toBe(200);
  expect(await read.json()).toMatchObject({ ok: true, satir: 2, eklenen: 2, guncellenen: 0 });
  expect(await stored(S(1))).toEqual([{ product_id: expect.any(String), buyer_kind: "dealer", dealer_id: dealer.id, source: "sap", sold_at: "2026-11-05" }]);
  expect(await stored(S(2))).toEqual([{ product_id: null, buyer_kind: "customer", dealer_id: null, source: "sap", sold_at: "2026-11-06" }]);

  // Bozuk okuma (okunamayan tarih; alici turu yazmayan satir): hata doner, kayitlar oldugu gibi kalir.
  await writeFile(process.env.SAP_SERI_DOSYASI!, `seri;kod;tarih;tur\n${S(1)};ZW30100000001;31.02.2026;bayi\n${S(3)};ZW30100000001;;bayi\n`);
  const failed = await request.post("/api/sap/seri", { headers: key });
  expect(failed.status()).toBe(502);
  expect((await failed.json()).error).toBe(`${S(1)}: tarih okunamadı (31.02.2026).`);
  await writeFile(process.env.SAP_SERI_DOSYASI!, `seri;kod;tarih;tur\n${S(1)};ZW30100000001;05.11.2026;bayi\n${S(3)};ZW30100000001;;\n`);
  const untyped = await request.post("/api/sap/seri", { headers: key });
  expect(untyped.status()).toBe(502);
  expect((await untyped.json()).error).toBe(`${S(3)}: alıcı türü boş (bayi ya da son kullanıcı).`);
  expect(await stored(S(3))).toEqual([]);
  expect((await stored(S(1)))[0].sold_at).toBe("2026-11-05");

  // Ekran: SAP kaydi, son okuma bilgisi; SAP kaydi silinmez.
  await panelLogin(page);
  await page.goto(`/yonetim/seri-numaralari?ara=E2E-${stamp}`);
  await expect(page.locator("[data-son-okuma]")).toContainText("başarısız");
  await expect(row(page, S(1))).toContainText("Ultimate 255 MMA");
  await expect(row(page, S(1))).toContainText("SAP");
  await expect(row(page, S(2))).toContainText("Ürün eşleşmedi");
  await expect(row(page, S(2))).toContainText("Son kullanıcı");
  await expect(page.getByRole("button", { name: `${S(2)} sil` })).toHaveCount(0);
  // Urunu koddan, bayisi VKN'den bulunmus SAP kaydinda duzenlenecek bir sey yoktur.
  await expect(page.getByRole("button", { name: `${S(1)} düzenle` })).toHaveCount(0);
  // Kodu eslesmeyen kayitta yalnizca urun secilir; alicinin turu SAP'taki kalir.
  const dialog = page.getByRole("dialog");
  await page.getByRole("button", { name: `${S(2)} düzenle` }).click();
  await expect(field(dialog, "Alıcı türü")).toBeDisabled();
  await expect(field(dialog, "Alıcı türü")).toHaveValue("customer");
  await field(dialog, "Ürün").selectOption({ label: "Ultimate 255 MMA Elektrot Kaynak Makinesi" });
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toBeHidden();
  await expect(row(page, S(2))).toContainText("Ultimate 255 MMA");
  expect(await stored(S(2))).toEqual([{ product_id: expect.any(String), buyer_kind: "customer", dealer_id: null, source: "sap", sold_at: "2026-11-06" }]);

  // Sonraki dogru okuma: elle secilen urun korunur (kod eslesmiyor); tur ve bayi SAP'tan gelir.
  await writeFile(process.env.SAP_SERI_DOSYASI!, `seri;kod;tarih;vkn;tur\n${S(2)};ZW39900000009;07.11.2026;${dealer.tax_number};bayi\n`);
  expect(await (await request.post("/api/sap/seri", { headers: key })).json()).toMatchObject({ ok: true, eklenen: 0, guncellenen: 1 });
  expect(await stored(S(2))).toEqual([{ product_id: expect.any(String), buyer_kind: "dealer", dealer_id: dealer.id, source: "sap", sold_at: "2026-11-07" }]);
  await page.reload();
  await expect(page.locator("[data-son-okuma]")).toContainText("1 satır");
});

test("panel: elle ekleme ve silme veritabanına yazar; işlem kaydına düşer; dosya yükleme yok", async ({ page, request }) => {
  page.on("dialog", (d) => d.accept());
  // Yonetici oturumu olmadan uclar calismaz.
  for (const action of ["seri", "seri-sil", "seri-esle"]) {
    expect((await request.post(`/api/yonetim/teknik-servis/${action}`, { data: {} })).status(), action).toBe(401);
  }

  await panelLogin(page);
  await page.goto("/yonetim/seri-numaralari");
  // Kayitlar SAP okumasindan gelir: panelde dosya yukleme yoktur.
  await expect(page.getByRole("button", { name: "Seri no ekle" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Dosya yükle" })).toHaveCount(0);
  await expect(page.locator('input[type="file"]')).toHaveCount(0);

  // Elle ekleme: SAP'tan gelmis seri numarasi yeniden eklenemez.
  const dialog = page.getByRole("dialog");
  await page.getByRole("button", { name: "Seri no ekle" }).click();
  await field(dialog, "Seri numarası").fill(S(1));
  await field(dialog, "Ürün").selectOption({ label: "Ultimate 255 MMA Elektrot Kaynak Makinesi" });
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toContainText("Bu seri numarası zaten kayıtlı.");
  await field(dialog, "Seri numarası").fill(S(12));
  await field(dialog, "Çıkış tarihi").fill("2026-11-12");
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toBeHidden();
  expect(await stored(S(12))).toEqual([{ product_id: expect.any(String), buyer_kind: "dealer", dealer_id: null, source: "panel", sold_at: "2026-11-12" }]);

  await page.goto(`/yonetim/seri-numaralari?ara=E2E-${stamp}-1`);
  await expect(row(page, S(12))).toContainText("12.11.2026");
  await expect(row(page, S(12))).toContainText("Panel");
  await page.getByRole("button", { name: `${S(12)} sil` }).click();
  await expect(row(page, S(12))).toHaveCount(0);
  expect(await stored(S(12))).toEqual([]);
  expect(await sql("SELECT action FROM audit_log WHERE entity_type = 'machine_serials' AND entity_label = $1 ORDER BY id", [S(12)])).toEqual([
    { action: "create" },
    { action: "delete" },
  ]);
  // Sayfaya giden veride yalnizca bu sayfanin kayitlari var (50'ser).
  await page.goto("/yonetim/seri-numaralari");
  await expect(page.locator("[data-seri-no]")).toHaveCount(50);
});

test("Bayiler: VKN veritabanına yazılır", async ({ page }) => {
  await panelLogin(page);
  await page.goto("/yonetim/bayiler");
  const dialog = page.getByRole("dialog");
  await page.locator("tr", { hasText: "Başak Hırdavat" }).getByRole("button", { name: "Düzenle" }).click();
  const vkn = field(dialog, "Vergi Kimlik No (VKN)");
  const original = await vkn.inputValue();
  expect(original).toMatch(/^\d{10}$/);
  await vkn.fill("12345");
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toContainText("Vergi kimlik numarası 10 haneli");
  await vkn.fill("5550000001");
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toBeHidden();
  expect(await sql("SELECT tax_number FROM dealers WHERE name = 'Başak Hırdavat'")).toEqual([{ tax_number: "5550000001" }]);
  // Eski haline doner.
  await sql("UPDATE dealers SET tax_number = $1 WHERE name = 'Başak Hırdavat'", [original]);
});
