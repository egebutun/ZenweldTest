import { expect, test } from "./yardimci";

/**
 * HIZ KURALLARI (docs/SEO.md › 18)
 *
 * Önceden yükleme (9): sayfa açılınca ekrandaki bağlantıların sayfaları
 * indirilmez; ziyaretçi bağlantının üzerine gelince (masaüstü) ya da
 * dokununca (telefon) indirilir. Ölçüm: scripts/sayfa-olcumu.mjs.
 *
 * Kilitlenme (7): anasayfada sonsuz dönen animasyon yalnızca ekrandaki
 * tanıtım alanının görünen sayfasındadır; şeritler, flaş indirim çerçevesi
 * ve güven şeridi hareket etmez. Aşağı inilince çalışan animasyon kalmaz.
 */
const prefetches = (page: import("@playwright/test").Page) => {
  const list: string[] = [];
  page.on("request", (r) => {
    if (r.headers()["next-router-prefetch"]) list.push(new URL(r.url()).pathname);
  });
  return list;
};

test("önceden yükleme: açılışta yok; masaüstünde bağlantının üzerine gelince o sayfa yüklenir", async ({ page, problems }) => {
  const list = prefetches(page);
  await page.goto("/ekipmanlar/kaynak-makineleri/mig-gazalti-kaynak-makineleri");
  await page.waitForLoadState("networkidle");
  expect(list).toEqual([]);
  const link = page.locator("main a[href^='/urun/']").first();
  const href = (await link.getAttribute("href"))!;
  await link.hover();
  await expect.poll(() => list).toContain(href);
  expect(problems).toEqual([]);
});

test.describe("telefon", () => {
  test.use({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
  test("önceden yükleme: telefonda bağlantıya dokununca sayfa yüklenir ve açılır", async ({ page, problems }) => {
    const list = prefetches(page);
    await page.goto("/ekipmanlar/kaynak-makineleri/mig-gazalti-kaynak-makineleri");
    await page.waitForLoadState("networkidle");
    expect(list).toEqual([]);
    const link = page.locator("main a[href^='/urun/']").first();
    const href = (await link.getAttribute("href"))!;
    await link.tap();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    expect(problems).toEqual([]);
  });
});

test("ilk ekrandaki görsel öncelikli, diğerleri ekrana yaklaşınca yüklenir (SEO.md › 18, madde 16)", async ({ page, problems }) => {
  await page.goto("/ekipmanlar/kaynak-makineleri/mig-gazalti-kaynak-makineleri");
  const images = page.locator("main a[href^='/urun/'] img");
  await expect(images.first()).toHaveAttribute("loading", "eager");
  await expect(images.first()).toHaveAttribute("fetchpriority", "high");
  await expect(images.nth(1)).toHaveAttribute("loading", "lazy");
  await page.goto("/ekipmanlar/kaynak-makineleri");
  await expect(page.locator("main img").first()).toHaveAttribute("fetchpriority", "high");
  await page.goto("/urun/evomig-205-p");
  await expect(page.locator("main img").first()).toHaveAttribute("fetchpriority", "high");
  expect(problems).toEqual([]);
});

test("yazı tipleri: gövde Inter ile çizilir; Türkçe harfler küçük dosyadan gelir, büyük latin-ext dosyaları inmez (SEO.md › 18, madde 10)", async ({ page, problems }) => {
  const fonts: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith(".woff2")) fonts.push(r.url().split("/").pop()!);
  });
  await page.goto("/haberler/zenweld-izmir-uretim-tesisi-acildi");
  await page.waitForLoadState("networkidle");
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toMatch(/^"Inter Variable", "Inter Fallback"/);
  expect(await page.evaluate(() => [...document.fonts].some((f) => f.family === "Inter Variable" && f.status === "loaded"))).toBe(true);
  expect(fonts.some((f) => f.startsWith("inter-turkce"))).toBe(true);
  expect(fonts.filter((f) => f.includes("latin-ext"))).toEqual([]);
  expect(problems).toEqual([]);
});

/** Calisan ve sonsuz donen animasyonlar: hangi ogede oldugu ile. */
const endless = (page: import("@playwright/test").Page) =>
  page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => a.playState === "running" && a.effect?.getTiming().iterations === Infinity)
      .map((a) => {
        const el = (a.effect as KeyframeEffect).target as Element;
        return { cls: el.className.toString(), inHero: !!el.closest(".zw-hero-slide[data-active='true']") };
      }),
  );

test("anasayfa: sonsuz animasyon yalnızca ekrandaki tanıtım alanında; aşağıda hiç yok, flaş indirim çerçevesi sabit (SEO.md › 18, madde 7)", async ({ page, problems }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2, name: "Kampanyalı Ürünler" })).toBeVisible();
  // Yukleme iskeletinin kisa nabzi bitince yalnizca gorunen tanitim sayfasinin kivilcimlari doner.
  await expect.poll(async () => {
    const list = await endless(page);
    return list.length > 0 && list.every((a) => a.inHero);
  }).toBe(true);
  // Eskiden 60 alev dili ve akan cerceve; simdi yalnizca sabit cerceve.
  await expect(page.locator(".zw-flash").first()).toBeAttached();
  await expect(page.locator(".zw-flame")).toHaveCount(0);
  expect(await page.locator(".zw-flash").evaluateAll((els) => els.flatMap((e) => e.getAnimations({ subtree: true })).length)).toBe(0);

  await page.getByRole("heading", { level: 2, name: "Kampanyalı Ürünler" }).scrollIntoViewIfNeeded();
  await expect.poll(async () => (await endless(page)).length).toBe(0);
  expect(problems).toEqual([]);
});

test("bayi haritası: kodu ve parçaları bölüm ekrana yaklaşınca yüklenir, yeri baştan ayrılır, sayfa kaymaz (SEO.md › 18, madde 2)", async ({ page, problems }) => {
  const mapRequests: string[] = [];
  page.on("request", (r) => {
    if (/leaflet/i.test(r.url()) || /tile\.openstreetmap/.test(r.url())) mapRequests.push(r.url());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const section = page.locator("section").filter({ has: page.getByRole("heading", { name: /Size En Yakın Zenweld Bayi/ }) });
  // Bolum uzakta: harita kodu istenmedi, ama yeri ayrilmis.
  await expect(section.locator(".leaflet-container")).toHaveCount(0);
  expect(mapRequests).toEqual([]);
  const box = (await section.locator("div.h-\\[380px\\]").first().boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(380);
  const before = await section.evaluate((el) => el.getBoundingClientRect().height);
  // Bolume yaklasinca harita yuklenir; bolumun yuksekligi degismez.
  await section.scrollIntoViewIfNeeded();
  await expect(section.locator(".leaflet-container")).toBeAttached();
  await expect(section.locator(".leaflet-marker-icon").first()).toBeAttached();
  expect(await section.evaluate((el) => el.getBoundingClientRect().height)).toBe(before);
  // Bayi sayfasinda harita ilk ekranda: hemen yuklenir.
  await page.goto("/yetkili-bayi-ve-servis-agi");
  await expect(page.locator("main .leaflet-marker-icon").first()).toBeAttached();
  expect(problems).toEqual([]);
});
