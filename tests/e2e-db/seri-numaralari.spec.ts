import { DEALER_TAX_NUMBER_INVALID } from "@zenweld/data";
import { writeFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { demoAccount, field } from "../e2e/yardimci";
import { closeDatabase, expect, sql, test } from "./yardimci";

/**
 * TEKNIK SERVIS MODULU SUNUCUDA, ADIM 2.1: SERI NUMARALARI (docs/SUNUCU.md ›
 * 11 › SAP seri numarasi okuma; IS-KURALLARI › 29, KARARLAR K-132)
 *
 * Veritabani modunda (canli) seri numaralari yalnizca SAP okuma isiyle
 * (deneme dosyasi) gelir; sistemin arka plan verisidir, panelde ekrani
 * yoktur. Testler kendi seri numaralarini kullanir ve arkasini temizler.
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

const stored = (serial: string) =>
  sql<{ product_id: string | null; buyer_kind: string; dealer_id: string | null; sold_at: string | null }>(
    "SELECT product_id, buyer_kind, dealer_id, sold_at::text AS sold_at FROM machine_serials WHERE serial_number = $1",
    [serial],
  );

test("SAP okuma ucu: anahtarla çalışır; deneme dosyasını okur; bozuk okumada kayıtlara dokunulmaz", async ({ request }) => {
  // Anahtarsiz ya da yanlis anahtarla calismaz.
  expect((await request.post("/api/sap/seri")).status()).toBe(401);
  expect((await request.post("/api/sap/seri", { headers: { authorization: "Bearer yanlis" } })).status()).toBe(401);

  const [dealer] = await sql<{ id: string; tax_number: string }>("SELECT id, tax_number FROM dealers WHERE tax_number IS NOT NULL ORDER BY id LIMIT 1");
  // Alicinin turu SAP kaydinda yazar: biri bayiye, biri fiziki satisla dogrudan son kullaniciya.
  await writeFile(
    process.env.SAP_SERI_DOSYASI!,
    "seri;kod;ad;tarih;belge;alici;vkn;siparis;tur\n" +
      `${S(1)};ZW30100000001;Ultimate 255 MMA;05.11.2026;SF-1;Bayi;${dealer.tax_number};;bayi\n` +
      `${S(2)};ZW39900000009;Sitede Olmayan Makine;06.11.2026;SF-2;Örnek A.Ş.;4800000116;;son kullanıcı\n`,
  );
  const read = await request.post("/api/sap/seri", { headers: key });
  expect(read.status()).toBe(200);
  expect(await read.json()).toMatchObject({ ok: true, satir: 2, eklenen: 2 });
  expect(await stored(S(1))).toEqual([{ product_id: expect.any(String), buyer_kind: "dealer", dealer_id: dealer.id, sold_at: "2026-11-05" }]);
  expect(await stored(S(2))).toEqual([{ product_id: null, buyer_kind: "customer", dealer_id: null, sold_at: "2026-11-06" }]);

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
  const [last] = await sql<{ status: string }>("SELECT status FROM sap_sync_runs WHERE kind = 'serials' ORDER BY id DESC LIMIT 1");
  expect(last.status).toBe("failed");

  // Sonraki dogru okuma: tur ve bayi SAP'tan gelir.
  await writeFile(process.env.SAP_SERI_DOSYASI!, `seri;kod;tarih;vkn;tur\n${S(2)};ZW39900000009;07.11.2026;${dealer.tax_number};bayi\n`);
  expect(await (await request.post("/api/sap/seri", { headers: key })).json()).toMatchObject({ ok: true, eklenen: 0 });
  expect(await stored(S(2))).toEqual([{ product_id: null, buyer_kind: "dealer", dealer_id: dealer.id, sold_at: "2026-11-07" }]);
});

test("panelde Seri Numaraları ekranı ve işlemleri yoktur (arka plan verisi)", async ({ page, request }) => {
  await panelLogin(page);
  const menu = page.locator("#panel-menu");
  await menu.getByRole("button", { name: "Teknik Servis" }).click();
  await expect(menu.getByRole("link", { name: "Servis Hesapları" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Seri Numaraları" })).toHaveCount(0);
  // Panel sayfalari akisla gonderildigi icin yanit kodu degil, ekran denetlenir.
  await page.goto("/yonetim/seri-numaralari");
  await expect(page.getByText("Sayfa bulunamadı")).toBeVisible();
  await expect(page.locator("[data-seri-no]")).toHaveCount(0);
  // Panelin seri numarasi islemleri yoktur (yonetici oturumuyla da).
  for (const action of ["seri", "seri-sil", "seri-esle", "seri-dosya"]) {
    expect((await page.request.post(`/api/yonetim/teknik-servis/${action}`, { data: {} })).status(), action).toBe(404);
  }
  expect((await request.post("/api/yonetim/teknik-servis/seri", { data: {} })).status()).toBe(404);
});

test("Bayiler: VKN veritabanına yazılır", async ({ page }) => {
  await panelLogin(page);
  await page.goto("/yonetim/bayiler");
  const dialog = page.getByRole("dialog");
  await page.locator("tr", { hasText: "Başak Hırdavat" }).getByRole("button", { name: "Düzenle" }).click();
  const vkn = field(dialog, "Vergi Kimlik No (VKN)");
  const original = await vkn.inputValue();
  expect(original).toMatch(/^\d{10}$/);
  // Kisa numara ve bir hanesi yanlis numara sunucuda da kaydedilmez (kod incelemesi 4.1).
  for (const wrong of ["12345", "5550000017"]) {
    await vkn.fill(wrong);
    await dialog.getByRole("button", { name: "Kaydet" }).click();
    await expect(dialog).toContainText(DEALER_TAX_NUMBER_INVALID);
  }
  await vkn.fill("5550000016");
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(dialog).toBeHidden();
  expect(await sql("SELECT tax_number FROM dealers WHERE name = 'Başak Hırdavat'")).toEqual([{ tax_number: "5550000016" }]);
  // Eski haline doner.
  await sql("UPDATE dealers SET tax_number = $1 WHERE name = 'Başak Hırdavat'", [original]);
});
