import { and, asc, eq, isNull, lt, max, sql } from "drizzle-orm";
import type { NodePgQueryResultHKT } from "drizzle-orm/node-postgres";
import type { PgDatabase } from "drizzle-orm/pg-core";
import {
  canRequestReturn,
  cardBrand,
  cardInstallments,
  cartTotals,
  couponCartLines,
  couponView,
  defaultSettings,
  evaluateCoupon,
  installmentQuote,
  isTransferExpired,
  isValidTaxNumber,
  isValidTcKimlikNo,
  MAX_OPEN_TRANSFERS,
  memberOrder,
  memberReturnRequest,
  normalizeCouponCode,
  ORDER_CODE_DIGITS,
  orderCodePrefix,
  orderItemsFromLines,
  PAYMENT_EXPIRED_NOTE,
  posCommission,
  priceCartLines,
  RETURN_CODE_DIGITS,
  validReturnItems,
  returnCodePrefix,
  type CartCatalog,
  type CartStoredLine,
  type CouponResult,
  type CouponView,
  type MemberOrder,
  type MemberReturnRequest,
  type Order,
  type OrderAddress,
  type OrderInvoice,
  type OrderPayment,
  type PaymentPos,
  type PricedCartLine,
  type ReturnReason,
  type ReturnRequest,
  type ShopSettings,
  type User,
  transferDueAt,
  transferLimitReached,
  withStockLimits,
} from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { fill, formatPrice, round2 } from "@zenweld/utils";
import { nextRecordCode } from "./codes";
import { TEMSILI_ODEME, type CardPaymentResult, type PaymentProvider } from "./payment";
import { readCatalog, readCoupons, readOrders, readReturnRequests, readSettings, readWarehouseStock } from "./read";
import { queueSapOrder } from "./sap-orders";
import * as s from "./schema";
import { single } from "./rows";
import { newId, record, text } from "./panel";

/**
 * SIPARISLER SUNUCUDA (veritabani modu; Asama 5.2, KARARLAR K-97)
 *
 * Tarayici yalnizca sepetteki urun, secenek ve adedi, kupon kodunu, adres ve
 * fatura bilgisini, odeme yontemini ve taksit sayisini gonderir. Kart
 * numarasinin tamami gelmez: yalnizca ilk 6 hane (kart programi ve taksit)
 * ve son 4 hane.
 *
 * - Tutar sunucuda, veritabanindaki guncel urun, ayar ve POS bilgisiyle,
 *   sepetle ayni kurallardan (packages/data › cart.ts, checkout.ts,
 *   coupon.ts) yeniden hesaplanir. Musterinin gordugu tutar tutmazsa
 *   siparis alinmaz ve yeni tutar soylenir.
 * - Stok (Zenweld deposu) ve kupon yeniden denetlenir. Kupon satiri
 *   kilitlenir: ayni anda gelen iki siparis kullanim sinirini asamaz.
 * - Kartla odeme odeme saglayicisi parcasiyla yapilir (payment.ts; K-108):
 *   kartin programi ondan alinir, tahsilati o yapar, sonucu
 *   payment_transactions'a yazilir. Bugunku saglayici temsilidir: siparis
 *   odenmis sayilir ve "Hazirlaniyor" olarak kaydedilir (K-97).
 * - Odeme suresi dolan havale siparisi, siparisler okunurken iptal edilir
 *   ve kupon hakki geri verilir.
 * - Ayni istek iki kez gelirse (yanit tarayiciya ulasmadi, musteri yeniden
 *   basti) ikinci siparis acilmaz: odeme sayfasi her istekle ayni istek
 *   kimligini gonderir; uyenin o kimlikli siparisi varsa o doner (ikinci
 *   tahsilat, SAP kaydi ve kupon kullanimi olmaz).
 *
 * Yazan fonksiyonlar bir islem (transaction) icinde cagrilir.
 */

export type OrderDb = PgDatabase<NodePgQueryResultHKT, typeof s>;

/** Siparisi veren uye (oturumdan; tarayicidan gelen kimlik kullanilmaz). */
/** Siparis veren uye; emailVerified: false ise e-postasi dogrulanmamis (kisiye ozel kupon kapali; K-184). */
export type Member = Pick<User, "id" | "role" | "email" | "firstName" | "lastName" | "phone" | "emailVerified">;

export interface OrderFailure {
  ok: false;
  /** 402: odeme saglayicisi tahsilati yapmadi */
  status: 400 | 402 | 404 | 409;
  error: string;
  /** Kupon uygulanamadiysa nedeni (metni site yazar) */
  coupon?: CouponView;
}

/** Fiyat hesabinin verisi: katalog, depo stogu ve magaza ayarlari. */
export interface PricingData {
  catalog: CartCatalog;
  shop: ShopSettings;
}

const fail = (status: OrderFailure["status"], error: string, extra: Partial<OrderFailure> = {}): OrderFailure => ({
  ok: false,
  status,
  error,
  ...extra,
});
const MAX_LINES = 100;
/** Odeme sayfasinin istek kimligi (tarayicida uretilir); bicim disindaysa yok sayilir. */
const REQUEST_ID = /^[A-Za-z0-9_-]{16,100}$/;

/** Veritabanindan fiyat hesabinin verisi (onbelleksiz: siparis her zaman guncel veriyle). */
export async function readPricingData(db: OrderDb): Promise<PricingData> {
  const catalog = await readCatalog(db);
  const warehouseStock = await readWarehouseStock(db);
  const settings = await readSettings(db);
  return { catalog: { ...catalog, warehouseStock }, shop: { ...defaultSettings.shop, ...(settings.shop ?? {}) } };
}

/** Tarayicidan gelen sepet satirlari; bicim bozuksa null. */
function parseCartLines(input: unknown): CartStoredLine[] | null {
  if (!Array.isArray(input) || input.length > MAX_LINES) return null;
  const lines: CartStoredLine[] = [];
  for (const item of input) {
    const line = record(item);
    if (typeof line.productId !== "string" || typeof line.quantity !== "number" || !Number.isFinite(line.quantity)) return null;
    lines.push({
      productId: line.productId,
      variantId: typeof line.variantId === "string" && line.variantId ? line.variantId : undefined,
      quantity: line.quantity,
    });
  }
  return lines;
}

/** Her satirin fiyati, gelen sirayla; satilamayan satir null. */
const priceEach = (lines: CartStoredLine[], catalog: CartCatalog, at: Date): (PricedCartLine | null)[] =>
  lines.map((line) => priceCartLines([line], catalog, at)[0] ?? null);

async function evaluate(
  db: OrderDb,
  code: string,
  lines: PricedCartLine[],
  member: Member | null,
  at: Date,
  lock: boolean,
): Promise<CouponResult> {
  // Kilit: ayni kuponla ayni anda verilen siparisler sirayla sayilir.
  if (lock) await db.select({ id: s.coupons.id }).from(s.coupons).where(eq(s.coupons.code, code)).for("update");
  const { coupons, couponRedemptions } = await readCoupons(db, eq(s.coupons.code, code));
  return evaluateCoupon(coupons[0], couponCartLines(lines), {
    redemptions: couponRedemptions,
    userId: member?.id,
    userEmail: member?.email,
    emailVerified: member?.emailVerified !== false,
    at,
  });
}

/**
 * Sepete yazilan kuponu degerlendirir (sepet ve odeme sayfasi). Uye
 * bilinmiyorsa kisiye ozel kupon ve kisi basi sinir denetlenmez (odemede
 * denetlenir). Indirim paylari gelen satirlarin sirasiyla doner.
 */
export async function checkCartCoupon(
  db: OrderDb,
  catalog: CartCatalog,
  input: Record<string, unknown>,
  member: Member | null,
  at: Date,
): Promise<CouponView> {
  const code = normalizeCouponCode(text(input.code, 64));
  const lines = parseCartLines(input.lines);
  if (!code || !lines) return { ok: false, problem: "invalid" };
  const priced = priceEach(lines, catalog, at);
  const result = couponView(await evaluate(db, code, priced.filter((l) => l !== null), member, at, false));
  if (!result.ok) return result;
  let k = 0;
  // Indirim paylari fiyati bulunan satirlarin sirasiyla.
  return { ...result, lineDiscounts: priced.map((l) => (l ? (result.lineDiscounts[k++] ?? 0) : 0)) };
}

function parseAddress(input: unknown): OrderAddress | null {
  const a = record(input);
  const address = {
    fullName: text(a.fullName),
    phone: text(a.phone, 40),
    city: text(a.city, 80),
    district: text(a.district, 80),
    line: text(a.line, 500),
  };
  return Object.values(address).every(Boolean) ? address : null;
}

function parseInvoice(input: unknown): OrderInvoice | string {
  const i = record(input);
  const address = parseAddress(i.address);
  if (!address) return tr.checkout.required;
  if (i.type === "corporate") {
    const invoice = {
      type: "corporate" as const,
      companyName: text(i.companyName),
      taxOffice: text(i.taxOffice, 120),
      taxNumber: text(i.taxNumber, 10),
      address,
    };
    if (!invoice.companyName || !invoice.taxOffice) return tr.checkout.required;
    return isValidTaxNumber(invoice.taxNumber) ? invoice : tr.checkout.invalidTax;
  }
  const invoice = { type: "individual" as const, fullName: text(i.fullName), tcKimlikNo: text(i.tcKimlikNo, 11), address };
  if (!invoice.fullName) return tr.checkout.required;
  return isValidTcKimlikNo(invoice.tcKimlikNo) ? invoice : tr.checkout.invalidTc;
}


/**
 * Uyenin siparisi. Basarili olursa kaydedilen siparis doner; tutar tutmazsa,
 * stok bittiyse, kupon artik uygulanamiyorsa, bilgi eksikse ya da kartla
 * tahsilat yapilamazsa siparis alinmaz. provider: kartla odemenin saglayicisi
 * (payment.ts; site ODEME_SAGLAYICI ayarina gore verir).
 *
 * Uyenin ayni istek kimlikli (input.requestId) siparisi varsa yenisi
 * acilmaz, o doner (repeated: true; bildirim yeniden gitmez). Ayni anda
 * gelen iki kopya sirayla islenir: ikincisi birincinin bitmesini bekler.
 */
export async function placeOrder(
  db: OrderDb,
  member: Member,
  input: Record<string, unknown>,
  at: Date,
  { catalog, shop }: PricingData,
  provider: PaymentProvider = TEMSILI_ODEME,
  /** Kartla odeme acik mi (K-182; site cardPaymentOpen ile verir). Kapaliysa kartli siparis alinmaz. */
  { cardOpen = true }: { cardOpen?: boolean } = {},
): Promise<{ ok: true; order: Order; repeated?: true } | OrderFailure> {
  const requestId = typeof input.requestId === "string" && REQUEST_ID.test(input.requestId) ? input.requestId : null;
  if (requestId) {
    // Kilit islem bitince kalkar; kopya, ilk istegin kaydini gorur.
    await db.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`order-request:${member.id}:${requestId}`}, 0))`);
    const [existing] = await readOrders(db, and(eq(s.orders.userId, member.id), eq(s.orders.requestId, requestId)));
    if (existing) return { ok: true, order: existing, repeated: true };
  }
  const stored = parseCartLines(input.lines);
  if (!stored || stored.length === 0) return fail(400, tr.checkout.cartChanged);
  const priced = priceEach(stored, catalog, at);
  // Stok siniri butun sepete bakar: ayni SAP kalemindeki satirlar birlikte sayilir (K-181).
  const lines = withStockLimits(priced.filter((l): l is PricedCartLine => l !== null));
  if (lines.length !== priced.length) return fail(409, tr.checkout.cartChanged);
  if (lines.some((l) => !l.inStock)) return fail(409, tr.cart.outOfStockBlock);
  if (lines.some((l) => l.overStock)) return fail(409, tr.cart.stockLimitBlock);

  const shippingAddress = parseAddress(input.shippingAddress);
  if (!shippingAddress) return fail(400, tr.checkout.required);
  const invoice = parseInvoice(input.invoice);
  if (typeof invoice === "string") return fail(400, invoice);
  if (input.termsAccepted !== true) return fail(400, tr.checkout.consentRequired);

  const pay = record(input.payment);
  const method = pay.method === "card" ? "card" : pay.method === "transfer" ? "transfer" : null;
  if (!method) return fail(400, tr.checkout.required);
  if (method === "card" && !cardOpen) return fail(409, tr.checkout.cardClosed);
  if (method === "transfer" && (await openTransferLimitReached(db, member.id, at))) {
    return fail(409, fill(cardOpen ? tr.checkout.transferLimit : tr.checkout.transferLimitNoCard, { count: MAX_OPEN_TRANSFERS }));
  }
  const bin = text(pay.cardBin, 6);
  const last4 = text(pay.cardLast4, 4);
  const installments = Number(pay.installments ?? 1);
  if (method === "card" && (!/^\d{6}$/.test(bin) || !/^\d{4}$/.test(last4) || !Number.isInteger(installments))) {
    return fail(400, tr.checkout.invalidCard);
  }

  const code = normalizeCouponCode(text(input.couponCode, 64));
  let coupon: Extract<CouponResult, { ok: true }> | undefined;
  if (code) {
    const result = await evaluate(db, code, lines, member, at, true);
    if (!result.ok) return fail(409, tr.cart.couponBlock, { coupon: couponView(result) });
    coupon = result;
  }
  const totals = cartTotals({ lines, lineDiscounts: coupon?.lineDiscounts }, shop);

  let payment: OrderPayment;
  let card: { pos: PaymentPos; installments: number } | undefined;
  let fee = 0;
  if (method === "card") {
    const program = await provider.cardProgram(bin);
    const { pos, options } = cardInstallments(totals.total, program, shop);
    if (!pos) return fail(409, tr.checkout.noPos);
    const option = options.find((o) => o.count === installments);
    if (!option) return fail(409, tr.checkout.invalidInstallment);
    fee = installmentQuote(totals.total, option).fee;
    card = { pos, installments: option.count };
    payment = {
      method,
      installments: option.count,
      cardBrand: cardBrand(bin),
      cardProgram: program,
      cardLast4: last4,
      posId: pos.id,
      posName: pos.name,
      commissionPercent: posCommission(pos, option.count),
    };
  } else {
    payment = { method, dueAt: transferDueAt(at, shop.transferDueDays) };
  }
  const total = round2(totals.total + fee);
  const expected = Number(input.expectedTotal);
  if (!Number.isFinite(expected) || Math.abs(expected - total) > 0.005) {
    return fail(409, fill(tr.checkout.priceChanged, { amount: formatPrice(total) }));
  }

  // Kartla tahsilat: her sey denetlendikten sonra, siparis numarasi verilmeden once.
  const id = newId("o");
  let paid: Extract<CardPaymentResult, { ok: true }> | undefined;
  if (card) {
    const result = await provider.pay({ orderId: id, amount: total, installments: card.installments, pos: card.pos, card: { bin, last4 } }, at);
    if (!result.ok) return fail(402, result.error);
    paid = result;
  }

  const status = method === "card" ? "preparing" : "awaiting_payment";
  const orderCode = await nextRecordCode(db, s.orders, orderCodePrefix(at), ORDER_CODE_DIGITS);
  const items = orderItemsFromLines(lines, coupon?.lineDiscounts);
  await db.insert(s.orders).values({
    id,
    code: orderCode,
    userId: member.id,
    status,
    customerName: `${member.firstName} ${member.lastName}`.trim(),
    email: member.email,
    phone: shippingAddress.phone || member.phone,
    shippingAddress,
    invoice,
    subtotal: totals.subtotal,
    vat: totals.vat,
    shipping: totals.shipping,
    installmentFee: fee,
    couponCode: coupon?.coupon.code,
    couponDiscount: coupon?.discount ?? 0,
    total,
    paymentMethod: method,
    installments: payment.installments,
    cardBrand: payment.cardBrand,
    cardProgram: payment.cardProgram,
    cardLast4: payment.cardLast4,
    posId: payment.posId,
    posName: payment.posName,
    commissionPercent: payment.commissionPercent,
    paidAt: paid?.paidAt ?? null,
    dueAt: payment.dueAt ? new Date(payment.dueAt) : null,
    customerNote: text(input.customerNote, 2000) || null,
    termsAcceptedAt: at,
    requestId,
    createdAt: at,
    updatedAt: at,
  });
  await db.insert(s.orderItems).values(
    items.map((item, line) => ({
      orderId: id,
      line,
      productId: item.productId,
      // Siparis satirlari sepet satirlarindan, ayni sirayla (orderItemsFromLines).
      variantId: lines[line]?.variantId ?? null,
      productName: item.productName,
      sku: item.sku,
      variantLabel: item.variantLabel ?? null,
      quantity: item.quantity,
      unitPriceExVat: item.unitPriceExVat,
      vatRate: item.vatRate,
      unitPrice: item.unitPrice,
      couponDiscount: item.couponDiscount ?? 0,
    })),
  );
  await db.insert(s.orderStatusHistory).values({ orderId: id, seq: 0, status, at });
  if (card && paid) {
    await db.insert(s.paymentTransactions).values({
      id: newId("pay"),
      orderId: id,
      posId: card.pos.id,
      kind: "sale",
      amount: total,
      installments: card.installments,
      status: "success",
      providerRef: paid.reference,
      raw: { saglayici: provider.id },
      createdAt: at,
    });
    // Odemesi kesinlesti: SAP'a aktarim sirasina girer (K-108).
    await queueSapOrder(db, id, at);
  }
  if (coupon) {
    await db.insert(s.couponRedemptions).values({
      couponId: coupon.coupon.id,
      couponCode: coupon.coupon.code,
      userId: member.id,
      orderId: id,
      discountAmount: coupon.discount,
      createdAt: at,
    });
  }
  const order = single(await readOrders(db, eq(s.orders.id, id)));
  return { ok: true, order };
}

/** Siparisin durum gecmisine satir ekler (sira numarasi bir sonraki). */
export async function appendOrderStatus(
  db: OrderDb,
  orderId: string,
  status: Order["status"],
  at: Date,
  note: string | null,
  changedBy: string | null,
): Promise<void> {
  const { last } = single(
    await db
      .select({ last: max(s.orderStatusHistory.seq) })
      .from(s.orderStatusHistory)
      .where(eq(s.orderStatusHistory.orderId, orderId)),
  );
  await db.insert(s.orderStatusHistory).values({ orderId, seq: (last ?? -1) + 1, status, at, note, changedBy });
}

/**
 * Siparisi iptal eder (panelden iptal, suresi dolan havale; Not 3.2): durum
 * "Iptal Edildi", gecmis satiri, kupon kullanimi geri sayilir. Islem kaydi
 * cagirana kalir. Cagiran siparis satirini kilitlemis olur.
 */
export async function cancelOrderRecord(
  db: OrderDb,
  orderId: string,
  at: Date,
  note: string | null,
  changedBy: string | null,
): Promise<void> {
  await db.update(s.orders).set({ status: "cancelled", updatedAt: at }).where(eq(s.orders.id, orderId));
  await appendOrderStatus(db, orderId, "cancelled", at, note, changedBy);
  await db
    .update(s.couponRedemptions)
    .set({ releasedAt: at })
    .where(and(eq(s.couponRedemptions.orderId, orderId), isNull(s.couponRedemptions.releasedAt)));
}

/**
 * Uyenin odemesi beklenen (suresi dolmamis) havale siparisleri sinirda mi
 * (KARARLAR K-179)? Ayni uyenin ayni anda gelen iki havale siparisi sirayla
 * sayilir (kilit islem bitene kadar durur): ikisi birden sinirin altinda
 * gorup gecemez.
 */
async function openTransferLimitReached(db: OrderDb, userId: string, at: Date): Promise<boolean> {
  await db.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`order-transfer:${userId}`}, 0))`);
  const rows = await db
    .select({ dueAt: s.orders.dueAt })
    .from(s.orders)
    .where(and(eq(s.orders.userId, userId), eq(s.orders.status, "awaiting_payment"), eq(s.orders.paymentMethod, "transfer")));
  const orders = rows.map((o) => ({ status: "awaiting_payment" as const, payment: { method: "transfer" as const, dueAt: o.dueAt?.toISOString() } }));
  return transferLimitReached(orders, at);
}

/**
 * Odeme suresi dolan havale siparislerini iptal eder (uye verilirse
 * yalnizca onunkileri): durum "Iptal Edildi", nota "Odeme suresi doldu",
 * kupon kullanimi geri sayilir. Iptal edilen siparislerin kimlikleri doner.
 * Bir islem (transaction) icinde cagrilir: uc yazma birlikte yazilir ya da
 * hic yazilmaz; satirlar islem bitene kadar kilitli kalir. Arada odemesi
 * alinan siparis (durumu degisti) iptal edilmez.
 */
export async function cancelExpiredTransfers(db: OrderDb, at: Date, userId?: string): Promise<string[]> {
  const candidates = await db
    .select({ id: s.orders.id, status: s.orders.status, dueAt: s.orders.dueAt })
    .from(s.orders)
    .where(
      and(
        eq(s.orders.status, "awaiting_payment"),
        lt(s.orders.dueAt, at),
        userId ? eq(s.orders.userId, userId) : undefined,
      ),
    )
    // Kilitler hep ayni sirayla alinir: ayni anda calisan iki okuma
    // birbirini beklerken kilitlenmesin (deadlock; kod incelemesi 1.10).
    .orderBy(asc(s.orders.id))
    .for("update");
  const expired = candidates.filter((o) =>
    isTransferExpired({ status: "awaiting_payment", payment: { method: "transfer", dueAt: o.dueAt?.toISOString() } }, at),
  );
  // Satirlar yukarida kilitlendi: durumlari bu islem bitene kadar degismez.
  for (const { id } of expired) await cancelOrderRecord(db, id, at, PAYMENT_EXPIRED_NOTE, null);
  return expired.map((o) => o.id);
}

/** Uyenin siparisleri ve iade talepleri (once suresi dolan havaleler iptal edilir); ic not donmez. */
export async function memberOrders(
  db: OrderDb,
  userId: string,
  at: Date,
): Promise<{ orders: MemberOrder[]; returnRequests: MemberReturnRequest[] }> {
  await cancelExpiredTransfers(db, at, userId);
  return {
    orders: (await readOrders(db, eq(s.orders.userId, userId))).map(memberOrder),
    returnRequests: (await readReturnRequests(db, eq(s.returnRequests.userId, userId))).map(memberReturnRequest),
  };
}

const RETURN_REASONS: ReturnReason[] = ["changed_mind", "defective", "wrong_item", "other"];

/**
 * Iade (cayma) talebi (IS-KURALLARI › Iade): uyenin kendi siparisi (bireysel
 * ya da kurumsal uye; K-65), teslimden itibaren 14 gun, acik talep yok, adetler iade edilebilecek
 * adedi asmiyor. Kurallar packages/data/src/returns.ts'tedir; siparis
 * satiri kilitlenir, ayni anda iki talep acilamaz.
 */
export async function createReturnRequest(
  db: OrderDb,
  member: Member,
  input: Record<string, unknown>,
  at: Date,
): Promise<{ ok: true; request: ReturnRequest; order: Order } | OrderFailure> {
  const orderCode = text(input.orderCode, 40);
  const [row] = orderCode
    ? await db
        .select({ id: s.orders.id })
        .from(s.orders)
        .where(and(eq(s.orders.code, orderCode), eq(s.orders.userId, member.id)))
        .for("update")
    : [];
  if (!row) return fail(404, tr.orders.notFound);
  const order = single(await readOrders(db, eq(s.orders.id, row.id)));
  const requests = await readReturnRequests(db, eq(s.returnRequests.orderId, order.id));
  if (!canRequestReturn(order, requests, at)) return fail(409, tr.returns.failed);

  const reason = RETURN_REASONS.find((r) => r === input.reason);
  if (!reason) return fail(400, tr.returns.failed);
  const wanted = (Array.isArray(input.items) ? input.items.map(record) : []).map((w) => ({
    line: Number(w.line),
    quantity: Number(w.quantity),
  }));
  if (wanted.length === 0) return fail(400, tr.returns.noItems);
  // Iki mod ayni denetimi kullanir (packages/data › returns.ts; kod incelemesi 9.6).
  if (!validReturnItems(order, requests, wanted)) return fail(400, tr.returns.failed);
  const items: ReturnRequest["items"] = wanted.flatMap(({ line, quantity }) => {
    const item = order.items[line];
    return item
      ? [{ line, productId: item.productId, productName: item.productName, sku: item.sku, variantLabel: item.variantLabel, quantity }]
      : [];
  });

  const id = newId("iad");
  const code = await nextRecordCode(db, s.returnRequests, returnCodePrefix(at), RETURN_CODE_DIGITS);
  const note = text(input.note, 2000) || undefined;
  await db.insert(s.returnRequests).values({
    id,
    code,
    orderId: order.id,
    orderCode: order.code,
    userId: member.id,
    customerName: order.customerName,
    email: order.email,
    phone: order.phone,
    reason,
    note: note ?? null,
    status: "new",
    createdAt: at,
    updatedAt: at,
  });
  await db.insert(s.returnRequestItems).values(
    items.map((item) => ({
      returnRequestId: id,
      orderLine: item.line,
      // Silinmis urunde bag bos kalir; ad ve kod kopyasi durur.
      productId: item.productId || null,
      productName: item.productName,
      sku: item.sku,
      variantLabel: item.variantLabel ?? null,
      quantity: item.quantity,
    })),
  );
  const request = single(await readReturnRequests(db, eq(s.returnRequests.id, id)));
  return { ok: true, request, order };
}
