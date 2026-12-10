import { field, serviceAccount } from "../e2e/yardimci";
import { closeDatabase, expect, sql, test } from "./yardimci";
import { SAMPLE_REQUEST_IDS } from "../ornek-veri";

/**
 * IS KAYDI VE UCRET SATIRLARI VERITABANINDA (teknik servis 5.1; KARARLAR
 * K-135, K-146, K-153)
 *
 * Merkez servis ustlendigi talepte is kaydini girer ve iscilik ile yol
 * ekler: alanlar service_requests'e, satirlar service_request_charges'a,
 * degisiklikler islem kaydina yazilir. Test sonunda kayit eski haline
 * doner, servis oturumu kapatilir. (Demo modundaki hali:
 * tests/e2e/is-kaydi.spec.ts.)
 */

const center = serviceAccount("Merkez Servis");
let requestId = "";

test.afterAll(async () => {
  if (requestId) {
    await sql("DELETE FROM service_request_charges WHERE request_id = $1", [requestId]);
    await sql("UPDATE service_requests SET work_technician = NULL, work_finding = NULL, work_labor_minutes = NULL, work_coverage = NULL WHERE id = $1", [requestId]);
  }
  await sql("DELETE FROM service_sessions WHERE account_id IN (SELECT id FROM service_accounts WHERE username = $1)", [center.username]);
  await closeDatabase();
});

test("merkez servis iş kaydını ve ücretleri girer; veritabanına ve işlem kaydına yazılır; garantisi olmayan makinede “Garantili” yok", async ({ page, problems }) => {
  // Garanti kaydi olmayan makinenin, merkez servisin ustlendigi ornek talebi
  // (onceki testlerin actigi talepler secilmez).
  const [request] = await sql<{ id: string; code: string }>(
    `SELECT r.id, r.code FROM service_requests r
     WHERE r.service_center AND r.status = 'accepted' AND r.id LIKE $1
       AND NOT EXISTS (SELECT 1 FROM warranties w WHERE upper(w.serial_number) = upper(r.serial_number))
     ORDER BY r.created_at DESC LIMIT 1`,
    [SAMPLE_REQUEST_IDS],
  );
  if (!request) throw new Error("Örnek veride merkez servisin üstlendiği, garantisi olmayan talep yok");
  requestId = request.id;
  await page.goto("/teknik-servis/giris");
  await field(page, "Kullanıcı adı").fill(center.username);
  await field(page, "Şifre").fill(center.password);
  await page.getByRole("button", { name: "Giriş Yap" }).click();
  await expect(page).toHaveURL(/\/teknik-servis\/?$/);
  await page.goto(`/teknik-servis/talepler/${request.id}`);

  const work = page.locator("[data-is-kaydi]");
  await expect(work.getByLabel("Garantili")).toBeDisabled();
  await work.getByLabel("Teknisyen").selectOption("Emre Şahin");
  await work.getByLabel("Tespit").fill("Fan arızalı");
  await work.getByLabel("Saat").fill("2");
  await work.getByLabel("Garanti dışı").check();
  await work.getByRole("button", { name: "İş kaydını kaydet" }).click();
  await expect(work).toContainText("İş kaydı kaydedildi.");
  expect(await sql("SELECT work_technician, work_finding, work_labor_minutes, work_coverage FROM service_requests WHERE id = $1", [request.id])).toEqual([
    { work_technician: "Emre Şahin", work_finding: "Fan arızalı", work_labor_minutes: 120, work_coverage: "paid" },
  ]);

  const charges = page.locator("[data-ucretler]");
  await charges.getByLabel("İşçilik işlemi").selectOption({ label: "Arıza tespiti · ₺750" });
  await charges.getByRole("button", { name: "İşçilik ekle" }).click();
  await expect(charges.locator('[data-ucret-satiri="Arıza tespiti"]')).toBeVisible();
  await charges.getByLabel("Müşteriye mesafe (tek yön, km)").fill("20");
  await charges.getByRole("button", { name: "Yol ücreti ekle" }).click();
  await expect(charges.locator('[data-ucret-satiri="Yol ücreti"]')).toContainText("40 km");
  expect(await sql("SELECT kind, name, customer_unit, service_unit, quantity, actor FROM service_request_charges WHERE request_id = $1 ORDER BY at", [request.id])).toEqual([
    { kind: "operation", name: "Arıza tespiti", customer_unit: "750.00", service_unit: "600.00", quantity: "1.0", actor: "Zenweld Merkez Servis · Murat Kaya" },
    { kind: "travel", name: "Yol ücreti", customer_unit: "15.00", service_unit: "15.00", quantity: "40.0", actor: "Zenweld Merkez Servis · Murat Kaya" },
  ]);
  // Musteri: 750 + 40 km × 15 = 1.350.
  await expect(page.locator("[data-musteri-odeyecek]")).toHaveAttribute("data-musteri-odeyecek", "1350");
  expect(await sql("SELECT entity_type, action FROM audit_log WHERE entity_label = $1 AND entity_type IN ('service_requests', 'service_request_charges') ORDER BY id DESC LIMIT 3", [request.code])).toEqual([
    { entity_type: "service_request_charges", action: "create" },
    { entity_type: "service_request_charges", action: "create" },
    { entity_type: "service_requests", action: "update" },
  ]);

  await charges.locator('[data-ucret-satiri="Yol ücreti"]').getByRole("button", { name: "Sil" }).click();
  await expect(charges.locator('[data-ucret-satiri="Yol ücreti"]')).toHaveCount(0);
  expect(await sql("SELECT count(*)::int AS n FROM service_request_charges WHERE request_id = $1", [request.id])).toEqual([{ n: 1 }]);
  await page.getByRole("button", { name: "Çıkış" }).click();
  await expect(page).toHaveURL(/\/teknik-servis\/giris$/);
  expect(problems).toEqual([]);
});
