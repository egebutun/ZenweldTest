"use client";

import Link from "@/components/common/Link";
import { Wrench } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@zenweld/auth";
import type { ApprovalDecision, MemberServiceRequest } from "@zenweld/data";
import { decideServiceApprovalAsCustomer, useDatabase } from "@zenweld/store";
import { Button, EmptyState } from "@zenweld/ui";
import { CustomerRequestCard } from "@/components/service/CustomerRequest";
import { accountRequest } from "@/lib/account-api";
import { useT } from "@/lib/i18n-client";
import { useMemberRecords } from "@/lib/member-records";

/**
 * HESABIM › SERVIS TALEPLERIM (KARARLAR K-134)
 *
 * Uyenin servis talepleri: durum (Talep alındı, Servise atandı, Servis
 * üstlendi, İnceleniyor, Ücret onayı bekleniyor, İşlemde, Tamamlandı, İptal), makine ve seri
 * numarasi; servis talebi ustlendikten sonra servisin adi, adresi ve
 * telefonu; durum gecmisi. Garanti disi iste ucret onayi (onayla /
 * reddet; 5.2, K-153). Ic not ve atama gecmisi gorunmez.
 */
export default function MyServiceRequestsPage() {
  const t = useT();
  const db = useDatabase();
  const { user, api } = useAuth();
  const { serviceRequests, ready, failed, retry } = useMemberRecords();
  const category = (slug: string) => db.categories.find((c) => c.slug === slug)?.name;
  // Veritabani modunda kararin sonucu sunucudan gelir (liste yeniden okunmadan gosterilir).
  const [updated, setUpdated] = useState<Record<string, MemberServiceRequest>>({});
  const decide = async (r: MemberServiceRequest, approvalId: string, decision: ApprovalDecision): Promise<{ ok: true } | { ok: false; error: string }> => {
    if (!user) return { ok: false, error: t.auth.errors.sessionEnded };
    if (api === null) {
      const next = decideServiceApprovalAsCustomer({ userId: user.id }, r.code, approvalId, decision);
      return typeof next === "string" ? { ok: false, error: next } : { ok: true };
    }
    const answer = await accountRequest<{ request: MemberServiceRequest }>("/api/formlar", "servis-onay", { code: r.code, approvalId, decision });
    if (!answer.ok) return answer;
    setUpdated((all) => ({ ...all, [r.id]: answer.request }));
    return { ok: true };
  };

  if (!user) return null;
  if (!ready) return <div className="py-10 text-center text-zw-grey-500">{t.common.loading}</div>;
  if (failed.serviceRequests) {
    return <EmptyState icon={<Wrench size={38} />} title={t.account.loadFailed} action={<Button onClick={retry}>{t.errorPage.retry}</Button>} />;
  }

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
      {serviceRequests.map((listed) => {
        const r = updated[listed.id] ?? listed;
        return <CustomerRequestCard key={r.id} request={r} categoryName={category(r.categorySlug)} onDecide={(approvalId, decision) => decide(r, approvalId, decision)} />;
      })}
    </div>
  );
}
