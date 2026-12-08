import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import { escapeIdentifier, Pool } from "pg";
import { createSeedDatabase } from "@zenweld/data";
import { hashPassword } from "../packages/auth/src/server/password";
import { resetDatabase } from "../packages/db/src/migrate";
import * as schema from "../packages/db/src/schema";
import { seedDatabase } from "../packages/db/src/seed";
import { addListVolume } from "../tests/liste-hacmi";
import { EXTERNAL_SERVICES_OFF } from "../tests/test-ortam";
import { e2eDatabaseUrl, sameDatabase, testDatabaseProblem } from "../tests/test-veritabani";

/**
 * npm run test:e2e:db [playwright secenekleri]
 *
 * VERITABANI MODUNUN TARAYICI TESTLERI (Asama 3.7, KARARLAR K-88)
 *
 * 1. Kendi test veritabanini (TEST_E2E_DATABASE_URL; bossa
 *    TEST_DATABASE_URL'in adina _e2e eklenmisi) silip bastan kurar ve ornek
 *    veriyi, panel listelerinin sayfalama testleri icin ek kayitlarla
 *    (tests/liste-hacmi.ts) yukler. Veritabani yoksa olusturulur.
 * 2. Siteyi veritabani moduyla ayri bir klasore derler (.next-db; demo
 *    derlemesi .next bozulmaz).
 * 3. tests/e2e-db altindaki testleri bu siteyle calistirir (port 3100).
 *
 * Calisan PostgreSQL ve TEST_DATABASE_URL gerekir (README › Veritabani).
 * test:db'den ayri veritabani kullanir; ikisi ayni anda calisabilir.
 * Site .env.local'daki gercek e-posta, posta kutusu ve odeme anahtarlarini
 * kullanmaz (tests/test-ortam.ts).
 */
const root = fileURLToPath(new URL("..", import.meta.url));
const app = `${root}apps/zenweld-web`;
const envFile = `${app}/.env.local`;
if (existsSync(envFile)) process.loadEnvFile(envFile);

const url = e2eDatabaseUrl(process.env) ?? "";
// Yalnizca bu bilgisayardaki, adinda "test" gecen ve DATABASE_URL olmayan veritabani (tests/test-veritabani.ts).
const problem = testDatabaseProblem(url, process.env.DATABASE_URL);
if (problem) fail(problem.replace("TEST_DATABASE_URL", "test:e2e:db'nin veritabanı"));
if (sameDatabase(url, process.env.TEST_DATABASE_URL)) {
  fail("TEST_E2E_DATABASE_URL, TEST_DATABASE_URL ile aynı olamaz: iki test türü ayrı veritabanı kullanır.");
}

console.log("1/3 Test veritabanı sıfırlanıp örnek veri yükleniyor…");
await createIfMissing(url);
const pool = new Pool({ connectionString: url });
try {
  await resetDatabase(pool);
  // Ornek veri ve panel listelerinin sayfalama testleri icin 50'den fazla kayit (tests/liste-hacmi.ts).
  const data = createSeedDatabase();
  addListVolume(data);
  await drizzle(pool, { schema }).transaction((tx) => seedDatabase(tx, data, hashPassword));
} finally {
  await pool.end();
}

// Testler yenileme ve SAP uclarini kullanir; her calistirmada yeni
// anahtarlar. SAP stogu testin yazdigi deneme dosyasindan okunur; SAP'a
// aktarilan siparisler deneme dosyasina, panelde yuklenen dosyalar gecici
// bir klasore (dosya deposu) yazilir. Posta kutusu, testin .eml dosyasi
// koydugu gecici klasordur (deneme parcasi).
const env = {
  ...process.env,
  ...EXTERNAL_SERVICES_OFF,
  DATA_SOURCE: "database",
  DATABASE_URL: url,
  // Testler (tests/e2e-db/yardimci.ts, playwright.db.config.ts) veritabanini bu adla okur.
  TEST_DATABASE_URL: url,
  NEXT_DIST_DIR: ".next-db",
  // Veritabani modunda derleme site adresi ister (kod incelemesi 12.9); test
  // sitesinin kendi adresi (playwright.db.config.ts › PORT).
  NEXT_PUBLIC_SITE_URL: "http://localhost:3100",
  REVALIDATE_SECRET: randomUUID(),
  CRON_SECRET: randomUUID(),
  SAP_STOK_DOSYASI: join(tmpdir(), `zenweld-e2e-sap-stok-${process.pid}.csv`),
  SAP_SIPARIS_DOSYASI: join(tmpdir(), `zenweld-e2e-sap-siparis-${process.pid}.jsonl`),
  SAP_SERI_DOSYASI: join(tmpdir(), `zenweld-e2e-sap-seri-${process.pid}.csv`),
  DOSYA_KLASORU: join(tmpdir(), `zenweld-e2e-dosyalar-${process.pid}`),
  POSTA_KLASORU: join(tmpdir(), `zenweld-e2e-posta-${process.pid}`),
};
mkdirSync(env.POSTA_KLASORU, { recursive: true });

// Next ayri klasore derlerken bu iki dosyayi o klasore gore yeniden yazar;
// derlemeden sonra eski haline dondurulur (Git'te degisiklik gorunmesin).
const kept = ["tsconfig.json", "next-env.d.ts"].map((file) => [`${app}/${file}`, readFileSync(`${app}/${file}`, "utf8")] as const);
let restored = false;
function restoreAppFiles(): void {
  if (restored) return;
  restored = true;
  for (const [file, text] of kept) writeFileSync(file, text);
}
/** Gecici dosya ve klasorler silinir. */
function removeTempFiles(): void {
  rmSync(env.SAP_STOK_DOSYASI, { force: true });
  rmSync(env.SAP_SIPARIS_DOSYASI, { force: true });
  rmSync(env.SAP_SERI_DOSYASI, { force: true });
  rmSync(env.DOSYA_KLASORU, { recursive: true, force: true });
  rmSync(env.POSTA_KLASORU, { recursive: true, force: true });
}
// Derleme basarisiz olsa, komut yarida kesilse (Ctrl+C) de dosyalar geri
// yazilir, gecici klasorler silinir (kod incelemesi 11.9).
process.on("exit", () => {
  restoreAppFiles();
  removeTempFiles();
});
process.on("SIGINT", () => process.exit(130));
process.on("SIGTERM", () => process.exit(143));

console.log("2/3 Site veritabanı moduyla derleniyor (.next-db)…");
const build = spawnSync("npx", ["next", "build"], { cwd: app, env, stdio: "inherit" });
restoreAppFiles();
if (build.status !== 0) fail("Derleme başarısız.");

console.log("3/3 Tarayıcı testleri (veritabanı modu)…");
const run = spawnSync("npx", ["playwright", "test", "-c", "playwright.db.config.ts", ...process.argv.slice(2)], {
  cwd: root,
  env,
  stdio: "inherit",
});
process.exit(run.status ?? 1);

/** Test veritabani yoksa ayni sunucuda olusturur (adres yukarida denetlendi). */
async function createIfMissing(target: string): Promise<void> {
  const probe = new Pool({ connectionString: target });
  try {
    await probe.query("SELECT 1");
    return;
  } catch (error) {
    if ((error as { code?: string }).code !== "3D000") throw error;
  } finally {
    await probe.end();
  }
  const server = new URL(target);
  const name = decodeURIComponent(server.pathname.replace(/^\//, ""));
  server.pathname = "/postgres";
  const admin = new Pool({ connectionString: server.toString() });
  try {
    await admin.query(`CREATE DATABASE ${escapeIdentifier(name)}`);
    console.log(`Test veritabanı oluşturuldu: ${name}`);
  } finally {
    await admin.end();
  }
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}
