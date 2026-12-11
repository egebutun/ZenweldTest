import { after, type NextRequest } from "next/server";
import {
  createQuote,
  createReview,
  createServiceRequest,
  decideServiceApprovalAsCustomer,
  findServiceRequestStatus,
  findWarranty,
  memberQuotes,
  memberServiceRequests,
  memberSupportMessages,
  memberWarranties,
  registerWarranty,
  sentMailsTo,
  submitWarrantyInvoice,
  warrantySerialBasis,
  withFileRollback,
  type FormFailure,
} from "@zenweld/db";
import {
  isServiceableProduct,
  SERVICE_CONFIRMATION_SUBJECT,
  SERVICE_CONFIRMATIONS_PER_HOUR,
  serialWarranty,
  serviceCreatedMail,
  turkeyDateKey,
  type WarrantyRecord,
} from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { quoteNotice, reviewNotice, serviceNotice, warrantyNotice } from "@/lib/form-text";
import { getDatabaseCatalog } from "@/lib/server/catalog";
import { database, usesDatabase } from "@/lib/server/db";
import { fileStorage } from "@/lib/server/files";
import { isBot, recordBot, sendCustomerMail, sourcePath } from "@/lib/server/mail";
import { sendNotification } from "@/lib/server/notify";
import { siteMember } from "@/lib/server/member";
import { notifyServiceAssigned } from "@/lib/server/service-mail";
import { clientInfo, json, notFound, sameOrigin, readJsonObject } from "@/lib/server/session-cookie";
import { STATUS_TOO_MANY, statusQueryBlocked, statusQueryFailed } from "@/lib/server/attempts";

/**
 * FORMLAR (veritabani modu; Asama 5.3)
 *
 *   POST /api/formlar/teklif   Teklif Al          -> {code}
 *   POST /api/formlar/servis   servis talebi      -> {code}
 *   POST /api/formlar/garanti  garanti kaydi
 *   POST /api/formlar/garanti-fatura  Fatura Kontrol'un istedigi yeni fatura (garanti
 *                              sorgulama; seri no + kayittaki e-posta; KARARLAR K-142)
 *   POST /api/formlar/yorum    urun yorumu (panel onayi bekler); video islenemediyse {videoDropped: true}
 *   POST /api/formlar/servis-onay  ucret onayi: musteri garanti disi isin listesini onaylar ya da reddeder
 *                              {code, approvalId, decision: approved | rejected, last4?} (uye kendi talebinde;
 *                              uye olmayan talep no + telefonun son 4 hanesiyle; yanlis deneme sinirli; 5.2, K-153)
 *   GET  /api/formlar/garanti?seri=...  garanti sorgulama (herkes)
 *   GET  /api/formlar/seri?no=...       garanti ve servis formu: seri numarasinin satis kaydi (herkes;
 *                                       dogrudan satis mi, model; alici bilgisi yok) ve garanti durumu
 *   GET  /api/formlar/servis-durum?kod=...&tel=...  uye olmayanin servis talebi durumu (son 4 hane;
 *                                       yanlis deneme sinirli; K-134)
 *   GET  /api/formlar/teklifler          uyenin teklifleri
 *   GET  /api/formlar/garantiler         uyenin garantileri (e-postasiyla)
 *   GET  /api/formlar/servis-talepleri   uyenin servis talepleri (ic not ve servis yok; K-117)
 *   GET  /api/formlar/mesajlar           uyenin mesajlari ve panelden gelen yanitlar (ic not yok; K-130)
 *
 * Kurallar: packages/db/src/forms.ts. Formlar ziyaretciye de aciktir;
 * giris yapmissa uye oturum cerezinden bulunur. Bot tuzagi doluysa kayit
 * yapilmaz, basarili gibi yanit verilir. info@zenweld.com bildirimi
 * kayittan sonra gider; yanit onu beklemez.
 */

export const runtime = "nodejs";

type Context = { params: Promise<{ tur: string }> };


const failure = (result: FormFailure) => json({ ok: false, error: result.error }, result.status);

export async function GET(request: NextRequest, context: Context) {
  const { tur } = await context.params;
  if (!usesDatabase()) return notFound();
  const db = database();
  if (tur === "garanti") {
    const warranty = await findWarranty(db, request.nextUrl.searchParams.get("seri"));
    return json({ ok: true, warranty: warranty && (await withProductNames([warranty]))[0] });
  }
  if (tur === "seri") {
    const no = request.nextUrl.searchParams.get("no");
    // Makinenin garanti durumu (servis talebi formu; K-134): yalnizca durum ve bitis.
    const found = await findWarranty(db, no);
    const { state } = serialWarranty(found?.serialNumber, found ? [found as WarrantyRecord] : [], turkeyDateKey(new Date()));
    const warranty = { state, expiresAt: found?.expiresAt };
    const basis = await warrantySerialBasis(db, no);
    if (!basis) return json({ ok: true, serial: null, warranty });
    // Urun yayinda degilse ve satistan kalkmis da degilse (taslak) model formda secilir (K-169).
    const catalog = await getDatabaseCatalog();
    const product = catalog?.products.find((p) => p.id === basis.productId && isServiceableProduct(p));
    return json({
      ok: true,
      serial: {
        direct: basis.direct,
        saleDate: basis.saleDate,
        productId: product?.id,
        categorySlug: product?.categorySlug,
        productName: product?.name,
      },
      warranty,
    });
  }
  if (tur === "servis-durum") {
    // Uye olmayan musterinin durum sorgusu (K-134): talep no + telefonun son 4 hanesi; yanlis deneme sinirli.
    const ip = clientInfo(request).ip;
    const code = request.nextUrl.searchParams.get("kod");
    if (statusQueryBlocked(ip, code)) return json({ ok: false, error: STATUS_TOO_MANY }, 429);
    const found = await findServiceRequestStatus(db, code, request.nextUrl.searchParams.get("tel"));
    if (!found) {
      statusQueryFailed(ip, code);
      return json({ ok: false, error: tr.service.statusNotFound }, 404);
    }
    return json({ ok: true, request: found });
  }
  if (tur !== "teklifler" && tur !== "garantiler" && tur !== "servis-talepleri" && tur !== "mesajlar") return notFound();
  const member = await siteMember(request);
  if (!member) return json({ ok: false, error: tr.auth.errors.sessionEnded }, 401);
  if (tur === "servis-talepleri") return json({ ok: true, serviceRequests: await memberServiceRequests(db, member.id) });
  if (tur === "mesajlar") return json({ ok: true, messages: await memberSupportMessages(db, member.id) });
  if (tur === "teklifler") return json({ ok: true, quotes: await memberQuotes(db, member.id) });
  // Garantiler uyenin e-postasiyla eslesir: e-posta dogrulanana kadar liste bos (KARARLAR K-184).
  if (member.emailVerified === false) return json({ ok: true, warranties: [] });
  return json({ ok: true, warranties: await withProductNames(await memberWarranties(db, member.email)) });
}

/**
 * Garanti kaydinin urun adi (garanti sorgulama, Hesabim › Garantilerim):
 * tarayiciya giden katalogda yalnizca yayindaki urunler var; yayindan
 * kalkmis makinenin adi da gorunsun diye ad sunucuda tam katalogdan eklenir.
 */
async function withProductNames<T extends { productId: string }>(records: T[]): Promise<(T & { productName?: string })[]> {
  const products = (await getDatabaseCatalog())?.products ?? [];
  return records.map((r) => ({ ...r, productName: products.find((p) => p.id === r.productId)?.name }));
}

// Yeni fatura (Fatura Kontrol'un istedigi) garanti kaydinin turundedir (e-posta kaydi, bot tuzagi).
const TYPES = { teklif: "teklif", servis: "servis", garanti: "garanti", "garanti-fatura": "garanti", yorum: "yorum" } as const;

export async function POST(request: NextRequest, context: Context) {
  const { tur } = await context.params;
  if (tur === "servis-onay") return serviceApproval(request);
  if (!usesDatabase() || !Object.hasOwn(TYPES, tur)) return notFound();
  if (!sameOrigin(request)) return json({ ok: false, error: "baska-site" }, 403);
  const type = TYPES[tur as keyof typeof TYPES];
  const body = (await readJsonObject(request)) ?? {};
  const page = sourcePath(request);
  if (isBot(body)) {
    await recordBot({ type, sourcePath: page });
    return json({ ok: true, code: "" });
  }
  const catalog = await getDatabaseCatalog();
  if (!catalog) return notFound();
  const member = await siteMember(request);
  const db = database();
  const at = new Date();

  if (tur === "garanti-fatura") {
    // Islem geri alinirsa yazilan fatura dosyasi silinir (withFileRollback).
    const result = await withFileRollback(fileStorage(), (files) => db.transaction((tx) => submitWarrantyInvoice(tx, body, at, catalog, files)));
    if (!result.ok) return failure(result);
    const { warranty } = result;
    return json({ ok: true, check: warranty.check, startsAt: warranty.startsAt, expiresAt: warranty.expiresAt });
  }

  switch (type) {
    case "teklif": {
      const result = await db.transaction((tx) => createQuote(tx, member, body, at, catalog));
      if (!result.ok) return failure(result);
      const { quote } = result;
      after(() => sendNotification("teklif", quoteNotice(quote, tr), { sourcePath: page, entity: { type: "quotes", id: quote.id } }));
      return json({ ok: true, code: quote.code });
    }
    case "servis": {
      // Talepte garanti kaydi da acilabilir (fatura dosyasiyla); islem geri alinirsa dosya silinir (withFileRollback).
      const result = await withFileRollback(fileStorage(), (files) => db.transaction((tx) => createServiceRequest(tx, member, body, at, catalog, files)));
      if (!result.ok) return failure(result);
      const { request: record, assigned, warranty } = result;
      // Atanan servise "yeni talebiniz var" (kisisel bilgi yok; K-134).
      if (assigned) after(() => notifyServiceAssigned(record, assigned));
      // Talepte faturayla garanti kaydi da acildiysa Zenweld'e garanti bildirimi (kod incelemesi 6.5).
      if (warranty) {
        after(() => sendNotification("garanti", warrantyNotice(warranty, record.productName), { sourcePath: page, entity: { type: "warranties", id: warranty.id } }));
      }
      const entity = { type: "service_requests", id: record.id };
      // Zenweld'e bildirim ve musteriye "talebiniz alindi" (servis bilgisi yok; KARARLAR K-117).
      const mail = serviceCreatedMail(record, catalog.categories.find((c) => c.slug === record.categorySlug)?.name);
      after(async () => {
        await sendNotification("servis", serviceNotice(record, tr), { sourcePath: page, entity });
        // Ayni adrese saatte en cok SERVICE_CONFIRMATIONS_PER_HOUR onay (K-171):
        // form baskasinin adresine e-posta yagdirmak icin kullanilamasin. Talep
        // yine acilir; servise ve Zenweld'e giden e-postalar degismez.
        const sent = await sentMailsTo(db, "servis", record.email, new Date(Date.now() - 3_600_000), SERVICE_CONFIRMATION_SUBJECT);
        if (sent >= SERVICE_CONFIRMATIONS_PER_HOUR) {
          console.warn(`Servis talebi ${record.code}: aynı adrese saatte ${SERVICE_CONFIRMATIONS_PER_HOUR} onay gönderildi; müşteriye e-posta gönderilmedi.`);
          return;
        }
        await sendCustomerMail({ to: record.email, subject: mail.subject, text: mail.body, log: { type: "servis", entity, sourcePath: page } });
      });
      return json({ ok: true, code: record.code });
    }
    case "garanti": {
      const result = await withFileRollback(fileStorage(), (files) => db.transaction((tx) => registerWarranty(tx, body, at, catalog, files)));
      if (!result.ok) return failure(result);
      const { warranty, productName } = result;
      after(() =>
        sendNotification("garanti", warrantyNotice(warranty, productName), {
          sourcePath: page,
          entity: { type: "warranties", id: warranty.id },
        }),
      );
      return json({
        ok: true,
        serialNumber: warranty.serialNumber,
        startsAt: warranty.startsAt,
        expiresAt: warranty.expiresAt,
        check: warranty.check,
        extended: warranty.extended,
      });
    }
    case "yorum": {
      // Yorum yazilamazsa o sirada depoya yazilan fotograf ve videolar silinir (withFileRollback).
      // Video islemesi uzun surebildigi icin kayit uzun bir veritabani islemine alinmaz.
      const result = await withFileRollback(fileStorage(), (files) => createReview(db, member, body, at, catalog, files));
      if (!result.ok) return failure(result);
      const { review, productName, videoDropped } = result;
      after(() =>
        sendNotification("yorum", reviewNotice(review, productName), { sourcePath: page, entity: { type: "reviews", id: review.id } }),
      );
      // Video islenemediyse yorum yine kaydedilir; musteriye "video alinamadi" denir.
      return json({ ok: true, ...(videoDropped && { videoDropped: true }) });
    }
  }
}

/**
 * Ucret onayi (5.2; K-153): musterinin karari. Uye kendi talebinde karar
 * verir; digerinde talep no ve telefonun son 4 hanesi gerekir (durum
 * sorgusunun yanlis deneme siniri burada da gecerli).
 */
async function serviceApproval(request: NextRequest) {
  if (!usesDatabase()) return notFound();
  if (!sameOrigin(request)) return json({ ok: false, error: "baska-site" }, 403);
  const ip = clientInfo(request).ip;
  const body = (await readJsonObject(request)) ?? {};
  if (statusQueryBlocked(ip, body.code)) return json({ ok: false, error: STATUS_TOO_MANY }, 429);
  const member = await siteMember(request);
  const result = await database().transaction((tx) => decideServiceApprovalAsCustomer(tx, member?.id ?? null, body, new Date(), ip));
  if (!result.ok) {
    if (result.status === 404) statusQueryFailed(ip, body.code);
    return failure(result);
  }
  return json({ ok: true, request: result.request });
}
