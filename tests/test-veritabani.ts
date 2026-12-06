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
 *   karsilastirilir; localhost ile 127.0.0.1 ayni sayilir),
 * - adreste sunucuyu, portu ya da adi degistiren sorgu ayari olmamali
 *   (`?host=…`: pg baglanirken adresteki sunucunun yerine onu kullanir;
 *   denetim localhost gorup uzak sunucudaki veritabanini sildirmesin).
 *
 * Sorun varsa nedeni doner; yoksa null.
 *
 * Iki test turu ayri veritabani kullanir (ayni anda calisinca birbirini
 * bozmasin): test:e2e:db TEST_E2E_DATABASE_URL'i, o bossa
 * TEST_DATABASE_URL'deki adin sonuna _e2e eklenmisini kullanir.
 */

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** pg'nin adresteki sunucu, port ya da ad yerine kullandigi sorgu ayarlari. */
const REDIRECTING_PARAMS = ["host", "hostaddr", "port", "dbname", "database"];

/** Adreste sunucuyu, portu ya da adi degistiren sorgu ayari var mi. */
const redirects = (url: string) => {
  try {
    const params = new URL(url).searchParams;
    return REDIRECTING_PARAMS.some((key) => params.has(key));
  } catch {
    return false;
  }
};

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

/** Iki adres ayni veritabanini mi gosteriyor (sunucu, port ve ad). */
export function sameDatabase(a: string | undefined, b: string | undefined): boolean {
  const x = a ? target(a) : null;
  const y = b ? target(b) : null;
  return !!x && !!y && x.host === y.host && x.port === y.port && x.name === y.name;
}

/** test:e2e:db'nin veritabani: TEST_E2E_DATABASE_URL, yoksa TEST_DATABASE_URL'in adina _e2e eklenmisi. */
export function e2eDatabaseUrl(env: Record<string, string | undefined>): string | undefined {
  if (env.TEST_E2E_DATABASE_URL) return env.TEST_E2E_DATABASE_URL;
  if (!env.TEST_DATABASE_URL) return undefined;
  try {
    const url = new URL(env.TEST_DATABASE_URL);
    url.pathname = `${url.pathname.replace(/\/$/, "")}_e2e`;
    return url.toString();
  } catch {
    return env.TEST_DATABASE_URL;
  }
}

export function testDatabaseProblem(url: string | undefined, databaseUrl: string | undefined): string | null {
  if (!url) return "TEST_DATABASE_URL tanımlı değil (README › Veritabanı).";
  const test = target(url);
  if (!test?.name) return "TEST_DATABASE_URL bir PostgreSQL adresi değil (ör. postgres://zenweld:zenweld@localhost:5432/zenweld_test).";
  if (redirects(url)) {
    return `Test veritabanının adresinde sunucuyu, portu ya da adı değiştiren ayar (?${REDIRECTING_PARAMS.join("=, ?")}=) olamaz: testler veritabanını siler.`;
  }
  if (test.host !== "localhost") return "Test veritabanı yalnızca bu bilgisayarda olabilir (localhost): testler veritabanını siler.";
  if (!/(^|_)test(_|$)/i.test(test.name)) {
    return `Test veritabanının adında "test" geçmeli (ör. zenweld_test): testler veritabanını siler, "${test.name}" silinmedi.`;
  }
  if (sameDatabase(url, databaseUrl)) {
    return "TEST_DATABASE_URL, DATABASE_URL ile aynı veritabanını gösteriyor: testler veritabanını siler.";
  }
  return null;
}
