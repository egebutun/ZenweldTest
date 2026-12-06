import type { Page } from "@playwright/test";
import { tr } from "@zenweld/i18n";
import { PROVINCE_NAMES, SERVICE_FLOW_ERRORS, isOpenRequest, isUnanswered, turkeyDateKey } from "@zenweld/data";
import { SESSION, changeDb, expect, field, readDb, serviceAccount, test } from "./yardimci";

/**
 * SERVIS TALEBI AKISI (demo modu; teknik servis modulu 3. asama; KARARLAR
 * K-134, K-143)
 *
 * Form: seri numarasi zorunlu; satis kaydindaki makinenin modeli oradan
 * gelir, garanti durumu gorunur, garanti kaydi yoksa fatura eklenebilir
 * (garanti kaydi da acilir). Talep en yakin servis noktasina kendiliginden
 * atanir. Servis panelinde ustlenme, ret, durum, merkez servise devir;
 * musteri bilgisi ustlenince gorunur. Musteri talebini Hesabim'den ya da
 * talep no + telefonun son 4 hanesiyle izler; servis bilgisi servis
 * ustlenince gorunur. Panel: atama, durum, ic not, 24 saat uyarisi.
 * Veritabani modundaki hali: tests/e2e-db/servis-talebi.spec.ts.
 */

const stamp = Date.now();
const PDF = Buffer.from("%PDF-1.4\n%%EOF\n");
const today = () => turkeyDateKey(new Date());
const input = (page: Page, label: string) => field(page.locator("main form"), label);

async function signInService(page: Page, role: "Merkez Servis" | "Yetkili Servis") {
  const { username, password } = serviceAccount(role);
  await page.goto("/teknik-servis/giris");
  await field(page, "Kullanıcı adı").fill(username);
  await field(page, "Şifre").fill(password);
  await page.getByRole("button", { name: "Giriş Yap" }).click();
  await expect(page).toHaveURL(/\/teknik-servis\/?$/);
}

/** Talebin ortak alanlari (makine ve seri numarasi haric). */
async function fillRequest(page: Page, values: { city: string; district: string; phone?: string }) {
  const form = page.locator("main form");
  await form.getByLabel(tr.service.reasons.onarim, { exact: true }).check();
  await input(page, tr.service.complaint).fill(`Ark kesiliyor ${stamp}`);
  await input(page, tr.service.companyName).fill("Deneme Metal");
  await input(page, tr.service.address).fill("Deneme sk. 1");
  await input(page, tr.service.city).selectOption(values.city);
  await input(page, tr.service.district).fill(values.district);
  await input(page, tr.service.email).fill(`servis-${stamp}@ornek.com`);
  await input(page, tr.service.phone).fill(values.phone ?? "0312 555 12 34");
  await input(page, tr.service.contactName).fill("Deneme Kişi");
  await input(page, tr.service.contactGsm).fill("0532 555 00 00");
  await form.getByRole("checkbox", { name: new RegExp(tr.service.consentLink) }).check();
}

const codeOn = async (page: Page) => (await page.locator("main").innerText()).match(/SRV-\d{4}-\d+/)![0];

test.describe("üye", () => {
  test.use({ storageState: SESSION.member });

  test("seri numarası satıştan modeli getirir; faturayla garanti kaydı açılır; talep en yakın noktaya atanır; Hesabım'da servis üstlenince görünür", async ({ page, problems }) => {
    await page.goto("/servis-talebi");
    const main = page.locator("main");
    await expect(input(page, tr.service.city).locator("option")).toHaveCount(PROVINCE_NAMES.length + 1);
    await expect(input(page, tr.service.city)).toHaveValue("İstanbul");
    await expect(main.getByText(tr.service.sharingNotice)).toBeVisible();

    // Seri numarasiz talep alinmaz.
    await page.getByRole("button", { name: tr.service.submit }).click();
    await expect(main).toContainText(tr.service.serialRequired);

    await input(page, tr.service.serial).fill("zw-2026-900001");
    const lookup = main.locator("[data-servis-seri]");
    await expect(lookup).toHaveAttribute("data-servis-seri", "none");
    await expect(lookup).toContainText("Makineniz kayıtlarımızda: Ultimate 250 MTC");
    await expect(input(page, tr.service.model)).toHaveCount(0);
    await lookup.getByLabel(tr.service.addInvoice).check();
    const invoice = main.locator("[data-servis-fatura]");
    await field(invoice, tr.service.postalCode).fill("34840");
    await field(invoice, tr.warranty.invoiceNo).fill("A-2026-9");
    await field(invoice, tr.warranty.invoiceDate).fill(today());
    await field(invoice, tr.warranty.sellerTaxNumber).fill("3900000015");
    await invoice.locator('input[type="file"]').setInputFiles({ name: "fatura.pdf", mimeType: "application/pdf", buffer: PDF });

    await fillRequest(page, { city: "İstanbul", district: "Maltepe" });
    // Talepte acilan garanti kaydi icin Zenweld'e garanti bildirimi de gider (kod incelemesi 6.5).
    const warrantyNotice = page.waitForRequest((r) => r.url().endsWith("/api/bildirim") && r.postDataJSON()?.type === "garanti");
    await page.getByRole("button", { name: tr.service.submit }).click();
    await expect(main.getByText(tr.service.successAssigned)).toBeVisible();
    const code = await codeOn(page);
    expect((await warrantyNotice).postDataJSON().data).toMatchObject({ serialNumber: "ZW-2026-900001", ownerName: "Deneme Kişi" });

    const db = await readDb(page);
    expect(db.warranties.find((w) => w.serialNumber === "ZW-2026-900001")).toMatchObject({ proof: "invoice", check: "pending", ownerName: "Deneme Kişi" });
    // Istanbul'daki talep Istanbul'daki merkez servise atanir.
    expect(db.serviceRequests.find((r) => r.code === code)).toMatchObject({ status: "assigned", serviceCenter: true, serialNumber: "ZW-2026-900001", productId: "p-ultimate-250-mtc", origin: "site" });
    // Merkez servise "yeni talebiniz var": demo modunda yazismalara "Gönderilmedi" (veritabani modundaki gibi; kod incelemesi 6.8).
    const centerEmails = db.serviceAccounts.filter((a) => a.kind === "center" && a.status === "active").map((a) => a.email);
    const assignedMails = (db.emailMessages ?? []).filter((m) => m.subject === `Yeni servis talebi — ${code} — Maltepe / İstanbul`);
    expect(assignedMails.map((m) => m.to[0]).sort()).toEqual([...new Set(centerEmails)].sort());
    expect(assignedMails.every((m) => m.status === "skipped" && m.entityId === db.serviceRequests.find((r) => r.code === code)?.id)).toBe(true);
    expect(assignedMails[0]?.body).not.toContain("Deneme Kişi");

    await page.getByRole("link", { name: tr.account.myServiceRequests }).click();
    await expect(page).toHaveURL(/\/hesabim\/servis-taleplerim$/);
    const card = page.locator("[data-servis-talebi]", { hasText: code });
    await expect(card.locator("[data-talep-durumu]")).toHaveText("Servise atandı");
    await expect(card).toContainText("ZW-2026-900001");
    await expect(card.locator("[data-servisiniz]")).toHaveCount(0);
    // Ornek veride servisin ustlendigi talep: servisin adi ve telefonu gorunur.
    const accepted = page.locator("[data-servis-talebi]", { has: page.locator('[data-talep-durumu="accepted"]') }).first();
    await expect(accepted.locator("[data-servisiniz]")).toContainText("Zenweld Merkez Servis");
    await expect(page.locator("main")).not.toContainText("example.com");
    expect(problems).toEqual([]);
  });

  test("sitede satılan makine: garanti kaydı yalnızca siparişteki e-postayla açılır; uyuşmazsa talep de gönderilmez (K-152)", async ({ page, problems }) => {
    await page.goto("/servis-talebi");
    const main = page.locator("main");
    // 900008 bireysel uyenin siparisinde (SIP-2026-00001; bireysel@demo.com).
    await input(page, tr.service.serial).fill("ZW-2026-900008");
    const lookup = main.locator("[data-servis-seri]");
    await expect(lookup).toHaveAttribute("data-servis-seri", "none");
    await lookup.getByLabel(tr.service.addInvoice).check();
    const invoice = main.locator("[data-servis-fatura]");
    await field(invoice, tr.service.postalCode).fill("34840");
    await expect(invoice.getByLabel(tr.warranty.invoiceNo)).toHaveCount(0);

    await fillRequest(page, { city: "İstanbul", district: "Maltepe" });
    await page.getByRole("button", { name: tr.service.submit }).click();
    await expect(main).toContainText(tr.warranty.orderEmailMismatch);
    let db = await readDb(page);
    expect(db.warranties.some((w) => w.serialNumber === "ZW-2026-900008")).toBe(false);
    expect(db.serviceRequests.some((r) => r.serialNumber === "ZW-2026-900008")).toBe(false);

    await input(page, tr.service.email).fill("BIREYSEL@demo.com");
    await page.getByRole("button", { name: tr.service.submit }).click();
    await expect(main.getByText(tr.service.successAssigned)).toBeVisible();
    db = await readDb(page);
    expect(db.warranties.find((w) => w.serialNumber === "ZW-2026-900008")).toMatchObject({ proof: "sap", check: "approved", email: "bireysel@demo.com" });
    expect(problems).toEqual([]);
  });
});

test.describe("aynı makinede açık talep (K-159)", () => {
  test.use({ storageState: SESSION.member });

  test("açık talebi olan makineye site formundan talep açılmaz; garanti kaydı da açılmaz", async ({ page, problems }) => {
    await page.goto("/servis-talebi");
    const before = await readDb(page);
    // Satis kaydindaki makine (model oradan gelir) ve acik talebi var.
    const open = before.serviceRequests.find((r) => isOpenRequest(r) && r.serialNumber && before.machineSerials.some((m) => m.serialNumber === r.serialNumber && m.productId))!;
    const main = page.locator("main");
    await input(page, tr.service.serial).fill(open.serialNumber!.toLowerCase());
    await expect(main.locator("[data-servis-seri]")).toBeVisible();
    await fillRequest(page, { city: "İstanbul", district: "Maltepe" });
    await page.getByRole("button", { name: tr.service.submit }).click();
    await expect(main).toContainText(tr.service.openRequest);
    const after = await readDb(page);
    expect(after.serviceRequests.length).toBe(before.serviceRequests.length);
    expect(after.warranties.length).toBe(before.warranties.length);
    expect(problems).toEqual([]);
  });
});

test.describe("servis", () => {
  test.use({ storageState: SESSION.service });

  test("yetkili servis üstlenir (müşteri bilgisi sonra görünür), durumu ilerletir, merkeze devreder; müşteri talep no ve telefonla sorgular", async ({ page, problems }) => {
    // Uye olmayan musteri Ankara'dan talep acar: en yakin nokta Ostim.
    await page.goto("/servis-talebi");
    const main = page.locator("main");
    await input(page, tr.service.serial).fill(`ZW-E2E-${stamp}`);
    await expect(main.locator("[data-servis-seri]")).toHaveAttribute("data-servis-seri", "none");
    await input(page, tr.service.machine).selectOption({ index: 1 });
    await input(page, tr.service.model).selectOption({ index: 1 });
    await fillRequest(page, { city: "Ankara", district: "Çankaya" });
    await page.getByRole("button", { name: tr.service.submit }).click();
    await expect(main.getByRole("link", { name: tr.service.statusLink })).toBeVisible();
    const code = await codeOn(page);

    await page.goto("/teknik-servis/talepler");
    await expect(page.getByRole("tab", { name: /^Yeni \(bana atanan\)/ })).toHaveAttribute("aria-selected", "true");
    await page.locator(`[data-servis-talebi="${code}"] a`).click();
    const detail = page.locator(`[data-servis-talep-detayi="${code}"]`);
    await expect(detail.locator("[data-musteri-gizli]")).toBeVisible();
    await expect(detail).not.toContainText(`servis-${stamp}@ornek.com`);
    await expect(detail.locator("[data-garanti-durumu]")).toHaveAttribute("data-garanti-durumu", "none");

    await page.getByRole("button", { name: "Reddet" }).click();
    await expect(detail).toContainText("Reddetme nedenini yazın.");
    await page.getByRole("button", { name: "Üstlen" }).click();
    await expect(detail).toContainText("Talebi üstlendiniz.");
    await expect(detail.locator("[data-musteri-bilgisi]")).toContainText(`servis-${stamp}@ornek.com`);
    await page.getByRole("button", { name: "İnceleniyor" }).click();
    await expect(detail.locator("[data-talep-durumu]").first()).toHaveText("İnceleniyor");

    await page.getByRole("button", { name: "Merkez servise devret" }).click();
    await expect(detail).toContainText("Devir nedenini yazın");
    await page.getByLabel("Not (reddetme, iptal ya da devir nedeni)").fill("Ana kart değişecek");
    await page.getByRole("button", { name: "Merkez servise devret" }).click();
    await expect(page.getByText("Talep bulunamadı ya da size atanmamış.")).toBeVisible();

    // Merkez servis devredilen talebi kendi listesinde gorur ve ustlenir.
    await page.getByRole("button", { name: "Çıkış" }).click();
    await signInService(page, "Merkez Servis");
    await page.goto("/teknik-servis/talepler");
    await page.locator(`[data-servis-talebi="${code}"] a`).click();
    await expect(detail.locator("[data-talep-gecmisi]")).toContainText("Ana kart değişecek");
    await expect(page.getByRole("button", { name: "Merkez servise devret" })).toHaveCount(0);
    await page.getByRole("button", { name: "Üstlen" }).click();
    await expect(detail.locator("[data-musteri-bilgisi]")).toContainText("Deneme Metal");

    // Musterinin sorgusu: yanlis telefonda tek mesaj; dogrusunda durum, servis ve gecmis.
    await page.goto("/servis-talebi/durum");
    const query = page.locator("[data-servis-durum-formu]");
    await field(query, tr.service.statusCode).fill(code.toLowerCase());
    await field(query, tr.service.statusPhone).fill("9999");
    await query.getByRole("button", { name: tr.service.statusSubmit }).click();
    await expect(main).toContainText(tr.service.statusNotFound);
    await field(query, tr.service.statusPhone).fill("1234");
    await query.getByRole("button", { name: tr.service.statusSubmit }).click();
    const card = main.locator(`[data-servis-talebi="${code}"]`);
    await expect(card.locator("[data-talep-durumu]")).toHaveText("Servis üstlendi");
    await expect(card.locator("[data-servisiniz]")).toContainText("Zenweld Merkez Servis");
    await expect(card).toContainText("İnceleniyor");
    await expect(card).not.toContainText("Ana kart değişecek");
    await expect(card).not.toContainText("Ostim");
    expect(problems).toEqual([]);
  });

  test("elden gelen makine: kayıt servisin üstlendiği iş olarak açılır", async ({ page, problems }) => {
    await page.goto("/teknik-servis/talepler/yeni");
    const form = page.locator("[data-elden-kayit]");
    await field(form, "Seri Numarası").fill("zw-2026-900002");
    await expect(form).toContainText("Makine kayıtlarımızda: Ultimate 250 MTC");
    await field(form, "Şikayet").fill("Tetik çalışmıyor");
    for (const [label, value] of [
      ["Firma / Şahıs Adı", "Elden Firma"],
      ["Yetkili Kişi", "Elden Kişi"],
      ["Yetkili Kişi GSM", "0532 000 00 00"],
      ["Telefon", "0312 000 00 00"],
      ["E-posta", `elden-${stamp}@ornek.com`],
      ["Adres", "Ostim"],
      ["İlçe", "Yenimahalle"],
    ]) {
      await field(form, label).fill(value);
    }
    await form.getByRole("combobox", { name: /^İl/ }).selectOption("Ankara");
    await form.getByRole("button", { name: "Kaydı aç" }).click();
    await expect(page).toHaveURL(/\/teknik-servis\/talepler\/srv-/);
    const detail = page.locator("[data-servis-talep-detayi]");
    await expect(detail.locator("[data-talep-durumu]").first()).toHaveText("Servis üstlendi");
    await expect(detail.locator("[data-musteri-bilgisi]")).toContainText(`elden-${stamp}@ornek.com`);
    const saved = (await readDb(page)).serviceRequests.find((r) => r.email === `elden-${stamp}@ornek.com`);
    expect(saved).toMatchObject({ origin: "service", serviceDealerId: "d-ostim-kaynak", serialNumber: "ZW-2026-900002", status: "accepted" });

    // Ayni makine icin ikinci kayit acilmaz: is acikken (K-159).
    await page.goto("/teknik-servis/talepler/yeni");
    await field(form, "Seri Numarası").fill("ZW-2026-900002");
    await expect(form).toContainText("Makine kayıtlarımızda: Ultimate 250 MTC");
    await field(form, "Şikayet").fill("Yine arıza");
    for (const [label, value] of [
      ["Firma / Şahıs Adı", "Elden Firma"],
      ["Yetkili Kişi", "Elden Kişi"],
      ["Yetkili Kişi GSM", "0532 000 00 00"],
      ["Telefon", "0312 000 00 00"],
      ["E-posta", `elden2-${stamp}@ornek.com`],
      ["Adres", "Ostim"],
      ["İlçe", "Yenimahalle"],
    ]) {
      await field(form, label).fill(value);
    }
    await form.getByRole("combobox", { name: /^İl/ }).selectOption("Ankara");
    await form.getByRole("button", { name: "Kaydı aç" }).click();
    await expect(form).toContainText(SERVICE_FLOW_ERRORS.openRequest);
    expect((await readDb(page)).serviceRequests.filter((r) => r.serialNumber === "ZW-2026-900002")).toHaveLength(1);
    expect(problems).toEqual([]);
  });
});

test.describe("yönetici", () => {
  test.use({ storageState: SESSION.admin });

  test("Servis Kayıtları: sayılar ve uyarı; başka noktaya atama, durum ve iç not; değişiklik kaydında yönetici", async ({ page, problems }) => {
    await page.goto("/yonetim/servis-talepleri");
    const db = await readDb(page);
    const now = new Date();
    const unassigned = db.serviceRequests.filter((r) => r.status === "received").length;
    const unanswered = db.serviceRequests.filter((r) => isUnanswered(r, now)).length;
    await expect(page.getByText(`${db.serviceRequests.length} kayıt · ${unassigned} atanmamış · ${unanswered} yanıtsız (24 saat)`)).toBeVisible();
    await expect(page.locator("[data-servis-uyarisi]")).toHaveCount(unassigned + unanswered > 0 ? 1 : 0);

    // En yeni talep: merkez servise atanmis, henuz ustlenilmemis.
    const first = page.locator("tbody tr[data-servis-kaydi]").first();
    const code = (await first.getAttribute("data-servis-kaydi"))!;
    await expect(first.locator("[data-talep-durumu]")).toHaveText("Servise atandı");
    await first.click();
    const detail = page.locator(`[data-servis-detay="${code}"]`);
    await expect(detail.locator("[data-servis-atama]")).toContainText("Şu anda: Zenweld Merkez Servis");
    await detail.getByLabel("Servis noktası").selectOption("d-kocaeli-endustri");
    await detail.getByRole("button", { name: "Bu noktaya ata" }).click();
    await expect(detail).toContainText("Kocaeli Endüstriyel Kaynak noktasına atandı.");
    await expect(first).toContainText("Kocaeli Endüstriyel Kaynak");
    await expect(detail.locator("[data-talep-gecmisi]")).toContainText("Yönetici ·");

    await detail.getByLabel("Durum", { exact: true }).selectOption("cancelled");
    await detail.getByPlaceholder("Neden (kayıtta görünür)").fill("Müşteri vazgeçti");
    await detail.getByRole("button", { name: "Durumu değiştir" }).click();
    await expect(first.locator("[data-talep-durumu]")).toHaveText("İptal");
    await expect(detail.locator("[data-talep-gecmisi]")).toContainText("Müşteri vazgeçti");

    await detail.getByPlaceholder("İç not (yalnızca panelde görünür)").fill(`Arandı ${stamp}`);
    await detail.getByRole("button", { name: "İç notu kaydet" }).click();
    await expect(detail).toContainText("İç not kaydedildi.");
    await page.reload();
    await page.locator(`tr[data-servis-kaydi="${code}"]`).click();
    await expect(page.getByPlaceholder("İç not (yalnızca panelde görünür)")).toHaveValue(`Arandı ${stamp}`);
    // Musteriye giden "talebiniz alindi" e-postasi talebin yazismalarinda.
    await expect(page.locator("[data-kayit-yazismalari] tr[data-eposta]", { hasText: `Servis talebiniz alındı — ${code}` })).toBeVisible();

    // Iptal edilen talep, makinenin baska acik talebi varken yeniden acilmaz (K-159).
    const cancelled = (await readDb(page)).serviceRequests.find((r) => r.code === code)!;
    let otherCode = "";
    await changeDb(page, (d) => {
      const other = d.serviceRequests.find((r) => r.id !== cancelled.id && isOpenRequest(r))!;
      other.serialNumber = cancelled.serialNumber;
      otherCode = other.code;
    });
    await page.locator(`tr[data-servis-kaydi="${code}"]`).click();
    const closed = page.locator(`[data-servis-detay="${code}"]`);
    const blocked = SERVICE_FLOW_ERRORS.reopenOpenRequest.replace("{code}", otherCode);
    await closed.getByLabel("Durum", { exact: true }).selectOption("assigned");
    await closed.getByRole("button", { name: "Durumu değiştir" }).click();
    await expect(closed).toContainText(blocked);
    await closed.getByLabel("Servis noktası").selectOption("merkez");
    await closed.getByRole("button", { name: "Bu noktaya ata" }).click();
    await expect(closed).toContainText(blocked);
    expect((await readDb(page)).serviceRequests.find((r) => r.code === code)!.status).toBe("cancelled");
    expect(problems).toEqual([]);
  });

  test("Servis Hesapları: merkez servisin adresi ve konumu değişir; yanlış konum kaydedilmez (K-143)", async ({ page, problems }) => {
    await page.goto("/yonetim/servis-hesaplari");
    await page.locator('[data-servis-hesabi="merkez"]').getByRole("button", { name: "Düzenle" }).click();
    const dialog = page.getByRole("dialog");
    const place = dialog.locator("[data-merkez-konumu]");
    await expect(field(place, "İl")).toHaveValue("İstanbul");
    await expect(field(place, "İlçe")).toHaveValue("Başakşehir");
    await expect(field(place, "Enlem")).toHaveValue("41.0703");
    // Yalnizca enlem: kaydedilmez.
    await field(place, "Boylam").fill("");
    await dialog.getByRole("button", { name: "Kaydet" }).click();
    await expect(dialog).toContainText("Konum enlem ve boylamla birlikte girilmeli");
    // Ondalik sayi tus tus yazilabilir (nokta silinmez).
    await field(place, "Enlem").fill("");
    await field(place, "Enlem").pressSequentially("40.9923");
    await field(place, "Boylam").pressSequentially("29,0244");
    await field(place, "İlçe").fill("Kadıköy");
    await dialog.getByRole("button", { name: "Kaydet" }).click();
    await expect(dialog).toBeHidden();
    const merkez = (await readDb(page)).serviceAccounts.find((a) => a.kind === "center");
    expect(merkez).toMatchObject({ district: "Kadıköy", lat: 40.9923, lng: 29.0244 });
    expect(problems).toEqual([]);
  });

  test("Bayiler: bayi penceresinde e-posta alanı yok (K-145)", async ({ page }) => {
    await page.goto("/yonetim/bayiler");
    await page.locator("tr", { hasText: "Kocaeli Endüstriyel Kaynak" }).getByRole("button", { name: "Düzenle" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByLabel("Vergi Kimlik No (VKN)")).toBeVisible();
    // Force yetkilisinin e-postasi kisinin iletisim bilgisidir (K-164); bayinin kendi alani yok.
    await expect(dialog.locator("[data-force-yetkilileri]").getByLabel("E-posta").first()).toBeVisible();
    const dealerEmail = await dialog.getByLabel("E-posta").evaluateAll((els) => els.filter((e) => !e.closest("[data-force-yetkilileri]")).length);
    expect(dealerEmail).toBe(0);
  });
});
