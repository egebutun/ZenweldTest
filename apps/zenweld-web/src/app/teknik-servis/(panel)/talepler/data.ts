import { cookies } from "next/headers";
import { readServiceSession } from "@zenweld/auth/server";
import { readServicePanel, type ServicePanelData } from "@zenweld/db";
import { database } from "@/lib/server/db";
import { SERVICE_SESSION_COOKIE } from "@/lib/server/session-cookie";

/**
 * Teknik servis panelinin talepleri (veritabani modu): oturumdaki servise
 * gorunenler (yetkili serviste kendisine atanmis, merkez serviste hepsi),
 * musterinin iletisim bilgileri yalnizca ustlendigi talepte (K-134).
 * Oturum yoksa null (cerceve zaten giris ekranina yonlendirir).
 */
export async function servicePanelData(): Promise<ServicePanelData | null> {
  const session = await readServiceSession(database(), (await cookies()).get(SERVICE_SESSION_COOKIE)?.value);
  return session ? readServicePanel(database(), session.account) : null;
}
