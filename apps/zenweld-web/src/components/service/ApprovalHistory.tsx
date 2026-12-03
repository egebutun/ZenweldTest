"use client";

import { APPROVAL_CHANNEL_LABELS, APPROVAL_LINE_LABELS, type ServiceApproval } from "@zenweld/data";
import { formatAmount, formatDateTime } from "@zenweld/utils";

/**
 * UCRET ONAYI GECMISI (teknik servis 5.2; KARARLAR K-153)
 *
 * Musteriye onaya gonderilen listeler, eskiden yeniye: gonderen ve an,
 * satirlar (musteri tutarlari), toplam ve karar (kim, ne zaman, nasil).
 * Reddedilen liste de kayitta kalir. Servis panelinde ve yonetim panelinde
 * salt okunur.
 */
export function ApprovalHistory({ approvals }: { approvals?: readonly ServiceApproval[] }) {
  if (!approvals?.length) return <p className="text-sm text-zw-grey-600">Müşteriye onaya gönderilmiş liste yok.</p>;
  return (
    <ol className="space-y-3" data-onay-gecmisi>
      {approvals.map((a, i) => (
        <li key={a.id} className="rounded-md border border-zw-grey-200 bg-white p-3 text-sm" data-onay={a.decision ?? "bekliyor"}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold">
              {i + 1}. liste · {formatDateTime(a.sentAt)} · {a.sentBy}
            </span>
            <span className={`font-semibold ${a.decision === "approved" ? "text-zw-success-700" : a.decision === "rejected" ? "text-zw-red-600" : "text-zw-warning-700"}`}>
              {a.decision === "approved" ? "Onaylandı" : a.decision === "rejected" ? "Reddedildi" : "Onay bekliyor"}
            </span>
          </div>
          <ul className="mt-2 space-y-0.5 text-zw-grey-700">
            {a.lines.map((l) => (
              <li key={l.ref} className="flex justify-between gap-3">
                <span>
                  {APPROVAL_LINE_LABELS[l.kind]}: {l.name} × {l.quantity}
                  {l.kind === "travel" ? " km" : ""}
                </span>
                <span>{formatAmount(l.amount)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-1 flex justify-between border-t border-zw-grey-100 pt-1 font-semibold">
            <span>Toplam (KDV dahil)</span>
            <span>{formatAmount(a.total)}</span>
          </div>
          {a.decision && (
            <p className="mt-1 text-xs text-zw-grey-600">
              {a.decidedBy} · {formatDateTime(a.decidedAt!)}
              {a.channel ? ` · ${APPROVAL_CHANNEL_LABELS[a.channel]}` : ""}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
