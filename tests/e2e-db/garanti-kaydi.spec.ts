import type { Page } from "@playwright/test";
import { turkeyDateKey } from "@zenweld/data";
import { demoAccount, field, serviceAccount } from "../e2e/yardimci";
import { tr } from "@zenweld/i18n";
import { closeDatabase, expect, markEmailVerified, memberLogin, newVisitor, registerMember, sql, test } from "./yardimci";
import { PLAIN_EQUIPMENT } from "../ornek-veri";

/**
 * GARANTI KAYDI SUNUCUDA, ADIM 2.2 (KARARLAR K-133, K-139; IS-KURALLARI › 10)
 *
 * Seri numarasi satis kayitlarinda (machine_serials, ornek veri) aranir:
 * Zenweld'in dogrudan satisinda fatura istenmez (sitede satilan makinede
 * e-posta siparistekiyle ayni olmali; K-152); bayiye satilan makinede
 * fatura dosyasi depoya yazilir ve herkese acik adresle sunulmaz: yalnizca
 * kaydin sahibi uye, yonetici ve teknik servis hesaplari acar.
 */

// Ornek veride garanti kaydi olmayan makineler (packages/data › serials.seed.ts).
const DEALER_SERIAL = "ZW-2026-900002";
// Force serisi (ForceArc 200), bayiye satilmis: Force bayisinin faturasiyla +1 yil (K-166).
const FORCE_SERIAL = "ZW-2026-900003";
// Sitede satilan makineler: 900008 bireysel uyenin, 900007 kurumsal uyenin siparisinde (K-152).
const DIRECT_SERIAL = "ZW-2026-900008";
const OTHERS_SERIAL = "ZW-2026-900007";
// Uye olmayan musterinin kaydi; sonradan ayni e-postayla uye olur (kod incelemesi 8b).
const LATER_SERIAL = "ZW-E2E-SONRA-UYE";
const PDF = Buffer.from("%PDF-1.4\n%%EOF\n");

test.afterAll(async () => {
  await sql("DELETE FROM warranties WHERE serial_number = ANY($1)", [[DEALER_SERIAL, FORCE_SERIAL, DIRECT_SERIAL, OTHERS_SERIAL, LATER_SERIAL]]);
  await closeDatabase();
});

async function fillOwner(page: Page) {
  const main = page.locator("main");
  await field(main, "Posta Kodu").fill("06370");
  await field(main, "Adres").fill("Deneme Mah. 1. Sok. No:1");
  await field(main, "Şehir").fill("Ankara");
  await field(main, "Telefon").fill("05551112233");
}

test("Force serisi, Force bayisinin faturası: +1 yıl sunucuda kendiliğinden (dealers.force_dealer ve tax_number); müşteri seçmez", async ({ page }) => {
  const [dealer] = await sql<{ tax_number: string }>("SELECT tax_number FROM dealers WHERE force_dealer AND tax_number IS NOT NULL ORDER BY tax_number LIMIT 1");
  await memberLogin(page);
  await page.goto("/garanti/kayit");
  const main = page.locator("main");
  await field(main, "Seri Numarası").fill(FORCE_SERIAL);
  await expect(main.locator("[data-seri-sonuc]")).toContainText("ForceArc 200 MMA");
  await expect(main.locator("[data-force-garanti]")).toBeVisible();
  await expect(main.getByRole("checkbox", { name: /uzatma/i })).toHaveCount(0);
  await fillOwner(page);
  await field(main, "Fatura No").fill("F-2026-1");
  await field(main, "Fatura Tarihi").fill(turkeyDateKey(new Date()));
  await field(main, "Satıcı VKN").fill(dealer.tax_number);
  await main.locator('input[type="file"]').setInputFiles({ name: "fatura.pdf", mimeType: "application/pdf", buffer: PDF });
  await page.getByRole("button", { name: "Garanti Kaydı Oluştur" }).click();
  await expect(main.locator("[data-garanti-sonuc]")).toContainText("Force serisi +1 yıl garanti eklendi.");
  const [row] = await sql<{ extended: boolean; starts_at: string; expires_at: string }>(
    "SELECT extended, starts_at::text, expires_at::text FROM warranties WHERE serial_number = $1",
    [FORCE_SERIAL],
  );
  // 24 + 12 ay, kayit gununden.
  expect(row.extended).toBe(true);
  expect(Number(row.expires_at.slice(0, 4))).toBe(Number(row.starts_at.slice(0, 4)) + 3);
});

test("bayiden alınan makine: model seri numarasından; fatura depoya; kayıt Kontrol bekliyor; fatura yalnızca yetkiliye açılır (yetkili servis yalnızca üstlendiği talepte; K-133)", async ({ page, browser }) => {
  await memberLogin(page);
  await page.goto("/garanti/kayit");
  const main = page.locator("main");
  await field(main, "Seri Numarası").fill(DEALER_SERIAL.toLowerCase());
  await expect(main.locator("[data-seri-sonuc]")).toHaveAttribute("data-seri-sonuc", "bayi");
  await expect(main.locator("[data-seri-sonuc]")).toContainText("Makineniz kayıtlarımızda: Ultimate 250 MTC");
  // Model satis kaydindan geldigi icin kategori ve model secimi yok.
  await expect(field(main, "Model")).toHaveCount(0);
  await fillOwner(page);
  await field(main, "Fatura No").fill("A-2026-1");
  await field(main, "Fatura Tarihi").fill(turkeyDateKey(new Date()));
  await field(main, "Satıcı VKN").fill("3900000015");
  await main.locator('input[type="file"]').setInputFiles({ name: "fatura.pdf", mimeType: "application/pdf", buffer: PDF });
  await expect(main).toContainText("Seçilen dosya: fatura.pdf");
  await page.getByRole("button", { name: "Garanti Kaydı Oluştur" }).click();
  await expect(main.locator("[data-garanti-sonuc]")).toContainText("Faturanız Zenweld tarafından kontrol edilecek.");

  const [row] = await sql<{ id: string; check_status: string; proof: string; product_id: string; invoice_file_key: string; email: string }>(
    "SELECT id, check_status, proof, product_id, invoice_file_key, email FROM warranties WHERE serial_number = $1",
    [DEALER_SERIAL],
  );
  expect(row).toMatchObject({ check_status: "pending", proof: "invoice", product_id: "p-ultimate-250-mtc", email: demoAccount("Bireysel").email.toLowerCase() });
  expect(row.invoice_file_key).toMatch(/^fatura\/\d{4}\/\d{2}\/[0-9a-f]{16}\.pdf$/);
  const address = `/api/garanti/fatura/${row.id}`;

  // Kaydin sahibi uye acar; herkese acik /dosya adresinden sunulmaz.
  const own = await page.request.get(address);
  expect([own.status(), own.headers()["content-type"], own.headers()["cache-control"]]).toEqual([200, "application/pdf", "private, no-store"]);
  expect((await page.request.get(`/dosya/${row.invoice_file_key}`)).status()).toBe(404);
  // Hesabim › Garantilerim'deki dugme ayni ucu acar.
  await page.goto("/hesabim/garantilerim");
  const popup = page.waitForEvent("popup");
  await main.locator(`[data-garanti="${DEALER_SERIAL}"]`).getByRole("button", { name: "Faturayı aç" }).click();
  await (await popup).waitForURL((url) => url.pathname === address);

  // Ziyaretci ve baska uye acamaz.
  const visitor = await newVisitor(browser);
  expect((await visitor.request.get(address)).status()).toBe(404);
  await visitor.close();
  const otherMember = await newVisitor(browser);
  const otherPage = await otherMember.newPage();
  await memberLogin(otherPage, "Kurumsal");
  expect((await otherPage.request.get(address)).status()).toBe(404);
  await otherMember.close();

  // Yonetici acar.
  const admin = await newVisitor(browser);
  const panel = await admin.newPage();
  const { email, password } = demoAccount("Yönetici");
  await panel.goto("/yonetim/giris");
  await panel.fill("#admin-email", email);
  await panel.fill("#admin-password", password);
  await panel.locator("form button[type=submit]").click();
  await expect(panel.getByRole("button", { name: "Çıkış" })).toBeVisible();
  expect((await panel.request.get(address)).status()).toBe(200);
  await panel.goto(`/yonetim/garantiler?ara=${DEALER_SERIAL}`);
  await expect(panel.locator(`[data-kontrol="pending"]`)).toContainText("Kontrol bekliyor");
  await expect(panel.locator(`[data-kontrol="pending"]`)).toContainText("Fatura A-2026-1");
  const adminTab = panel.waitForEvent("popup");
  await panel.getByRole("button", { name: "Faturayı aç" }).click();
  await (await adminTab).waitForURL((url) => url.pathname === address);
  await admin.close();

  // Merkez servis (Fatura Kontrol) acar; bu makinede ustlendigi talebi olmayan
  // yetkili servis acamaz (K-133; talebi ustlenince acmasi: servis-talebi.spec.ts).
  for (const [role, status] of [["Merkez Servis", 200], ["Yetkili Servis", 404]] as const) {
    const service = await newVisitor(browser);
    const servicePage = await service.newPage();
    const account = serviceAccount(role);
    await servicePage.goto("/teknik-servis/giris");
    await field(servicePage, "Kullanıcı adı").fill(account.username);
    await field(servicePage, "Şifre").fill(account.password);
    await servicePage.getByRole("button", { name: "Giriş Yap" }).click();
    await expect(servicePage).toHaveURL(/\/teknik-servis$/);
    expect((await servicePage.request.get(address)).status()).toBe(status);
    // Oturum kapatilir: teknik-servis.spec.ts hesapta tek oturum bekler.
    await servicePage.getByRole("button", { name: "Çıkış" }).click();
    await expect(servicePage).toHaveURL(/\/teknik-servis\/giris$/);
    await service.close();
  }
});

test("Zenweld'in doğrudan sattığı makine: fatura istenmez; başkasının siparişindeki makine kaydedilmez; kayıt onaylı; satış kaydında alıcı bilgisi gelmez", async ({ page }) => {
  const lookup = await (await page.request.get(`/api/formlar/seri?no=${DIRECT_SERIAL.toLowerCase()}`)).json();
  expect(lookup.serial).toMatchObject({ direct: true, productId: PLAIN_EQUIPMENT.id });
  expect(Object.keys(lookup.serial).sort()).toEqual(["categorySlug", "direct", "productId", "productName", "saleDate"]);
  expect((await (await page.request.get("/api/formlar/seri?no=YOK-123")).json()).serial).toBeNull();

  await memberLogin(page);
  await page.goto("/garanti/kayit");
  const main = page.locator("main");
  // Kurumsal uyenin siparisindeki makine: bireysel uyenin e-postasiyla kaydedilmez.
  await field(main, "Seri Numarası").fill(OTHERS_SERIAL);
  await expect(main.locator("[data-seri-sonuc]")).toHaveAttribute("data-seri-sonuc", "dogrudan");
  await fillOwner(page);
  await page.getByRole("button", { name: "Garanti Kaydı Oluştur" }).click();
  await expect(main).toContainText("Bu makine sitemizden başka bir e-posta adresiyle satın alınmış.");
  expect(await sql("SELECT id FROM warranties WHERE serial_number = $1", [OTHERS_SERIAL])).toEqual([]);

  await page.goto("/garanti/kayit");
  await field(main, "Seri Numarası").fill(DIRECT_SERIAL);
  await expect(main.locator("[data-seri-sonuc]")).toHaveAttribute("data-seri-sonuc", "dogrudan");
  await expect(main.locator("[data-fatura]")).toHaveCount(0);
  await fillOwner(page);
  await page.getByRole("button", { name: "Garanti Kaydı Oluştur" }).click();
  await expect(main.locator("[data-garanti-sonuc]")).toContainText("Garantiniz");
  await expect(main.locator("[data-garanti-sonuc]")).not.toContainText("kontrol edilecek");
  expect(await sql("SELECT check_status, proof, seller_tax_number, invoice_file_key FROM warranties WHERE serial_number = $1", [DIRECT_SERIAL])).toEqual([
    { check_status: "approved", proof: "sap", seller_tax_number: "", invoice_file_key: null },
  ]);
});

test("üye olmadan kaydedilen garanti, sonradan aynı e-postayla açılan hesabın Garantilerim'inde görünür; başka üye görmez (kod incelemesi 8b)", async ({ page, browser }) => {
  const stamp = Date.now();
  const email = `sonra-uye-${stamp}@ornek.com`;
  // Uye olmayan musterinin kaydi (formdan kayit yukaridaki testlerde); e-posta
  // buyuk harfle yazilmis: uyeyle eslesme buyuk/kucuk harfe bakmaz.
  const [product] = await sql<{ id: string; name: string; category_id: string }>("SELECT id, name, category_id FROM products WHERE active ORDER BY id LIMIT 1");
  await sql(
    `INSERT INTO warranties (id, serial_number, category_id, product_id, product_name, owner_name, email, phone, city, postal_code, address,
                             seller_tax_number, registered_at, expires_at, proof, check_status)
     VALUES ($1, $2, $3, $4, $5, 'Deneme Müşteri', $6, '05551112233', 'Ankara', '06370', 'Deneme Mah.', '1234567890', now(), '2028-12-31', 'invoice', 'approved')`,
    [`w-sonra-uye-${stamp}`, LATER_SERIAL, product.category_id, product.id, product.name, email.toUpperCase()],
  );

  // Ayni e-postayla yeni uyelik: e-posta dogrulanana kadar kayit gorunmez
  // (baskasinin e-postasiyla acilan hesap goremesin; K-184); dogrulaninca
  // Hesabim › Garantilerim'de.
  await registerMember(page.request, email, "uzun-sifre-1");
  await page.goto("/hesabim/garantilerim");
  await expect(page.locator("main")).toContainText(tr.auth.verify.warrantiesLocked);
  await expect(page.locator(`[data-garanti="${LATER_SERIAL}"]`)).toHaveCount(0);
  await markEmailVerified(email);
  await page.reload();
  await expect(page.locator(`[data-garanti="${LATER_SERIAL}"]`)).toBeVisible();

  // Baska e-postayla acilan uye gormez: listesi bos.
  const other = await newVisitor(browser);
  const otherPage = await other.newPage();
  await registerMember(otherPage.request, `baska-uye-${stamp}@ornek.com`, "uzun-sifre-1");
  await markEmailVerified(`baska-uye-${stamp}@ornek.com`);
  await otherPage.goto("/hesabim/garantilerim");
  await expect(otherPage.getByText("Kayıtlı garanti bulunamadı.")).toBeVisible();
  await expect(otherPage.locator(`[data-garanti="${LATER_SERIAL}"]`)).toHaveCount(0);
  await other.close();
});
