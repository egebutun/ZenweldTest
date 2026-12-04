import { PageData } from "@/components/common/PageData";
import { ServiceWalkInForm } from "@/components/service/ServiceDesk";
import { isServiceableProduct } from "@zenweld/data";
import { getDatabaseCatalog } from "@/lib/server/catalog";
import { usesDatabase } from "@/lib/server/db";

/** Teknik servis paneli › Elden gelen makine icin kayit (3. asama; KARARLAR K-134). */
export default async function ServiceWalkInPage() {
  if (!usesDatabase()) return <ServiceWalkInForm />;
  const catalog = await getDatabaseCatalog();
  return (
    // Yalnizca secilebilen makineler: yayindakiler ve satistan kalkmislar (K-169).
    <PageData data={{ products: catalog?.products.filter(isServiceableProduct) ?? [], categories: catalog?.categories ?? [] }}>
      <ServiceWalkInForm />
    </PageData>
  );
}
