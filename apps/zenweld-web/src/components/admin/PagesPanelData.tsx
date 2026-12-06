import type { ReactNode } from "react";
import { readPagesPanel } from "@zenweld/db";
import { PageData } from "@/components/common/PageData";
import { LoginRedirect } from "@/components/admin/LoginRedirect";
import { hasPanelSession } from "@/lib/server/admin";
import { database, usesDatabase } from "@/lib/server/db";

/**
 * PANEL › YASAL METINLER, BELGELER VE SAYFA SEO EKRANLARININ VERISI (sunucu bileseni)
 *
 * Veritabani modunda her acilista ve her kayittan sonra kayitlar son
 * degisiklik anlariyla veritabanindan okunur (KARARLAR K-99); demo modunda
 * ekran tarayicidaki veriyle calisir. products: Belgeler ekraninin urun
 * secimi icin urunler de verilir.
 */
export async function PagesPanelData({ products = false, children }: { products?: boolean; children: ReactNode }) {
  if (!usesDatabase()) return <>{children}</>;
  if (!(await hasPanelSession())) return <LoginRedirect />;
  return <PageData data={await readPagesPanel(database(), { products })}>{children}</PageData>;
}
