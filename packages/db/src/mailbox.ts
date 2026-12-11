import { createReadStream } from "node:fs";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import type { Readable } from "node:stream";
import { ImapFlow } from "imapflow";
import { MailParser, type AddressObject, type HeaderValue } from "mailparser";
import { tr } from "@zenweld/i18n";
import { warnEnvOnce } from "@zenweld/utils";
import type { AuditDb } from "./audit";
import { importIncomingEmail, readMailboxStates, saveMailboxState, senderAddresses, type IncomingEmail } from "./emails";
import { pgErrorCode, pgErrorMessage } from "./panel";

/**
 * POSTA KUTUSU OKUMA (KARARLAR K-108'deki gibi degistirilebilir parca;
 * K-116; docs/SUNUCU.md › Posta kutusu)
 *
 * Zamanlanmis is (/api/posta/oku; npm run posta:oku) sitenin e-posta
 * adreslerinin posta kutusunu okur; yeni e-postalari packages/db ›
 * emails.ts › importIncomingEmail'e verir. Yalnizca sitenin e-postasina
 * yanit olan ya da kayit numarasi tasiyan e-posta panele alinir; okunan
 * e-posta kutuda oldugu gibi kalir (okundu isaretlenmez, silinmez).
 *
 * Kaynaklar sunucudaki ortam degiskenlerinden kurulur; baglanti bilgileri
 * panelde, veride ve tarayicida durmaz:
 * - IMAP (ilk parca): IMAP_HOST, IMAP_USER, IMAP_PASSWORD, istege bagli
 *   IMAP_PORT (993) ve IMAP_KLASOR (INBOX). Ikinci kutu ayni adlarin sonuna
 *   _2 eklenerek (IMAP_HOST_2 ...), ucuncusu _3 ile tanimlanir. IMAP_PORT
 *   gecersizse (1-65535 arasi tam sayi degil) o kutu okunmaz: okuma hata
 *   verir, nedeni kutunun son okuma durumunda (panel) ve sunucu kaydinda
 *   gorunur; 993 denenmez.
 * - Klasor (deneme parcasi): POSTA_KLASORU'ndeki .eml dosyalari ad
 *   sirasiyla okunur.
 * E-posta saglayicisi IMAP'e sifreyle izin vermiyorsa (Microsoft 365 gibi)
 * o saglayicinin parcasi eklenir (docs/YAPILACAKLAR.md › Sirketten
 * ogrenilecekler).
 *
 * Bellek (kod incelemesi 5.2): e-postalar tek tek, akis olarak okunur ve
 * cozulur; eklerin icerigi bellege alinmaz (yalnizca adlari). Okunan yer
 * her e-postadan sonra saklanir: okuma yarida kalirsa bir sonraki okuma
 * kaldigi yerden devam eder.
 */

/** Bir okumada kutu basina en fazla bu kadar e-posta (kalan bir sonraki okumada). */
const BATCH = 200;
/** Ilk okumada (ya da kutu yeniden kurulmussa) bu kadar gunluk e-posta okunur. */
const FIRST_DAYS = 7;

/** Kutunun okunma bilgisi: kutudaki sira numarasinin gecerliligi ve okunan son sira. */
interface MailboxPosition {
  uidValidity?: number;
  lastUid: number;
}

interface MailboxSource {
  /** mailbox_state anahtari: "imap:info@zenweld.com/INBOX" */
  key: string;
  /**
   * lastUid'den sonraki e-postalari sirayla mail'e verir (uidValidity
   * degistiyse son FIRST_DAYS gun); her e-posta ham hali akis olarak gelir,
   * mail bitirmeden sonrakine gecilmez. start: okumanin gecerliligi
   * (uidValidity) belli olunca, e-postalardan once cagrilir. seenUpTo: bu
   * sira numarasina kadar her e-posta gozden gecti (hic e-posta yoksa da
   * okuma bir sonraki sefer buradan devam eder).
   */
  read(
    state: MailboxPosition,
    start: (uidValidity: number | undefined) => Promise<void>,
    mail: (uid: number, raw: Readable) => Promise<void>,
  ): Promise<{ seenUpTo: number }>;
}

function imapSource(host: string, user: string, pass: string, port: number, folder: string): MailboxSource {
  return {
    key: `imap:${user}/${folder}`,
    async read(state, start, mail) {
      const client = new ImapFlow({ host, port, secure: port === 993, auth: { user, pass }, logger: false });
      await client.connect();
      try {
        const box = await client.mailboxOpen(folder, { readOnly: true });
        const uidValidity = Number(box.uidValidity);
        const fresh = state.uidValidity !== uidValidity;
        await start(uidValidity);
        const since = new Date(Date.now() - FIRST_DAYS * 24 * 60 * 60 * 1000);
        const found = ((await client.search(fresh ? { since } : { uid: `${state.lastUid + 1}:*` }, { uid: true })) || [])
          .filter((uid) => fresh || uid > state.lastUid)
          .sort((a, b) => a - b);
        const uids = found.slice(0, BATCH);
        // Her e-posta tek tek indirilir ve islenir (parca parca; butun kutu bellege alinmaz).
        for (const uid of uids) {
          const { content } = await client.download(String(uid), undefined, { uid: true });
          if (content) await mail(uid, content);
        }
        // Hepsi alindiysa kutunun sonuna kadar gozden gecti; kalan varsa son alinana kadar.
        const lastTaken = uids.at(-1);
        const seenUpTo = lastTaken !== undefined && uids.length < found.length ? lastTaken : Math.max(box.uidNext - 1, fresh ? 0 : state.lastUid);
        return { seenUpTo };
      } finally {
        await client.logout().catch(() => undefined);
      }
    },
  };
}

/** Ayari gecersiz kutu: okunmaz, her okuma nedeniyle hata verir. */
function brokenSource(key: string, problem: string): MailboxSource {
  return {
    key,
    async read() {
      throw new Error(problem);
    },
  };
}

/** IMAP portu: bossa 993; 1-65535 arasi tam sayi degilse undefined (gecersiz). */
function imapPort(value: string | undefined): number | undefined {
  const text = value?.trim();
  if (!text) return 993;
  const port = /^\d+$/.test(text) ? Number(text) : 0;
  return port >= 1 && port <= 65535 ? port : undefined;
}

function folderSource(dir: string): MailboxSource {
  return {
    key: `klasor:${dir}`,
    async read(state, start, mail) {
      await start(1);
      const names = (await readdir(dir)).filter((n) => n.toLowerCase().endsWith(".eml")).sort();
      let read = 0;
      let seenUpTo = state.lastUid;
      for (const [i, name] of names.entries()) {
        const uid = i + 1;
        if (uid <= state.lastUid || read >= BATCH) continue;
        await mail(uid, createReadStream(join(dir, name)));
        read++;
        seenUpTo = uid;
      }
      return { seenUpTo };
    },
  };
}

/** Sunucudaki ayarlardan posta kutulari; hicbiri tanimli degilse bos. */
export function mailboxSourcesFromEnv(env: Record<string, string | undefined> = process.env): MailboxSource[] {
  const sources: MailboxSource[] = [];
  for (let n = 1; n <= 9; n++) {
    const suffix = n === 1 ? "" : `_${n}`;
    const host = env[`IMAP_HOST${suffix}`];
    const user = env[`IMAP_USER${suffix}`];
    const pass = env[`IMAP_PASSWORD${suffix}`];
    if (!host || !user || !pass) {
      if (n > 1) break;
      continue;
    }
    const folder = env[`IMAP_KLASOR${suffix}`] || "INBOX";
    const portName = `IMAP_PORT${suffix}`;
    const port = imapPort(env[portName]);
    if (port === undefined) {
      const problem = tr.panel.mailboxPortInvalid(portName, env[portName] ?? "");
      warnEnvOnce(`Posta kutusu okunmuyor (${user}): ${problem}.`);
      sources.push(brokenSource(`imap:${user}/${folder}`, problem));
      continue;
    }
    sources.push(imapSource(host, user, pass, port, folder));
  }
  if (env.POSTA_KLASORU) sources.push(folderSource(env.POSTA_KLASORU));
  return sources;
}

const address = (value: AddressObject | AddressObject[] | undefined) =>
  (Array.isArray(value) ? value : value ? [value] : [])
    .flatMap((a) => a.value)
    .map((v) => v.address?.toLowerCase())
    .filter((a): a is string => Boolean(a));

/**
 * Gelen e-postanin saklanan ve taranan metni en fazla bu kadar karakter;
 * uzunsa kesilir ve sonuna not eklenir (disaridan gelen metin veritabanini
 * ve paneli yormasin). Konu en fazla MAX_SUBJECT karakter.
 */
const MAX_TEXT = 100_000;
const MAX_SUBJECT = 500;

const clipText = (text: string) => (text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}\n\n${tr.panel.emailTextClipped}` : text);

const headerText = (value: HeaderValue | undefined) => (typeof value === "string" ? value : "");
/**
 * "Date" basliginin ham degeri tarihe cevrilir; yoksa ya da bozuksa yok.
 * mailparser'in cevirdigi deger kullanilmaz: bozuk tarihi okuma ani yapar.
 */
const sentAtOf = (raw: string | undefined) => {
  const date = raw ? new Date(raw.replace(/^date:/i, "").replace(/\s+/g, " ").trim()) : undefined;
  return date && !Number.isNaN(date.getTime()) ? date : undefined;
};
const headerAddress = (value: HeaderValue | undefined): AddressObject | undefined =>
  value && typeof value === "object" && "value" in value && Array.isArray(value.value) ? (value as AddressObject) : undefined;

/**
 * Ham e-postayi cozer: konu, gonderen, alicilar (Kime ve Bilgi), duz metin
 * (yalniz HTML ise HTML'den), yanit basliklari, ek adlari. Akis olarak
 * okunur; eklerin icerigi okunup atilir, bellekte tutulmaz.
 */
export function parseRawEmail(raw: Buffer | Readable): Promise<IncomingEmail> {
  return new Promise((resolve, reject) => {
    const parser = new MailParser({ skipImageLinks: true });
    let headers = new Map<string, HeaderValue>();
    let text = "";
    const attachments: string[] = [];
    let settled = false;
    const fail = (error: unknown) => {
      if (settled) return;
      settled = true;
      parser.destroy();
      reject(error instanceof Error ? error : new Error(String(error)));
    };
    parser.on("error", fail);
    parser.on("headers", (h) => (headers = h));
    let rawDate: string | undefined;
    parser.on("headerLines", (lines: { key: string; line: string }[]) => (rawDate = lines.find((l) => l.key === "date")?.line));
    parser.on("data", (data) => {
      if (data.type === "text") {
        text = data.text ?? "";
        return;
      }
      // Imza logosu gibi metnin icindeki gorseller ek sayilmaz.
      if (!data.related) attachments.push(data.filename ?? "ek");
      data.content.on("data", () => undefined);
      data.content.on("end", () => data.release?.());
    });
    parser.on("end", () => {
      if (settled) return;
      settled = true;
      const references = headers.get("references");
      resolve({
        messageId: headerText(headers.get("message-id")) || undefined,
        inReplyTo: headerText(headers.get("in-reply-to")) || undefined,
        sentAt: sentAtOf(rawDate),
        references: Array.isArray(references) ? references.map(String) : typeof references === "string" ? references.split(/\s+/).filter(Boolean) : [],
        from: address(headerAddress(headers.get("from")))[0],
        to: [...address(headerAddress(headers.get("to"))), ...address(headerAddress(headers.get("cc")))].slice(0, 20),
        subject: headerText(headers.get("subject")).trim().slice(0, MAX_SUBJECT),
        text: clipText(text.replace(/\r\n/g, "\n").trim()),
        attachments,
      });
    });
    if (Buffer.isBuffer(raw)) parser.end(raw);
    else raw.once("error", fail).pipe(parser);
  });
}

export interface MailboxRun {
  mailbox: string;
  read: number;
  imported: number;
  /** Veritabaninin kabul etmedigi icin atlanan e-posta sayisi (varsa) */
  skipped?: number;
  error?: string;
}

/**
 * Veritabaninin e-postanin kendisi yuzunden reddettigi hata (veri hatasi:
 * 22xxx, kisit: 23xxx). Bu e-posta her okumada yeniden reddedilir; atlanir,
 * kutu durmaz (kod incelemesi 3.7). Baglanti gibi gecici hatalar atlanmaz.
 */
const isRejectedEmail = (error: unknown) => /^2[23]/.test(pgErrorCode(error) ?? "");

/**
 * Kutulari okur ve yeni e-postalari panele alir. own: sitenin gonderici
 * adresleri (varsayilan dahil); bunlardan gelen e-posta sitenin kendi
 * e-postasidir, alinmaz. Bir kutu okunamazsa hatasi mailbox_state'e
 * yazilir, digerleri okunmaya devam eder.
 */
export async function readMailboxes(db: AuditDb, sources: MailboxSource[], own: string[], at = new Date()): Promise<MailboxRun[]> {
  const states = await readMailboxStates(db);
  const ownAddresses = [...new Set([...own, ...(await senderAddresses(db))].map((a) => a.toLowerCase()))];
  const runs: MailboxRun[] = [];
  for (const source of sources) {
    const state = states.find((s) => s.mailbox === source.key) ?? { mailbox: source.key, lastUid: 0 };
    // Okunan yer: her e-postadan sonra saklanir (okuma yarida kalirsa kaldigi yerden devam).
    let position: MailboxPosition = { uidValidity: state.uidValidity, lastUid: state.lastUid };
    let read = 0;
    let imported = 0;
    const rejected: string[] = [];
    try {
      const { seenUpTo } = await source.read(
        state,
        async (uidValidity) => {
          position = { uidValidity, lastUid: uidValidity === state.uidValidity ? state.lastUid : 0 };
        },
        async (uid, raw) => {
          const parsed = await parseRawEmail(raw);
          try {
            const result = await importIncomingEmail(db, parsed, ownAddresses, at);
            if (result.status === "imported") imported++;
          } catch (error) {
            if (!isRejectedEmail(error)) throw error;
            rejected.push(pgErrorMessage(error));
          }
          read++;
          position = { ...position, lastUid: Math.max(position.lastUid, uid) };
          await saveMailboxState(db, { mailbox: source.key, ...position }, at);
        },
      );
      position = { ...position, lastUid: Math.max(position.lastUid, seenUpTo) };
      const [firstRejected] = rejected;
      const lastError = firstRejected !== undefined ? tr.panel.mailboxSkipped(rejected.length, firstRejected) : undefined;
      await saveMailboxState(db, { mailbox: source.key, ...position, ...(lastError && { lastError }) }, at);
      runs.push({ mailbox: source.key, read, imported, ...(rejected.length && { skipped: rejected.length }) });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await saveMailboxState(db, { mailbox: source.key, ...position, lastError: message }, at);
      runs.push({ mailbox: source.key, read, imported, error: message });
    }
  }
  return runs;
}
