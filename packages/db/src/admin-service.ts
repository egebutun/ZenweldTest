import { and, eq, inArray, ne, sql } from "drizzle-orm";
import {
  SERVICE_ACCOUNT_ERRORS,
  isServiceDealer,
  normalizeUsername,
  serviceAccountDraftError,
  technicianDraftError,
  type DealerBadge,
  type ServiceAccount,
  type ServiceAccountKind,
  type ServiceAccountStatus,
  type ServiceTechnician,
  type ZenweldDatabase,
} from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { changedFields, writeAudit, type Actor, type AuditDb } from "./audit";
import { checkRow, fail, isFailure, newId, saved, text, unchanged, type PanelResult, type Saved } from "./panel";
import { readDealers, serviceAccountRecord as accountRecord, serviceTechnicianRecord as technicianRecord } from "./read";
import * as s from "./schema";
import { lockName } from "./lock";

/**
 * PANEL › TEKNIK SERVIS › SERVIS HESAPLARI SUNUCUDA (veritabani modu;
 * KARARLAR K-131; docs/TEKNIK-SERVIS.md)
 *
 * Teknik servis panelinin (/teknik-servis) hesaplari ve teknisyen isimleri.
 * Kurallar demo modundaki panelle aynidir (packages/data ›
 * service-accounts.ts). Yazmalar panel.ts'teki ortak kurallarla yapilir ve
 * islem kaydina (audit_log) yazilir; sifre ozeti kayda ve tarayiciya gitmez.
 *
 * Sifreyi ozetleyen parca disaridan verilir (PasswordMaker): sifre kurali ve
 * ozet packages/auth'tadir; bu paket ona bagli degildir.
 */

type Input = Record<string, unknown>;
type AccountRow = typeof s.serviceAccounts.$inferSelect;
type TechnicianRow = typeof s.serviceTechnicians.$inferSelect;

/** Sifreyi kurala gore denetleyip ozetler (packages/auth › serviceAccountPassword). */
export type PasswordMaker = (plain: string) => Promise<{ ok: true; hash: string } | { ok: false; error: string }>;

const stale = tr.panel.staleRecord;
const notFound = tr.panel.recordNotFound;
const invalid = () => fail(400, tr.panel.invalidRequest);

const KINDS: ServiceAccountKind[] = ["center", "authorized"];
const STATUSES: ServiceAccountStatus[] = ["active", "suspended"];

/** Panelin okudugu kayitlar son degisiklik aniyla gelir (ayni kaydi iki yonetici duzenlerse; K-99). */
const serviceAccountRecord = (row: AccountRow): ServiceAccount => ({ ...accountRecord(row), updatedAt: row.updatedAt.toISOString() });
const serviceTechnicianRecord = (row: TechnicianRow): ServiceTechnician => ({
  ...technicianRecord(row),
  updatedAt: row.updatedAt.toISOString(),
});

/* ------------------------------ Okuma ------------------------------ */

/** Servis Hesaplari ekrani: hesaplar (sifre ozeti bos), teknisyenler ve servis secimi icin bayiler. */
export async function readServiceAccountsPanel(
  db: AuditDb,
): Promise<Pick<ZenweldDatabase, "serviceAccounts" | "serviceTechnicians" | "dealers">> {
  const accounts = await db.select().from(s.serviceAccounts).orderBy(s.serviceAccounts.username);
  const technicians = await db.select().from(s.serviceTechnicians).orderBy(s.serviceTechnicians.name);
  return {
    serviceAccounts: accounts.map((row) => ({ ...serviceAccountRecord(row), passwordHash: "" })),
    serviceTechnicians: technicians.map(serviceTechnicianRecord),
    dealers: await readDealers(db),
  };
}

/** Bayinin turleri (yetkili servis mi diye bakilir); bayi yoksa undefined. */
async function dealerBadges(db: AuditDb, dealerId: string | undefined): Promise<{ badges: DealerBadge[] } | undefined> {
  if (!dealerId) return undefined;
  const [row] = await db.select({ badges: s.dealers.badges }).from(s.dealers).where(eq(s.dealers.id, dealerId));
  return row && { badges: row.badges as DealerBadge[] };
}

/* ------------------------------ Hesap ------------------------------ */

const ACCOUNT_FIELDS = ["username", "kind", "dealerId", "contactName", "email", "status", "address", "city", "district", "phone", "lat", "lng"] as const satisfies readonly (keyof ServiceAccount)[];

/** Istekteki sayi (enlem/boylam); bossa undefined, gecersizse NaN (kural reddeder). */
const numberOf = (value: unknown): number | undefined =>
  value === undefined || value === null || value === "" ? undefined : typeof value === "number" ? value : Number.NaN;

/**
 * Hesap: yeni (id yok; sifre zorunlu) ya da duzenleme (sifre yazilirsa
 * degisir). Sifre degisince hesabin acik oturumlari kapanir, yanlis sifre
 * sayaci ve kilit sifirlanir. Askiya alinan hesabin oturumu bir sonraki
 * istekte gecersizdir (oturum her istekte hesabi denetler).
 */
export async function adminSaveServiceAccount(
  db: AuditDb,
  actor: Actor,
  input: Input,
  at: Date,
  makePassword: PasswordMaker,
): Promise<PanelResult<{ id: string } & Saved>> {
  const kind = KINDS.find((k) => k === input.kind);
  const status = STATUSES.find((v) => v === input.status);
  if (!kind || !status) return invalid();
  const draft = {
    username: normalizeUsername(text(input.username, 64)),
    kind,
    dealerId: kind === "authorized" ? text(input.dealerId, 100) || undefined : undefined,
    contactName: text(input.contactName, 200),
    email: text(input.email, 254).toLowerCase(),
    status,
    // Merkez servis noktasi (K-134, K-143); yetkili serviste bos.
    address: kind === "center" ? text(input.address, 300) || undefined : undefined,
    city: kind === "center" ? text(input.city, 80) || undefined : undefined,
    district: kind === "center" ? text(input.district, 80) || undefined : undefined,
    phone: kind === "center" ? text(input.phone, 40) || undefined : undefined,
    lat: kind === "center" ? numberOf(input.lat) : undefined,
    lng: kind === "center" ? numberOf(input.lng) : undefined,
  };
  const password = typeof input.password === "string" ? input.password : "";

  await lockName(db, "service.accounts");
  const isNew = input.id === undefined || input.id === null || input.id === "";
  let row: AccountRow | undefined;
  if (!isNew) {
    const id = text(input.id, 100);
    const [found] = id ? await db.select().from(s.serviceAccounts).where(eq(s.serviceAccounts.id, id)).for("update") : [];
    const checked = checkRow(found, input, notFound, stale);
    if (isFailure(checked)) return checked;
    row = checked;
  }
  const id = row?.id ?? newId("sa");
  const [taken] = await db
    .select({ id: s.serviceAccounts.id })
    .from(s.serviceAccounts)
    .where(and(sql`lower(${s.serviceAccounts.username}) = ${draft.username}`, ne(s.serviceAccounts.id, id)));
  const problem = serviceAccountDraftError(draft, {
    usernameTaken: Boolean(taken),
    dealer: await dealerBadges(db, draft.dealerId),
  });
  if (problem) return fail(400, problem);
  if (!row && !password) return fail(400, SERVICE_ACCOUNT_ERRORS.passwordRequired);

  let passwordHash: string | undefined;
  if (password) {
    const made = await makePassword(password);
    if (!made.ok) return fail(400, made.error);
    passwordHash = made.hash;
  }

  const before = row && serviceAccountRecord(row);
  const changes: Record<string, unknown> = before
    ? changedFields(before, { ...before, ...draft }, ACCOUNT_FIELDS)
    : Object.fromEntries(ACCOUNT_FIELDS.map((key) => [key, draft[key] ?? null]));
  // Sifrenin kendisi ve ozeti kayda yazilmaz; yalnizca degistigi yazilir.
  if (row && passwordHash) changes.password = [null, "değiştirildi"];
  if (row && !Object.keys(changes).length) return { ...unchanged(row), id };

  const columns = {
    ...draft,
    dealerId: draft.dealerId ?? null,
    address: draft.address ?? null,
    city: draft.city ?? null,
    district: draft.district ?? null,
    phone: draft.phone ?? null,
    lat: draft.lat ?? null,
    lng: draft.lng ?? null,
    updatedAt: at,
  };
  if (row) {
    await db
      .update(s.serviceAccounts)
      .set({ ...columns, ...(passwordHash ? { passwordHash, passwordChangedAt: at } : {}) })
      .where(eq(s.serviceAccounts.id, id));
    if (passwordHash) {
      await db.delete(s.serviceSessions).where(eq(s.serviceSessions.accountId, id));
      // Yanlis sifre kilidi her adreste kalkar (eski ve yeni kullanici adiyla; KARARLAR K-94).
      await db
        .delete(s.loginAttempts)
        .where(and(eq(s.loginAttempts.scope, "service"), inArray(s.loginAttempts.login, [normalizeUsername(row.username), draft.username])));
    }
  } else {
    await db.insert(s.serviceAccounts).values({ id, ...columns, passwordHash: passwordHash!, createdAt: at });
  }
  await writeAudit(
    db,
    actor,
    { action: row ? "update" : "create", entityType: "service_accounts", entityId: id, entityLabel: draft.username, changes },
    at,
  );
  return { ...saved(at), id };
}

/** Hesap silinir; oturumlari ve sifirlama anahtarlari da silinir (veritabani). */
export async function adminDeleteServiceAccount(db: AuditDb, actor: Actor, input: Input, at: Date): Promise<PanelResult> {
  const id = text(input.id, 100);
  const [found] = id ? await db.select().from(s.serviceAccounts).where(eq(s.serviceAccounts.id, id)).for("update") : [];
  const row = checkRow(found, input, notFound, stale);
  if (isFailure(row)) return row;
  await db.delete(s.serviceAccounts).where(eq(s.serviceAccounts.id, row.id));
  // Sifre ozeti kayda yazilmaz.
  const last = { ...serviceAccountRecord(row), passwordHash: undefined, updatedAt: undefined };
  await writeAudit(
    db,
    actor,
    { action: "delete", entityType: "service_accounts", entityId: row.id, entityLabel: row.username, changes: last },
    at,
  );
  return { ok: true };
}

/* ---------------------------- Teknisyen ---------------------------- */

const TECHNICIAN_FIELDS = ["dealerId", "name", "active"] as const satisfies readonly (keyof ServiceTechnician)[];

/** Teknisyen: yeni (id yok) ya da duzenleme. dealerId bos ise merkez servisin teknisyenidir. */
export async function adminSaveServiceTechnician(
  db: AuditDb,
  actor: Actor,
  input: Input,
  at: Date,
): Promise<PanelResult<{ id: string } & Saved>> {
  if (typeof input.active !== "boolean") return invalid();
  const draft = { dealerId: text(input.dealerId, 100) || undefined, name: text(input.name, 120), active: input.active };
  if (draft.dealerId && !isServiceDealer(await dealerBadges(db, draft.dealerId))) {
    return fail(400, SERVICE_ACCOUNT_ERRORS.dealerInvalid);
  }

  await lockName(db, "service.technicians");
  const isNew = input.id === undefined || input.id === null || input.id === "";
  let row: TechnicianRow | undefined;
  if (!isNew) {
    const id = text(input.id, 100);
    const [found] = id ? await db.select().from(s.serviceTechnicians).where(eq(s.serviceTechnicians.id, id)).for("update") : [];
    const checked = checkRow(found, input, notFound, stale);
    if (isFailure(checked)) return checked;
    row = checked;
  }
  const id = row?.id ?? newId("st");
  const others = await db
    .select({ name: s.serviceTechnicians.name })
    .from(s.serviceTechnicians)
    .where(and(sql`coalesce(${s.serviceTechnicians.dealerId}, '') = ${draft.dealerId ?? ""}`, ne(s.serviceTechnicians.id, id)));
  const problem = technicianDraftError(draft.name, others);
  if (problem) return fail(400, problem);

  const before = row && serviceTechnicianRecord(row);
  const changes = before
    ? changedFields(before, { ...before, ...draft }, TECHNICIAN_FIELDS)
    : Object.fromEntries(TECHNICIAN_FIELDS.map((key) => [key, draft[key] ?? null]));
  if (row && !Object.keys(changes).length) return { ...unchanged(row), id };

  const columns = { ...draft, dealerId: draft.dealerId ?? null, updatedAt: at };
  if (row) await db.update(s.serviceTechnicians).set(columns).where(eq(s.serviceTechnicians.id, id));
  else await db.insert(s.serviceTechnicians).values({ id, ...columns, createdAt: at });
  await writeAudit(
    db,
    actor,
    { action: row ? "update" : "create", entityType: "service_technicians", entityId: id, entityLabel: draft.name, changes },
    at,
  );
  return { ...saved(at), id };
}

export async function adminDeleteServiceTechnician(db: AuditDb, actor: Actor, input: Input, at: Date): Promise<PanelResult> {
  const id = text(input.id, 100);
  const [found] = id ? await db.select().from(s.serviceTechnicians).where(eq(s.serviceTechnicians.id, id)).for("update") : [];
  const row = checkRow(found, input, notFound, stale);
  if (isFailure(row)) return row;
  await db.delete(s.serviceTechnicians).where(eq(s.serviceTechnicians.id, row.id));
  await writeAudit(
    db,
    actor,
    {
      action: "delete",
      entityType: "service_technicians",
      entityId: row.id,
      entityLabel: row.name,
      changes: { ...serviceTechnicianRecord(row), updatedAt: undefined },
    },
    at,
  );
  return { ok: true };
}
