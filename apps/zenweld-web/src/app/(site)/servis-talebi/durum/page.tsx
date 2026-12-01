"use client";

import { useState } from "react";
import { useAuth } from "@zenweld/auth";
import type { MemberServiceRequest } from "@zenweld/data";
import { findServiceRequestStatus, useDatabase } from "@zenweld/store";
import { Alert, Button, FormRow, Input } from "@zenweld/ui";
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
 * sorgu 15 dakika kapanir.
 */
export default function ServiceStatusPage() {
  const t = useT();
  const db = useDatabase();
  const { api } = useAuth();
  const [code, setCode] = useState("");
  const [last4, setLast4] = useState("");
  const [result, setResult] = useState<MemberServiceRequest | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    if (api === null) {
      const found = findServiceRequestStatus(code, last4);
      return found ? setResult(found) : setError(t.service.statusNotFound);
    }
    const answer = await accountRequest<{ request: MemberServiceRequest }>(
      "/api/formlar",
      `servis-durum?kod=${encodeURIComponent(code.trim())}&tel=${encodeURIComponent(last4.trim())}`,
    );
    if (answer.ok) setResult(answer.request);
    else setError(answer.error);
  };

  return (
    <>
      <PageHero title={t.service.statusTitle} />
      <div className="zw-container max-w-2xl py-10">
        <p className="text-zw-grey-700">{t.service.statusIntro}</p>
        <form onSubmit={(e) => void submit(e)} className="mt-6 grid gap-4 sm:grid-cols-[1fr_200px_auto] sm:items-end" data-servis-durum-formu>
          <FormRow label={t.service.statusCode} required>
            <Input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="SRV-2026-0001" />
          </FormRow>
          <FormRow label={t.service.statusPhone} required>
            <Input required inputMode="numeric" maxLength={4} value={last4} onChange={(e) => setLast4(e.target.value.replace(/\D/g, ""))} />
          </FormRow>
          <Button type="submit">{t.service.statusSubmit}</Button>
        </form>
        {error && (
          <div className="mt-6">
            <Alert tone="danger">{error}</Alert>
          </div>
        )}
        {result && (
          <div className="mt-6">
            <CustomerRequestCard request={result} categoryName={db.categories.find((c) => c.slug === result.categorySlug)?.name} />
          </div>
        )}
      </div>
    </>
  );
}
