"use client";

import {
  SERVICE_STATUS_LABELS,
  SERVICE_WARRANTY_LABELS,
  serialWarranty,
  type ServicePoint,
  type ServiceRequestEvent,
  type ServiceRequestStatus,
  type WarrantyRecord,
} from "@zenweld/data";
import { Badge } from "@zenweld/ui";
import { SERVICE_TONE } from "@/components/account/status-tone";
import { formatDate, formatDateTime, localDateKey } from "@zenweld/utils";

/**
 * SERVIS TALEBININ ORTAK PARCALARI (teknik servis modulu, 3. asama;
 * KARARLAR K-134): durum rozeti, makinenin garanti durumu ve degisiklik
 * kaydi. Yonetim paneli, teknik servis paneli ve musteri tarafi kullanir.
 */

export const SERVICE_STATUS_TONE: Record<ServiceRequestStatus, "amber" | "grey" | "green" | "red" | "outline" | "dark"> = {
  received: "red",
  assigned: "amber",
  accepted: "dark",
  inspecting: "grey",
  "price-pending": "amber",
  "in-progress": "grey",
  done: "green",
  cancelled: "outline",
};

/**
 * Durum rozeti. Panellerde renk sirasi panelin isini gosterir (yeni talep
 * kirmizi); musteriye (customer) sitenin tek olcegiyle gosterilir:
 * components/account/status-tone.ts.
 */
export function ServiceStatusBadge({ status, customer }: { status: ServiceRequestStatus; customer?: boolean }) {
  return (
    <Badge tone={customer ? SERVICE_TONE[status] : SERVICE_STATUS_TONE[status]}>
      <span data-talep-durumu={status}>{SERVICE_STATUS_LABELS[status]}</span>
    </Badge>
  );
}

/** Makinenin garanti durumu (seri numarasina gore garanti kaydi). */
export function WarrantyState({ serialNumber, warranties }: { serialNumber?: string; warranties: readonly WarrantyRecord[] }) {
  const { state, warranty } = serialWarranty(serialNumber, warranties, localDateKey());
  const tone = state === "valid" ? "green" : state === "checking" ? "amber" : state === "none" ? "outline" : "red";
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5" data-garanti-durumu={state}>
      <Badge tone={tone}>{SERVICE_WARRANTY_LABELS[state]}</Badge>
      {warranty && state !== "none" && <span className="text-xs text-zw-grey-500">bitiş {formatDate(warranty.expiresAt)}</span>}
    </span>
  );
}

const ACTION_TEXT: Record<ServiceRequestEvent["action"], string> = {
  created: "Kayıt açıldı",
  assigned: "Atandı",
  accepted: "Üstlendi",
  rejected: "Reddetti",
  status: "Durum değişti",
  transferred: "Merkez servise devretti",
  cancelled: "İptal etti",
  "price-sent": "Ücreti onaya gönderdi",
  "price-approved": "Ücret onaylandı",
  "price-rejected": "Ücret reddedildi",
  "closed-unrepaired": "Onarmadan kapattı",
};

/** Degisiklik kaydi: kim, ne zaman, ne yapti (eskiden yeniye). */
export function ServiceHistory({ events, points }: { events?: ServiceRequestEvent[]; points: readonly Pick<ServicePoint, "id" | "name">[] }) {
  const pointName = (id?: string) => (id ? (points.find((p) => p.id === id)?.name ?? id) : undefined);
  if (!events?.length) return <p className="text-sm text-zw-grey-500">Kayıt yok.</p>;
  return (
    <ol className="space-y-1.5 text-sm" data-talep-gecmisi>
      {events.map((e, i) => (
        <li key={i} className="grid gap-x-3 sm:grid-cols-[150px_1fr]">
          <span className="text-xs text-zw-grey-500">{formatDateTime(e.at)}</span>
          <span>
            <b>{e.actor}</b> — {ACTION_TEXT[e.action]}
            {e.action === "assigned" && pointName(e.point) ? `: ${pointName(e.point)}` : ""}
            {e.action !== "assigned" && e.action !== "created" ? ` · ${SERVICE_STATUS_LABELS[e.status]}` : ""}
            {e.note ? <span className="text-zw-grey-600"> — “{e.note}”</span> : null}
          </span>
        </li>
      ))}
    </ol>
  );
}
