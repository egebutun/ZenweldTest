import "./env";
import { sql } from "drizzle-orm";
import { createSeedDatabase } from "@zenweld/data";
// Dosyasindan alinir: ESM betigi paketin "export *" ile verdigi adi goremez.
import { hashPassword } from "../../auth/src/server/password";
import { createDb } from "../src/client";
import { isLocalDatabaseUrl, LOCAL_ONLY_HINT } from "../src/local-database";
import { seedDatabase } from "../src/seed";
import { single } from "../src/rows";

/**
 * npm run db:seed — sitenin ornek verisini (packages/data) bilgisayardaki
 * bos veritabanina yukler. Ornek uyeler ve siparisler de yuklendigi icin
 * canli ya da deneme sunucusunda calistirilmaz; onlar icin: npm run db:yukle.
 */
const url = process.env.DATABASE_URL ?? "";
if (!isLocalDatabaseUrl(url)) {
  console.error(`db:seed yalnızca bilgisayardaki veritabanında çalışır. ${LOCAL_ONLY_HINT}`);
  process.exit(1);
}
const { db, pool } = createDb(url);
try {
  const { rows } = await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM products`);
  if (single(rows).n > 0) {
    console.error("Veritabanında kayıt var; örnek veri yalnızca boş veritabanına yüklenir. Önce: npm run db:reset");
    process.exit(1);
  }
  const counts = await db.transaction((tx) => seedDatabase(tx, createSeedDatabase(), hashPassword));
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  console.log(`Örnek veri yüklendi: ${total} satır, ${Object.keys(counts).length} tablo.`);
  for (const [table, n] of Object.entries(counts)) if (n > 0) console.log(`  ${table}: ${n}`);
} finally {
  await pool.end();
}
