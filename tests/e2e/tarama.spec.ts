import { ACCOUNT_PAGES, PANEL_PAGES, SERVICE_PAGES, scan } from "../sayfa-taramasi";
import { SESSION, expect, test } from "./yardimci";

/**
 * SAYFA TARAMASI
 *
 * Site haritasindaki her sayfa, haritada olmayan sayfalar, Hesabim ve panel
 * acilir; her birinde: hata kodu yok, "Sayfa bulunamadi" yok, JS hatasi ve
 * guvenlik politikasi ihlali yok, "demo" yazisi ve Ingilizce dil secenegi
 * yok (CLAUDE.md, KARARLAR K-01); her form etiketi bir alana bagli; istenen
 * adreste kalinir (giris ekranina dusen sayfa gecmez). Panel, Hesabim ve
 * teknik servis panelinin listesi klasorlerden uretilir (tests/sayfa-taramasi.ts;
 * kod incelemesi 11.4).
 */

/** /b2b: B2B girisi (KARARLAR K-165), yalnizca siteye donus dugmesi. */
const OUTSIDE_SITEMAP = ["/giris", "/kayit", "/sifremi-unuttum", "/sifre-sifirla", "/arama?q=kaynak", "/sepet", "/servis-talebi/durum", "/b2b"];
/** Teknik servis paneli (KARARLAR K-131): giris sayfalari herkese acik, digerleri servis oturumuyla. */
const SERVICE_PUBLIC = ["/teknik-servis/giris", "/teknik-servis/sifremi-unuttum", "/teknik-servis/sifre-sifirla"];

test.describe("ziyaretçi", () => {
  test.setTimeout(10 * 60_000);

  test("site haritasındaki bütün sayfalar", async ({ page, problems, request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    expect(paths.length).toBeGreaterThan(100);
    await scan(page, problems, paths);
  });

  test("site haritasında olmayan sayfalar", async ({ page, problems }) => {
    await scan(page, problems, [...OUTSIDE_SITEMAP, ...SERVICE_PUBLIC]);
  });

  test("demo adresinde ve bilgisayarda arama motorlarına kapalı", async ({ request }) => {
    // Site yalnizca zenweld.com'da aramaya acilir (lib/seo.ts › isNoIndex);
    // testler localhost'ta calistigi icin her sayfa noindex tasimali.
    const xml = await (await request.get("/sitemap.xml")).text();
    const sitemap = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    const paths = [...new Set(["/", ...sitemap, ...OUTSIDE_SITEMAP, ...ACCOUNT_PAGES, "/yonetim/giris", ...SERVICE_PUBLIC])];
    // Teknik servis paneli ve B2B girisi site haritasinda yer almaz.
    expect(sitemap.filter((path) => path.startsWith("/teknik-servis") || path.startsWith("/b2b"))).toEqual([]);
    expect(paths.length).toBeGreaterThan(100);
    for (const path of paths) {
      const html = await (await request.get(path)).text();
      expect.soft(html, `${path}: noindex etiketi`).toMatch(/<meta name="robots" content="noindex, nofollow/);
    }
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots, "robots.txt site haritasını bildirmez").not.toMatch(/sitemap:/i);
    // Tarama engellenmez: Google sayfayi okuyup noindex etiketini gorebilsin.
    expect(robots, "robots.txt bütün siteyi kapatmaz").not.toMatch(/^Disallow: \/\s*$/m);
  });

  test("güvenlik başlıkları", async ({ request }) => {
    for (const path of ["/", "/yonetim/giris", "/teknik-servis/giris"]) {
      const headers = (await request.get(path)).headers();
      expect(headers["content-security-policy"], path).toContain("frame-ancestors 'none'");
      expect(headers["strict-transport-security"], path).toBeTruthy();
      expect(headers["x-frame-options"], path).toBe("DENY");
      expect(headers["x-content-type-options"], path).toBe("nosniff");
      expect(headers["referrer-policy"], path).toBeTruthy();
      expect(headers["permissions-policy"], path).toBeTruthy();
      // Sitenin hangi yazilimla calistigi soylenmez (kod incelemesi 12.6).
      expect(headers["x-powered-by"], path).toBeUndefined();
    }
    expect((await request.get("/yonetim/giris")).headers()["x-robots-tag"]).toContain("noindex");
    // Teknik servis paneli ve B2B girisi de arama motorlarina her zaman kapali (K-131, K-165).
    for (const path of ["/teknik-servis", "/teknik-servis/giris", "/b2b"]) {
      expect((await request.get(path)).headers()["x-robots-tag"], path).toContain("noindex");
    }

    // Panelin tanitim alani onizlemesi yalnizca ayni sitenin icinde cerceveye girer.
    const preview = (await request.get("/yonetim/onizleme/tanitim")).headers();
    expect(preview["content-security-policy"]).toContain("frame-ancestors 'self'");
    expect(preview["x-frame-options"]).toBe("SAMEORIGIN");
  });

  test("sitenin kendi görselleri tarayıcıda 7 gün saklanır; sayfalar saklanmaz (SEO.md › 18, madde 3)", async ({ request }) => {
    for (const path of ["/images/brand/zenweld-logo.svg", "/images/products/evomig-205-p.webp", "/icons/icon-192.png"]) {
      const answer = await request.get(path);
      expect(answer.status(), path).toBe(200);
      expect(answer.headers()["cache-control"], path).toBe("public, max-age=604800, stale-while-revalidate=86400");
    }
    expect((await request.get("/")).headers()["cache-control"]).not.toContain("max-age=604800");
  });

  test("yenileme, SAP ve posta uçları anahtarı tanımlı olmayan sunucuda kapalı (404)", async ({ request }) => {
    // Demo test sunucusunda anahtarlar bos (tests/test-ortam.ts › DEMO_TEST_ENV): uclar kapali.
    // Anahtar tanimliyken yanlis anahtarin 401'i: tests/e2e-db/api-yetki.spec.ts ve unit/kucuk-paketler.test.ts.
    const why = "401 dönüyorsa test, gerçek anahtarla açık kalmış bir yerel sunucuya bağlanmış (DEMO_TEST_ENV kullanılmadı)";
    for (const headers of [{}, { authorization: "Bearer yanlis-anahtar" }] as Record<string, string>[]) {
      for (const path of ["/api/yenile", "/api/sap/stok", "/api/sap/siparis", "/api/sap/seri", "/api/posta/oku"]) {
        expect((await request.post(path, { headers, data: {} })).status(), `${path}: ${why}`).toBe(404);
      }
    }
  });
});

test.describe("üye", () => {
  test.use({ storageState: SESSION.member });

  test("Hesabım sayfaları", async ({ page, problems }) => {
    await page.goto("/hesabim/siparislerim");
    const order = await page.locator('a[href^="/hesabim/siparislerim/SIP-"]').first().getAttribute("href");
    await scan(page, problems, [...ACCOUNT_PAGES, ...(order ? [order] : [])]);
  });
});

test.describe("yönetici", () => {
  test.use({ storageState: SESSION.admin });

  test("panel ekranları", async ({ page, problems }) => {
    test.setTimeout(5 * 60_000);
    await scan(page, problems, PANEL_PAGES);
  });
});

test.describe("yetkili servis", () => {
  test.use({ storageState: SESSION.service });

  test("teknik servis paneli sayfaları", async ({ page, problems }) => {
    await scan(page, problems, SERVICE_PAGES);
  });
});
