import { isOpenRequest } from "@zenweld/data";
import { SESSION, expect, readDb, test } from "./yardimci";

/**
 * PANEL ANA SAYFASI (demo modu; docs/ADMIN-KULLANIM.md › 3; KARARLAR K-157)
 *
 * Iki sekme: Ana site ve Teknik Servis; donem Gun / Hafta / Ay / Yil.
 * Demo modunda ozet tarayicidaki veriyle, veritabani modundakiyle ayni
 * fonksiyonlarla hesaplanir (lib/admin-stats.ts, lib/service-stats.ts).
 * Veritabani modundaki hali: tests/e2e-db/panel-ana-sayfa.spec.ts.
 */
test.use({ storageState: SESSION.admin });

test("Ana site: dönem seçimi grafikleri değiştirir ve hatırlanır; işlem bekleyenler ve katalog tarayıcıdaki veriyi sayar", async ({ page, problems }) => {
  await page.goto("/yonetim");
  await expect(page.getByRole("tab", { name: "Ana site" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("radio", { name: "Ay" })).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("[data-donem]")).toContainText("Son 1 ay:");
  await expect(page.locator('[data-pano-karti="ciro"]')).toContainText("Günlük, KDV dahil");
  await expect(page.locator('[data-kpi="ciro"] [data-kpi-degeri]')).toHaveText(/^₺/);

  const db = await readDb(page);
  const pending = page.locator("[data-islem-bekleyenler]");
  await expect(pending.locator('[data-bekleyen="odeme"] [data-sayi]')).toHaveText(String(db.orders.filter((o) => o.status === "awaiting_payment").length));
  await expect(pending.locator('[data-bekleyen="teklif"] [data-sayi]')).toHaveText(String(db.quotes.filter((q) => q.status === "new").length));
  await expect(pending.locator('[data-bekleyen="odeme"]')).toHaveAttribute("href", "/yonetim/siparisler?durum=awaiting_payment");
  await expect(page.locator('[data-katalog="/yonetim/urunler"] [data-deger]')).toHaveText(String(db.products.filter((p) => p.active).length));
  await expect(page.locator('[data-pano-karti="son-siparisler"] tbody tr')).toHaveCount(6);

  await page.getByRole("radio", { name: "Yıl" }).click();
  await expect(page.locator('[data-pano-karti="ciro"]')).toContainText("Aylık, KDV dahil");
  await expect(page.locator("[data-donem]")).toContainText("Son 1 yıl:");

  await page.reload();
  await expect(page.getByRole("radio", { name: "Yıl" })).toHaveAttribute("aria-checked", "true");
  await expect(page.locator('[data-pano-karti="ciro"]')).toContainText("Aylık, KDV dahil");
  expect(problems).toEqual([]);
});

test("Teknik Servis sekmesi: adreste durur; özet, servis noktaları, parça değişimleri ve teknisyenler", async ({ page, problems }) => {
  await page.goto("/yonetim");
  await page.getByRole("tab", { name: "Teknik Servis" }).click();
  await expect(page).toHaveURL(/\/yonetim\?sekme=teknik-servis$/);
  await expect(page.getByRole("tab", { name: "Teknik Servis" })).toHaveAttribute("aria-selected", "true");

  const db = await readDb(page);
  await expect(page.locator('[data-kpi="acik-is"] [data-kpi-degeri]')).toHaveText(String(db.serviceRequests.filter(isOpenRequest).length));
  await expect(page.locator('[data-tablo="servis-noktalari"]')).toContainText("Zenweld Merkez Servis");

  // Ornek veride tamamlanan islerde parca ve teknisyen var (son 1 yil).
  await page.getByRole("radio", { name: "Yıl" }).click();
  await expect(page.locator('[data-tablo="parca-degisimleri"]')).toContainText("Dijital panel");
  await expect(page.locator('[data-tablo="teknisyenler"]')).toContainText("Zenweld Merkez Servis");
  await expect(page.locator('[data-pano-karti="ucret-onayi"] [data-mini="gonderilen"] [data-deger]')).not.toHaveText("0");

  // Sekme adresten acilir; donem secimi iki sekmede ortak.
  await page.reload();
  await expect(page.getByRole("tab", { name: "Teknik Servis" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("radio", { name: "Yıl" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("tab", { name: "Ana site" }).click();
  await expect(page).toHaveURL(/\/yonetim$/);
  await expect(page.locator('[data-kpi="ciro"]')).toBeVisible();
  expect(problems).toEqual([]);
});
