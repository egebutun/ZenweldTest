"use client";

import { SERVICE_REASON_LABELS, SERVICE_STATUS_LABELS, type ApprovalDecision, type MemberServiceRequest } from "@zenweld/data";
import { formatDate, formatDateTime } from "@zenweld/utils";
import { useT } from "@/lib/i18n-client";
import { CustomerApprovalBox } from "./CustomerApproval";
import { ServiceStatusBadge } from "./RequestParts";

/**
 * MUSTERININ GORDUGU SERVIS TALEBI (Hesabim › Servis Taleplerim ve uye
 * olmayanin durum sorgusu; KARARLAR K-134): durum, makine ve seri numarasi,
 * servis ustlendikten sonra servisin adi, adresi ve telefonu, durum gecmisi;
 * garanti disi iste ucret onayi (onDecide verilirse musteri karar verir;
 * 5.2) ve onarilmadan kapanan talepte nedeni. Ic not ve atama gecmisi
 * gorunmez.
 */
export function CustomerRequestCard({
  request: r,
  categoryName,
  onDecide,
}: {
  request: MemberServiceRequest;
  categoryName?: string;
  onDecide?: (approvalId: string, decision: ApprovalDecision) => Promise<{ ok: true } | { ok: false; error: string }>;
}) {
  const t = useT();
  return (
    <div data-servis-talebi={r.code} className="rounded-zw border border-zw-grey-200 p-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-display text-lg font-bold">{r.code}</span>
        <ServiceStatusBadge status={r.status} customer />
        <span className="ml-auto text-sm text-zw-grey-500">{formatDate(r.createdAt)}</span>
      </div>
      <dl className="mt-3 grid gap-1 text-sm text-zw-grey-700 sm:grid-cols-[140px_1fr]">
        <dt className="text-zw-grey-500">{t.service.model}</dt>
        <dd>
          {r.productName}
          {categoryName && <span className="text-zw-grey-500"> — {categoryName}</span>}
        </dd>
        {r.serialNumber && (
          <>
            <dt className="text-zw-grey-500">{t.service.serial}</dt>
            <dd className="font-mono">{r.serialNumber}</dd>
          </>
        )}
        <dt className="text-zw-grey-500">{t.service.reason}</dt>
        <dd>{r.reasons.map((x) => SERVICE_REASON_LABELS[x]).join(", ")}</dd>
        <dt className="text-zw-grey-500">{t.service.location}</dt>
        <dd>
          {r.district} / {r.city}
        </dd>
        {r.service && (
          <>
            <dt className="text-zw-grey-500">{t.service.serviceInfo}</dt>
            <dd data-servisiniz>
              <b>{r.service.name}</b>
              {r.service.address && (
                <span className="block">
                  {r.service.address}
                  {r.service.district ? `, ${r.service.district}` : ""}
                  {r.service.city ? ` / ${r.service.city}` : ""}
                </span>
              )}
              {r.service.phone && <span className="block">{r.service.phone}</span>}
            </dd>
          </>
        )}
      </dl>
      <p className="mt-3 whitespace-pre-line text-sm text-zw-grey-600">{r.complaint}</p>
      {r.closedReason && (
        <p className="mt-3 text-sm" data-kapanis-nedeni>
          <span className="font-semibold">{t.service.closedReason}:</span> {r.closedReason}
        </p>
      )}
      {r.approval && <CustomerApprovalBox approval={r.approval} {...(onDecide ? { onDecide: (decision: ApprovalDecision) => onDecide(r.approval!.id, decision) } : {})} />}
      {r.history.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-semibold text-zw-grey-700">{t.service.history}</summary>
          <ol className="mt-2 space-y-1">
            {r.history.map((h, i) => (
              <li key={i} className="flex gap-3">
                <span className="w-36 text-zw-grey-500">{formatDateTime(h.at)}</span>
                <span>{SERVICE_STATUS_LABELS[h.status]}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
