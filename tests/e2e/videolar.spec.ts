import { SESSION, expect, field, test } from "./yardimci";

/**
 * PANEL › VIDEOLAR (demo modu; docs/ADMIN-KULLANIM.md › Videolar, KARARLAR
 * K-125)
 *
 * Video kütüphanesi: video eklenir, düzenlenir (ürün, anasayfada göster),
 * sıralanır, silinir; aynı video ve bozuk link kaydedilmez; bölüm başlığı
 * ayrı kaydedilir. Anasayfa kütüphaneden okur. Veritabanı modundaki hali:
 * tests/e2e-db/panel-videolar.spec.ts.
 */
test.use({ storageState: SESSION.admin });

test("video kütüphanesi: ekleme, düzenleme, sıra, silme, bölüm başlığı; anasayfada ürün adı ürün sayfasına gider", async ({ page, problems }) => {
  await page.goto("/yonetim/videolar");
  await expect(page.getByRole("heading", { level: 1, name: "Videolar" })).toBeVisible();
  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(5);

  // Bolum basligi
  await field(page, "Ana sayfa bölüm başlığı").fill("Sahada Zenweld");
  await page.getByRole("button", { name: "Başlığı Kaydet" }).click();
  await expect(page.getByText("Bölüm başlığı kaydedildi.")).toBeVisible();

  // 1. videoya urun; 5. video anasayfadan cikarilir
  await page.getByRole("button", { name: "1. videoyu düzenle" }).click();
  await field(page, "Ürün").selectOption({ label: "ForceArc 200 MMA Elektrot Kaynak Makinesi" });
  await page.getByLabel("Ürün sayfasında göster").check();
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(rows.first()).toContainText("ForceArc 200 MMA Elektrot Kaynak Makinesi");
  await page.getByRole("button", { name: "5. videoyu düzenle" }).click();
  await page.getByLabel("Ana sayfada göster").uncheck();
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(rows.nth(4).getByText("Ana sayfada")).toHaveCount(0);

  // Yeni video: bozuk link ve ayni video kaydedilmez
  await page.getByRole("button", { name: "Yeni Video" }).click();
  await field(page, "YouTube linki").fill("https://vimeo.com/1");
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByText(/YouTube linki okunamadı/)).toBeVisible();
  await field(page, "YouTube linki").fill("https://youtu.be/9CAoUSHs0R4");
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByText("Bu YouTube videosu kütüphanede zaten var.")).toBeVisible();
  await field(page, "YouTube linki").fill("https://www.youtube.com/shorts/abcdefghijk");
  await field(page, "Başlık").fill("Yeni çekim");
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(rows).toHaveCount(6);
  await expect(rows.last()).toContainText("Yeni çekim");

  // Sira ve silme
  await page.getByRole("button", { name: "6. videoyu yukarı taşı" }).click();
  await expect(rows.nth(4)).toContainText("Yeni çekim");
  page.once("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: "5. videoyu sil" }).click();
  await expect(rows).toHaveCount(5);

  // Anasayfa: baslik; kategori sekmeleri ("Tümü" yok, ilk sekme secili): Lazer Kaynak (ornek
  // veride butun videolar Y300 QCW'ye bagli; 5. anasayfada degil, yeni eklenen silindi: 3 video)
  // ve MMA (1. video). Her video yaninda yapisik urun karti: ad urun sayfasina gider.
  await page.goto("/");
  const videos = page.getByRole("region", { name: "Videolar" });
  await expect(page.getByRole("heading", { level: 2, name: "Sahada Zenweld" })).toBeVisible();
  const tabs = page.getByRole("tablist", { name: "Video kategorileri" }).getByRole("tab");
  await expect(tabs).toHaveText(["Lazer Kaynak", "MMA (Stick) Örtülü Elektrot"]);
  await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tab", { name: "Tümü" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^\d\. videoyu göster$/ })).toHaveCount(3 + 2);
  await expect(videos.getByRole("link", { name: "Y300 QCW Lazer Kaynak Makinesi" }).first()).toHaveAttribute("href", "/urun/y300-qcw");
  await expect(page.getByRole("link", { name: /Tüm videolar/ })).toHaveAttribute("href", "/videolar?kategori=lazer-kaynak-makineleri");
  await tabs.nth(1).click();
  await expect(videos.getByRole("link", { name: "ForceArc 200 MMA Elektrot Kaynak Makinesi" })).toHaveAttribute("href", "/urun/forcearc-200-mma");
  await expect(page.getByRole("link", { name: /Tüm videolar/ })).toHaveAttribute("href", "/videolar?kategori=mma-ortulu-elektrod-kaynak-makineleri");

  // Urun sayfasinda: "Ürün sayfasında göster" isaretli video fotograflarin yaninda; Oynat'a basinca oynatici acilir.
  await page.goto("/urun/forcearc-200-mma");
  await page.getByRole("button", { name: "1. videoyu göster" }).click();
  await page.getByRole("button", { name: "1. videoyu oynat" }).click();
  await expect(page.locator("iframe[src*='youtube-nocookie.com/embed/QtZ7JdNzFVo']")).toHaveCount(1);

  // Videolar sayfasi: anasayfadaki gibi kategori sekmeleri; secili kategori adreste; digerleri gizli.
  await page.goto("/videolar");
  await expect(page.getByRole("heading", { level: 1, name: "Videolar" })).toBeVisible();
  const libraryTabs = page.getByRole("tablist", { name: "Video kategorileri" }).getByRole("tab");
  await expect(libraryTabs).toHaveText(["Lazer Kaynak", "MMA (Stick) Örtülü Elektrot"]);
  await expect(libraryTabs.first()).toHaveAttribute("aria-selected", "true");
  const panel = page.getByRole("tabpanel");
  await expect(panel).toHaveCount(1);
  // Anasayfadan cikarilan video burada da var: 4 video.
  await expect(panel.getByRole("heading", { level: 2 })).toHaveText("Lazer Kaynak Makineleri· 4 video");
  await expect(panel.getByRole("link", { name: /^Tüm Lazer Kaynak Makineleri/ })).toHaveAttribute("href", "/ekipmanlar/lazer-makineleri/lazer-kaynak-makineleri");
  await libraryTabs.nth(1).click();
  await expect(page).toHaveURL(/\/videolar\?kategori=mma-ortulu-elektrod-kaynak-makineleri$/);
  const mma = page.getByRole("tabpanel");
  await expect(mma.getByRole("heading", { level: 2 })).toHaveText("MMA (Stick) Örtülü Elektrot Kaynak Makineleri· 1 video");
  await expect(mma.getByRole("link", { name: "ForceArc 200 MMA Elektrot Kaynak Makinesi" })).toHaveAttribute("href", "/urun/forcearc-200-mma");
  // Adresle acilinca o sekme secili gelir.
  await page.goto("/videolar?kategori=mma-ortulu-elektrod-kaynak-makineleri");
  await expect(libraryTabs.nth(1)).toHaveAttribute("aria-selected", "true");
  expect(problems).toEqual([]);
});
