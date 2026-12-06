"use client";

import { useState } from "react";
import { APPROVAL_CHANNEL_LABELS, APPROVAL_LINE_LABELS, type CustomerApproval, type ApprovalDecision } from "@zenweld/data";
import { formatAmount, formatDateTime } from "@zenweld/utils";
import { useT } from "@/lib/i18n-client";

type Answer = { ok: true } | { ok: false; error: string };

/**
 * MUSTERININ UCRET ONAYI (teknik servis 5.2; KARARLAR K-153)
 *
 * Garanti disi iste servisin onaya gonderdigi son liste: satirlar (parca,
 * iscilik, kurulum, yol; musteri tutarlari) ve toplam. Liste beklerken
 * musteri onaylar ya da reddeder (ret onaylatilir); karar verildiyse sonucu
 * ve servis musteri adina islediyse bu bilgi yazar. Hesabim › Servis
 * Taleplerim ve durum sorgulama kullanir.
 */
export function CustomerApprovalBox({ approval, onDecide }: { approval: CustomerApproval; onDecide?: (decision: ApprovalDecision) => Promise<Answer> }) {
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const decide = async (decision: ApprovalDecision) => {
    if (!onDecide) return;
    if (decision === "rejected" && !window.confirm(t.service.approvalRejectConfirm)) return;
    setError(null);
    setBusy(true);
    const answer = await onDecide(decision);
    setBusy(false);
    if (!answer.ok) setError(answer.error);
  };
  return (
    <div className="mt-4 rounded-[4px] border border-zw-grey-200 bg-zw-grey-50 p-4 text-sm" data-ucret-onayi={approval.decision ?? (approval.pending ? "bekliyor" : "geri-cekildi")}>
      <div className="font-display text-base font-bold">{t.service.approvalTitle}</div>
      {approval.pending && <p className="mt-1 text-zw-grey-700">{t.service.approvalIntro}</p>}
      {/* Karar verilmeden geri cekilen liste: talep artik onay beklemiyor (kod incelemesi 6.4). */}
      {approval.withdrawn && <p className="mt-1 font-semibold text-zw-grey-700">{t.service.approvalWithdrawn}</p>}
      <ul className="mt-2 divide-y divide-zw-grey-200">
        {approval.lines.map((l, i) => (
          <li key={i} className="flex justify-between gap-3 py-1.5">
            <span>
              <span className="text-zw-grey-500">{APPROVAL_LINE_LABELS[l.kind]}:</span> {l.name} × {l.quantity}
              {l.kind === "travel" ? " km" : ""}
            </span>
            <span className="font-semibold">{formatAmount(l.amount)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-1 flex justify-between border-t border-zw-grey-300 pt-2 font-bold">
        <span>{t.service.approvalTotal}</span>
        <span data-onay-toplami>{formatAmount(approval.total)}</span>
      </div>
      {approval.decision && (
        <p className={`mt-2 font-semibold ${approval.decision === "approved" ? "text-emerald-700" : "text-zw-red-600"}`}>
          {approval.decision === "approved" ? t.service.approvalApproved : t.service.approvalRejected} · {formatDateTime(approval.decidedAt!)}
          {approval.channel && approval.channel !== "site" && (
            <span className="block text-xs font-normal text-zw-grey-600">
              {t.service.approvalByService} ({APPROVAL_CHANNEL_LABELS[approval.channel].replace("Müşteri adına: ", "")}).
            </span>
          )}
        </p>
      )}
      {approval.pending && onDecide && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => void decide("approved")} className="rounded-[4px] bg-zw-red-600 px-4 py-2 font-semibold text-white hover:bg-zw-red-700 disabled:opacity-50">
            {t.service.approvalApprove}
          </button>
          <button type="button" disabled={busy} onClick={() => void decide("rejected")} className="rounded-[4px] border border-zw-grey-300 bg-white px-4 py-2 font-semibold hover:border-zw-ink disabled:opacity-50">
            {t.service.approvalReject}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 font-semibold text-zw-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
