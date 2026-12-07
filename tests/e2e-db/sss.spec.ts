import { HOME_FAQ_COUNT } from "@zenweld/data";
import { expectFaqAnswersInHtml, expectFaqMarkedOnlyOnSss } from "../e2e/yardimci";
import { closeDatabase, sql, test } from "./yardimci";

/**
 * SSS CEVAPLARI SAYFANIN HTML'INDE, VERITABANI MODU (docs/SEO.md › 16)
 *
 * Sunucunun gonderdigi sayfada faqs tablosundaki butun cevaplar bulunur
 * (anasayfada ilk HOME_FAQ_COUNT soru); kapali sorunun cevabi gizlidir.
 * Soru-cevap yapisal verisi (FAQPage) yalnizca SSS sayfasindan gider (K-123, K-160).
 * Demo modu: tests/e2e/sss.spec.ts.
 */
test.afterAll(closeDatabase);
test.use({ javaScriptEnabled: false });

const faqs = () => sql<{ question: string; answer: string }>("SELECT question, answer FROM faqs ORDER BY position, id");

test("anasayfa ve SSS sayfası: tablodaki cevaplar JavaScript kapalıyken sayfada", async ({ page }) => {
  const list = await faqs();
  await page.goto("/");
  await expectFaqAnswersInHtml(page, list.slice(0, HOME_FAQ_COUNT), -1);
  await page.goto("/sss");
  await expectFaqAnswersInHtml(page, list, 0);
});

test("soru-cevap bilgisi (FAQPage) tablodaki bütün sorularla yalnızca SSS sayfasından gider", async ({ request }) => {
  await expectFaqMarkedOnlyOnSss(request, (await faqs()).map((f) => f.question));
});
