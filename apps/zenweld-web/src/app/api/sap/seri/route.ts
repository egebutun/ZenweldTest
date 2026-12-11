import { NextResponse } from "next/server";
import { serialSourceFromEnv, syncMachineSerials } from "@zenweld/db";
import { checkBearer, secretFromEnv } from "@/lib/server/bearer";
import { database, usesDatabase } from "@/lib/server/db";

/**
 * SAP SERI NUMARASI OKUMA UCU (KARARLAR K-132; docs/SUNUCU.md › 3 ›
 * Zamanlanmis isler)
 *
 * Sunucunun zamanlayicisi saatte bir POST ile cagirir; npm run
 * sap:seri elle cagirir. Yalnizca sunucudaki gizli anahtarla (CRON_SECRET)
 * calisir; tanimli degilse ya da 32 karakterden kisaysa uc kapalidir
 * (lib/server/bearer.ts). Okuma kurallari: packages/db/src/serials.ts. Seri numaralari sitede gosterilmedigi icin
 * sayfalar yenilenmez.
 */

export const runtime = "nodejs";

export async function POST(request: Request) {
  const allowed = checkBearer(secretFromEnv("CRON_SECRET"), request.headers.get("authorization"));
  if (!allowed.ok) return NextResponse.json({ ok: false, error: allowed.error }, { status: allowed.status });
  if (!usesDatabase()) return NextResponse.json({ ok: false, error: "veritabani-modu-kapali" }, { status: 409 });
  const source = serialSourceFromEnv();
  if (!source) return NextResponse.json({ ok: false, error: "kaynak-tanimli-degil" }, { status: 503 });

  const result = await syncMachineSerials(database(), source);
  if (result.status === "failed") {
    return NextResponse.json({ ok: false, okuma: result.runId, error: result.error }, { status: 502 });
  }
  return NextResponse.json({ ok: true, okuma: result.runId, satir: result.rowsRead, eklenen: result.added, guncellenen: result.updated });
}
