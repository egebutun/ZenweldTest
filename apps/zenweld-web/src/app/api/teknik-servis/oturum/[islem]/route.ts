import { after, type NextRequest } from "next/server";
import {
  AUTH_ERRORS,
  changeServicePassword,
  deleteServiceSession,
  readServiceSession,
  requestServicePasswordReset,
  resetServicePassword,
  serviceLogin,
} from "@zenweld/auth/server";
import { tr } from "@zenweld/i18n";
import { getSiteUrl } from "@/lib/seo";
import { database, usesDatabase } from "@/lib/server/db";
import { sendCustomerMail, sourcePath } from "@/lib/server/mail";
import {
  SERVICE_SESSION_COOKIE,
  clearServiceCookie,
  clientInfo,
  failure,
  json,
  notFound,
  sameOrigin,
  setServiceCookie,
} from "@/lib/server/session-cookie";

/**
 * TEKNIK SERVIS PANELI OTURUMU (KARARLAR K-131; IS-KURALLARI › 28)
 *
 * Yalnizca veritabani modunda acik; demo modunda giris tarayicidadir.
 *   GET  /api/teknik-servis/oturum/ben            giris yapmis hesap (yoksa null)
 *   POST /api/teknik-servis/oturum/giris          {username, password}
 *   POST /api/teknik-servis/oturum/cikis
 *   POST /api/teknik-servis/oturum/sifre          {current, next}
 *   POST /api/teknik-servis/oturum/sifre-unuttum  {username}: hesap olsa da olmasa
 *                                                 da ayni yanit; varsa baglanti
 *                                                 hesabin kayitli e-postasina
 *   POST /api/teknik-servis/oturum/sifre-sifirla  {token, password}
 *
 * Oturum girisinden 12 saat sonra biter, uzamaz. Cerez sitenin ve panelin
 * cerezlerinden ayridir (zw_servis). Kurallar: packages/auth/src/server/service.ts.
 */

export const runtime = "nodejs";

type Context = { params: Promise<{ islem: string }> };

export async function GET(request: NextRequest, context: Context) {
  const { islem } = await context.params;
  if (!usesDatabase() || islem !== "ben") return notFound();
  const token = request.cookies.get(SERVICE_SESSION_COOKIE)?.value;
  const session = await readServiceSession(database(), token);
  if (!session) {
    const response = json({ ok: true, account: null });
    return token ? clearServiceCookie(response, request) : response;
  }
  return json({ ok: true, account: session.account });
}

export async function POST(request: NextRequest, context: Context) {
  const { islem } = await context.params;
  if (!usesDatabase()) return notFound();
  if (!sameOrigin(request)) return json({ ok: false, error: "baska-site" }, 403);
  const body = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const db = database();
  const token = request.cookies.get(SERVICE_SESSION_COOKIE)?.value;

  if (islem === "giris") {
    const result = await db.transaction((tx) => serviceLogin(tx, body, clientInfo(request)));
    if (!result.ok) return failure(result);
    await deleteServiceSession(db, token);
    return setServiceCookie(json({ ok: true, account: result.account }), request, result.session);
  }
  if (islem === "cikis") {
    await deleteServiceSession(db, token);
    return clearServiceCookie(json({ ok: true }), request);
  }
  if (islem === "sifre-unuttum") {
    const reset = await db.transaction((tx) => requestServicePasswordReset(tx, body.username));
    if (reset) {
      // Baglanti sitenin tanimli adresiyle kurulur (istegin Host basligiyla degil).
      const link = `${getSiteUrl()}/teknik-servis/sifre-sifirla?anahtar=${reset.token}`;
      const text = tr.servicePanel.reset.mailBody.replace("{name}", reset.contactName).replace("{username}", reset.username);
      const page = sourcePath(request);
      // E-posta yanittan sonra gider: hesap varken yanit gecikmesin (kod incelemesi 2.2).
      after(async () => {
        const mail = await sendCustomerMail({
          to: reset.email,
          subject: tr.servicePanel.reset.mailSubject,
          text: text.replace("{link}", link),
          // Yazismalara baglantisiz yazilir: kaydi goren kimse sifreyi degistiremesin.
          logText: text.replace("{link}", tr.auth.reset.linkHidden),
          log: { type: "sifre-sifirlama", sourcePath: page },
        });
        if (!mail.delivered) console.warn(`Teknik servis şifre sıfırlama e-postası gönderilemedi (${mail.reason}).`);
      });
    }
    return json({ ok: true });
  }
  if (islem === "sifre-sifirla") {
    const result = await db.transaction((tx) => resetServicePassword(tx, { token: body.token, password: body.password }));
    return result.ok ? clearServiceCookie(json({ ok: true }), request) : failure(result);
  }
  if (islem === "sifre") {
    const session = await readServiceSession(db, token);
    if (!session) return clearServiceCookie(json({ ok: false, error: AUTH_ERRORS.sessionEnded }, 401), request);
    const result = await db.transaction((tx) => changeServicePassword(tx, session.account.id, session.sessionId, body));
    return result.ok ? json({ ok: true }) : failure(result);
  }
  return notFound();
}
