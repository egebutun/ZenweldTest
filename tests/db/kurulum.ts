import { Pool } from "pg";
import { resetDatabase } from "../../packages/db/src/migrate";
import { testDatabaseUrl } from "./ortak";

/**
 * Test veritabanini siler ve gecis betiklerini bastan calistirir.
 * Hata nedeni ekrana ayrica yazilir: Vitest kurulum hatasini gosterirken
 * kendisi hata verip mesaji yutuyor ("Startup Error").
 */
export default async function setup(): Promise<void> {
  try {
    const pool = new Pool({ connectionString: testDatabaseUrl() });
    try {
      await resetDatabase(pool);
    } finally {
      await pool.end();
    }
  } catch (error) {
    console.error(`\nVeritabanı testleri başlamadı: ${error instanceof Error ? error.message : String(error)}\n`);
    throw error;
  }
}
