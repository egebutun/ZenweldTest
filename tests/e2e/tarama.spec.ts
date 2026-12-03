import type { Page } from "@playwright/test";
import { SESSION, expect, test } from "./yardimci";

/**
 * SAYFA TARAMASI
 *
 * Site haritasindaki her sayfa, haritada olmayan sayfalar, Hesabim ve panel
 * acilir; her birinde: hata kodu yok, "Sayfa bulunamadi" yok, JS hatasi ve
 * guvenlik politikasi ihlali yok, "demo" yazisi ve Ingilizce dil secenegi
 * yok (CLAUDE.md, KARARLAR K-01); her form etiketi bir alana bagli.
 */

/** /b2b: B2B girisi (KARARLAR K-165), yalnizca siteye donus dugmesi. */
const OUTSIDE_SITEMAP = ["/giris", "/kayit", "/sifremi-unuttum", "/sifre-sifirla", "/arama?q=kaynak", "/sepet", "/servis-talebi/durum", "/b2b"];
/** Teknik servis paneli (KARARLAR K-131): giris sayfalari herkese acik, digerleri servis oturumuyla. */
const SERVICE_PUBLIC = ["/teknik-servis/giris", "/teknik-servis/sifremi-unuttum", "/teknik-servis/sifre-sifirla"];
const SERVICE = ["/teknik-servis", "/teknik-servis/hesap", "/teknik-servis/talepler", "/teknik-servis/talepler/yeni"];
const ACCOUNT = [
  "/hesabim",
  "/hesabim/profil",
  "/hesabim/adreslerim",
  "/hesabim/favorilerim",
  "/hesabim/garantilerim",
  "/hesabim/mesajlarim",
  "/hesabim/servis-taleplerim",
  "/hesabim/siparislerim",
  "/hesabim/tekliflerim",
  "/odeme",
];
const PANEL = [
  "",
  "/siparisler",
  "/teklifler",
  "/iade-talepleri",
  "/kuponlar",
  "/kuponlar/yeni",
  "/magaza",
  "/urunler",
  "/urunler/yeni",
  "/kategoriler",
  "/kategoriler/yeni",
  "/kategoriler/grup/yeni",
  "/secenekler",
  "/stok",
  "/yorumlar",
  "/bayiler",
  "/saticilar",
  "/satis-temsilcileri",
  "/uyeler",
  "/servis-talepleri",
  "/garantiler",
  "/servis-hesaplari",
  "/seri-numaralari",
  "/yedek-parcalar",
  "/fiyat-listeleri",
  "/haberler",
  "/haberler/yeni",
  "/etkinlikler",
  "/etkinlikler/yeni",
  "/blog",
  "/blog/yeni",
  "/hakkimizda",
  "/sss",
  "/belgeler",
  "/yasal-metinler",
  "/sayfa-seo",
  "/gorunum",
].map((path) => `/yonetim${path}`);

/** "demo" kelimesinin site demosu degil, urun tanitimi anlaminda gectigi icerik (KARARLAR K-02). */
const ALLOWED_DEMO = /uygulamalı demo gösterileri|canlı demo\p{L}*|demo ve satış sonrası|sahada demo ve uygulama|yerinde demo, danışmanlık/gu;

async function scan(page: Page, problems: string[], paths: string[]) {
  for (const path of paths) {
    problems.length = 0;
    const response = await page.goto(path);
    await page.waitForLoadState("networkidle").catch(() => {});
    const text = await page.locator("body").innerText();
    expect.soft(response?.status() ?? 0, `${path}: HTTP durumu`).toBeLessThan(400);
    expect.soft(await page.locator("h1", { hasText: "Sayfa bulunamadı" }).count(), `${path}: 404 sayfası`).toBe(0);
    expect.soft(problems, `${path}: JS hatası / CSP`).toEqual([]);
    // Haric: "@demo.com" e-posta adresleri ve urun tanitimi anlamindaki
    // icerik ("Uygulamalı Demo Gösterileri", "Demo ve Satış Sonrası ...").
    const content = text.toLocaleLowerCase("tr").replace(ALLOWED_DEMO, "");
    expect.soft(content, `${path}: "demo" yazısı`).not.toMatch(/(?<![@\p{L}.])demo/u);
    expect.soft(text, `${path}: İngilizce dil seçeneği`).not.toMatch(/\b(English|İngilizce)\b/);
    const languageLinks = await page.locator('a[href^="/en"], a[href^="/tr/"], a[href="/tr"]').count();
    expect.soft(languageLinks, `${path}: /en ya da /tr bağlantısı`).toBe(0);
    // Etiket alanina bagli (FormRow): tiklayinca alan secilir, ekran okuyucu
    // alanin adini okur. Iki alan ayni kimligi tasimaz.
    const labels = await page.locator("label").evaluateAll((list) =>
      list.filter((l) => !(l as HTMLLabelElement).control).map((l) => l.textContent?.trim() ?? ""),
    );
    expect.soft(labels, `${path}: alana bağlı olmayan etiket`).toEqual([]);
    const ids = await page.locator("input[id], select[id], textarea[id]").evaluateAll((list) => list.map((e) => e.id));
    expect.soft(ids.filter((id, i) => ids.indexOf(id) !== i), `${path}: aynı kimliği taşıyan alanlar`).toEqual([]);
  }
}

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
    const paths = [...new Set(["/", ...sitemap, ...OUTSIDE_SITEMAP, ...ACCOUNT, "/yonetim/giris", ...SERVICE_PUBLIC])];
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

  test("yenileme ve SAP uçları anahtarsız ya da yanlış anahtarla çalışmaz", async ({ request }) => {
    // Anahtar tanimli degilse uc kapali (404), tanimliysa yetkisiz (401).
    const attempts: Record<string, string>[] = [{}, { authorization: "Bearer yanlis-anahtar" }];
    for (const headers of attempts) {
      expect([401, 404]).toContain((await request.post("/api/yenile", { headers, data: {} })).status());
      expect([401, 404]).toContain((await request.post("/api/sap/stok", { headers })).status());
      expect([401, 404]).toContain((await request.post("/api/sap/siparis", { headers })).status());
    }
  });
});

test.describe("üye", () => {
  test.use({ storageState: SESSION.member });

  test("Hesabım sayfaları", async ({ page, problems }) => {
    await page.goto("/hesabim/siparislerim");
    const order = await page.locator('a[href^="/hesabim/siparislerim/SIP-"]').first().getAttribute("href");
    await scan(page, problems, [...ACCOUNT, ...(order ? [order] : [])]);
  });
});

test.describe("yönetici", () => {
  test.use({ storageState: SESSION.admin });

  test("panel ekranları", async ({ page, problems }) => {
    test.setTimeout(5 * 60_000);
    await scan(page, problems, PANEL);
  });
});

test.describe("yetkili servis", () => {
  test.use({ storageState: SESSION.service });

  test("teknik servis paneli sayfaları", async ({ page, problems }) => {
    await scan(page, problems, SERVICE);
  });
});
