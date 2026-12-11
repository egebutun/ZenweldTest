import { spawn, type ChildProcess } from "node:child_process";
import { tr } from "@zenweld/i18n";
import { EXTERNAL_SERVICES_OFF } from "../test-ortam";
import { field } from "../e2e/yardimci";
import { expect, test } from "./yardimci";

/*
 * VERITABANI KAPALIYKEN (docs/SUNUCU.md › 6): ayni derleme (.next-db) ikinci
 * bir sunucuda, baglanti kabul etmeyen bir veritabani adresiyle acilir.
 * - Onbellekteki sayfalar acilmaya devam eder.
 * - Veritabanina giden uclar beklemeden (baglanti bekleme siniri icinde)
 *   500 doner; sunucu cokmez.
 * - Formdaki ziyaretci "iletilemedi" uyarisini gorur, "gonderildi" degil.
 */
const PORT = 3101;
const BASE = `http://localhost:${PORT}`;
let server: ChildProcess | undefined;

test.use({ baseURL: BASE });

test.beforeAll(async () => {
  test.setTimeout(90_000);
  server = spawn("npm", ["run", "start", "--workspace", "apps/zenweld-web", "--", "-p", String(PORT)], {
    env: {
      ...process.env,
      ...EXTERNAL_SERVICES_OFF,
      DATA_SOURCE: "database",
      NEXT_DIST_DIR: ".next-db",
      // 1. port: baglanti hemen reddedilir (veritabani kapali).
      DATABASE_URL: "postgres://yok:yok@127.0.0.1:1/yok",
      VERITABANI_BAGLANTI_BEKLEME_SN: "2",
    },
    stdio: "ignore",
    detached: true,
  });
  await expect
    .poll(
      async () => {
        try {
          return (await fetch(BASE)).status;
        } catch {
          return 0;
        }
      },
      { timeout: 60_000 },
    )
    .toBe(200);
});

test.afterAll(() => {
  // npm, next'i alt surec olarak acar: butun grup kapatilir.
  if (server?.pid) process.kill(-server.pid, "SIGTERM");
});

test("önbellekteki sayfalar açılır; veritabanına giden uçlar beklemeden 500 döner; sunucu çökmez", async ({ request }) => {
  for (const path of ["/", "/hakkimizda"]) expect((await request.get(path)).status(), path).toBe(200);

  const timed = async (call: () => Promise<{ status(): number }>) => {
    const started = Date.now();
    const status = (await call()).status();
    return { status, fast: Date.now() - started < 5_000 };
  };
  const dealer = { company: "Firma", city: "Konya", contactName: "Ad", phone: "05551112233", email: "a@ornek.com" };
  expect(await timed(() => request.post("/api/bayilik", { data: dealer }))).toEqual({ status: 500, fast: true });
  expect(await timed(() => request.get("/api/formlar/servis-durum?kod=SRV-2026-0001&tel=1234"))).toEqual({ status: 500, fast: true });
  expect(await timed(() => request.post("/api/uyelik/giris", { data: { email: "a@ornek.com", password: "uzun-sifre-1" } }))).toEqual({
    status: 500,
    fast: true,
  });
  // Hatalardan sonra sunucu hala yanit veriyor.
  expect((await request.get("/")).status()).toBe(200);
});

test("bayilik formu: ziyaretçi “iletilemedi” uyarısını görür, “gönderildi” görmez", async ({ page }) => {
  await page.goto("/bayilik-basvurusu");
  const main = page.locator("main");
  await field(main, "Firma Unvanı").fill("Deneme Firma");
  await field(main, "Şehir").fill("Konya");
  await field(main, "Yetkili Kişi").fill("Deneme Kişi");
  await field(main, "Telefon").fill("05551112233");
  await field(main, "E-posta").fill("deneme@ornek.com");
  await main.getByRole("button", { name: tr.dealerApply.send, exact: true }).click();
  await expect(main.getByText(tr.dealerApply.sendError)).toBeVisible();
  await expect(main.getByText(tr.dealerApply.thanksTitle)).toHaveCount(0);
});
