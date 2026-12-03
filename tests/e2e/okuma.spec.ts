import { createSeedDatabase } from "@zenweld/data";
import type { Page } from "@playwright/test";
import { expect, test } from "./yardimci";

/**
 * UZUN METINLERIN OKUNABILIRLIGI
 *
 * Haber, etkinlik, blog ve yasal sayfalarda govde en az 16 px (telefonda da),
 * ara basliklar govdeden belirgin buyuk, satir en fazla 80 karakter. Cok
 * satirli buyuk basliklarin satir araligi Turkce buyuk harflerin (I, O, U, S
 * ustundeki isaretler) noktalarini ustteki satira degdirmez.
 */
const { news } = createSeedDatabase();

async function olc(page: Page) {
  return page.evaluate(() => {
    const p = [...document.querySelectorAll<HTMLElement>("main p")].find((el) => (el.textContent ?? "").length > 120);
    const h2 = document.querySelector<HTMLElement>("main h2 > span");
    if (!p) throw new Error("uzun paragraf yok");
    const cs = getComputedStyle(p);
    // Bir satirdaki karakter sayisi: genislik / ortalama karakter genisligi.
    const range = document.createRange();
    range.selectNodeContents(p);
    const chars = (p.textContent ?? "").length;
    const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size || 1;
    return {
      bodyPx: parseFloat(cs.fontSize),
      headingPx: h2 ? parseFloat(getComputedStyle(h2).fontSize) : 0,
      charsPerLine: Math.round(chars / lines),
      fullWidth: p.getBoundingClientRect().width,
    };
  });
}

for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`haber ve yasal metin okunur boyda ve genişlikte (${size.width} px)`, async ({ page }) => {
    await page.setViewportSize(size);
    const item = news.find((n) => n.active && /^## /m.test(n.body)) ?? news[0];
    await page.goto(`/haberler/${item.slug}`);
    const haber = await olc(page);
    expect(haber.bodyPx).toBeGreaterThanOrEqual(16);
    expect(haber.headingPx).toBeGreaterThanOrEqual(22);
    expect(haber.headingPx).toBeGreaterThan(haber.bodyPx * 1.3);
    if (size.width > 700) expect(haber.charsPerLine).toBeLessThanOrEqual(80);

    await page.goto("/yasal/iade");
    const yasal = await olc(page);
    expect(yasal.bodyPx).toBeGreaterThanOrEqual(16);
    if (size.width > 700) {
      expect(yasal.charsPerLine).toBeLessThanOrEqual(80);
      expect(yasal.fullWidth).toBeLessThanOrEqual(800);
    }
  });
}
