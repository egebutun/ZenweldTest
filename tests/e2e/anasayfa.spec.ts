import type { Page } from "@playwright/test";
import { changeDb, expect, readDb, test } from "./yardimci";

/**
 * ANASAYFA (demo modu; docs/WEBSITE-KULLANIM.md › 3, KARARLAR K-47)
 *
 * Tanitim alaninin uc sayfasi ve Durdur dugmesi, sabit guven seridi, kategori
 * kartlari, elle kaydirilan Force / Jasic / Kampanyali Urunler ve yorum
 * seritleri (kendiliginden kaymaz; WCAG 2.2.2) ve bolum sirasi. Veritabani modundaki hali:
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

test("tanıtım alanı: Durdur düğmesi dönmeyi ve sürekli hareketleri durdurur, Oynat sürdürür; ekrandan çıkınca kendiliğinden durur", async ({ page, problems }) => {
  await page.goto("/");
  const hero = page.locator('section[aria-roledescription="carousel"]');
  const progress = hero.locator(".zw-hero-progress");
  /** Ilerleme cizgisinin animasyonunda gecen sure (ms). */
  const elapsed = () => progress.evaluate((el) => Number(el.getAnimations()[0]?.currentTime ?? 0));
  /** Kivilcimlarin calisan animasyonu. */
  const runningEmbers = () =>
    hero.evaluate((el) => [...el.querySelectorAll(".zw-ember")].flatMap((e) => e.getAnimations()).filter((a) => a.playState === "running").length);
  await expect.poll(runningEmbers).toBeGreaterThan(0);

  await hero.getByRole("button", { name: "Tanıtımı durdur" }).click();
  await expect(hero.getByRole("button", { name: "Tanıtımı oynat" })).toBeVisible();
  await page.mouse.move(700, 890);
  await expect(hero).toHaveAttribute("data-still", "true");
  expect(await runningEmbers()).toBe(0);
  const at = await elapsed();
  await page.waitForTimeout(1200);
  expect(await elapsed()).toBe(at);

  await hero.getByRole("button", { name: "Tanıtımı oynat" }).click();
  await page.mouse.move(700, 890);
  await expect(hero).toHaveAttribute("data-still", "false");
  await expect.poll(elapsed).toBeGreaterThan(at);

  // Asagi inilince (tanitim alani ekranda degil) hicbir sey calismaz.
  await page.getByRole("heading", { level: 2, name: "Kampanyalı Ürünler" }).scrollIntoViewIfNeeded();
  await expect(hero).toHaveAttribute("data-still", "true");
  expect(await runningEmbers()).toBe(0);
  expect(problems).toEqual([]);
});

test("hareket azaltma tercihinde tanıtım alanı dönmez, Durdur düğmesi görünmez; şeritler yine elle kaydırılır", async ({ page, problems }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const hero = page.locator('section[aria-roledescription="carousel"]');
  await expect(hero.getByRole("button", { name: "Sonraki" })).toBeVisible();
  await expect(hero.getByRole("button", { name: "Tanıtımı durdur" })).toBeHidden();
  // Yukleme iskeleti (kisa) bitince calisan animasyon kalmaz.
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)).toBe(0);
  const row = page.getByRole("list", { name: "Force Serisi" });
  await page.getByRole("button", { name: "Sonraki ürünler" }).first().click();
  await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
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

test("bölüm sırası, kategori kartları, Force ve Jasic şeritleri", async ({ page, problems }) => {
  await page.goto("/");
  const db = await readDb(page);

  // Bolum sirasi (KARARLAR K-47); seritler veri gelince cizilir
  await expect(page.getByRole("heading", { level: 2, name: "Kampanyalı Ürünler" })).toBeVisible();
  const titles = await page.locator("main h2").allTextContents();
  const order = [
    "Ne arıyorsunuz?",
    "Force Serisi",
    "Jasic Lazer Ürünleri",
    "Kampanyalı Ürünler",
    "Hangi kaynak makinesi size uygun?",
    "Size En Yakın Zenweld Bayi ve Yetkili Servisini Bulun",
    "Gerçek İşler, Gerçek Kaynak",
  ];
  const at = order.map((title) => titles.indexOf(title));
  expect(at.every((i) => i >= 0), titles.join(" | ")).toBe(true);
  expect(at).toEqual([...at].sort((a, b) => a - b));
  expect(titles).toContain("Blog");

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

  expect(problems).toEqual([]);
});

/** Seridin gorunur alanina giren kartlar (soldan saga, ilk kartin adi). */
const firstVisibleCard = (row: import("@playwright/test").Locator) =>
  row.evaluate((ul) => {
    const box = ul.getBoundingClientRect();
    const li = [...ul.children].find((c) => c.getBoundingClientRect().left >= box.left - 2);
    return li?.querySelector("a[href^='/urun/']")?.getAttribute("href") ?? "";
  });

test("ürün şeritleri: her ürün bir kez; kendiliğinden kaymaz; Önceki / Sonraki bir ekran kaydırır; sığan şeritte düğme yok", async ({ page, problems }) => {
  await page.goto("/");
  const db = await readDb(page);
  const force = db.products.filter((p) => p.active && p.filterValues?.["model-serisi"]?.includes("force"));
  const jasic = db.products.filter((p) => p.active && p.brand === "Jasic");

  // Force: her urun bir kez (eskiden kesintisiz donus icin iki kez basiliyordu).
  const forceSection = section(page, "Force Serisi");
  const row = forceSection.getByRole("list", { name: "Force Serisi" });
  await expect(row.locator(":scope > li")).toHaveCount(force.length);
  for (const p of force) await expect(row.locator(`a[href="/urun/${p.slug}"]`).first()).toBeAttached();

  // Kendiliginden kaymaz.
  await row.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  expect(await row.evaluate((el) => el.scrollLeft)).toBe(0);

  // Force seridinin yaninda seri sutunu: makine sayisi ve Force sayfasina giden dugme.
  await expect(forceSection.locator("[data-force-sayisi]")).toHaveText(`Seride ${force.length} makine`);
  await expect(forceSection.getByRole("link", { name: /Force Serisini İncele/ })).toHaveAttribute("href", "/force");
  // Genis ekranda sutunun yaninda 3 kart sigar; 10 urunde Onceki / Sonraki gorunur.
  const prev = forceSection.getByRole("button", { name: "Önceki ürünler" });
  const next = forceSection.getByRole("button", { name: "Sonraki ürünler" });
  await expect(prev).toHaveAttribute("aria-disabled", "true");
  await expect(next).toHaveAttribute("aria-disabled", "false");
  const first = await firstVisibleCard(row);
  await next.click();
  await expect.poll(() => firstVisibleCard(row)).not.toBe(first);
  // Kart sol kenara oturur: ilk gorunen kartin solu seridin solunda.
  await expect
    .poll(() => row.evaluate((ul) => Math.abs([...ul.children].find((c) => c.getBoundingClientRect().left >= ul.getBoundingClientRect().left - 2)!.getBoundingClientRect().left - ul.getBoundingClientRect().left - 4)))
    .toBeLessThan(2);
  await expect(prev).toHaveAttribute("aria-disabled", "false");
  // Bir ekran 3 kart: Sonraki dorduncu karti sola getirir.
  const fourth = await row.locator(":scope > li").nth(3).locator("a[href^='/urun/']").first().getAttribute("href");
  await expect.poll(() => firstVisibleCard(row)).toBe(fourth);
  await prev.click();
  await expect.poll(() => firstVisibleCard(row)).toBe(first);

  // Jasic: 4 urun ekrana sigar; sabit sira, dugme yok.
  const jasicSection = section(page, "Jasic Lazer Ürünleri");
  await expect(jasicSection.getByRole("list", { name: "Jasic Lazer Ürünleri" }).locator(":scope > li")).toHaveCount(jasic.length);
  expect(jasic.length).toBeLessThanOrEqual(5);
  await expect(jasicSection.getByRole("button", { name: "Sonraki ürünler" })).toBeHidden();
  expect(problems).toEqual([]);
});

/** Siranin kartlari genisligi paylasiyor mu: son kartin sag kenari ile siranin sag kenari arasindaki fark. */
const rowGap = (row: import("@playwright/test").Locator) =>
  row.evaluate((ul) => {
    const items = [...ul.children].filter((c) => (c as HTMLElement).offsetWidth > 0);
    const right = ul.getBoundingClientRect().right - parseFloat(getComputedStyle(ul).paddingRight);
    return Math.abs(items[items.length - 1].getBoundingClientRect().right - right);
  });

test("üç şerit ayrı biçimde: Jasic ortaklık notuyla genişliği dolduran sıra; Kampanyalı Ürünler en yüksek indirimi gösteren kutuyla başlar; sığan sırada boş yuva kalmaz", async ({ page, problems }) => {
  await page.goto("/");

  // Jasic: ortaklik notu ve Tumunu Gor; 4 kart sirayi doldurur.
  const jasic = section(page, "Jasic Lazer Ürünleri");
  await expect(jasic.locator("[data-jasic-ortaklik]")).toContainText("2012'den beri");
  await expect(jasic.locator("[data-jasic-ortaklik]")).toContainText("Shenzhen Jasic");
  await expect(jasic.getByRole("link", { name: /Tümünü Gör/ })).toHaveAttribute("href", "/ekipmanlar/lazer-makineleri");
  expect(await rowGap(jasic.getByRole("list", { name: "Jasic Lazer Ürünleri" }))).toBeLessThan(2);

  // Kampanyali Urunler: siranin basinda en yuksek indirim ve urun sayisi.
  const hot = section(page, "Kampanyalı Ürünler");
  const lead = hot.locator("[data-kampanya-kutusu]");
  await expect(lead).toBeVisible();
  await expect(lead).toContainText("En yüksek indirim");
  await expect(lead).toContainText(/%\d+/);
  await expect(lead).toContainText(/\d+ üründe sınırlı süreli fiyat/);
  await expect(lead.getByRole("link", { name: /Tümünü Gör/ })).toHaveAttribute("href", "/ekipmanlar");
  const hotRow = hot.getByRole("list", { name: "Kampanyalı Ürünler" });
  // Kutu + urunler 5 yuvaya sigiyorsa dugme yok ve sira dolu.
  const slots = await hotRow.locator(":scope > li").count();
  expect(slots).toBeGreaterThan(1);
  if (slots <= 5) {
    await expect(hot.getByRole("button", { name: "Sonraki ürünler" })).toBeHidden();
    expect(await rowGap(hotRow)).toBeLessThan(2);
  }
  // Telefonda kutu yerine basligin altinda tek satir.
  await expect(hot.locator("[data-kampanya-ozeti]")).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(lead).toBeHidden();
  await expect(hot.locator("[data-kampanya-ozeti]")).toBeVisible();
  await expect(hot.locator("[data-kampanya-ozeti]")).toContainText(/En yüksek indirim %\d+/);
  expect(problems).toEqual([]);
});

test("Neden Zenweld?: yalnızca bağlantı olan kutular tıklanır gibi görünür; sıra numarası yok", async ({ page, problems }) => {
  await page.goto("/");
  const why = section(page, "Neden Zenweld?");
  await expect(why.getByText("01", { exact: true })).toHaveCount(0);
  await expect(why.locator('[data-neden-kutusu="bilgi"] a')).toHaveCount(0);
  await expect(why.getByRole("link", { name: /Garanti Sorgula/ })).toHaveAttribute("href", "/garanti/sorgulama");
  await expect(why.getByRole("link", { name: /Yetkili Bayi ve Servis Ağı/ })).toHaveAttribute("href", "/yetkili-bayi-ve-servis-agi");
  await expect(why.getByRole("link", { name: /Zenweld'i Tanıyın/ })).toHaveAttribute("href", "/hakkimizda");
  // Bilgi kutusu uzerine gelince degismez.
  const info = why.locator('[data-neden-kutusu="bilgi"]').first();
  const bg = () => info.evaluate((el) => getComputedStyle(el.firstElementChild!).backgroundColor);
  const before = await bg();
  await info.hover();
  await page.waitForTimeout(250);
  expect(await bg()).toBe(before);
  expect(problems).toEqual([]);
});

test("telefonda video büyük, ürünü altında yapışık kısa şeritte: ad, fiyat, favori, adet ve Sepete Ekle (K-125, K-126)", async ({ page, problems }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const videos = page.getByRole("region", { name: "Videolar" });
  await videos.scrollIntoViewIfNeeded();
  const center = videos.locator("div.z-20");
  const play = center.getByRole("button", { name: "1. videoyu oynat" });
  await expect(play).toBeVisible();
  const [video, region] = await Promise.all([play.boundingBox(), videos.boundingBox()]);
  expect(video!.width / region!.width).toBeGreaterThan(0.8);
  const bar = center.locator("[data-video-urun-seridi]");
  await expect(bar).toBeVisible();
  // Serit videonun hemen altinda.
  const barBox = (await bar.boundingBox())!;
  expect(Math.abs(barBox.y - (video!.y + video!.height))).toBeLessThan(3);
  await expect(bar.getByRole("link", { name: "Y300 QCW Lazer Kaynak Makinesi" })).toHaveAttribute("href", "/urun/y300-qcw");
  await expect(bar).toContainText("₺");
  await expect(bar.getByRole("button", { name: "Favori" })).toBeVisible();
  await expect(bar.getByRole("button", { name: "Sepete Ekle" })).toBeVisible();
  expect(problems).toEqual([]);
});

test("ürün şeridinde klavye: Tab ile gelinen kart görünür alana gelir ve yerinde durur", async ({ page, problems }) => {
  await page.goto("/");
  const row = page.getByRole("list", { name: "Force Serisi" });
  await row.scrollIntoViewIfNeeded();
  // Ilk kartin ilk dugmesinden baslanir; altinci karta (ekranin disinda) Tab ile gidilir.
  await row.locator(":scope > li").first().locator("button, a").first().focus();
  const sixth = row.locator(":scope > li").nth(5);
  for (let i = 0; i < 80; i++) {
    if (await sixth.evaluate((el) => el.contains(document.activeElement))) break;
    await page.keyboard.press("Tab");
  }
  expect(await sixth.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  const focused = page.locator(":focus");
  await expect(focused).toBeInViewport();
  const x = await focused.evaluate((el) => el.getBoundingClientRect().left);
  await page.waitForTimeout(1200);
  expect(await focused.evaluate((el) => el.getBoundingClientRect().left)).toBe(x);
  expect(problems).toEqual([]);
});

test("bayi haritası yakınlaşırken sayfadan çıkılınca hata vermez", async ({ page, problems }) => {
  // Leaflet yakinlasirken haritaya leaflet-zoom-anim ekler; yakinlasmayi CSS
  // gecisi bitince ya da 250 ms sonra bir zamanlayiciyla bitirir. Harita o
  // arada kaldirildiysa zamanlayicinin adimi hata vermemeli (DealerMap'in
  // temizligi). Eskiden test acilistaki 250 ms'lik yakinlasmayi yakalamaya
  // calisiyordu; tarayici o sirada mesgulse kaciriyor, ara sira zaman asimina
  // dusuyordu. Simdi: sayfa acildiktan sonra (+) ile yakinlasilir; gecis ve
  // zamanlayici yalnizca bu testte 2 sn'ye uzatilir; yakinlasma surerken
  // Force'a gecilir (harita kaldirilir) ve zamanlayicinin adiminin hatasiz
  // calistigi beklenir.
  type Olcum = { zoomingWhenRemoved?: boolean; leafletStepRan?: boolean };
  for (let i = 0; i < 3; i++) {
    await page.goto("/");
    // Isaretler cizildi (isaretin kutusu 0x0, gorunen kisim icindeki cizim).
    await expect(page.locator(".leaflet-marker-icon")).not.toHaveCount(0);
    const pane = page.locator(".leaflet-map-pane").first();
    // Acilistaki cerceveleme yakinlasmasi bitsin.
    await expect(pane).not.toHaveClass(/leaflet-zoom-anim/);
    await page.addStyleTag({ content: ".leaflet-zoom-anim .leaflet-zoom-animated { transition-duration: 2s !important; }" });
    await page.evaluate(() => {
      const w = window as unknown as Olcum;
      const pane = document.querySelector(".leaflet-map-pane")!;
      const original = window.setTimeout;
      // Leaflet'in yakinlasmayi bitiren 250 ms'lik zamanlayicisi 2 sn olur.
      window.setTimeout = ((fn: TimerHandler, ms?: number, ...args: unknown[]) => {
        if (ms === 250 && typeof fn === "function" && pane.classList.contains("leaflet-zoom-anim")) {
          window.setTimeout = original;
          return original(() => {
            try {
              fn();
            } finally {
              w.leafletStepRan = true;
            }
          }, 2000);
        }
        return original(fn, ms, ...args);
      }) as typeof window.setTimeout;
      // Harita sayfadan kaldirildigi an yakinlasma suruyor muydu?
      new MutationObserver((_, obs) => {
        if (pane.isConnected) return;
        obs.disconnect();
        w.zoomingWhenRemoved = pane.classList.contains("leaflet-zoom-anim");
      }).observe(document.body, { childList: true, subtree: true });
    });
    await page.locator(".leaflet-control-zoom-in").first().click();
    await expect(pane).toHaveClass(/leaflet-zoom-anim/);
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
  await card.getByRole("button", { name: "Favori" }).click();
  await expect(card.getByRole("button", { name: "Favori" }).locator("svg")).toHaveClass(/fill-zw-red-600/);
  await card.getByRole("button", { name: "Favori" }).click();
  // Yandaki soluk ciftlerin urun karti ortaya gelene kadar kullanilmaz (inert).
  const sideCards = videos.locator("div.z-10:not([inert]) > div[inert]");
  expect(await sideCards.count()).toBeGreaterThan(0);
  await expect(sideCards.first().getByRole("button", { name: "Sepete Ekle" })).toHaveCount(0);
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

test("yorum şeridi kendiliğinden kaymaz, Sonraki yorumlar ilerletir; sayfa kayması 0,1 altında (SEO.md › 18, madde 6 ve 7)", async ({ page, problems }) => {
  await page.addInitScript(() => {
    (window as unknown as { __cls: number }).__cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
        if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto("/");
  const reviews = section(page, "Müşterilerimiz Ne Diyor?");
  const row = reviews.getByRole("list", { name: "Müşterilerimiz Ne Diyor?" });
  // Seritler veri gelince cizilir; asagi ondan sonra inilir (yoksa ustte acilan bolumler kayma sayilir).
  await expect(page.getByRole("heading", { level: 2, name: "Kampanyalı Ürünler" })).toBeVisible();
  await page.waitForTimeout(500);
  await row.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  expect(await row.evaluate((el) => el.scrollLeft)).toBe(0);
  expect(await row.locator("figure").first().evaluate((el) => (el as HTMLElement).style.transform)).toBe("");
  // Her yorum bir kez.
  const ids = await row.locator("figure").count();
  expect(ids).toBe(await row.locator(":scope > li").count());
  await reviews.getByRole("button", { name: "Sonraki yorumlar" }).click();
  await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(0.1);
  expect(problems).toEqual([]);
});
