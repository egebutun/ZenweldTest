import { tr } from "@zenweld/i18n";
import { SESSION, demoAccount, expect, readDb, test } from "./yardimci";

/**
 * MESAJLAR DEMO MODUNDA (KARARLAR K-130)
 *
 * Uyenin girisliyken gonderdigi urun sorusu Hesabim › Mesajlarim'da "Yanıt
 * bekleniyor" gorunur; gonderince sohbette Mesajlarim baglantisi cikar. Panelde mesaja e-posta yazilinca mesaj kendiliginden
 * "Yanıtlandı" olur; yanit uyenin Mesajlarim sayfasinda gorunur. Ic not ve
 * yaniti yazan yoneticinin adi gorunmez. Demo modunda site ve panel ayni
 * tarayicinin verisini okur: test uye oturumuyla baslar, ayni tarayicida
 * panele de giris yapar. (Veritabani modu: tests/e2e-db/mesajlar.spec.ts)
 */
test.use({ storageState: SESSION.member });

const stamp = Date.now();

test("üyenin sorusu Mesajlarım'da; panelden e-posta yazılınca “Yanıtlandı”, yanıt üyede görünür", async ({ page, problems }) => {
  // Ornek mesajlar: yanitlanmis olanin yaniti gorunur.
  await page.goto("/hesabim/mesajlarim");
  const sample = page.locator("[data-mesaj]", { hasText: "Maltepe'ye yakın bayi" });
  await expect(sample).toContainText(tr.account.messageAnswered);
  await expect(sample.locator("[data-yanit]")).toContainText("Kartal'daki yetkili bayimizde");

  // Girisliyken urun sorusu: iletisim bilgileri hesaptan gelir.
  const question = `Torç kablosu kaç metre? ${stamp}`;
  await page.goto("/urun/evomig-205-p");
  await page.getByRole("button", { name: tr.support.chatTitle }).first().click();
  await page.getByPlaceholder(tr.support.chatPlaceholder).fill(question);
  await page.getByRole("button", { name: tr.support.chatSend }).click();
  await expect(page.getByText(tr.support.chatAnswer)).toBeVisible();
  // Uyeye Mesajlarim baglantisi cikar.
  await expect(page.getByText(tr.support.inAccount)).toBeVisible();
  await page.getByRole("link", { name: tr.account.myMessages }).click();
  await expect(page).toHaveURL(/\/hesabim\/mesajlarim$/);
  const mine = page.locator("[data-mesaj]", { hasText: question });
  await expect(mine).toContainText(tr.account.messageWaiting);
  await expect(mine).toContainText("Evomig 205 P");
  await expect(mine.locator("[data-yanit]")).toHaveCount(0);

  // Ayni tarayicida panele giris.
  const admin = demoAccount("Yönetici");
  await page.goto("/yonetim/giris");
  const login = page.locator("form").filter({ has: page.locator("input[type=password]") });
  await login.locator("input[type=email]").fill(admin.email);
  await login.locator("input[type=password]").fill(admin.password);
  await login.locator("button[type=submit]").click();
  await expect(page).toHaveURL(/\/yonetim\/?$/);

  // Panel › Mesajlar: en yeni mesaj; ic not kaydedilir, e-posta yazilir.
  await page.goto("/yonetim/mesajlar");
  const row = page.locator("tbody tr").first();
  await expect(row).toContainText("Evomig 205 P");
  await expect(row).toContainText("Yeni");
  await row.click();
  await page.getByPlaceholder("İç not (yalnızca panelde görünür)").fill(`İç not ${stamp}`);
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByText("Kaydedildi")).toBeVisible();

  const emails = page.locator("[data-kayit-yazismalari]");
  await emails.getByRole("button", { name: "E-posta gönder" }).click();
  const composer = emails.locator("[data-eposta-yaz]");
  await expect(composer.getByLabel("Konu")).toHaveValue(/^Zenweld — Evomig 205 P/);
  await composer.getByLabel("Metin").fill(`Torç kablosu 3 metredir. ${stamp}`);
  await composer.getByRole("button", { name: "Gönder" }).click();
  // Durum degisince ayrinti yeniden kurulur; gonderim sonucu kaybolmaz.
  await expect(emails.getByText(tr.panel.emailNotSent)).toBeVisible();
  await expect(row).toContainText("Yanıtlandı");

  // Uyenin Mesajlarim sayfasi: yanit var; ic not ve yoneticinin adi yok.
  const db = await readDb(page);
  const adminUser = db.users.find((u) => u.role === "admin")!;
  await page.goto("/hesabim/mesajlarim");
  await expect(mine).toContainText(tr.account.messageAnswered);
  await expect(mine.locator("[data-yanit]")).toContainText(`Torç kablosu 3 metredir. ${stamp}`);
  await expect(page.locator("main")).not.toContainText(`İç not ${stamp}`);
  await expect(page.locator("main")).not.toContainText(adminUser.lastName);
  expect(problems).toEqual([]);
});
