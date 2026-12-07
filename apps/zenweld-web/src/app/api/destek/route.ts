import { after, NextResponse, type NextRequest } from "next/server";
import { SUPPORT_QUESTION_LIMITS, sitePath, supportQuestionProblem } from "@zenweld/data";
import { saveSupportMessage } from "@zenweld/db";
import { database, usesDatabase } from "@/lib/server/db";
import { botResult, isBot, readFields, readJsonObject, recordBot, savedResult, sendMail, sourcePath } from "@/lib/server/mail";
import { getSiteUrl } from "@/lib/seo";
import { siteMember } from "@/lib/server/member";
import { sameOrigin } from "@/lib/server/session-cookie";

/**
 * URUN DESTEK TALEBI — E-POSTA GONDERIMI
 *
 * Urun sayfasindaki destek sohbetinden gelen soruyu Zenweld'e iletir.
 * Kurulum ve demo davranisi: lib/server/mail.ts. E-posta gonderilemezse
 * arayuz ziyaretciye dogrudan yazabilecegi adresi gosterir. Veritabani
 * modunda soru support_messages'a da yazilir (KARARLAR K-81; Asama 5.3).
 *
 * Sunucu tarayicidaki formla ayni kurali denetler (packages/data ›
 * supportQuestionProblem): soru, e-posta ya da telefon zorunlu; e-posta
 * yazildiysa gecerli olmali (400). Alanlar en fazla SUPPORT_QUESTION_LIMITS
 * kadar alinir. E-postadaki "Uye mi" veritabani modunda oturumdan bulunur;
 * demo modunda sunucuda oturum yoktur, tarayicinin bildirdigi yazilir.
 * Urun sayfasinin adresi yalnizca sitenin kendi sayfasiysa alinir (site ici
 * yol; packages/data › sitePath): panelde ve e-postada baska siteye giden
 * baglanti olmasin (kod incelemesi 7.6).
 */

export const runtime = "nodejs";

const KEYS = ["productName", "productSku", "productUrl", "message", "name", "email", "phone", "isMember"] as const;

export async function POST(request: NextRequest) {
  // Baska siteden gelen istek reddedilir (kod incelemesi 2.6; diger formlardaki gibi).
  if (!sameOrigin(request)) return NextResponse.json({ ok: false, error: "baska-site" }, { status: 403 });
  const body = await readJsonObject(request);
  const page = sourcePath(request);
  if (body && isBot(body)) {
    await recordBot({ type: "urun-destek", sourcePath: page });
    return NextResponse.json(botResult());
  }
  const values = body && readFields(body, KEYS, SUPPORT_QUESTION_LIMITS);
  if (!values) return NextResponse.json({ ok: false, error: "gecersiz-istek" }, { status: 400 });
  // Ulasilabilecek bir kanal olmadan talebi almak anlamsiz.
  const problem = supportQuestionProblem(values);
  if (problem) return NextResponse.json({ ok: false, error: problem }, { status: 400 });

  // Sitenin kendi sayfasi degilse adres alinmaz (oltalama baglantisi olmasin).
  const productPath = sitePath(values.productUrl, request.nextUrl.origin);
  const member = await siteMember(request);
  const isMember = usesDatabase() ? member !== null : values.isMember === "true";
  const id = usesDatabase()
    ? await saveSupportMessage(
        database(),
        member,
        {
          type: "urun-destek",
          name: values.name,
          email: values.email,
          phone: values.phone,
          message: values.message,
          productSku: values.productSku,
          productName: values.productName,
          pageUrl: productPath,
        },
        new Date(),
      )
    : undefined;
  const mail = () =>
    sendMail({
      subject: `Ürün destek talebi — ${values.productName || "Ürün"} (${values.productSku || "-"})`,
      title: "Ürün destek talebi",
      rows: [
        ["Ürün", values.productName],
        ["Ürün kodu", values.productSku],
        // E-postada tiklanabilir tam adres: sitenin genel adresiyle (vekil arkasindaki ic adres degil).
        ["Ürün sayfası", productPath ? `${getSiteUrl()}${productPath}` : ""],
        ["Ad Soyad", values.name],
        ["E-posta", values.email],
        ["Telefon", values.phone],
        ["Üye mi", isMember ? "Evet" : "Hayır"],
      ],
      note: ["Soru", values.message],
      replyTo: values.email,
      log: { type: "urun-destek", sourcePath: page, entity: id ? { type: "support_messages", id } : undefined },
    });
  // Kaydedildiyse e-posta yanittan sonra gider; kayit yoksa (demo) sonucu beklenir.
  if (id) {
    after(mail);
    return NextResponse.json(savedResult());
  }
  return NextResponse.json(await mail());
}
