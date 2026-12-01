import { field, serviceAccount } from "../e2e/yardimci";
import { closeDatabase, expect, sql, test } from "./yardimci";

/**
 * UCRET ONAYI VERITABANINDA (teknik servis 5.2; KARARLAR K-153)
 *
 * Merkez servis garanti disi isin listesini onaya gonderir: liste
 * service_request_approvals'a, durum ve olay talebe yazilir. Musteri durum
 * sorgulamada reddeder (sunucu talep no ve son 4 haneyi denetler); servis
 * isi onarmadan kapatir, musteri nedeni gorur. Test sonunda talep eski
 * haline doner, servis oturumu kapatilir. (Demo modundaki hali:
 * tests/e2e/ucret-onayi.spec.ts.)
 */
test.describe.configure({ mode: "serial" });

const center = serviceAccount("Merkez Servis");
let before: { id: string; status: string; last_event: number } | undefined;

test.afterAll(async () => {
  if (before) {
    await sql("DELETE FROM service_request_approvals WHERE request_id = $1", [before.id]);
    await sql("DELETE FROM service_request_charges WHERE request_id = $1", [before.id]);
    await sql("DELETE FROM service_request_events WHERE request_id = $1 AND id > $2", [before.id, before.last_event]);
    await sql("UPDATE service_requests SET status = $2, work_technician = NULL, work_finding = NULL, work_labor_minutes = NULL, work_coverage = NULL WHERE id = $1", [
      before.id,
      before.status,
    ]);
  }
  await sql("DELETE FROM service_sessions WHERE account_id IN (SELECT id FROM service_accounts WHERE username = $1)", [center.username]);
  await closeDatabase();
});

test("onaya gönderilen liste veritabanında; müşteri durum sorgulamada reddeder; servis onarmadan kapatır; müşteri nedeni görür", async ({ page, problems }) => {
  // Merkez servisin ustlendigi, garantisi olmayan, uye olmayan musterinin talebi.
  const [request] = await sql<{ id: string; code: string; phone: string; status: string; last_event: number }>(
    `SELECT r.id, r.code, r.phone, r.status, (SELECT coalesce(max(e.id), 0)::int FROM service_request_events e WHERE e.request_id = r.id) AS last_event
     FROM service_requests r
     WHERE r.service_center AND r.status = 'accepted' AND r.user_id IS NULL
       AND NOT EXISTS (SELECT 1 FROM warranties w WHERE upper(w.serial_number) = upper(r.serial_number))
     ORDER BY r.created_at DESC LIMIT 1`,
  );
  before = { id: request.id, status: request.status, last_event: request.last_event };
  // Durum sorgusunun yanlis deneme sayaci adrese gore tutulur; servis-talebi.spec.ts ortak adresi kilitler.
  await page.setExtraHTTPHeaders({ "x-forwarded-for": "10.20.30.40" });
  await page.goto("/teknik-servis/giris");
  await field(page, "Kullanıcı adı").fill(center.username);
  await field(page, "Şifre").fill(center.password);
  await page.getByRole("button", { name: "Giriş Yap" }).click();
  await expect(page).toHaveURL(/\/teknik-servis\/?$/);

  await page.goto(`/teknik-servis/talepler/${request.id}`);
  const work = page.locator("[data-is-kaydi]");
  await work.getByLabel("Garanti dışı").check();
  await work.getByRole("button", { name: "İş kaydını kaydet" }).click();
  await expect(work).toContainText("İş kaydı kaydedildi.");
  const charges = page.locator("[data-ucretler]");
  await charges.getByLabel("İşçilik işlemi").selectOption({ label: "Arıza tespiti · ₺750" });
  await charges.getByRole("button", { name: "İşçilik ekle" }).click();
  await expect(charges.locator('[data-ucret-satiri="Arıza tespiti"]')).toBeVisible();
  await page.getByRole("button", { name: "Müşteriye onaya gönder" }).click();
  await expect(page.locator("[data-talep-durumu]").first()).toHaveText("Ücret onayı bekleniyor");
  const [approval] = await sql<{ id: string; total: string; lines: { kind: string; amount: number }[]; decision: string | null }>(
    "SELECT id, total, lines, decision FROM service_request_approvals WHERE request_id = $1",
    [request.id],
  );
  expect(approval).toMatchObject({ total: "750.00", decision: null, lines: [{ kind: "operation", amount: 750 }] });
  expect(await sql("SELECT status FROM service_requests WHERE id = $1", [request.id])).toEqual([{ status: "price-pending" }]);
  // Musteriye "ucret onayinizi bekliyor" (5.3): e-posta kaydina yazilir (gonderici info@zenweld.com).
  await expect
    .poll(async () => (await sql<{ from_address: string; body: string }>("SELECT from_address, body FROM email_log WHERE subject = $1", [`Servis ücreti onayınızı bekliyor — ${request.code}`]))[0])
    .toMatchObject({ from_address: "info@zenweld.com", body: expect.stringContaining("Toplam (KDV dahil): ₺750") });

  // Musteri: talep no ve telefonun son 4 hanesiyle reddeder.
  const query = async () => {
    await page.goto("/servis-talebi/durum");
    await page.getByLabel("Talep No").fill(request.code);
    await page.getByLabel(/Telefon/).fill(request.phone.replace(/\D/g, "").slice(-4));
    await page.getByRole("button", { name: "Sorgula" }).click();
  };
  await query();
  const box = page.locator('[data-ucret-onayi="bekliyor"]');
  await expect(box.locator("[data-onay-toplami]")).toHaveText("₺750");
  page.once("dialog", (d) => void d.accept());
  await box.getByRole("button", { name: "Reddediyorum" }).click();
  await expect(page.locator('[data-ucret-onayi="rejected"]')).toContainText("Ücreti reddettiniz");
  expect(await sql("SELECT decision, decided_by, channel FROM service_request_approvals WHERE id = $1", [approval.id])).toEqual([
    { decision: "rejected", decided_by: "Müşteri", channel: "site" },
  ]);

  // Servis onarmadan kapatir.
  await page.goto(`/teknik-servis/talepler/${request.id}`);
  page.once("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: "Onarmadan kapat" }).click();
  await expect(page.locator("[data-talep-durumu]").first()).toHaveText("İptal");
  expect(
    await sql("SELECT action, status, note FROM service_request_events WHERE request_id = $1 AND id > $2 AND action LIKE ANY (ARRAY['price-%', 'closed-%']) ORDER BY id", [
      request.id,
      request.last_event,
    ]),
  ).toEqual([
    { action: "price-sent", status: "price-pending", note: null },
    { action: "price-rejected", status: "inspecting", note: null },
    { action: "closed-unrepaired", status: "cancelled", note: "Müşteri ücreti reddetti; makine onarılmadan iade edildi." },
  ]);
  await query();
  await expect(page.locator("[data-kapanis-nedeni]")).toContainText("makine onarılmadan iade edildi");
  await page.goto("/teknik-servis");
  await page.getByRole("button", { name: "Çıkış" }).click();
  await expect(page).toHaveURL(/\/teknik-servis\/giris$/);
  expect(problems).toEqual([]);
});
