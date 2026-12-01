import type { NextRequest } from "next/server";
import { readServiceSession } from "@zenweld/auth/server";
import { warrantyInvoiceFile } from "@zenweld/db";
import { fileExtension, MIME_TYPES } from "@zenweld/data";
import { panelAdmin } from "@/lib/server/admin";
import { database, usesDatabase } from "@/lib/server/db";
import { fileStorage } from "@/lib/server/files";
import { siteMember } from "@/lib/server/member";
import { SERVICE_SESSION_COOKIE } from "@/lib/server/session-cookie";

/**
 * GARANTI KAYDININ FATURASI (veritabani modu; KARARLAR K-133)
 *
 *   GET /api/garanti/fatura/<garanti kaydinin kimligi>
 *
 * Fatura herkese acik /dosya adresinden sunulmaz. Yalnizca su kisiler acar:
 * panel yoneticisi, teknik servis hesaplari (merkez ve yetkili servisler)
 * ve kaydin sahibi uye (kayittaki e-postayla girmis). Yetkisi olmayana,
 * dosyasi olmayan kayitta ve demo modunda "bulunamadi" (404) doner; kaydin
 * var olup olmadigi soylenmez. Tarayici ve ara bellekler saklamaz.
 */

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

const notFound = () => new Response("Fatura bulunamadı.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });

async function allowed(request: NextRequest, ownerEmail: string): Promise<boolean> {
  if (await panelAdmin(request)) return true;
  if (await readServiceSession(database(), request.cookies.get(SERVICE_SESSION_COOKIE)?.value)) return true;
  const member = await siteMember(request);
  return Boolean(member && member.email.trim().toLowerCase() === ownerEmail);
}

export async function GET(request: NextRequest, context: Context) {
  if (!usesDatabase()) return notFound();
  const storage = fileStorage();
  const invoice = await warrantyInvoiceFile(database(), (await context.params).id);
  if (!storage || !invoice || !(await allowed(request, invoice.email))) return notFound();
  const file = await storage.read(invoice.key);
  if (!file) return notFound();
  const ext = fileExtension(invoice.key);
  return new Response(file.stream, {
    headers: {
      "content-type": MIME_TYPES[ext],
      "content-length": String(file.size),
      "cache-control": "private, no-store",
      "content-disposition": `inline; filename="fatura.${ext}"`,
      "x-content-type-options": "nosniff",
    },
  });
}
