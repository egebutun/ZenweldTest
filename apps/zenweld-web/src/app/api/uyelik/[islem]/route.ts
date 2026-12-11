import { after, type NextRequest } from "next/server";
import {
  AUTH_ERRORS,
  addFavourites,
  changePassword,
  deleteAccount,
  deleteAddress,
  deleteSession,
  listAddresses,
  listFavourites,
  login,
  publicUser,
  readSession,
  register,
  removeFavourite,
  requestPasswordReset,
  resetPassword,
  saveAddress,
  setDefaultAddress,
  updateProfile,
} from "@zenweld/auth/server";
import { tr } from "@zenweld/i18n";
import { getSiteUrl } from "@/lib/seo";
import { database, usesDatabase } from "@/lib/server/db";
import { sendCustomerMail, sourcePath } from "@/lib/server/mail";
import { SESSION_COOKIES, clearSessionCookie, clientInfo, failure, json, notFound, sameOrigin, setSessionCookie, readJsonObject } from "@/lib/server/session-cookie";
import { fill } from "@zenweld/utils";

/**
 * SITE UYELIGI (Asama 4.2; IS-KURALLARI › 16, KARARLAR K-94)
 *
 * Yalnizca veritabani modunda acik; demo modunda uyelik tarayicidadir.
 *   GET  /api/uyelik/ben        giris yapmis uye (yoksa null)
 *   POST /api/uyelik/giris      {email, password}
 *   POST /api/uyelik/kayit      kayit formu
 *   POST /api/uyelik/cikis
 *   POST /api/uyelik/profil     profil alanlari
 *   POST /api/uyelik/sifre      {current, next}
 *   POST /api/uyelik/hesap-sil  {password}
 *   POST /api/uyelik/sifre-unuttum  {email}: hesap olsa da olmasa da ayni
 *                               yanit; varsa sifirlama baglantisi e-postayla
 *   POST /api/uyelik/sifre-sifirla  {token, password}
 *   GET  /api/uyelik/adresler   uyenin adresleri (Asama 5.1, K-96)
 *   POST /api/uyelik/adres-kaydet     {id?, title, fullName, ...}
 *   POST /api/uyelik/adres-sil        {id}
 *   POST /api/uyelik/adres-varsayilan {id}
 *   GET  /api/uyelik/favoriler  uyenin favori urunleri
 *   POST /api/uyelik/favori-ekle      {ids}: tek urun ya da giriste tarayicidaki liste
 *   POST /api/uyelik/favori-cikar     {id}
 *
 * Oturum cerezi ve istek denetimi: lib/server/session-cookie.ts. Kurallar:
 * packages/auth/src/server.
 */

export const runtime = "nodejs";

const SCOPE = "site";
type Context = { params: Promise<{ islem: string }> };

export async function GET(request: NextRequest, context: Context) {
  const { islem } = await context.params;
  if (!usesDatabase() || !["ben", "adresler", "favoriler"].includes(islem)) return notFound();
  const token = request.cookies.get(SESSION_COOKIES[SCOPE])?.value;
  const session = await readSession(database(), token, SCOPE);
  if (islem !== "ben") {
    if (!session) return clearSessionCookie(json({ ok: false, error: AUTH_ERRORS.sessionEnded }, 401), request, SESSION_COOKIES[SCOPE]);
    return islem === "adresler"
      ? json({ ok: true, addresses: await listAddresses(database(), session.user.id) })
      : json({ ok: true, ids: await listFavourites(database(), session.user.id) });
  }
  if (!session) {
    const response = json({ ok: true, user: null });
    return token ? clearSessionCookie(response, request, SESSION_COOKIES[SCOPE]) : response;
  }
  // Kayan oturum: cerezin suresi de oturumla birlikte uzar.
  return setSessionCookie(json({ ok: true, user: publicUser(session.user) }), request, SESSION_COOKIES[SCOPE], {
    token: token!,
    expiresAt: session.expiresAt,
  });
}

export async function POST(request: NextRequest, context: Context) {
  const { islem } = await context.params;
  if (!usesDatabase()) return notFound();
  if (!sameOrigin(request)) return json({ ok: false, error: "baska-site" }, 403);
  const body = (await readJsonObject(request)) ?? {};
  const db = database();
  const token = request.cookies.get(SESSION_COOKIES[SCOPE])?.value;

  if (islem === "giris" || islem === "kayit") {
    const result = await db.transaction((tx) =>
      islem === "giris" ? login(tx, body, SCOPE, clientInfo(request)) : register(tx, body, clientInfo(request)),
    );
    if (!result.ok) return failure(result);
    await deleteSession(db, token);
    return setSessionCookie(json({ ok: true, user: result.user }), request, SESSION_COOKIES[SCOPE], result.session);
  }
  if (islem === "cikis") {
    await deleteSession(db, token);
    return clearSessionCookie(json({ ok: true }), request, SESSION_COOKIES[SCOPE]);
  }
  if (islem === "sifre-unuttum") {
    const reset = await db.transaction((tx) => requestPasswordReset(tx, body.email));
    if (reset) {
      // Baglanti sitenin tanimli adresiyle kurulur (istegin Host basligiyla degil).
      const link = `${getSiteUrl()}/sifre-sifirla?anahtar=${reset.token}`;
      // Uyenin adi yazilmaz: ad alanina yazilan serbest metin Zenweld'in
      // adresinden baskasina gitmesin (kod incelemesi 2.5).
      const body = tr.auth.reset.mailBody;
      const page = sourcePath(request);
      // E-posta yanittan sonra gider: hesap varken yanit gecikmesin (kimin
      // uye oldugu yanit suresinden anlasilmasin; kod incelemesi 2.2).
      after(async () => {
        const mail = await sendCustomerMail({
          to: reset.email,
          subject: tr.auth.reset.mailSubject,
          text: fill(body, { link }),
          // Yazismalara baglantisiz yazilir: kaydi goren kimse sifreyi degistiremesin.
          logText: fill(body, { link: tr.auth.reset.linkHidden }),
          log: { type: "sifre-sifirlama", sourcePath: page },
        });
        if (!mail.delivered) console.warn(`Şifre sıfırlama e-postası gönderilemedi (${mail.reason}).`);
      });
    }
    return json({ ok: true });
  }
  if (islem === "sifre-sifirla") {
    const result = await db.transaction((tx) => resetPassword(tx, { token: body.token, password: body.password }));
    return result.ok ? clearSessionCookie(json({ ok: true }), request, SESSION_COOKIES[SCOPE]) : failure(result);
  }

  const session = await readSession(db, token, SCOPE);
  if (!session) return clearSessionCookie(json({ ok: false, error: AUTH_ERRORS.sessionEnded }, 401), request, SESSION_COOKIES[SCOPE]);
  const userId = session.user.id;
  switch (islem) {
    case "profil": {
      const result = await updateProfile(db, userId, body);
      return result.ok ? json({ ok: true, user: result.user }) : failure(result);
    }
    case "sifre": {
      const result = await db.transaction((tx) => changePassword(tx, userId, session.sessionId, body, clientInfo(request)));
      return result.ok ? json({ ok: true }) : failure(result);
    }
    case "hesap-sil": {
      const result = await db.transaction((tx) => deleteAccount(tx, userId, body, clientInfo(request)));
      return result.ok ? clearSessionCookie(json({ ok: true }), request, SESSION_COOKIES[SCOPE]) : failure(result);
    }
    case "adres-kaydet":
    case "adres-sil":
    case "adres-varsayilan": {
      // Varsayilan adres kurali birden fazla yazmada korunur: tek islem.
      const result = await db.transaction((tx) =>
        islem === "adres-kaydet"
          ? saveAddress(tx, userId, body)
          : islem === "adres-sil"
            ? deleteAddress(tx, userId, body.id)
            : setDefaultAddress(tx, userId, body.id),
      );
      return result.ok ? json({ ok: true, addresses: result.addresses }) : failure(result);
    }
    case "favori-ekle":
    case "favori-cikar": {
      const result =
        islem === "favori-ekle"
          ? await db.transaction((tx) => addFavourites(tx, userId, body.ids))
          : await removeFavourite(db, userId, body.id);
      return result.ok ? json({ ok: true, ids: result.ids }) : failure(result);
    }
    default:
      return notFound();
  }
}
