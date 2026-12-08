import { turkeyDateKey } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { field, serviceAccount } from "../e2e/yardimci";
import { closeDatabase, expect, panelLogin, refreshSite, registerMember, serviceLogin, sql, test } from "./yardimci";

/**
 * SERVIS TALEBI AKISI VERITABANINDA (teknik servis modulu 3. asama;
 * KARARLAR K-134, K-143)
 *
 * Uye seri numarasiyla talep acar; garanti kaydi olmayan makinede fatura
 * ekler (garanti kaydi da acilir). Talep en yakin servis noktasina
 * (Ankara → Ostim) atanir, servise "yeni talebiniz var" e-postasi gider.
 * Yonetici talebi baska noktaya atar; Fatura Kontrol'de talebi olan makine
 * once. Yetkili servis ustlenir (musteri bilgisi ve fatura ancak o zaman gelir),
 * durumu ilerletir, merkeze devreder; merkez ustlenip tamamlar ve elden
 * kayit acar. Uye olmayan durum sorgusu talep no + son 4 haneyle; yanlis
 * deneme sinirli. Servis oturumlari test sonunda kapatilir (teknik-servis
 * testi oturum sayar). (Demo modundaki hali: tests/e2e/servis-talebi.spec.ts.)
 */
// Sonraki testler oncekilerin olusturdugu kayitlari kullanir: biri dusunce
// kalanlar atlanir (ayri ayri calistirilamazlar).
test.describe.configure({ mode: "serial" });

const ostim = serviceAccount("Yetkili Servis");
const center = serviceAccount("Merkez Servis");
const stamp = Date.now();
const email = `servis-uye-${stamp}@ornek.com`;
const PASSWORD = "uzun-sifre-1";
const GSM = "05329998877";
const PHONE = "0312 444 56 78";
const SERIAL = "ZW-2026-900006";
const PDF = Buffer.from("%PDF-1.4\n%%EOF\n");
let code = "";

test.afterAll(async () => {
  // Yarida kalan testin servis oturumu sonraki testi (oturum sayar) bozmasin.
  await sql("DELETE FROM service_sessions WHERE account_id IN (SELECT id FROM service_accounts WHERE username IN ($1, $2))", [ostim.username, center.username]);
  await closeDatabase();
});

const row = async () =>
  (
    await sql<{ status: string; service_dealer_id: string | null; service_center: boolean }>(
      "SELECT status, service_dealer_id, service_center FROM service_requests WHERE code = $1",
      [code],
    )
  )[0];

test("üye: seri numarası satıştan modeli getirir; faturayla garanti kaydı açılır; talep en yakın noktaya atanır, servise e-posta gider", async ({ page, problems }) => {
  await registerMember(page.request, email, PASSWORD);
  await page.goto("/servis-talebi");
  const form = page.locator("main form");
  const input = (label: string) => field(form, label);
  await input(tr.service.serial).fill(SERIAL.toLowerCase());
  const lookup = form.locator("[data-servis-seri]");
  await expect(lookup).toHaveAttribute("data-servis-seri", "none");
  await expect(lookup).toContainText("Makineniz kayıtlarımızda: ForceArc 200 MMA");
  await expect(input(tr.service.model)).toHaveCount(0);
  await lookup.getByLabel(tr.service.addInvoice).check();
  const invoice = form.locator("[data-servis-fatura]");
  await field(invoice, tr.service.postalCode).fill("06690");
  await field(invoice, tr.warranty.invoiceNo).fill(`A-${stamp}`);
  await field(invoice, tr.warranty.invoiceDate).fill(turkeyDateKey(new Date()));
  await field(invoice, tr.warranty.sellerTaxNumber).fill("3900000015");
  await invoice.locator('input[type="file"]').setInputFiles({ name: "fatura.pdf", mimeType: "application/pdf", buffer: PDF });

  await form.getByLabel(tr.service.reasons.onarim, { exact: true }).check();
  await input(tr.service.complaint).fill(`Ark oluşmuyor ${stamp}`);
  await input(tr.service.address).fill("Kızılay Cad. No:5");
  await input(tr.service.city).selectOption("Ankara");
  await input(tr.service.district).fill("Çankaya");
  await input(tr.service.phone).fill(PHONE);
  await input(tr.service.contactGsm).fill(GSM);
  await form.getByRole("checkbox", { name: new RegExp(tr.service.consentLink) }).check();
  await form.getByRole("button", { name: tr.service.submit }).click();
  await expect(page.getByText(tr.service.successAssigned)).toBeVisible();
  code = (await page.locator("main").innerText()).match(/SRV-\d{4}-\d+/)![0];

  expect(await sql("SELECT status, service_dealer_id, serial_number, origin, product_id FROM service_requests WHERE code = $1", [code])).toEqual([
    { status: "assigned", service_dealer_id: "d-ostim-kaynak", serial_number: SERIAL, origin: "site", product_id: "p-forcearc-200-mma" },
  ]);
  expect(
    await sql("SELECT e.actor, e.action, e.status FROM service_request_events e JOIN service_requests r ON r.id = e.request_id WHERE r.code = $1 ORDER BY e.id", [code]),
  ).toEqual([
    { actor: "Müşteri", action: "created", status: "received" },
    { actor: "Sistem", action: "assigned", status: "assigned" },
  ]);
  expect(await sql("SELECT proof, check_status, owner_name FROM warranties WHERE serial_number = $1", [SERIAL])).toEqual([
    { proof: "invoice", check_status: "pending", owner_name: "Deneme Üye" },
  ]);
  // Talepte acilan garanti kaydi icin Zenweld'e garanti bildirimi de gider (kod incelemesi 6.5).
  await expect
    .poll(async () => (await sql<{ n: number }>("SELECT count(*)::int AS n FROM email_log l JOIN warranties w ON w.id = l.entity_id WHERE l.type = 'garanti' AND w.serial_number = $1", [SERIAL]))[0].n)
    .toBe(1);
  // Servise "yeni talebiniz var": musterinin kisisel bilgileri yok.
  const [account] = await sql<{ email: string }>("SELECT email FROM service_accounts WHERE username = $1", [ostim.username]);
  await expect
    .poll(async () => (await sql<{ recipients: string[]; body: string }>("SELECT recipients, body FROM email_log WHERE subject = $1", [`Yeni servis talebi — ${code} — Çankaya / Ankara`]))[0])
    .toMatchObject({ recipients: [account.email] });
  const [notice] = await sql<{ body: string }>("SELECT body FROM email_log WHERE subject = $1", [`Yeni servis talebi — ${code} — Çankaya / Ankara`]);
  for (const personal of [GSM, email, "Kızılay Cad."]) expect(notice.body).not.toContain(personal);

  await page.getByRole("link", { name: tr.account.myServiceRequests }).click();
  const card = page.locator("[data-servis-talebi]", { hasText: code });
  await expect(card.locator("[data-talep-durumu]")).toHaveText("Servise atandı");
  await expect(card.locator("[data-servisiniz]")).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("yönetici: Fatura Kontrol'de talebi olan makine önce; Servis Kayıtları'nda başka noktaya atama ve iç not, değişiklik kaydı", async ({ page, problems }) => {
  await panelLogin(page);
  await page.goto("/yonetim/fatura-kontrol");
  const first = page.locator("tr[data-fatura-kayit]").first();
  await expect(first).toHaveAttribute("data-fatura-kayit", SERIAL);
  await expect(first.locator("[data-servis-talebi-var]")).toBeVisible();

  await page.goto("/yonetim/servis-talepleri");
  const line = page.locator(`tr[data-servis-kaydi="${code}"]`);
  await expect(line).toContainText("Ostim Kaynak Ekipmanları");
  await line.click();
  const detail = page.locator(`[data-servis-detay="${code}"]`);
  await expect(detail.locator("[data-garanti-durumu]")).toHaveAttribute("data-garanti-durumu", "checking");
  await detail.getByLabel("Servis noktası").selectOption("d-ege-kaynak");
  await detail.getByRole("button", { name: "Bu noktaya ata" }).click();
  await expect(page.getByText("Ege Kaynak Sanayi noktasına atandı.")).toBeVisible();
  expect(await row()).toEqual({ status: "assigned", service_dealer_id: "d-ege-kaynak", service_center: false });
  // Atamadan sonra talep sunucudan yenilenince panel yeniden kurulur ve secim
  // o anki noktaya doner; ikinci secim yenileme geldikten sonra yapilir.
  await expect(page.locator(`[data-servis-detay="${code}"] [data-servis-atama]`)).toContainText("Şu anda: Ege Kaynak Sanayi");
  await page.locator(`[data-servis-detay="${code}"]`).getByLabel("Servis noktası").selectOption("d-ostim-kaynak");
  await page.locator(`[data-servis-detay="${code}"]`).getByRole("button", { name: "Bu noktaya ata" }).click();
  await expect(page.getByText("Ostim Kaynak Ekipmanları noktasına atandı.")).toBeVisible();
  // Ikinci atamadan sonra da panel yenilenip yeniden kurulur; iç not ondan sonra
  // yazilir (yoksa yenileme yazilan notu siler). Gecmisteki "Yonetici ·" ilk
  // atamadan beri var, yenilemeyi beklemez.
  await expect(page.locator(`[data-servis-detay="${code}"] [data-servis-atama]`)).toContainText("Şu anda: Ostim Kaynak Ekipmanları");
  await expect(page.locator(`[data-servis-detay="${code}"] [data-talep-gecmisi]`)).toContainText("Yönetici ·");
  const [entry] = await sql<{ actor_name: string; changes: Record<string, unknown> }>(
    "SELECT actor_name, changes FROM audit_log WHERE entity_type = 'service_requests' AND entity_label = $1 ORDER BY id DESC LIMIT 1",
    [code],
  );
  expect(entry.changes).toMatchObject({ serviceDealerId: ["d-ege-kaynak", "d-ostim-kaynak"] });

  await page.locator(`[data-servis-detay="${code}"]`).getByPlaceholder("İç not (yalnızca panelde görünür)").fill(`Aranacak ${stamp}`);
  await page.locator(`[data-servis-detay="${code}"]`).getByRole("button", { name: "İç notu kaydet" }).click();
  await expect(page.getByText("İç not kaydedildi.")).toBeVisible();
  expect(await sql("SELECT admin_note FROM service_requests WHERE code = $1", [code])).toEqual([{ admin_note: `Aranacak ${stamp}` }]);
  expect(problems).toEqual([]);
});

test("yetkili servis: müşteri bilgisi üstlenmeden sunucudan gelmez; ret nedensiz olmaz; üstlenir, durum, merkeze devir", async ({ page, problems }) => {
  await serviceLogin(page, ostim);
  await page.goto("/teknik-servis/talepler");
  await page.locator(`[data-servis-talebi="${code}"] a`).click();
  const detail = page.locator(`[data-servis-talep-detayi="${code}"]`);
  await expect(detail.locator("[data-musteri-gizli]")).toBeVisible();
  // Sayfanin kaynaginda (sunucunun gonderdigi veri) musterinin bilgisi ve ic not yok.
  const html = await page.content();
  for (const secret of [email, GSM, "Kızılay Cad.", `Aranacak ${stamp}`]) expect(html).not.toContain(secret);
  // Makinenin faturasi da ustlenmeden gelmez ve acilmaz (K-134).
  const [{ id: warrantyId }] = await sql<{ id: string }>("SELECT id FROM warranties WHERE serial_number = $1", [SERIAL]);
  const invoice = () => page.request.get(`/api/garanti/fatura/${warrantyId}`);
  await expect(detail.getByRole("button", { name: "Faturayı aç" })).toHaveCount(0);
  expect((await invoice()).status()).toBe(404);

  await page.getByRole("button", { name: "Reddet" }).click();
  await expect(detail).toContainText("Reddetme nedenini yazın.");
  await page.getByRole("button", { name: "Üstlen" }).click();
  await expect(detail.locator("[data-musteri-bilgisi]")).toContainText(email);
  expect(await row()).toMatchObject({ status: "accepted" });
  const [accepted] = await sql<{ actor: string }>(
    "SELECT e.actor FROM service_request_events e JOIN service_requests r ON r.id = e.request_id WHERE r.code = $1 AND e.action = 'accepted'",
    [code],
  );
  expect(accepted.actor).toBe("Ostim Kaynak Ekipmanları · Hakan Aydın");
  await expect(detail.getByRole("button", { name: "Faturayı aç" })).toBeVisible();
  expect((await invoice()).status()).toBe(200);

  await page.getByRole("button", { name: "İnceleniyor" }).click();
  await expect(detail.locator("[data-talep-durumu]").first()).toHaveText("İnceleniyor");
  await page.getByLabel("Not (reddetme, iptal ya da devir nedeni)").fill("Ana kart değişecek");
  await page.getByRole("button", { name: "Merkez servise devret" }).click();
  await expect.poll(row).toEqual({ status: "assigned", service_dealer_id: null, service_center: true });
  // Devredilen talebin faturasini devreden servis artik acamaz.
  expect((await invoice()).status()).toBe(404);
  const [centerAccount] = await sql<{ email: string }>("SELECT email FROM service_accounts WHERE username = $1", [center.username]);
  await expect
    .poll(async () => (await sql<{ recipients: string[] }>("SELECT recipients FROM email_log WHERE subject LIKE $1 ORDER BY id DESC LIMIT 1", [`Yeni servis talebi — ${code}%`]))[0])
    .toEqual({ recipients: [centerAccount.email] });
  await page.getByRole("button", { name: "Çıkış" }).click();
  await expect(page).toHaveURL(/\/teknik-servis\/giris$/);
  expect(problems).toEqual([]);
});

test("merkez servis: devredilen talebi üstlenir ve tamamlar; elden gelen makine için kayıt açar", async ({ page, problems }) => {
  await serviceLogin(page, center);
  await page.goto("/teknik-servis/talepler");
  await page.locator(`[data-servis-talebi="${code}"] a`).click();
  const detail = page.locator(`[data-servis-talep-detayi="${code}"]`);
  await expect(detail.locator("[data-talep-gecmisi]")).toContainText("Ana kart değişecek");
  await expect(page.getByRole("button", { name: "Merkez servise devret" })).toHaveCount(0);
  // Merkez servis faturayi her talepte acar (Fatura Kontrol).
  await expect(detail.getByRole("button", { name: "Faturayı aç" })).toBeVisible();
  await page.getByRole("button", { name: "Üstlen" }).click();
  await expect(detail.locator("[data-musteri-bilgisi]")).toContainText(email);
  await page.getByRole("button", { name: "Tamamlandı" }).click();
  await expect.poll(row).toEqual({ status: "done", service_dealer_id: null, service_center: true });

  await page.goto("/teknik-servis/talepler/yeni");
  const form = page.locator("[data-elden-kayit]");
  await field(form, "Seri Numarası").fill(`E2E-ELDEN-${stamp}`);
  await form.getByRole("combobox", { name: /^Makine Türü/ }).selectOption({ index: 1 });
  await form.getByRole("combobox", { name: /^Model/ }).selectOption({ index: 1 });
  await field(form, "Şikayet").fill("Tetik çalışmıyor");
  for (const [label, value] of [
    ["Firma / Şahıs Adı", "Elden Firma"],
    ["Yetkili Kişi", "Elden Kişi"],
    ["Yetkili Kişi GSM", "0532 000 00 00"],
    ["Telefon", "0212 000 00 00"],
    ["E-posta", `elden-${stamp}@ornek.com`],
    ["Adres", "İkitelli"],
    ["İlçe", "Başakşehir"],
  ]) {
    await field(form, label).fill(value);
  }
  await form.getByRole("combobox", { name: /^İl/ }).selectOption("İstanbul");
  await form.getByRole("button", { name: "Kaydı aç" }).click();
  await expect(page).toHaveURL(/\/teknik-servis\/talepler\/srv-/);
  expect(await sql("SELECT status, service_center, origin, serial_number FROM service_requests WHERE email = $1", [`elden-${stamp}@ornek.com`])).toEqual([
    { status: "accepted", service_center: true, origin: "service", serial_number: `E2E-ELDEN-${stamp}` },
  ]);
  await page.getByRole("button", { name: "Çıkış" }).click();
  await expect(page).toHaveURL(/\/teknik-servis\/giris$/);
  expect(problems).toEqual([]);
});

test("müşteri: durum sorgusu talep no ve son 4 haneyle; servis bilgisi; iç not ve kayıt gelmez; yanlış deneme sınırı", async ({ page, request, problems }) => {
  await page.goto("/servis-talebi/durum");
  const query = page.locator("[data-servis-durum-formu]");
  await field(query, tr.service.statusCode).fill(code.toLowerCase());
  await field(query, tr.service.statusPhone).fill("0000");
  await query.getByRole("button", { name: tr.service.statusSubmit }).click();
  await expect(page.getByText(tr.service.statusNotFound)).toBeVisible();
  await field(query, tr.service.statusPhone).fill(GSM.slice(-4));
  await query.getByRole("button", { name: tr.service.statusSubmit }).click();
  const card = page.locator(`[data-servis-talebi="${code}"]`);
  await expect(card.locator("[data-talep-durumu]")).toHaveText("Tamamlandı");
  await expect(card.locator("[data-servisiniz]")).toContainText("Zenweld Merkez Servis");

  // Telefon alaninin son 4 hanesiyle de bulunur.
  const answer = await request.get(`/api/formlar/servis-durum?kod=${code}&tel=5678`);
  expect(answer.status()).toBe(200);
  const text = await answer.text();
  for (const secret of ["adminNote", "events", "Ana kart değişecek", email, "Aranacak"]) expect(text).not.toContain(secret);

  // Yanlis denemeler: ayni talebe 10'dan sonra 15 dakika kapanir (dogru
  // bilgiyle de); her istekte baska adres yazmak sayaci asmaz. Adres
  // X-Forwarded-For'un sondan degeridir (onde sunucu yok, Next yazilani korur).
  const from = (ip: string) => ({ headers: { "x-forwarded-for": `1.2.3.4, ${ip}` } });
  let status = 0;
  for (let i = 0; i < 12 && status !== 429; i++) status = (await request.get(`/api/formlar/servis-durum?kod=${code}&tel=9999`, from(`198.51.100.${i + 1}`))).status();
  expect(status).toBe(429);
  const blocked = await request.get(`/api/formlar/servis-durum?kod=${code}&tel=${GSM.slice(-4)}`, from("198.51.100.200"));
  expect([blocked.status(), (await blocked.json()).error]).toEqual([429, "Çok fazla deneme yapıldı. 15 dakika sonra tekrar deneyin."]);
  // Ayni adresten baska talebin sorgusu acik (adres sayaci dolmadi).
  expect((await request.get(`/api/formlar/servis-durum?kod=SRV-2026-9999&tel=0000`, from("198.51.100.200"))).status()).toBe(404);
  // Adresi okunamayan istekler (gecersiz deger) tek sayacta toplanmaz:
  // baska taleplere 10 yanlistan sonra da sorgu acik.
  const unknown = from("bozuk");
  for (let i = 0; i < 10; i++) expect((await request.get(`/api/formlar/servis-durum?kod=SRV-2026-98${String(i).padStart(2, "0")}&tel=0000`, unknown)).status()).toBe(404);
  expect((await request.get(`/api/formlar/servis-durum?kod=SRV-2026-9999&tel=0000`, unknown)).status()).toBe(404);
  expect(problems).toEqual([]);
});

test("Satıştan kalktı (K-169): yayında olmayan ama işaretli makine servis talebinde seçilir; taslak seçilmez", async ({ page, request, problems }) => {
  const products = await sql<{ id: string; name: string; slug: string }>(
    `SELECT p.id, p.name, c.slug FROM products p
      JOIN categories c ON c.id = p.category_id JOIN category_groups g ON g.id = c.group_id
      WHERE p.active AND g.section = 'ekipmanlar'
        AND c.id IN (SELECT category_id FROM products WHERE active GROUP BY category_id HAVING count(*) >= 2)
      ORDER BY c.slug, p.name LIMIT 2`,
  );
  const [kept, draft] = products;
  try {
    await sql("UPDATE products SET active = false, discontinued = true WHERE id = $1", [kept.id]);
    await sql("UPDATE products SET active = false WHERE id = $1", [draft.id]);
    await refreshSite(request);
    await page.goto("/servis-talebi");
    const form = page.locator("main form");
    await field(form, tr.service.serial).fill("YOK-169169");
    await field(form, tr.service.machine).selectOption(kept.slug);
    const models = await field(form, tr.service.model).locator("option").allTextContents();
    expect(models).toContain(kept.name);
    expect(models).not.toContain(draft.name);
    // Taslagin adi sayfa verisinde de yok.
    const html = await (await request.get("/servis-talebi")).text();
    expect(html).toContain(`\\"name\\":\\"${kept.name}\\"`);
    expect(html).not.toContain(`\\"name\\":\\"${draft.name}\\"`);
  } finally {
    await sql("UPDATE products SET active = true, discontinued = false WHERE id = ANY($1)", [[kept.id, draft.id]]);
    await refreshSite(request);
  }
  expect(problems).toEqual([]);
});
