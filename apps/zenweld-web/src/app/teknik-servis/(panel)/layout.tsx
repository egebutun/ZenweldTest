import { cookies } from "next/headers";
import { readServiceSession } from "@zenweld/auth/server";
import { ServiceLoginRedirect, ServiceShell } from "@/components/service/ServiceShell";
import { database, usesDatabase } from "@/lib/server/db";
import { SERVICE_SESSION_COOKIE } from "@/lib/server/session-cookie";

/**
 * Giris ekranlari disindaki butun teknik servis sayfalari bu cercevenin
 * icinde.
 *
 * Veritabani modunda panel sunucuda korunur: gecerli servis oturumu yoksa
 * (hic yok, suresi dolmus, hesap askida ya da bayisi artik yetkili servis
 * degil) sayfa gonderilmez, giris ekranina yonlendirilir.
 */
export default async function ServicePanelLayout({ children }: { children: React.ReactNode }) {
  if (usesDatabase()) {
    const token = (await cookies()).get(SERVICE_SESSION_COOKIE)?.value;
    if (!(await readServiceSession(database(), token))) return <ServiceLoginRedirect />;
  }
  return <ServiceShell>{children}</ServiceShell>;
}
