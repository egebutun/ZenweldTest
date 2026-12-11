import { after, NextResponse, type NextRequest } from "next/server";
import { DEALER_FORM_LIMITS, dealerApplicationFields, dealerApplicationProblem } from "@zenweld/data";
import { saveDealerApplication } from "@zenweld/db";
import { tr } from "@zenweld/i18n";
import { database, usesDatabase } from "@/lib/server/db";
import { botResult, isBot, readFields, recordBot, savedResult, sendMail, sourcePath } from "@/lib/server/mail";
import { siteMember } from "@/lib/server/member";
import { sameOrigin, readJsonObject } from "@/lib/server/session-cookie";

/**
 * BAYILIK BASVURUSU — E-POSTA GONDERIMI
 *
 * Basvuru formunu Zenweld'e iletir. Kurulum ve demo davranisi:
 * lib/server/mail.ts. Veritabani modunda basvuru dealer_applications'a da
 * yazilir (KARARLAR K-81; Asama 5.3); e-posta gitmese de basvuru ulasmis
 * sayilir.
 *
 * Sunucu tarayicidaki formla ayni kurali denetler (packages/data ›
 * dealerApplicationProblem): firma, sehir, yetkili, telefon ve gecerli
 * e-posta zorunlu (400); alanlar en fazla DEALER_FORM_LIMITS kadar alinir.
 * E-postada Showroom ve Servis kabiliyeti paneldeki gibi "Evet" / "Hayır"
 * yazar (formdan "evet" / "hayir" gelir; secilmediyse bos).
 */

export const runtime = "nodejs";

const yesNoText = (value: boolean | undefined) => (value === undefined ? "" : value ? tr.common.yes : tr.common.no);

const FIELDS = [
  ["company", "Firma unvanı"],
  ["taxOffice", "Vergi dairesi / no"],
  ["city", "Şehir"],
  ["sector", "Faaliyet alanı"],
  ["years", "Sektördeki yıl"],
  ["brands", "Çalıştığı markalar"],
  ["hasShowroom", "Showroom var mı"],
  ["hasService", "Servis kabiliyeti"],
  ["contactName", "Yetkili kişi"],
  ["email", "E-posta"],
  ["phone", "Telefon"],
  ["message", "Not"],
] as const;

export async function POST(request: NextRequest) {
  // Baska siteden gelen istek reddedilir (kod incelemesi 2.6; diger formlardaki gibi).
  if (!sameOrigin(request)) return NextResponse.json({ ok: false, error: "baska-site" }, { status: 403 });
  const body = await readJsonObject(request);
  const page = sourcePath(request);
  if (body && isBot(body)) {
    await recordBot({ type: "bayilik", sourcePath: page });
    return NextResponse.json(botResult());
  }
  const values = body && readFields(body, FIELDS.map(([key]) => key), DEALER_FORM_LIMITS);
  if (!values) return NextResponse.json({ ok: false, error: "gecersiz-istek" }, { status: 400 });
  const problem = dealerApplicationProblem(values);
  if (problem) return NextResponse.json({ ok: false, error: problem }, { status: 400 });

  const id = usesDatabase()
    ? await saveDealerApplication(database(), await siteMember(request), values, new Date())
    : undefined;
  const fields = dealerApplicationFields(values);
  const text = (key: (typeof FIELDS)[number][0]) =>
    key === "hasShowroom" || key === "hasService" ? yesNoText(fields[key]) : values[key];
  const mail = () =>
    sendMail({
      subject: `Bayilik başvurusu — ${values.company}`,
      title: "Bayilik başvurusu",
      rows: FIELDS.map(([key, label]) => [label, text(key)]),
      replyTo: values.email,
      log: { type: "bayilik", sourcePath: page, entity: id ? { type: "dealer_applications", id } : undefined },
    });
  // Kaydedildiyse e-posta yanittan sonra gider; kayit yoksa (demo) sonucu beklenir.
  if (id) {
    after(mail);
    return NextResponse.json(savedResult());
  }
  return NextResponse.json(await mail());
}
