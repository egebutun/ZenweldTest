import { afterAll, describe, expect, it } from "vitest";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { PoolClient } from "pg";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { join } from "node:path";
import { quoteCodePrefix, serviceCodePrefix, turkeyDateKey, uploadKeyOf } from "@zenweld/data";
import { diskStorage, withFileRollback } from "../../packages/db/src/file-storage";
import { cleanReviewVideo, REVIEW_IMAGE_MAX_EDGE, reviewVideoArgs } from "../../packages/db/src/media-clean";
import {
  createQuote,
  createReview,
  createServiceRequest,
  findWarranty,
  logEmail,
  memberQuotes,
  memberServiceRequests,
  memberWarranties,
  readCatalog,
  registerWarranty,
  saveDealerApplication,
  saveSupportMessage,
  type FormCatalog,
  type Member,
} from "../../packages/db/src";
import * as schema from "../../packages/db/src/schema";
import { category, closePool, expectFailure, group, inTransaction, optionDefinition, product, serviceDealers, tempDir, user, variant } from "./ortak";

/*
 * FORMLAR SUNUCUDA (packages/db/src/forms.ts; Asama 5.3). Her test kendi
 * isleminde calisir ve sonunda geri alinir.
 */

afterAll(closePool);

/** Konum, baslik ve cihaz etiketi yazilmis 1 saniyelik MOV (telefonun yazdigi gibi). */
function locatedVideo(): Buffer {
  const dir = tempDir("zenweld-video-");
  const out = join(dir, "konum.mov");
  execFileSync("ffmpeg", [
    "-v", "error", "-y",
    "-f", "lavfi", "-i", "testsrc=size=64x48:rate=5",
    "-t", "1", "-c:v", "libx264", "-pix_fmt", "yuv420p",
    "-metadata", "location=+41.0082+028.9784/",
    "-metadata", "title=Ev",
    "-f", "mov", out,
  ]);
  return readFileSync(out);
}

/** Videonun genel etiketleri (ffprobe). */
function videoTags(bytes: Buffer): Record<string, string> {
  const dir = tempDir("zenweld-video-");
  const file = join(dir, "v.mov");
  writeFileSync(file, bytes);
  const out = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format_tags", "-of", "json", file]).toString();
  return (JSON.parse(out) as { format?: { tags?: Record<string, string> } }).format?.tags ?? {};
}

type Db = NodePgDatabase<typeof schema>;

const member: Member = { id: "u-a", role: "individual", email: "a@ornek.com", firstName: "Ad", lastName: "Soyad", phone: "0555" };

async function withCatalog(run: (db: Db, client: PoolClient, catalog: FormCatalog) => Promise<void>) {
  await inTransaction(async (client) => {
    await user(client, "u-a", "a@ornek.com");
    await group(client);
    await category(client, "c1", "g1", "mig");
    await product(client, "p1", "ZW-P1");
    await product(client, "torc", "ZW-TORC");
    await optionDefinition(client);
    await variant(client, "torc", "5-m", "ZW-TORC-5M");
    const db = drizzle(client, { schema });
    await run(db, client, await readCatalog(db));
  });
}

const contact = {
  companyName: "Firma",
  contactName: "Ad Soyad",
  email: "firma@ornek.com",
  phone: "0555",
  city: "Konya",
  paymentPreference: "vadeli",
  termDays: 60,
};

describe("Teklif Al", () => {
  it("kaydedilir; ürün adı, kod ve seçenek katalogdan alınır; numara TKL; üyenin tekliflerinde iç not ve temsilci olmadan görünür", async () => {
    await withCatalog(async (db, client, catalog) => {
      const at = new Date();
      const result = await createQuote(
        db,
        member,
        { ...contact, companyName: "", items: [{ productId: "torc", variantId: "5-m", quantity: 2, productName: "sahte ad" }] },
        at,
        catalog,
      );
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.quote).toMatchObject({
        code: expect.stringMatching(new RegExp(`^${quoteCodePrefix(at)}\\d{4}$`)),
        userId: "u-a",
        status: "new",
        termDays: 60,
        items: [{ productId: "torc", productName: "Ürün torc", sku: "ZW-TORC-5M", variantLabel: "Uzunluk: 5 m", quantity: 2 }],
      });
      expect((await memberQuotes(db, "u-a")).map((q) => q.code)).toEqual([result.quote.code]);
      // Panelde yazilan ic not ve atanan temsilci uyeye gitmez.
      await client.query("UPDATE quotes SET admin_note = 'İç not', assigned_to = 'Ayşe Temsilci' WHERE id = $1", [result.quote.id]);
      const [mine] = await memberQuotes(db, "u-a");
      expect(mine).not.toHaveProperty("adminNote");
      expect(mine).not.toHaveProperty("assignedTo");
    });
  });

  it("eksik bilgi, geçersiz e-posta, boş liste, satıştan kalkan ürün ya da seçenek kabul edilmez", async () => {
    await withCatalog(async (db, client, catalog) => {
      const at = new Date();
      const items = [{ productId: "p1", quantity: 1 }];
      const error = async (input: Record<string, unknown>, who: Member | null = null) => {
        const result = await createQuote(db, who, { ...contact, items, ...input }, at, catalog);
        return result.ok ? "kaydedildi" : result.error;
      };
      // Ziyaretci ve kurumsal uyede firma adi zorunlu; bireysel uyede degil.
      expect(await error({ companyName: "" })).toMatch(/zorunlu alanları/);
      expect(await error({ companyName: "" }, member)).toBe("kaydedildi");
      expect(await error({ email: "yok" })).toBe("Lütfen geçerli bir e-posta adresi girin.");
      expect(await error({ items: [] })).toMatch(/Teklif listeniz boş/);
      expect(await error({ items: [{ productId: "torc", quantity: 1 }] })).toMatch(/Teklif listenizdeki bazı ürünler/);
      expect(await error({ items: [{ productId: "p1", quantity: 0 }] })).toMatch(/Teklif listenizdeki bazı ürünler/);
      expect(await error({ termDays: 7 })).toMatch(/zorunlu alanları/);
      await client.query("UPDATE products SET active = false WHERE id = 'p1'");
      expect(await error({}, null)).toBe("kaydedildi"); // katalog ayni (onbellek); yeni katalogla:
      const fresh = await readCatalog(db);
      const refused = await createQuote(db, null, { ...contact, items }, at, fresh);
      expect(refused).toMatchObject({ ok: false, status: 409 });
    });
  });
});

describe("Servis talebi", () => {
  const request = {
    serialNumber: " zw-2026-500 ",
    categorySlug: "mig",
    productId: "p1",
    complaint: "Çalışmıyor",
    companyName: "Firma",
    address: "Adres",
    city: "Konya",
    district: "Selçuklu",
    email: "firma@ornek.com",
    phone: "0555",
    contactName: "Yetkili",
    contactGsm: "0532",
    reasons: ["onarim", "uydurma"],
    consent: true,
  };
  const servicePoint = async (client: PoolClient) => {
    await serviceDealers(client, ["d-konya"]);
    await client.query(
      `INSERT INTO service_accounts (id, username, password_hash, kind, dealer_id, contact_name, email)
       VALUES ('sa-konya', 'konya', 'ozet', 'authorized', 'd-konya', 'Usta', 'konya-servis@ornek.com')`,
    );
  };

  it("kaydedilir (numara SRV, seri büyük harfle, model katalogdan); seri, eksik alan, neden ya da onay yoksa kabul edilmez", async () => {
    await withCatalog(async (db, _client, catalog) => {
      const at = new Date();
      const ok = await createServiceRequest(db, null, request, at, catalog);
      expect(ok.ok && ok.request).toMatchObject({
        code: expect.stringMatching(new RegExp(`^${serviceCodePrefix(at)}\\d{4}$`)),
        serialNumber: "ZW-2026-500",
        categorySlug: "mig",
        productName: "Ürün p1",
        reasons: ["onarim"],
        origin: "site",
        // Servis noktasi yok: "Talep alındı" kalir, yonetici atar.
        status: "received",
      });
      expect(ok.ok && ok.request.events?.map((e) => [e.actor, e.action, e.status])).toEqual([
        ["Müşteri", "created", "received"],
        ["Sistem", "assigned", "received"],
      ]);
      const error = async (input: Record<string, unknown>) => {
        const result = await createServiceRequest(db, null, { ...request, ...input }, at, catalog);
        return result.ok ? "kaydedildi" : result.error;
      };
      expect(await error({ serialNumber: " " })).toBe("Makinenin seri numarasını yazın.");
      expect(await error({ district: " " })).toBe("Lütfen zorunlu alanları doldurun.");
      expect(await error({ categorySlug: "baska" })).toBe("Lütfen zorunlu alanları doldurun.");
      expect(await error({ reasons: [] })).toBe("En az bir servis talep nedeni seçin.");
      expect(await error({ consent: false })).toMatch(/gizlilik sözleşmesini/);
    });
  });

  it("satıştan kalkan makine için talep açılır; hiç yayınlanmamış taslak için açılmaz (K-169)", async () => {
    await withCatalog(async (db, client) => {
      const at = new Date();
      await client.query("UPDATE products SET active = false, discontinued = true WHERE id = 'p1'");
      const kept = await createServiceRequest(db, null, request, at, await readCatalog(db));
      expect(kept.ok && kept.request.productName).toBe("Ürün p1");
      await client.query("UPDATE products SET discontinued = false WHERE id = 'p1'");
      const draft = await createServiceRequest(db, null, { ...request, serialNumber: "zw-2026-501" }, at, await readCatalog(db));
      expect(draft.ok ? "kaydedildi" : draft.error).toBe("Lütfen zorunlu alanları doldurun.");
    });
  });

  it("seri numarası satış kaydındaysa model oradan gelir; en yakın servise atanır ve servisin e-postası döner", async () => {
    await withCatalog(async (db, client, catalog) => {
      await servicePoint(client);
      await client.query("INSERT INTO machine_serials (id, serial_number, sap_item_code, product_id, buyer_kind) VALUES ('ms1', 'ZW-2026-500', 'ZW-P1', 'p1', 'customer')");
      const at = new Date();
      const ok = await createServiceRequest(db, null, { ...request, categorySlug: "", productId: "" }, at, catalog);
      if (!ok.ok) throw new Error(ok.error);
      expect(ok.request).toMatchObject({ productId: "p1", status: "assigned", serviceDealerId: "d-konya", serviceCenter: false, assignedAt: at.toISOString() });
      expect(ok.assigned).toEqual({ point: "d-konya", name: "Konya Servis", emails: ["konya-servis@ornek.com"] });
      const [row] = (await client.query("SELECT count(*)::int AS n FROM service_request_events WHERE request_id = $1", [ok.request.id])).rows;
      expect(row.n).toBe(2);
    });
  });

  it("garanti kaydı yoksa talepteki faturayla garanti kaydı açılır (Kontrol bekliyor); kaydı olan makinede açılmaz (K-143)", async () => {
    await withCatalog(async (db, client, catalog) => {
      const at = new Date();
      const invoice = { postalCode: "42000", invoiceNo: "A-1", invoiceDate: turkeyDateKey(at), sellerTaxNumber: "1234567890", invoiceFile: { dataUrl: "data:application/pdf;base64,JVBERi0xLjQKJSVFT0YK", name: "fatura.pdf" } };
      const files = diskStorage(tempDir("zenweld-talep-"));
      const first = await createServiceRequest(db, null, { ...request, warranty: invoice }, at, catalog, files);
      if (!first.ok) throw new Error(first.error);
      expect(first.warranty).toMatchObject({ serialNumber: "ZW-2026-500", ownerName: "Yetkili", email: "firma@ornek.com", proof: "invoice", check: "pending" });
      // Ilk talep kapandiktan sonra ayni makineye yeni talep (K-159): garanti kaydi zaten var.
      await client.query("UPDATE service_requests SET status = 'done' WHERE id = $1", [first.request.id]);
      const second = await createServiceRequest(db, null, { ...request, warranty: invoice }, at, catalog, files);
      expect(second.ok && second.warranty).toBeUndefined();
      expect((await client.query("SELECT count(*)::int AS n FROM warranties")).rows[0].n).toBe(1);
      const bad = await createServiceRequest(db, null, { ...request, serialNumber: "ZW-2026-501", warranty: { ...invoice, sellerTaxNumber: "12" } }, at, catalog, files);
      expect(bad.ok).toBe(false);
    });
  });

  it("talep yazılamazsa talepte yüklenen garanti faturası depodan silinir (kod incelemesi 5.13)", async () => {
    await withCatalog(async (db, client, catalog) => {
      const at = new Date();
      const invoice = { postalCode: "42000", invoiceNo: "A-1", invoiceDate: turkeyDateKey(at), sellerTaxNumber: "1234567890", invoiceFile: { dataUrl: "data:application/pdf;base64,JVBERi0xLjQKJSVFT0YK", name: "fatura.pdf" } };
      const root = tempDir("zenweld-talep-");
      const files = () => readdirSync(root, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).length;
      // Talebin yazilamadigi an (garanti kaydi ve fatura ondan once yazilir): gecici tetik.
      await client.query("SAVEPOINT talep");
      await client.query(`CREATE FUNCTION talep_bozuk() RETURNS trigger AS $$ BEGIN RAISE EXCEPTION 'deneme: talep yazılamadı'; END $$ LANGUAGE plpgsql`);
      await client.query("CREATE TRIGGER talep_bozuk BEFORE INSERT ON service_requests FOR EACH ROW EXECUTE FUNCTION talep_bozuk()");
      await expect(
        withFileRollback(diskStorage(root), (tracked) => createServiceRequest(db, null, { ...request, warranty: invoice }, at, catalog, tracked)),
      ).rejects.toThrow(/service_requests/);
      await client.query("ROLLBACK TO SAVEPOINT talep");
      expect(files()).toBe(0);
    });
  });

  it("sitede satılan makinede talepteki garanti kaydı siparişteki e-postayla açılır; uyuşmazsa talep de kaydedilmez (K-152)", async () => {
    await withCatalog(async (db, client, catalog) => {
      const at = new Date();
      await client.query(
        `INSERT INTO orders (id, code, status, customer_name, email, phone, shipping_address, invoice,
                             subtotal, vat, shipping, total, payment_method, terms_accepted_at, created_at, updated_at)
         VALUES ('o1', 'SIP-2026-00098', 'delivered', 'Ad Soyad', 'siparis@ornek.com', '0555', '{}', '{}', 1000, 167, 0, 1000, 'transfer', $1, $1, $1)`,
        [at],
      );
      await client.query(
        "INSERT INTO machine_serials (id, serial_number, sap_item_code, product_id, sold_at, buyer_kind, order_code) VALUES ('ms1', 'ZW-2026-500', 'ZW-P1', 'p1', '2026-03-10', 'customer', 'SIP-2026-00098')",
      );
      const input = { ...request, categorySlug: "", productId: "", warranty: { postalCode: "42000" } };
      const bad = await createServiceRequest(db, null, input, at, catalog, null);
      expect(bad).toMatchObject({ ok: false, status: 400, error: expect.stringMatching(/^Bu makine sitemizden başka bir e-posta adresiyle/) });
      expect((await client.query("SELECT (SELECT count(*) FROM warranties)::int AS w, (SELECT count(*) FROM service_requests)::int AS r")).rows[0]).toEqual({ w: 0, r: 0 });
      const ok = await createServiceRequest(db, null, { ...input, email: "Siparis@Ornek.com" }, at, catalog, null);
      expect(ok.ok && ok.warranty).toMatchObject({ email: "siparis@ornek.com", proof: "sap", check: "approved" });
    });
  });

  it("aynı makinede açık talep varken yeni talep açılmaz (409), garanti kaydı da açılmaz; talep kapanınca açılır (K-159)", async () => {
    await withCatalog(async (db, client, catalog) => {
      const at = new Date();
      const first = await createServiceRequest(db, null, request, at, catalog);
      if (!first.ok) throw new Error(first.error);
      const invoice = { postalCode: "42000", invoiceNo: "A-1", invoiceDate: turkeyDateKey(at), sellerTaxNumber: "1234567890", invoiceFile: { dataUrl: "data:application/pdf;base64,JVBERi0xLjQKJSVFT0YK", name: "fatura.pdf" } };
      const files = diskStorage(tempDir("zenweld-acik-"));
      // Seri numarasinin yazilisi farkli olsa da ayni makine.
      const again = await createServiceRequest(db, null, { ...request, serialNumber: "ZW-2026-500", warranty: invoice }, at, catalog, files);
      // Aradaki bosluk da onemsiz (K-178).
      expect(await createServiceRequest(db, null, { ...request, serialNumber: "zw-2026- 500" }, at, catalog)).toMatchObject({ ok: false, status: 409 });
      expect(again).toMatchObject({ ok: false, status: 409, error: expect.stringMatching(/^Bu makine için açık bir servis talebi var/) });
      expect((await client.query("SELECT (SELECT count(*) FROM warranties)::int AS w, (SELECT count(*) FROM service_requests)::int AS r")).rows[0]).toEqual({ w: 0, r: 1 });
      // Ucret onayi bekleyen talep de aciktir.
      await client.query("UPDATE service_requests SET status = 'price-pending' WHERE id = $1", [first.request.id]);
      expect((await createServiceRequest(db, null, request, at, catalog)).ok).toBe(false);
      await client.query("UPDATE service_requests SET status = 'cancelled' WHERE id = $1", [first.request.id]);
      const next = await createServiceRequest(db, null, request, at, catalog);
      expect(next.ok && next.request.serialNumber).toBe("ZW-2026-500");
    });
  });

  it("il 81 illik listeden: yazılan il listedeki yazımıyla saklanır, listede olmayan kabul edilmez (K-117)", async () => {
    await withCatalog(async (db, _client, catalog) => {
      const at = new Date();
      const ok = await createServiceRequest(db, null, { ...request, city: "KONYA" }, at, catalog);
      expect(ok.ok && ok.request.city).toBe("Konya");
      const bad = await createServiceRequest(db, null, { ...request, city: "Ostim" }, at, catalog);
      expect(bad).toEqual({ ok: false, status: 400, error: "İli listeden seçin." });
    });
  });

  it("Hesabım › Servis Taleplerim: yalnızca üyenin talepleri; iç not ve servis üstlenmeden servis bilgisi gelmez (K-134)", async () => {
    await withCatalog(async (db, client, catalog) => {
      await servicePoint(client);
      await user(client, "u-servis", "servis-uye@ornek.com");
      const at = new Date();
      const member = { id: "u-servis", role: "individual" as const, email: "servis-uye@ornek.com", firstName: "Ad", lastName: "Soyad", phone: "05550000000" };
      const mine = await createServiceRequest(db, member, request, at, catalog);
      await createServiceRequest(db, null, { ...request, serialNumber: "ZW-2026-599" }, at, catalog);
      if (!mine.ok) throw new Error(mine.error);
      await client.query("UPDATE service_requests SET admin_note = 'İç not' WHERE id = $1", [mine.request.id]);
      const list = await memberServiceRequests(db, "u-servis");
      expect(list.map((r) => r.id)).toEqual([mine.request.id]);
      for (const key of ["adminNote", "serviceDealerId", "email", "events", "service"]) expect(list[0]).not.toHaveProperty(key);
      expect(list[0]).toMatchObject({ code: mine.request.code, status: "assigned", city: "Konya", serialNumber: "ZW-2026-500" });
      // Servis bilgisi durumla degil, servisin ustlenmesiyle gelir (K-134): "üstlendi" olayi.
      await client.query("UPDATE service_requests SET status = 'accepted' WHERE id = $1", [mine.request.id]);
      await client.query("INSERT INTO service_request_events (request_id, at, actor, action, status, point) VALUES ($1, $2, 'Konya Servis · Usta', 'accepted', 'accepted', 'd-konya')", [
        mine.request.id,
        new Date(at.getTime() + 60_000),
      ]);
      expect((await memberServiceRequests(db, "u-servis"))[0].service).toMatchObject({ name: "Konya Servis", phone: "0332" });
    });
  });
});

describe("Garanti", () => {
  const PDF = "data:application/pdf;base64,JVBERi0xLjQKJSVFT0YK";
  const warranty = {
    ownerName: "Ad Soyad",
    email: "A@Ornek.com",
    phone: "0555",
    city: "Konya",
    postalCode: "42000",
    address: "Adres",
    categorySlug: "mig",
    productId: "p1",
    serialNumber: " zw-2026-001 ",
    invoiceNo: "A-100",
    invoiceDate: "2026-03-01",
    sellerTaxNumber: "1234567890",
    invoiceFile: { dataUrl: PDF, name: "fatura.pdf" },
    // Eski formun alani: artik okunmaz; +1 yili musteri secemez (K-166).
    extended: true,
  };
  // 15.03 00:30 Turkiye = 14.03 21:30 UTC: kayit gunu 15.03.
  const at = new Date("2026-03-15T00:30:00+03:00");
  const storage = () => diskStorage(tempDir("zenweld-fatura-"));

  it("faturalı kayıt: dosya depoya fatura/… anahtarıyla yazılır; Kontrol bekliyor; müşteri +1 yıl isteyemez; aynı seri ikinci kez kaydedilmez", async () => {
    await withCatalog(async (db, client, catalog) => {
      const files = storage();
      const saved = await registerWarranty(db, warranty, at, catalog, files);
      if (!saved.ok) throw new Error(saved.error);
      expect(saved.warranty).toMatchObject({
        serialNumber: "ZW-2026-001",
        email: "a@ornek.com",
        proof: "invoice",
        check: "pending",
        invoiceNo: "A-100",
        purchaseDate: "2026-03-01",
        startsAt: "2026-03-15",
        expiresAt: "2028-03-15",
        extended: false,
        invoiceFile: { url: `/api/garanti/fatura/${saved.warranty.id}`, name: "fatura.pdf", size: 15 },
      });
      const [row] = (await client.query("SELECT invoice_file_key FROM warranties WHERE id = $1", [saved.warranty.id])).rows;
      expect(row.invoice_file_key).toMatch(/^fatura\/2026\/03\/[0-9a-f]{16}\.pdf$/);
      expect(new TextDecoder().decode((await files.get(row.invoice_file_key))!)).toBe("%PDF-1.4\n%%EOF\n");
      expect(await registerWarranty(db, { ...warranty, serialNumber: "ZW-2026-001" }, at, catalog, files)).toEqual({
        ok: false,
        status: 409,
        error: "Bu seri numarası daha önce kaydedilmiş.",
      });
      // Fatura numarasi 40 karakterden uzunsa kesilmez, reddedilir.
      expect(await registerWarranty(db, { ...warranty, serialNumber: "UZUN-1", invoiceNo: "A".repeat(41) }, at, catalog, files)).toMatchObject({
        ok: false,
        error: "Fatura numarası en fazla 40 karakter olabilir.",
      });
      // Aradaki bosluk da onemsiz (K-178): ayni makine ikinci kez kaydedilmez, sorgulamada bulunur.
      expect(await registerWarranty(db, { ...warranty, serialNumber: "zw-2026 -001" }, at, catalog, files)).toMatchObject({ ok: false, status: 409 });
      expect(await findWarranty(db, "ZW-2026 - 001")).toMatchObject({ serialNumber: "ZW-2026-001" });

      // Sorgulama: yalnizca karttaki bilgiler (Fatura Kontrol durumu dahil; K-142); buyuk/kucuk harf ve bosluk fark etmez.
      expect(await findWarranty(db, "  zw-2026-001")).toEqual({
        serialNumber: "ZW-2026-001",
        productId: "p1",
        ownerName: "Ad Soyad",
        registeredAt: at.toISOString(),
        expiresAt: "2028-03-15",
        extended: false,
        check: "pending",
        checkNote: undefined,
      });
      expect(await findWarranty(db, "YOK")).toBeNull();
      expect(await memberWarranties(db, "A@ORNEK.COM")).toHaveLength(1);
      // Uyenin listesinde kararin kendisi ve notu var; karari veren yonetici ve zamani yok (kod incelemesi 5.10).
      await client.query(
        "UPDATE warranties SET check_status = 'approved', check_note = 'Fatura uygun', checked_by = 'Yönetici Ad', checked_at = now() WHERE serial_number = 'ZW-2026-001'",
      );
      const [mine] = await memberWarranties(db, "a@ornek.com");
      expect(mine).toMatchObject({ check: "approved", checkNote: "Fatura uygun" });
      expect(mine).not.toHaveProperty("checkedBy");
      expect(mine).not.toHaveProperty("checkedAt");
    });
  });

  it("geç kayıt: fatura tarihinden 30 günden sonra garanti fatura tarihinden başlar, uzatma verilmez", async () => {
    await withCatalog(async (db, _client, catalog) => {
      const saved = await registerWarranty(db, { ...warranty, serialNumber: "GEC-1", invoiceDate: "2026-01-01" }, at, catalog, storage());
      expect(saved.ok && saved.warranty).toMatchObject({ startsAt: "2026-01-01", expiresAt: "2028-01-01", extended: false });
    });
  });

  it("Zenweld'in doğrudan sattığı makine: fatura istenmez, model satış kaydından; kayıt onaylı", async () => {
    await withCatalog(async (db, client, catalog) => {
      await client.query("INSERT INTO machine_serials (id, serial_number, sap_item_code, product_id, sold_at, buyer_kind) VALUES ('ms1', 'DOGRUDAN-1', 'ZW-P1', 'p1', '2026-03-10', 'customer')");
      const input = { ...warranty, serialNumber: "dogrudan-1", categorySlug: "", productId: "", invoiceNo: "", invoiceDate: "", sellerTaxNumber: "", invoiceFile: undefined };
      // Depo olmasa da alinir: fatura yoktur.
      const saved = await registerWarranty(db, input, at, catalog, null);
      expect(saved.ok && saved.warranty).toMatchObject({
        productId: "p1",
        categorySlug: "mig",
        proof: "sap",
        check: "approved",
        sellerTaxNumber: "",
        purchaseDate: "2026-03-10",
        startsAt: "2026-03-15",
        expiresAt: "2028-03-15",
        extended: false,
        invoiceFile: undefined,
      });
    });
  });

  it("Force serisi +1 yıl (K-166): Force bayisinin faturası ya da Zenweld'in doğrudan satışı, 30 gün içinde; başka satıcının faturasında yok", async () => {
    await withCatalog(async (db, client, catalog) => {
      // p1 Force serisi (Model Serisi filtresi); Ostim Force bayisi, Bornova degil.
      const force = { ...catalog, products: catalog.products.map((p) => (p.id === "p1" ? { ...p, filterValues: { "model-serisi": ["force"] } } : p)) };
      await client.query(
        `INSERT INTO dealers (id, name, city, district, address, phone, lat, lng, badges, working_hours, force_dealer, tax_number, updated_at)
         VALUES ('d1', 'Ostim', 'Ankara', 'Yenimahalle', 'Adres', '0555', 39.9, 32.7, '{yetkili-satici}', '09-18', true, '3900000031', $1),
                ('d2', 'Bornova', 'İzmir', 'Bornova', 'Adres', '0555', 38.4, 27.2, '{yetkili-satici}', '09-18', false, '3900000064', $1)`,
        [at],
      );
      const files = storage();
      const register = async (serialNumber: string, patch: Record<string, unknown>, catalogUsed = force) => {
        const saved = await registerWarranty(db, { ...warranty, serialNumber, ...patch }, at, catalogUsed, files);
        if (!saved.ok) throw new Error(saved.error);
        return [saved.warranty.extended, saved.warranty.expiresAt];
      };
      expect(await register("F-1", { sellerTaxNumber: "3900000031" })).toEqual([true, "2029-03-15"]);
      expect(await register("F-2", { sellerTaxNumber: "3900000064" })).toEqual([false, "2028-03-15"]);
      expect(await register("F-3", { sellerTaxNumber: "3900000031", invoiceDate: "2026-01-01" })).toEqual([false, "2028-01-01"]);
      // Force serisi olmayan makine Force bayisinden alinsa da almaz.
      expect(await register("F-4", { sellerTaxNumber: "3900000031" }, catalog)).toEqual([false, "2028-03-15"]);

      // Sitemizden alinan Force makinesi: fatura yok, +1 yil.
      await client.query(
        `INSERT INTO orders (id, code, status, customer_name, email, phone, shipping_address, invoice,
                             subtotal, vat, shipping, total, payment_method, terms_accepted_at, created_at, updated_at)
         VALUES ('o2', 'SIP-2026-00098', 'delivered', 'Ad Soyad', 'a@ornek.com', '0555', '{}', '{}', 1000, 167, 0, 1000, 'transfer', $1, $1, $1)`,
        [at],
      );
      await client.query(
        "INSERT INTO machine_serials (id, serial_number, sap_item_code, product_id, sold_at, buyer_kind, order_code) VALUES ('ms9', 'SITE-F', 'ZW-P1', 'p1', '2026-03-10', 'customer', 'SIP-2026-00098')",
      );
      const site = { categorySlug: "", productId: "", invoiceNo: "", invoiceDate: "", sellerTaxNumber: "", invoiceFile: undefined };
      expect(await register("SITE-F", site)).toEqual([true, "2029-03-15"]);
    });
  });

  it("sitede satılan makine: kaydı yalnızca siparişteki e-postayla açılır (K-152)", async () => {
    await withCatalog(async (db, client, catalog) => {
      await client.query(
        `INSERT INTO orders (id, code, status, customer_name, email, phone, shipping_address, invoice,
                             subtotal, vat, shipping, total, payment_method, terms_accepted_at, created_at, updated_at)
         VALUES ('o1', 'SIP-2026-00099', 'delivered', 'Ad Soyad', 'Siparis@Ornek.com', '0555', '{}', '{}', 1000, 167, 0, 1000, 'transfer', $1, $1, $1)`,
        [at],
      );
      await client.query(
        "INSERT INTO machine_serials (id, serial_number, sap_item_code, product_id, sold_at, buyer_kind, order_code) VALUES ('ms3', 'SITE-1', 'ZW-P1', 'p1', '2026-03-10', 'customer', 'SIP-2026-00099')",
      );
      const input = { ...warranty, serialNumber: "SITE-1", categorySlug: "", productId: "", invoiceNo: "", invoiceDate: "", sellerTaxNumber: "", invoiceFile: undefined };
      expect(await registerWarranty(db, input, at, catalog, null)).toEqual({
        ok: false,
        status: 400,
        error: "Bu makine sitemizden başka bir e-posta adresiyle satın alınmış. Garanti kaydını siparişte kullandığınız e-posta adresiyle yapın.",
      });
      expect((await client.query("SELECT count(*)::int AS n FROM warranties WHERE serial_number = 'SITE-1'")).rows[0].n).toBe(0);
      const saved = await registerWarranty(db, { ...input, email: "siparis@ornek.com" }, at, catalog, null);
      expect(saved.ok && saved.warranty).toMatchObject({ email: "siparis@ornek.com", proof: "sap", check: "approved" });
    });
  });

  it("eksik ya da yanlış bilgi; bayiye satılan makinede fatura zorunlu; depo yoksa faturalı kayıt alınmaz", async () => {
    await withCatalog(async (db, client, catalog) => {
      await client.query("INSERT INTO machine_serials (id, serial_number, sap_item_code, product_id, buyer_kind) VALUES ('ms2', 'BAYI-1', 'ZW-P1', 'p1', 'dealer')");
      const files = storage();
      const error = async (input: Record<string, unknown>, store: typeof files | null = files) => {
        const result = await registerWarranty(db, { ...warranty, serialNumber: "YENI-1", ...input }, at, catalog, store);
        return result.ok ? "kaydedildi" : `${result.status} ${result.error}`;
      };
      expect(await error({ postalCode: "420" })).toBe("400 Posta kodu 5 haneli olmalıdır.");
      expect(await error({ sellerTaxNumber: "123" })).toMatch(/^400 Satıcı VKN/);
      expect(await error({ address: "" })).toBe("400 Lütfen zorunlu alanları doldurun.");
      expect(await error({ invoiceNo: "" })).toBe("400 Fatura numarasını yazın.");
      expect(await error({ invoiceDate: "2026-03-16" })).toBe("400 Fatura tarihi bugünden sonra olamaz.");
      expect(await error({ serialNumber: "bayi-1", invoiceFile: undefined })).toBe("400 Faturanızın fotoğrafını ya da PDF'ini ekleyin.");
      expect(await error({ invoiceFile: { dataUrl: "data:text/plain;base64,bWVyaGFiYQ==", name: "x.txt" } })).toBe(
        "400 Fatura fotoğraf (JPG, PNG, WebP) ya da PDF olmalı.",
      );
      expect(await error({}, null)).toBe("503 Fatura şu anda yüklenemiyor. Lütfen daha sonra tekrar deneyin.");
      expect((await client.query("SELECT count(*)::int AS n FROM warranties")).rows[0].n).toBe(0);
    });
  });
});

describe("Ürün yorumu", () => {
  it("onay bekler; üyenin yorumu doğrulanmış alıcı; geçersiz puan ya da ürün kabul edilmez", async () => {
    await withCatalog(async (db, client, catalog) => {
      const at = new Date();
      const input = { productId: "p1", rating: 4, authorName: "Ad", body: "İyi", media: [] };
      const saved = await createReview(db, member, input, at, catalog, null);
      expect(saved.ok && saved.review).toMatchObject({ approved: false, featured: false, verifiedPurchase: true, rating: 4, userId: "u-a" });
      const guest = await createReview(db, null, input, at, catalog, null);
      expect(guest.ok && guest.review.verifiedPurchase).toBe(false);
      expect(await createReview(db, null, { ...input, rating: 6 }, at, catalog, null)).toMatchObject({ error: "Lütfen puan verin." });
      expect(await createReview(db, null, { ...input, productId: "yok" }, at, catalog, null)).toMatchObject({ status: 404 });
      expect((await client.query("SELECT count(*)::int AS n FROM reviews")).rows[0].n).toBe(2);
    });
  });

  it("fotoğraf ve video dosya deposuna yazılır, kayıtta adresleri kalır; tür içerikten, boyut ve toplam denetlenir; depo yoksa yorumun yazısı kaydedilir (K-128)", async () => {
    await withCatalog(async (db, client, catalog) => {
      const at = new Date("2026-11-24T10:00:00Z");
      const storage = diskStorage(tempDir("zenweld-yorum-"));
      const photo = await readFile(new URL("../../apps/zenweld-web/public/images/news/istanbul-hirdavat-fuari-2026.webp", import.meta.url));
      // Gercek kisa video (sunucu videoyu ffmpeg ile yeniden paketler, kod incelemesi 5.5).
      const realVideo = locatedVideo();
      // MP4 kabugu: "ftyp" 4. bayttan sonra (boyut denetimleri icin).
      const video = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from("ftypisom"), Buffer.alloc(64)]);
      const dataUrl = (mime: string, bytes: Buffer) => `data:${mime};base64,${bytes.toString("base64")}`;
      const input = { productId: "p1", rating: 5, authorName: "Ad", body: "Çok iyi" };
      const media = [
        { kind: "image", url: dataUrl("image/webp", photo) },
        { kind: "video", url: dataUrl("video/quicktime", realVideo) },
      ];

      const saved = await createReview(db, null, { ...input, media }, at, catalog, storage);
      expect(saved.ok).toBe(true);
      const stored = saved.ok ? saved.review.media : [];
      expect(stored.map((m) => m.kind)).toEqual(["image", "video"]);
      expect(stored[0].url).toMatch(/^\/dosya\/yorum\/2026\/11\/[0-9a-f]{16}\.webp$/);
      expect(stored[1].url).toMatch(/^\/dosya\/yorum\/2026\/11\/[0-9a-f]{16}\.mov$/);
      // Depoya temizlenmis hali yazilir: fotograf ayni bicimde, video konumsuz.
      const storedPhoto = Buffer.from((await storage.get(uploadKeyOf(stored[0].url)!))!);
      expect((await sharp(storedPhoto).metadata()).format).toBe("webp");
      expect(videoTags(Buffer.from((await storage.get(uploadKeyOf(stored[1].url)!))!))).not.toHaveProperty("location");
      const row = await client.query("SELECT media FROM reviews WHERE id = $1", [saved.ok && saved.review.id]);
      expect(row.rows[0].media).toEqual(stored);

      const fails = async (list: unknown[]) => createReview(db, null, { ...input, media: list }, at, catalog, storage);
      // Turu iceriginden: fotograf diye gonderilen video kabul edilmez.
      expect(await fails([{ kind: "image", url: dataUrl("image/jpeg", video) }])).toMatchObject({ status: 400, error: "Fotoğraf JPG, PNG, WebP, GIF ya da AVIF olmalı." });
      // Baska siteden adres ya da bozuk dosya kabul edilmez.
      expect(await fails([{ kind: "image", url: "https://baska.site/x.jpg" }])).toMatchObject({ status: 400 });
      // Video en fazla 10 MB; toplam en fazla 30 MB; en fazla 10 dosya.
      const big = Buffer.concat([video, Buffer.alloc(10 * 1024 * 1024)]);
      expect(await fails([{ kind: "video", url: dataUrl("video/mp4", big) }])).toMatchObject({ status: 400, error: "Video en fazla 10 MB olabilir." });
      const eight = { kind: "video", url: dataUrl("video/mp4", Buffer.concat([video, Buffer.alloc(8 * 1024 * 1024)])) };
      expect(await fails([eight, eight, eight, eight])).toMatchObject({ status: 400, error: "Dosyalar toplamda en fazla 30 MB olabilir." });
      expect(await fails(Array(11).fill(media[0]))).toMatchObject({ status: 400 });
      expect((await client.query("SELECT count(*)::int AS n FROM reviews")).rows[0].n).toBe(1);

      // Depo yoksa (bilgisayardaki deneme) dosyalar alinmaz, yorum kaydedilir.
      const withoutStorage = await createReview(db, null, { ...input, media }, at, catalog, null);
      expect(withoutStorage.ok && withoutStorage.review.media).toEqual([]);
    });
  });

  it("yorum yazılamazsa o sırada depoya yazılan fotoğraf ve videolar silinir; depoda sahipsiz dosya kalmaz", async () => {
    await withCatalog(async (db, client, catalog) => {
      const at = new Date("2026-11-24T10:00:00Z");
      const root = tempDir("zenweld-yorum-");
      const storage = diskStorage(root);
      const files = () => readdirSync(root, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).length;
      const photo = await readFile(new URL("../../apps/zenweld-web/public/images/news/istanbul-hirdavat-fuari-2026.webp", import.meta.url));
      const input = {
        productId: "p1",
        rating: 5,
        authorName: "Ad",
        body: "Fotoğraflı",
        media: [{ kind: "image", url: `data:image/webp;base64,${photo.toString("base64")}` }],
      };
      // Kaydin yazilamadigi an (ornegin veritabani o sirada yanit vermedi): gecici tetik.
      await client.query("SAVEPOINT yorum");
      await client.query(`CREATE FUNCTION yorum_bozuk() RETURNS trigger AS $$ BEGIN RAISE EXCEPTION 'deneme: yorum yazılamadı'; END $$ LANGUAGE plpgsql`);
      await client.query("CREATE TRIGGER yorum_bozuk BEFORE INSERT ON reviews FOR EACH ROW EXECUTE FUNCTION yorum_bozuk()");
      await expect(withFileRollback(storage, (tracked) => createReview(db, null, input, at, catalog, tracked))).rejects.toThrow(/reviews/);
      await client.query("ROLLBACK TO SAVEPOINT yorum");
      expect(files()).toBe(0);

      // Kayit yazilinca dosya kalir.
      const saved = await withFileRollback(storage, (tracked) => createReview(db, null, input, at, catalog, tracked));
      expect(saved.ok).toBe(true);
      expect(files()).toBe(1);
    });
  });

  it("yorum dosyalarından konum ve cihaz bilgisi silinir; fotoğraf en fazla 2000 piksel; ffmpeg yoksa video alınmaz (kod incelemesi 5.5)", async () => {
    await withCatalog(async (db, _client, catalog) => {
      const at = new Date("2026-11-24T10:00:00Z");
      const storage = diskStorage(tempDir("zenweld-yorum-"));
      const dataUrl = (mime: string, bytes: Buffer) => `data:${mime};base64,${bytes.toString("base64")}`;
      // Telefonun yazdigi gibi: cihaz ve GPS bilgili, buyuk fotograf.
      const gpsPhoto = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#c00" } })
        .withExif({ IFD0: { Make: "TelefonMarka", Model: "X1" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "41/1 0/1 30/1", GPSLongitudeRef: "E", GPSLongitude: "28/1 58/1 42/1" } })
        .jpeg()
        .toBuffer();
      expect((await sharp(gpsPhoto).metadata()).exif?.toString("latin1")).toContain("TelefonMarka");
      const located = locatedVideo();
      expect(videoTags(located)).toMatchObject({ location: "+41.0082+028.9784/" });

      const saved = await createReview(
        db,
        null,
        {
          productId: "p1",
          rating: 5,
          authorName: "Ad",
          body: "Konumlu",
          media: [
            { kind: "image", url: dataUrl("image/jpeg", gpsPhoto) },
            { kind: "video", url: dataUrl("video/quicktime", located) },
          ],
        },
        at,
        catalog,
        storage,
      );
      expect(saved).toMatchObject({ ok: true, videoDropped: false });
      const stored = saved.ok ? saved.review.media : [];
      const photo = Buffer.from((await storage.get(uploadKeyOf(stored[0].url)!))!);
      const info = await sharp(photo).metadata();
      expect([info.format, info.exif, Math.max(info.width ?? 0, info.height ?? 0)]).toEqual(["jpeg", undefined, REVIEW_IMAGE_MAX_EDGE]);
      expect(photo.toString("latin1")).not.toContain("TelefonMarka");
      const tags = videoTags(Buffer.from((await storage.get(uploadKeyOf(stored[1].url)!))!));
      expect(tags).not.toHaveProperty("location");
      expect(tags).not.toHaveProperty("title");

      // Sunucuda ffmpeg yoksa video alinmaz (ilk hali depoya yazilmaz).
      expect(await cleanReviewVideo(located, "mov", "/olmayan/ffmpeg")).toBeNull();
      // Islenemeyen (bozuk) video: yorum ve fotografi kaydedilir, video alinmaz; musteriye "video alinamadi" denir.
      const partly = await createReview(
        db,
        null,
        {
          productId: "p1",
          rating: 4,
          authorName: "Ad",
          body: "Bozuk videolu",
          media: [
            { kind: "image", url: dataUrl("image/jpeg", gpsPhoto) },
            { kind: "video", url: dataUrl("video/quicktime", located.subarray(0, 400)) },
          ],
        },
        at,
        catalog,
        storage,
      );
      expect(partly).toMatchObject({ ok: true, videoDropped: true });
      expect(partly.ok && partly.review.media.map((m) => m.kind)).toEqual(["image"]);
      // Yeniden paketleme ust bilgiyi atar, kodlamaz.
      expect(reviewVideoArgs("g.mov", "c.mov", "mov").join(" ")).toContain("-c copy -map_metadata -1 -map_chapters -1 -sn -dn");
    });
  });
});

describe("E-postaya giden formlar ve e-posta kaydı", () => {
  it("bayilik, iletişim ve ürün sorusu kendi tablolarına yazılır; e-posta kaydı tutulur", async () => {
    await withCatalog(async (db, client) => {
      const at = new Date();
      await saveDealerApplication(
        db,
        member,
        { company: "Firma", taxOffice: "Konya / 1", years: "3-5", hasShowroom: "evet", hasService: "", email: "f@ornek.com" },
        at,
      );
      const [application] = (await client.query("SELECT company_name, years_in_sector, has_showroom, has_service, user_id FROM dealer_applications")).rows;
      expect(application).toEqual({ company_name: "Firma", years_in_sector: "3-5", has_showroom: true, has_service: null, user_id: "u-a" });

      await saveSupportMessage(db, null, { type: "urun-destek", email: "z@ornek.com", message: "Soru", productSku: "ZW-P1" }, at);
      await saveSupportMessage(db, null, { type: "iletisim", name: "Z", email: "z@ornek.com", subject: "Konu", message: "Merhaba", pageUrl: "/iletisim" }, at);
      expect((await client.query("SELECT type, product_id FROM support_messages ORDER BY type")).rows).toEqual([
        { type: "iletisim", product_id: null },
        { type: "urun-destek", product_id: "p1" },
      ]);

      await logEmail(db, { type: "sifre-sifirlama", recipients: ["a@ornek.com"], subject: "Zenweld şifre sıfırlama", status: "skipped" });
      await logEmail(db, {
        type: "teklif",
        sourcePath: "/teklif-al",
        entityType: "quotes",
        entityId: "q-1",
        recipients: ["info@zenweld.com"],
        subject: "Yeni teklif talebi",
        status: "sent",
        providerMessageId: "re_1",
      });
      expect((await client.query("SELECT type, status FROM email_log ORDER BY id")).rows).toEqual([
        { type: "sifre-sifirlama", status: "skipped" },
        { type: "teklif", status: "sent" },
      ]);
      // Bilinmeyen tur kabul edilmez.
      await expectFailure(client, "INSERT INTO email_log (type, recipients, subject, status) VALUES ('uydurma', '{a}', 'x', 'sent')");
    });
  });
});
