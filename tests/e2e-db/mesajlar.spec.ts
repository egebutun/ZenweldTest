import type { Page } from "@playwright/test";
import { tr } from "@zenweld/i18n";
import { demoAccount, field } from "../e2e/yardimci";
import { closeDatabase, expect, registerMember, sql, test } from "./yardimci";

/**
 * MESAJLAR VERITABANINDA (KARARLAR K-130)
 *
 * Uyenin girisliyken gonderdigi iletisim mesaji uye hesabiyla
 * support_messages'a yazilir ve Hesabim › Mesajlarim'da sunucudan okunur;
 * gonderince Mesajlarim baglantisi cikar.
 * Panelde mesaja e-posta yazilinca mesaj ayni islemde "Yanıtlandı" olur ve
 * islem kaydina yazilir; yanit uyenin sayfasinda gorunur. Uyeye giden
 * yanitta ic not, Zenweld'e giden bildirim ve yoneticinin adi yok. (Demo
 * modundaki hali: tests/e2e/mesajlar.spec.ts.)
 */
// Sonraki testler oncekilerin olusturdugu kayitlari kullanir: biri dusunce
// kalanlar atlanir (ayri ayri calistirilamazlar).
test.describe.configure({ mode: "serial" });

const admin = demoAccount("Yönetici");
const stamp = Date.now();
const email = `mesaj-uye-${stamp}@ornek.com`;
const PASSWORD = "uzun-sifre-1";
const subject = `Kesim kalınlığı ${stamp}`;
const reply = `Multicut 105 CNC 25 mm keser. ${stamp}`;
const note = `İç not ${stamp}`;

test.afterAll(closeDatabase);

async function memberLogin(page: Page) {
  await page.goto("/giris");
  const form = page.locator("main form").filter({ has: page.locator("input[type=password]") });
  await form.locator("input[type=email]").fill(email);
  await form.locator("input[type=password]").fill(PASSWORD);
  await form.locator("button[type=submit]").click();
  await expect(page).toHaveURL(/\/hesabim/);
}

test("üye: girişliyken gönderilen mesaj hesabına bağlanır; Mesajlarım'da “Yanıt bekleniyor”", async ({ page }) => {
  await registerMember(page.request, email, PASSWORD);
  await page.goto("/iletisim");
  const form = page.locator("main form");
  await field(form, tr.support.name).fill("Deneme Üye");
  await field(form, tr.support.email).fill(email);
  await field(form, tr.support.subject).fill(subject);
  await field(form, tr.support.message).fill("Multicut 105 CNC kaç mm sac keser?");
  await form.locator("button[type=submit]").click();
  await expect(page.getByText(tr.support.sent)).toBeVisible();
  await expect(page.getByText(tr.support.inAccount)).toBeVisible();

  const [row] = await sql<{ status: string; email: string }>(
    "SELECT m.status, u.email FROM support_messages m JOIN users u ON u.id = m.user_id WHERE m.subject = $1",
    [subject],
  );
  expect(row).toEqual({ status: "new", email });

  // Gonderimden sonraki baglanti Mesajlarim'a gider.
  await page.locator("main").getByRole("link", { name: tr.account.myMessages }).click();
  await expect(page).toHaveURL(/\/hesabim\/mesajlarim$/);
  const card = page.locator("[data-mesaj]", { hasText: subject });
  await expect(card).toContainText(tr.account.messageWaiting);
  await expect(card.locator("[data-yanit]")).toHaveCount(0);
});

test("yönetici: e-posta yazılınca mesaj “Yanıtlandı” olur ve işlem kaydına yazılır", async ({ page }) => {
  await page.goto("/yonetim/giris");
  await page.fill("#admin-email", admin.email);
  await page.fill("#admin-password", admin.password);
  await page.locator("form button[type=submit]").click();
  await expect(page.getByRole("button", { name: "Çıkış" })).toBeVisible();

  await page.goto("/yonetim/mesajlar");
  // Acilinca alt satir da konuyu icerir; ilk satir mesajin kendisi.
  const row = page.locator("tbody tr", { hasText: subject }).first();
  await expect(row).toContainText("Yeni");
  await row.click();
  await page.getByPlaceholder("İç not (yalnızca panelde görünür)").fill(note);
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByText("Kaydedildi")).toBeVisible();

  const emails = page.locator("[data-kayit-yazismalari]");
  await emails.getByRole("button", { name: "E-posta gönder" }).click();
  const composer = emails.locator("[data-eposta-yaz]");
  await expect(composer.getByLabel("Kime")).toHaveValue(email);
  await expect(composer.getByLabel("Konu")).toHaveValue(`Zenweld — ${subject}`);
  await composer.getByLabel("Metin").fill(reply);
  await composer.getByRole("button", { name: "Gönder" }).click();
  // Durum degisince ayrinti yeniden kurulur; gonderim sonucu kaybolmaz.
  await expect(emails.getByText(tr.panel.emailNotSent)).toBeVisible();
  await expect(row).toContainText("Yanıtlandı");

  expect(await sql("SELECT status, admin_note FROM support_messages WHERE subject = $1", [subject])).toEqual([
    { status: "answered", admin_note: note },
  ]);
  const [entry] = await sql<{ changes: Record<string, unknown> }>(
    `SELECT a.changes FROM audit_log a JOIN support_messages m ON m.id = a.entity_id
     WHERE a.entity_type = 'support_messages' AND m.subject = $1 ORDER BY a.id DESC LIMIT 1`,
    [subject],
  );
  expect(entry.changes).toMatchObject({ status: ["new", "answered"] });
});

test("üye: yanıt Mesajlarım'da; iç not, bildirim ve yöneticinin adı ne ekranda ne yanıtta", async ({ page }) => {
  await memberLogin(page);
  await page.goto("/hesabim/mesajlarim");
  const card = page.locator("[data-mesaj]", { hasText: subject });
  await expect(card).toContainText(tr.account.messageAnswered);
  await expect(card.locator("[data-yanit]")).toContainText(reply);
  await expect(page.locator("main")).not.toContainText(note);

  const answer = await page.request.get("/api/formlar/mesajlar");
  const text = await answer.text();
  expect(text).toContain(reply);
  for (const hidden of [note, "adminNote", "İletişim formu —", "actorName", "Zenweld Yönetici", email]) expect(text).not.toContain(hidden);
});
