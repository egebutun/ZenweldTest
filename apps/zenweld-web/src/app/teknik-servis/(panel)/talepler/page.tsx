import { PageData } from "@/components/common/PageData";
import { ServiceRequestList } from "@/components/service/ServiceDesk";
import { usesDatabase } from "@/lib/server/db";
import { servicePanelData } from "./data";

/** Teknik servis paneli › Talepler (3. asama; KARARLAR K-134). */
export default async function ServiceRequestsPage() {
  if (!usesDatabase()) return <ServiceRequestList />;
  const data = await servicePanelData();
  if (!data) return null;
  return (
    <PageData data={{ serviceRequests: data.serviceRequests, warranties: data.warranties }}>
      <ServiceRequestList points={data.points} />
    </PageData>
  );
}
