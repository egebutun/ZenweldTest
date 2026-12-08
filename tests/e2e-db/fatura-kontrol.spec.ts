import type { Browser, Page } from "@playwright/test";
import { turkeyDateKey } from "@zenweld/data";
import { demoAccount, field, serviceAccount } from "../e2e/yardimci";
import { closeDatabase, expect, newVisitor, sql, test } from "./yardimci";

/**
 * FATURA KONTROL SUNUCUDA, ADIM 2.3 (KARARLAR K-133, K-142; IS-KURALLARI › 10)
 *
 * Yonetici panelden karar verir; fatura yetkili uctan ayni sitenin
 * cercevesinde acilir. Musteri yeni faturayi garanti sorgulamadan (seri no +
 * kayittaki e-posta) yukler. Merkez servis kendi panelinden karar verir;
 * yetkili servis ve ziyaretci karar veremez.
 */
// Sonraki testler oncekilerin olusturdugu kayitlari kullanir: biri dusunce
// kalanlar atlanir (ayri ayri calistirilamazlar).
test.describe.configure({ mode: "serial" });

// Ornek veride garanti kaydi olmayan, bayiye satilmis makine (packages/data › serials.seed.ts).
const SERIAL = "ZW-2026-900005";
const EMAIL = "kontrol@ornek.com";
const PDF = `data:application/pdf;base64,${Buffer.from("%PDF-1.4\n%%EOF\n").toString("base64")}`;
const today = () => turkeyDateKey(new Date());

test.afterAll(async () => {
  await sql("DELETE FROM warranties WHERE serial_number = $1", [SERIAL]);
  await closeDatabase();
});

async function adminPage(browser: Browser): Promise<Page> {
  const context = await newVisitor(browser);
  const page = await context.newPage();
  const { email, password } = demoAccount("Yönetici");
  await page.goto("/yonetim/giris");
  await page.fill("#admin-email", email);
  await page.fill("#admin-password", password);
  await page.locator("form button[type=submit]").click();
  await expect(page.getByRole("button", { name: "Çıkış" })).toBeVisible();
  return page;
}

async function servicePage(browser: Browser, role: "Merkez Servis" | "Yetkili Servis"): Promise<Page> {
  const page = await (await newVisitor(browser)).newPage();
  const { username, password } = serviceAccount(role);
  await page.goto("/teknik-servis/giris");
  await field(page, "Kullanıcı adı").fill(username);
  await field(page, "Şifre").fill(password);
  await page.getByRole("button", { name: "Giriş Yap" }).click();
  await expect(page).toHaveURL(/\/teknik-servis$/);
  return page;
}

/** Servis oturumu kapatilir: teknik-servis.spec.ts hesapta tek oturum bekler. */
async function signOut(page: Page) {
  await page.getByRole("button", { name: "Çıkış" }).click();
  await expect(page).toHaveURL(/\/teknik-servis\/giris$/);
  await page.context().close();
}

const row = async () =>
  (await sql<{ id: string; check_status: string; check_note: string | null; checked_by: string | null; invoice_no: string }>(
    "SELECT id, check_status, check_note, checked_by, invoice_no FROM warranties WHERE serial_number = $1",
    [SERIAL],
  ))[0];

test("yönetici panelden yeni fatura ister; fatura aynı sitenin çerçevesinde açılır; müşteri sorgulamadan yükler", async ({ page, browser }) => {
  const created = await page.request.post("/api/formlar/garanti", {
    data: {
      ownerName: "Kontrol Müşterisi",
      email: EMAIL,
      phone: "05551112233",
      city: "Ankara",
      postalCode: "06370",
      address: "Deneme Mah. 1",
      serialNumber: SERIAL,
      categorySlug: "",
      productId: "",
      invoiceNo: "A-77",
      invoiceDate: today(),
      sellerTaxNumber: "4800000777",
      invoiceFile: { dataUrl: PDF, name: "fatura.pdf" },
    },
  });
  expect(created.status()).toBe(200);
  const { id } = await row();

  const admin = await adminPage(browser);
  await admin.goto("/yonetim/fatura-kontrol");
  await admin.locator(`[data-fatura-kayit="${SERIAL}"]`).getByRole("button", { name: "İncele" }).click();
  const detail = admin.locator(`[data-fatura-detay="${SERIAL}"]`);
  await expect(detail.locator('iframe[title="Fatura"]')).toHaveAttribute("src", `/api/garanti/fatura/${id}`);
  // Faturadaki VKN (4800000777) hicbir Force bayisinin degil (K-166).
  await expect(detail.locator("[data-force-satici]")).toHaveText("Force bayisi değil");
  const file = await admin.request.get(`/api/garanti/fatura/${id}`);
  expect(file.headers()["content-security-policy"]).toContain("frame-ancestors 'self'");
  expect(file.headers()["x-frame-options"]).toBe("SAMEORIGIN");
  await expect(detail.locator('[data-uyari="seller-mismatch"]')).toBeVisible();
  await detail.getByLabel(/^Not/).fill("Faturanın tarihi okunmuyor.");
  await detail.getByRole("button", { name: "Yeni fatura iste" }).click();
  await expect(detail).toContainText("Karar kaydedildi: Yeni fatura bekleniyor.");
  expect(await row()).toMatchObject({ check_status: "invoice-requested", check_note: "Faturanın tarihi okunmuyor.", checked_by: expect.stringMatching(/^Yönetici · /) });
  await admin.context().close();

  // Musteri: sorgulama durumu ve notu dondurur; yeni fatura yalnizca kayittaki e-postayla.
  const lookup = await (await page.request.get(`/api/formlar/garanti?seri=${SERIAL.toLowerCase()}`)).json();
  expect(lookup.warranty).toMatchObject({ check: "invoice-requested", checkNote: "Faturanın tarihi okunmuyor." });
  expect(Object.keys(lookup.warranty)).not.toContain("email");
  const invoice = { serialNumber: SERIAL, invoiceNo: "A-78", invoiceDate: today(), sellerTaxNumber: "4800000777", invoiceFile: { dataUrl: PDF, name: "yeni.pdf" } };
  expect((await page.request.post("/api/formlar/garanti-fatura", { data: { ...invoice, email: "baska@ornek.com" } })).status()).toBe(404);
  const sent = await page.request.post("/api/formlar/garanti-fatura", { data: { ...invoice, email: EMAIL.toUpperCase() } });
  expect([sent.status(), (await sent.json()).check]).toEqual([200, "pending"]);
  expect(await row()).toMatchObject({ check_status: "pending", check_note: null, checked_by: null, invoice_no: "A-78" });
});

test("merkez servis kendi panelinden onaylar; yetkili servis ve ziyaretçi karar veremez", async ({ page, browser }) => {
  const { id } = await row();
  expect((await page.request.post("/api/teknik-servis/fatura-kontrol", { data: { id, decision: "approve" } })).status()).toBe(401);

  const authorized = await servicePage(browser, "Yetkili Servis");
  await expect(authorized.getByRole("link", { name: "Fatura Kontrol" })).toHaveCount(0);
  expect((await authorized.request.post("/api/teknik-servis/fatura-kontrol", { data: { id, decision: "approve" } })).status()).toBe(403);
  await signOut(authorized);

  // Faturanin saticisi bir Force bayisi olsun: merkez servis bayinin adini gorur (dealers tablosundan; K-166).
  const [force] = await sql<{ name: string; tax_number: string }>(
    "SELECT name, tax_number FROM dealers WHERE force_dealer AND tax_number IS NOT NULL ORDER BY tax_number LIMIT 1",
  );
  await sql("UPDATE warranties SET seller_tax_number = $1 WHERE serial_number = $2", [force.tax_number, SERIAL]);
  const center = await servicePage(browser, "Merkez Servis");
  await center.getByRole("link", { name: "Fatura Kontrol" }).first().click();
  await center.locator(`[data-fatura-kayit="${SERIAL}"]`).getByRole("button", { name: "İncele" }).click();
  const detail = center.locator(`[data-fatura-detay="${SERIAL}"]`);
  await expect(detail.locator("[data-force-satici]")).toHaveText(`Force bayisi: ${force.name}`);
  await detail.getByRole("button", { name: "Onayla" }).click();
  await expect(detail).toContainText("Karar kaydedildi: Onaylı.");
  await expect.poll(async () => (await row()).check_status).toBe("approved");
  expect((await row()).checked_by).toMatch(/^Merkez servis · /);
  // Nesne olmayan govde 400 (kod incelemesi 2.7; once 500 veriyordu).
  expect((await center.request.post("/api/teknik-servis/fatura-kontrol", { data: [id, "approve"] })).status()).toBe(400);
  await signOut(center);

  // Garanti sorgulamada onayli; not donmez.
  await page.goto("/garanti/sorgulama");
  const main = page.locator("main");
  await field(main, "Seri Numarası").fill(SERIAL);
  await main.getByRole("button", { name: "Sorgula", exact: true }).click();
  await expect(main.locator("[data-kontrol-durumu]")).toHaveAttribute("data-kontrol-durumu", "approved");
});
