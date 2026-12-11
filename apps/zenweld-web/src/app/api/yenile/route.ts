import { NextResponse } from "next/server";
import { secretFromEnv } from "@/lib/server/bearer";
import { refreshSite } from "@/lib/server/refresh";
import { parseRefreshRequest } from "@/lib/server/refresh-request";

/**
 * SITEYI YENILEME UCU (Asama 3.6)
 *
 * Veritabaninda yapilan degisiklikten sonra siteyi beklemeden yeniler:
 *   npm run site:yenile                 (butun turler)
 *   npm run site:yenile -- katalog      (yalnizca katalog)
 * Yalnizca sunucudaki gizli anahtarla (REVALIDATE_SECRET) calisir;
 * anahtar tanimli degilse ya da 32 karakterden kisaysa uc kapalidir.
 * Kurallar: lib/server/refresh-request.ts ve lib/server/bearer.ts.
 */

export const runtime = "nodejs";

export async function POST(request: Request) {
  const parsed = await parseRefreshRequest({
    secret: secretFromEnv("REVALIDATE_SECRET"),
    authorization: request.headers.get("authorization"),
    readBody: () => request.json().catch(() => undefined),
  });
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.status });
  return NextResponse.json({ ok: true, yenilenen: refreshSite(parsed.kinds) });
}
