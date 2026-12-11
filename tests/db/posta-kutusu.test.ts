import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool, type PoolClient } from "pg";
import { readEmailLog } from "../../packages/db/src";
import { logIncomingEmail, type EmailLogEntry } from "../../packages/db/src/email-log";
import { importIncomingEmail, readMailboxStates } from "../../packages/db/src/emails";
import { mailboxSourcesFromEnv, readMailboxes } from "../../packages/db/src/mailbox";
import { pgErrorCode } from "../../packages/db/src/panel";
import * as schema from "../../packages/db/src/schema";
import { closePool, inTransaction, testDatabaseUrl } from "./ortak";

/**
 * POSTA KUTUSU: HATALI E-POSTA VE AYNI ANDA OKUMA (kod incelemesi 3.7)
 *
 * Veritabaninin kabul etmedigi e-posta atlanir, kutu durmaz; NUL karakteri
 * atilir; ayni e-posta ikinci kez eklenmez. Veritabaninin reddi gercek
 * veritabaninda test islemini bozdugu icin "BOZUK" konulu e-postada
 * veritabani hatasi taklit edilir (aynı hata kodlariyla).
 */
vi.mock("../../packages/db/src/emails", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../packages/db/src/emails")>();
  return {
    ...real,
    importIncomingEmail: vi.fn(async (...args: Parameters<typeof real.importIncomingEmail>) => {
      const subject = args[1].subject;
      // drizzle veritabani hatasini sarar: metninde sorgu ve degerler (e-postanin metni) vardir.
      if (subject.includes("BOZUK")) {
        throw Object.assign(new Error("Failed query: insert into email_log …\nparams: gizli metin"), {
          cause: Object.assign(new Error('invalid byte sequence for encoding "UTF8": 0x00'), { code: "22021" }),
        });
      }
      if (subject.includes("BAGLANTI")) throw Object.assign(new Error("Connection terminated unexpectedly"), { code: "08006" });
      return real.importIncomingEmail(...args);
    }),
  };
});

type Db = NodePgDatabase<typeof schema>;
const T0 = new Date("2026-11-01T09:00:00.000Z");
const T1 = new Date("2026-11-02T09:00:00.000Z");
const T2 = new Date("2026-11-03T09:00:00.000Z");

afterAll(closePool);

async function withDb(run: (db: Db, client: PoolClient) => Promise<void>) {
  await inTransaction(async (client) => {
    await client.query(
      `INSERT INTO service_requests (id, code, product_name, reasons, complaint, company_name, address, city, district, email, phone, contact_name, contact_gsm, created_at, updated_at)
       VALUES ('sr-pk1', 'SRV-2026-9911', 'ForceMIG 200', '{onarim}', 'Ark yok', 'Firma', 'Adres', 'İzmir', 'Bornova', 'musteri@ornek.com', '1', 'Ali Veli', '1', $1, $1)`,
      [T0],
    );
    await run(drizzle(client, { schema }), client);
  });
}

const eml = (id: string, subject: string, body = "Metin") =>
  [`Message-ID: <${id}@ornek.com>`, "From: musteri@ornek.com", "To: info@zenweld.com", `Subject: ${subject}`, "", body].join("\r\n");

async function withFolder(run: (dir: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), "zw-posta-hata-"));
  try {
    await run(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

describe("Posta kutusu: hatalı e-posta", () => {
  it("veritabanının kabul etmediği e-posta atlanır, kutu durmaz; sayısı ve hatası okuma kaydına yazılır; sonraki okumada yeniden denenmez", async () => {
    await withFolder(async (dir) => {
      await writeFile(join(dir, "001.eml"), eml("h-1", "Talebim SRV-2026-9911"));
      await writeFile(join(dir, "002.eml"), eml("h-2", "BOZUK SRV-2026-9911"));
      await writeFile(join(dir, "003.eml"), eml("h-3", "Re: Talebim SRV-2026-9911"));
      const sources = mailboxSourcesFromEnv({ POSTA_KLASORU: dir });
      await withDb(async (db) => {
        expect(await readMailboxes(db, sources, ["info@zenweld.com"], T1)).toEqual([
          { mailbox: `klasor:${dir}`, read: 3, imported: 2, skipped: 1 },
        ]);
        expect(await readMailboxStates(db)).toMatchObject([
          { mailbox: `klasor:${dir}`, lastUid: 3, lastError: '1 e-posta alınamadı ve atlandı (veritabanı kabul etmedi): invalid byte sequence for encoding "UTF8": 0x00' },
        ]);
        // Sonraki okumada hatali e-posta yeniden gelmez; kutu temiz okunur.
        expect(await readMailboxes(db, sources, ["info@zenweld.com"], T2)).toEqual([{ mailbox: `klasor:${dir}`, read: 0, imported: 0 }]);
        expect((await readMailboxStates(db))[0].lastError).toBeUndefined();
      });
    });
  });

  it("bağlantı gibi geçici hatada e-posta atlanmaz: okuma durur, sonraki okumada aynı e-postadan devam eder", async () => {
    await withFolder(async (dir) => {
      await writeFile(join(dir, "001.eml"), eml("b-1", "Talebim SRV-2026-9911"));
      await writeFile(join(dir, "002.eml"), eml("b-2", "BAGLANTI SRV-2026-9911"));
      const sources = mailboxSourcesFromEnv({ POSTA_KLASORU: dir });
      await withDb(async (db) => {
        const [run] = await readMailboxes(db, sources, ["info@zenweld.com"], T1);
        expect(run).toMatchObject({ read: 1, imported: 1, error: "Connection terminated unexpectedly" });
        expect((await readMailboxStates(db))[0]).toMatchObject({ lastUid: 1 });
      });
    });
  });

  it("NUL karakteri metinden atılır; e-posta alınır", async () => {
    await withFolder(async (dir) => {
      await writeFile(join(dir, "001.eml"), eml("n-1", "Talebim SRV-2026-9911", "Makine\u0000 çalışmıyor."));
      const sources = mailboxSourcesFromEnv({ POSTA_KLASORU: dir });
      await withDb(async (db) => {
        expect(await readMailboxes(db, sources, ["info@zenweld.com"], T1)).toEqual([{ mailbox: `klasor:${dir}`, read: 1, imported: 1 }]);
        expect((await readEmailLog(db, { direction: "in" })).entries[0]).toMatchObject({ body: "Makine çalışmıyor." });
      });
    });
  });
});

describe("Posta kutusu: aynı anda iki okuma", () => {
  it("iki okuma aynı anda çalışınca (iki bağlantı, işlemsiz) her e-posta bir kez alınır; okunan yer sona gelir, hata yazılmaz", async () => {
    // Zamanlanmis okuma ile panelde "Simdi oku" ayni anda: ikisi de kutuyu
    // bastan okur; ayni e-postayi ikinci ekleyen sessizce atlar.
    const pool = new Pool({ connectionString: testDatabaseUrl(), max: 3 });
    const p = `${Date.now()}`.slice(-4);
    const code = `SRV-2099-${p}`;
    const ids = ["1", "2", "3"].map((n) => `<es-${p}-${n}@ornek.com>`);
    await withFolder(async (dir) => {
      const [a, b] = [await pool.connect(), await pool.connect()];
      const key = `klasor:${dir}`;
      try {
        await a.query(
          `INSERT INTO service_requests (id, code, product_name, reasons, complaint, company_name, address, city, district, email, phone, contact_name, contact_gsm, created_at, updated_at)
           VALUES ($1, $2, 'ForceMIG 200', '{onarim}', 'Ark yok', 'Firma', 'Adres', 'İzmir', 'Bornova', 'musteri@ornek.com', '1', 'Ali Veli', '1', $3, $3)`,
          [`sr-es-${p}`, code, T0],
        );
        for (const [i, id] of ids.entries()) {
          await writeFile(join(dir, `00${i + 1}.eml`), eml(id.slice(1, -"@ornek.com>".length), `Talebim ${code}`, `Metin ${i + 1}`));
        }
        const sources = mailboxSourcesFromEnv({ POSTA_KLASORU: dir });
        const runs = await Promise.all([a, b].map((c) => readMailboxes(drizzle(c, { schema }), sources, ["info@zenweld.com"], T1)));
        expect(runs.map((r) => r[0]?.error)).toEqual([undefined, undefined]);
        expect(runs.reduce((sum, r) => sum + (r[0]?.imported ?? 0), 0)).toBe(3);
        expect((await a.query("SELECT message_id FROM email_log WHERE message_id = ANY($1) ORDER BY message_id", [ids])).rows.map((r) => r.message_id)).toEqual(ids);
        expect((await a.query("SELECT last_uid::int AS last_uid, last_error FROM mailbox_state WHERE mailbox = $1", [key])).rows).toEqual([{ last_uid: 3, last_error: null }]);
      } finally {
        await a.query("DELETE FROM email_log WHERE message_id = ANY($1)", [ids]);
        await a.query("DELETE FROM mailbox_state WHERE mailbox = $1", [key]);
        await a.query("DELETE FROM service_requests WHERE id = $1", [`sr-es-${p}`]);
        a.release();
        b.release();
        await pool.end();
      }
    });
  });

  it("aynı e-posta ikinci kez eklenmez, hata da vermez (zamanlanmış okuma ile Şimdi oku çakışınca)", async () => {
    await withDb(async (db, client) => {
      const entry: EmailLogEntry = { type: "servis", subject: "Talebim", recipients: ["info@zenweld.com"], status: "received", messageId: "<cift@ornek.com>" };
      expect(await logIncomingEmail(db, entry, T1)).toEqual(expect.any(Number));
      expect(await logIncomingEmail(db, entry, T1)).toBeNull();
      expect((await client.query("SELECT count(*)::int AS n FROM email_log WHERE message_id = '<cift@ornek.com>'")).rows).toEqual([{ n: 1 }]);
      // Islem bozulmadi: sonraki sorgular calisir.
      const mail = { messageId: "<cift@ornek.com>", references: [], from: "musteri@ornek.com", to: ["info@zenweld.com"], subject: "Talebim SRV-2026-9911", text: "x", attachments: [] };
      expect(await importIncomingEmail(db, mail, [], T1)).toEqual({ status: "duplicate" });
    });
  });
});

describe("Veritabanı hata kodu", () => {
  it("drizzle'ın sardığı gerçek veritabanı hatasından kod okunur (atlama kararı buna bakar)", async () => {
    await withDb(async (db) => {
      const error = await db
        .insert(schema.serviceRequests)
        .values({ id: "sr-pk1" } as typeof schema.serviceRequests.$inferInsert)
        .then(() => null, (e: unknown) => e);
      // Eksik zorunlu kolon (23502) ya da ayni kimlik (23505): ikisi de 23 sinifi, "e-postanin kendisi" sayilir.
      expect(pgErrorCode(error)).toMatch(/^23/);
    });
  });
});
