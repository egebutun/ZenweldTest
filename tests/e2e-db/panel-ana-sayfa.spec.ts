import type { Page } from "@playwright/test";
import { demoAccount } from "../e2e/yardimci";
import { closeDatabase, expect, sql, test } from "./yardimci";

/**
 * PANEL ANA SAYFASI VERITABANINDA (KARARLAR K-99, K-157)
 *
 * Iki sekme (Ana site, Teknik Servis) acik sekmenin kayitlarindan sunucuda
 * hesaplanir; tarayiciya yalnizca sonuc gelir. Sitede gelen yeni teklif
 * sayfa yenilenince "işlem bekleyenler"e eklenir. Demo modundaki hali:
 * tests/e2e/panel-ana-sayfa.spec.ts.
 */
test.afterAll(closeDatabase);

const admin = demoAccount("Yönetici");

async function panelLogin(page: Page) {
  await page.goto("/yonetim/giris");
  await page.fill("#admin-email", admin.email);
  await page.fill("#admin-password", admin.password);
  await page.locator("form button[type=submit]").click();
  await expect(page.getByRole("button", { name: "Çıkış" })).toBeVisible();
}

const count = async (query: string) => Number((await sql<{ n: string }>(query))[0].n);

test("Ana site: işlem bekleyenler ve katalog veritabanındaki sayıları gösterir; yeni teklif yenileyince eklenir", async ({ page }) => {
  await panelLogin(page);
  await page.goto("/yonetim");
  const pending = page.locator("[data-islem-bekleyenler]");
  const expected: [string, number][] = [
    ["odeme", await count("SELECT count(*) AS n FROM orders WHERE status = 'awaiting_payment'")],
    ["hazirlanacak", await count("SELECT count(*) AS n FROM orders WHERE status = 'preparing'")],
    ["teklif", await count("SELECT count(*) AS n FROM quotes WHERE status = 'new'")],
    ["yorum", await count("SELECT count(*) AS n FROM reviews WHERE NOT approved")],
    ["mesaj", await count("SELECT count(*) AS n FROM support_messages WHERE status = 'new'")],
  ];
  for (const [key, n] of expected) await expect(pending.locator(`[data-bekleyen="${key}"] [data-sayi]`), key).toHaveText(String(n));
  await expect(page.locator('[data-katalog="/yonetim/urunler"] [data-deger]')).toHaveText(String(await count("SELECT count(*) AS n FROM products WHERE active")));
  await expect(page.locator('[data-pano-karti="musteriler"] [data-mini="toplam-uye"] [data-deger]')).toHaveText(
    String(await count("SELECT count(*) AS n FROM users WHERE role <> 'admin'")),
  );

  // Yeni teklif: sayfa yenilenince "Yeni teklif talebi" bir artar.
  const stamp = Date.now();
  await sql(
    `INSERT INTO quotes (id, code, status, company_name, contact_name, email, phone, city, payment_preference)
     VALUES ($1, $2, 'new', 'Deneme', 'Ad', 'ana@ornek.com', '0555', 'Konya', 'belirsiz')`,
    [`q-ana-${stamp}`, `TKL-ANA-${stamp}`],
  );
  try {
    await page.reload();
    await expect(pending.locator('[data-bekleyen="teklif"] [data-sayi]')).toHaveText(String(expected[2][1] + 1));
  } finally {
    await sql("DELETE FROM quotes WHERE id = $1", [`q-ana-${stamp}`]);
  }
});

test("Ana site sunucuda hesaplanır: sayfaya kayıtların kendisi gelmez, dönem değişince yeniden hesaplanır", async ({ page }) => {
  await panelLogin(page);
  const response = await page.goto("/yonetim");
  await expect(page.locator('[data-kpi="ciro"]')).toBeVisible();

  // Sayfanin HTML'i (sunucunun gonderdigi veri dahil) uyelerin ve
  // musterilerin e-posta ve telefonlarini tasimaz; yalnizca sonuc gelir.
  const html = await response!.text();
  const members = await sql<{ email: string; phone: string }>("SELECT email, phone FROM users WHERE role <> 'admin' LIMIT 5");
  const orders = await sql<{ email: string }>("SELECT email FROM orders LIMIT 5");
  expect(members.length).toBeGreaterThan(0);
  for (const { email, phone } of members) {
    expect(html).not.toContain(email);
    expect(html).not.toContain(phone);
  }
  for (const { email } of orders) expect(html).not.toContain(email);

  // Donem degisince sunucu yeniden hesaplar: "Gün" son 24 saat, saatlik.
  const day = page.getByRole("radio", { name: "Gün" });
  await day.click();
  await expect(day).toHaveAttribute("aria-checked", "true");
  await expect(page.locator('[data-pano-karti="ciro"]')).toContainText("Saatlik, KDV dahil");
  expect((await page.context().cookies()).find((c) => c.name === "zw_panel_aralik")?.value).toBe("day");

  // Son 24 saatin siparis sayisi (iptal haric; simdiki saat dahil 24 saatlik dilim) veritabanindakiyle ayni.
  const n = await count(
    `SELECT count(*) AS n FROM orders WHERE status <> 'cancelled'
       AND created_at >= date_trunc('hour', now()) - interval '23 hours'`,
  );
  await expect(page.locator('[data-kpi="siparis"] [data-kpi-degeri]')).toHaveText(String(n));

  // Secim hatirlanir: sayfa yeniden acilinca sunucu ayni donemle hesaplar.
  await page.reload();
  await expect(page.getByRole("radio", { name: "Gün" })).toHaveAttribute("aria-checked", "true");
  await expect(page.locator('[data-pano-karti="ciro"]')).toContainText("Saatlik, KDV dahil");
});

test("Teknik Servis sekmesi sunucuda hesaplanır: açık iş veritabanındakiyle aynı; müşteri bilgisi sayfaya gelmez", async ({ page }) => {
  await panelLogin(page);
  await page.goto("/yonetim");
  await page.getByRole("tab", { name: "Teknik Servis" }).click();
  await expect(page).toHaveURL(/\/yonetim\?sekme=teknik-servis$/);
  await expect(page.locator('[data-kpi="acik-is"] [data-kpi-degeri]')).toHaveText(
    String(await count("SELECT count(*) AS n FROM service_requests WHERE status NOT IN ('done', 'cancelled')")),
  );
  await expect(page.locator('[data-tablo="servis-noktalari"]')).toContainText("Zenweld Merkez Servis");

  const response = await page.goto("/yonetim?sekme=teknik-servis");
  const html = await response!.text();
  const requests = await sql<{ email: string; phone: string; address: string }>("SELECT email, phone, address FROM service_requests LIMIT 5");
  expect(requests.length).toBeGreaterThan(0);
  for (const r of requests) {
    expect(html).not.toContain(r.email);
    expect(html).not.toContain(r.phone);
    expect(html).not.toContain(r.address);
  }

  // Son 1 yil: ornek verideki tamamlanan islerin parcalari ve teknisyenleri.
  await page.getByRole("radio", { name: "Yıl" }).click();
  await expect(page.getByRole("radio", { name: "Yıl" })).toHaveAttribute("aria-checked", "true");
  await expect(page.locator('[data-tablo="parca-degisimleri"]')).toContainText("Dijital panel");
  await expect(page.locator('[data-tablo="teknisyenler"]')).toContainText("Zenweld Merkez Servis");
  await page.context().clearCookies({ name: "zw_panel_aralik" });
});
