import "./env";
import { createDb } from "../src/client";
import { isLocalDatabaseUrl, LOCAL_ONLY_HINT } from "../src/local-database";
import { resetDatabase } from "../src/migrate";

/**
 * npm run db:reset — bilgisayardaki veritabanini siler ve tablolari bastan
 * kurar. Canli ya da deneme sunucusunda calistirilmaz.
 */
const url = process.env.DATABASE_URL ?? "";
if (!isLocalDatabaseUrl(url)) {
  console.error(`db:reset yalnızca bilgisayardaki veritabanında çalışır. ${LOCAL_ONLY_HINT}`);
  process.exit(1);
}
const { pool } = createDb(url);
try {
  await resetDatabase(pool);
  console.log("Veritabanı sıfırlandı ve tablolar baştan kuruldu.");
} finally {
  await pool.end();
}
