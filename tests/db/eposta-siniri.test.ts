import { afterAll, describe, expect, it } from "vitest";
import { drizzle } from "drizzle-orm/node-postgres";
import { SERVICE_CONFIRMATION_SUBJECT, SERVICE_CONFIRMATIONS_PER_HOUR } from "@zenweld/data";
import { logEmail, sentMailsTo } from "../../packages/db/src";
import * as schema from "../../packages/db/src/schema";
import { closePool, inTransaction } from "./ortak";

/*
 * AYNI ADRESE GIDEN E-POSTA SAYISI (packages/db/src/mail-limits.ts;
 * KARARLAR K-171): servis talebi formu ayni adrese saatte en cok 3
 * "talebiniz alindi" gonderir; sayim e-posta kaydindan yapilir.
 */

afterAll(closePool);

describe("aynı adrese giden e-posta sayısı", () => {
  it("türe, adrese (harf duyarsız) ve süreye göre sayılır; gelen e-posta sayılmaz", async () => {
    await inTransaction(async (client) => {
      const db = drizzle(client, { schema });
      const now = new Date();
      const mail = (type: string, to: string, at: Date, subject = `${SERVICE_CONFIRMATION_SUBJECT} — SRV-2026-0001`) =>
        logEmail(db, { type, from: "info@zenweld.com", recipients: [to], subject, body: "x", status: "skipped" }, at);
      const email = `sinir-${Date.now()}@ornek.com`;
      const hourAgo = new Date(now.getTime() - 3_600_000);
      await mail("servis", email, new Date(now.getTime() - 60_000));
      await mail("servis", email.toUpperCase(), new Date(now.getTime() - 120_000));
      // Bir saatten eski, baska tur ve baska adres sayilmaz.
      await mail("servis", email, new Date(now.getTime() - 2 * 3_600_000));
      await mail("iletisim", email, new Date(now.getTime() - 60_000));
      await mail("servis", `baska-${email}`, new Date(now.getTime() - 60_000));
      // Ayni turde baska konu (panelden yazilan yanit) yalnizca konu suzgeci yokken sayilir.
      await mail("servis", email, new Date(now.getTime() - 60_000), "Re: talebiniz hakkında");
      expect(await sentMailsTo(db, "servis", ` ${email} `, hourAgo)).toBe(3);
      expect(await sentMailsTo(db, "servis", email, hourAgo, SERVICE_CONFIRMATION_SUBJECT)).toBe(2);
      expect(SERVICE_CONFIRMATIONS_PER_HOUR).toBe(3);
    });
  });
});
