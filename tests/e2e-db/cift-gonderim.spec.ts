import type { Page, Route } from "@playwright/test";
import { tr } from "@zenweld/i18n";
import { field, newEmail } from "../e2e/yardimci";
import { closeDatabase, expect, registerMember, sql, test } from "./yardimci";
import { PLAIN_EQUIPMENT } from "../ornek-veri";

/**
 * CIFT GONDERIM ENGELI (kod incelemesi 8.11)
 *
 * Istek surerken dugme kapali: cift tiklama ikinci istegi gondermez. Yavas
 * ag taklit edilir (istek 800 ms bekletilir); sunucuya giden istekler
 * sayilir.
 */
test.afterAll(closeDatabase);


/** Adrese giden istekleri sayar ve bekletir. */
async function slow(page: Page, url: string): Promise<{ count: number }> {
  const hits = { count: 0 };
  await page.route(url, async (route: Route) => {
    hits.count += 1;
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.continue();
  });
  return hits;
}

test("üyelik formunda çift tıklama tek kayıt; 'e-posta kayıtlı' hatası çıkmaz", async ({ page, problems }) => {
  const email = newEmail("cift-kayit");
  const hits = await slow(page, "**/api/uyelik/kayit");
  await page.goto("/kayit");
  const main = page.locator("main");
  await field(main, "Ad").fill("Deneme");
  await field(main, "Soyad").fill("Üye");
  await field(main, "E-posta").fill(email);
  await field(main, "Telefon").fill("05551112233");
  await field(main, "Şifre").fill("uzun-sifre-1");
  await field(main, "Şifre (Tekrar)").fill("uzun-sifre-1");
  await page.locator('label:has-text("okudum ve kabul ediyorum") input[type=checkbox]').check();
  await page.getByRole("button", { name: "Hesap Oluştur" }).dblclick();
  await expect(page).toHaveURL(/\/hesabim$/);
  expect(hits.count).toBe(1);
  await expect(main).not.toContainText(tr.auth.errors.emailTaken);
  expect(problems).toEqual([]);
});

test("adres formunda çift tıklama tek adres ekler", async ({ page, problems }) => {
  const email = newEmail("cift-adres");
  await registerMember(page.request, email, "uzun-sifre-1");
  const hits = await slow(page, "**/api/uyelik/adres-kaydet");
  await page.goto("/hesabim/adreslerim");
  await page.getByRole("button", { name: "Yeni Adres Ekle" }).click();
  const form = page.locator("main form");
  const inputs = form.locator("input");
  await inputs.nth(0).fill("Deneme Üye");
  await inputs.nth(1).fill("05551112233");
  await inputs.nth(2).fill("Konya");
  await inputs.nth(3).fill("Selçuklu");
  await form.locator("textarea").fill("Örnek Cad. No:1");
  await form.getByRole("button", { name: "Kaydet" }).dblclick();
  // Kayit bitince form kapanir, adres karti gorunur.
  await expect(page.locator("main form")).toHaveCount(0, { timeout: 10_000 });
  await expect(page.locator("main")).toContainText("Örnek Cad. No:1");
  expect(hits.count).toBe(1);
  const [{ n }] = await sql<{ n: number }>(
    "SELECT count(*)::int AS n FROM addresses a JOIN users u ON u.id = a.user_id WHERE u.email = $1",
    [email],
  );
  expect(n).toBe(1);
  expect(problems).toEqual([]);
});

test("kupon kutusunda çift tıklama sunucuya tek istek gönderir", async ({ page, problems }) => {
  await page.goto(`/urun/${PLAIN_EQUIPMENT.slug}`);
  await page.getByRole("button", { name: "Sepete Ekle" }).first().click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("zenweld.cart.v1") ?? "[]")).not.toBe("[]");
  await page.goto("/sepet");
  const hits = await slow(page, "**/api/siparis/kupon");
  await page.fill("#coupon-code", "yok-boyle-kod");
  await page.getByRole("button", { name: "Uygula" }).dblclick();
  await expect(page.locator("main")).toContainText("Bu kupon kodu geçerli değil.");
  expect(hits.count).toBe(1);
  expect(problems).toEqual([]);
});
