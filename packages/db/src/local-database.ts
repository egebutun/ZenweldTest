/**
 * Veritabani adresi bu bilgisayardaki veritabanini mi gosteriyor
 * (db:reset, db:seed, db:yukle ve testlerin veritabani denetimi).
 *
 * Siki bakilir (db:reset veri siler):
 * - adres bir PostgreSQL adresi olmali,
 * - sunucu localhost, 127.0.0.1 ya da [::1] olmali,
 * - adreste sunucuyu, portu ya da adi degistiren sorgu ayari olmamali
 *   (`?host=…`: pg baglanirken adresteki sunucunun yerine onu kullanir;
 *   denetim localhost gorup uzak sunucudaki veritabanini sildirmesin).
 */

export const LOCAL_HOSTS: ReadonlySet<string> = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** pg'nin adresteki sunucu, port ya da ad yerine kullandigi sorgu ayarlari. */
export const REDIRECTING_PARAMS = ["host", "hostaddr", "port", "dbname", "database"];

/** Adreste sunucuyu, portu ya da adi degistiren sorgu ayari var mi. */
export function redirectsConnection(url: string): boolean {
  try {
    const params = new URL(url).searchParams;
    return REDIRECTING_PARAMS.some((key) => params.has(key));
  } catch {
    return false;
  }
}

/** Adres bu bilgisayardaki bir PostgreSQL veritabanini mi gosteriyor (yukaridaki kurallar). */
export function isLocalDatabaseUrl(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") return false;
    return LOCAL_HOSTS.has(parsed.hostname.toLowerCase()) && !redirectsConnection(url);
  } catch {
    return false;
  }
}

/** db:reset ve db:seed'in reddederken yazdigi aciklama. */
export const LOCAL_ONLY_HINT =
  "DATABASE_URL bu bilgisayarı göstermeli: localhost, 127.0.0.1 ya da [::1]; adreste sunucuyu, portu ya da adı değiştiren ayar (?host= gibi) olamaz.";
