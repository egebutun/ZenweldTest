import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test as base, expect, type APIRequestContext, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import type { ZenweldDatabase } from "@zenweld/data";

/**
 * TARAYICI TESTLERI ICIN ORTAK PARCALAR
 */

/**
 * Demo hesabin e-posta ve sifresi. Bu bilgiler yalnizca README'de durur
 * (CLAUDE.md); testler her calistirmada README'deki tablodan okur.
 */
export function demoAccount(
  role: "Yönetici" | "Bireysel" | "Kurumsal" | "Merkez Servis" | "Yetkili Servis",
): { email: string; password: string } {
  const readme = readFileSync(resolve(__dirname, "../../README.md"), "utf8");
  const row = readme.split("\n").find((line) => line.startsWith(`| **${role}** |`));
  const [email, password] = [...(row ?? "").matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  if (!email || !password) throw new Error(`README'de ${role} hesabı bulunamadı (Demo Hesaplar tablosu)`);
  return { email, password };
}

/** Teknik servis hesabinin kullanici adi ve sifresi (README'deki tablodan; ilk sutun kullanici adidir). */
export function serviceAccount(role: "Merkez Servis" | "Yetkili Servis"): { username: string; password: string } {
  const { email: username, password } = demoAccount(role);
  return { username, password };
}

/** Girisli oturumlarin saklandigi dosyalar (giris.kurulum.ts uretir; GitHub'a gitmez). */
export const SESSION = {
  member: "tests/e2e/.oturum/uye.json",
  admin: "tests/e2e/.oturum/yonetici.json",
  service: "tests/e2e/.oturum/servis.json",
};

/** Bu tarayicida cerez bandi ve karsilama penceresi kapali gelir (testi ortmesin). */
async function quiet(context: BrowserContext): Promise<BrowserContext> {
  await context.addInitScript(() => {
    try {
      localStorage.setItem("zenweld.cookie-consent.v1", JSON.stringify({ choice: "all", at: "test" }));
      sessionStorage.setItem("zenweld.welcome.seen", "1");
    } catch {
      /* cerceve icindeki dis sayfalarda depo yok */
    }
  });
  return context;
}

/**
 * Testin icinde acilan ikinci bir tarayici (ornegin "baska cihazda ayni
 * liste"). browser.newContext() yerine bu kullanilir; yoksa anasayfada
 * karsilama penceresi acilip tiklamalari engeller.
 */
export async function newVisitor(browser: Browser): Promise<BrowserContext> {
  return quiet(await browser.newContext());
}

/**
 * Her sayfada: cerez bandi ve karsilama penceresi kapali gelir (testi
 * ortmesin); sayfa hatalari ve guvenlik politikasi (CSP) ihlalleri toplanir.
 * Toplayici her testte kendiliginden calisir ve test bitince denetlenir
 * (kod incelemesi 11.4): testin sayfasinda JS hatasi ya da CSP ihlali
 * olduysa test duser; testin kendisi problems'i kullanmasa da.
 */
export const test = base.extend<{ problems: string[] }>({
  context: async ({ context }, provide) => {
    await provide(await quiet(context));
  },
  problems: [
    async ({ page }, provide) => {
      const problems: string[] = [];
      page.on("pageerror", (e) => problems.push(`JS hatası: ${e.message}`));
      page.on("console", (m) => {
        if (/Content Security Policy/.test(m.text())) problems.push(`CSP: ${m.text().slice(0, 200)}`);
      });
      await provide(problems);
      expect(problems, "testin sayfasında JS hatası / CSP ihlali").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/**
 * Telefonda sitenin menu cekmecesini acar ve cekmecedeki menuyu verir.
 * Sayfa henuz hazir degilken yapilan tiklama bosa gidebilir; cekmece
 * gorunene kadar "Menü" yeniden tiklanir (dugme yalnizca acar).
 */
export async function openDrawer(page: Page): Promise<Locator> {
  const drawer = page.locator("nav").filter({ visible: true }).filter({ has: page.getByRole("button", { name: "Keşfet" }) });
  await expect(async () => {
    await page.getByRole("button", { name: "Menü", exact: true }).click();
    await expect(drawer).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 20_000 });
  return drawer;
}

/**
 * Sekmeyi secer. Sayfa henuz hazir degilken yapilan tiklama bosa gidebilir;
 * sekme secili olana kadar yeniden tiklanir.
 */
export async function selectTab(page: Page, name: string): Promise<void> {
  const tab = page.getByRole("tab", { name, exact: true });
  await expect(async () => {
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true", { timeout: 1500 });
  }).toPass({ timeout: 20_000 });
}

/**
 * Ust menudeki basligin uzerine gelip menu panelini acar; `shown` acik
 * panelde gorunene kadar dener. Sayfa henuz hazir degilken gelen fare olayi
 * bosa gider; o zaman fare basliktan cekilip yeniden getirilir.
 */
export async function openMenu(page: Page, title: Locator, shown: Locator): Promise<void> {
  await expect(async () => {
    await page.mouse.move(1, 500);
    await title.hover();
    await expect(page.locator('.zw-mega[data-state="open"]')).toBeVisible({ timeout: 1500 });
    await expect(shown).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 20_000 });
}

/** Her testte yeni bir uye e-postasi (ad ve o anki zamanla). */
export const newEmail = (name: string): string => `${name}-${Date.now()}@ornek.com`;

/**
 * Formdaki alani etiketiyle bulur. Etiketler alanlara baglidir (FormRow);
 * zorunlu alanin etiketinde "*" vardir. Ad tam eslesir: "Ad" Soyad'i bulmaz.
 */
export function field(scope: Page | Locator, label: string): Locator {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return scope.getByLabel(new RegExp(`^${escaped}\\s*\\*?$`));
}

/** Tarayicidaki veritabanini (localStorage) okur. */
export async function readDb(page: Page): Promise<ZenweldDatabase> {
  // Ilk acilista site ornek veriyi sayfa yuklendikten sonra yazar.
  await page.waitForFunction(() => localStorage.getItem("zenweld.db.v1") !== null);
  return page.evaluate(() => JSON.parse(localStorage.getItem("zenweld.db.v1")!));
}

/**
 * Veritabaninda degisiklik yapip sayfayi yeniler. Degisiklik testte yapilir,
 * sonuc sayfaya yazilir (sayfanin guvenlik politikasi metinden kod
 * calistirmaya izin vermez).
 */
export async function changeDb(page: Page, change: (db: ZenweldDatabase) => void): Promise<void> {
  const db = await readDb(page);
  change(db);
  await page.evaluate((json) => localStorage.setItem("zenweld.db.v1", json), JSON.stringify(db));
  await page.reload();
}

/**
 * Seceneksiz bir ekipmana yalnizca bu tarayicida gecerli iki deneme secenegi
 * kurar (ornek veriden bagimsiz; urunlerin gercek secenekleri testlerin
 * konusu degildir): Deneme Soğutma (Hava / Su) ve Deneme Uzunluk (3 m / 4 m).
 * Varyantlar: Hava · 3 m (ZW-E2E-H3), Hava · 4 m (ZW-E2E-H4), Su · 4 m
 * (ZW-E2E-S4); "Su · 3 m" satilmaz. Su kombinasyonunun kendi fotografi var.
 * Uc kombinasyonun da Zenweld deposunda (SAP) stogu vardir.
 */
export const TEST_PHOTO = {
  hava: "/images/categories/mma-ortulu-elektrod-kaynak-makineleri.svg",
  su: "/images/products/ultimate-405-mts-su-sogutmali.webp",
};

export async function addTestOptions(page: Page, slug: string): Promise<void> {
  await changeDb(page, (db) => {
    db.optionDefinitions.push(
      {
        id: "e2e-sogutma",
        name: "Deneme Soğutma",
        values: [
          { id: "hava", label: "Hava Soğutmalı" },
          { id: "su", label: "Su Soğutmalı" },
        ],
      },
      {
        id: "e2e-uzunluk",
        name: "Deneme Uzunluk",
        values: [
          { id: "3-m", label: "3 m" },
          { id: "4-m", label: "4 m" },
        ],
      },
    );
    const product = db.products.find((p) => p.slug === slug)!;
    product.images = [
      { url: TEST_PHOTO.hava, alt: "Hava" },
      { url: TEST_PHOTO.su, alt: "Su" },
    ];
    const row = (cooling: string, length: string, sku: string) => ({
      id: `${cooling}_${length}`,
      values: { "e2e-sogutma": cooling, "e2e-uzunluk": length },
      sku,
      priceDeltaExVat: 0,
      ...(cooling === "su" ? { image: TEST_PHOTO.su } : {}),
    });
    product.options = {
      optionIds: ["e2e-sogutma", "e2e-uzunluk"],
      variants: [row("hava", "3-m", "ZW-E2E-H3"), row("hava", "4-m", "ZW-E2E-H4"), row("su", "4-m", "ZW-E2E-S4")],
    };
    const syncedAt = new Date().toISOString();
    for (const sapItemCode of ["ZW-E2E-H3", "ZW-E2E-H4", "ZW-E2E-S4"]) {
      db.warehouseStock.push({ sapItemCode, quantity: 5, syncedAt });
    }
  });
}

/** Zenweld depo stogunu (SAP) ayarlar: kalem kodu -> adet; satiri yoksa eklenir. */
export async function setWarehouseStock(page: Page, quantities: Record<string, number>): Promise<void> {
  await changeDb(page, (db) => {
    for (const [sapItemCode, quantity] of Object.entries(quantities)) {
      const row = db.warehouseStock.find((r) => r.sapItemCode === sapItemCode);
      if (row) row.quantity = quantity;
      else db.warehouseStock.push({ sapItemCode, quantity, syncedAt: new Date().toISOString() });
    }
  });
}

/**
 * SSS cevaplari sayfanin HTML'inde (docs/SEO.md › 16): her sorunun dugmesi
 * cevabinin kutusunu gosterir (aria-controls) ve kutuda cevap yazar. Acik
 * soru (open; yoksa -1) gorunur, digerlerinin cevabi gizli durur.
 * JavaScript kapali sayfada denenir: sunucunun gonderdigi hal.
 */
export async function expectFaqAnswersInHtml(
  page: Page,
  faqs: { question: string; answer: string }[],
  open: number,
): Promise<void> {
  for (const [i, faq] of faqs.entries()) {
    const id = await page.getByRole("button", { name: faq.question, exact: true }).getAttribute("aria-controls");
    expect(id, `${faq.question}: cevabın kutusu`).toBeTruthy();
    const answer = page.locator(`[id="${id}"]`);
    await expect(answer).toHaveText(faq.answer);
    if (i === open) await expect(answer).toBeVisible();
    else await expect(answer).toBeHidden();
  }
}

/** Sayfanin Google'a soru-cevap (FAQPage yapisal verisi) olarak bildirdigi sorular; yoksa bos. */
export async function markedFaqQuestions(request: APIRequestContext, path: string): Promise<string[]> {
  const html = await (await request.get(path)).text();
  return [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)]
    .map((m) => JSON.parse(m[1]) as { "@type"?: string; mainEntity?: { name: string }[] })
    .filter((d) => d["@type"] === "FAQPage")
    .flatMap((d) => (d.mainEntity ?? []).map((q) => q.name));
}

/**
 * Soru-cevap bilgisi yalnizca SSS sayfasindan gider (butun sorular,
 * sirasiyla); anasayfadan ve Hakkimizda'dan gitmez: hicbir soru sitede iki
 * kez isaretlenmez (KARARLAR K-123). questions: SSS'nin sorulari.
 */
export async function expectFaqMarkedOnlyOnSss(request: APIRequestContext, questions: string[]): Promise<void> {
  const [home, sss, about] = await Promise.all(["/", "/sss", "/hakkimizda"].map((path) => markedFaqQuestions(request, path)));
  expect(home, "anasayfa").toEqual([]);
  expect(about, "Hakkımızda").toEqual([]);
  expect(sss, "SSS sayfası").toEqual(questions);
}
