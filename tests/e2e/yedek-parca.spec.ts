import type { Page } from "@playwright/test";
import { SESSION, expect, field, readDb, serviceAccount, test } from "./yardimci";

/**
 * YEDEK PARCA, PATLAK SEMA VE MALIYET LISTESI (demo modu; KARARLAR K-140,
 * K-141, K-147, K-151)
 *
 * Sembolik ornek: her makinede ayni "Dijital panel" (1.000 TL, KDV dahil) ve
 * her makineye ayni patlak sema ("1"). Servis ustlendigi talepte semada "1"in
 * uzerine gelince onizleme gorur, tiklayinca secer; degisim nedeni zorunlu.
 * Panelde parca listesi ve sema numaralari Excel'le yuklenir; sema eklenir,
 * gorseli yuklenir, numaranin yeri gorsele tiklanarak isaretlenir. Servis
 * Kayitlari'nda maliyet listesi salt okunur. Veritabani modundaki hali: tests/e2e-db/yedek-parca.spec.ts.
 */
test.use({ storageState: SESSION.admin });

async function signInCenter(page: Page) {
  const { username, password } = serviceAccount("Merkez Servis");
  await page.goto("/teknik-servis/giris");
  await field(page, "Kullanıcı adı").fill(username);
  await field(page, "Şifre").fill(password);
  await page.getByRole("button", { name: "Giriş Yap" }).click();
  await expect(page).toHaveURL(/\/teknik-servis\/?$/);
}

test("servis: şemada “1”in önizlemesi; seçilen Dijital panel nedenle maliyet listesine eklenir, silinir; panelde salt okunur", async ({ page, problems }) => {
  await signInCenter(page);
  // Merkez servisin ustlendigi (bitmemis) ornek talep.
  const request = (await readDb(page)).serviceRequests.find((r) => r.serviceCenter && r.status === "accepted")!;
  await page.goto(`/teknik-servis/talepler/${request.id}`);
  const list = page.locator("[data-maliyet-listesi]");
  await expect(list).toContainText("Maliyet listesinde parça yok.");
  await list.getByRole("button", { name: "Şemadan parça ekle" }).click();

  const callout = list.locator('[data-sema-numara="1"]');
  await callout.hover();
  const preview = list.locator('[data-sema-onizleme="1"]');
  await expect(preview).toContainText("1 · Dijital panel");
  await expect(preview).toContainText("YP-0001");
  await expect(preview).toContainText("1.000");
  await callout.click();
  const picked = list.locator('[data-secilen-parca="YP-0001"]');
  await expect(picked).toContainText("Seçilen parça: 1 · Dijital panel");

  // Nedensiz ve aciklamasiz "Diger" eklenmez.
  await picked.getByRole("button", { name: "Maliyet listesine ekle" }).click();
  await expect(list).toContainText("Değişim nedenini seçin.");
  await picked.getByLabel("Değişim nedeni").selectOption("diger");
  await picked.getByRole("button", { name: "Maliyet listesine ekle" }).click();
  await expect(list).toContainText("“Diğer” nedeni için açıklama yazın.");
  await picked.getByLabel("Değişim nedeni").selectOption({ label: "Normal aşınma (kullanım ömrü doldu)" });
  await picked.getByLabel("Adet").fill("2");
  await picked.getByRole("button", { name: "Maliyet listesine ekle" }).click();
  await expect(list).toContainText("Dijital panel maliyet listesine eklendi.");
  const row = list.locator('[data-maliyet-satiri="YP-0001"]');
  await expect(row).toContainText("Normal aşınma");
  await expect(row.locator("[data-garanti-etkisi]")).toHaveText("Garanti kapsamı dışında");
  await expect(list.locator("[data-maliyet-toplam]")).toContainText("2.000");
  expect((await readDb(page)).serviceRequests.find((r) => r.id === request.id)?.parts).toMatchObject([
    { code: "YP-0001", name: "Dijital panel", unitPrice: 1000, quantity: 2, reason: "asinma", actor: "Zenweld Merkez Servis · Murat Kaya" },
  ]);

  // Panel › Servis Kayitlari: liste salt okunur (Sil yok).
  await page.goto("/yonetim/servis-talepleri");
  await page.locator(`tr[data-servis-kaydi="${request.code}"]`).click();
  const panelList = page.locator(`[data-servis-detay="${request.code}"] [data-maliyet-listesi]`);
  await expect(panelList.locator('[data-maliyet-satiri="YP-0001"]')).toBeVisible();
  await expect(panelList.getByRole("button", { name: "Sil" })).toHaveCount(0);
  await expect(panelList.getByRole("button", { name: "Şemadan parça ekle" })).toHaveCount(0);

  // Servis satiri siler.
  await page.goto(`/teknik-servis/talepler/${request.id}`);
  await page.locator('[data-maliyet-satiri="YP-0001"]').getByRole("button", { name: "Sil" }).click();
  await expect(page.locator("[data-maliyet-listesi]")).toContainText("Maliyet listesinde parça yok.");
  expect(problems).toEqual([]);
});

test("servis: bitmiş ya da başka servisin talebinde parça eklenmez", async ({ page }) => {
  await signInCenter(page);
  const db = await readDb(page);
  const done = db.serviceRequests.find((r) => r.serviceCenter && r.status === "done")!;
  await page.goto(`/teknik-servis/talepler/${done.id}`);
  await expect(page.locator("[data-maliyet-listesi]")).toBeVisible();
  await expect(page.getByRole("button", { name: "Şemadan parça ekle" })).toHaveCount(0);
  const others = db.serviceRequests.find((r) => !r.serviceCenter && r.status === "in-progress")!;
  await page.goto(`/teknik-servis/talepler/${others.id}`);
  await expect(page.getByRole("button", { name: "Şemadan parça ekle" })).toHaveCount(0);
});

test("panel › Yedek Parça ve Şemalar: Dijital panel 1.000 ₺, bütün makinelerde; modele göre şema ve önizleme", async ({ page, problems }) => {
  await page.goto("/yonetim");
  const menu = page.locator("#panel-menu");
  await menu.getByRole("button", { name: "Teknik Servis" }).click();
  await menu.getByRole("link", { name: "Yedek Parça ve Şemalar" }).click();
  await expect(page).toHaveURL(/\/yonetim\/yedek-parcalar$/);
  const db = await readDb(page);
  const machines = db.products.filter((p) => p.section === "ekipmanlar");
  // Ornek veride bir patlak sema var (merkez servisin suren taleplerinin makinesinde).
  await expect(page.getByText(`1 parça · ${db.schematics.length} patlak şema`)).toBeVisible();
  await expect(page.locator("[data-ornek-uyarisi]")).toContainText("Excel");

  const row = page.locator('[data-yedek-parca="YP-0001"]');
  await expect(row).toContainText("Dijital panel");
  await expect(row).toContainText("1.000");
  await row.getByRole("button", { name: `${machines.length} model` }).click();
  await expect(row.locator("[data-parca-modelleri] li")).toHaveCount(machines.length);

  const sheet = db.schematics[0];
  await page.getByLabel("Model").selectOption(sheet.productId);
  const model = page.locator(`[data-model-parcalari="${sheet.productId}"]`);
  await expect(model).toContainText("Dijital panel");
  await model.locator('[data-sema-numara="1"]').hover();
  await expect(model.locator('[data-sema-onizleme="1"]')).toContainText("Dijital panel");
  expect(problems).toEqual([]);
});

test("panel › Excel'le yükleme: önizleme, hatalı dosya yüklenmez, doğru dosyayla parça eklenir ve güncellenir", async ({ page, problems }) => {
  await page.goto("/yonetim/yedek-parcalar");
  const db = await readDb(page);
  const [m1, m2] = db.products.filter((p) => p.section === "ekipmanlar");
  const box = page.locator("[data-excel-yukle]");
  const file = (lines: string[]) => ({ name: "parcalar.csv", mimeType: "text/csv", buffer: Buffer.from(["Parça Kodu;Parça Adı;Fiyat (KDV dahil);Modeller", ...lines].join("\n")) });

  // Sablon indirilir.
  const download = page.waitForEvent("download");
  await box.getByRole("button", { name: "Şablonu indir (CSV)" }).click();
  expect((await download).suggestedFilename()).toBe("yedek-parca-sablonu.csv");

  await box.getByLabel("Yedek parça dosyası").setInputFiles(file([`YP-0050;Fan;abc;${m1.sku}`, `YP-0051;Kart;100;Olmayan Model`]));
  const errors = box.locator("[data-yukleme-hatalari]");
  await expect(errors).toContainText("2. satır: fiyat okunamadı (abc)");
  await expect(errors).toContainText("3. satır: model bulunamadı: “Olmayan Model”");
  await expect(box.getByRole("button", { name: "Yükle" })).toHaveCount(0);

  await box.getByLabel("Yedek parça dosyası").setInputFiles(file([`YP-0050;Fan;350,50;${m1.sku}, ${m2.name}`, `yp-0001;Dijital panel;1.100;${m1.sku}`]));
  await expect(box.locator("[data-yukleme-onizleme]")).toContainText("1 yeni parça, 1 güncellenecek, 0 değişmeyecek");
  await box.getByRole("button", { name: "Yükle" }).click();
  await expect(box).toContainText("Yüklendi: 1 yeni parça, 1 güncellendi, 0 değişmedi.");
  await expect(page.locator('[data-yedek-parca="YP-0050"]')).toContainText("₺350,50");
  await expect(page.locator('[data-yedek-parca="YP-0050"]').getByRole("button", { name: "2 model" })).toBeVisible();
  const parts = (await readDb(page)).spareParts;
  expect(parts.find((p) => p.code.toUpperCase() === "YP-0001")).toMatchObject({ price: 1100, productIds: [m1.id] });
  expect(parts.find((p) => p.code === "YP-0050")).toMatchObject({ name: "Fan", price: 350.5 });
  expect(problems).toEqual([]);
});

/** 1x1 PNG: tarayici gorseli kucultmeden oldugu gibi saklar. */
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

test("panel › şema: eklenir, görseli yüklenir, numaranın yeri görsele tıklanarak işaretlenir; servis yalnızca görselli şemayı görür", async ({ page, problems }) => {
  await page.goto("/yonetim/yedek-parcalar");
  const db = await readDb(page);
  const request = db.serviceRequests.find((r) => r.serviceCenter && r.status === "accepted" && r.productId)!;
  await page.getByLabel("Model").selectOption(request.productId!);
  const model = page.locator(`[data-model-parcalari="${request.productId}"]`);

  // Ayni adla ikinci sema eklenmez.
  await model.getByLabel("Yeni şemanın adı").fill("Patlak şema (ÖRNEK)");
  await model.getByRole("button", { name: "Şema ekle" }).click();
  await expect(model.locator("[data-sema-ekle]")).toContainText("Bu modelde aynı adla bir şema var.");
  await model.getByLabel("Yeni şemanın adı").fill("Gövde");
  await model.getByRole("button", { name: "Şema ekle" }).click();
  await expect(model.locator("[data-sema-ekle]")).toContainText("“Gövde” şeması eklendi; görselini yükleyin.");
  const box = model.locator('[data-sema-kutusu="Gövde"]');
  await expect(box.locator("[data-sema-gorsel-yok]")).toBeVisible();

  // Gorsel yokken numara eklenir; yeri isaretlenemez.
  await box.getByRole("combobox", { name: "Parça", exact: true }).selectOption({ label: "YP-0001 · Dijital panel" });
  await box.getByRole("button", { name: "Numara ekle" }).click();
  await expect(box).toContainText("1 numarası eklendi.");
  await expect(box.locator('[data-sema-satiri="1"]')).toContainText("İşaretlenmedi");
  await expect(box.getByRole("button", { name: "1 numarasının yerini işaretle" })).toHaveCount(0);

  await box.getByLabel("Gövde görseli").setInputFiles({ name: "sema.png", mimeType: "image/png", buffer: PNG });
  await expect(box).toContainText("Şemanın görseli kaydedildi.");
  const image = box.locator("[data-sema] img");
  await expect(image).toBeVisible();

  await box.getByRole("button", { name: "1 numarasının yerini işaretle" }).click();
  await expect(box.locator("[data-isaretleme-notu]")).toContainText("1 numarasının yerini işaretlemek için");
  await expect(box.locator('[data-sema-isaretleme="1"]')).toBeVisible();
  const size = (await image.boundingBox())!;
  await image.click({ position: { x: size.width * 0.25, y: size.height * 0.5 } });
  await expect(box).toContainText("1 numarasının yeri kaydedildi.");
  await expect(box.locator('[data-sema-satiri="1"]')).toContainText("İşaretli");
  await box.locator('[data-sema-numara="1"]').hover();
  await expect(box.locator('[data-sema-onizleme="1"]')).toContainText("Dijital panel");
  const saved = (await readDb(page)).schematics.find((s) => s.productId === request.productId && s.title === "Gövde")!;
  expect(saved.imageUrl).toMatch(/^data:image\/png/);
  expect(saved.parts).toHaveLength(1);
  expect(saved.parts[0].x).toBeCloseTo(25, 0);
  expect(saved.parts[0].y).toBeCloseTo(50, 0);

  // Gorseli olmayan sema servise gosterilmez.
  await model.getByLabel("Yeni şemanın adı").fill("Ön panel");
  await model.getByRole("button", { name: "Şema ekle" }).click();
  await expect(model.locator('[data-sema-kutusu="Ön panel"]')).toBeVisible();

  await signInCenter(page);
  await page.goto(`/teknik-servis/talepler/${request.id}`);
  const list = page.locator("[data-maliyet-listesi]");
  await list.getByRole("button", { name: "Şemadan parça ekle" }).click();
  await expect(list.getByRole("button", { name: "Ön panel", exact: true })).toHaveCount(0);
  await list.getByRole("button", { name: "Gövde", exact: true }).click();
  await list.locator(`[data-sema="${saved.id}"] [data-sema-numara="1"]`).click();
  await expect(list.locator('[data-secilen-parca="YP-0001"]')).toContainText("Seçilen parça: 1 · Dijital panel");
  expect(problems).toEqual([]);
});

test("panel › şema numaraları Excel'le: önizleme, hatalı dosya yüklenmez; yeni şema görselsiz açılır; şemanın adı değişir, şema silinir", async ({ page, problems }) => {
  await page.goto("/yonetim/yedek-parcalar");
  const db = await readDb(page);
  // Ornek semasi ("Patlak şema (örnek)", 1 numarasi Dijital panel) olan makine.
  const m1 = db.products.find((p) => p.id === db.schematics[0].productId)!;
  const box = page.locator("[data-sema-excel]");
  const file = (lines: string[]) => ({ name: "sema.csv", mimeType: "text/csv", buffer: Buffer.from(["Model;Şema Adı;Numara;Parça Kodu", ...lines].join("\n")) });

  const download = page.waitForEvent("download");
  await box.getByRole("button", { name: "Şablonu indir (CSV)" }).click();
  expect((await download).suggestedFilename()).toBe("sema-numaralari-sablonu.csv");

  await box.getByLabel("Şema numaraları dosyası").setInputFiles(file([`${m1.sku};Gövde;0;YP-0001`, `${m1.sku};Gövde;2;YP-9999`]));
  const errors = box.locator("[data-sema-hatalari]");
  await expect(errors).toContainText("2. satır: numara 1 ile 999 arasında tam sayı olmalı (0)");
  await expect(errors).toContainText("3. satır: parça bulunamadı: YP-9999");
  await expect(box.getByRole("button", { name: "Yükle" })).toHaveCount(0);

  await box.getByLabel("Şema numaraları dosyası").setInputFiles(file([`${m1.sku};Gövde;1;YP-0001`, `${m1.name};gövde;2;yp-0001`, `${m1.sku};Patlak şema (örnek);1;YP-0001`]));
  const preview = box.locator("[data-sema-onizleme]");
  await expect(preview).toContainText("1 yeni şema, 2 numara eklenecek, 0 numaranın parçası değişecek, 1 değişmeyecek");
  await expect(preview).toContainText(`Açılacak şemalar: ${m1.name} · Gövde.`);
  await box.getByRole("button", { name: "Yükle" }).click();
  await expect(box).toContainText("Yüklendi: 1 yeni şema, 2 numara eklendi, 0 numaranın parçası değişti, 1 değişmedi.");

  const created = (await readDb(page)).schematics.find((s) => s.productId === m1.id && s.title === "Gövde")!;
  expect(created).toMatchObject({ parts: [{ number: 1, partId: "yp-dijital-panel" }, { number: 2, partId: "yp-dijital-panel" }] });
  expect(created.imageUrl).toBeUndefined();

  await page.getByLabel("Model").selectOption(m1.id);
  const sheet = page.locator('[data-sema-kutusu="Gövde"]');
  await expect(sheet).toContainText("2 numara · 0 yeri işaretli · görsel yüklenmedi (servis bu şemayı görmez)");
  await sheet.getByRole("button", { name: "Adını değiştir" }).click();
  await sheet.getByLabel("Şema adı").fill("Gövde ve fan");
  await sheet.getByRole("button", { name: "Kaydet" }).click();
  const renamed = page.locator('[data-sema-kutusu="Gövde ve fan"]');
  await expect(renamed).toContainText("Şemanın adı kaydedildi.");

  page.once("dialog", (d) => void d.accept());
  await renamed.getByRole("button", { name: "2 numarasını sil" }).click();
  await expect(renamed.locator("[data-sema-satiri]")).toHaveCount(1);
  page.once("dialog", (d) => void d.accept());
  await renamed.getByRole("button", { name: "Şemayı sil" }).click();
  await expect(page.locator('[data-sema-kutusu="Gövde ve fan"]')).toHaveCount(0);
  expect((await readDb(page)).schematics.filter((s) => s.productId === m1.id).map((s) => s.title)).toEqual(["Patlak şema (örnek)"]);
  expect(problems).toEqual([]);
});
