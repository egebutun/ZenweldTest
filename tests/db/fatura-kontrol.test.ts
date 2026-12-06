import { afterAll, describe, expect, it } from "vitest";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { PoolClient } from "pg";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { INVOICE_DECISION_ERRORS } from "@zenweld/data";
import { diskStorage, withFileRollback } from "../../packages/db/src/file-storage";
import {
  decideInvoiceCheck,
  findWarranty,
  readCatalog,
  readInvoiceChecks,
  readWarrantiesPage,
  registerWarranty,
  submitWarrantyInvoice,
  type FormCatalog,
} from "../../packages/db/src";
import * as schema from "../../packages/db/src/schema";
import { category, closePool, group, inTransaction, product } from "./ortak";

/*
 * FATURA KONTROL SUNUCUDA (adim 2.3; packages/db/src/invoice-check.ts,
 * forms.ts › submitWarrantyInvoice; KARARLAR K-142). Her test kendi
 * isleminde calisir ve sonunda geri alinir.
 */

afterAll(closePool);

type Db = NodePgDatabase<typeof schema>;

const PDF = "data:application/pdf;base64,JVBERi0xLjQKJSVFT0YK";
const actor = { id: "u-yonetici", name: "Ege" };
const at = new Date("2026-11-20T10:00:00+03:00");

async function withWarranty(run: (db: Db, client: PoolClient, ctx: { catalog: FormCatalog; id: string; files: ReturnType<typeof diskStorage> }) => Promise<void>) {
  await inTransaction(async (client) => {
    await group(client);
    await category(client, "c1", "g1", "mig");
    await product(client, "p1", "ZW-P1");
    // Makine SAP'ta bayiye satilmis (VKN 3900000015).
    await client.query(
      `INSERT INTO machine_serials (id, serial_number, sap_item_code, product_id, sold_at, buyer_name, buyer_tax_number, buyer_kind, created_at, updated_at)
       VALUES ('ms-k', 'ZW-KONTROL-1', 'ZW-P1', 'p1', '2026-11-01', 'Başak Hırdavat', '3900000015', 'dealer', now(), now())`,
    );
    const db = drizzle(client, { schema });
    const catalog = await readCatalog(db);
    const files = diskStorage(mkdtempSync(join(tmpdir(), "zenweld-kontrol-")));
    const saved = await registerWarranty(
      db,
      {
        ownerName: "Ali Veli",
        email: "Ali@Ornek.com",
        phone: "0555",
        city: "Konya",
        postalCode: "42000",
        address: "Adres",
        categorySlug: "mig",
        productId: "p1",
        serialNumber: "zw-kontrol-1",
        invoiceNo: "BH-147",
        invoiceDate: "2026-11-14",
        sellerTaxNumber: "4800000777",
        invoiceFile: { dataUrl: PDF, name: "fatura.pdf" },
      },
      at,
      catalog,
      files,
    );
    if (!saved.ok) throw new Error(saved.error);
    await run(db, client, { catalog, id: saved.warranty.id, files });
  });
}

const stamp = async (client: PoolClient, id: string) =>
  ((await client.query("SELECT updated_at FROM warranties WHERE id = $1", [id])).rows[0].updated_at as Date).toISOString();

describe("Fatura Kontrol", () => {
  it("veri: yalnızca faturalı kayıtlar (son değişiklik anıyla) ve makinelerinin satış kayıtları", async () => {
    await withWarranty(async (db, client, { id }) => {
      await client.query(
        `INSERT INTO warranties (id, serial_number, owner_name, email, phone, city, postal_code, address, seller_tax_number, registered_at, expires_at, extended, proof, check_status)
         VALUES ('w-sap', 'ZW-SAP-1', 'B', 'b@ornek.com', '0', 'K', '42000', 'A', '', now(), '2028-01-01', false, 'sap', 'approved')`,
      );
      const data = await readInvoiceChecks(db);
      expect(data.warranties.map((w) => [w.id, w.check, Boolean(w.updatedAt)])).toEqual([[id, "pending", true]]);
      expect(data.serials.map((m) => [m.serialNumber, m.buyerTaxNumber])).toEqual([["ZW-KONTROL-1", "3900000015"]]);
      // Faturadaki VKN hicbir Force bayisinin degil.
      expect(data.forceSellers).toEqual([]);

      // Force bayisi saticilari: yalnizca listedeki faturalarda gecen VKN'ler; Force olmayan bayi gelmez (K-166).
      await client.query(
        `INSERT INTO dealers (id, name, city, district, address, phone, lat, lng, badges, working_hours, force_dealer, tax_number, updated_at)
         VALUES ('d-f', 'Force Satıcı', 'Ankara', 'Yenimahalle', 'Adres', '0555', 39.9, 32.7, '{yetkili-satici}', '09-18', true, '4800000777', now()),
                ('d-g', 'Başka Force', 'Konya', 'Selçuklu', 'Adres', '0555', 37.9, 32.5, '{yetkili-satici}', '09-18', true, '3900000099', now()),
                ('d-h', 'Force Değil', 'İzmir', 'Bornova', 'Adres', '0555', 38.4, 27.2, '{yetkili-satici}', '09-18', false, '4800000078', now())`,
      );
      expect((await readInvoiceChecks(db)).forceSellers).toEqual([{ name: "Force Satıcı", taxNumber: "4800000777" }]);
    });
  });

  it("karar: not zorunlu (ret, yeni fatura); eski ekranla kaydedilmez; karar ve sahibi yazılır, işlem kaydına düşer", async () => {
    await withWarranty(async (db, client, { id }) => {
      const updatedAt = await stamp(client, id);
      expect(await decideInvoiceCheck(db, actor, "Yönetici · Ege", { id, updatedAt, decision: "reject", note: "" }, at)).toEqual({
        ok: false,
        status: 400,
        error: INVOICE_DECISION_ERRORS.rejectNote,
      });
      expect(await decideInvoiceCheck(db, actor, "Yönetici · Ege", { id, updatedAt: "2020-01-01T00:00:00.000Z", decision: "approve" }, at)).toMatchObject({
        ok: false,
        status: 409,
      });
      expect(await decideInvoiceCheck(db, actor, "Yönetici · Ege", { id, updatedAt, decision: "sil" }, at)).toMatchObject({ ok: false, status: 400 });
      const later = new Date("2026-11-21T09:00:00Z");
      const result = await decideInvoiceCheck(db, actor, "Yönetici · Ege", { id, updatedAt, decision: "request", note: " Fatura okunmuyor " }, later);
      expect(result).toEqual({ ok: true, updatedAt: later.toISOString() });
      const [row] = (await client.query("SELECT check_status, check_note, checked_by, checked_at FROM warranties WHERE id = $1", [id])).rows;
      expect([row.check_status, row.check_note, row.checked_by, row.checked_at.toISOString()]).toEqual([
        "invoice-requested",
        "Fatura okunmuyor",
        "Yönetici · Ege",
        later.toISOString(),
      ]);
      const [log] = (await client.query("SELECT actor_name, entity_type, changes FROM audit_log WHERE entity_id = $1", [id])).rows;
      expect(log).toMatchObject({ actor_name: "Ege", entity_type: "warranties", changes: { checkStatus: ["pending", "invoice-requested"] } });
    });
  });

  it("garanti sorgulama: kontrol durumu; not yalnızca ret ya da yeni fatura isteminde", async () => {
    await withWarranty(async (db, client, { id }) => {
      expect(await findWarranty(db, "ZW-KONTROL-1")).toMatchObject({ check: "pending", checkNote: undefined });
      await client.query("UPDATE warranties SET check_status = 'approved', check_note = 'iç not' WHERE id = $1", [id]);
      expect((await findWarranty(db, "ZW-KONTROL-1"))?.checkNote).toBeUndefined();
      await client.query("UPDATE warranties SET check_status = 'rejected', check_note = 'Fatura başka makineye ait' WHERE id = $1", [id]);
      expect(await findWarranty(db, "ZW-KONTROL-1")).toMatchObject({ check: "rejected", checkNote: "Fatura başka makineye ait" });
      const found = await findWarranty(db, "ZW-KONTROL-1");
      expect(Object.keys(found!)).not.toContain("email");
    });
  });

  it("reddedilen kaydın garantisi geçersiz: Garantiler'de 'geçerli' sayılmaz", async () => {
    await withWarranty(async (db, client, { id }) => {
      const valid = async () => (await readWarrantiesPage(db, { state: "valid", today: "2026-11-25", page: 1 })).total;
      expect(await valid()).toBe(1);
      await client.query("UPDATE warranties SET check_status = 'rejected' WHERE id = $1", [id]);
      expect(await valid()).toBe(0);
      expect((await readWarrantiesPage(db, { today: "2026-11-25", page: 1 })).valid).toBe(0);
    });
  });

  it("yeni fatura: seri no ve kayıttaki e-postayla; yalnızca istenmişse; dosya depoya, kayıt yeniden Kontrol bekliyor", async () => {
    await withWarranty(async (db, client, { id, catalog, files }) => {
      const invoice = {
        serialNumber: " zw-kontrol-1 ",
        email: "ali@ornek.com",
        invoiceNo: "BH-200",
        invoiceDate: "2026-11-15",
        sellerTaxNumber: "3900000015",
        invoiceFile: { dataUrl: PDF, name: "yeni.pdf" },
      };
      const later = new Date("2026-11-25T10:00:00+03:00");
      expect(await submitWarrantyInvoice(db, invoice, later, catalog, files)).toEqual({ ok: false, status: 409, error: "Bu kayıt için yeni fatura istenmemiş." });
      await client.query("UPDATE warranties SET check_status = 'invoice-requested', check_note = 'Okunmuyor', checked_by = 'Yönetici · Ege' WHERE id = $1", [id]);
      expect(await submitWarrantyInvoice(db, { ...invoice, email: "baska@ornek.com" }, later, catalog, files)).toMatchObject({ ok: false, status: 404 });
      expect(await submitWarrantyInvoice(db, { ...invoice, invoiceFile: undefined }, later, catalog, files)).toMatchObject({ ok: false, status: 400 });
      expect(await submitWarrantyInvoice(db, invoice, later, catalog, null)).toMatchObject({ ok: false, status: 503 });
      const [before] = (await client.query("SELECT invoice_file_key FROM warranties WHERE id = $1", [id])).rows;
      const sent = await submitWarrantyInvoice(db, invoice, later, catalog, files);
      if (!sent.ok) throw new Error(sent.error);
      expect(sent.warranty).toMatchObject({ check: "pending", invoiceNo: "BH-200", sellerTaxNumber: "3900000015", purchaseDate: "2026-11-15", checkNote: undefined, checkedBy: undefined });
      const [row] = (await client.query("SELECT invoice_file_key, invoice_file_name FROM warranties WHERE id = $1", [id])).rows;
      expect(row.invoice_file_key).not.toBe(before.invoice_file_key);
      expect(row.invoice_file_name).toBe("yeni.pdf");
      expect(await files.get(row.invoice_file_key)).not.toBeNull();
    });
  });

  it("işlem geri alınırsa o sırada yüklenen fatura depodan silinir; başarılı işlemde kalır (kod incelemesi 5.13)", async () => {
    await withWarranty(async (db, client, { id, catalog, files }) => {
      const request = () => client.query("UPDATE warranties SET check_status = 'invoice-requested', check_note = 'Okunmuyor' WHERE id = $1", [id]);
      const fileKey = async () => (await client.query("SELECT invoice_file_key FROM warranties WHERE id = $1", [id])).rows[0].invoice_file_key as string;
      const invoice = {
        serialNumber: "ZW-KONTROL-1",
        email: "ali@ornek.com",
        invoiceNo: "BH-201",
        invoiceDate: "2026-11-15",
        sellerTaxNumber: "3900000015",
        invoiceFile: { dataUrl: PDF, name: "yeni.pdf" },
      };
      const later = new Date("2026-11-25T10:00:00+03:00");
      await request();
      let rolledBack = "";
      await expect(
        withFileRollback(files, async (tracked) => {
          const sent = await submitWarrantyInvoice(db, invoice, later, catalog, tracked);
          if (!sent.ok) throw new Error(sent.error);
          rolledBack = await fileKey();
          expect(await files.get(rolledBack)).not.toBeNull();
          // Islem burada geri alinsaydi (ornegin kayit yazilamadi):
          throw new Error("işlem geri alındı");
        }),
      ).rejects.toThrow("işlem geri alındı");
      expect(await files.get(rolledBack)).toBeNull();

      await request();
      const sent = await withFileRollback(files, (tracked) => submitWarrantyInvoice(db, invoice, later, catalog, tracked));
      expect(sent.ok).toBe(true);
      expect(await files.get(await fileKey())).not.toBeNull();
    });
  });
});
