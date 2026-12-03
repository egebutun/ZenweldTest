import { SESSION, expect, openDrawer, readDb, setWarehouseStock, test } from "./yardimci";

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
  const hero = page.locator("section").first();
  await expect(hero.getByRole("link", { name: /Makineleri Keşfet/ })).toHaveAttribute("href", "#makineler");
  await expect(hero.getByRole("link", { name: "Teknik Özellikler" })).toHaveAttribute("href", "#karsilastirma");
  // Acilis: FORCE yazisinin altindan yukselen kaynak ustasi (dekoratif) yuklenir.
  const welder = page.locator('img[src$="/images/force/kaynak-ustasi.webp"]');
  await expect(welder).toBeVisible();
  await expect.poll(() => welder.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  // Dort makine aralikli durur: hicbiri yanindakinin ustune binmez; kaydirinca yerleri degismez.
  const rects = () => page.locator(".zw-force-unit").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
  const units = await rects();
  expect(units).toHaveLength(4);
  for (let i = 1; i < units.length; i++) expect(units[i].left).toBeGreaterThanOrEqual(units[i - 1].right);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  expect((await rects()).map((r) => r.left)).toEqual(units.map((r) => r.left));
  // Kaydirin yazisi ve numaralar yok
  await expect(page.getByText("Kaydırın")).toHaveCount(0);
  // Yontemler bandi sabittir (K-114: sayfada yalnizca yumusak belirme); sayfada sonsuz donen animasyon yok.
  const band = page.locator("ul", { has: page.getByText("Jeneratör ile Çalışabilme", { exact: true }) });
  await expect(band.locator(":scope > li")).toHaveCount(8);
  await expect(band.getByText("Sinerjik Program")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.effect?.getTiming().iterations === Infinity).length))
    .toBe(0);
  await expect(page.locator("#makineler")).not.toContainText("01");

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

test("/force sade (K-114): ışık, parlama, yansıma ve arkada silik yazı yok; ortak özellikler üzerine gelince değişmez; dik tablette açılışta boşluk yok", async ({ page, problems }) => {
  await page.goto("/force");
  // Sayfadaki hicbir ogede gecisli (isik) zemin, gecisli yazi, ince cizgili silik yazi, yansima ya da karisim yok.
  const effects = await page.locator("main").evaluate((main) =>
    [...main.querySelectorAll("*")]
      .filter((el) => {
        const s = getComputedStyle(el) as CSSStyleDeclaration & { webkitBoxReflect?: string };
        return (
          /gradient/.test(s.backgroundImage) ||
          s.backgroundClip === "text" ||
          parseFloat(s.webkitTextStrokeWidth) > 0 ||
          (s.webkitBoxReflect ?? "none") !== "none" ||
          s.mixBlendMode !== "normal"
        );
      })
      .map((el) => el.className.toString()),
  );
  expect(effects).toEqual([]);
  // Ortak ozellik kutulari tiklanmaz: uzerine gelince zemini degismez.
  const dna = page.locator("section").filter({ has: page.getByRole("heading", { level: 2, name: "Güçlü. Dayanıklı. Kolay." }) });
  const cell = dna.getByRole("heading", { level: 3, name: "Kolay servis" }).locator("..");
  await cell.scrollIntoViewIfNeeded();
  const before = await cell.evaluate((el) => getComputedStyle(el).backgroundColor);
  await cell.hover();
  await page.waitForTimeout(600);
  expect(await cell.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(before);

  // Dik tablette acilis icerigi kadar: makinelerle alttaki yazi arasinda bos alan kalmaz.
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto("/force");
  const hero = page.locator("section").first();
  const machinesBottom = Math.max(...(await hero.locator(".zw-force-unit").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().bottom))));
  const copyTop = (await hero.getByText("Kompakt gövde.").boundingBox())!.y;
  expect(copyTop - machinesBottom).toBeLessThan(120);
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
  // Genis ekranda tablo; telefon listesi (gizli) sayilmaz.
  const table = section.locator("table").filter({ visible: true });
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

test("/force teknik özellikler tablette ve dizüstünde: Sepete Ekle yazısı hiçbir kolonda kesilmez", async ({ page, problems }) => {
  for (const width of [820, 1024, 1280]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/force#karsilastirma");
    const table = page.locator("#karsilastirma table").filter({ visible: true });
    const buttons = table.locator("tfoot").getByRole("button", { name: /Sepete Ekle/i });
    await expect(buttons).toHaveCount(4);
    for (const button of await buttons.all()) {
      const fits = await button.evaluate((b) => b.scrollWidth <= b.clientWidth && b.getBoundingClientRect().width >= 90);
      expect(fits, `${width} px: Sepete Ekle kesiliyor`).toBe(true);
    }
  }
  expect(problems).toEqual([]);
});

test("/force teknik özellikler telefonda: yana kaydırma yok, makine adları sabit, değerler yan yana; altında fiyat ve Sepete Ekle", async ({ page, problems }) => {
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/force#karsilastirma");
    const section = page.locator("#karsilastirma");
    const table = section.locator("table").filter({ visible: true });
    await expect(table).toHaveCount(1);
    const names = table.locator("thead [data-machine]");
    await expect(names).toHaveText(["ForceMIG 200", "ForceTIG 200", "ForceArc 200", "ForceCut 45"]);
    // Tablo ekrana sigar: ne sayfa ne tablo yana kayar
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const box = (await table.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    // Her ozellik kendi satirinda; altinda makinelerin degerleri yan yana
    const values = (label: string) => table.locator("tbody").filter({ has: page.locator(`th:text-is("${label}")`) }).locator("td");
    await expect(values("Akım ayar aralığı")).toHaveText(["30–200 A", "10–200 A", "20–200 A", "18–45 A"]);
    await expect(values("Net ağırlık")).toHaveText(["11,00 kg", "5,00 kg", "3,56 kg", "4,60 kg"]);
    // Asagi inince makine adlari basligin altinda gorunur kalir
    await values("Net ağırlık").first().scrollIntoViewIfNeeded();
    const head = (await names.first().boundingBox())!;
    expect(head.y).toBeGreaterThanOrEqual(70);
    expect(head.y).toBeLessThan(120);
    // Altta her makine: fiyat, kesilmeyen Sepete Ekle ve kalp
    const cards = section.locator("li").filter({ visible: true });
    await expect(cards).toHaveCount(4);
    for (const card of await cards.all()) {
      await expect(card).toContainText("₺");
      await expect(card.getByRole("button", { name: "Favori" })).toBeVisible();
      const add = card.getByRole("button", { name: /Sepete Ekle/i });
      expect(await add.evaluate((b) => b.scrollWidth <= b.clientWidth)).toBe(true);
    }
  }
  // Isaret kaldirilinca kolon da kalkar
  const section = page.locator("#karsilastirma");
  await section.locator("label").filter({ hasText: /^ForceTIG 200$/ }).click();
  await expect(section.locator("table").filter({ visible: true }).locator("thead [data-machine]")).toHaveText(["ForceMIG 200", "ForceArc 200", "ForceCut 45"]);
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
  // Ornek veride butun aktif bayiler Force Bayi isaretli: listede 29 bayi, haritada il basina bir nokta
  await expect(map.locator("[data-force-dealer]")).toHaveCount(29);
  await expect(map.locator("[data-force-city]")).toHaveCount(25);
  await expect(map).toContainText("29 bayi · 25 il");

  // Il noktasina dokununca il secilir, listede o ilin bayileri kalir
  await map.getByRole("button", { name: "Ankara: 2 Force bayisi" }).click();
  await expect(map.locator("select")).toHaveValue("Ankara");
  await expect(map.locator("ul > li")).toHaveCount(2);
  // Listedeki bayiye dokununca adres, Ara ve Yol Tarifi
  await map.locator("ul").getByRole("button", { name: /Ostim Kaynak Ekipmanları/ }).click();
  await expect(map).toContainText("Ostim OSB, Örnek Sok. No:7, Yenimahalle / Ankara");
  await expect(map.getByRole("link", { name: "Ara", exact: true })).toHaveAttribute("href", "tel:+903120000004");
  await expect(map.getByRole("link", { name: /Yol Tarifi/ })).toHaveAttribute("href", /google\.com\/maps\/dir/);

  // Tek bayili ilde bayinin bilgileri hemen acilir
  await map.getByRole("button", { name: "Konya: 1 Force bayisi" }).click();
  await expect(map).toContainText("Büsan Örnek Cad. No:55, Selçuklu / Konya");

  // Il secimi listeyi daraltir; Tum iller hepsini gosterir
  await map.locator("select").selectOption("İzmir");
  await expect(map.locator("ul > li")).toHaveCount(2);
  await expect(map.locator("ul")).toContainText("Ege Kaynak Sanayi");
  await map.locator("select").selectOption("");
  await expect(map.locator("ul > li")).toHaveCount(29);
  expect(problems).toEqual([]);
});

test.describe("panel", () => {
  test.use({ storageState: SESSION.admin });

  test("Bayiler: Force Bayi işareti kaldırılan bayi Force haritasından çıkar; etiket sitenin başka yerinde görünmez", async ({ page, problems }) => {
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
    await expect(map.locator("[data-force-dealer]")).toHaveCount(28);
    await expect(map.getByRole("button", { name: /Ostim Kaynak Ekipmanları/ })).toHaveCount(0);
    await expect(map.getByRole("button", { name: "Ankara: 1 Force bayisi" })).toBeVisible();

    // Bayi ve servis aginda bayi yerinde; Force Bayi diye bir etiket yok
    await page.goto("/yetkili-bayi-ve-servis-agi");
    await expect(page.getByText("Ostim Kaynak Ekipmanları").first()).toBeVisible();
    await expect(page.locator("main")).not.toContainText("Force Bayi");
    expect(problems).toEqual([]);
  });
});

test("anasayfa: Force Serisi şeridinin Force Serisini İncele düğmesi ve tanıtım alanındaki tek düğme /force'a gider", async ({ page, problems }) => {
  await page.goto("/");
  const strip = page.locator("section[data-force-seridi]");
  await expect(strip.getByRole("link", { name: /Force Serisini İncele/ })).toHaveAttribute("href", "/force");
  const hero = page.locator('section[aria-roledescription="carousel"]');
  await hero.getByRole("button", { name: "Force Serisi" }).click();
  const cta = hero.getByRole("link", { name: /Force Serisini İncele/ });
  // Force sayfasinda Teklif Al dugmesi yok (yalnizca Force Serisini Incele).
  await expect(cta.locator("..").getByRole("link")).toHaveCount(1);
  await cta.click();
  await expect(page).toHaveURL(/\/force$/);
  expect(problems).toEqual([]);
});
