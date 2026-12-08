import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { uploadTypeError } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { field, selectTab } from "../e2e/yardimci";
import { closeDatabase, expect, panelLogin, sql, test } from "./yardimci";

/**
 * PANEL › VIDEOLAR VERITABANINDA (KARARLAR K-125, K-99)
 *
 * Videolar videos tablosuna yazilir, islem kaydina girer; kayit anasayfada
 * hemen gorunur. Test sonunda ornek veriye geri doner. Demo modundaki hali:
 * tests/e2e/videolar.spec.ts.
 */
test.describe.configure({ mode: "serial" });
test.afterAll(closeDatabase);

const tempDirs: string[] = [];
test.afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const TITLE = `Sahada ForceArc ${Date.now() % 100000}`;

test("video kaydedilir, işlem kaydına yazılır ve anasayfada görünür; örnek veriye döner", async ({ page }) => {
  await panelLogin(page);
  await page.goto("/yonetim/videolar");
  await page.getByRole("button", { name: "1. videoyu düzenle" }).click();
  await field(page, "Başlık").fill(TITLE);
  await field(page, "Ürün").selectOption({ label: "ForceArc 200 MMA Elektrot Kaynak Makinesi" });
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.locator("tbody tr").first()).toContainText(TITLE);

  const [row] = await sql<{ title: string; slug: string }>(
    "SELECT v.title, p.slug FROM videos v JOIN products p ON p.id = v.product_id WHERE v.id = 'video-1'",
  );
  expect(row).toEqual({ title: TITLE, slug: "forcearc-200-mma" });
  const [log] = await sql<{ entity_label: string }>("SELECT entity_label FROM audit_log WHERE entity_type = 'videos' ORDER BY id DESC LIMIT 1");
  expect(log.entity_label).toBe(TITLE);

  // Kayit sitede hemen gorunur; oynatici yalnizca Oynat'a basinca acilir.
  await page.goto("/");
  const videos = page.getByRole("region", { name: "Videolar" });
  // Ornek veride diger videolar Y300 QCW'de (Lazer Kaynak sekmesi); bu video MMA sekmesinde.
  await selectTab(page, "MMA (Stick) Örtülü Elektrot");
  await expect(videos.getByRole("link", { name: "ForceArc 200 MMA Elektrot Kaynak Makinesi" })).toHaveAttribute("href", "/urun/forcearc-200-mma");
  await expect(videos.locator("iframe")).toHaveCount(0);
  await videos.getByRole("button", { name: "1. videoyu oynat" }).click();
  await expect(videos.locator("iframe")).toHaveAttribute("src", /youtube-nocookie\.com\/embed\/QtZ7JdNzFVo/);

  // Ornek veriye don.
  await page.goto("/yonetim/videolar");
  await page.getByRole("button", { name: "1. videoyu düzenle" }).click();
  await field(page, "Başlık").fill("");
  await field(page, "Ürün").selectOption({ label: "Y300 QCW Lazer Kaynak Makinesi" });
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect.poll(async () => (await sql<{ product_id: string | null }>("SELECT product_id FROM videos WHERE id = 'video-1'"))[0].product_id).toBe("p-y300-qcw");
  await expect(page.getByText(tr.panel.staleRecord)).toHaveCount(0);
});

test("kendi videomuz: panelden yüklenir, sunucuda 1080p, 720p ve kapak hazırlanır; sitede parça parça oynar; silinir (K-125)", async ({ page, request }) => {
  test.setTimeout(180_000);
  // 3 saniyelik dik (1080x1920) sesli deneme videosu (iPhone MOV gibi).
  const dir = mkdtempSync(join(tmpdir(), "zenweld-video-test-"));
  // Test bitince gecici klasor silinir; /tmp'de birikmez (kod incelemesi 11.9).
  tempDirs.push(dir);
  const source = join(dir, "Deneme Cekim.mov");
  execFileSync("ffmpeg", [
    "-v", "error", "-f", "lavfi", "-i", "testsrc2=size=1080x1920:rate=30:duration=3", "-f", "lavfi", "-i", "sine=frequency=440:duration=3",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", source,
  ]);

  // Isleyicinin gecici klasorleri (zenweld-video-*; testin kendi klasoru haric): is bitince silinir.
  const workerDirs = () => readdirSync(tmpdir()).filter((n) => n.startsWith("zenweld-video-") && !n.startsWith("zenweld-video-test-"));
  const dirsBefore = workerDirs();

  await panelLogin(page);
  await page.goto("/yonetim/videolar");
  await page.getByRole("button", { name: "Yeni Video" }).click();
  await page.getByLabel("Kendi videomuz (dosya yükle)").check();
  await page.locator('input[type="file"][accept*="video"]').setInputFiles(source);
  await expect(page.getByText(/^Yüklendi: Deneme Cekim\.mov/)).toBeVisible();
  await field(page, "Başlık").fill("Kendi çekimimiz");
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  const row = page.locator("tbody tr").filter({ hasText: "Kendi çekimimiz" });
  await expect(row).toBeVisible();
  // Video hazirlanirken anasayfa acilir: sitenin onbellegi hazirlanmamis haliyle dolar. Video
  // hazirlaninca isleyici siteyi yeniler; yenilemezse asagida anasayfa bir dakikaya kadar eski kalirdi.
  const visitor = await page.context().newPage();
  await visitor.goto("/");
  await visitor.close();

  // Sunucu hazirlar; ekran kendiliginden yenilenir.
  await expect(row.getByText("Hazırlanıyor…")).toHaveCount(0, { timeout: 150_000 });
  await expect(row).toContainText(/Kendi videomuz · 0:03 · 1080×1920/);
  const [video] = await sql<{ file_status: string; file_hd: string; file_sd: string; file_poster: string; file_original: string | null }>(
    "SELECT file_status, file_hd, file_sd, file_poster, file_original FROM videos WHERE title = 'Kendi çekimimiz'",
  );
  expect(video).toMatchObject({ file_status: "ready", file_original: null });
  // Isleyicinin gecici klasoru silindi (ek not 9.6).
  expect(workerDirs()).toEqual(dirsBefore);
  expect(video.file_hd).toMatch(/^\/dosya\/video\/\d{4}\/\d{2}\/[0-9a-f]{16}\/1080\.mp4$/);

  // Parca parca sunma: 206 ve dogru aralik; orijinal sunulmaz.
  const part = await request.get(video.file_hd, { headers: { range: "bytes=0-99" } });
  expect(part.status()).toBe(206);
  expect(part.headers()["content-range"]).toMatch(/^bytes 0-99\/\d+$/);
  expect((await part.body()).length).toBe(100);
  expect((await request.get(video.file_sd)).headers()["content-type"]).toBe("video/mp4");
  expect((await request.get(video.file_poster)).status()).toBe(200);
  expect((await request.get(video.file_hd.replace("1080.mp4", "orijinal.mov"))).status()).toBe(404);

  // Sitede: kapak gorunur, Oynat'a basinca genis ekranda 1080p oynar.
  await page.goto("/");
  const videos = page.getByRole("region", { name: "Videolar" });
  // Urunsuz video "Genel" sekmesinde, tek video.
  await selectTab(page, "Genel");
  await videos.getByRole("button", { name: "1. videoyu oynat" }).click();
  await expect(videos.locator("video")).toHaveAttribute("src", video.file_hd);

  // Temizlik
  await page.goto("/yonetim/videolar");
  page.once("dialog", (d) => void d.accept());
  const n = (await sql<{ n: number }>("SELECT count(*)::int AS n FROM videos"))[0].n;
  await page.getByRole("button", { name: `${n}. videoyu sil` }).click();
  await expect(row).toHaveCount(0);
});

test("boş ya da video olmayan yükleme 400 döner; depoda dosya kalmaz", async ({ page }) => {
  // Depodaki video dosyalari (DOSYA_KLASORU, scripts/e2e-db.mts); bos klasor sayilmaz.
  const root = join(process.env.DOSYA_KLASORU!, "video");
  const stored = () =>
    existsSync(root)
      ? readdirSync(root, { recursive: true, withFileTypes: true })
          .filter((entry) => entry.isFile())
          .map((entry) => join(entry.parentPath, entry.name))
          .sort()
      : [];
  const before = stored();
  await panelLogin(page);
  const upload = (name: string, data: Buffer) =>
    page.request.post("/api/yonetim/video-yukle", { headers: { "x-dosya-adi": name, "content-type": "application/octet-stream" }, data });

  const empty = await upload("bos.mp4", Buffer.alloc(0));
  expect([empty.status(), (await empty.json()).error]).toEqual([400, tr.panel.invalidRequest]);
  // Bozuk kodlanmis dosya adi 400 (kod incelemesi 2.7; once 500 veriyordu).
  const badName = await upload("%E0%A4%A.mp4", Buffer.from("x"));
  expect([badName.status(), (await badName.json()).error]).toEqual([400, tr.panel.invalidRequest]);
  const text = await upload("yazi.mp4", Buffer.from("video degil, duz yazi"));
  expect([text.status(), (await text.json()).error]).toEqual([400, uploadTypeError("video")]);
  expect(stored()).toEqual(before);
});

test("oturumsuz kayıt reddedilir", async ({ request }) => {
  const answer = await request.post("/api/yonetim/icerik/video", { data: { source: "youtube", youtubeId: "abcdefghijk" } });
  expect([answer.status(), (await answer.json()).error]).toEqual([401, tr.panel.sessionEnded]);
});
