import { SESSION, changeDb, expect, openDrawer, openMenu, readDb, setWarehouseStock, test } from "./yardimci";

/**
 * FORCE SAYFASI (/force; demo modu; docs/WEBSITE-KULLANIM.md › Force Serisi)
 *
 * Ust menunun ilk basligi FORCE dogrudan /force'u acar (menusu yok).
 * Sayfada dort makinenin bolumu (Force katalogundaki tur, slogan, one cikan
 * ozellikler ve simgeler), kapanista Force bayileri haritasi (KARARLAR
 * K-115), en altta teknik ozellikler: dort makinenin katalogdaki degerleri;
 * ziyaretci makineleri isaretler, tablo yalnizca secilenleri gosterir (her
 * kolonun altinda fiyat, Sepete Ekle ve favori kalbi). Veritabani modundaki
 * hali: tests/e2e-db/force.spec.ts.
 */

/** Makine, katalogdaki slogan, one cikan ozelliklerinden biri, urun sayfasi. */
const MACHINES = [
  ["ForceMIG 200", "MIG kaynağında profesyonel çözüm!", "D.200 (5 kg) makara tel kullanımı", "/urun/forcemig-200"],
  ["ForceTIG 200", "TIG kaynağında profesyonel çözüm!", "TIG Pulse fonksiyonu", "/urun/forcetig-200"],
  ["ForceArc 200", "MMA kaynağında profesyonel çözüm!", "Elektrot çapına göre sinerjik program", "/urun/forcearc-200-mma"],
  ["ForceCut 45", "Plazma kesimde profesyonel çözüm!", "16 mm'ye kadar kopartma kapasitesi", "/urun/forcecut-45"],
] as const;

test.use({ viewport: { width: 1440, height: 900 } });

test("üst menü: FORCE ilk başlık, menü açmadan /force'a gider", async ({ page, problems }) => {
  await page.goto("/");
  const nav = page.locator("header nav");
  await expect(nav.locator("> *").first()).toHaveText("FORCE");
  // Once bir menu acilir (sayfa hazir); FORCE'un uzerine gelince menu kapanir, yenisi acilmaz.
  await openMenu(page, nav.getByText("Ekipmanlar", { exact: true }).first(), page.locator(".zw-mega"));
  await nav.getByRole("link", { name: "FORCE" }).hover();
  await expect(page.locator(".zw-mega")).toHaveCount(0);
  await nav.getByRole("link", { name: "FORCE" }).click();
  await expect(page).toHaveURL(/\/force$/);
  await expect(page).toHaveTitle(/Force Serisi/);
  expect(problems).toEqual([]);
});

test("telefon menüsü: FORCE en üstte, doğrudan bağlantı", async ({ page, problems }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const drawer = await openDrawer(page);
  await expect(drawer.locator("a, button").first()).toHaveText("FORCE");
  await drawer.getByRole("link", { name: "FORCE" }).click();
  await expect(page).toHaveURL(/\/force$/);
  expect(problems).toEqual([]);
});

test("/force: başlık, dört makine bölümü ürün sayfalarına bağlanır", async ({ page, problems }) => {
  await page.goto("/force");
  // Basligin adi ekran okuyucu icin "Zenweld Force Serisi"; dev FORCE yazisi okunmaz.
  await expect(page.getByRole("heading", { level: 1, name: "Zenweld Force Serisi", exact: true })).toBeVisible();
  // Acilista yalnizca FORCE yazisi, usta ve makineler: slogan ve dugme yok (slogan makine kartlarinin basligi).
  const hero = page.locator("section").first();
  await expect(hero.getByRole("link")).toHaveCount(0);
  await expect(hero).not.toContainText("Kompakt gövde");
  // Kirmizi "Zenweld Force Serisi" ust yazisi yok: ad yalnizca basligin ekran okuyucu metni.
  await expect(hero.getByText("Zenweld Force Serisi")).toHaveCount(1);
  await expect(hero.locator("h1 .sr-only")).toHaveText("Zenweld Force Serisi");
  // Acilis: FORCE yazisinin onundeki kaynak ustasi (dekoratif) yuklenir.
  const welder = page.locator('img[src$="/images/force/kaynak-ustasi-katalog.webp"]');
  await expect(welder).toBeVisible();
  await expect.poll(() => welder.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  // Dort makine aralikli durur: hicbiri yanindakinin ustune binmez; kaydirinca yerleri degismez.
  const rects = () => page.locator(".zw-force-unit").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
  const units = await rects();
  expect(units).toHaveLength(4);
  // Usta govdesine gore ortadadir (gorselin agirlik merkezi %69'da) ve makinelerin arkasinda
  // kalmaz: makineler yalnizca gorselin zemine karisan alt kenarina (%10) yaklasir.
  // Olcmeden once acilistaki belirme biter (kayan seritteki sonsuz hareket haric).
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished),
    ),
  );
  const w = (await welder.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(Math.abs(w.x + w.width * 0.694 - viewport.width / 2)).toBeLessThan(viewport.width * 0.02);
  expect(w.y + w.height * 0.9).toBeLessThanOrEqual(Math.min(...(await rects()).map((u) => u.top)));
  for (let i = 1; i < units.length; i++) expect(units[i].left).toBeGreaterThanOrEqual(units[i - 1].right);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  expect((await rects()).map((r) => r.left)).toEqual(units.map((r) => r.left));
  // Kaydirin yazisi ve numaralar yok
  await expect(page.getByText("Kaydırın")).toHaveCount(0);
  const lineup = page.locator("section").filter({ has: page.getByRole("heading", { level: 2, name: /^Kompakt gövde\. Tam\sgüç\.$/ }) });
  await expect(lineup).toContainText("MIG, TIG, MMA ve plazma kesimde profesyonel çözüm.");
  await expect(lineup).not.toContainText("01");
  await expect(lineup).not.toContainText("Zenweld Force Serisi");

  for (const [name, slogan, highlight, href] of MACHINES) {
    const chapter = page.locator("section").filter({ has: page.getByRole("heading", { level: 2, name }) });
    await expect(chapter).toHaveCount(1);
    await expect(chapter).toContainText(slogan);
    await expect(chapter).toContainText("Öne Çıkan Özellikleri");
    await expect(chapter).toContainText(highlight);
    // Katalogdaki ozellik simgeleri: dort makinede de IGBT ve jenerator
    await expect(chapter).toContainText("IGBT teknolojisi");
    await expect(chapter).toContainText("Jeneratör ile çalışabilme");
    await expect(chapter.getByRole("link", { name: /Ürünü İncele/ })).toHaveAttribute("href", href);
    await expect(chapter.getByRole("button", { name: /Sepete Ekle/i })).toBeVisible();
  }
  expect(problems).toEqual([]);
});

test("/force garanti: 2 yıl garantili | Force bayiden al, +1 yıl kazan; makine kartlarının üstünde; Garantini Başlat Garanti Kaydı'nı açar", async ({ page, problems }) => {
  await page.goto("/force");
  // Kayan seridin altinda garanti vurgusu (KARARLAR K-114; kural K-38, K-133, K-139 degismez).
  // Butun urunler 2 yil garantili; +1 yil online kayitta istenen uzatma (kosullari Garanti Kaydi'nda).
  const warranty = page.getByRole("complementary", { name: /^2\syıl garantili\s*:\s*Force bayiden al, \+1\syıl\skazan$/ });
  const heading = warranty.getByRole("heading", { level: 2 });
  await expect(heading.locator("span:not(.sr-only):not([aria-hidden])")).toHaveText([/^2\syıl garantili$/, /^Force bayiden al, \+1\syıl\skazan$/]);
  await expect(warranty).not.toContainText("30 gün");
  // Iki yazi ayni boyda, arada dik cizgi.
  const sizes = await heading.locator("span:not(.sr-only):not([aria-hidden])").evaluateAll((els) => els.map((e) => getComputedStyle(e).fontSize));
  expect(new Set(sizes).size).toBe(1);
  await expect(heading.locator("span[aria-hidden]")).toBeVisible();
  const lineup = page.getByRole("heading", { level: 2, name: /^Kompakt gövde\. Tam\sgüç\.$/ });
  await warranty.scrollIntoViewIfNeeded();
  expect((await warranty.boundingBox())!.y).toBeLessThan((await lineup.boundingBox())!.y);

  await warranty.getByRole("link", { name: /Garantini Başlat/ }).click();
  await expect(page).toHaveURL(/\/garanti\/kayit$/);
  expect(problems).toEqual([]);
});

test("/force Bayi Bul (makine bölümü ve tablo): ürün sayfasındaki gibi makineyi stokta tutan bütün bayiler", async ({ page, problems }) => {
  // Ostim Kaynak Ekipmanlari ForceMIG 200'u stokta tutar; Force Bayi isareti kaldirilir: Bayi Bul
  // Force isaretine bakmaz (ornek veride butun bayiler Force bayisi; KARARLAR K-114, K-115).
  await page.goto("/urun/forcemig-200");
  await changeDb(page, (db) => {
    db.dealers.find((d) => d.name === "Ostim Kaynak Ekipmanları")!.forceDealer = false;
  });
  // Bayi kartlari dugme oldugu icin adlari (h3) baslik rolunde degil; h3 ile aranir.
  const count = async (dialog: ReturnType<typeof page.getByRole>) =>
    Number((await dialog.getByText(/^\d+ nokta bulundu$/).innerText()).split(" ")[0]);

  // Urun sayfasi: stoktaki butun bayiler (Force isareti aranmaz).
  await page.getByRole("button", { name: "Stoktaki Bayileri Gör" }).click();
  let dialog = page.getByRole("dialog");
  await expect(dialog.locator("h3", { hasText: "Ostim Kaynak Ekipmanları" })).toBeVisible();
  const all = await count(dialog);
  expect(all).toBeGreaterThan(1);

  // Force sayfasi: ayni makinenin Bayi Bul'u ayni pencere, ayni bayiler.
  await page.goto("/force");
  const mig = page.locator("#force-mig");
  await mig.getByRole("button", { name: "Bayi Bul" }).click();
  dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Size En Yakın Zenweld Bayi ve Yetkili Servisini Bulun");
  await expect(dialog).toContainText("Aranan ürün: ForceMIG 200");
  await expect.poll(() => count(dialog)).toBe(all);
  await expect(dialog.locator("h3", { hasText: "Ostim Kaynak Ekipmanları" })).toBeVisible();
  // Pencere ust menunun ustunde acilir; Kapat ile kapanir. (Acik pencere olculur:
  // sayfada gizli telefon menusu de bir penceredir; SEO.md › 16 › B8.3.)
  const top = await dialog.evaluate((node) => {
    const d = node.getBoundingClientRect();
    return document.elementFromPoint(d.left + d.width / 2, d.top + 10)?.closest('[role="dialog"]') !== null;
  });
  expect(top).toBe(true);
  await dialog.getByRole("button", { name: /Kapat/ }).click();
  await expect(dialog).toHaveCount(0);

  // Teknik Ozellikler tablosunda da her makinenin altinda ayni Bayi Bul.
  const table = page.locator("#karsilastirma table");
  const migColumn = (await table.locator("thead [data-model]").allInnerTexts()).findIndex((t) => t.includes("ForceMIG 200"));
  await table.locator("tfoot td").nth(migColumn).getByRole("button", { name: "Bayi Bul" }).click();
  await expect(dialog).toContainText("Aranan ürün: ForceMIG 200");
  await expect.poll(() => count(dialog)).toBe(all);
  await expect(table.locator("tfoot").getByRole("button", { name: "Bayi Bul" })).toHaveCount(4);
  expect(problems).toEqual([]);
});

test("/force teknik özellikler: dört makine, katalogdaki değerler; makineler işaretlenir; fiyat, Sepete Ekle ve kalp; stokta olmayan eklenmez", async ({ page, problems }) => {
  await page.goto("/force");
  const cut = (await readDb(page)).products.find((p) => p.slug === "forcecut-45")!;
  // ForceCut 45 bu testte depoda yok (KARARLAR K-82)
  await setWarehouseStock(page, { [cut.sku]: 0 });
  await page.goto("/force#karsilastirma");
  const section = page.locator("#karsilastirma");
  await expect(section.getByRole("heading", { level: 2 })).toHaveText("Teknik Özellikler");
  const table = section.locator("table");
  const columns = table.locator("thead [data-model]");
  const pick = (name: string) => section.locator("label").filter({ hasText: new RegExp(`^${name}$`) });

  // Yalnizca dort makine; acilista dordu de secili, sayfadaki sirayla
  await expect(section.getByRole("checkbox")).toHaveCount(4);
  await expect(columns).toHaveText(["ForceMIG 200", "ForceTIG 200", "ForceArc 200", "ForceCut 45"]);

  // Satirlar ve degerler Force katalogundan (urun kayitlarindan degil)
  await expect(table.locator("tbody tr")).toHaveCount(11);
  const row = (name: string) => table.locator("tbody tr").filter({ has: page.getByRole("rowheader", { name, exact: true }) }).locator("td");
  await expect(row("Makine kodu")).toHaveText(["30100000074", "30100000073", "30100000072", "30100000075"]);
  await expect(row("Şebeke voltajı")).toHaveText(["230 V", "220 V", "230 V", "230 V"]);
  await expect(row("Akım ayar aralığı")).toHaveText(["30–200 A", "10–200 A", "20–200 A", "18–45 A"]);
  await expect(row("Boşta çalışma voltajı")).toHaveText(["62 V", "65 V", "65 V", "340 V"]);
  await expect(row("Boyutlar (Y × G × D)")).toHaveText(["382 × 227 × 490 mm", "246 × 152 × 360 mm", "210 × 135 × 281 mm", "217 × 149 × 403 mm"]);
  await expect(row("Net ağırlık")).toHaveText(["11,00 kg", "5,00 kg", "3,56 kg", "4,60 kg"]);

  // Kolonun carpisi makineyi cikarir; secim temizlenince tablo yok
  await table.getByRole("button", { name: "ForceTIG 200: Tablodan çıkar" }).click();
  await expect(section.getByRole("checkbox", { name: "ForceTIG 200" })).not.toBeChecked();
  await expect(columns).toHaveText(["ForceMIG 200", "ForceArc 200", "ForceCut 45"]);
  await section.getByRole("button", { name: "Seçimi temizle" }).click();
  await expect(table).toHaveCount(0);
  await expect(section).toContainText("en az bir makine işaretleyin");

  // Secilenler secim sirasina bakilmadan sayfadaki sirayla
  await pick("ForceCut 45").click();
  await pick("ForceMIG 200").click();
  await expect(columns).toHaveText(["ForceMIG 200", "ForceCut 45"]);
  const prices = table.locator("tfoot td");
  await expect(prices).toHaveCount(2);
  for (const cell of await prices.all()) {
    await expect(cell).toContainText("₺");
    await expect(cell.getByRole("button", { name: "Favori" })).toBeVisible();
  }
  await expect(prices.nth(1)).toContainText(/Stokta Yok/i);
  await expect(prices.nth(1).getByRole("button", { name: /Sepete Ekle/i })).toHaveCount(0);

  // ForceMIG 200: sepete eklenir; kalp favorilere ekler
  const mig = prices.nth(0);
  await mig.getByRole("button", { name: /Sepete Ekle/i }).click();
  await expect(mig.getByRole("button", { name: /Sepete eklendi/i })).toBeVisible();
  const heart = mig.getByRole("button", { name: "Favori" });
  await heart.click();
  await expect(heart).toHaveAttribute("aria-pressed", "true");

  await page.goto("/sepet");
  await expect(page.locator("main")).toContainText("ForceMIG 200");
  expect(problems).toEqual([]);
});

test("/force kapanış: Destek ve Garanti düğmesi, Yetkili Bayi Bul yok; haritada Force bayileri il il, liste ve bayi bilgisi", async ({ page, problems }) => {
  await page.goto("/force");
  const cta = page.locator("section").filter({ has: page.getByRole("heading", { name: "Force'u yakından görün." }) });
  await expect(cta.getByRole("link", { name: "Destek ve Garanti" })).toHaveAttribute("href", "/destek");
  await expect(cta.getByRole("link", { name: /Yetkili Bayi Bul/ })).toHaveCount(0);
  // Kapanis ve harita teknik ozelliklerin ustunde; tablo sayfanin en sonunda
  const order = await page.evaluate(() => {
    const ids = [...document.querySelectorAll("section")].map((s) => (s.querySelector("#force-bayileri") ? "harita" : s.id));
    return ids.filter((id) => id === "harita" || id === "karsilastirma");
  });
  expect(order).toEqual(["harita", "karsilastirma"]);

  const map = page.locator("#force-bayileri");
  await map.scrollIntoViewIfNeeded();
  await expect(map.getByRole("img", { name: "Force bayilerinin Türkiye haritası" })).toBeVisible();
  // Ornek veride 29 bayinin 19'u Force Bayi (K-163): listede 19 bayi, haritada il basina bir nokta
  await expect(map.locator("[data-force-dealer]")).toHaveCount(19);
  await expect(map.locator("[data-force-city]")).toHaveCount(18);
  await expect(map).toContainText("19 bayi · 18 il");

  // Il noktasina dokununca il secilir, listede o ilin bayileri kalir
  await map.getByRole("button", { name: "Ankara: 2 Force bayisi" }).click();
  await expect(map.locator("select")).toHaveValue("Ankara");
  await expect(map.locator("[data-force-dealer]")).toHaveCount(2);
  // Listedeki bayiye dokununca adres, Ara ve Yol Tarifi
  await map.locator("[data-force-dealer]", { hasText: "Ostim Kaynak Ekipmanları" }).click();
  await expect(map).toContainText("Ostim OSB, Örnek Sok. No:7, Yenimahalle / Ankara");
  await expect(map.getByRole("link", { name: "Ara", exact: true })).toHaveAttribute("href", "tel:+903120000004");
  await expect(map.getByRole("link", { name: /Yol Tarifi/ })).toHaveAttribute("href", /google\.com\/maps\/dir/);
  // Force yetkilileri paneldeki sirayla (K-164): fotografsiz, bas harfler; telefon, WhatsApp, e-posta baglanti
  const contacts = map.locator("[data-force-yetkilileri]");
  await expect(contacts).toContainText("Force yetkilileri");
  await expect(contacts.locator("[data-yetkili]")).toHaveCount(2);
  const first = contacts.locator("[data-yetkili]").first();
  await expect(first).toContainText("AD");
  await expect(first).toContainText("Ayşe Demir");
  await expect(first).toContainText("Force Satış Sorumlusu");
  await expect(first.getByRole("link", { name: "+90 533 100 00 02" })).toHaveAttribute("href", "tel:+905331000002");
  await expect(first.getByRole("link", { name: "WhatsApp" })).toHaveAttribute("href", "https://wa.me/905331000002");
  await expect(first.getByRole("link", { name: "ayse.demir@example.com" })).toHaveAttribute("href", "mailto:ayse.demir@example.com");
  const second = contacts.locator("[data-yetkili]").nth(1);
  await expect(second).toContainText("Hakan Çelik");
  await expect(second.getByRole("link")).toHaveCount(1);

  // Tek bayili ilde bayinin bilgileri hemen acilir
  await map.getByRole("button", { name: "Konya: 1 Force bayisi" }).click();
  await expect(map).toContainText("Büsan Örnek Cad. No:55, Selçuklu / Konya");

  // Il secimi listeyi daraltir; Tum iller hepsini gosterir
  // Izmir'de Ege Kaynak Sanayi Force bayisi, Bornova Hirdavat degil
  await map.locator("select").selectOption("İzmir");
  await expect(map.locator("[data-force-dealer]")).toHaveCount(1);
  await expect(map.locator("[data-force-dealer]")).toContainText("Ege Kaynak Sanayi");
  await map.locator("select").selectOption("");
  await expect(map.locator("[data-force-dealer]")).toHaveCount(19);
  expect(problems).toEqual([]);
});

test.describe("panel", () => {
  test.use({ storageState: SESSION.admin });

  test("Bayiler: Force Bayi işareti kaldırılan bayi Force haritasından çıkar; bayi haritasında normal işaretle, rozetsiz görünür", async ({ page, problems }) => {
    await page.goto("/yonetim/bayiler");
    const row = page.locator("tr", { hasText: "Ostim Kaynak Ekipmanları" });
    await expect(row.getByText("Force", { exact: true })).toBeVisible();
    await row.getByRole("button", { name: "Düzenle" }).click();
    const dialog = page.getByRole("dialog");
    const force = dialog.getByRole("checkbox", { name: /Force Bayi/ });
    await expect(force).toBeChecked();
    await force.uncheck();
    await dialog.getByRole("button", { name: "Kaydet" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(row.getByText("Force", { exact: true })).toHaveCount(0);

    await page.goto("/force");
    const map = page.locator("#force-bayileri");
    await map.scrollIntoViewIfNeeded();
    await expect(map.locator("[data-force-dealer]")).toHaveCount(18);
    await expect(map.getByRole("button", { name: /Ostim Kaynak Ekipmanları/ })).toHaveCount(0);
    await expect(map.getByRole("button", { name: "Ankara: 1 Force bayisi" })).toBeVisible();

    // Bayi ve servis aginda bayi yerinde; artik Force rozeti yok, haritada normal isaret (K-163)
    await page.goto("/yetkili-bayi-ve-servis-agi");
    const card = page.locator("main button").filter({ has: page.locator("h3", { hasText: "Ostim Kaynak Ekipmanları" }) });
    await expect(card).toBeVisible();
    await expect(card.getByText("Force Bayi", { exact: true })).toHaveCount(0);
    await expect(page.locator('[data-bayi-isaret="force"]')).toHaveCount(18);
    await expect(page.locator('[data-bayi-isaret="bayi"]')).toHaveCount(11);
    expect(problems).toEqual([]);
  });

  test("Bayiler: Google Maps'ten yapıştırılan 'enlem, boylam' ikiye ayrılır; boş ya da sınır dışı konum alanın adıyla uyarır (kod incelemesi 7.7)", async ({ page, problems }) => {
    await page.goto("/yonetim/bayiler");
    await page.locator("tr", { hasText: "Ostim Kaynak Ekipmanları" }).getByRole("button", { name: "Düzenle" }).click();
    const dialog = page.getByRole("dialog");
    const lat = dialog.getByLabel("Enlem (lat)");
    const lng = dialog.getByLabel("Boylam (lng)");
    await lat.evaluate((input) => {
      const data = new DataTransfer();
      data.setData("text/plain", "39.9334, 32.8597");
      input.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    });
    await expect(lat).toHaveValue("39.9334");
    await expect(lng).toHaveValue("32.8597");
    // Bos kutu 0 sayilmaz.
    await lat.fill("");
    await dialog.getByRole("button", { name: "Kaydet" }).click();
    await expect(dialog).toContainText("Enlemi (lat) yazın (ör. 41.0082).");
    await lat.fill("95");
    await dialog.getByRole("button", { name: "Kaydet" }).click();
    await expect(dialog).toContainText("Enlem (lat) -90 ile 90 arasında olmalı.");
    await lat.fill("39.9334");
    await dialog.getByRole("button", { name: "Kaydet" }).click();
    await expect(dialog).toHaveCount(0);
    expect(problems).toEqual([]);
  });

  test("Bayiler: Force yetkilileri eklenir ve sıralanır; kurallar; kaydedilince Force haritasında ve Bayi ve Servis Ağı kartında görünür", async ({ page, problems }) => {
    await page.goto("/yonetim/bayiler");
    const row = page.locator("tr", { hasText: "Siteler Teknik Hırdavat" });
    await expect(row).toContainText("1 yetkili");
    await row.getByRole("button", { name: "Düzenle" }).click();
    const dialog = page.getByRole("dialog");
    const editor = dialog.locator("[data-force-yetkilileri]");
    const people = editor.locator("[data-yetkili]");
    await expect(people).toHaveCount(1);
    await expect(people.first().getByLabel(/Ad Soyad/)).toHaveValue("Emre Şahin");

    await editor.getByRole("button", { name: "Yetkili Ekle" }).click();
    await expect(people).toHaveCount(2);
    await dialog.getByRole("button", { name: "Kaydet" }).click();
    await expect(dialog).toContainText("2. Force yetkilisi: ad soyad ve telefon zorunludur.");
    const added = people.nth(1);
    await added.getByLabel(/Ad Soyad/).fill("Can Er");
    await added.getByLabel(/Görevi/).fill("Teknik Destek");
    await added.getByLabel(/^Telefon/).fill("0312 100 00 99");
    await added.getByLabel(/E-posta/).fill("can@ornek");
    await dialog.getByRole("button", { name: "Kaydet" }).click();
    await expect(dialog).toContainText("2. Force yetkilisi: e-posta adresi geçersiz görünüyor.");
    await added.getByLabel(/E-posta/).fill("can.er@example.com");
    // Sira: yeni yetkili one alinir
    await editor.getByRole("button", { name: "2. yetkiliyi yukarı taşı" }).click();
    await expect(people.first().getByLabel(/Ad Soyad/)).toHaveValue("Can Er");
    await dialog.getByRole("button", { name: "Kaydet" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(row).toContainText("2 yetkili");

    // Force sayfasindaki haritada, paneldeki sirayla
    await page.goto("/force");
    const map = page.locator("#force-bayileri");
    await map.scrollIntoViewIfNeeded();
    await map.locator("[data-force-dealer]", { hasText: "Siteler Teknik Hırdavat" }).click();
    const cards = map.locator("[data-force-yetkilileri] [data-yetkili]");
    await expect(cards).toHaveCount(2);
    await expect(cards.first()).toContainText("CE");
    await expect(cards.first()).toContainText("Teknik Destek");
    await expect(cards.first().getByRole("link", { name: "0312 100 00 99" })).toHaveAttribute("href", "tel:03121000099");
    await expect(cards.nth(1)).toContainText("Emre Şahin");

    // Bayi ve Servis Agi: Force bayisinin kartinda yetkililer; Force bayisi olmayanda yok
    await page.goto("/yetkili-bayi-ve-servis-agi");
    const card = (name: string) => page.locator("main button").filter({ has: page.locator("h3", { hasText: name }) });
    await expect(card("Siteler Teknik Hırdavat").locator("[data-yetkili]")).toHaveCount(2);
    await expect(card("Siteler Teknik Hırdavat").locator("[data-yetkili]").first()).toContainText("Can Er");
    await expect(card("Anadolu Kaynak Market").locator("[data-force-yetkilileri]")).toHaveCount(0);
    expect(problems).toEqual([]);
  });
});

test("bayi haritaları: Force bayileri F işaretiyle, diğerleri küçük iğneyle; açıklama kutusu; listede Force Bayi rozeti", async ({ page, problems }) => {
  // Ornek veride 29 bayinin 19'u Force Bayi (KARARLAR K-163).
  await page.goto("/yetkili-bayi-ve-servis-agi");
  const main = page.locator("main");
  await expect(main.locator('[data-bayi-isaret="force"]')).toHaveCount(19);
  await expect(main.locator('[data-bayi-isaret="bayi"]')).toHaveCount(10);
  const legend = main.locator("[data-harita-aciklama]");
  await expect(legend).toContainText("Force Bayi");
  await expect(legend).toContainText("Bayi");
  // Isaretler kucuk: bayi 20, Force bayisi 24 piksel genisliginde (secili degilken).
  const widths = async (kind: string) =>
    main.locator(`[data-bayi-isaret="${kind}"] svg`).evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute("width")))]);
  expect(await widths("bayi")).toEqual(["20"]);
  expect(await widths("force")).toEqual(["24"]);
  // Listede Force bayisinin kartinda rozet var, normal bayide yok.
  const card = (name: string) => main.locator("button").filter({ has: page.locator("h3", { hasText: name }) });
  await expect(card("Ostim Kaynak Ekipmanları").getByText("Force Bayi", { exact: true })).toBeVisible();
  await expect(card("Anadolu Kaynak Market").getByText("Force Bayi", { exact: true })).toHaveCount(0);

  // Anasayfa haritasi da ayni isaretlerle.
  await page.goto("/");
  await expect(page.locator('[data-bayi-isaret="force"]')).toHaveCount(19);
  await expect(page.locator('[data-bayi-isaret="bayi"]')).toHaveCount(10);
  await expect(page.locator("[data-harita-aciklama]")).toBeVisible();
  expect(problems).toEqual([]);
});

test("anasayfa: Force Serisi şeridinin Tümünü Gör'ü ve tanıtım alanındaki tek düğme /force'a gider", async ({ page, problems }) => {
  await page.goto("/");
  const strip = page.locator("section").filter({ has: page.getByRole("heading", { name: "Force Serisi", exact: true }) });
  await expect(strip.getByRole("link", { name: /Tümünü Gör/ })).toHaveAttribute("href", "/force");
  const hero = page.locator('section[aria-roledescription="carousel"]');
  await hero.getByRole("button", { name: "Force Serisi" }).click();
  const cta = hero.getByRole("link", { name: /Force Serisini İncele/ });
  // Force sayfasinda Teklif Al dugmesi yok (yalnizca Force Serisini Incele).
  await expect(cta.locator("..").getByRole("link")).toHaveCount(1);
  await cta.click();
  // Adres, Force sayfasi cizilince degisir; yavas makinede 5 sn'yi gecebilir.
  await expect(page).toHaveURL(/\/force$/, { timeout: 15_000 });
  expect(problems).toEqual([]);
});
