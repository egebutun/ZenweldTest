import { randomBytes } from "node:crypto";
import { and, asc, desc, eq, inArray, isNotNull, ne, notInArray, sql } from "drizzle-orm";
import {
  accountPoint,
  checkInvoiceFile,
  checkReviewMedia,
  INVOICE_FILE,
  INVOICE_FILE_ERRORS,
  invoiceFileKey,
  newInvoiceFields,
  planWarranty,
  warrantyBasis,
  type MachineSerial,
  type WarrantyBasis,
  type WarrantyForm,
  dealerApplicationFields,
  findVariant,
  FORM_CODE_DIGITS,
  isQuotable,
  normalizeSerial,
  parseDataUrl,
  PAYMENT_PREFERENCES,
  productOptionsView,
  QUOTE_TERM_DAYS,
  quoteCodePrefix,
  REVIEW_MEDIA,
  reviewMediaKey,
  reviewMediaSizeError,
  uploadAddress,
  SERVICE_COMPLAINT_MAX,
  SERVICE_REASONS,
  memberQuote,
  memberWarranty,
  memberSupportMessage,
  CENTER_POINT,
  CUSTOMER_ACTOR,
  SERVICE_FLOW_ERRORS,
  autoAssign,
  serviceActor,
  type ServiceSessionAccount,
  provinceName,
  serviceCodePrefix,
  type MemberSupportMessage,
  type ProductReview,
  type ReviewMedia,
  type Quote,
  type ServiceRequest,
  type WarrantyRecord,
  type ZenweldDatabase,
  isServiceableProduct,
  isValidEmail,
  MAX_QUOTE_QUANTITY,
} from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { nextRecordCode } from "./codes";
import { emailMessageOf } from "./email-log";
import type { FileStorage } from "./file-storage";
import { cleanReviewImage, cleanReviewVideo } from "./media-clean";
import type { Member, OrderDb } from "./orders";
import { readQuotes, readServiceRequests, readWarranties, reviewRecord } from "./read";
import { assignedPoint, insertEvents, readServicePoints, type AssignedPoint } from "./service-flow";
import * as s from "./schema";
import { single } from "./rows";
import { newId, record, text } from "./panel";
import { writeAudit } from "./audit";
import { lockName } from "./lock";

/**
 * FORMLAR SUNUCUDA (veritabani modu; Asama 5.3)
 *
 * Teklif Al, servis talebi, garanti kaydi ve urun yorumu sunucuda,
 * tarayicidaki formla ayni kurallarla (packages/data › forms.ts) yeniden
 * denetlenip yazilir; kayit numarasini sunucu verir. Urun ve kategori
 * bilgisi (ad, kod, secenek adi) tarayicidan degil katalogdan alinir.
 *
 * Yalnizca e-postaya giden formlar (iletisim, bayilik, urun destek sorusu)
 * da kendi tablolarina yazilir (KARARLAR K-81). Gonderilen
 * her e-posta email_log'a yazilir (emails.ts › logEmail).
 *
 * Yazan fonksiyonlar bir islem (transaction) icinde cagrilir.
 */

/** Formlarin denetiminde kullanilan katalog parcasi. */
export type FormCatalog = Pick<ZenweldDatabase, "products" | "categories" | "optionDefinitions">;

export interface FormFailure {
  ok: false;
  status: 400 | 404 | 409 | 503;
  error: string;
}

const fail = (status: FormFailure["status"], error: string): FormFailure => ({ ok: false, status, error });
const MAX_QUOTE_LINES = 100;

/* ------------------------------- Teklif ------------------------------- */

/**
 * Teklif Al. Firma adi bireysel uye disinda zorunludur; ad soyad, telefon ve
 * gecerli e-posta zorunludur; listede en az bir urun olmalidir.
 */
export async function createQuote(
  db: OrderDb,
  member: Member | null,
  input: Record<string, unknown>,
  at: Date,
  catalog: FormCatalog,
): Promise<{ ok: true; quote: Quote } | FormFailure> {
  const fields = {
    companyName: text(input.companyName),
    contactName: text(input.contactName),
    email: text(input.email),
    phone: text(input.phone, 40),
    taxNumber: text(input.taxNumber, 20),
    city: text(input.city, 80),
    message: text(input.message, 4000),
  };
  if ((member?.role !== "individual" && !fields.companyName) || !fields.contactName || !fields.phone) {
    return fail(400, tr.quote.required);
  }
  if (!isValidEmail(fields.email)) return fail(400, tr.quote.invalidEmail);
  const paymentPreference = PAYMENT_PREFERENCES.find((p) => p === input.paymentPreference);
  if (!paymentPreference) return fail(400, tr.quote.required);
  const termDays = paymentPreference === "vadeli" ? Number(input.termDays) : undefined;
  if (termDays !== undefined && !QUOTE_TERM_DAYS.includes(termDays)) return fail(400, tr.quote.required);

  const wanted = Array.isArray(input.items) ? input.items.map(record) : [];
  if (wanted.length === 0) return fail(400, tr.quote.emptyList);
  if (wanted.length > MAX_QUOTE_LINES) return fail(400, tr.quote.listChanged);
  const items: Quote["items"] = [];
  const variants: (string | null)[] = [];
  for (const w of wanted) {
    const product = catalog.products.find((p) => p.id === w.productId && isQuotable(p));
    const quantity = Number(w.quantity);
    if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUOTE_QUANTITY) {
      return fail(409, tr.quote.listChanged);
    }
    const view = productOptionsView(product, catalog.optionDefinitions);
    const variant = view ? findVariant(view, typeof w.variantId === "string" ? w.variantId : undefined) : undefined;
    if (view && !variant) return fail(409, tr.quote.listChanged);
    items.push({
      productId: product.id,
      productName: product.name,
      sku: variant?.sku || product.sku,
      variantLabel: variant?.fullLabel,
      quantity,
    });
    variants.push(variant?.id ?? null);
  }

  const id = newId("q");
  const code = await nextRecordCode(db, s.quotes, quoteCodePrefix(at), FORM_CODE_DIGITS);
  await db.insert(s.quotes).values({
    id,
    code,
    userId: member?.id ?? null,
    status: "new",
    ...fields,
    taxNumber: fields.taxNumber || null,
    paymentPreference,
    termDays: termDays ?? null,
    message: fields.message || null,
    createdAt: at,
    updatedAt: at,
  });
  await db.insert(s.quoteItems).values(
    items.map((item, line) => ({
      quoteId: id,
      line,
      productId: item.productId,
      variantId: variants[line],
      productName: item.productName,
      sku: item.sku ?? null,
      variantLabel: item.variantLabel ?? null,
      quantity: item.quantity,
    })),
  );
  const quote = single(await readQuotes(db, eq(s.quotes.id, id)));
  return { ok: true, quote };
}

/** Uyenin teklifleri (Hesabim › Tekliflerim); ic not ve atanan temsilci donmez. */
export const memberQuotes = async (db: OrderDb, userId: string) => (await readQuotes(db, eq(s.quotes.userId, userId))).map(memberQuote);

/* ---------------------------- Servis talebi ---------------------------- */

/**
 * Servis talebinin alanlari (site formu ve servisin elden gelen makine icin
 * actigi kayit ayni kurali kullanir). Seri numarasi zorunlu; satis
 * kayitlarinda varsa model oradan gelir (urun yayindaysa), yoksa formda
 * secilen model (KARARLAR K-134).
 */
async function serviceRequestFields(
  db: OrderDb,
  input: Record<string, unknown>,
  catalog: FormCatalog,
): Promise<{ ok: true; fields: Omit<ServiceRequest, "id" | "code" | "status" | "createdAt" | "updatedAt" | "userId"> & { categoryId: string } } | FormFailure> {
  const fields = {
    complaint: text(input.complaint, SERVICE_COMPLAINT_MAX),
    companyName: text(input.companyName),
    address: text(input.address, 500),
    city: text(input.city, 80),
    district: text(input.district, 80),
    email: text(input.email),
    phone: text(input.phone, 40),
    contactName: text(input.contactName),
    contactGsm: text(input.contactGsm, 40),
  };
  const serialNumber = normalizeSerial(text(input.serialNumber, 60));
  if (!serialNumber) return fail(400, tr.service.serialRequired);
  const [sold] = await db
    .select({ productId: s.machineSerials.productId })
    .from(s.machineSerials)
    .where(sql`upper(${s.machineSerials.serialNumber}) = ${serialNumber}`);
  const fromSale = sold?.productId ? catalog.products.find((p) => p.id === sold.productId && isServiceableProduct(p)) : undefined;
  const categorySlug = fromSale?.categorySlug ?? text(input.categorySlug);
  const category = catalog.categories.find((c) => c.slug === categorySlug);
  const product = fromSale ?? catalog.products.find((p) => p.id === input.productId && isServiceableProduct(p) && p.categorySlug === categorySlug);
  if (!category || !product || Object.values(fields).some((v) => !v)) return fail(400, tr.service.required);
  // Il 81 illik listeden (KARARLAR K-117); listedeki yazimiyla saklanir.
  const city = provinceName(fields.city);
  if (!city) return fail(400, tr.service.cityInvalid);
  fields.city = city;
  if (!isValidEmail(fields.email)) return fail(400, tr.quote.invalidEmail);
  const reasons = SERVICE_REASONS.filter((r) => Array.isArray(input.reasons) && input.reasons.includes(r));
  if (reasons.length === 0) return fail(400, tr.service.reasonRequired);
  return {
    ok: true,
    fields: { ...fields, serialNumber, categorySlug: category.slug, categoryId: category.id, productId: product.id, productName: product.name, reasons },
  };
}

/**
 * Makinenin acik talebi var mi (K-159): ayni seri numarasinda tamamlanmamis
 * ve iptal edilmemis talep. Ayni makine icin ayni anda gelen iki istek
 * siraya girer (islem sonuna kadar kilit); ikincisi ilkini gorur.
 */
async function hasOpenRequest(db: OrderDb, serialNumber: string | undefined): Promise<boolean> {
  if (!serialNumber) return false;
  await lockName(db, `servis-seri:${serialNumber}`);
  const [open] = await db
    .select({ id: s.serviceRequests.id })
    .from(s.serviceRequests)
    .where(and(sql`upper(${s.serviceRequests.serialNumber}) = ${serialNumber}`, notInArray(s.serviceRequests.status, ["done", "cancelled"])))
    .limit(1);
  return Boolean(open);
}

/** Talebi ve ilk olaylarini yazar; okunmus halini dondurur. */
async function insertServiceRequest(
  db: OrderDb,
  record: Omit<ServiceRequest, "code"> & { categoryId: string },
): Promise<ServiceRequest> {
  const at = new Date(record.createdAt);
  const code = await nextRecordCode(db, s.serviceRequests, serviceCodePrefix(at), FORM_CODE_DIGITS);
  await db.insert(s.serviceRequests).values({
    id: record.id,
    code,
    status: record.status,
    categoryId: record.categoryId,
    productId: record.productId,
    productName: record.productName,
    reasons: record.reasons,
    complaint: record.complaint,
    companyName: record.companyName,
    address: record.address,
    city: record.city,
    district: record.district,
    email: record.email,
    phone: record.phone,
    contactName: record.contactName,
    contactGsm: record.contactGsm,
    userId: record.userId ?? null,
    serialNumber: record.serialNumber,
    serviceDealerId: record.serviceCenter ? null : (record.serviceDealerId ?? null),
    serviceCenter: Boolean(record.serviceCenter),
    assignedAt: record.assignedAt ? new Date(record.assignedAt) : null,
    origin: record.origin ?? "site",
    createdAt: at,
    updatedAt: at,
  });
  await insertEvents(db, record.id, record.events ?? []);
  const request = single(await readServiceRequests(db, eq(s.serviceRequests.id, record.id)));
  return request;
}

/**
 * Siteden servis talebi (K-134): en yakin servis noktasina kendiliginden
 * atanir. Makinenin garanti kaydi yoksa ve musteri faturasini eklediyse
 * garanti kaydi da acilir (Fatura Kontrol'de bu makine once; K-143).
 * assigned: atanan noktanin e-postalari ("yeni talebiniz var").
 */
export async function createServiceRequest(
  db: OrderDb,
  member: Member | null,
  input: Record<string, unknown>,
  at: Date,
  catalog: FormCatalog,
  storage: FileStorage | null = null,
): Promise<{ ok: true; request: ServiceRequest; warranty?: WarrantyRecord; assigned?: AssignedPoint } | FormFailure> {
  const checked = await serviceRequestFields(db, input, catalog);
  if (!checked.ok) return checked;
  if (input.consent !== true) return fail(400, tr.service.consentRequired);
  const { fields } = checked;
  // Ayni makinede acik talep varken yeni talep acilmaz (K-159); garanti kaydindan once.
  if (await hasOpenRequest(db, fields.serialNumber)) return fail(409, tr.service.openRequest);

  // Garanti kaydi yoksa ve fatura geldiyse garanti kaydi (2.2'nin kurallariyla).
  let warranty: WarrantyRecord | undefined;
  const sentInvoice = record(input.warranty);
  if (Object.keys(sentInvoice).length) {
    const [taken] = await db.select({ id: s.warranties.id }).from(s.warranties).where(sql`upper(${s.warranties.serialNumber}) = ${fields.serialNumber}`);
    if (!taken) {
      const registered = await registerWarranty(
        db,
        {
          ...sentInvoice,
          ownerName: fields.contactName,
          email: fields.email,
          phone: fields.contactGsm,
          city: fields.city,
          address: `${fields.address}, ${fields.district}`,
          serialNumber: fields.serialNumber,
          categorySlug: fields.categorySlug,
          productId: fields.productId,
        },
        at,
        catalog,
        storage,
      );
      if (!registered.ok) return registered;
      warranty = registered.warranty;
    }
  }

  const points = await readServicePoints(db);
  const base: ServiceRequest & { categoryId: string } = {
    ...fields,
    id: newId("srv"),
    code: "",
    status: "received",
    userId: member?.id,
    origin: "site",
    createdAt: at.toISOString(),
    updatedAt: at.toISOString(),
    events: [{ at: at.toISOString(), actor: CUSTOMER_ACTOR, action: "created", status: "received" }],
  };
  const request = await insertServiceRequest(db, autoAssign(base, points, at));
  return { ok: true, request, warranty, assigned: await assignedPoint(db, request, points) };
}

/**
 * Servisin kendisine elden getirilen makine icin actigi kayit (K-134): o
 * servisin ustlendigi is olarak baslar; atama ve ustlenme adimi yoktur.
 */
export async function createServiceWalkIn(
  db: OrderDb,
  account: ServiceSessionAccount,
  input: Record<string, unknown>,
  at: Date,
  catalog: FormCatalog,
  ip?: string,
): Promise<{ ok: true; request: ServiceRequest } | FormFailure> {
  const point = accountPoint(account);
  if (!point) return fail(404, tr.panel.recordNotFound);
  const checked = await serviceRequestFields(db, input, catalog);
  if (!checked.ok) return checked;
  if (await hasOpenRequest(db, checked.fields.serialNumber)) return fail(409, SERVICE_FLOW_ERRORS.openRequest);
  const points = await readServicePoints(db);
  const me = points.find((p) => p.id === point) ?? { name: account.serviceName };
  const actor = serviceActor(me, account.contactName);
  const request = await insertServiceRequest(db, {
    ...checked.fields,
    id: newId("srv"),
    status: "accepted",
    serviceCenter: point === CENTER_POINT,
    serviceDealerId: point === CENTER_POINT ? undefined : point,
    assignedAt: at.toISOString(),
    origin: "service",
    createdAt: at.toISOString(),
    updatedAt: at.toISOString(),
    events: [{ at: at.toISOString(), actor, action: "created", status: "accepted", point }],
  });
  // Servisin diger islemleri gibi islem kaydina yazilir: kim, hangi IP (Not 5.4).
  await writeAudit(
    db,
    { id: account.id, name: actor, ip },
    {
      action: "create",
      entityType: "service_requests",
      entityId: request.id,
      entityLabel: request.code,
      changes: { serialNumber: request.serialNumber, productId: request.productId, status: request.status, origin: "service" },
    },
    at,
  );
  return { ok: true, request };
}

/* ------------------------------- Garanti ------------------------------- */

/**
 * Garanti kaydi (KARARLAR K-133, K-139; kurallar packages/data ›
 * warranty.ts, tarayicida da ayni). Seri numarasi satis kayitlarinda
 * (machine_serials) aranir: Zenweld'in dogrudan satisinda fatura istenmez,
 * kayit onaylidir (sitede satildiysa e-posta siparistekiyle ayni olmali;
 * K-152); digerinde fatura (dosya, tarih, numara, satici VKN)
 * zorunludur, kayit "Kontrol bekliyor" olur. Fatura dosyasi tarayicidan
 * data: adresi olarak gelir, depoya "fatura/…" anahtariyla yazilir ve
 * herkese acik adresle sunulmaz. Depo yoksa faturali kayit alinmaz (503).
 * Ayni seri numarasi ikinci kez kaydedilmez (409).
 */
type StoredInvoice = { key: string; name: string; size: number };

/**
 * Tarayicidan data: adresi olarak gelen faturayi depoya yazar: tur ve boyut
 * dosyanin iceriginden denetlenir; anahtar fatura/… (herkese acik adresi
 * yok). Depo ayarli degilse faturali kayit alinmaz (503).
 */
async function storeInvoiceFile(
  input: unknown,
  at: Date,
  storage: FileStorage | null,
): Promise<{ ok: true; file: StoredInvoice } | FormFailure> {
  const sent = record(input);
  const data = typeof sent.dataUrl === "string" ? parseDataUrl(sent.dataUrl) : null;
  if (!data) return fail(400, tr.warranty.invoiceFileRequired);
  if (data.base64.length > Math.ceil((INVOICE_FILE.maxBytes * 4) / 3) + 4) return fail(400, INVOICE_FILE_ERRORS.size);
  const bytes = Buffer.from(data.base64, "base64");
  const checked = checkInvoiceFile(bytes);
  if (!checked.ok) return fail(400, checked.error);
  if (!storage) {
    console.warn("Dosya deposu tanımlı değil (DOSYA_KLASORU): garanti faturası alınamadı.");
    return fail(503, tr.warranty.invoiceUploadFailed);
  }
  const file = { key: invoiceFileKey(at, randomBytes(8).toString("hex"), checked.ext), name: text(sent.name, 120) || `fatura.${checked.ext}`, size: bytes.length };
  await storage.put(file.key, bytes);
  return { ok: true, file };
}

/** Panelde Force Bayi isaretli bayilerin VKN'leri: Force serisine +1 yil (K-166; kural packages/data › warranty.ts). */
async function forceTaxNumbers(db: OrderDb): Promise<string[]> {
  const rows = await db
    .select({ taxNumber: s.dealers.taxNumber })
    .from(s.dealers)
    .where(and(eq(s.dealers.forceDealer, true), isNotNull(s.dealers.taxNumber)));
  return rows.map((r) => r.taxNumber ?? "").filter(Boolean);
}

export async function registerWarranty(
  db: OrderDb,
  input: Record<string, unknown>,
  at: Date,
  catalog: FormCatalog,
  storage: FileStorage | null,
): Promise<{ ok: true; warranty: WarrantyRecord; productName: string } | FormFailure> {
  // Fatura numarasi okurken kesilmez: 40 karakterden uzunu kural reddeder (INVOICE_NO_MAX).
  const form: WarrantyForm = {
    ownerName: text(input.ownerName),
    email: text(input.email).toLowerCase(),
    phone: text(input.phone, 40),
    city: text(input.city, 80),
    postalCode: text(input.postalCode, 5),
    address: text(input.address, 500),
    serialNumber: text(input.serialNumber, 60),
    categorySlug: text(input.categorySlug),
    productId: text(input.productId),
    invoiceNo: text(input.invoiceNo),
    invoiceDate: text(input.invoiceDate, 10),
    sellerTaxNumber: text(input.sellerTaxNumber, 11),
    hasInvoiceFile: Boolean(record(input.invoiceFile).dataUrl),
  };
  if (form.email && !isValidEmail(form.email)) return fail(400, tr.quote.invalidEmail);
  const serialNumber = normalizeSerial(form.serialNumber);
  const [serial] = serialNumber
    ? await db
        .select({ buyerKind: s.machineSerials.buyerKind, productId: s.machineSerials.productId, soldAt: s.machineSerials.soldAt, orderCode: s.machineSerials.orderCode })
        .from(s.machineSerials)
        .where(sql`upper(${s.machineSerials.serialNumber}) = ${serialNumber}`)
    : [];
  // Sitede satilan makinede siparisteki e-posta (K-152).
  const [order] = serial?.orderCode ? await db.select({ email: s.orders.email }).from(s.orders).where(eq(s.orders.code, serial.orderCode)) : [];
  const plan = planWarranty(form, {
    serial: serial && {
      buyerKind: serial.buyerKind as MachineSerial["buyerKind"],
      productId: serial.productId ?? undefined,
      soldAt: serial.soldAt ?? undefined,
    },
    orderEmail: order?.email,
    products: catalog.products,
    forceTaxNumbers: await forceTaxNumbers(db),
    registeredAt: at,
  });
  if (!plan.ok) return fail(400, tr.warranty[plan.problem]);
  const [taken] = await db.select({ id: s.warranties.id }).from(s.warranties).where(sql`upper(${s.warranties.serialNumber}) = ${serialNumber}`);
  if (taken) return fail(409, tr.warranty.duplicateSerial);

  // Fatura (dogrudan satista gelse de alinmaz).
  let file: StoredInvoice | null = null;
  if (plan.record.proof === "invoice") {
    const stored = await storeInvoiceFile(input.invoiceFile, at, storage);
    if (!stored.ok) return stored;
    file = stored.file;
  }

  const { record: w } = plan;
  const product = catalog.products.find((p) => p.id === w.productId)!;
  const category = catalog.categories.find((c) => c.slug === w.categorySlug);
  const id = newId("w");
  // Ayni seri numarasi ayni anda iki kez gelirse veritabanindaki tekillik kurali ikincisini reddeder.
  const inserted = await db
    .insert(s.warranties)
    .values({
      id,
      serialNumber: w.serialNumber,
      categoryId: category?.id ?? null,
      productId: product.id,
      productName: product.name,
      ownerName: w.ownerName,
      email: w.email,
      phone: w.phone,
      city: w.city,
      postalCode: w.postalCode,
      address: w.address,
      sellerTaxNumber: w.sellerTaxNumber,
      registeredAt: at,
      expiresAt: w.expiresAt,
      extended: w.extended,
      proof: w.proof,
      checkStatus: w.check,
      purchaseDate: w.purchaseDate ?? null,
      startsAt: w.startsAt,
      invoiceNo: w.invoiceNo ?? null,
      invoiceFileKey: file?.key ?? null,
      invoiceFileName: file?.name ?? null,
      invoiceFileSize: file?.size ?? null,
      updatedAt: at,
    })
    .onConflictDoNothing()
    .returning({ id: s.warranties.id });
  if (inserted.length === 0) {
    if (file && storage) await storage.remove(file.key);
    return fail(409, tr.warranty.duplicateSerial);
  }
  const warranty = single(await readWarranties(db, eq(s.warranties.id, id)));
  return { ok: true, warranty, productName: product.name };
}

/**
 * Garanti formunda seri numarasinin satis kaydi (herkes sorabilir): bulunduysa
 * dogrudan satis mi, urun ve dogrudan satista satis tarihi. Alicinin adi ve
 * VKN'si gonderilmez.
 */
export async function warrantySerialBasis(db: OrderDb, serial: unknown): Promise<WarrantyBasis | null> {
  const target = normalizeSerial(text(serial, 60));
  if (!target) return null;
  const [row] = await db
    .select({ buyerKind: s.machineSerials.buyerKind, productId: s.machineSerials.productId, soldAt: s.machineSerials.soldAt })
    .from(s.machineSerials)
    .where(sql`upper(${s.machineSerials.serialNumber}) = ${target}`);
  if (!row) return null;
  return warrantyBasis({ buyerKind: row.buyerKind as MachineSerial["buyerKind"], productId: row.productId ?? undefined, soldAt: row.soldAt ?? undefined });
}

/** Garanti kaydinin fatura dosyasi (yetki denetimi icin kaydin e-postasiyla); dosyasi yoksa null. */
export async function warrantyInvoiceFile(db: OrderDb, warrantyId: string): Promise<{ key: string; name: string; email: string } | null> {
  const [row] = await db
    .select({ key: s.warranties.invoiceFileKey, name: s.warranties.invoiceFileName, email: s.warranties.email })
    .from(s.warranties)
    .where(eq(s.warranties.id, warrantyId));
  if (!row?.key) return null;
  return { key: row.key, name: row.name ?? "fatura", email: row.email.toLowerCase() };
}

/** Garanti sorgulamada gosterilen bilgi (seri numarasini bilen herkes gorur). */
/**
 * Garanti sorgulamada gorunenler: kontrol durumu (K-142) ve ret ya da yeni
 * fatura isteminde Zenweld'in notu. Fatura, e-posta ve adres donmez.
 */
type WarrantyLookup = Pick<
  WarrantyRecord,
  "serialNumber" | "productId" | "ownerName" | "registeredAt" | "expiresAt" | "extended" | "check" | "checkNote"
>;

/** Seri numarasiyla garanti sorgulama (buyuk/kucuk harf ve bas/son bosluk fark etmez). */
export async function findWarranty(db: OrderDb, serial: unknown): Promise<WarrantyLookup | null> {
  const target = normalizeSerial(text(serial, 60));
  if (!target) return null;
  const [w] = await readWarranties(db, sql`upper(${s.warranties.serialNumber}) = ${target}`);
  if (!w) return null;
  const { serialNumber, productId, ownerName, registeredAt, expiresAt, extended, check } = w;
  const checkNote = check === "rejected" || check === "invoice-requested" ? w.checkNote : undefined;
  return { serialNumber, productId, ownerName, registeredAt, expiresAt, extended, check, checkNote };
}

/**
 * Fatura Kontrol'un istedigi yeni fatura (garanti sorgulama; KARARLAR
 * K-142): seri numarasi ve kayittaki e-posta tutmali, kayitta yeni fatura
 * istenmis olmali. Fatura bilgileri ve dosyasi yenilenir, garanti tarihleri
 * yeni fatura tarihine gore yeniden hesaplanir, kayit "Kontrol bekliyor"
 * olur (packages/data › newInvoiceFields). Eski dosya depoda kalir.
 */
export async function submitWarrantyInvoice(
  db: OrderDb,
  input: Record<string, unknown>,
  at: Date,
  catalog: FormCatalog,
  storage: FileStorage | null,
): Promise<{ ok: true; warranty: WarrantyRecord } | FormFailure> {
  const serialNumber = normalizeSerial(text(input.serialNumber, 60));
  const email = text(input.email).toLowerCase();
  const [row] =
    serialNumber && email
      ? await db
          .select({ id: s.warranties.id, email: s.warranties.email })
          .from(s.warranties)
          .where(sql`upper(${s.warranties.serialNumber}) = ${serialNumber}`)
          .for("update")
      : [];
  if (!row || row.email.trim().toLowerCase() !== email) return fail(404, tr.warranty.newInvoiceNotFound);
  const current = single(await readWarranties(db, eq(s.warranties.id, row.id)));
  const form = {
    invoiceNo: text(input.invoiceNo),
    invoiceDate: text(input.invoiceDate, 10),
    sellerTaxNumber: text(input.sellerTaxNumber, 11),
    hasInvoiceFile: Boolean(record(input.invoiceFile).dataUrl),
  };
  const plan = newInvoiceFields(current, form, {
    product: catalog.products.find((p) => p.id === current.productId),
    forceTaxNumbers: await forceTaxNumbers(db),
    at,
  });
  if (!plan.ok) return fail(plan.problem === "notRequested" ? 409 : 400, tr.warranty[plan.problem]);
  const stored = await storeInvoiceFile(input.invoiceFile, at, storage);
  if (!stored.ok) return stored;
  const f = plan.fields;
  await db
    .update(s.warranties)
    .set({
      invoiceNo: f.invoiceNo,
      sellerTaxNumber: f.sellerTaxNumber,
      purchaseDate: f.purchaseDate,
      startsAt: f.startsAt,
      expiresAt: f.expiresAt,
      extended: f.extended,
      checkStatus: "pending",
      checkNote: null,
      checkedAt: null,
      checkedBy: null,
      invoiceFileKey: stored.file.key,
      invoiceFileName: stored.file.name,
      invoiceFileSize: stored.file.size,
      updatedAt: at,
    })
    .where(eq(s.warranties.id, row.id));
  const updated = single(await readWarranties(db, eq(s.warranties.id, row.id)));
  return { ok: true, warranty: updated };
}

/**
 * Uyenin garantileri: kayittaki e-posta buyuk/kucuk harf gozetmeden eslesir.
 * Karari veren yonetici ve karar zamani donmez (memberWarranty).
 */
export const memberWarranties = async (db: OrderDb, email: string) =>
  (await readWarranties(db, sql`lower(${s.warranties.email}) = ${email.trim().toLowerCase()}`)).map(memberWarranty);

/* ------------------------------ Urun yorumu ------------------------------ */

/**
 * Yorumun dosyalari (fotograf ve video; KARARLAR K-128): tarayici dosyayi
 * data: adresi olarak gonderir; tur dosyanin iceriginden, boyut ve sayi
 * REVIEW_MEDIA'dan denetlenir. Dosya deposu varsa dosyalar depoya yazilir,
 * kayitta adresleri (/dosya/yorum/…) kalir; depo yoksa (yalnizca
 * bilgisayardaki denemelerde) dosyalar alinmaz, yorumun yazisi kaydedilir.
 * Dosyalar depoya yazilmadan once konum ve cihaz bilgisinden temizlenir
 * (media-clean.ts; kod incelemesi 5.5): ilk hali depoya yazilmaz (video
 * islenirken gecici klasorde durur, hemen silinir).
 * Fotograf okunamazsa yorum alinmaz; video islenemezse (sunucuda ffmpeg
 * yok ya da dosya bozuk) video alinmaz, yorumun yazisi ve fotograflari
 * kaydedilir; videoDropped ile musteriye "video alinamadi" denir.
 * Dosyalar yorumun kaydindan once yazilir; kayit yazilamazsa cagiran
 * (withFileRollback) yazilan dosyalari siler.
 */
async function reviewMedia(
  input: unknown,
  storage: FileStorage | null,
  at: Date,
): Promise<{ ok: true; media: ReviewMedia[]; videoDropped: boolean } | { ok: false; error: string }> {
  const items = Array.isArray(input) ? input.map(record) : [];
  if (items.length > REVIEW_MEDIA.maxFiles) return { ok: false, error: tr.reviews.errorSave };
  const files: { kind: "image" | "video"; bytes: Buffer; ext: string }[] = [];
  for (const item of items) {
    const kind = item.kind;
    const data = typeof item.url === "string" ? parseDataUrl(item.url) : null;
    if ((kind !== "image" && kind !== "video") || !data || !data.mime.startsWith(`${kind}/`)) return { ok: false, error: tr.reviews.errorSave };
    // Base64 metin sinirin cok ustundeyse cozulmeden reddedilir.
    if (data.base64.length > Math.ceil((REVIEW_MEDIA[kind].maxBytes * 4) / 3) + 4) return { ok: false, error: reviewMediaSizeError(kind) };
    const bytes = Buffer.from(data.base64, "base64");
    const checked = checkReviewMedia(kind, bytes);
    if (!checked.ok) return checked;
    files.push({ kind, bytes, ext: checked.ext });
  }
  if (files.reduce((sum, f) => sum + f.bytes.length, 0) > REVIEW_MEDIA.totalBytes) {
    return { ok: false, error: `Dosyalar toplamda en fazla ${REVIEW_MEDIA.totalBytes / (1024 * 1024)} MB olabilir.` };
  }
  if (!storage) {
    if (files.length > 0) console.warn("Dosya deposu tanımlı değil (DOSYA_KLASORU): yorumun dosyaları alınmadı.");
    return { ok: true, media: [], videoDropped: false };
  }
  const cleaned: { kind: "image" | "video"; bytes: Buffer; ext: string }[] = [];
  let videoDropped = false;
  for (const file of files) {
    const bytes = file.kind === "image" ? await cleanReviewImage(file.bytes, file.ext) : await cleanReviewVideo(file.bytes, file.ext);
    if (bytes) cleaned.push({ ...file, bytes });
    else if (file.kind === "image") return { ok: false, error: tr.reviews.errorSave };
    else {
      videoDropped = true;
      console.warn("Yorum videosu alınmadı: sunucuda işlenemedi (ffmpeg yok ya da dosya bozuk).");
    }
  }
  const media: ReviewMedia[] = [];
  for (const file of cleaned) {
    const key = reviewMediaKey(at, randomBytes(8).toString("hex"), file.ext);
    await storage.put(key, file.bytes);
    media.push({ url: uploadAddress(key), kind: file.kind });
  }
  return { ok: true, media, videoDropped };
}

/** Urun yorumu: yayinda olan urun, 1–5 puan, ad ve yorum zorunlu. Yorum panel onayi bekler. */
export async function createReview(
  db: OrderDb,
  member: Member | null,
  input: Record<string, unknown>,
  at: Date,
  catalog: FormCatalog,
  storage: FileStorage | null,
): Promise<{ ok: true; review: ProductReview; productName: string; videoDropped: boolean } | FormFailure> {
  const product = catalog.products.find((p) => p.id === input.productId && p.active);
  if (!product) return fail(404, tr.reviews.errorSave);
  const rating = Number(input.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return fail(400, tr.reviews.errorRating);
  const authorName = text(input.authorName, 80);
  if (!authorName) return fail(400, tr.reviews.errorName);
  const body = text(input.body, 4000);
  if (!body) return fail(400, tr.reviews.errorBody);
  // Dosyalar en son, diger alanlar dogruysa depoya yazilir.
  const files = await reviewMedia(input.media, storage, at);
  if (!files.ok) return fail(400, files.error);

  const row = single(
    await db
    .insert(s.reviews)
    .values({
      id: newId("rv"),
      productId: product.id,
      userId: member?.id ?? null,
      authorName,
      rating,
      title: text(input.title, 120) || null,
      body,
      media: files.media,
      // Uye girisi olanlar "dogrulanmis alici" sayilir (bugunku kural).
      verifiedPurchase: Boolean(member),
      // Yeni yorumlar once yonetim panelinde onaylanir.
      approved: false,
      featured: false,
      createdAt: at,
      updatedAt: at,
    })
    .returning(),
  );
  return { ok: true, review: reviewRecord(row), productName: product.name, videoDropped: files.videoDropped };
}

/* ------------------- Yalnizca e-postaya giden formlar ------------------- */

/** Bayilik basvurusu (/api/bayilik alanlariyla; alan kurali packages/data › dealerApplicationFields). */
export async function saveDealerApplication(db: OrderDb, member: Member | null, v: Record<string, string>, at: Date) {
  const id = newId("bas");
  const f = dealerApplicationFields(v);
  await db.insert(s.dealerApplications).values({
    id,
    status: "new",
    companyName: f.companyName,
    taxInfo: f.taxInfo ?? null,
    city: f.city ?? null,
    sector: f.sector ?? null,
    yearsInSector: f.yearsInSector ?? null,
    brands: f.brands ?? null,
    hasShowroom: f.hasShowroom ?? null,
    hasService: f.hasService ?? null,
    contactName: f.contactName ?? null,
    email: f.email,
    phone: f.phone ?? null,
    message: f.message ?? null,
    userId: member?.id ?? null,
    createdAt: at,
    updatedAt: at,
  });
  return id;
}

/**
 * Hesabim › Mesajlarim: uyenin giris yapmisken gonderdigi mesajlar, en yeni
 * once, ve panelden yazilan yanitlari. Ic not, iletisim bilgileri ve
 * Zenweld'e giden bildirim donmez (KARARLAR K-130).
 */
export async function memberSupportMessages(db: OrderDb, userId: string): Promise<MemberSupportMessage[]> {
  const rows = await db
    .select()
    .from(s.supportMessages)
    .where(eq(s.supportMessages.userId, userId))
    .orderBy(desc(s.supportMessages.createdAt));
  if (rows.length === 0) return [];
  const replies = await db
    .select()
    .from(s.emailLog)
    .where(
      and(
        eq(s.emailLog.entityType, "support_messages"),
        inArray(
          s.emailLog.entityId,
          rows.map((r) => r.id),
        ),
        eq(s.emailLog.direction, "out"),
        isNotNull(s.emailLog.actorName),
        ne(s.emailLog.status, "failed"),
      ),
    )
    .orderBy(asc(s.emailLog.createdAt));
  const emails = replies.map(emailMessageOf);
  return rows.map((r) =>
    memberSupportMessage(
      {
        id: r.id,
        type: r.type as MemberSupportMessage["type"],
        status: r.status as MemberSupportMessage["status"],
        subject: r.subject ?? undefined,
        message: r.message,
        productName: r.productName ?? undefined,
        createdAt: r.createdAt.toISOString(),
      },
      emails,
    ),
  );
}

/** Iletisim formu ya da urun sayfasindaki destek sorusu. */
export async function saveSupportMessage(
  db: OrderDb,
  member: Member | null,
  message: {
    type: "iletisim" | "urun-destek";
    name?: string;
    email?: string;
    phone?: string;
    subject?: string;
    message: string;
    productSku?: string;
    productName?: string;
    pageUrl?: string;
  },
  at: Date,
) {
  const id = newId("msg");
  const [product] = message.productSku
    ? await db.select({ id: s.products.id }).from(s.products).where(eq(s.products.sku, message.productSku))
    : [];
  await db.insert(s.supportMessages).values({
    id,
    type: message.type,
    status: "new",
    name: message.name || null,
    email: message.email || null,
    phone: message.phone || null,
    subject: message.subject || null,
    message: message.message,
    productId: product?.id ?? null,
    productName: message.productName || null,
    productSku: message.productSku || null,
    pageUrl: message.pageUrl || null,
    userId: member?.id ?? null,
    createdAt: at,
    updatedAt: at,
  });
  return id;
}
