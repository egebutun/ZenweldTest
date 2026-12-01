import { PageData } from "@/components/common/PageData";
import { ServiceRequestView } from "@/components/service/ServiceDesk";
import { usesDatabase } from "@/lib/server/db";
import { servicePanelData } from "../data";

/** Teknik servis paneli › Talep: ayrinti ve islemler (3. asama; KARARLAR K-134). */
export default async function ServiceRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!usesDatabase()) return <ServiceRequestView id={id} />;
  const data = await servicePanelData();
  if (!data) return null;
  return (
    <PageData data={{ serviceRequests: data.serviceRequests, warranties: data.warranties, spareParts: data.spareParts, schematics: data.schematics, servicePrices: data.servicePrices }}>
      <ServiceRequestView id={id} points={data.points} />
    </PageData>
  );
}
