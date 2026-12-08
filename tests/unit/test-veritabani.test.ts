import { describe, expect, it } from "vitest";
import { e2eDatabaseUrl, sameDatabase, testDatabaseProblem } from "../test-veritabani";
import { isLocalDatabaseUrl } from "../../packages/db/src/local-database";

/*
 * TEST VERITABANININ DENETIMI (tests/test-veritabani.ts): test:db ve
 * test:e2e:db veritabanini siler; yalnizca bu bilgisayardaki, adinda
 * "test" gecen ve DATABASE_URL olmayan veritabani kabul edilir.
 */

const DEV = "postgres://zenweld:zenweld@localhost:5432/zenweld";

describe("test veritabanının denetimi", () => {
  it("bilgisayardaki, adında test geçen veritabanı kabul edilir", () => {
    for (const url of [
      "postgres://zenweld:zenweld@localhost:5432/zenweld_test",
      "postgresql://zenweld:zenweld@127.0.0.1/zenweld_test_e2e",
      "postgres://zenweld:zenweld@[::1]:5432/test",
      "postgres://zenweld:zenweld@LOCALHOST:5432/Zenweld_TEST",
    ]) {
      expect(testDatabaseProblem(url, DEV)).toBeNull();
    }
    // DATABASE_URL tanımsız da olabilir.
    expect(testDatabaseProblem("postgres://zenweld:zenweld@localhost:5432/zenweld_test", undefined)).toBeNull();
  });

  it("tanımsız ya da PostgreSQL adresi olmayan adres reddedilir", () => {
    expect(testDatabaseProblem(undefined, DEV)).toMatch(/tanımlı değil/);
    expect(testDatabaseProblem("", DEV)).toMatch(/tanımlı değil/);
    expect(testDatabaseProblem("mysql://localhost/zenweld_test", DEV)).toMatch(/PostgreSQL adresi değil/);
    expect(testDatabaseProblem("postgres://zenweld:zenweld@localhost:5432/", DEV)).toMatch(/PostgreSQL adresi değil/);
    expect(testDatabaseProblem("zenweld_test", DEV)).toMatch(/PostgreSQL adresi değil/);
  });

  it("uzaktaki veritabanı reddedilir (adında test geçse de)", () => {
    for (const host of ["db.zenweld.com", "10.0.0.5", "localhost.ornek.com", "127.0.0.2"]) {
      expect(testDatabaseProblem(`postgres://u:p@${host}:5432/zenweld_test`, DEV)).toMatch(/yalnızca bu bilgisayarda/);
    }
  });

  it("sunucuyu, portu ya da adı değiştiren sorgu ayarı reddedilir (pg adresteki sunucu yerine onu kullanır)", () => {
    for (const query of ["host=prod.example.com", "hostaddr=203.0.113.5", "port=6543", "dbname=zenweld", "database=zenweld", "sslmode=disable&host=prod.example.com"]) {
      expect(testDatabaseProblem(`postgres://zenweld:zenweld@localhost:5432/zenweld_test?${query}`, DEV), query).toMatch(/değiştiren ayar/);
    }
    // Baska sorgu ayarlari (sslmode gibi) sorun degil.
    expect(testDatabaseProblem("postgres://zenweld:zenweld@localhost:5432/zenweld_test?sslmode=disable", DEV)).toBeNull();
  });

  it("adında test geçmeyen veritabanı reddedilir", () => {
    for (const name of ["zenweld", "zenweld_canli", "contest", "zenweldtest", "testler"]) {
      expect(testDatabaseProblem(`postgres://u:p@localhost:5432/${name}`, DEV)).toMatch(/adında "test" geçmeli/);
    }
  });

  it("DATABASE_URL ile aynı veritabanı reddedilir: localhost ile 127.0.0.1 ve varsayılan port aynı sayılır", () => {
    const main = "postgres://a:b@localhost:5432/zenweld_test";
    expect(testDatabaseProblem("postgres://c:d@127.0.0.1/zenweld_test", main)).toMatch(/DATABASE_URL ile aynı/);
    expect(testDatabaseProblem("postgres://c:d@localhost:5432/zenweld_test?sslmode=disable", main)).toMatch(/DATABASE_URL ile aynı/);
    // Başka port ya da başka ad: başka veritabanı.
    expect(testDatabaseProblem("postgres://c:d@localhost:5433/zenweld_test", main)).toBeNull();
    expect(testDatabaseProblem("postgres://c:d@localhost:5432/zenweld_test_e2e", main)).toBeNull();
  });

  it("iki test türü ayrı veritabanı: test:e2e:db kendi adresini ya da adın sonuna _e2e eklenmişini kullanır", () => {
    const base = "postgres://zenweld:zenweld@localhost:5432/zenweld_test";
    expect(e2eDatabaseUrl({ TEST_DATABASE_URL: base })).toBe("postgres://zenweld:zenweld@localhost:5432/zenweld_test_e2e");
    expect(e2eDatabaseUrl({ TEST_DATABASE_URL: `${base}?sslmode=disable` })).toBe(
      "postgres://zenweld:zenweld@localhost:5432/zenweld_test_e2e?sslmode=disable",
    );
    expect(e2eDatabaseUrl({ TEST_DATABASE_URL: base, TEST_E2E_DATABASE_URL: "postgres://a:b@localhost/e2e_test" })).toBe(
      "postgres://a:b@localhost/e2e_test",
    );
    expect(e2eDatabaseUrl({})).toBeUndefined();
    expect(testDatabaseProblem(e2eDatabaseUrl({ TEST_DATABASE_URL: base }), DEV)).toBeNull();
    // Ayni veritabani mi: sunucu, port ve ad.
    expect(sameDatabase(base, "postgres://x:y@127.0.0.1/zenweld_test")).toBe(true);
    expect(sameDatabase(base, e2eDatabaseUrl({ TEST_DATABASE_URL: base }))).toBe(false);
    expect(sameDatabase(base, undefined)).toBe(false);
  });
});

describe("db:reset, db:seed ve db:yukle: yalnızca bu bilgisayardaki veritabanı", () => {
  it("localhost, 127.0.0.1 ve [::1] kabul edilir; kullanıcı adı olmasa da", () => {
    for (const url of [
      "postgres://zenweld:zenweld@localhost:5432/zenweld",
      "postgresql://u:p@127.0.0.1/zenweld",
      "postgres://u:p@[::1]:5432/zenweld",
      "postgres://LOCALHOST/zenweld",
      "postgres://localhost/zenweld?sslmode=disable",
    ]) {
      expect(isLocalDatabaseUrl(url), url).toBe(true);
    }
  });

  it("uzak sunucu, sunucuyu değiştiren sorgu ayarı, başka adres türü ve bozuk adres reddedilir", () => {
    for (const url of [
      undefined,
      "",
      "postgres://u:p@db.example.com:5432/zenweld",
      "postgres://u:p@localhost.example.com/zenweld",
      "postgres://u:p@localhost/zenweld?host=db.example.com",
      "postgres://u:p@localhost/zenweld?hostaddr=10.0.0.5",
      "postgres://u:p@localhost/zenweld?port=6543",
      "postgres://u:p@localhost/zenweld?dbname=canli",
      "mysql://u:p@localhost/zenweld",
      "localhost/zenweld",
    ]) {
      expect(isLocalDatabaseUrl(url), String(url)).toBe(false);
    }
  });
});
