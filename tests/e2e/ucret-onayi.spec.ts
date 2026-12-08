import type { Page } from "@playwright/test";
import { serialWarranty, turkeyDateKey, type ServiceRequest } from "@zenweld/data";
import { SESSION, expect, field, readDb, serviceAccount, test } from "./yardimci";

/**
 * UCRET ONAYI (demo modu; teknik servis 5.2; KARARLAR K-153)
 *
 * Merkez servis garanti disi isin listesini musteriye onaya gonderir; liste
 * o sirada degismez, is onaysiz tamamlanmaz. Musteri durum sorgulamada ya
 * da Hesabim'da onaylar ya da reddeder; servis musteri adina isleyebilir.
 * Ret sonrasi servis isi onarmadan kapatir: "İptal", neden musteride.
 * Liste bossa is onaysiz ve ucretsiz tamamlanir (K-167).
 * Veritabani modundaki hali: tests/e2e-db/ucret-onayi.spec.ts.
 */

async function signInCenter(page: Page) {
  const { username, password } = serviceAccount("Merkez Servis");
  await page.goto("/teknik-servis/giris");
  await field(page, "Kullanıcı adı").fill(username);
  await field(page, "Şifre").fill(password);
  await page.getByRole("button", { name: "Giriş Yap" }).click();
  await expect(page).toHaveURL(/\/teknik-servis\/?$/);
}

/** Merkez servisin ustlendigi, garantisi olmayan talebi; uyenin ya da uye olmayanin. */
async function paidRequest(page: Page, member: boolean): Promise<ServiceRequest> {
  const db = await readDb(page);
  const today = turkeyDateKey(new Date());
  return db.serviceRequests.find(
    (r) =>
      r.serviceCenter &&
      (r.status === "accepted" || r.status === "inspecting") &&
      serialWarranty(r.serialNumber, db.warranties, today).state === "none" &&
      (member ? r.userId === "u-bireysel" : !r.userId),
  )!;
}

/** Is garanti disi; listede Ariza tespiti (750 TL). */
async function preparePaidJob(page: Page, id: string) {
  await page.goto(`/teknik-servis/talepler/${id}`);
  const work = page.locator("[data-is-kaydi]");
  await work.getByLabel("Garanti dışı").check();
  await work.getByRole("button", { name: "İş kaydını kaydet" }).click();
  await expect(work).toContainText("İş kaydı kaydedildi.");
  const charges = page.locator("[data-ucretler]");
  await charges.getByLabel("İşçilik işlemi").selectOption({ label: "Arıza tespiti · ₺750" });
  await charges.getByRole("button", { name: "İşçilik ekle" }).click();
  await expect(charges.locator('[data-ucret-satiri="Arıza tespiti"]')).toBeVisible();
}

const lastDigits = (phone: string) => phone.replace(/\D/g, "").slice(-4);

test.describe("üye olmayan müşteri", () => {
  test.use({ storageState: SESSION.admin });

  test("onaya gönderilir, liste kilitlenir; müşteri durum sorgulamada reddeder; servis onarmadan kapatır, müşteri nedeni görür; panelde geçmiş", async ({ page, problems }) => {
    await signInCenter(page);
    const request = await paidRequest(page, false);
    await preparePaidJob(page, request.id);

    // Onaysiz tamamlanmaz.
    await page.getByRole("button", { name: "Tamamlandı" }).click();
    await expect(page.locator("[data-servis-talep-detayi]").getByRole("alert")).toContainText("Garanti dışı işte liste müşteriye onaylatılmadan iş tamamlanamaz.");

    await page.getByRole("button", { name: "Müşteriye onaya gönder" }).click();
    await expect(page.locator("[data-servis-talep-detayi]")).toContainText("Liste müşteriye onaya gönderildi.");
    await expect(page.locator("[data-talep-durumu]").first()).toHaveText("Ücret onayı bekleniyor");
    await expect(page.locator("[data-ucret-ekle]")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Şemadan parça ekle" })).toHaveCount(0);
    await expect(page.locator('[data-onay-gecmisi] [data-onay="bekliyor"]')).toContainText("₺750");

    // Musteri: talep no ve son 4 haneyle.
    await page.goto("/servis-talebi/durum");
    const query = async () => {
      await page.getByLabel("Talep No").fill(request.code);
      await page.getByLabel(/Telefon/).fill(lastDigits(request.phone));
      await page.getByRole("button", { name: "Sorgula" }).click();
    };
    await query();
    const box = page.locator('[data-ucret-onayi="bekliyor"]');
    await expect(box).toContainText("Arıza tespiti × 1");
    await expect(box.locator("[data-onay-toplami]")).toHaveText("₺750");
    await expect(box).not.toContainText("600");
    page.once("dialog", (d) => void d.accept());
    await box.getByRole("button", { name: "Reddediyorum" }).click();
    await expect(page.locator('[data-ucret-onayi="rejected"]')).toContainText("Ücreti reddettiniz");
    await expect(page.locator("[data-talep-durumu]")).toHaveText("İnceleniyor");

    // Servis: onarmadan kapatir.
    await page.goto(`/teknik-servis/talepler/${request.id}`);
    await expect(page.locator('[data-onay-gecmisi] [data-onay="rejected"]')).toContainText("Müşteri");
    page.once("dialog", (d) => void d.accept());
    await page.getByRole("button", { name: "Onarmadan kapat" }).click();
    await expect(page.locator("[data-talep-durumu]").first()).toHaveText("İptal");

    await page.goto("/servis-talebi/durum");
    await query();
    await expect(page.locator("[data-kapanis-nedeni]")).toContainText("Müşteri ücreti reddetti; makine onarılmadan iade edildi.");

    // Panel: onay gecmisi salt okunur.
    await page.goto("/yonetim/servis-talepleri");
    await page.locator(`tr[data-servis-kaydi="${request.code}"]`).click();
    const detail = page.locator(`[data-servis-detay="${request.code}"]`);
    await expect(detail.locator('[data-onay-gecmisi] [data-onay="rejected"]')).toContainText("Reddedildi");
    await expect(detail).toContainText("Onarmadan kapattı");
    expect(problems).toEqual([]);
  });

  test("servis müşteri adına onaylar (telefonla); onaydan sonra değişen liste yeniden onaylanmadan tamamlanmaz", async ({ page, problems }) => {
    await signInCenter(page);
    const request = await paidRequest(page, false);
    await preparePaidJob(page, request.id);
    await page.getByRole("button", { name: "Müşteriye onaya gönder" }).click();
    const onBehalf = page.locator("[data-musteri-adina]");
    // Nasil bildirdigi secilmeden dugmeler kapali (Not 5.1).
    await expect(onBehalf.getByRole("button", { name: "Müşteri onayladı" })).toBeDisabled();
    await expect(onBehalf.getByRole("button", { name: "Müşteri reddetti" })).toBeDisabled();
    await onBehalf.getByLabel("Nasıl bildirdi").selectOption({ label: "Telefonla" });
    await onBehalf.getByRole("button", { name: "Müşteri onayladı" }).click();
    await expect(page.locator("[data-talep-durumu]").first()).toHaveText("İşlemde");
    await expect(page.locator('[data-onay-gecmisi] [data-onay="approved"]')).toContainText("Müşteri adına: telefonla");

    // Onaydan sonra liste degisti: tamamlanmaz; yeniden onaylatilinca tamamlanir.
    const charges = page.locator("[data-ucretler]");
    await charges.getByLabel("Müşteriye mesafe (tek yön, km)").fill("10");
    await charges.getByRole("button", { name: "Yol ücreti ekle" }).click();
    await expect(charges.locator('[data-ucret-satiri="Yol ücreti"]')).toBeVisible();
    await page.getByRole("button", { name: "Tamamlandı" }).click();
    await expect(page.locator("[data-servis-talep-detayi]").getByRole("alert")).toContainText("Liste onaydan sonra değişti; tamamlamadan önce yeniden onaya gönderin.");
    await page.getByRole("button", { name: "Müşteriye onaya gönder" }).click();
    await page.locator("[data-musteri-adina]").getByLabel("Nasıl bildirdi").selectOption({ label: "Yüz yüze" });
    await page.locator("[data-musteri-adina]").getByRole("button", { name: "Müşteri onayladı" }).click();
    await expect(page.locator("[data-talep-durumu]").first()).toHaveText("İşlemde");
    await page.getByRole("button", { name: "Tamamlandı" }).click();
    await expect(page.locator("[data-talep-durumu]").first()).toHaveText("Tamamlandı");
    const saved = (await readDb(page)).serviceRequests.find((r) => r.id === request.id)!;
    expect(saved.approvals?.map((a) => [a.decision, a.channel, a.total])).toEqual([
      ["approved", "phone", 750],
      ["approved", "in-person", 750 + 20 * 15],
    ]);
    // Musteriye e-postalar (5.3): demo modunda gonderilmez, yazismalara "Gönderilmedi".
    const mails = (await readDb(page)).emailMessages?.filter((m) => m.entityId === request.id && m.direction === "out") ?? [];
    expect(mails.map((m) => [m.subject, m.status, m.to])).toEqual(
      expect.arrayContaining([
        [`Servis ücreti onayınızı bekliyor — ${request.code}`, "skipped", [request.email]],
        [`Servis talebiniz tamamlandı — ${request.code}`, "skipped", [request.email]],
      ]),
    );
    expect(mails.filter((m) => m.subject.startsWith("Servis ücreti onayınızı bekliyor")).length).toBe(2);
    expect(mails.find((m) => m.subject.startsWith("Servis talebiniz tamamlandı"))?.body).toContain("Onayladığınız tutar: ₺1.050 (KDV dahil).");
    expect(problems).toEqual([]);
  });

  test("liste boşsa garanti dışı iş onaysız ve ücretsiz tamamlanır (K-167); e-postada tutar yok", async ({ page, problems }) => {
    await signInCenter(page);
    const request = await paidRequest(page, false);
    await preparePaidJob(page, request.id);
    const charges = page.locator("[data-ucretler]");
    await charges.locator('[data-ucret-satiri="Arıza tespiti"]').getByRole("button", { name: "Sil" }).click();
    await expect(charges.locator("[data-ucret-satiri]")).toHaveCount(0);
    await page.getByRole("button", { name: "Tamamlandı" }).click();
    await expect(page.locator("[data-talep-durumu]").first()).toHaveText("Tamamlandı");
    const db = await readDb(page);
    const saved = db.serviceRequests.find((r) => r.id === request.id)!;
    expect(saved).toMatchObject({ status: "done", work: { coverage: "paid" } });
    expect(saved.approvals ?? []).toEqual([]);
    const mail = db.emailMessages?.find((m) => m.entityId === request.id && m.subject.startsWith("Servis talebiniz tamamlandı"));
    expect(mail?.body).toContain("makinenizle ilgili servis işi tamamlandı");
    expect(mail?.body).not.toContain("tutar");
    expect(problems).toEqual([]);
  });
});

test.describe("üye", () => {
  test.use({ storageState: SESSION.member });

  test("üye Hesabım › Servis Taleplerim'de listeyi görür ve onaylar; servis işi tamamlar", async ({ page, problems }) => {
    await signInCenter(page);
    const request = await paidRequest(page, true);
    await preparePaidJob(page, request.id);
    await page.getByRole("button", { name: "Müşteriye onaya gönder" }).click();
    await expect(page.locator("[data-talep-durumu]").first()).toHaveText("Ücret onayı bekleniyor");

    await page.goto("/hesabim/servis-taleplerim");
    const card = page.locator(`[data-servis-talebi="${request.code}"]`);
    await expect(card.locator("[data-talep-durumu]")).toHaveText("Ücret onayı bekleniyor");
    await card.getByRole("button", { name: "Ücreti onaylıyorum" }).click();
    await expect(card.locator('[data-ucret-onayi="approved"]')).toContainText("Ücreti onayladınız");
    await expect(card.locator("[data-talep-durumu]")).toHaveText("İşlemde");

    await page.goto(`/teknik-servis/talepler/${request.id}`);
    await page.getByRole("button", { name: "Tamamlandı" }).click();
    await expect(page.locator("[data-talep-durumu]").first()).toHaveText("Tamamlandı");
    expect(problems).toEqual([]);
  });
});
