import type { Page } from "@playwright/test";
import { SESSION, demoAccount, expect, field, readDb, serviceAccount, test } from "./yardimci";

/**
 * TEKNIK SERVIS MODULU, 1. ASAMA: GIRIS VE CERCEVE (docs/TEKNIK-SERVIS.md,
 * IS-KURALLARI › 28; KARARLAR K-131)
 *
 * Yetkili servisler ve merkez servis ana siteden ayri bir giris sayfasindan
 * kullanici adiyla girer; acilan panel ana sitenin sayfalarini icermez.
 * Hesaplari yonetici panelden acar. Demo modunda veriler tarayicidadir:
 * her test kendi tarayicisinda calisir, ornek hesaplar degismez.
 */

async function signIn(page: Page, username: string, password: string) {
  await page.goto("/teknik-servis/giris");
  await field(page, "Kullanıcı adı").fill(username);
  await field(page, "Şifre").fill(password);
  await page.getByRole("button", { name: "Giriş Yap" }).click();
}

const serviceName = (page: Page) => page.locator("[data-servis-adi]");

test.describe("giriş", () => {
  test("ana sitenin giriş sayfasındaki bağlantı teknik servis girişini açar; e-posta alanı ve Üye Ol yok", async ({ page, problems }) => {
    await page.goto("/giris");
    await page.locator("main").getByRole("link", { name: "Teknik Servis Girişi" }).click();
    await expect(page).toHaveURL(/\/teknik-servis\/giris$/);
    await expect(page.getByRole("heading", { level: 1, name: "Teknik Servis Girişi" })).toBeVisible();

    await expect(field(page, "Kullanıcı adı")).toBeVisible();
    await expect(field(page, "Şifre")).toBeVisible();
    await expect(page.getByRole("link", { name: "Şifremi unuttum" })).toHaveAttribute("href", "/teknik-servis/sifremi-unuttum");
    await expect(page.locator("input[type=email]")).toHaveCount(0);
    await expect(page.getByText("Üye Ol")).toHaveCount(0);
    // Ana sitenin ust menusu ve alt bilgisi burada yok.
    await expect(page.getByRole("link", { name: "Ekipmanlar" })).toHaveCount(0);
    await expect(page.locator("footer")).toHaveCount(0);
    expect(problems).toEqual([]);
  });

  test("yanlış bilgide tek mesaj; üye ve yönetici hesabı kabul edilmez; doğru bilgiyle panel açılır, çıkışta kapanır", async ({ page, problems }) => {
    const { username, password } = serviceAccount("Yetkili Servis");
    await signIn(page, username, "yanlis-sifre");
    await expect(page.getByText("Kullanıcı adı ya da şifre hatalı.")).toBeVisible();
    for (const role of ["Bireysel", "Yönetici"] as const) {
      const account = demoAccount(role);
      await signIn(page, account.email, account.password);
      await expect(page.getByText("Kullanıcı adı ya da şifre hatalı.")).toBeVisible();
    }

    // Kullanici adi buyuk harfle ve boslukla yazilsa da girilir.
    await signIn(page, ` ${username.toUpperCase()} `, password);
    await expect(page).toHaveURL(/\/teknik-servis\/?$/);
    await expect(serviceName(page)).toHaveText("Ostim Kaynak Ekipmanları");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Hoş geldiniz");
    // Yalnizca aktif teknisyenler (ornek veride Tolga Polat pasif).
    await expect(page.locator("[data-teknisyenler] li")).toHaveText(["Okan Demirtaş"]);
    // Panel ana sitenin sayfalarini icermez.
    await expect(page.getByRole("link", { name: "Ekipmanlar" })).toHaveCount(0);
    await expect(page.locator("footer")).toHaveCount(0);

    // Girisliyken giris sayfasi panele gonderir.
    await page.goto("/teknik-servis/giris");
    await expect(page).toHaveURL(/\/teknik-servis\/?$/);

    await page.getByRole("button", { name: "Çıkış" }).click();
    await expect(page).toHaveURL(/\/teknik-servis\/giris$/);
    await page.goto("/teknik-servis");
    await expect(page).toHaveURL(/\/teknik-servis\/giris\?next=/);
    expect(problems).toEqual([]);
  });

  test("giriş yapmadan panel açılmaz; girişten sonra istenen sayfaya gidilir", async ({ page }) => {
    const { username, password } = serviceAccount("Merkez Servis");
    await page.goto("/teknik-servis/hesap");
    await expect(page).toHaveURL(/\/teknik-servis\/giris\?next=%2Fteknik-servis%2Fhesap$/);
    await field(page, "Kullanıcı adı").fill(username);
    await field(page, "Şifre").fill(password);
    await page.getByRole("button", { name: "Giriş Yap" }).click();
    await expect(page).toHaveURL(/\/teknik-servis\/hesap$/);
    await expect(serviceName(page)).toHaveText("Zenweld Merkez Servis");

    // Baska siteye yonlendirme kabul edilmez.
    await page.getByRole("button", { name: "Çıkış" }).click();
    await page.goto("/teknik-servis/giris?next=https://ornek.com/tuzak");
    await field(page, "Kullanıcı adı").fill(username);
    await field(page, "Şifre").fill(password);
    await page.getByRole("button", { name: "Giriş Yap" }).click();
    await expect(page).toHaveURL(/\/teknik-servis\/?$/);
  });

  test("servis hesabı ana siteye ve yönetim paneline giremez; oturumlar ayrıdır", async ({ page }) => {
    const { username, password } = serviceAccount("Yetkili Servis");
    await signIn(page, username, password);
    await expect(page).toHaveURL(/\/teknik-servis\/?$/);
    const email = (await readDb(page)).serviceAccounts.find((a) => a.username === username)!.email;

    // Servis oturumu aciksa da site ve panel oturumu acilmis olmaz.
    await page.goto("/hesabim");
    await page.locator("main").getByRole("link", { name: "Giriş Yap" }).click();
    // Giristen sonra Hesabim'a donulur (kod incelemesi 8.10).
    await expect(page).toHaveURL(/\/giris\?next=%2Fhesabim$/);
    await page.fill("#email", email);
    await page.fill("#password", password);
    await page.click("main form button[type=submit]");
    await expect(page.locator("main")).toContainText("E-posta ya da şifre hatalı.");

    await page.goto("/yonetim");
    await expect(page).toHaveURL(/\/yonetim\/giris/);
    await page.fill("#admin-email", email);
    await page.fill("#admin-password", password);
    await page.click("form button[type=submit]");
    await expect(page.locator("form")).toContainText("E-posta ya da şifre hatalı.");
  });
});

test.describe("şifre", () => {
  test("servis kendi şifresini değiştirir; eski şifre geçmez", async ({ page }) => {
    const { username, password } = serviceAccount("Merkez Servis");
    await signIn(page, username, password);
    await page.getByRole("link", { name: "Hesabım" }).click();
    await expect(page).toHaveURL(/\/teknik-servis\/hesap$/);
    const main = page.locator("main");
    const change = async (current: string, next: string, again = next) => {
      await field(main, "Mevcut şifre").fill(current);
      await field(main, "Yeni şifre").fill(next);
      await field(main, "Yeni şifre (tekrar)").fill(again);
      await main.getByRole("button", { name: "Şifreyi Değiştir" }).click();
    };
    await change("yanlis-sifre", "yenisifre2");
    await expect(main).toContainText("Mevcut şifre hatalı.");
    await change(password, "yenisifre2", "baskasifre3");
    await expect(main).toContainText("Şifreler eşleşmiyor.");
    await change(password, "yenisifre2");
    await expect(main).toContainText("Şifreniz değiştirildi.");

    await page.getByRole("button", { name: "Çıkış" }).click();
    await signIn(page, username, password);
    await expect(page.getByText("Kullanıcı adı ya da şifre hatalı.")).toBeVisible();
    await signIn(page, username, "yenisifre2");
    await expect(page).toHaveURL(/\/teknik-servis\/?$/);
  });

  test("şifremi unuttum: kullanıcı adı sorulur; hesap olsa da olmasa da aynı mesaj", async ({ page }) => {
    for (const username of [serviceAccount("Yetkili Servis").username, "olmayan-hesap"]) {
      await page.goto("/teknik-servis/giris");
      await page.getByRole("link", { name: "Şifremi unuttum" }).click();
      await expect(page).toHaveURL(/\/teknik-servis\/sifremi-unuttum$/);
      await expect(page.locator("input[type=email]")).toHaveCount(0);
      await field(page, "Kullanıcı adı").fill(username);
      await page.getByRole("button", { name: "Sıfırlama Bağlantısı Gönder" }).click();
      await expect(page.locator("main")).toContainText("kayıtlı e-posta adresine şifre sıfırlama bağlantısı gönderildi");
    }
    // Anahtarsiz ya da gecersiz baglanti.
    await page.goto("/teknik-servis/sifre-sifirla");
    await expect(page.locator("main")).toContainText("Bağlantı geçersiz ya da süresi dolmuş.");
    await expect(page.getByRole("link", { name: "Yeni bağlantı iste" })).toHaveAttribute("href", "/teknik-servis/sifremi-unuttum");
  });
});

test.describe("panel › Servis Hesapları", () => {
  test.use({ storageState: SESSION.admin });

  test("yönetici hesap açar; hesapla girilir; askıya alınan hesap giremez; silinen hesap listeden kalkar", async ({ page, problems }) => {
    page.on("dialog", (dialog) => dialog.accept());
    await page.goto("/yonetim");
    // Menude Teknik Servis bolumu: Servis Kayitlari (eski Servis Talepleri) da bu gruptadir.
    const menu = page.locator("#panel-menu");
    await menu.getByRole("button", { name: "Teknik Servis" }).click();
    await expect(menu.getByRole("link", { name: "Servis Kayıtları" })).toHaveAttribute("href", "/yonetim/servis-talepleri");
    await menu.getByRole("button", { name: "Müşteriler ve Servis" }).click();
    await expect(menu.getByRole("link", { name: "Servis Kayıtları" })).toHaveCount(1);
    await menu.getByRole("link", { name: "Servis Hesapları" }).click();
    await expect(page).toHaveURL(/\/yonetim\/servis-hesaplari$/);
    await expect(page.getByRole("heading", { level: 1, name: "Servis Hesapları" })).toBeVisible();
    const row = (username: string) => page.locator(`[data-servis-hesabi="${username}"]`);
    await expect(row("merkez")).toContainText("Zenweld Merkez Servis");
    await expect(row("ostim")).toContainText("Ostim Kaynak Ekipmanları");

    const dialog = page.getByRole("dialog");
    const save = () => dialog.getByRole("button", { name: "Kaydet" }).click();
    await page.getByRole("button", { name: "Hesap ekle" }).click();
    await save();
    await expect(dialog).toContainText("Kullanıcı adı, yetkili kişi ve e-posta zorunludur.");
    await field(dialog, "Kullanıcı adı").fill("Bursa Servis");
    await field(dialog, "Yetkili kişi").fill("Ayşe Usta");
    await field(dialog, "E-posta").fill("servis@bursa.ornek");
    await save();
    await expect(dialog).toContainText("Kullanıcı adı 3–32 karakter olmalı");
    await field(dialog, "Kullanıcı adı").fill("ostim");
    await save();
    await expect(dialog).toContainText("Bu kullanıcı adı başka bir hesapta kullanılıyor.");
    await field(dialog, "Kullanıcı adı").fill("bursa.servis");
    await save();
    await expect(dialog).toContainText("Yetkili servis hesabı için Bayiler'deki yetkili servisi seçin.");
    // Listede yalnizca yetkili servisler var.
    const options = await field(dialog, "Yetkili servis").locator("option").allTextContents();
    expect(options.some((o) => o.startsWith("Bursa Metal İşleme"))).toBe(true);
    expect(options.some((o) => o.startsWith("Başak Hırdavat"))).toBe(false);
    await field(dialog, "Yetkili servis").selectOption({ label: options.find((o) => o.startsWith("Bursa Metal İşleme"))! });
    await save();
    await expect(dialog).toContainText("Yeni hesap için şifre belirleyin.");
    await field(dialog, "Şifre").fill("kisa");
    await save();
    await expect(dialog).toContainText("Şifre en az 8 karakter olmalıdır.");
    await field(dialog, "Şifre").fill("bursasifre1");
    await save();
    await expect(dialog).toBeHidden();
    await expect(row("bursa.servis")).toContainText("Bursa Metal İşleme");
    await expect(row("bursa.servis")).toContainText("Henüz giriş yapmadı");
    await expect(row("bursa.servis")).toContainText("Aktif");

    // Yeni hesapla giris.
    await signIn(page, "bursa.servis", "bursasifre1");
    await expect(serviceName(page)).toHaveText("Bursa Metal İşleme");
    await page.getByRole("button", { name: "Çıkış" }).click();

    // Askiya alinan hesap giremez; sifre panelden degisir.
    await page.goto("/yonetim/servis-hesaplari");
    await expect(row("bursa.servis")).not.toContainText("Henüz giriş yapmadı");
    await page.getByRole("button", { name: "bursa.servis düzenle" }).click();
    await field(dialog, "Yeni şifre").fill("paneldenyeni2");
    await dialog.getByLabel("Hesap açık (giriş yapabilir)").uncheck();
    await save();
    await expect(dialog).toBeHidden();
    await expect(row("bursa.servis")).toContainText("Askıda");
    await signIn(page, "bursa.servis", "paneldenyeni2");
    await expect(page.getByText("Hesabınız kapalı. Lütfen Zenweld ile iletişime geçin.")).toBeVisible();

    await page.goto("/yonetim/servis-hesaplari");
    await page.getByRole("button", { name: "bursa.servis sil" }).click();
    await expect(row("bursa.servis")).toHaveCount(0);
    await signIn(page, "bursa.servis", "paneldenyeni2");
    await expect(page.getByText("Kullanıcı adı ya da şifre hatalı.")).toBeVisible();
    expect(problems).toEqual([]);
  });

  test("teknisyen eklenir, servis panelinde görünür; pasif teknisyen görünmez; aynı ad iki kez eklenmez", async ({ page }) => {
    page.on("dialog", (dialog) => dialog.accept());
    await page.goto("/yonetim/servis-hesaplari");
    const list = page.locator("[data-teknisyen-listesi]");
    await expect(list.locator("li")).toHaveText([/Emre Şahin/]);

    const service = field(page, "Servis");
    const ostim = (await service.locator("option").allTextContents()).find((o) => o.startsWith("Ostim Kaynak Ekipmanları"))!;
    await service.selectOption({ label: ostim });
    await expect(list.locator("li")).toHaveText([/Okan Demirtaş/, /Tolga Polat/]);

    const dialog = page.getByRole("dialog");
    await page.getByRole("button", { name: "Teknisyen ekle" }).click();
    await field(dialog, "Ad Soyad").fill("tolga polat");
    await dialog.getByRole("button", { name: "Kaydet" }).click();
    await expect(dialog).toContainText("Bu serviste aynı adla bir teknisyen var.");
    await field(dialog, "Ad Soyad").fill("Zeki Usta");
    await dialog.getByRole("button", { name: "Kaydet" }).click();
    await expect(dialog).toBeHidden();
    await expect(list.locator("li")).toHaveText([/Okan Demirtaş/, /Tolga Polat/, /Zeki Usta/]);
    await page.getByRole("button", { name: "Okan Demirtaş pasif yap" }).click();
    await expect(page.getByRole("button", { name: "Okan Demirtaş aktif yap" })).toBeVisible();
    await page.getByRole("button", { name: "Tolga Polat sil" }).click();
    await expect(list.locator("li")).toHaveText([/Okan Demirtaş/, /Zeki Usta/]);

    const { username, password } = serviceAccount("Yetkili Servis");
    await signIn(page, username, password);
    await expect(page.locator("[data-teknisyenler] li")).toHaveText(["Zeki Usta"]);
  });

  test("bayi silinirken teknik servis hesabının da silineceği söylenir; hesap ve teknisyenleri silinir", async ({ page }) => {
    const messages: string[] = [];
    page.on("dialog", (dialog) => {
      messages.push(dialog.message());
      void dialog.accept();
    });
    await page.goto("/yonetim/bayiler");
    await page.getByRole("button", { name: "Ege Kaynak Sanayi sil" }).click();
    await expect.poll(() => messages.length).toBe(1);
    expect(messages[0]).toBe("Ege Kaynak Sanayi silinsin mi? Bu servisin 1 teknik servis hesabı ve teknisyenleri de silinir.");
    await expect.poll(async () => (await readDb(page)).serviceAccounts.map((a) => a.username).sort()).toEqual(["kayseri", "merkez", "ostim"]);
    expect((await readDb(page)).serviceTechnicians.some((t) => t.dealerId === "d-ege-kaynak")).toBe(false);

    const { password } = serviceAccount("Yetkili Servis");
    await signIn(page, "ege", password);
    await expect(page.getByText("Kullanıcı adı ya da şifre hatalı.")).toBeVisible();
  });

  test("bayi yetkili servis olmaktan çıkınca hesabı giremez; listede “Yetkili servis değil” yazar", async ({ page }) => {
    const { username, password } = serviceAccount("Yetkili Servis");
    await page.goto("/yonetim/servis-hesaplari");
    const db = await readDb(page);
    db.dealers.find((d) => d.id === "d-ostim-kaynak")!.badges = ["yetkili-satici"];
    await page.evaluate((json) => localStorage.setItem("zenweld.db.v1", json), JSON.stringify(db));
    await page.reload();
    await expect(page.locator(`[data-servis-hesabi="${username}"]`)).toContainText("Yetkili servis değil");
    await signIn(page, username, password);
    await expect(page.getByText("Hesabınız kapalı. Lütfen Zenweld ile iletişime geçin.")).toBeVisible();
  });
});
