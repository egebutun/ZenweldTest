import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { readSession, type SessionUser } from "@zenweld/auth/server";
import { retryOnDeadlock, type Actor, type PanelResult } from "@zenweld/db";
import { tr } from "@zenweld/i18n";
import type { CatalogData } from "@zenweld/store";
import { getDatabaseCatalog } from "./catalog";
import { database, usesDatabase } from "./db";
import { clientInfo, json, notFound, readJsonObject, sameOrigin, SESSION_COOKIES } from "./session-cookie";

/**
 * PANELDEKI YONETICI (veritabani modu; Asama 5, KARARLAR K-99)
 *
 * Panelin sunucuya yazdigi her istek ve panel sayfalarinin veriyi okudugu
 * sunucu kodu yoneticiyi oturum cerezinden (zw_panel) bulur. Oturum yoksa,
 * suresi dolmussa ya da hesap yonetici degilse null. Islem kaydina
 * (audit_log) yoneticinin kimligi, adi ve IP adresi yazilir.
 */

export const actorName = (user: Pick<SessionUser, "firstName" | "lastName" | "email">) =>
  `${user.firstName} ${user.lastName}`.trim() || user.email;

/** API isteginin yoneticisi (IP adresiyle). */
export async function panelAdmin(request: NextRequest): Promise<Actor | null> {
  if (!usesDatabase()) return null;
  const session = await readSession(database(), request.cookies.get(SESSION_COOKIES.admin)?.value, "admin");
  if (!session) return null;
  return { id: session.user.id, name: actorName(session.user), ip: clientInfo(request).ip };
}

/** Sunucu bileseninde (panel sayfalarinin verisi) gecerli yonetici oturumu var mi. */
export async function hasPanelSession(): Promise<boolean> {
  if (!usesDatabase()) return false;
  const token = (await cookies()).get(SESSION_COOKIES.admin)?.value;
  return (await readSession(database(), token, "admin")) !== null;
}

/** Kupon formundaki kapsam secimi icin urun, kategori ve gruplar (sitenin katalogu). */
export async function panelCatalog(): Promise<Pick<CatalogData, "products" | "categories" | "categoryGroups"> | null> {
  const catalog = await getDatabaseCatalog();
  return catalog && { products: catalog.products, categories: catalog.categories, categoryGroups: catalog.categoryGroups };
}

/**
 * Panelin yazma ucunun kapisi (runPanelAction; dosya, video ve e-posta
 * uclari): baska siteden gelen istek 403, gecerli panel oturumu yoksa 401
 * yaniti; gecerse yonetici.
 */
export async function panelWriter(request: NextRequest): Promise<Actor | Response> {
  if (!sameOrigin(request)) return json({ ok: false, error: "baska-site" }, 403);
  return (await panelAdmin(request)) ?? json({ ok: false, error: tr.panel.sessionEnded }, 401);
}

/** Panelin yazan islemi: islem (transaction) icinde, yonetici ve istekle. */
export type PanelAction = (
  db: Parameters<Parameters<ReturnType<typeof database>["transaction"]>[0]>[0],
  actor: Actor,
  input: Record<string, unknown>,
  at: Date,
) => Promise<PanelResult<object>>;

/**
 * Panelin yazma uclarinin ortak akisi (/api/yonetim/satis, /api/yonetim/talepler):
 * yalnizca veritabani modunda; baska siteden gelen istek 403; gecerli panel
 * oturumu yoksa 401; islem tek bir islemde (transaction) calisir. Basarida
 * afterSuccess cagrilir (or. sitenin onbellegini yenilemek).
 */
export async function runPanelAction(
  request: NextRequest,
  actions: Record<string, PanelAction>,
  name: string,
  afterSuccess?: (name: string, result: { ok: true } & Record<string, unknown>) => void,
  /** Kilitlenmede bir kez yeniden denenecek islemler (disariya etkisi olmayanlar; kod incelemesi 3.10). */
  retryOnDeadlockFor: readonly string[] = [],
) {
  const action = Object.hasOwn(actions, name) ? actions[name] : undefined;
  if (!usesDatabase() || !action) return notFound();
  const actor = await panelWriter(request);
  if (actor instanceof Response) return actor;
  const body = await readJsonObject(request);
  if (!body) return json({ ok: false, error: tr.panel.invalidRequest }, 400);
  const run = () => database().transaction((tx) => action(tx, actor, body, new Date()));
  const result = retryOnDeadlockFor.includes(name) ? await retryOnDeadlock(run) : await run();
  if (!result.ok) return json({ ok: false, error: result.error, ...(result.field && { field: result.field }) }, result.status);
  afterSuccess?.(name, result as { ok: true } & Record<string, unknown>);
  return json(result);
}
