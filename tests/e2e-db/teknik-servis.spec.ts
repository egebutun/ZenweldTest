import { createHash } from "node:crypto";
import type { Page } from "@playwright/test";
import { tr } from "@zenweld/i18n";
import { hashPassword } from "../../packages/auth/src/server/password";
import { demoAccount, field, serviceAccount } from "../e2e/yardimci";
import { closeDatabase, expect, sql, test } from "./yardimci";

/**
 * TEKNIK SERVIS MODULU SUNUCUDA, 1. ASAMA (docs/TEKNIK-SERVIS.md;
 * IS-KURALLARI › 28, KARARLAR K-131)
 *
 * Veritabani modunda servis girisi, oturumu ve sifresi sunucudadir; oturum
 * yalnizca sunucunun okuyabildigi cerezdedir (zw_servis) ve panel sayfalari
 * sunucuda korunur. Yonetim panelindeki Servis Hesaplari ekrani veritabanina
 * yazar. Testler ornek hesaplari eski haline dondurur.
 */

const admin = demoAccount("Yönetici");
const authorized = serviceAccount("Yetkili Servis");
const stamp = Date.now();
const NEW_USER = `deneme.${stamp}`;
const TECHNICIAN = `Deneme Usta ${stamp}`;

test.afterAll(async () => {
  await sql("DELETE FROM service_accounts WHERE username = $1", [NEW_USER]);
  await sql("DELETE FROM service_technicians WHERE name = $1", [TECHNICIAN]);
  await sql("UPDATE service_accounts SET password_hash = $1, status = 'active' WHERE username = 'ege'", [await hashPassword(authorized.password)]);
  await closeDatabase();
});

async function signIn(page: Page, username: string, password: string) {
  await page.goto("/teknik-servis/giris");
  await field(page, "Kullanıcı adı").fill(username);
  await field(page, "Şifre").fill(password);
  await page.getByRole("button", { name: "Giriş Yap" }).click();
}

const sessionsOf = async (username: string) =>
  (
    await sql<{ n: number }>(
      "SELECT count(*)::int AS n FROM service_sessions s JOIN service_accounts a ON a.id = s.account_id WHERE a.username = $1",
      [username],
    )
  )[0].n;

test("giriş sunucuda; oturum çerezi sayfanın koduna kapalı; panel sunucuda korunur", async ({ page, context, request, problems }) => {
  // Oturumsuz istek: panelin icerigi gonderilmez.
  const closed = await (await request.get("/teknik-servis")).text();
  expect(closed).toContain("Giriş sayfasına yönlendiriliyor");
  expect(closed).not.toContain("Ostim Kaynak");
  await page.goto("/teknik-servis/hesap");
  await expect(page).toHaveURL(/\/teknik-servis\/giris\?next=%2Fteknik-servis%2Fhesap$/);

  await signIn(page, authorized.username, "yanlis-sifre");
  await expect(page.getByText("Kullanıcı adı ya da şifre hatalı.")).toBeVisible();
  // Site uyesi ve yonetici burada giremez.
  await signIn(page, admin.email, admin.password);
  await expect(page.getByText("Kullanıcı adı ya da şifre hatalı.")).toBeVisible();

  await signIn(page, authorized.username, authorized.password);
  await expect(page).toHaveURL(/\/teknik-servis\/?$/);
  await expect(page.locator("[data-servis-adi]")).toHaveText("Ostim Kaynak Ekipmanları");
  // Yalnizca aktif teknisyenler (ornek veride Tolga Polat pasif).
  await expect(page.locator("[data-teknisyenler] li")).toHaveText(["Okan Demirtaş"]);

  const cookies = await context.cookies();
  expect(cookies.find((c) => c.name === "zw_servis")).toMatchObject({ httpOnly: true, sameSite: "Lax", path: "/" });
  expect(await page.evaluate(() => document.cookie)).not.toContain("zw_servis");
  // Site ve panel oturumu acilmaz.
  expect(cookies.some((c) => c.name === "zw_oturum" || c.name === "zw_panel")).toBe(false);

  // Sifre ozeti tarayiciya gitmez; eski demo ozeti guclu ozete cevrilir.
  const me = await (await page.request.get("/api/teknik-servis/oturum/ben")).json();
  expect(me.account).toMatchObject({ username: authorized.username, serviceName: "Ostim Kaynak Ekipmanları" });
  expect(JSON.stringify(me)).not.toMatch(/passwordHash|argon2|zw1\$/);
  const [row] = await sql<{ password_hash: string }>("SELECT password_hash FROM service_accounts WHERE username = $1", [authorized.username]);
  expect(row.password_hash).toMatch(/^\$argon2id\$/);
  expect(await sessionsOf(authorized.username)).toBe(1);

  await page.getByRole("button", { name: "Çıkış" }).click();
  await expect(page).toHaveURL(/\/teknik-servis\/giris$/);
  expect(await sessionsOf(authorized.username)).toBe(0);
  expect((await context.cookies()).some((c) => c.name === "zw_servis")).toBe(false);
  expect(problems).toEqual([]);
});

test("şifre değiştirme ve sıfırlama: bağlantı hesabın e-postasına; tek kullanım; oturumlar kapanır", async ({ page }) => {
  await signIn(page, "ege", authorized.password);
  await page.getByRole("link", { name: "Hesabım" }).click();
  const main = page.locator("main");
  await field(main, "Mevcut şifre").fill(authorized.password);
  await field(main, "Yeni şifre").fill("yenisifre2");
  await field(main, "Yeni şifre (tekrar)").fill("yenisifre2");
  await main.getByRole("button", { name: "Şifreyi Değiştir" }).click();
  await expect(main).toContainText("Şifreniz değiştirildi.");
  // Bu oturum acik kalir.
  expect(await sessionsOf("ege")).toBe(1);

  const linksOf = async () =>
    (
      await sql<{ n: number }>(
        "SELECT count(*)::int AS n FROM service_password_reset_tokens t JOIN service_accounts a ON a.id = t.account_id WHERE a.username = 'ege'",
      )
    )[0].n;
  for (const username of ["olmayan-hesap", "ege"]) {
    await page.goto("/teknik-servis/sifremi-unuttum");
    await field(page, "Kullanıcı adı").fill(username);
    await page.getByRole("button", { name: "Sıfırlama Bağlantısı Gönder" }).click();
    await expect(main).toContainText("kayıtlı e-posta adresine şifre sıfırlama bağlantısı gönderildi");
  }
  expect(await linksOf()).toBe(1);
  // Baglanti hesabin kayitli e-postasina yazilir; yazismalarda baglanti saklanmaz (K-116).
  const [account] = await sql<{ email: string }>("SELECT email FROM service_accounts WHERE username = 'ege'");
  // E-posta yanittan sonra gider (kod incelemesi 2.2): kayit gelene kadar beklenir.
  const mailLog = () =>
    sql<{ body: string; source_path: string }>(
      "SELECT body, source_path FROM email_log WHERE type = 'sifre-sifirlama' AND $1 = ANY(recipients) ORDER BY id DESC LIMIT 1",
      [account.email],
    );
  await expect.poll(async () => (await mailLog()).length).toBe(1);
  const [logged] = await mailLog();
  expect(logged.body).toContain(tr.auth.reset.linkHidden);
  expect(logged.body).toContain("(ege)");
  expect(logged.body).not.toContain("anahtar=");

  // E-posta bu ortamda gitmez: bilinen bir anahtar dogrudan yazilir.
  const token = `e2e-servis-${stamp}`;
  await sql("DELETE FROM service_password_reset_tokens WHERE account_id = (SELECT id FROM service_accounts WHERE username = 'ege')");
  await sql(
    `INSERT INTO service_password_reset_tokens (token_hash, account_id, expires_at)
     SELECT $1, id, now() + interval '1 hour' FROM service_accounts WHERE username = 'ege'`,
    [createHash("sha256").update(token).digest("hex")],
  );
  await page.goto(`/teknik-servis/sifre-sifirla?anahtar=${token}`);
  await field(main, "Yeni şifre").fill("sifirlanan3");
  await field(main, "Yeni şifre (tekrar)").fill("sifirlanan3");
  await main.getByRole("button", { name: "Şifreyi Değiştir" }).click();
  await expect(page).toHaveURL(/\/teknik-servis\/giris\?sifre=degisti$/);
  await expect(main).toContainText("Şifreniz değiştirildi. Yeni şifrenizle giriş yapabilirsiniz.");
  expect(await sessionsOf("ege")).toBe(0);

  await signIn(page, "ege", "yenisifre2");
  await expect(page.getByText("Kullanıcı adı ya da şifre hatalı.")).toBeVisible();
  await signIn(page, "ege", "sifirlanan3");
  await expect(page).toHaveURL(/\/teknik-servis\/?$/);

  // Ayni baglanti ikinci kez calismaz.
  await page.goto(`/teknik-servis/sifre-sifirla?anahtar=${token}`);
  await field(main, "Yeni şifre").fill("baskasifre4");
  await field(main, "Yeni şifre (tekrar)").fill("baskasifre4");
  await main.getByRole("button", { name: "Şifreyi Değiştir" }).click();
  await expect(main).toContainText("Bağlantı geçersiz ya da süresi dolmuş.");
});

test("panel › Servis Hesapları veritabanına yazar; hesap askıya alınınca açık oturumu kapanır", async ({ page, browser, request }) => {
  page.on("dialog", (dialog) => dialog.accept());
  // Yonetici oturumu olmadan uc calismaz.
  const refused = await request.post("/api/yonetim/teknik-servis/hesap", { data: { username: "izinsiz" } });
  expect(refused.status()).toBe(401);

  await page.goto("/yonetim/giris");
  await page.fill("#admin-email", admin.email);
  await page.fill("#admin-password", admin.password);
  await page.locator("form button[type=submit]").click();
  await expect(page.getByRole("button", { name: "Çıkış" })).toBeVisible();
  await page.goto("/yonetim/servis-hesaplari");
  const row = page.locator(`[data-servis-hesabi="${NEW_USER}"]`);
  const dialog = page.getByRole("dialog");
  const save = () => dialog.getByRole("button", { name: "Kaydet" }).click();

  await page.getByRole("button", { name: "Hesap ekle" }).click();
  await field(dialog, "Hesap türü").selectOption({ label: "Merkez Servis" });
  await field(dialog, "Kullanıcı adı").fill("ostim");
  await field(dialog, "Yetkili kişi").fill("Deneme Kişi");
  await field(dialog, "E-posta").fill(`servis-${stamp}@ornek.com`);
  await field(dialog, "Şifre").fill("kisa");
  await save();
  await expect(dialog).toContainText("Bu kullanıcı adı başka bir hesapta kullanılıyor.");
  await field(dialog, "Kullanıcı adı").fill(NEW_USER);
  await save();
  await expect(dialog).toContainText("Şifre en az 8 karakter olmalıdır.");
  await field(dialog, "Şifre").fill("panelsifre1");
  await save();
  await expect(dialog).toBeHidden();
  await expect(row).toContainText("Zenweld Merkez Servis");

  const [stored] = await sql<{ id: string; kind: string; dealer_id: string | null; password_hash: string }>(
    "SELECT id, kind, dealer_id, password_hash FROM service_accounts WHERE username = $1",
    [NEW_USER],
  );
  expect(stored).toMatchObject({ kind: "center", dealer_id: null, password_hash: expect.stringMatching(/^\$argon2id\$/) });
  const [audit] = await sql<{ action: string; changes: unknown }>(
    "SELECT action, changes FROM audit_log WHERE entity_type = 'service_accounts' AND entity_id = $1",
    [stored.id],
  );
  expect(audit.action).toBe("create");
  expect(JSON.stringify(audit.changes)).not.toMatch(/panelsifre1|argon2/);
  // Ekrana giden veride sifre ozeti yok.
  expect(await (await page.request.get("/yonetim/servis-hesaplari")).text()).not.toMatch(/\$argon2id\$|zw1\$/);

  // Servis baska bir tarayicida girer.
  const other = await browser.newContext();
  const service = await other.newPage();
  try {
    await signIn(service, NEW_USER, "panelsifre1");
    await expect(service.locator("[data-servis-adi]")).toHaveText("Zenweld Merkez Servis");

    // Teknisyen eklenir; servis panelinde gorunur.
    await page.getByRole("button", { name: "Teknisyen ekle" }).click();
    await field(dialog, "Ad Soyad").fill(TECHNICIAN);
    await save();
    await expect(dialog).toBeHidden();
    await expect(page.locator("[data-teknisyen-listesi]")).toContainText(TECHNICIAN);
    await service.reload();
    await expect(service.locator("[data-teknisyenler]")).toContainText(TECHNICIAN);

    // Askiya alinir: acik oturum kapanir.
    await page.getByRole("button", { name: `${NEW_USER} düzenle` }).click();
    await dialog.getByLabel("Hesap açık (giriş yapabilir)").uncheck();
    await save();
    await expect(dialog).toBeHidden();
    await expect(row).toContainText("Askıda");
    await service.goto("/teknik-servis/hesap");
    await expect(service).toHaveURL(/\/teknik-servis\/giris\?next=/);
    await signIn(service, NEW_USER, "panelsifre1");
    await expect(service.getByText("Hesabınız kapalı. Lütfen Zenweld ile iletişime geçin.")).toBeVisible();
  } finally {
    await other.close();
  }

  await page.getByRole("button", { name: `${NEW_USER} sil` }).click();
  await expect(row).toHaveCount(0);
  expect(await sql("SELECT 1 FROM service_accounts WHERE username = $1", [NEW_USER])).toEqual([]);
});
