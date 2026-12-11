import { afterAll, describe, expect, it } from "vitest";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool, type PoolClient } from "pg";
import { defaultSettings, orderCodePrefix, returnCodePrefix, type PaymentPos, type ShopSettings } from "@zenweld/data";
import {
  cancelExpiredTransfers,
  checkCartCoupon,
  createReturnRequest,
  memberOrders,
  placeOrder,
  readCatalog,
  TEMSILI_ODEME,
  type CardPaymentRequest,
  type Member,
  type PaymentProvider,
  type PricingData,
} from "../../packages/db/src";
import * as schema from "../../packages/db/src/schema";
import { tr } from "@zenweld/i18n";
import { fill, formatPrice } from "@zenweld/utils";
import { category, closePool, group, inTransaction, product, testDatabaseUrl, user } from "./ortak";

/*
 * SIPARISLER SUNUCUDA (packages/db/src/orders.ts; Asama 5.2, KARARLAR K-97).
 * Her test kendi isleminde calisir ve sonunda geri alinir; aynı anda gelen
 * siparis testi gercekten yazar ve sonda siler.
 */

afterAll(closePool);

type Db = NodePgDatabase<typeof schema>;

const POS: PaymentPos = {
  id: "pos-1",
  bankShortName: "Banka",
  name: "Banka Bonus",
  program: "Bonus",
  merchantNo: "0",
  posName: "Sanal POS",
  active: true,
  isDefault: true,
  installments: [{ count: 3, ratePercent: 5, enabled: true }],
  commissions: [{ count: 3, ratePercent: 2.5 }],
};
const SHOP: ShopSettings = { ...defaultSettings.shop, freeShippingThreshold: 5000, shippingFee: 250, transferDueDays: 3, pos: [POS] };
// Kart programi ilk 6 haneden (DEMO): 440000 -> Bonus.
const BIN = "440000";

const memberA: Member = { id: "u-a", role: "individual", email: "a@ornek.com", firstName: "Ad", lastName: "Soyad", phone: "05550000000" };
const memberB: Member = { ...memberA, id: "u-b", email: "b@ornek.com" };

async function fixtures(client: PoolClient, prefix = ""): Promise<void> {
  await user(client, `${prefix}u-a`, `${prefix}a@ornek.com`);
  await user(client, `${prefix}u-b`, `${prefix}b@ornek.com`);
  await group(client, `${prefix}g1`, `${prefix}kaynak-makineleri`);
  await category(client, `${prefix}c1`, `${prefix}g1`);
  await product(client, `${prefix}p1`, `${prefix}ZW-P1`, `${prefix}c1`);
  await product(client, `${prefix}p2`, `${prefix}ZW-P2`, `${prefix}c1`);
  await client.query(
    `INSERT INTO payment_pos (id, bank_short_name, name, program, merchant_no, pos_name, is_default, position, installments, commissions)
     VALUES ($1, 'Banka', 'Banka Bonus', 'Bonus', '0', 'Sanal POS', false, 1, '[]', '[]')`,
    [`${prefix}pos-1`],
  );
}

async function pricing(db: Db, prefix = ""): Promise<PricingData> {
  const catalog = await readCatalog(db);
  // p1 depoda 5 adet; p2 stoksuz.
  const syncedAt = new Date().toISOString();
  return {
    catalog: { ...catalog, warehouseStock: [{ sapItemCode: `${prefix}ZW-P1`.toUpperCase(), quantity: 5, syncedAt }] },
    shop: { ...SHOP, pos: [{ ...POS, id: `${prefix}pos-1` }] },
  };
}

async function withShop(run: (db: Db, client: PoolClient, data: PricingData) => Promise<void>) {
  await inTransaction(async (client) => {
    await fixtures(client);
    const db = drizzle(client, { schema });
    await run(db, client, await pricing(db));
  });
}

const address = { fullName: "Ad Soyad", phone: "05550000000", city: "Konya", district: "Selçuklu", line: "Örnek Cad. No:1" };
const individual = { type: "individual", fullName: "Ad Soyad", tcKimlikNo: "10000000146", address };

/** p1'den 2 adet: 2 × 1.200 = 2.400 + kargo 250 = 2.650 TL. */
const order = (overrides: Record<string, unknown> = {}) => ({
  lines: [{ productId: "p1", quantity: 2 }],
  shippingAddress: address,
  invoice: individual,
  termsAccepted: true,
  payment: { method: "transfer" },
  expectedTotal: 2650,
  ...overrides,
});

const coupon = (client: PoolClient, code: string, extra = "") =>
  client.query(
    `INSERT INTO coupons (id, code, discount_type, discount_value${extra ? ", total_usage_limit" : ""})
     VALUES ($1, $1, 'amount', 100${extra ? `, ${extra}` : ""})`,
    [code],
  );

describe("sipariş verme", () => {
  it("kartla: tutar sunucuda hesaplanır, ödenmiş sayılır; numara var olan en büyük numaradan devam eder", async () => {
    await withShop(async (db, client, data) => {
      const at = new Date();
      const prefix = orderCodePrefix(at);
      await client.query(
        `INSERT INTO orders (id, code, user_id, status, customer_name, email, phone, shipping_address, invoice,
                             subtotal, vat, shipping, total, payment_method, terms_accepted_at)
         VALUES ('o-eski', $1, 'u-b', 'delivered', 'Eski', 'b@ornek.com', '0555', '{}', '{}', 0, 0, 0, 0, 'transfer', now())`,
        [`${prefix}00041`],
      );
      // 3 taksit, vade farki %5: 2.650 + 132,50 = 2.782,50 TL (kurusuyla; K-180).
      const result = await placeOrder(
        db,
        memberA,
        order({ payment: { method: "card", cardBin: BIN, cardLast4: "1234", installments: 3 }, expectedTotal: 2782.5 }),
        at,
        data,
      );
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.order).toMatchObject({
        code: `${prefix}00042`,
        userId: "u-a",
        status: "preparing",
        customerName: "Ad Soyad",
        subtotal: 2400,
        shipping: 250,
        installmentFee: 132.5,
        total: 2782.5,
        payment: { method: "card", installments: 3, cardBrand: "Visa", cardProgram: "Bonus", cardLast4: "1234", posId: "pos-1", commissionPercent: 2.5 },
        items: [{ productId: "p1", sku: "ZW-P1", quantity: 2, unitPriceExVat: 1000, vatRate: 20, unitPrice: 1200 }],
        history: [{ status: "preparing" }],
      });
      expect(result.order.payment.paidAt).toBe(at.toISOString());
      const [counter] = (await client.query("SELECT last_number FROM record_counters WHERE prefix = $1", [prefix])).rows;
      expect(counter.last_number).toBe(42);

      const second = await placeOrder(db, memberA, order(), at, data);
      expect(second.ok && second.order.code).toBe(`${prefix}00043`);

      // Kartla tahsilat odeme saglayicisinin kaydiyla yazilir (temsili saglayici, K-108).
      expect((await client.query("SELECT order_id, pos_id, kind, amount, installments, status, provider_ref, raw FROM payment_transactions")).rows).toEqual([
        {
          order_id: result.order.id,
          pos_id: "pos-1",
          kind: "sale",
          amount: "2782.50",
          installments: 3,
          status: "success",
          provider_ref: `TEMSILI-${result.order.id}`,
          raw: { saglayici: "temsili" },
        },
      ]);

      // Odemesi kesinlesen kart siparisi SAP'a aktarim sirasina girer; havale siparisi (odeme bekleniyor) girmez (K-108).
      const exports = await client.query("SELECT order_id, status, attempts, next_attempt_at FROM sap_order_exports WHERE order_id = ANY($1)", [
        [result.order.id, second.ok ? second.order.id : ""],
      ]);
      expect(exports.rows).toEqual([{ order_id: result.order.id, status: "pending", attempts: 0, next_attempt_at: at }]);
    });
  });

  it("ödeme sağlayıcısı: kart programını o verir; tahsilatı reddederse sipariş alınmaz, numara harcanmaz", async () => {
    await withShop(async (db, client, data) => {
      const at = new Date();
      const card = { method: "card", cardBin: BIN, cardLast4: "1234", installments: 3 };
      const requests: CardPaymentRequest[] = [];
      const declining: PaymentProvider = {
        id: "deneme",
        cardProgram: async () => "Bonus",
        pay: async (request) => {
          requests.push(request);
          return { ok: false, error: "Kart limiti yetersiz." };
        },
      };
      expect(await placeOrder(db, memberA, order({ payment: card, expectedTotal: 2782.5 }), at, data, declining)).toEqual({
        ok: false,
        status: 402,
        error: "Kart limiti yetersiz.",
      });
      expect(requests).toMatchObject([{ amount: 2782.5, installments: 3, pos: { id: "pos-1" }, card: { bin: BIN, last4: "1234" } }]);
      expect((await client.query("SELECT count(*)::int AS n FROM orders")).rows[0].n).toBe(0);
      expect((await client.query("SELECT count(*)::int AS n FROM payment_transactions")).rows[0].n).toBe(0);
      expect((await client.query("SELECT count(*)::int AS n FROM record_counters")).rows[0].n).toBe(0);

      // Saglayici kartin programini bilmiyorsa yalnizca varsayilan POS'tan tek cekim: 3 taksit alinmaz.
      const unknown: PaymentProvider = { ...TEMSILI_ODEME, cardProgram: async () => undefined };
      expect(await placeOrder(db, memberA, order({ payment: card, expectedTotal: 2782.5 }), at, data, unknown)).toMatchObject({
        ok: false,
        error: tr.checkout.invalidInstallment,
      });
    });
  });

  it("kart kapalıyken (canlı adreste sağlayıcı temsili; K-182) kartlı sipariş alınmaz, tahsilat denenmez; havale alınır", async () => {
    await withShop(async (db, client, data) => {
      const at = new Date();
      let pays = 0;
      const counting: PaymentProvider = { ...TEMSILI_ODEME, pay: (request, when) => ((pays += 1), TEMSILI_ODEME.pay(request, when)) };
      const card = { payment: { method: "card", cardBin: BIN, cardLast4: "1234", installments: 3 }, expectedTotal: 2782.5 };
      expect(await placeOrder(db, memberA, order(card), at, data, counting, { cardOpen: false })).toEqual({
        ok: false,
        status: 409,
        error: tr.checkout.cardClosed,
      });
      expect(pays).toBe(0);
      expect((await client.query("SELECT count(*)::int AS n FROM orders")).rows[0].n).toBe(0);
      expect(await placeOrder(db, memberA, order(), at, data, counting, { cardOpen: false })).toMatchObject({ ok: true, order: { status: "awaiting_payment" } });
      expect(await placeOrder(db, memberA, order(), at, data, counting, { cardOpen: false })).toMatchObject({ ok: true });
      // Havale sinirinda (K-179) mesaj karta yonlendirmez.
      expect(await placeOrder(db, memberA, order(), at, data, counting, { cardOpen: false })).toEqual({
        ok: false,
        status: 409,
        error: fill(tr.checkout.transferLimitNoCard, { count: 2 }),
      });
      // Kart acikken (varsayilan) ayni kartli siparis alinir.
      expect(await placeOrder(db, memberB, order(card), at, data, counting)).toMatchObject({ ok: true, order: { status: "preparing" } });
    });
  });

  it("havale: üyenin ödemesi beklenen en çok 2 havale siparişi olur; üçüncüsü alınmaz, kartla alınır; süresi dolan sayılmaz; başka üye etkilenmez (K-179)", async () => {
    await withShop(async (db, client, data) => {
      const at = new Date();
      const card = { payment: { method: "card", cardBin: BIN, cardLast4: "1234", installments: 3 }, expectedTotal: 2782.5 };
      const first = await placeOrder(db, memberA, order(), at, data);
      expect(await placeOrder(db, memberA, order(), at, data)).toMatchObject({ ok: true });
      expect(await placeOrder(db, memberA, order(), at, data)).toEqual({
        ok: false,
        status: 409,
        error: fill(tr.checkout.transferLimit, { count: 2 }),
      });
      expect((await client.query("SELECT count(*)::int AS n FROM orders WHERE user_id = 'u-a'")).rows[0].n).toBe(2);
      expect(await placeOrder(db, memberA, order(card), at, data)).toMatchObject({ ok: true, order: { status: "preparing" } });
      expect(await placeOrder(db, memberB, order(), at, data)).toMatchObject({ ok: true, order: { status: "awaiting_payment" } });

      // Son odeme gunu gecen siparis (henuz iptal edilmemis olsa da) sayilmaz.
      if (!first.ok) throw new Error("İlk sipariş açılamadı.");
      await client.query("UPDATE orders SET due_at = $2 WHERE id = $1", [first.order.id, new Date(at.getTime() - 5 * 86_400_000)]);
      expect(await placeOrder(db, memberA, order(), at, data)).toMatchObject({ ok: true, order: { status: "awaiting_payment" } });
    });
  });

  it("aynı istek yeniden gelirse ikinci sipariş açılmaz: ilk sipariş döner; tahsilat, SAP sırası, kupon ve numara bir kez", async () => {
    await withShop(async (db, client, data) => {
      const at = new Date();
      await coupon(client, "YUZ");
      let pays = 0;
      const counting: PaymentProvider = { ...TEMSILI_ODEME, pay: (request, when) => ((pays += 1), TEMSILI_ODEME.pay(request, when)) };
      const requestId = "a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6";
      // 2.650 - 100 kupon = 2.550; 3 taksit, vade farki %5: 2.550 + 127,50 = 2.677,50 TL (kurusuyla; K-180).
      const input = order({ couponCode: "YUZ", payment: { method: "card", cardBin: BIN, cardLast4: "1234", installments: 3 }, expectedTotal: 2677.5, requestId });

      const first = await placeOrder(db, memberA, input, at, data, counting);
      expect(first).toMatchObject({ ok: true, order: { total: 2677.5, coupon: { code: "YUZ" } } });
      expect(first.ok && first.repeated).toBeFalsy();
      if (!first.ok) return;

      // Yanit ulasmadi, musteri yeniden basti: ayni siparis doner.
      const again = await placeOrder(db, memberA, input, at, data, counting);
      expect(again).toEqual({ ok: true, order: first.order, repeated: true });
      // Arada sepet ya da tutar degisse de (kopya gec geldi) yine ilk siparis doner.
      const changed = await placeOrder(db, memberA, { ...input, lines: [{ productId: "p1", quantity: 1 }], expectedTotal: 1 }, at, data, counting);
      expect(changed).toMatchObject({ ok: true, order: { id: first.order.id }, repeated: true });

      const count = async (table: string) => (await client.query(`SELECT count(*)::int AS n FROM ${table}`)).rows[0].n;
      expect(pays).toBe(1);
      expect(await count("orders")).toBe(1);
      expect(await count("payment_transactions")).toBe(1);
      expect(await count("sap_order_exports")).toBe(1);
      expect(await count("coupon_redemptions")).toBe(1);
      expect((await client.query("SELECT last_number FROM record_counters")).rows[0].last_number).toBe(1);

      // Kimlik uyeye gore: baska uyenin ayni kimlikli istegi kendi siparisini acar.
      const other = await placeOrder(db, memberB, order({ requestId }), at, data, counting);
      expect(other).toMatchObject({ ok: true, order: { userId: "u-b" } });
      expect(other.ok && other.repeated).toBeFalsy();
      // Kimliksiz ya da bicimi bozuk kimlikli istek her seferinde yeni siparis (eski sayfa).
      // Kartla: uyenin acik havale siparisi siniri (K-179) bu testin konusu degil.
      const card = { payment: { method: "card", cardBin: BIN, cardLast4: "1234", installments: 3 }, expectedTotal: 2782.5 };
      for (const extra of [{}, {}, { requestId: "kisa" }]) {
        expect(await placeOrder(db, memberA, order({ ...card, ...extra }), at, data)).toMatchObject({ ok: true });
      }
      expect(await count("orders")).toBe(5);
    });
  });

  it("fiyat değiştiyse, stok bittiyse, ürün satıştan kalktıysa ya da bilgi eksikse sipariş alınmaz", async () => {
    await withShop(async (db, client, data) => {
      const at = new Date();
      const refused = async (input: Record<string, unknown>, pricingData = data) => {
        const result = await placeOrder(db, memberA, order(input), at, pricingData);
        return result.ok ? "alındı" : result.error;
      };
      expect(await refused({ expectedTotal: 2500 })).toBe(
        `Fiyatlar güncellendi; ödenecek tutar artık ${formatPrice(2650)}. Sepetinizi kontrol edip yeniden deneyin.`,
      );
      expect(await refused({ lines: [{ productId: "p2", quantity: 1 }], expectedTotal: 1450 })).toMatch(/stokta olmayan/);
      // Adet depo stoguyla sinirli (K-181): p1'den 5 adet var; 6 adet alinmaz, 5 adet alinir.
      expect(await refused({ lines: [{ productId: "p1", quantity: 6 }], expectedTotal: 7200 })).toBe(tr.cart.stockLimitBlock);
      expect(await refused({ lines: [{ productId: "p1", quantity: 3 }, { productId: "p1", quantity: 3 }], expectedTotal: 7200 })).toBe(
        tr.cart.stockLimitBlock,
      );
      expect(await refused({ lines: [{ productId: "yok", quantity: 1 }] })).toMatch(/Sepetinizdeki bazı ürünler/);
      expect(await refused({ lines: [] })).toMatch(/Sepetinizdeki bazı ürünler/);
      expect(await refused({ invoice: { ...individual, tcKimlikNo: "12345678901" } })).toBe("Geçerli bir T.C. kimlik numarası girin.");
      // VKN 10 hane olmali ve saglamasi tutmali (kod incelemesi 4.1).
      for (const taxNumber of ["123", "1234567891"]) {
        expect(await refused({ invoice: { type: "corporate", companyName: "Firma", taxOffice: "Konya", taxNumber, address } })).toBe(tr.checkout.invalidTax);
      }
      expect(await refused({ shippingAddress: { ...address, district: " " } })).toBe("Lütfen zorunlu alanları doldurun.");
      expect(await refused({ termsAccepted: false })).toMatch(/Ön Bilgilendirme Formu/);
      expect(await refused({ payment: { method: "card", cardBin: BIN, cardLast4: "1234", installments: 6 } })).toMatch(
        /taksit artık sunulmuyor/,
      );
      expect(await refused({ payment: { method: "card", cardBin: "4400", cardLast4: "1234", installments: 1 } })).toBe("Kart numarası geçersiz.");
      expect(await refused({ payment: { method: "card", cardBin: BIN, cardLast4: "1234", installments: 1 } }, { ...data, shop: { ...data.shop, pos: [] } })).toMatch(
        /Bu kartla şu an ödeme alınamıyor/,
      );
      expect((await client.query("SELECT count(*)::int AS n FROM orders")).rows[0].n).toBe(0);
      expect(await refused({ lines: [{ productId: "p1", quantity: 5 }], expectedTotal: 6000 })).toBe("alındı");
      await client.query("DELETE FROM coupon_redemptions; DELETE FROM sap_order_exports; DELETE FROM orders");
      // Urun yayindan kalkti.
      await client.query("UPDATE products SET active = false WHERE id = 'p1'");
      const fresh = { ...data, catalog: { ...(await readCatalog(db)), warehouseStock: data.catalog.warehouseStock } };
      expect(await refused({}, fresh)).toMatch(/Sepetinizdeki bazı ürünler/);
      expect((await client.query("SELECT count(*)::int AS n FROM orders")).rows[0].n).toBe(0);
    });
  });

  it("havale: ödeme bekleniyor; süre dolunca sipariş okunurken iptal edilir ve kupon hakkı geri verilir", async () => {
    await withShop(async (db, client, data) => {
      await coupon(client, "INDIRIM100");
      const at = new Date("2026-03-16T12:00:00+03:00");
      const result = await placeOrder(db, memberA, order({ couponCode: " indirim100 ", expectedTotal: 2550 }), at, data);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.order).toMatchObject({
        status: "awaiting_payment",
        coupon: { code: "INDIRIM100", discount: 100 },
        total: 2550,
        payment: { method: "transfer", dueAt: "2026-03-19T09:00:00.000Z" },
        items: [{ couponDiscount: 100 }],
      });

      // Son gun Persembe 23:59 (Turkiye); Cuma 00:01'de okunurken iptal.
      expect(await cancelExpiredTransfers(db, new Date("2026-03-19T23:59:00+03:00"))).toEqual([]);
      const later = await memberOrders(db, "u-a", new Date("2026-03-20T00:01:00+03:00"));
      expect(later.orders[0]).toMatchObject({
        status: "cancelled",
        history: [{ status: "awaiting_payment" }, { status: "cancelled", note: "Ödeme süresi doldu" }],
      });
      const [redemption] = (await client.query("SELECT released_at FROM coupon_redemptions")).rows;
      expect(redemption.released_at).not.toBeNull();
      // Baska uyenin siparisleri gorunmez.
      expect((await memberOrders(db, "u-b", new Date())).orders).toEqual([]);
      // Siparisin ic notu uyeye gitmez.
      await client.query("UPDATE orders SET admin_note = 'İç not' WHERE id = $1", [result.order.id]);
      expect((await memberOrders(db, "u-a", new Date())).orders[0]).not.toHaveProperty("adminNote");
    });
  });

  it("sepet kuponu: üye bilinince kişiye özel kupon denetlenir; indirim payları gelen satır sırasıyla", async () => {
    await withShop(async (db, client, data) => {
      await coupon(client, "OZEL");
      await client.query("UPDATE coupons SET audience = 'customers' WHERE id = 'OZEL'");
      await client.query("INSERT INTO coupon_customers (coupon_id, email) VALUES ('OZEL', 'b@ornek.com')");
      const lines = [{ productId: "yok", quantity: 1 }, { productId: "p1", quantity: 1 }];
      const at = new Date();
      expect(await checkCartCoupon(db, data.catalog, { code: "ozel", lines }, null, at)).toEqual({
        ok: true,
        couponId: "OZEL",
        code: "OZEL",
        discount: 100,
        lineDiscounts: [0, 100],
        personal: true,
      });
      expect(await checkCartCoupon(db, data.catalog, { code: "OZEL", lines }, memberA, at)).toEqual({ ok: false, problem: "notForYou" });
      expect(await checkCartCoupon(db, data.catalog, { code: "YOK", lines }, memberA, at)).toEqual({ ok: false, problem: "invalid" });
      // Siparis aninda da: kupon uygulanamazsa siparis alinmaz, nedeni doner.
      const refused = await placeOrder(db, memberA, order({ couponCode: "OZEL", expectedTotal: 2550 }), at, data);
      expect(refused).toMatchObject({ ok: false, status: 409, coupon: { ok: false, problem: "notForYou" } });
    });
  });
});

describe("iade talebi", () => {
  it("teslim edilen siparişte üye açar (kurumsal da, K-65); açık talep varken ya da başkasının siparişinde açılmaz", async () => {
    await withShop(async (db, client, data) => {
      const at = new Date();
      const placed = await placeOrder(db, memberA, order(), at, data);
      if (!placed.ok) throw new Error(placed.error);
      const code = placed.order.code;
      const items = [{ line: 0, quantity: 1 }];
      const request = (member: Member, input: Record<string, unknown> = {}) =>
        createReturnRequest(db, member, { orderCode: code, items, reason: "changed_mind", ...input }, at);

      expect(await request(memberA)).toMatchObject({ ok: false, status: 409 });
      await client.query("UPDATE orders SET status = 'delivered' WHERE code = $1", [code]);
      await client.query(
        "INSERT INTO order_status_history (order_id, seq, status, at) SELECT id, 1, 'delivered', $2 FROM orders WHERE code = $1",
        [code, at],
      );
      expect(await request(memberB)).toMatchObject({ ok: false, status: 404, error: "Sipariş bulunamadı." });
      expect(await request(memberA, { items: [{ line: 0, quantity: 3 }] })).toMatchObject({ ok: false, status: 400 });
      // Ayni satir iki kez gelirse reddedilir (iki mod ayni denetim; kod incelemesi 9.6).
      expect(await request(memberA, { items: [{ line: 0, quantity: 1 }, { line: 0, quantity: 1 }] })).toMatchObject({ ok: false, status: 400 });
      expect(await request(memberA, { items: [] })).toMatchObject({ error: "İade edilecek en az bir ürün seçin." });

      // Uye kurumsal olsa da talep acilir (K-65).
      const created = await request({ ...memberA, role: "business" }, { note: " Kutusu açılmadı " });
      expect(created.ok).toBe(true);
      if (!created.ok) return;
      expect(created.request).toMatchObject({
        code: expect.stringMatching(new RegExp(`^${returnCodePrefix(at)}\\d{4}$`)),
        orderCode: code,
        userId: "u-a",
        status: "new",
        reason: "changed_mind",
        note: "Kutusu açılmadı",
        items: [{ line: 0, productId: "p1", quantity: 1 }],
      });
      // Acik talep varken ikinci talep acilmaz.
      expect(await request(memberA)).toMatchObject({ ok: false, status: 409 });
      // Iade talebinin ic notu uyeye gitmez.
      await client.query("UPDATE return_requests SET admin_note = 'İç not' WHERE id = $1", [created.request.id]);
      const { returnRequests } = await memberOrders(db, "u-a", at);
      expect(returnRequests).toHaveLength(1);
      expect(returnRequests[0]).not.toHaveProperty("adminNote");
    });
  });
});

describe("aynı anda gelen siparişler", () => {
  it("kuponun kullanım sınırı aşılmaz: ikinci sipariş birincinin bitmesini bekler", async () => {
    const pool = new Pool({ connectionString: testDatabaseUrl(), max: 2 });
    const [a, b] = [await pool.connect(), await pool.connect()];
    const p = `es${Date.now()}-`;
    const lines = [{ productId: `${p}p1`, quantity: 2 }];
    const at = new Date();
    try {
      await fixtures(a, p);
      await a.query(
        `INSERT INTO coupons (id, code, discount_type, discount_value, total_usage_limit) VALUES ($1, $2, 'amount', 100, 1)`,
        [`${p}kupon`, `${p}TEK`.toUpperCase()],
      );
      const data = await pricing(drizzle(a, { schema }), p);
      const input = order({ lines, couponCode: `${p}TEK`, expectedTotal: 2550 });
      const member = { ...memberA, id: `${p}u-a`, email: `${p}a@ornek.com` };

      await a.query("BEGIN");
      const first = await placeOrder(drizzle(a, { schema }), member, input, at, data);
      await b.query("BEGIN");
      let done = false;
      const second = placeOrder(drizzle(b, { schema }), member, input, at, data).then((r) => ((done = true), r));
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(done).toBe(false);
      await a.query("COMMIT");
      const result = await second;
      await b.query("COMMIT");
      expect(first.ok).toBe(true);
      expect(result).toMatchObject({ ok: false, status: 409, coupon: { problem: "exhausted" } });
    } finally {
      await a.query("ROLLBACK").catch(() => {});
      await b.query("ROLLBACK").catch(() => {});
      await a.query("DELETE FROM coupon_redemptions WHERE coupon_id = $1", [`${p}kupon`]);
      await a.query("DELETE FROM orders WHERE user_id = $1", [`${p}u-a`]);
      await a.query("DELETE FROM coupons WHERE id = $1", [`${p}kupon`]);
      await a.query("DELETE FROM products WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM categories WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM category_groups WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM users WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM payment_pos WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM record_counters WHERE prefix = $1", [orderCodePrefix(at)]);
      a.release();
      b.release();
      await pool.end();
    }
  });

  it("aynı üyenin aynı anda iki havale siparişi: sınırın son hakkını yalnızca biri alır, öteki birincinin bitmesini bekler (K-179)", async () => {
    const pool = new Pool({ connectionString: testDatabaseUrl(), max: 2 });
    const [a, b] = [await pool.connect(), await pool.connect()];
    const p = `hs${Date.now()}-`;
    const at = new Date();
    try {
      await fixtures(a, p);
      const data = await pricing(drizzle(a, { schema }), p);
      const input = order({ lines: [{ productId: `${p}p1`, quantity: 2 }], expectedTotal: 2650 });
      const member = { ...memberA, id: `${p}u-a`, email: `${p}a@ornek.com` };
      // Uyenin odemesi beklenen bir havale siparisi zaten var.
      await a.query("BEGIN");
      expect(await placeOrder(drizzle(a, { schema }), member, input, at, data)).toMatchObject({ ok: true });
      await a.query("COMMIT");

      await a.query("BEGIN");
      const second = await placeOrder(drizzle(a, { schema }), member, input, at, data);
      await b.query("BEGIN");
      const third = placeOrder(drizzle(b, { schema }), member, input, at, data);
      await new Promise((resolve) => setTimeout(resolve, 300));
      await a.query("COMMIT");
      const result = await third;
      await b.query("COMMIT");
      expect(second).toMatchObject({ ok: true });
      expect(result).toEqual({ ok: false, status: 409, error: fill(tr.checkout.transferLimit, { count: 2 }) });
      expect((await a.query("SELECT count(*)::int AS n FROM orders WHERE user_id = $1", [member.id])).rows[0].n).toBe(2);
    } finally {
      await a.query("ROLLBACK").catch(() => {});
      await b.query("ROLLBACK").catch(() => {});
      await a.query("DELETE FROM orders WHERE user_id = $1", [`${p}u-a`]);
      await a.query("DELETE FROM products WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM categories WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM category_groups WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM users WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM payment_pos WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM record_counters WHERE prefix = $1", [orderCodePrefix(at)]);
      a.release();
      b.release();
      await pool.end();
    }
  });

  it("aynı anda gelen iki farklı sipariş farklı numara alır: ikincisi numarayı birincinin bitmesini bekleyerek alır (Not 3.9)", async () => {
    const pool = new Pool({ connectionString: testDatabaseUrl(), max: 2 });
    const [a, b] = [await pool.connect(), await pool.connect()];
    const p = `nm${Date.now()}-`;
    const at = new Date();
    try {
      await fixtures(a, p);
      const data = await pricing(drizzle(a, { schema }), p);
      const input = order({ lines: [{ productId: `${p}p1`, quantity: 2 }], expectedTotal: 2650 });
      const member = { ...memberA, id: `${p}u-a`, email: `${p}a@ornek.com` };

      await a.query("BEGIN");
      const first = await placeOrder(drizzle(a, { schema }), member, input, at, data);
      await b.query("BEGIN");
      const second = placeOrder(drizzle(b, { schema }), member, input, at, data);
      await new Promise((resolve) => setTimeout(resolve, 300));
      await a.query("COMMIT");
      const result = await second;
      await b.query("COMMIT");
      if (!first.ok || !result.ok) throw new Error(`Sipariş açılamadı: ${JSON.stringify([first, result])}`);
      expect(result.order.code).not.toBe(first.order.code);
      const numberOf = (code: string) => Number(code.slice(-5));
      expect(numberOf(result.order.code)).toBe(numberOf(first.order.code) + 1);
    } finally {
      await a.query("ROLLBACK").catch(() => {});
      await b.query("ROLLBACK").catch(() => {});
      await a.query("DELETE FROM orders WHERE user_id = $1", [`${p}u-a`]);
      await a.query("DELETE FROM products WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM categories WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM category_groups WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM users WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM payment_pos WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM record_counters WHERE prefix = $1", [orderCodePrefix(at)]);
      a.release();
      b.release();
      await pool.end();
    }
  });

  it("aynı istek aynı anda iki kez gelirse tek sipariş: ikincisi birincinin bitmesini bekler ve onu döndürür", async () => {
    const pool = new Pool({ connectionString: testDatabaseUrl(), max: 2 });
    const [a, b] = [await pool.connect(), await pool.connect()];
    const p = `ik${Date.now()}-`;
    const at = new Date();
    let pays = 0;
    const counting: PaymentProvider = { ...TEMSILI_ODEME, pay: (request, when) => ((pays += 1), TEMSILI_ODEME.pay(request, when)) };
    try {
      await fixtures(a, p);
      const data = await pricing(drizzle(a, { schema }), p);
      const input = order({
        lines: [{ productId: `${p}p1`, quantity: 2 }],
        payment: { method: "card", cardBin: BIN, cardLast4: "1234", installments: 3 },
        expectedTotal: 2782.5,
        requestId: `${p}istek-0123456789`,
      });
      const member = { ...memberA, id: `${p}u-a`, email: `${p}a@ornek.com` };

      await a.query("BEGIN");
      const first = await placeOrder(drizzle(a, { schema }), member, input, at, data, counting);
      await b.query("BEGIN");
      let done = false;
      const second = placeOrder(drizzle(b, { schema }), member, input, at, data, counting).then((r) => ((done = true), r));
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(done).toBe(false);
      await a.query("COMMIT");
      const result = await second;
      await b.query("COMMIT");
      expect(first).toMatchObject({ ok: true });
      expect(result).toMatchObject({ ok: true, repeated: true, order: { id: first.ok ? first.order.id : "" } });
      expect(pays).toBe(1);
      expect((await a.query("SELECT count(*)::int AS n FROM orders WHERE user_id = $1", [member.id])).rows[0].n).toBe(1);
    } finally {
      await a.query("ROLLBACK").catch(() => {});
      await b.query("ROLLBACK").catch(() => {});
      const mine = "SELECT id FROM orders WHERE user_id = $1";
      await a.query(`DELETE FROM payment_transactions WHERE order_id IN (${mine})`, [`${p}u-a`]);
      await a.query(`DELETE FROM sap_order_exports WHERE order_id IN (${mine})`, [`${p}u-a`]);
      await a.query("DELETE FROM orders WHERE user_id = $1", [`${p}u-a`]);
      await a.query("DELETE FROM products WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM categories WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM category_groups WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM users WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM payment_pos WHERE id LIKE $1", [`${p}%`]);
      await a.query("DELETE FROM record_counters WHERE prefix = $1", [orderCodePrefix(at)]);
      a.release();
      b.release();
      await pool.end();
    }
  });
});
