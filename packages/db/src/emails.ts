import { and, desc, eq, inArray, sql } from "drizzle-orm";
import {
  EMAIL_KINDS,
  RECORD_CODE_KINDS,
  baseSubject,
  emailSettingsVersion,
  emailTypeLabel,
  findRecordCodes,
  MAX_RECORD_CODES,
  isEmailType,
  parseRecipients,
  parseSender,
  type EmailMessage,
  type EmailSetting,
  type EmailType,
} from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { writeAudit, type Actor, type AuditDb } from "./audit";
import { fail, saved, type PanelResult, type Saved } from "./panel";
import { emailMessageOf, logIncomingEmail } from "./email-log";
import type { ReadDb } from "./read";
import * as s from "./schema";
import { iso, opt } from "./rows";
import { lockName } from "./lock";

/**
 * E-POSTALAR SUNUCUDA (veritabani modu; Panel › E-posta; KARARLAR K-81,
 * K-116)
 *
 * - Adresler (email_settings): turun gonderici adresi ve Zenweld'e giden
 *   e-postanin alicilari. Satiri olmayan tur, bos gonderici ya da bos alici
 *   varsayilan adresi kullanir (apps/zenweld-web › lib/server/mail.ts).
 * - Yazismalar (email_log): sitenin gonderdigi her e-posta ve posta
 *   kutusundan alinan yanitlar, metniyle.
 * - Gelen e-posta (importIncomingEmail): yalnizca sitenin e-postasina yanit
 *   olan ya da kayit numarasi tasiyan e-posta alinir; gerisi posta
 *   kutusunda kalir. Eslestirme sirasi asagida.
 */

type Input = Record<string, unknown>;

/* ------------------------------ Adresler ------------------------------ */

export async function readEmailSettings(db: ReadDb): Promise<EmailSetting[]> {
  const rows = await db.select().from(s.emailSettings).orderBy(s.emailSettings.type);
  return rows.map((r) => ({ type: r.type, ...(r.sender && { sender: r.sender }), recipients: r.recipients, updatedAt: iso(r.updatedAt) }));
}

/** E-posta gonderilirken: turun gondericisi ve alicilari (satir yoksa bos: varsayilan). */
export async function emailSettingFor(db: ReadDb, type: string): Promise<{ sender?: string; recipients: string[] }> {
  const [row] = await db
    .select({ sender: s.emailSettings.sender, recipients: s.emailSettings.recipients })
    .from(s.emailSettings)
    .where(eq(s.emailSettings.type, type));
  return { sender: row?.sender ?? undefined, recipients: row?.recipients ?? [] };
}

/** Panelde ya da ayarda yazili butun gonderici adresleri (posta kutusunda sitenin kendi e-postalarini ayirmak icin). */
export async function senderAddresses(db: ReadDb): Promise<string[]> {
  const rows = await db.select({ sender: s.emailSettings.sender }).from(s.emailSettings);
  return rows.map((r) => r.sender).filter((a): a is string => Boolean(a));
}

/**
 * Turun adreslerini kaydeder. input: { type, sender, recipients, version }.
 * version: ekranin gordugu listenin hali (emailSettingsVersion); bu arada
 * baska yonetici kaydettiyse 409. Gonderici ve alicilar bossa satir silinir
 * (varsayilan adres). Yalnizca musteriye giden turde alici yazilmaz.
 */
export async function adminSaveEmailSettings(db: AuditDb, actor: Actor, input: Input, at: Date): Promise<PanelResult<Saved>> {
  const type = input.type;
  if (!isEmailType(type) || typeof input.sender !== "string" || typeof input.recipients !== "string") {
    return fail(400, tr.panel.invalidRequest);
  }
  const kind = EMAIL_KINDS.find((k) => k.type === type)!;
  const sender = parseSender(input.sender);
  if (!sender.ok) return fail(400, `Gönderici: ${sender.error ?? tr.panel.invalidRequest}`);
  const recipients = parseRecipients(kind.zenweld ? input.recipients : "");
  if (!recipients.ok) return fail(400, `Alıcılar: ${recipients.error ?? tr.panel.invalidRequest}`);

  await lockName(db, "email_settings");
  const current = await readEmailSettings(db);
  if (emailSettingsVersion(current) !== input.version) return fail(409, tr.panel.staleRecord);

  const before = current.find((r) => r.type === type);
  const next = { sender: sender.value, recipients: recipients.value };
  if ((before?.sender ?? undefined) === next.sender && JSON.stringify(before?.recipients ?? []) === JSON.stringify(next.recipients)) {
    return { ok: true };
  }
  const empty = !next.sender && !next.recipients.length;
  if (empty) await db.delete(s.emailSettings).where(eq(s.emailSettings.type, type));
  else {
    const values = { sender: next.sender ?? null, recipients: next.recipients, updatedAt: at, updatedBy: actor.id };
    await db.insert(s.emailSettings).values({ type, ...values }).onConflictDoUpdate({ target: s.emailSettings.type, set: values });
  }
  await writeAudit(
    db,
    actor,
    {
      action: !before ? "create" : empty ? "delete" : "update",
      entityType: "email_settings",
      entityId: type,
      entityLabel: `E-posta adresleri: ${emailTypeLabel(type)}`,
      changes: {
        sender: [before?.sender ?? null, next.sender ?? null],
        recipients: [before?.recipients ?? [], next.recipients],
      },
    },
    at,
  );
  return saved(at);
}

/* ------------------------------ Yazismalar ------------------------------ */

/** Tek e-posta (yanitlanacak e-posta); yoksa undefined. */
export async function findEmailMessage(db: ReadDb, id: string): Promise<(EmailMessage & { messageId?: string }) | undefined> {
  const n = Number(id);
  if (!Number.isSafeInteger(n) || n <= 0) return undefined;
  const [row] = await db.select().from(s.emailLog).where(eq(s.emailLog.id, n));
  return row ? { ...emailMessageOf(row), messageId: opt(row.messageId) } : undefined;
}

/** Bir kaydin (servis talebi, mesaj ...) yazismalari, en yeni once. */
export async function readEntityEmails(db: ReadDb, entityType: string, entityId: string, limit = 100): Promise<EmailMessage[]> {
  const rows = await db
    .select()
    .from(s.emailLog)
    .where(and(eq(s.emailLog.entityType, entityType), eq(s.emailLog.entityId, entityId)))
    .orderBy(desc(s.emailLog.id))
    .limit(limit);
  return rows.map(emailMessageOf);
}

/* ------------------------------ Gelen e-posta ------------------------------ */

/** Posta kutusundan okunan, cozulmus e-posta (mailbox.ts). */
export interface IncomingEmail {
  messageId?: string;
  inReplyTo?: string;
  /** "Date" basligi: gonderenin bildirdigi gonderme ani (yoksa ya da bozuksa yok) */
  sentAt?: Date;
  references: string[];
  from?: string;
  to: string[];
  subject: string;
  text: string;
  attachments: string[];
}

type ImportResult =
  | { status: "imported"; id: number; type: EmailType; entity?: { type: string; id: string } }
  | { status: "duplicate" | "own" | "unmatched" };

interface Match {
  type: string;
  entityType?: string;
  entityId?: string;
  parentId?: number;
  /** Yalnizca kayit numarasiyla eslesti ve gonderen kayittaki e-posta degil */
  senderMismatch?: boolean;
}

/** Kayit numarasinin kaydi (siparis, iade, teklif, servis talebi); yoksa undefined. */
/**
 * Numaralardan var olan ilk kayit (numaralarin sirasiyla). Her kayit turu
 * icin tek sorgu (en fazla dort).
 */
async function firstRecordByCode(
  db: ReadDb,
  codes: { code: string; prefix: keyof typeof RECORD_CODE_KINDS }[],
): Promise<{ prefix: keyof typeof RECORD_CODE_KINDS; id: string; email: string } | undefined> {
  const found = new Map<string, { id: string; email: string }>();
  for (const prefix of new Set(codes.map((c) => c.prefix))) {
    const table = { SIP: s.orders, IAD: s.returnRequests, TKL: s.quotes, SRV: s.serviceRequests }[prefix];
    const wanted = codes.filter((c) => c.prefix === prefix).map((c) => c.code);
    const rows = await db.select({ id: table.id, code: table.code, email: table.email }).from(table).where(inArray(table.code, wanted));
    for (const row of rows) found.set(row.code, { id: row.id, email: row.email });
  }
  const first = codes.find((c) => found.has(c.code));
  return first && { prefix: first.prefix, ...found.get(first.code)! };
}

/**
 * Gelen e-postanin hangi yazismaya ait oldugu:
 * 1. Yanit basligi (In-Reply-To / References) sitenin gonderdigi bir
 *    e-postayi gosteriyorsa o e-postanin turu ve kaydi.
 * 2. Gonderen, sitenin son 180 gunde e-posta yazdigi bir adresse ve konu
 *    (Re:, YNT: gibi ekler atilinca) o e-postanin konusuyla ayniysa onun
 *    turu ve kaydi.
 * 3. Konuda, yoksa metinde gecen kayit numarasi (SIP-, IAD-, TKL-, SRV-)
 *    mevcut bir kaydinsa o kaydin turu. Numaralar sirali ve tahmin
 *    edilebilir: gonderen kayittaki e-posta degilse e-posta yine alinir ama
 *    isaretlenir; panel "Gönderen kayıttaki adres değil" uyarisi gosterir
 *    (kod incelemesi 5.12).
 * Hicbiri degilse e-posta panele alinmaz.
 */
async function matchIncoming(db: ReadDb, mail: IncomingEmail, at: Date): Promise<Match | undefined> {
  const refs = [mail.inReplyTo, ...mail.references].filter((r): r is string => Boolean(r)).slice(0, 50);
  if (refs.length) {
    const [row] = await db
      .select()
      .from(s.emailLog)
      .where(and(inArray(s.emailLog.messageId, refs), eq(s.emailLog.direction, "out")))
      .orderBy(desc(s.emailLog.id))
      .limit(1);
    if (row) return { type: row.type, entityType: opt(row.entityType), entityId: opt(row.entityId), parentId: row.id };
  }

  const subject = baseSubject(mail.subject);
  if (mail.from && subject) {
    const since = new Date(at.getTime() - 180 * 24 * 60 * 60 * 1000);
    const rows = await db
      .select()
      .from(s.emailLog)
      .where(
        and(
          eq(s.emailLog.direction, "out"),
          sql`${s.emailLog.recipients} @> ARRAY[${mail.from}]::text[]`,
          sql`${s.emailLog.createdAt} >= ${since}`,
        ),
      )
      .orderBy(desc(s.emailLog.id))
      .limit(200);
    const row = rows.find((r) => baseSubject(r.subject) === subject);
    if (row) return { type: row.type, entityType: opt(row.entityType), entityId: opt(row.entityId), parentId: row.id };
  }

  // Once konudaki, sonra metindeki numaralar; toplam en fazla MAX_RECORD_CODES.
  const codes = new Map<string, { code: string; prefix: keyof typeof RECORD_CODE_KINDS }>();
  for (const text of [mail.subject, mail.text])
    for (const found of findRecordCodes(text)) if (codes.size < MAX_RECORD_CODES) codes.set(found.code, found);
  const record = codes.size ? await firstRecordByCode(db, [...codes.values()]) : undefined;
  if (record) {
    return {
      type: RECORD_CODE_KINDS[record.prefix].emailType,
      entityType: RECORD_CODE_KINDS[record.prefix].entityType,
      entityId: record.id,
      senderMismatch: mail.from !== record.email.trim().toLowerCase(),
    };
  }
  return undefined;
}

/**
 * Posta kutusundan okunan e-postayi panele alir (yukaridaki eslestirmeyle).
 * own: gonderen sitenin kendi adreslerinden biri (sitenin bildirimleri de
 * info@'ya gittigi icin kutuda durur); duplicate: ayni Message-ID daha
 * once alinmis. Kaydin ani e-postanin kendi tarihidir ("Date" basligi);
 * yoksa ya da okuma anindan ileriyse okuma ani (at). Eslestirme penceresi
 * okuma anina gore kalir.
 */
export async function importIncomingEmail(
  db: AuditDb,
  mail: IncomingEmail,
  ownAddresses: string[],
  at = new Date(),
): Promise<ImportResult> {
  mail = withoutNul(mail);
  const from = mail.from?.toLowerCase();
  if (from && ownAddresses.map((a) => a.toLowerCase()).includes(from)) return { status: "own" };
  if (mail.messageId) {
    const [seen] = await db.select({ id: s.emailLog.id }).from(s.emailLog).where(eq(s.emailLog.messageId, mail.messageId)).limit(1);
    if (seen) return { status: "duplicate" };
  }
  const match = await matchIncoming(db, { ...mail, from }, at);
  if (!match || !isEmailType(match.type)) return { status: "unmatched" };
  const id = await logIncomingEmail(
    db,
    {
      type: match.type,
      direction: "in",
      entityType: match.entityType,
      entityId: match.entityId,
      from,
      recipients: mail.to.length ? mail.to : ["?"],
      subject: mail.subject || "(konu yok)",
      body: mail.text,
      status: "received",
      messageId: mail.messageId,
      parentId: match.parentId,
      attachments: mail.attachments.slice(0, 50).map((a) => a.slice(0, 200)),
      senderMismatch: match.senderMismatch,
    },
    mail.sentAt && mail.sentAt.getTime() <= at.getTime() ? mail.sentAt : at,
  );
  if (id === null) return { status: "duplicate" };
  return {
    status: "imported",
    id,
    type: match.type,
    ...(match.entityType && match.entityId && { entity: { type: match.entityType, id: match.entityId } }),
  };
}

/**
 * Veritabani metinde NUL karakterini (\u0000) kabul etmez; disaridan gelen
 * e-postada olabilir. Butun metin alanlarindan atilir (kod incelemesi 3.7).
 */
function withoutNul(mail: IncomingEmail): IncomingEmail {
  const clean = (v: string) => v.replace(/\u0000/g, "");
  const optional = (v: string | undefined) => (v === undefined ? v : clean(v));
  return {
    ...mail,
    messageId: optional(mail.messageId),
    inReplyTo: optional(mail.inReplyTo),
    references: mail.references.map(clean),
    from: optional(mail.from),
    to: mail.to.map(clean),
    subject: clean(mail.subject),
    text: clean(mail.text),
    attachments: mail.attachments.map(clean),
  };
}

/* ------------------------------ Posta kutusu durumu ------------------------------ */

export interface MailboxState {
  mailbox: string;
  uidValidity?: number;
  lastUid: number;
  checkedAt?: string;
  lastError?: string;
}

export async function readMailboxStates(db: ReadDb): Promise<MailboxState[]> {
  const rows = await db.select().from(s.mailboxState).orderBy(s.mailboxState.mailbox);
  return rows.map((r) => ({
    mailbox: r.mailbox,
    uidValidity: opt(r.uidValidity),
    lastUid: r.lastUid,
    checkedAt: r.checkedAt ? iso(r.checkedAt) : undefined,
    lastError: opt(r.lastError),
  }));
}

export async function saveMailboxState(db: ReadDb, state: MailboxState, at: Date): Promise<void> {
  const values = {
    uidValidity: state.uidValidity ?? null,
    lastUid: state.lastUid,
    checkedAt: at,
    lastError: state.lastError?.slice(0, 500) ?? null,
  };
  await (db as AuditDb)
    .insert(s.mailboxState)
    .values({ mailbox: state.mailbox, ...values })
    .onConflictDoUpdate({ target: s.mailboxState.mailbox, set: values });
}
