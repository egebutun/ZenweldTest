import { tr } from "@zenweld/i18n";
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./yardimci";

/**
 * SITENIN ERISILEBILIRLIGI (KARARLAR K-191): "Icerige atla" baglantisi,
 * klavye odaginin her yerde gorunmesi ve telefonda kucuk simge dugmelerin
 * 44 x 44 piksel dokunma alani (packages/ui/src/theme.css › zw-focus kurali,
 * zw-skip, zw-tap).
 */

/**
 * Odaklanan ogenin cercevesi: kalinlik ve renk. Renk gecisi olan ogelerde
 * (transition-colors) cerceve rengi de gecisle gelir; gecis bitince okunur.
 */
const focusRing = (page: Page) =>
  page.evaluate(async () => {
    // Gecis bitsin (sonsuz animasyonda en cok 1 sn beklenir).
    const settle = (el: Element) =>
      Promise.race([Promise.all(el.getAnimations().map((a) => a.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 1000))]);
    const el = document.activeElement as HTMLElement | null;
    if (!el) return null;
    await settle(el);
    const s = getComputedStyle(el);
    const ring = { tag: el.tagName, name: el.getAttribute("aria-label") || (el.textContent || "").trim().slice(0, 30), style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor };
    if (!el.hasAttribute("data-own-focus")) return { ...ring, own: false, changes: false };
    // Kendi gostergesi olan oge: odaktayken kenarlik ya da golge odaksizdan farkli olmali.
    const look = () => `${getComputedStyle(el).borderColor} ${getComputedStyle(el).boxShadow}`;
    const focused = look();
    el.blur();
    await settle(el);
    const blurred = look();
    el.focus();
    return { ...ring, own: true, changes: focused !== blurred };
  });

test("İçeriğe atla: ilk Tab'da görünür, Enter menüyü atlayıp sayfa içeriğine geçirir", async ({ page }) => {
  await page.goto("/");
  const skip = page.getByRole("link", { name: tr.common.skipToContent });
  // Ekranda yok (ustte, gorunur alanin disinda).
  expect((await skip.boundingBox())!.y).toBeLessThan(0);
  await page.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  const box = (await skip.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  await page.keyboard.press("Enter");
  await expect(page.locator("main#icerik")).toBeFocused();
  // Sonraki Tab menuye degil, icerikteki ilk ogeye gider.
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => Boolean(document.activeElement?.closest("main")))).toBe(true);
});

for (const path of ["/", "/urun/y300-qcw", "/iletisim"]) {
  test(`klavye odağı her öğede görünür (kırmızı çerçeve ya da alanın kendi kenarlığı): ${path}`, async ({ page }) => {
    await page.goto(path);
    // Ilk 30 Tab: baglanti, dugme ve alanlarin hepsinde 2 px kirmizi cerceve.
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press("Tab");
      const ring = await focusRing(page);
      if (!ring || ring.tag === "BODY") continue;
      if (ring.own) expect(ring.changes, `kendi odak göstergesi: ${JSON.stringify(ring)}`).toBe(true);
      else expect(ring, JSON.stringify(ring)).toMatchObject({ style: "solid", width: "2px", color: "rgb(184, 36, 41)" });
    }
  });
}

test("form alanında odak alanın kendi kenarlığıyla görünür, ikinci çerçeve çıkmaz", async ({ page }) => {
  await page.goto("/giris");
  let ring = null;
  for (let i = 0; i < 40 && ring?.tag !== "INPUT"; i++) {
    await page.keyboard.press("Tab");
    ring = await focusRing(page);
  }
  expect(ring).toMatchObject({ tag: "INPUT", own: true, changes: true, style: "none" });
});

test("klavye odağı eskiden çerçevesiz olan adet kutusunda da görünür; fareyle tıklanan düğmede çerçeve çıkmaz", async ({ page }) => {
  await page.goto("/urun/y300-qcw");
  const quantity = page.getByRole("spinbutton", { name: tr.cart.quantity }).first();
  await quantity.focus();
  await page.keyboard.press("ArrowUp");
  expect(await focusRing(page)).toMatchObject({ style: "solid", width: "2px" });
  // Fareyle tiklanan dugme (:focus-visible degil) cerceve almaz.
  await page.getByRole("button", { name: tr.cart.increase }).first().click();
  expect((await focusRing(page))!.style).toBe("none");
});

test.describe("telefonda simge düğmelerin dokunma alanı en az 44 × 44", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  /** Gorunmez dokunma katmaninin (::after) boyu ve ortasinin 20 px alti ile ustunun ogeye dustugu. */
  const hitArea = (target: Locator) =>
    target.evaluate((el) => {
      // Ekranin ortasina: ustte yapiskan baslik, altta sabit cubuk ortmesin.
      el.scrollIntoView({ block: "center" });
      const after = getComputedStyle(el, "::after");
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const hits = (y: number) => {
        const hit = document.elementFromPoint(cx, y);
        return hit === el || el.contains(hit);
      };
      return {
        width: parseFloat(after.width),
        height: parseFloat(after.height),
        above: hits(cy - 20),
        below: hits(cy + 20),
      };
    });

  const expectTap = async (target: Locator) => {
    const area = await hitArea(target);
    expect(area.width, "genişlik").toBeGreaterThanOrEqual(44);
    expect(area.height, "yükseklik").toBeGreaterThanOrEqual(44);
    expect(area, "ortanın 20 px altı ve üstü").toMatchObject({ above: true, below: true });
  };

  test("başlık, alt bilgi ve ürün kartı", async ({ page }) => {
    await page.goto("/ekipmanlar/kaynak-makineleri/mig-gazalti-kaynak-makineleri");
    const header = page.locator("header");
    await expectTap(header.getByRole("button", { name: "Menü" }));
    await expectTap(header.getByRole("link", { name: tr.cart.title }));
    await expectTap(header.getByRole("link", { name: tr.nav.findDealer }));
    await expectTap(header.getByRole("button", { name: tr.nav.account }));
    await expectTap(page.getByRole("button", { name: tr.product.favourite }).first());
    await expectTap(page.getByRole("button", { name: tr.cart.increase }).first());
    await expectTap(page.getByRole("button", { name: tr.cart.decrease }).first());
    await expectTap(page.locator("footer").getByRole("link", { name: "Instagram" }));
  });

  test("sepet ve pencerelerin Kapat düğmesi", async ({ page }) => {
    await page.goto("/urun/y300-qcw");
    await page.getByRole("button", { name: tr.cart.addToCart }).first().click();
    await page.goto("/sepet");
    await expectTap(page.getByRole("button", { name: tr.cart.remove }).first());
    await page.goto("/");
    await page.getByRole("button", { name: "Menü" }).click();
    await expectTap(page.getByRole("dialog").getByRole("button", { name: tr.common.close }));
  });
});
