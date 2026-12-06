import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { expect, type Page } from "@playwright/test";

/**
 * SAYFA TARAMASI — ORTAK PARCALAR (tests/e2e/tarama.spec.ts,
 * tests/e2e-db/tarama.spec.ts; kod incelemesi 11.4)
 *
 * Panelin, Hesabim'in ve teknik servis panelinin sayfa listesi elle
 * yazilmaz, klasorlerden uretilir: yeni bir ekran eklenince taramaya
 * kendiliginden girer. Degisken parcali sayfalar ([id]) listede yoktur;
 * route gruplari ((panel)) adrese girmez.
 */

const APP = resolve(__dirname, "../apps/zenweld-web/src/app");

/** Klasordeki sayfalarin (page.tsx) adresleri, siraliyla. */
export function pagesUnder(dir: string, base: string): string[] {
  const found: string[] = [];
  const walk = (folder: string, segments: string[]) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (entry.name.startsWith("[")) continue;
        walk(join(folder, entry.name), /^\(.+\)$/.test(entry.name) ? segments : [...segments, entry.name]);
      } else if (entry.name === "page.tsx") {
        found.push([base, ...segments].join("/"));
      }
    }
  };
  walk(join(APP, dir), []);
  return found.sort();
}

/** Yonetim panelinin ekranlari (giris haric; giris /yonetim/giris, panel grubunun disinda). */
export const PANEL_PAGES = pagesUnder("yonetim/(panel)", "/yonetim");
/** Teknik servis panelinin servis oturumuyla acilan ekranlari. */
export const SERVICE_PAGES = pagesUnder("teknik-servis/(panel)", "/teknik-servis");
/** Hesabim sayfalari ve odeme (uye oturumuyla). */
export const ACCOUNT_PAGES = [...pagesUnder("(site)/hesabim", "/hesabim"), "/odeme"];

/** "demo" kelimesinin site demosu degil, urun tanitimi anlaminda gectigi icerik (KARARLAR K-02). */
const ALLOWED_DEMO = /uygulamalı demo gösterileri|canlı demo\p{L}*|demo ve satış sonrası|sahada demo ve uygulama|yerinde demo, danışmanlık/gu;

/**
 * Sayfalari sirayla acar; her birinde: istenen adreste kalinir (oturum
 * yuklenmezse giris ekranina dusen sayfa "gecti" sayilmasin), hata kodu
 * yok, "Sayfa bulunamadi" yok, JS hatasi ve guvenlik politikasi ihlali yok,
 * "demo" yazisi ve Ingilizce dil secenegi yok (CLAUDE.md, KARARLAR K-01),
 * her form etiketi bir alana bagli. problems: testin toplayicisi
 * (tests/e2e/yardimci.ts); her sayfada bosaltilir.
 */
export async function scan(page: Page, problems: string[], paths: string[]): Promise<void> {
  for (const path of paths) {
    problems.length = 0;
    const response = await page.goto(path);
    await page.waitForLoadState("networkidle").catch(() => {});
    const text = await page.locator("body").innerText();
    expect.soft(new URL(page.url()).pathname, `${path}: varılan adres`).toBe(new URL(path, "http://site").pathname);
    expect.soft(response?.status() ?? 0, `${path}: HTTP durumu`).toBeLessThan(400);
    expect.soft(await page.locator("h1", { hasText: "Sayfa bulunamadı" }).count(), `${path}: 404 sayfası`).toBe(0);
    expect.soft([...problems], `${path}: JS hatası / CSP`).toEqual([]);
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
  // Sayfa sayfa denetlendi; testin sonundaki toplayici denetimi ayni sorunu ikinci kez yazmasin.
  problems.length = 0;
}
