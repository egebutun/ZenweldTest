import type { Page } from "@playwright/test";
import { demoAccount } from "../e2e/yardimci";
import { closeDatabase, expect, memberLogin, registerMember, sql, test } from "./yardimci";

/**
 * PANEL GIRISI VE KORUMASI (Asama 4.3; IS-KURALLARI › 16, KARARLAR K-94)
 *
 * Veritabani modunda panel girisi sunucudadir; gecerli yonetici oturumu
 * olmadan /yonetim sayfalari sunucuda gonderilmez. Panel oturumu 8 saat
 * surer, uzamaz.
 */
test.afterAll(closeDatabase);

const admin = demoAccount("Yönetici");
const adminSessions = async () =>
  (
    await sql<{ n: number }>(
      "SELECT count(*)::int AS n FROM sessions s JOIN users u ON u.id = s.user_id WHERE u.email = $1 AND s.scope = 'admin'",
      [admin.email],
    )
  )[0].n;

async function panelLogin(page: Page, email: string, password: string) {
  await page.fill("#admin-email", email);
  await page.fill("#admin-password", password);
  await page.locator("form button[type=submit]").click();
}

test("oturumsuz panel sunucuda gönderilmez; girişten sonra istenen sayfaya dönülür", async ({ page, context, request, problems }) => {
  const html = await (await request.get("/yonetim/urunler")).text();
  expect(html).toContain("Giriş sayfasına yönlendiriliyor");
  expect(html).not.toContain("Yükleniyor…");

  await page.goto("/yonetim/urunler");
  await expect(page).toHaveURL(/\/yonetim\/giris\?next=%2Fyonetim%2Furunler/);
  await panelLogin(page, admin.email, admin.password);
  await expect(page).toHaveURL(/\/yonetim\/urunler$/);
  await expect(page.getByRole("button", { name: "Çıkış" })).toBeVisible();

  const cookies = await context.cookies();
  expect(cookies.find((c) => c.name === "zw_panel")).toMatchObject({ httpOnly: true, sameSite: "Lax" });
  expect(cookies.find((c) => c.name === "zw_oturum")).toBeUndefined();
  const [session] = await sql<{ hours: number }>(
    `SELECT extract(epoch FROM s.expires_at - s.created_at) / 3600 AS hours
       FROM sessions s JOIN users u ON u.id = s.user_id WHERE u.email = $1 AND s.scope = 'admin'`,
    [admin.email],
  );
  expect(Number(session.hours)).toBe(8);
  // Sayfa yenilense de panel acik.
  await page.reload();
  await expect(page.getByRole("button", { name: "Çıkış" })).toBeVisible();
  expect(problems).toEqual([]);
});

test("üye panele giremez; sitedeki oturum panel için geçmez", async ({ page }) => {
  await memberLogin(page);
  await page.goto("/yonetim");
  await expect(page).toHaveURL(/\/yonetim\/giris/);
  const member = demoAccount("Bireysel");
  await panelLogin(page, member.email, member.password);
  await expect(page.locator("form")).toContainText("E-posta ya da şifre hatalı.");
  await panelLogin(page, admin.email, "yanlis-sifre");
  await expect(page.locator("form")).toContainText("E-posta ya da şifre hatalı.");
});

test("çıkış oturumu kapatır; askıya alınan ya da süresi dolan yöneticinin oturumu geçersiz", async ({ page }) => {
  const enter = async () => {
    await page.goto("/yonetim/giris");
    await panelLogin(page, admin.email, admin.password);
    await expect(page.getByRole("button", { name: "Çıkış" })).toBeVisible();
  };
  try {
    await enter();
    const before = await adminSessions();
    await page.getByRole("button", { name: "Çıkış" }).click();
    await expect(page).toHaveURL(/\/yonetim\/giris/);
    await expect.poll(adminSessions).toBe(before - 1);
    await page.goto("/yonetim");
    await expect(page).toHaveURL(/\/yonetim\/giris/);

    await enter();
    await sql("UPDATE users SET status = 'suspended' WHERE email = $1", [admin.email]);
    await page.goto("/yonetim/siparisler");
    await expect(page).toHaveURL(/\/yonetim\/giris/);
    await sql("UPDATE users SET status = 'active' WHERE email = $1", [admin.email]);

    await enter();
    // 8 saat gecmis gibi.
    await sql(
      `UPDATE sessions SET expires_at = now() - interval '1 second'
        WHERE scope = 'admin' AND user_id = (SELECT id FROM users WHERE email = $1)`,
      [admin.email],
    );
    await page.goto("/yonetim");
    await expect(page).toHaveURL(/\/yonetim\/giris/);
  } finally {
    await sql("UPDATE users SET status = 'active' WHERE email = $1", [admin.email]);
  }
});

test("oturum bitince menüden geçilen ekran ve panel işlemi giriş ekranına götürür; giriş sonrası aynı ekrana dönülür (kod incelemesi 7.2)", async ({ page }) => {
  const expire = () =>
    sql(
      `UPDATE sessions SET expires_at = now() - interval '1 second'
        WHERE scope = 'admin' AND user_id = (SELECT id FROM users WHERE email = $1)`,
      [admin.email],
    );
  const nav = page.locator("nav");

  // Menuden gecis (sayfa yeniden yuklenmez): bos sayfa degil, giris ekrani.
  await page.goto("/yonetim/giris");
  await panelLogin(page, admin.email, admin.password);
  await expect(page.getByRole("button", { name: "Çıkış" })).toBeVisible();
  await expire();
  await nav.getByRole("button", { name: "Müşteriler ve Servis" }).click();
  await nav.getByRole("link", { name: "Mesajlar" }).click();
  await expect(page).toHaveURL(/\/yonetim\/giris\?next=%2Fyonetim%2Fmesajlar$/);
  // Giris ekraninda kalir (eski oturum bilgisiyle panele geri donmez).
  await expect(page.locator("#admin-email")).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/\/yonetim\/giris/);
  await panelLogin(page, admin.email, admin.password);
  await expect(page).toHaveURL(/\/yonetim\/mesajlar$/);

  // Panel islemi (Mesajlar'da durum kaydi) 401 alinca da giris ekrani.
  await page.locator("tbody tr").first().click();
  await expire();
  const status = page.getByLabel("Durum");
  await status.selectOption((await status.inputValue()) === "read" ? "new" : "read");
  await page.getByRole("button", { name: "Kaydet" }).click();
  await expect(page).toHaveURL(/\/yonetim\/giris\?next=%2Fyonetim%2Fmesajlar$/);
});

test("aynı adresten 10 başarısız panel girişinden sonra o adres 15 dakika giriş deneyemez; kapalıyken gelen deneme kayda yazılmaz (K-94)", async ({ request }) => {
  // Her calistirmada baska adres: sayac sunucunun belleginde durur.
  const ip = `198.51.100.${1 + Math.floor(Math.random() * 250)}`;
  const from = (address: string) => ({ "x-forwarded-for": address });
  const since = (await sql<{ max: number | null }>("SELECT max(id)::int AS max FROM audit_log"))[0].max ?? 0;
  // Farkli e-postalarla: hesap kilidi (K-94) bunlari durdurmaz, adres siniri durdurur.
  for (let i = 0; i < 10; i++) {
    const answer = await request.post("/api/yonetim/oturum/giris", { data: { email: `yok-${i}@ornek.com`, password: "yanlis" }, headers: from(ip) });
    expect(answer.status()).toBe(401);
  }
  // Dogru bilgiyle de o adresten giris denenemez.
  const closed = await request.post("/api/yonetim/oturum/giris", { data: admin, headers: from(ip) });
  expect([closed.status(), (await closed.json()).error]).toEqual([429, "Çok fazla deneme yapıldı. 15 dakika sonra tekrar deneyin."]);
  // Basarisiz denemeler kayitta (10 satir); adresi kapatan deneme bunu yazar, kapaliyken gelen yazilmaz.
  const rows = await sql<{ changes: Record<string, string> }>(
    "SELECT changes FROM audit_log WHERE id > $1 AND action = 'login_failed' AND host(ip) = $2 ORDER BY id",
    [since, ip],
  );
  expect(rows).toHaveLength(10);
  expect(rows[0].changes).toEqual({ Sonuç: "E-posta ya da şifre hatalı" });
  expect(rows[9].changes).toEqual({ Sonuç: "E-posta ya da şifre hatalı · bu adresten giriş 15 dakika kapatıldı" });
  // Baska adresten yonetici girebilir.
  const other = await request.post("/api/yonetim/oturum/giris", { data: admin, headers: from(ip === "198.51.100.251" ? "198.51.100.252" : "198.51.100.251") });
  expect(other.status()).toBe(200);
});

test("panelde de aynı adresten 10 yanlış şifreden sonra o adresten 15 dakika giriş yapılamaz, başka adresten girilir; başarısız girişler İşlem Kaydı'nda (K-94)", async ({ request }) => {
  // Kilit testi gercek yoneticiyi (README) kilitlemez: kendi yonetici hesabini acar, sonunda siler
  // (kod incelemesi 11.7; test yarida kalsa da sonraki panel testleri girebilsin).
  const lockAdmin = { email: `kilit-${Date.now()}@ornek.com`, password: "KilitDeneme123" };
  await registerMember(request, lockAdmin.email, lockAdmin.password);
  await sql("UPDATE users SET role = 'admin' WHERE email = $1", [lockAdmin.email]);
  const since = (await sql<{ max: number | null }>("SELECT max(id)::int AS max FROM audit_log"))[0].max ?? 0;
  // Her calistirmada baska adres: adres siniri (yukaridaki test) sunucunun belleginde durur.
  // Basliksiz istekler sunucuda tek adresten (127.0.0.1) sayilir; o adres kapanirsa sonraki panel testleri giremezdi.
  const n = 1 + Math.floor(Math.random() * 250);
  const here = { "x-forwarded-for": `192.0.2.${n}` };
  const elsewhere = { "x-forwarded-for": `192.0.2.${n === 251 ? 252 : 251}` };
  const attempt = (password: string, headers = here) =>
    request.post("/api/yonetim/oturum/giris", { data: { email: lockAdmin.email, password }, headers });
  try {
    for (let i = 0; i < 9; i++) expect((await attempt("yanlis")).status()).toBe(401);
    // Ayni adresten baska yonetici girer: adres siniri sifirlanir (attempts.ts), bu hesabin sayaci kalir.
    // Boylece asagidaki kilit adres sinirinin degil hesap + adres kilidinin sonucudur.
    expect((await request.post("/api/yonetim/oturum/giris", { data: admin, headers: here })).status()).toBe(200);
    const tenth = await attempt("yanlis");
    expect([tenth.status(), (await tenth.json()).error]).toEqual([429, "Çok fazla deneme yapıldı. 15 dakika sonra tekrar deneyin."]);
    expect((await attempt(lockAdmin.password)).status()).toBe(429);
    // Baska adresten ayni hesaba girilir: e-postayi bilen biri yoneticiyi herkese kilitleyemez.
    expect((await attempt(lockAdmin.password, elsewhere)).status()).toBe(200);
    // Basarisiz denemeler kayitta: yapan bilinmez; yazilan e-posta, adres ve sonuc (kod incelemesi 2.3).
    const failed = await sql<{ actor_user_id: string | null; actor_name: string; entity_label: string; changes: Record<string, string>; ip: string | null }>(
      "SELECT actor_user_id, actor_name, entity_label, changes, host(ip) AS ip FROM audit_log WHERE id > $1 AND action = 'login_failed' AND entity_label = $2 ORDER BY id",
      [since, lockAdmin.email.toLowerCase()],
    );
    expect(failed).toHaveLength(11);
    expect(failed[0]).toMatchObject({ actor_user_id: null, actor_name: "Bilinmiyor", entity_label: lockAdmin.email.toLowerCase(), changes: { Sonuç: "E-posta ya da şifre hatalı" }, ip: `192.0.2.${n}` });
    expect(failed[9].changes).toEqual({ Sonuç: "Çok fazla yanlış deneme: giriş kilitli" });
    expect(failed[10].changes).toEqual({ Sonuç: "Çok fazla yanlış deneme: giriş kilitli" });
  } finally {
    await sql("DELETE FROM users WHERE email = $1", [lockAdmin.email]);
  }
});
