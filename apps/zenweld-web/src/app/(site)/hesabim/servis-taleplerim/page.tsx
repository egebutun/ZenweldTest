"use client";

import Link from "@/components/common/Link";
import { Wrench } from "lucide-react";
import { useAuth } from "@zenweld/auth";
import { useDatabase } from "@zenweld/store";
import { Button, EmptyState } from "@zenweld/ui";
import { CustomerRequestCard } from "@/components/service/CustomerRequest";
import { useT } from "@/lib/i18n-client";
import { useMemberRecords } from "@/lib/member-records";

/**
 * HESABIM › SERVIS TALEPLERIM (KARARLAR K-134)
 *
 * Uyenin servis talepleri: durum (Talep alındı, Servise atandı, Servis
 * üstlendi, İnceleniyor, İşlemde, Tamamlandı, İptal), makine ve seri
 * numarasi; servis talebi ustlendikten sonra servisin adi, adresi ve
 * telefonu; durum gecmisi. Ic not ve atama gecmisi gorunmez.
 */
export default function MyServiceRequestsPage() {
  const t = useT();
  const db = useDatabase();
  const { user } = useAuth();
  const { serviceRequests, ready } = useMemberRecords();
  const category = (slug: string) => db.categories.find((c) => c.slug === slug)?.name;

  if (!user) return null;
  if (!ready) return <div className="py-10 text-center text-zw-grey-500">{t.common.loading}</div>;

  if (serviceRequests.length === 0) {
    return (
      <EmptyState
        icon={<Wrench size={38} />}
        title={t.account.noServiceRequests}
        action={
          <Link href="/servis-talebi">
            <Button>{t.account.newServiceRequest}</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {serviceRequests.map((r) => (
        <CustomerRequestCard key={r.id} request={r} categoryName={category(r.categorySlug)} />
      ))}
    </div>
  );
}
