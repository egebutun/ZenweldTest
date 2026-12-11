import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { turkeyDateKey } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { field, newEmail } from "../e2e/yardimci";
import { closeDatabase, expect, markEmailVerified, registerMember, sql, test } from "./yardimci";

/**
 * FORMLAR SUNUCUDA (Asama 5.3; KARARLAR K-81, IS-KURALLARI › Form e-postaları)
 *
 * Veritabani modunda Teklif Al, servis talebi, garanti kaydi ve urun yorumu
 * sunucuda kaydedilir; iletisim, bayilik ve urun sorusu kendi tablolarina
 * da yazilir; gonderilen her e-posta email_log'a yazilir.
 */
test.afterAll(closeDatabase);

const PASSWORD = "uzun-sifre-1";

/** Kaydin bildirim e-postasi kaydi (yanit e-postayi beklemez; biraz sonra yazilir). */
const mailLog = (entityType: string, entityId: string) =>
  sql<{ type: string; status: string; source_path: string | null }>(
    "SELECT type, status, source_path FROM email_log WHERE entity_type = $1 AND entity_id = $2",
    [entityType, entityId],
  );

async function sendQuote(page: Page): Promise<string> {
  await page.goto("/teklif-al");
  const main = page.locator("main");
  await field(main, "Firma Unvanı").fill("Deneme Firma");
  await field(main, "Yetkili Kişi").fill("Deneme Kişi");
  await field(main, "E-posta").fill("deneme@ornek.com");
  await field(main, "Telefon").fill("05551112233");
  await page.getByRole("button", { name: "İleri" }).click();
  await page.getByRole("tab", { name: /^Kaynak Makineleri/ }).click();
  await page.getByRole("button", { name: /^MMA/ }).click();
  await page.getByRole("button", { name: "Ultimate 255 MMA Elektrot Kaynak Makinesi" }).click();
  await page.getByRole("button", { name: "Teklif Listesine Ekle" }).click();
  await page.getByRole("button", { name: "İleri" }).click();
  await page.getByRole("button", { name: "İleri" }).click();
  await page.getByRole("button", { name: "Teklif Talebini Gönder" }).click();
  await expect(page.locator("main")).toContainText("Teklif talebiniz alındı");
  return (await page.locator("main").innerText()).match(/TKL-\d{4}-\d{4}/)![0];
}

test("Teklif Al sunucuda: ziyaretçi ve üye; üyenin teklifi Tekliflerim'de; bildirim e-postası kaydı", async ({ page, problems }) => {
  const guest = await sendQuote(page);
  const [row] = await sql<{ id: string; user_id: string | null; company_name: string }>(
    "SELECT id, user_id, company_name FROM quotes WHERE code = $1",
    [guest],
  );
  expect(row).toMatchObject({ user_id: null, company_name: "Deneme Firma" });
  expect(await sql("SELECT product_name, sku, quantity FROM quote_items WHERE quote_id = $1", [row.id])).toEqual([
    { product_name: "Ultimate 255 MMA Elektrot Kaynak Makinesi", sku: expect.any(String), quantity: 1 },
  ]);
  await expect.poll(async () => (await mailLog("quotes", row.id)).length).toBe(1);
  expect((await mailLog("quotes", row.id))[0]).toMatchObject({ type: "teklif", source_path: "/teklif-al" });

  const email = newEmail("teklif");
  await registerMember(page.request, email, PASSWORD);
  const own = await sendQuote(page);
  expect(Number(own.slice(-4))).toBe(Number(guest.slice(-4)) + 1);
  await page.goto("/hesabim/tekliflerim");
  await expect(page.locator("main")).toContainText(own);
  await expect(page.locator("main")).not.toContainText(guest);
  // Panelin ic notu ve atanan temsilci uyenin yanitinda yok.
  await sql("UPDATE quotes SET admin_note = 'İç not e2e', assigned_to = 'Temsilci e2e' WHERE code = $1", [own]);
  const answer = await (await page.request.get("/api/formlar/teklifler")).text();
  expect(answer).toContain(own);
  for (const hidden of ["adminNote", "assignedTo", "İç not e2e", "Temsilci e2e"]) expect(answer).not.toContain(hidden);
  expect(problems).toEqual([]);
});

test("servis talebi, garanti kaydı ve ürün yorumu sunucuda; garanti sorgulama ve Garantilerim sunucudan", async ({ page }) => {
  const email = newEmail("garanti");
  await registerMember(page.request, email, PASSWORD);
  const [p] = await sql<{ id: string; slug: string; category: string; name: string }>(
    `SELECT p.id, p.slug, c.slug AS category, p.name FROM products p JOIN categories c ON c.id = p.category_id
      JOIN category_groups g ON g.id = c.group_id WHERE p.active AND g.section = 'ekipmanlar' ORDER BY p.position LIMIT 1`,
  );

  const serviceSerial = `e2e-srv-${Date.now()}`;
  const service = await page.request.post("/api/formlar/servis", {
    data: {
      serialNumber: serviceSerial,
      categorySlug: p.category,
      productId: p.id,
      complaint: "Ark oluşmuyor",
      companyName: "Firma",
      address: "Adres",
      city: "Konya",
      district: "Selçuklu",
      email,
      phone: "0555",
      contactName: "Yetkili",
      contactGsm: "0532",
      reasons: ["onarim"],
      consent: true,
    },
  });
  const { code } = (await service.json()) as { code: string };
  expect(code).toMatch(/^SRV-\d{4}-\d{4}$/);
  // Konya / Selcuklu: ayni ilcedeki yetkili servise kendiliginden atanir (K-134).
  expect(await sql("SELECT product_name, reasons, status, service_dealer_id FROM service_requests WHERE code = $1", [code])).toEqual([
    { product_name: p.name, reasons: ["onarim"], status: "assigned", service_dealer_id: "d-konya-teknik" },
  ]);
  // Musteriye "talebiniz alindi" e-postasi talebin yazismalarina yazilir; servis bilgisi yok (K-117).
  await expect
    .poll(async () => (await sql<{ to: string[]; body: string }>("SELECT recipients AS to, body FROM email_log WHERE subject = $1", [`Servis talebiniz alındı — ${code}`]))[0])
    .toMatchObject({ to: [email], body: expect.stringContaining("En yakın yetkili servisimiz sizinle iletişime geçecektir.") });
  // Formdan yazilan ad ve sikayet e-postaya girmez (K-171).
  const [confirmation] = await sql<{ body: string }>("SELECT body FROM email_log WHERE subject = $1", [`Servis talebiniz alındı — ${code}`]);
  expect(confirmation.body).not.toContain("Ark oluşmuyor");
  expect(confirmation.body).not.toContain("Yetkili");
  // Hesabim › Servis Taleplerim: uyenin talebi; ic not, kayit ve servis ustlenmeden servis gelmez.
  const mine = (await (await page.request.get("/api/formlar/servis-talepleri")).json()) as { serviceRequests: Record<string, unknown>[] };
  expect(mine.serviceRequests.map((r) => r.code)).toEqual([code]);
  for (const key of ["serviceDealerId", "events", "service", "adminNote"]) expect(Object.keys(mine.serviceRequests[0])).not.toContain(key);
  // Ayni makinede acik talep varken yeni talep acilmaz (K-159): 409, kayit eklenmez.
  const secondRequest = await page.request.post("/api/formlar/servis", {
    data: { serialNumber: serviceSerial.toUpperCase(), categorySlug: p.category, productId: p.id, complaint: "Yine", companyName: "F", address: "A", city: "Konya", district: "Selçuklu", email, phone: "0555", contactName: "Y", contactGsm: "0532", reasons: ["onarim"], consent: true },
  });
  expect([secondRequest.status(), (await secondRequest.json()).error]).toEqual([409, tr.service.openRequest]);
  expect(await sql("SELECT count(*)::int AS n FROM service_requests WHERE upper(serial_number) = upper($1)", [serviceSerial])).toEqual([{ n: 1 }]);
  // Il listede yoksa ve eksik bilgi sunucuda da reddedilir.
  const otherCity = await page.request.post("/api/formlar/servis", {
    data: { serialNumber: "E2E-1", categorySlug: p.category, productId: p.id, complaint: "x", companyName: "F", address: "A", city: "Ostim", district: "D", email, phone: "0555", contactName: "Y", contactGsm: "0532", reasons: ["onarim"], consent: true },
  });
  expect([otherCity.status(), (await otherCity.json()).error]).toEqual([400, "İli listeden seçin."]);
  expect((await page.request.post("/api/formlar/servis", { data: { productId: p.id } })).status()).toBe(400);

  // Ayni adrese saatte en cok 3 onay (K-171): 4. talep acilir, musteriye e-posta gitmez.
  const confirmations = async () =>
    (await sql<{ n: number }>("SELECT count(*)::int AS n FROM email_log WHERE type = 'servis' AND $1 = ANY(recipients)", [email]))[0].n;
  for (let i = 1; i <= 3; i++) {
    const extra = await page.request.post("/api/formlar/servis", {
      data: { serialNumber: `${serviceSerial}-${i}`, categorySlug: p.category, productId: p.id, complaint: "x", companyName: "F", address: "A", city: "Konya", district: "Selçuklu", email, phone: "0555", contactName: "Y", contactGsm: "0532", reasons: ["onarim"], consent: true },
    });
    expect(extra.status()).toBe(200);
    // Siradaki talep oncekinin e-postasini saysin diye kaydin yazilmasi beklenir.
    await expect.poll(confirmations).toBe(Math.min(i + 1, 3));
  }
  expect(await sql("SELECT count(*)::int AS n FROM service_requests WHERE email = $1", [email])).toEqual([{ n: 4 }]);
  await page.waitForTimeout(1_000);
  expect(await confirmations()).toBe(3);

  const serial = `E2E-${Date.now()}`;
  const warranty = {
    ownerName: "Deneme Üye",
    email: email.toUpperCase(),
    phone: "0555",
    city: "Konya",
    postalCode: "42000",
    address: "Adres",
    categorySlug: p.category,
    productId: p.id,
    serialNumber: serial.toLowerCase(),
    // Seri numarasi satis kayitlarinda yok: fatura zorunlu (KARARLAR K-133).
    invoiceNo: "A-1",
    invoiceDate: turkeyDateKey(new Date()),
    sellerTaxNumber: "1234567890",
    invoiceFile: { dataUrl: "data:application/pdf;base64,JVBERi0xLjQKJSVFT0YK", name: "fatura.pdf" },
  };
  expect((await page.request.post("/api/formlar/garanti", { data: warranty })).status()).toBe(200);
  const again = await page.request.post("/api/formlar/garanti", { data: warranty });
  expect([again.status(), (await again.json()).error]).toEqual([409, "Bu seri numarası daha önce kaydedilmiş."]);

  await page.goto("/garanti/sorgulama");
  await page.getByPlaceholder("ZW250-2026-000000").fill(` ${serial.toLowerCase()} `);
  await page.getByRole("button", { name: "Sorgula", exact: true }).click();
  await expect(page.locator("main")).toContainText(serial);
  await expect(page.locator("main")).toContainText(p.name);
  // E-postasi dogrulanmamis uye garantisini goremez (K-184); dogrulayinca gorur.
  await page.goto("/hesabim/garantilerim");
  await expect(page.locator("main")).toContainText(tr.auth.verify.warrantiesLocked);
  await markEmailVerified(email);
  await page.reload();
  await expect(page.locator("main")).toContainText(serial);

  const review = await page.request.post("/api/formlar/yorum", {
    data: { productId: p.id, rating: 5, authorName: "Deneme", body: "Çok iyi", media: [] },
  });
  expect(review.status()).toBe(200);
  expect(
    await sql("SELECT approved, verified_purchase FROM reviews r JOIN users u ON u.id = r.user_id WHERE u.email = $1", [email]),
  ).toEqual([{ approved: false, verified_purchase: true }]);
});

test("iletişim formu kendi tablosuna yazılır; bot tuzağına takılan kaydedilmez", async ({ page }) => {
  const email = newEmail("iletisim");
  await page.goto("/iletisim");
  const form = page.locator("main form").first();
  // Sira: Ad Soyad, E-posta, Konu; sonra Mesaj.
  const inputs = form.locator("input:visible");
  await inputs.nth(0).fill("Deneme Kişi");
  await inputs.nth(1).fill(email);
  await inputs.nth(2).fill("Bilgi");
  await form.locator("textarea").fill("Merhaba, bilgi almak istiyorum.");
  await form.locator("button[type=submit]").click();
  await expect(page.locator("main")).toContainText("Mesajınız alındı.");
  const [message] = await sql<{ id: string; type: string; page_url: string; subject: string }>(
    "SELECT id, type, page_url, subject FROM support_messages WHERE email = $1",
    [email],
  );
  expect(message).toMatchObject({ type: "iletisim", page_url: "/iletisim", subject: "Bilgi" });
  await expect.poll(async () => (await mailLog("support_messages", message.id)).length).toBe(1);

  const bot = await page.request.post("/api/bildirim", {
    data: { type: "iletisim", data: { name: "Bot", email: "bot@ornek.com", message: "Spam" }, website: "http://spam" },
  });
  expect(bot.status()).toBe(200);
  expect(await sql("SELECT 1 FROM support_messages WHERE email = 'bot@ornek.com'")).toEqual([]);

  // Bicimi bozuk alan kayittan once reddedilir: gonderen hata gorur, panele kayit dusmez
  // (eskiden kayit yazilip 400 donuyordu, yeniden gonderince cogaliyordu; kod incelemesi 5.7).
  const broken = newEmail("bozuk");
  const invalid = await page.request.post("/api/bildirim", {
    data: { type: "iletisim", data: { name: "Deneme", email: broken, subject: "Konu", message: "Mesaj", phone: { bozuk: true } } },
  });
  expect(invalid.status()).toBe(400);
  expect(await sql("SELECT 1 FROM support_messages WHERE email = $1", [broken])).toEqual([]);

  // Ad ya da mesaj bos, e-posta gecersiz: 400 "eksik-alan", kayit yazilmaz (ek not 9.6).
  const missing = newEmail("eksik");
  for (const data of [
    { name: "", email: missing, subject: "Konu", message: "Mesaj" },
    { name: "Deneme", email: missing, subject: "Konu", message: "  " },
    { name: "Deneme", email: "gecersiz@adres", subject: "Konu", message: "Mesaj" },
  ]) {
    const answer = await page.request.post("/api/bildirim", { data: { type: "iletisim", data } });
    expect([answer.status(), (await answer.json()).error], JSON.stringify(data)).toEqual([400, "eksik-alan"]);
  }
  expect(await sql("SELECT 1 FROM support_messages WHERE email IN ($1, 'gecersiz@adres')", [missing])).toEqual([]);
});

test("yorum fotoğrafı dosya deposuna yazılır ve sitede sunulur; formda video sınırı 10 MB (K-128)", async ({ page }) => {
  const [p] = await sql<{ id: string; slug: string }>("SELECT id, slug FROM products WHERE active ORDER BY id LIMIT 1");
  // Testler depo kokunden calisir (npm run test:e2e:db).
  const photo = readFileSync(join(process.cwd(), "apps/zenweld-web/public/images/news/istanbul-hirdavat-fuari-2026.webp"));
  const author = `Fotoğraflı ${Date.now() % 100000}`;
  const answer = await page.request.post("/api/formlar/yorum", {
    data: {
      productId: p.id,
      rating: 4,
      authorName: author,
      body: "Fotoğraflı yorum",
      media: [{ kind: "image", url: `data:image/webp;base64,${photo.toString("base64")}` }],
    },
  });
  expect(answer.status()).toBe(200);
  const [row] = await sql<{ media: { url: string; kind: string }[] }>("SELECT media FROM reviews WHERE author_name = $1", [author]);
  expect(row.media).toHaveLength(1);
  expect(row.media[0]).toMatchObject({ kind: "image", url: expect.stringMatching(/^\/dosya\/yorum\/\d{4}\/\d{2}\/[0-9a-f]{16}\.webp$/) });
  const file = await page.request.get(row.media[0].url);
  expect([file.status(), file.headers()["content-type"]]).toEqual([200, "image/webp"]);
  // Sunucu fotografi konum ve cihaz bilgisinden temizleyip yeniden kaydeder (kod incelemesi 5.5): ayni bicim, ust bilgisiz.
  const served = Buffer.from(await file.body());
  expect([served.subarray(0, 4).toString(), served.subarray(8, 12).toString()]).toEqual(["RIFF", "WEBP"]);
  expect(served.includes("EXIF")).toBe(false);

  // Video sigmiyorsa ya da turu yanlissa kaydedilmez.
  const wrong = await page.request.post("/api/formlar/yorum", {
    data: { productId: p.id, rating: 4, authorName: author, body: "Yanlış", media: [{ kind: "video", url: `data:video/mp4;base64,${photo.toString("base64")}` }] },
  });
  expect([wrong.status(), (await wrong.json()).error]).toEqual([400, "Video MP4, MOV, M4V ya da WebM olmalı."]);

  // Formdaki not: veritabani modunda video en fazla 10 MB.
  await page.goto(`/urun/${p.slug}`);
  const hint = page.getByText(/Video en fazla 10 MB olabilir/);
  await expect(async () => {
    await page.getByRole("button", { name: "Değerlendirme Yaz" }).click();
    await expect(hint).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 20_000 });

  // Turu dogru ama sunucuda islenemeyen (bozuk) video: yorum kaydedilir, video alinmaz;
  // musteriye "Video alınamadı" denir.
  const brokenVideo = Buffer.concat([Buffer.from("000000186674797069736f6d0000020069736f6d6d703431", "hex"), Buffer.alloc(4000, 7)]);
  const form = page.locator("form").filter({ hasText: tr.reviews.formTitle });
  await form.getByRole("radio", { name: "5" }).click();
  await form.getByLabel(tr.reviews.yourName).fill(`${author} video`);
  await form.getByLabel(tr.reviews.reviewBody).fill("Videolu yorum");
  await form.locator('input[type="file"]').setInputFiles({ name: "bozuk.mp4", mimeType: "video/mp4", buffer: brokenVideo });
  await expect(form.locator("video")).toHaveCount(1);
  await form.getByRole("button", { name: tr.reviews.submit }).click();
  await expect(page.getByText(tr.reviews.pending)).toBeVisible();
  await expect(page.getByText(tr.reviews.videoDropped)).toBeVisible();
  expect(await sql("SELECT body, media FROM reviews WHERE author_name = $1", [`${author} video`])).toEqual([{ body: "Videolu yorum", media: [] }]);

  await sql("DELETE FROM reviews WHERE author_name LIKE $1", [`${author}%`]);
});
