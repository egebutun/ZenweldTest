"use client";

import { useState } from "react";
import { useAuth } from "@zenweld/auth";
import type { ApprovalDecision, MemberServiceRequest } from "@zenweld/data";
import { decideServiceApprovalAsCustomer, findServiceRequestStatus, useDatabase } from "@zenweld/store";
import { Button, FormErrorSummary, FormRow, Input, useFormErrors } from "@zenweld/ui";
import { PageHero } from "@/components/common/PageShell";
import { CustomerRequestCard } from "@/components/service/CustomerRequest";
import { accountRequest } from "@/lib/account-api";
import { useT } from "@/lib/i18n-client";

/**
 * SERVIS TALEBI DURUMU (/servis-talebi/durum; KARARLAR K-134)
 *
 * Uye olmayan musteri talebini talep numarasi ve talepte yazdigi
 * telefonlardan birinin son 4 hanesiyle sorgular. Veritabani modunda sorgu
 * sunucuya gider; ayni adresten 15 dakikada 10 yanlis denemeden sonra
 * sorgu 15 dakika kapanir. Garanti disi iste ucret onayi burada da verilir
 * (talep no ve ayni son 4 haneyle; 5.2, K-153).
 */
export default function ServiceStatusPage() {
  const t = useT();
  const db = useDatabase();
  const { api } = useAuth();
  const [code, setCode] = useState("");
  const [last4, setLast4] = useState("");
  const [result, setResult] = useState<MemberServiceRequest | null>(null);
  // Iki alan da zorunlu; bulunamayan talep ozette yazar.
  const v = useFormErrors({
    code: !code.trim() && t.form.required,
    last4: !last4.trim() && t.form.required,
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResult(null);
    if (!v.check()) return;
    if (api === null) {
      const found = findServiceRequestStatus(code, last4);
      return found ? setResult(found) : v.fail(t.service.statusNotFound);
    }
    const answer = await accountRequest<{ request: MemberServiceRequest }>(
      "/api/formlar",
      `servis-durum?kod=${encodeURIComponent(code.trim())}&tel=${encodeURIComponent(last4.trim())}`,
    );
    if (answer.ok) setResult(answer.request);
    else v.fail(answer.error);
  };

  // Ucret onayi: sorguda kullanilan talep no ve son 4 haneyle.
  const decide = async (approvalId: string, decision: ApprovalDecision): Promise<{ ok: true } | { ok: false; error: string }> => {
    if (!result) return { ok: false, error: t.service.statusNotFound };
    if (api === null) {
      const next = decideServiceApprovalAsCustomer({ code: result.code, last4 }, result.code, approvalId, decision);
      if (typeof next === "string") return { ok: false, error: next };
      setResult(next);
      return { ok: true };
    }
    const answer = await accountRequest<{ request: MemberServiceRequest }>("/api/formlar", "servis-onay", { code: result.code, last4: last4.trim(), approvalId, decision });
    if (!answer.ok) return answer;
    setResult(answer.request);
    return { ok: true };
  };

  return (
    <>
      <PageHero title={t.service.statusTitle} container="max-w-2xl" />
      <div className="zw-container max-w-2xl py-10">
        <p className="text-zw-grey-700">{t.service.statusIntro}</p>
        <div className="mt-6 space-y-4">
          <FormErrorSummary form={v} text={t.form.summary} />
          <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-4 sm:grid-cols-[1fr_200px] sm:items-start" data-servis-durum-formu>
            <FormRow label={t.service.statusCode} required error={v.errors.code}>
              <Input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="SRV-2026-0001" />
            </FormRow>
            <FormRow label={t.service.statusPhone} required error={v.errors.last4}>
              <Input required inputMode="numeric" maxLength={4} value={last4} onChange={(e) => setLast4(e.target.value.replace(/\D/g, ""))} />
            </FormRow>
            {/* Sitenin gonderme dugmesi: alanlarin altinda, buyuk boy. */}
            <Button type="submit" size="lg" className="w-full sm:col-span-2 sm:w-auto sm:justify-self-start">
              {t.service.statusSubmit}
            </Button>
          </form>
        </div>
        {result && (
          <div className="mt-6">
            <CustomerRequestCard request={result} categoryName={db.categories.find((c) => c.slug === result.categorySlug)?.name} onDecide={decide} />
          </div>
        )}
      </div>
    </>
  );
}
