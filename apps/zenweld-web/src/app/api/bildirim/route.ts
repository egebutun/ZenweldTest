import { after, NextResponse, type NextRequest } from "next/server";
import { isValidEmail } from "@zenweld/data";
import { saveSupportMessage } from "@zenweld/db";
import { database, usesDatabase } from "@/lib/server/db";
import { botResult, isBot, readFields, recordBot, savedResult, sourcePath } from "@/lib/server/mail";
import { siteMember } from "@/lib/server/member";
import { sameOrigin, readJsonObject } from "@/lib/server/session-cookie";
import { isNotificationType, prepareNotification } from "@/lib/server/notify";

/**
 * FORM BILDIRIMLERI — info@zenweld.com
 *
 * Sitedeki formlar gonderilince Zenweld'e e-posta gider (bayilik basvurusu
 * ve urun destek sorusu kendi uclarindan: /api/bayilik, /api/destek).
 * Kayit tutan formlarin (teklif, servis, garanti, yorum, uyelik, siparis, iade)
 * kaydi ayrica yonetim panelindedir; e-posta haber vermek icindir.
 * Veritabani modunda siparis, iade, teklif, servis, garanti ve yorum
 * bildirimini kaydi yapan sunucu gonderir (/api/siparis, /api/formlar);
 * iletisim formu burada kendi tablosuna da yazilir (KARARLAR K-81;
 * Asama 5.3). Sablonlar: lib/server/notify.ts.
 */

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  // Baska siteden gelen istek reddedilir (kod incelemesi 2.6; diger formlardaki gibi).
  if (!sameOrigin(request)) return NextResponse.json({ ok: false, error: "baska-site" }, { status: 403 });
  const body = await readJsonObject(request);
  const page = sourcePath(request);
  if (body && isBot(body)) {
    if (isNotificationType(body.type)) await recordBot({ type: body.type, sourcePath: page });
    return NextResponse.json(botResult());
  }
  const data = body?.data;
  if (!body || !isNotificationType(body.type) || !data || typeof data !== "object" || Array.isArray(data)) {
    return NextResponse.json({ ok: false, error: "gecersiz-istek" }, { status: 400 });
  }
  const type = body.type;
  const fields = data as Record<string, unknown>;
  // Alanlar kayittan once denetlenir; e-posta sonra gonderilir.
  const send = prepareNotification(type, fields);
  if (!send) return NextResponse.json({ ok: false, error: "gecersiz-alan" }, { status: 400 });

  // Veritabani modu: iletisim mesaji once kaydedilir.
  let entity: { type: string; id: string } | undefined;
  if (usesDatabase() && type === "iletisim") {
    const v = readFields(fields, ["name", "email", "subject", "message"]);
    if (!v || !v.name || !isValidEmail(v.email) || !v.message) {
      return NextResponse.json({ ok: false, error: "eksik-alan" }, { status: 400 });
    }
    const member = await siteMember(request);
    entity = {
      type: "support_messages",
      id: await saveSupportMessage(
        database(),
        member,
        { type: "iletisim", name: v.name, email: v.email, subject: v.subject, message: v.message, pageUrl: page },
        new Date(),
      ),
    };
  }

  // Kaydedildiyse e-posta yanittan sonra gider ve form ulasmis sayilir
  // (lib/notify.ts › reached); kayit yoksa e-postanin sonucu beklenir.
  if (entity) {
    const saved = entity;
    after(() => send({ sourcePath: page, entity: saved }));
    return NextResponse.json(savedResult());
  }
  return NextResponse.json(await send({ sourcePath: page }));
}
