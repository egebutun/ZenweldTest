import { cookies } from "next/headers";
import { readServiceSession } from "@zenweld/auth/server";
import { readInvoiceChecks } from "@zenweld/db";
import { PageData } from "@/components/common/PageData";
import { getDatabaseCatalog } from "@/lib/server/catalog";
import { database, usesDatabase } from "@/lib/server/db";
import { SERVICE_SESSION_COOKIE } from "@/lib/server/session-cookie";
import { ServiceInvoiceCheck } from "./ServiceInvoiceCheck";

/**
 * Teknik servis paneli › Fatura Kontrol: yalnizca merkez servis (adim 2.3;
 * KARARLAR K-133). Veritabani modunda veri yalnizca merkez servis
 * oturumuna gonderilir.
 */
export default async function ServiceInvoiceCheckPage() {
  if (!usesDatabase()) return <ServiceInvoiceCheck />;
  const session = await readServiceSession(database(), (await cookies()).get(SERVICE_SESSION_COOKIE)?.value);
  if (session?.account.kind !== "center") return <ServiceInvoiceCheck />;
  const [{ warranties, serials, openSerials, forceSellers }, catalog] = await Promise.all([readInvoiceChecks(database()), getDatabaseCatalog()]);
  return (
    <PageData data={{ products: catalog?.products ?? [], warranties, machineSerials: serials }}>
      <ServiceInvoiceCheck openSerials={openSerials} forceSellers={forceSellers} />
    </PageData>
  );
}
