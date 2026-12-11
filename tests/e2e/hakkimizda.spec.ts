import { createSeedDatabase } from "@zenweld/data";
import { SESSION, expect, test } from "./yardimci";

/**
 * HAKKIMIZDA (KARARLAR K-45, K-160; docs/SEO.md › 11)
 *
 * Bolumler sabit sirayla ve ornek icerikle gorunur; kartlar ilgili sayfaya
 * gider; sayfanin tek H1'i var, her bolum H2; ilk ekrandaki fotograf
 * oncelikli, digerleri ekrana yaklasinca yuklenir; soru-cevap bolumu ve
 * Google'a giden soru-cevap bilgisi yok (sorular SSS sayfasinda; K-160,
 * K-123; tests/e2e/sss.spec.ts). Panelden degisen kart sitede gorunur; site disina baglanti ve
 * basliksiz sayfa kaydedilmez. (Veritabani modu:
 * tests/e2e-db/panel-icerik.spec.ts.)
 */

const { about } = createSeedDatabase();

test("bütün bölümler sırayla; kartlar ilgili sayfaya; başlıklar ve görseller arama motoruna uygun", async ({ page, problems }) => {
  await page.goto("/hakkimizda");
  const main = page.locator("main");
  await expect(page).toHaveTitle("Hakkımızda: Türk Kaynak Makinesi Markası | ZENWELD");
  await expect(main.locator("h1")).toHaveCount(1);
  await expect(main.locator("h1")).toHaveText(about.hero.title);
  // Bolum basliklari sirayla (vizyon ve misyonun etiketleri de H2); soru-cevap bolumu yok.
  await expect(main.locator("h2")).toHaveText([
    about.story.title,
    about.offer.title,
    about.journey.title,
    about.partnership.title,
    about.facilities.title,
    about.vision.eyebrow,
    about.mission.eyebrow,
    about.values.title,
  ]);

  await expect(main.getByRole("link", { name: about.hero.primary.label })).toHaveAttribute("href", "/ekipmanlar");
  await expect(main.getByRole("link", { name: about.hero.secondary.label })).toHaveAttribute("href", "/iletisim");
  for (const s of about.stats) await expect(main.getByText(s.label, { exact: true })).toBeVisible();
  // Kartlar: 6 bağlantı; Kisisel koruyucu ekipman urunu olmasa da Guvenlik'e gider.
  for (const card of about.offer.cards) {
    await expect(main.getByRole("link", { name: new RegExp(card.title) })).toHaveAttribute("href", card.href!);
  }
  await expect(main.locator("ol").first().locator("li")).toHaveCount(about.journey.items.length);
  await expect(main.getByText(about.facilities.sites[1].address)).toBeVisible();
  await expect(main.locator("figcaption")).toHaveText(about.facilities.photos.map((p) => p.caption));

  // Gorseller: ilk ekrandaki oncelikli, digerleri tembel; hepsinin aciklamasi var.
  const images = main.locator("img");
  await expect(images).toHaveCount(6);
  await expect(images.first()).toHaveAttribute("fetchpriority", "high");
  await expect(images.first()).toHaveAttribute("loading", "eager");
  for (let i = 1; i < 6; i++) await expect(images.nth(i)).toHaveAttribute("loading", "lazy");
  for (const alt of await images.evaluateAll((list) => list.map((img) => img.getAttribute("alt") ?? ""))) expect(alt.length).toBeGreaterThan(5);

  // Soru-cevap bolumu ve Google'a giden soru-cevap bilgisi yok (sorular SSS sayfasinda).
  await expect(main.getByText("Zenweld hangi ülkenin markası?")).toHaveCount(0);
  const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(jsonLd.map((t) => (JSON.parse(t) as { "@type"?: string })["@type"])).not.toContain("FAQPage");

  // Kartin baglantisi calisir.
  await main.getByRole("link", { name: /Kişisel koruyucu ekipman/ }).click();
  await expect(page).toHaveURL(/\/guvenlik$/);
  expect(problems).toEqual([]);
});

test("sayfa açılırken kaymaz (görseller ölçülü kutuda)", async ({ page }) => {
  await page.goto("/hakkimizda");
  await page.waitForLoadState("networkidle");
  // Olcum yazi tipleri ve hemen yuklenen gorseller geldikten sonra okunur:
  // yavas makinede gec gelen yazi tipinin ya da gorselin kaydirmasi da her
  // seferinde sayilir. Ekranin altindaki gec yuklenen (lazy) gorseller
  // kaydirilmadan yuklenmez; beklenmez.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images]
        .filter((img) => !img.complete && img.loading !== "lazy")
        .map(
          (img) =>
            new Promise((done) => {
              img.addEventListener("load", done);
              img.addEventListener("error", done);
            }),
        ),
    );
  });
  const shift = await page.evaluate(
    () =>
      new Promise<{ total: number; moved: string[] }>((resolve) => {
        let total = 0;
        const moved: string[] = [];
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean; sources?: { node?: Node | null }[] }[]) {
            if (e.hadRecentInput) continue;
            total += e.value;
            for (const source of e.sources ?? []) {
              const el = source.node instanceof Element ? source.node : null;
              if (el) moved.push(`${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 30)}" (${e.value.toFixed(3)})`);
            }
          }
        }).observe({ type: "layout-shift", buffered: true });
        setTimeout(() => resolve({ total, moved }), 500);
      }),
  );
  expect(shift.total, `kayan öğeler: ${shift.moved.join("; ") || "—"}`).toBeLessThan(0.05);
});

test.describe("panel", () => {
  test.use({ storageState: SESSION.admin });

  test("kart başlığı ve değer panelden değişir, sitede görünür; dışarı bağlantı ve başlıksız sayfa kaydedilmez", async ({ page, problems }) => {
    await page.goto("/yonetim/hakkimizda");
    await expect(page.getByRole("heading", { name: "4. Ne sunuyoruz" })).toBeVisible();

    // Site disina baglanti kaydedilmez.
    const primary = page.getByLabel("Birinci düğmenin adresi");
    await primary.fill("https://baska-site.com");
    await page.getByRole("button", { name: "Kaydet", exact: true }).first().click();
    await expect(page.getByText(/Bağlantı adresi sitenin içinde olmalı/)).toBeVisible();
    await primary.fill("/ekipmanlar");

    // Baslik zorunlu.
    const title = page.getByLabel(/^Başlık/).first();
    await title.fill("");
    await page.getByRole("button", { name: "Kaydet", exact: true }).first().click();
    await expect(page.getByText("Sayfa başlığı zorunludur.")).toBeVisible();
    await title.fill(about.hero.title);

    // Ilk kartin basligi degisir; son deger silinir.
    await page.locator('[data-liste="Kartlar"] [data-liste-ogesi]').first().getByLabel("Başlık").fill("Kaynak makineleri ve daha fazlası");
    await page.getByRole("button", { name: `Değer ${about.values.items.length} sil` }).click();
    await page.getByRole("button", { name: "Kaydet", exact: true }).first().click();
    await expect(page.getByText("Kaydedildi. Hakkımızda sayfası güncellendi.")).toBeVisible();

    await page.goto("/hakkimizda");
    const main = page.locator("main");
    await expect(main.getByRole("link", { name: /Kaynak makineleri ve daha fazlası/ })).toHaveAttribute("href", "/ekipmanlar/kaynak-makineleri");
    await expect(main.getByText(about.values.items.at(-1)!.title, { exact: true })).toHaveCount(0);
    expect(problems).toEqual([]);
  });
});
