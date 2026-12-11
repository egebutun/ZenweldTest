import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * POSTA KUTUSUNUN PORTU (IMAP_PORT; packages/db › mailbox.ts; KARARLAR
 * K-116; docs/SUNUCU.md › 2)
 *
 * Bossa 993. Gecersizse (1-65535 arasi tam sayi degil) o kutu okunmaz;
 * 993 denenmez: okuma "IMAP_PORT gecersiz: <deger>" nedeniyle hata verir,
 * neden kutunun son okuma durumuna (panel) yazilir ve sunucu kaydina bir
 * kez yazilir. Diger kutular okunmaya devam eder. Veritabani ve IMAP
 * baglantisi burada taklit edilir; IMAP sunucusuna baglanilmaz.
 */

/** Kurulan IMAP baglantilarinin ayarlari; baglanti hep "baglanti yok" hatasi verir. */
const imap = vi.hoisted(() => ({ opened: [] as { host: string; port: number; secure: boolean }[] }));
vi.mock("imapflow", () => ({
  ImapFlow: class {
    constructor(options: { host: string; port: number; secure: boolean }) {
      imap.opened.push({ host: options.host, port: options.port, secure: options.secure });
    }
    async connect() {
      throw new Error("baglanti yok");
    }
  },
}));

const emails = vi.hoisted(() => ({ saved: [] as { mailbox: string; lastError?: string }[] }));
vi.mock("../../packages/db/src/emails", () => ({
  importIncomingEmail: async () => ({ status: "imported" }),
  readMailboxStates: async () => [],
  saveMailboxState: async (_db: unknown, state: { mailbox: string; lastError?: string }) => {
    emails.saved.push(state);
  },
  senderAddresses: async () => [],
}));

const { mailboxSourcesFromEnv, readMailboxes } = await import("../../packages/db/src/mailbox");

const BOX = { IMAP_HOST: "imap.ornek.com", IMAP_USER: "info@zenweld.com", IMAP_PASSWORD: "x" };
const db = {} as Parameters<typeof readMailboxes>[0];
const noop = async () => {};

const log = vi.spyOn(console, "error").mockImplementation(() => {});
beforeEach(() => {
  emails.saved.length = 0;
  imap.opened.length = 0;
  log.mockClear();
});
afterAll(() => {
  log.mockRestore();
});

describe("posta kutusunun portu (IMAP_PORT)", () => {
  it("boşsa 993, 1-65535 arası tam sayı kabul edilir; sunucu kaydına bir şey yazılmaz", async () => {
    const cases: [string | undefined, number][] = [
      [undefined, 993],
      ["", 993],
      ["  ", 993],
      ["1", 1],
      ["143", 143],
      [" 993 ", 993],
      ["65535", 65535],
    ];
    for (const [port, expected] of cases) {
      const sources = mailboxSourcesFromEnv({ ...BOX, IMAP_PORT: port });
      expect(sources.map((s) => s.key), String(port)).toEqual(["imap:info@zenweld.com/INBOX"]);
      await expect(sources[0]?.read({ lastUid: 0 }, noop, noop)).rejects.toThrow("baglanti yok");
      expect(imap.opened.at(-1), String(port)).toEqual({ host: "imap.ornek.com", port: expected, secure: expected === 993 });
    }
    expect(log).not.toHaveBeenCalled();
  });

  it("geçersizse kutu okunmaz, okuma nedenini taşır (993 denenmez)", async () => {
    for (const port of ["143a", "0", "65536", "-1", "993.0", "0x3E1", "iki"]) {
      const [source] = mailboxSourcesFromEnv({ ...BOX, IMAP_KLASOR: "Gelen", IMAP_PORT: port });
      expect(source?.key).toBe("imap:info@zenweld.com/Gelen");
      await expect(source?.read({ lastUid: 0 }, noop, noop), port).rejects.toThrow(`IMAP_PORT geçersiz: ${port} (1-65535 arası tam sayı olmalı)`);
    }
    expect(imap.opened).toEqual([]);
  });

  it("neden kutunun son okuma durumuna yazılır, diğer kutular okunmaya devam eder; sunucu kaydına bir kez", async () => {
    const dir = await mkdtemp(join(tmpdir(), "zenweld-posta-ayari-"));
    try {
      const env = {
        ...BOX,
        IMAP_PORT: "143b",
        IMAP_HOST_2: "imap.ornek.com",
        IMAP_USER_2: "servis@zenweld.com",
        IMAP_PASSWORD_2: "y",
        IMAP_PORT_2: "70000",
        POSTA_KLASORU: dir,
      };
      const sources = mailboxSourcesFromEnv(env);
      mailboxSourcesFromEnv(env);
      expect(log.mock.calls.map((c) => String(c[0]))).toEqual([
        "Posta kutusu okunmuyor (info@zenweld.com): IMAP_PORT geçersiz: 143b (1-65535 arası tam sayı olmalı).",
        "Posta kutusu okunmuyor (servis@zenweld.com): IMAP_PORT_2 geçersiz: 70000 (1-65535 arası tam sayı olmalı).",
      ]);

      const runs = await readMailboxes(db, sources, ["info@zenweld.com"]);
      expect(runs).toEqual([
        { mailbox: "imap:info@zenweld.com/INBOX", read: 0, imported: 0, error: "IMAP_PORT geçersiz: 143b (1-65535 arası tam sayı olmalı)" },
        { mailbox: "imap:servis@zenweld.com/INBOX", read: 0, imported: 0, error: "IMAP_PORT_2 geçersiz: 70000 (1-65535 arası tam sayı olmalı)" },
        { mailbox: `klasor:${dir}`, read: 0, imported: 0 },
      ]);
      expect(emails.saved.map(({ mailbox, lastError }) => ({ mailbox, lastError }))).toEqual([
        { mailbox: "imap:info@zenweld.com/INBOX", lastError: "IMAP_PORT geçersiz: 143b (1-65535 arası tam sayı olmalı)" },
        { mailbox: "imap:servis@zenweld.com/INBOX", lastError: "IMAP_PORT_2 geçersiz: 70000 (1-65535 arası tam sayı olmalı)" },
        { mailbox: `klasor:${dir}`, lastError: undefined },
      ]);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
