import type { Page } from "@playwright/test";
import { changeDb, expect, readDb, test } from "./yardimci";

/**
 * ANASAYFA (demo modu; docs/WEBSITE-KULLANIM.md › 3, KARARLAR K-47)
 *
 * Tanitim alaninin uc sayfasi, sabit guven seridi, kategori kartlari, Force /
 * Jasic seritleri ve bolum sirasi. Veritabani modundaki hali:
 * tests/e2e-db/anasayfa.spec.ts.
 */
test.use({ viewport: { width: 1440, height: 900 } });

const section = (page: Page, title: string) =>
  page.locator("section").filter({ has: page.getByRole("heading", { level: 2, name: title, exact: true }) });

test("tanıtım alanı: üç sayfa; sekme ve oklar değiştirir; fare dışarıdayken kendiliğinden döner", async ({ page, problems }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Zenweld Kaynak Makineleri ve Plazma Kesme Sistemleri");

  const hero = page.locator('section[aria-roledescription="carousel"]');
  const slides = hero.locator('[aria-roledescription="slide"]');
  await expect(slides).toHaveCount(3);
  await expect(slides.nth(0)).toHaveAttribute("aria-hidden", "false");
  await expect(slides.nth(0).getByRole("link", { name: /Ürünleri Keşfet/ })).toHaveAttribute("href", "/ekipmanlar");

  // Genis ekranda kirmizi ust baslik (sekme adi) gorunmez; ayni ad alttaki sekmede yazar.
  await expect(slides.nth(0).getByText("Zenweld", { exact: true })).toBeHidden();

  await hero.getByRole("button", { name: "Force Serisi" }).click();
  await expect(slides.nth(1)).toHaveAttribute("aria-hidden", "false");
  await expect(slides.nth(0)).toHaveAttribute("aria-hidden", "true");
  await expect(slides.nth(1).getByRole("link", { name: /Force Serisini İncele/ })).toHaveAttribute("href", "/force");
  await expect(slides.nth(1).getByText("ForceMIG", { exact: true })).toHaveCount(0);

  await hero.getByRole("button", { name: "Sonraki" }).click();
  await expect(slides.nth(2)).toHaveAttribute("aria-hidden", "false");
  await expect(slides.nth(2).getByRole("link", { name: /Lazer Makinelerini İncele/ })).toHaveAttribute(
    "href",
    "/ekipmanlar/lazer-makineleri",
  );
  await hero.getByRole("button", { name: "Sonraki" }).click();
  await expect(slides.nth(0)).toHaveAttribute("aria-hidden", "false");

  // Fare tanitim alanindan cikinca 7 saniye sonra sonraki sayfa gelir.
  await page.mouse.move(700, 890);
  await expect(slides.nth(1)).toHaveAttribute("aria-hidden", "false", { timeout: 10_000 });
  expect(problems).toEqual([]);
});

test("telefonda tanıtım alanının kırmızı üst başlığı (sekme adı) görünür; sekmelerde yazı yok", async ({ page, problems }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const slide = page.locator('[aria-roledescription="slide"]').first();
  await expect(slide.getByText("Zenweld", { exact: true })).toBeVisible();
  expect(problems).toEqual([]);
});

/** Guven seridinin sabit yazilari (deger + aciklama, aralarinda bosluk yok). */
const TRUST = [
  "29+Yetkili bayi ve servis noktası",
  "25Şehirde satış ve servis",
  "+12 ayOnline kayıtla ücretsiz garanti uzatma",
  "12 taksitKredi kartına taksit",
  "₺5.000Üzeri siparişlerde ücretsiz kargo",
  "14 günİade hakkı",
  "Havale & Kredi Kartı & Vadeli & ÇekÖdeme seçenekleri",
  "2 ofisİstanbul · İzmir",
];

test("güven şeridi sabit yazıdır; bayi ve mağaza ayarı değişse de aynı kalır", async ({ page, problems }) => {
  await page.goto("/");
  const trust = page.getByRole("region", { name: "Neden güvenle alışveriş" }).locator("ul").first();
  for (const text of TRUST) await expect(trust).toContainText(text);
  await expect(trust).not.toContainText("Bireysel");
  await expect(trust).not.toContainText("Kurumsal");

  await changeDb(page, (db) => {
    db.dealers = db.dealers.slice(0, 3);
    db.settings.shop.freeShippingThreshold = 7500;
    db.settings.company.offices = db.settings.company.offices.slice(0, 1);
  });
  for (const text of TRUST) await expect(trust).toContainText(text);
  expect(problems).toEqual([]);
});

test("bölüm sırası, kategori kartları, Force, Jasic ve çok fonksiyonlu makine şeritleri; Kampanyalı Ürünler yok", async ({ page, problems }) => {
  await page.goto("/");
  const db = await readDb(page);

  // Bolum sirasi (KARARLAR K-47, K-174); seritler veri gelince cizilir
  await expect(page.getByRole("heading", { level: 2, name: "Çok Fonksiyonlu Kaynak Makineleri" })).toBeVisible();
  const titles = await page.locator("main h2").allTextContents();
  const order = [
    "Ne arıyorsunuz?",
    "Force Serisi",
    "Jasic Lazer Ürünleri",
    "Çok Fonksiyonlu Kaynak Makineleri",
    "Hangi kaynak makinesi size uygun?",
    "Size En Yakın Zenweld Bayi ve Yetkili Servisini Bulun",
    "Gerçek İşler, Gerçek Kaynak",
  ];
  const at = order.map((title) => titles.indexOf(title));
  expect(at.every((i) => i >= 0), titles.join(" | ")).toBe(true);
  expect(at).toEqual([...at].sort((a, b) => a - b));
  expect(titles).toContain("Blog");
  expect(titles).not.toContain("Kampanyalı Ürünler");

  // Ekipmanlar'in kategorileri ve diger uc bolum; kartlarda sira numarasi yok
  const cards = section(page, "Ne arıyorsunuz?");
  await expect(cards.getByText("01", { exact: true })).toHaveCount(0);
  const equipment = db.categories.filter((c) => c.section === "ekipmanlar");
  for (const c of equipment) {
    await expect(cards.getByRole("link", { name: new RegExp(c.name.replace(/[()]/g, "\\$&")) })).toHaveAttribute(
      "href",
      `/ekipmanlar/${c.group}/${c.slug}`,
    );
  }
  for (const [name, href] of [["Güvenlik", "/guvenlik"], ["Aksesuarlar", "/aksesuarlar"], ["Dolgu Metalleri", "/dolgu-metalleri"]]) {
    await expect(cards.getByRole("link", { name: new RegExp(`^${name}`) })).toHaveAttribute("href", href);
  }

  const active = db.products.filter((p) => p.active);
  const force = active.filter((p) => p.filterValues?.["model-serisi"]?.includes("force"));
  const jasic = active.filter((p) => p.brand === "Jasic");
  expect(force.length).toBeGreaterThan(0);
  expect(jasic.length).toBeGreaterThan(0);
  for (const p of force) await expect(section(page, "Force Serisi")).toContainText(p.name);
  for (const p of jasic) await expect(section(page, "Jasic Lazer Ürünleri")).toContainText(p.name);

  // Cok fonksiyonlu makineler (K-174): kategorinin yayindaki urunleri; ust yazi "Multiprocess"; Tumunu Gor kategoriye
  const multi = db.categories.find((c) => c.id === "c1.2.4")!;
  const multiprocess = section(page, multi.name);
  await expect(multiprocess).toContainText("Multiprocess");
  await expect(multiprocess.getByRole("link", { name: /Tümünü Gör/ })).toHaveAttribute("href", `/ekipmanlar/${multi.group}/${multi.slug}`);
  const inCategory = active.filter((p) => p.categorySlug === multi.slug);
  expect(inCategory.length).toBeGreaterThan(0);
  for (const p of inCategory) await expect(multiprocess).toContainText(p.name);
  // Yalnizca bu kategorinin urunleri (serit dolsun diye kartlar tekrar edebilir).
  const hrefs = await multiprocess.locator('a[href^="/urun/"]').evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  expect([...new Set(hrefs)].sort()).toEqual(inCategory.map((p) => `/urun/${p.slug}`).sort());

  expect(problems).toEqual([]);
});

test("kategori kartları aynı boyda; görsel alanı her kartta aynı, lazer kaynak fotoğrafının oranında; görsel alanın ortasında", async ({ page, problems }) => {
  await page.goto("/");
  const cards = page.locator(".zw-cat-card");
  await cards.first().scrollIntoViewIfNeeded();
  await expect(cards.first()).toBeVisible();
  const sizes = await cards.evaluateAll((els) =>
    els.map((card) => {
      const r = card.getBoundingClientRect();
      const box = card.querySelector("img")!.parentElement!.getBoundingClientRect();
      const img = card.querySelector("img")!.getBoundingClientRect();
      return {
        card: `${Math.round(r.width)}x${Math.round(r.height)}`,
        box: `${Math.round(box.width)}x${Math.round(box.height)}`,
        // Gorsel (object-contain) alanin tamamini kaplar; icerigi alanin ortasinda.
        fills: Math.round(img.x - box.x) === 0 && Math.round(img.y - box.y) === 0 && Math.round(img.width) === Math.round(box.width),
        centered: Math.abs(box.x + box.width / 2 - (r.x + r.width / 2)) < 1,
        ratio: Math.round((box.width / box.height) * 100) / 100,
      };
    }),
  );
  expect(sizes.length).toBeGreaterThan(4);
  expect(new Set(sizes.map((s) => s.card)).size, JSON.stringify(sizes)).toBe(1);
  expect(new Set(sizes.map((s) => s.box)).size, JSON.stringify(sizes)).toBe(1);
  for (const s of sizes) expect(s).toMatchObject({ fills: true, centered: true, ratio: Math.round((1100 / 942) * 100) / 100 });
  expect(problems).toEqual([]);
});

test("bayi haritası yakınlaşırken sayfadan çıkılınca hata vermez", async ({ page, problems }) => {
  // Leaflet yakinlasirken haritaya leaflet-zoom-anim ekler; yakinlasmayi CSS
  // gecisi bitince ya da 250 ms sonra bir zamanlayiciyla bitirir. Harita o
  // arada kaldirildiysa (map.remove) zamanlayicinin adimi hata vermemeli
  // (DealerMap'in temizligi; yoksa "_leaflet_pos" hatasi). Testin on kosulu
  // "harita kaldirilirken yakinlasma suruyor": eskiden gecis ve zamanlayici
  // 5 sn'ye uzatiliyordu; makine yukluyken Force'a gecis bundan uzun surunce
  // yakinlasma bitiyor, test ara sira dusuyordu. Simdi saate bagli degil:
  // gecis bitmeyecek kadar uzun (10 dk), Leaflet'in 250 ms'lik zamanlayicisi
  // da bekletilir. Harita sayfadan kalkinca (Force'a gecilince) yakinlasmanin
  // surdugu kaydedilir; Leaflet haritayi kaldirinca (kabin _leaflet_id'si
  // silinir; React'in temizligi sayfa degistikten biraz sonra calisir)
  // bekletilen adim calistirilir ve hatasiz calistigi beklenir. Temizlik
  // kapatilinca test duser (denendi).
  type Olcum = { zoomingWhenRemoved?: boolean; leafletStepRan?: boolean; leafletStepHeld?: boolean };
  for (let i = 0; i < 3; i++) {
    await page.goto("/");
    // Isaretler cizildi (isaretin kutusu 0x0, gorunen kisim icindeki cizim).
    await expect(page.locator(".leaflet-marker-icon")).not.toHaveCount(0);
    const pane = page.locator(".leaflet-map-pane").first();
    // Acilistaki cerceveleme yakinlasmasi bitsin.
    await expect(pane).not.toHaveClass(/leaflet-zoom-anim/);
    await page.addStyleTag({ content: ".leaflet-zoom-anim .leaflet-zoom-animated { transition-duration: 600s !important; }" });
    await page.evaluate(() => {
      const w = window as unknown as Olcum;
      const pane = document.querySelector(".leaflet-map-pane")!;
      const box = pane.closest(".leaflet-container") as (Element & { _leaflet_id?: number }) | null;
      const original = window.setTimeout;
      let held: (() => void) | undefined;
      // Leaflet'in yakinlasmayi bitiren 250 ms'lik zamanlayicisi harita kalkana kadar bekler.
      window.setTimeout = ((fn: TimerHandler, ms?: number, ...args: unknown[]) => {
        if (ms === 250 && typeof fn === "function" && pane.classList.contains("leaflet-zoom-anim")) {
          window.setTimeout = original;
          held = () => fn(...args);
          w.leafletStepHeld = true;
          return original(() => {}, 0);
        }
        return original(fn, ms, ...args);
      }) as typeof window.setTimeout;
      // Harita leaflet tarafindan kaldirilinca bekletilen adim calisir (hata
      // verirse sayfa hatasi olarak yakalanir).
      const runWhenRemoved = () => {
        if (box?._leaflet_id !== undefined) {
          original(runWhenRemoved, 20);
          return;
        }
        try {
          held?.();
        } finally {
          w.leafletStepRan = held !== undefined;
        }
      };
      // Harita sayfadan kaldirildigi an yakinlasma suruyor muydu?
      new MutationObserver((_, obs) => {
        if (pane.isConnected) return;
        obs.disconnect();
        w.zoomingWhenRemoved = pane.classList.contains("leaflet-zoom-anim");
        runWhenRemoved();
      }).observe(document.body, { childList: true, subtree: true });
    });
    await page.locator(".leaflet-control-zoom-in").first().click();
    await expect(pane).toHaveClass(/leaflet-zoom-anim/);
    await page.waitForFunction(() => (window as unknown as Olcum).leafletStepHeld === true);
    await page.locator("header nav").getByRole("link", { name: "FORCE" }).click();
    await expect(page).toHaveURL(/\/force$/);
    await page.waitForFunction(() => (window as unknown as Olcum).leafletStepRan === true);
    expect(await page.evaluate(() => (window as unknown as Olcum).zoomingWhenRemoved)).toBe(true);
  }
  expect(problems).toEqual([]);
});

test("videolar: bayi bulucunun altında; açılışta oynatıcı yüklenmez, Oynat'a basınca çerezsiz YouTube açılır; oklar ve noktalar (K-125)", async ({
  page,
  problems,
}) => {
  await page.goto("/");
  const videos = page.getByRole("region", { name: "Videolar" });
  await expect(section(page, "Gerçek İşler, Gerçek Kaynak")).toBeVisible();
  // 5 nokta; yandaki kartlar da tiklaninca ortaya gelir.
  await expect(page.getByRole("button", { name: /^\d\. videoyu göster$/ })).toHaveCount(5 + 4);
  await expect(page.locator("iframe")).toHaveCount(0);

  // Ortadaki kart 1. video; yaninda yapisik urun karti (ornek veride Y300 QCW, secenekli):
  // ad urun sayfasina gider, fiyat, favori, adet ve "Sepete Ekle" (hizli secim penceresi; K-126).
  // Videonun altinda ayrica urun satiri yok.
  await expect(videos.getByRole("button", { name: "1. videoyu oynat" })).toBeVisible();
  const card = videos.locator("div.z-20");
  await expect(card.getByRole("link", { name: "Y300 QCW Lazer Kaynak Makinesi" })).toHaveAttribute("href", "/urun/y300-qcw");
  await card.getByRole("button", { name: "Sepete Ekle" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Tepe Güç");
  await expect(dialog.getByRole("button", { name: "1000 W", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(card).toContainText("₺");
  // Favori dugmesinin adi sabit; favoride olup olmadigi aria-pressed ile okunur (kalan notlar 7.9).
  await expect(card.getByRole("button", { name: "Favori" })).toHaveAttribute("aria-pressed", "false");
  await card.getByRole("button", { name: "Favori" }).click();
  await expect(card.getByRole("button", { name: "Favori" }).locator("svg")).toHaveClass(/fill-zw-red-600/);
  await expect(card.getByRole("button", { name: "Favori" })).toHaveAttribute("aria-pressed", "true");
  await card.getByRole("button", { name: "Favori" }).click();
  await page.getByRole("button", { name: "Sonraki video" }).click();
  await expect(videos.getByRole("button", { name: "2. videoyu oynat" })).toBeVisible();
  await page.getByRole("button", { name: "Önceki video" }).click();

  await videos.getByRole("button", { name: "1. videoyu oynat" }).click();
  const player = videos.locator("iframe");
  await expect(player).toHaveCount(1);
  await expect(player).toHaveAttribute("src", /^https:\/\/www\.youtube-nocookie\.com\/embed\/QtZ7JdNzFVo\?autoplay=1/);

  // Baska videoya gecilince oynatici kapanir.
  await page.getByRole("button", { name: "Sonraki video" }).click();
  await expect(videos.locator("iframe")).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("sayfa kayması 0,1 altında: yorum şeridi kayan halkaya geçerken kartlar yerinden çıkmaz (SEO.md › 18, madde 6)", async ({ page, problems }) => {
  await page.addInitScript(() => {
    (window as unknown as { __cls: number }).__cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
        if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto("/");
  // Ornek veride seritte iki yorum var; halkaya gecmesi icin ekrana sigmayacak kadar yorum eklenir.
  await changeDb(page, (db) => {
    const base = db.reviews.find((r) => r.featured && r.approved)!;
    for (let i = 1; i <= 8; i++) db.reviews.push({ ...base, id: `rv-serit-${i}`, authorName: `Deneme ${i}` });
  });
  const strip = page.locator("section", { has: page.getByRole("heading", { name: "Müşterilerimiz Ne Diyor?" }) }).locator("figure").first();
  // Demo modunda sayfa once sunucudaki ornek veriyle cizilir, sonra tarayicidaki
  // kopyaya (eklenen yorumlar) gecer; bu gecisin kaymasi ekranin disinda kalsin
  // diye once tarayicidaki veri beklenir. Serit yalnizca ekrandayken doner
  // (SEO.md › 18, madde 7): sonra ekrana getirilir.
  await expect(page.getByText("Deneme 8").first()).toBeAttached();
  await strip.scrollIntoViewIfNeeded();
  // Halka donuyor: kartlar kaydirmayla yer degistiriyor.
  const x = () => strip.evaluate((el) => Number(/translateX\((-?[\d.]+)px\)/.exec((el as HTMLElement).style.transform)?.[1] ?? Number.NaN));
  await expect.poll(x).not.toBeNaN();
  // Sabit sure yerine serit en az 20 px yol alana kadar beklenir (saniyede 22 px):
  // yavas makinede de olcum serit gercekten donerken okunur.
  const start = await x();
  await expect.poll(async () => Math.abs((await x()) - start)).toBeGreaterThanOrEqual(20);
  expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(0.1);
  expect(problems).toEqual([]);
});

test("alt bilgideki yıl tarayıcının saatinden gelir; yıl dönünce eski sayfa hata vermez (kod incelemesi 8.7)", async ({ page, problems }) => {
  // Sayfa bu yil hazirlandi; ziyaretci gelecek yilin 1 Ocak'inda aciyor.
  const next = new Date().getFullYear() + 1;
  await page.clock.setFixedTime(new Date(`${next}-01-01T00:30:00+03:00`));
  await page.goto("/");
  await expect(page.locator("footer")).toContainText(`© ${next} ZENWELD`);
  expect(problems).toEqual([]);
});
