/**
 * TEST VERITABANININ DENETIMI (npm run test:db ve test:e2e:db)
 *
 * Iki test turu da TEST_DATABASE_URL'deki veritabanini siler ve bastan
 * kurar. Yanlis yazilmis bir ayar uzaktaki (canli, deneme) ya da
 * gelistirme veritabanini silmesin diye test baslamadan once:
 *
 * - adres bir PostgreSQL adresi olmali,
 * - veritabani bu bilgisayarda olmali (localhost, 127.0.0.1, ::1),
 * - veritabaninin adinda "test" ayri bir parca olarak gecmeli
 *   (zenweld_test, zenweld_test_e2e; "zenweld" ya da "contest" olmaz),
 * - DATABASE_URL ile ayni veritabanini gostermemeli (sunucu, port ve ad
 *   karsilastirilir; localhost ile 127.0.0.1 ayni sayilir).
 *
 * Sorun varsa nedeni doner; yoksa null.
 */

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

interface Target {
  host: string;
  port: string;
  name: string;
}

function target(url: string): Target | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") return null;
    const host = parsed.hostname.toLowerCase();
    return {
      host: LOCAL_HOSTS.has(host) ? "localhost" : host,
      port: parsed.port || "5432",
      name: decodeURIComponent(parsed.pathname.replace(/^\//, "")),
    };
  } catch {
    return null;
  }
}

export function testDatabaseProblem(url: string | undefined, databaseUrl: string | undefined): string | null {
  if (!url) return "TEST_DATABASE_URL tanımlı değil (README › Veritabanı).";
  const test = target(url);
  if (!test?.name) return "TEST_DATABASE_URL bir PostgreSQL adresi değil (ör. postgres://zenweld:zenweld@localhost:5432/zenweld_test).";
  if (test.host !== "localhost") return "Test veritabanı yalnızca bu bilgisayarda olabilir (localhost): testler veritabanını siler.";
  if (!/(^|_)test(_|$)/i.test(test.name)) {
    return `Test veritabanının adında "test" geçmeli (ör. zenweld_test): testler veritabanını siler, "${test.name}" silinmedi.`;
  }
  const main = databaseUrl ? target(databaseUrl) : null;
  if (main && main.host === test.host && main.port === test.port && main.name === test.name) {
    return "TEST_DATABASE_URL, DATABASE_URL ile aynı veritabanını gösteriyor: testler veritabanını siler.";
  }
  return null;
}
