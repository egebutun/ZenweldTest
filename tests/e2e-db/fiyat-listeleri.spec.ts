import type { Page } from "@playwright/test";
import { demoAccount, field } from "../e2e/yardimci";
import { closeDatabase, expect, sql, test } from "./yardimci";

/**
 * FIYAT LISTELERI VERITABANINDA (KARARLAR K-146, K-150): islem, kurulum ve
 * km ucreti tablolara ve islem kaydina yazilir; test sonunda eski degerler
 * geri konur. (Demo modundaki hali: tests/e2e/fiyat-listeleri.spec.ts.)
 */
test.describe.configure({ mode: "serial" });

const admin = demoAccount("Yönetici");
const NAME = `Deneme işlemi ${Date.now()}`;
let km = 0;

test.afterAll(async () => {
  await sql("DELETE FROM service_operations WHERE name = $1", [NAME]);
  await sql("UPDATE service_rates SET price = $1 WHERE key = 'km'", [km]);
  await closeDatabase();
});

async function panelLogin(page: Page) {
  await page.goto("/yonetim/giris");
  await page.fill("#admin-email", admin.email);
  await page.fill("#admin-password", admin.password);
  await page.locator("form button[type=submit]").click();
  await expect(page.getByRole("button", { name: "Çıkış" })).toBeVisible();
}

test("işlem ve km ücreti veritabanına ve işlem kaydına yazılır", async ({ page, problems }) => {
  [{ price: km }] = await sql<{ price: number }>("SELECT price::float AS price FROM service_rates WHERE key = 'km'");
  await panelLogin(page);
  await page.goto("/yonetim/fiyat-listeleri");
  const dialog = page.getByRole("dialog");
  await page.getByRole("button", { name: "İşlem ekle" }).click();
  await field(dialog, "İşlem adı").fill(NAME);
  await field(dialog, "Müşteri fiyatı (₺)").fill("1.250,50");
  await field(dialog, "Servis hakedişi (₺)").fill("1000");
  await dialog.getByRole("button", { name: "Kaydet" }).click();
  await expect(page.locator(`[data-islem="${NAME}"]`)).toContainText("1.250,50");
  expect(await sql("SELECT customer_price, service_pay, active FROM service_operations WHERE name = $1", [NAME])).toEqual([
    { customer_price: "1250.50", service_pay: "1000.00", active: true },
  ]);

  const box = page.locator("[data-km-ucreti]");
  await field(box, "Km ücreti (₺/km)").fill("21");
  await box.getByRole("button", { name: "Kaydet" }).click();
  await expect(box).toContainText("Km ücreti kaydedildi.");
  expect(await sql("SELECT price FROM service_rates WHERE key = 'km'")).toEqual([{ price: "21.00" }]);
  const entries = await sql<{ entity_type: string }>(
    "SELECT entity_type FROM audit_log WHERE entity_type IN ('service_operations', 'service_rates') ORDER BY id DESC LIMIT 2",
  );
  expect(entries.map((e) => e.entity_type).sort()).toEqual(["service_operations", "service_rates"]);
  expect(problems).toEqual([]);
});
