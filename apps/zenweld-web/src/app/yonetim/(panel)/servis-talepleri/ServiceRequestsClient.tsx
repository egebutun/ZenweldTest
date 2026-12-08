"use client";

import { Fragment, useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useAuth } from "@zenweld/auth";
import {
  SERVICE_FLOW_ERRORS,
  SERVICE_REASON_LABELS,
  SERVICE_STATUS_LABELS,
  SERVICE_STATUS_LIST,
  adminStatusOptions,
  isUnanswered,
  pointOf,
  serialWarranty,
  serviceCandidates,
  serviceMatchText,
  tookOver,
  type ServicePoint,
  type ServiceRequest,
  type ServiceRequestStatus,
} from "@zenweld/data";
import type { ServiceListPage } from "@zenweld/db";
import { listServiceRequests, servicePointsOf, useDatabase } from "@zenweld/store";
import { Alert, Button, Select, Textarea } from "@zenweld/ui";
import { formatDateTime, turkeyDateKey } from "@zenweld/utils";
import { AdminPageHeader } from "@/components/admin/AdminShell";
import { RecordEmails } from "@/components/admin/EmailParts";
import { ListPager, useListQuery } from "@/components/admin/ListControls";
import { ApprovalHistory } from "@/components/service/ApprovalHistory";
import { ChargeList, CostSummary } from "@/components/service/ChargeList";
import { CostList } from "@/components/service/CostList";
import { WorkRecord } from "@/components/service/WorkRecord";
import { ServiceHistory, ServiceStatusBadge, WarrantyState } from "@/components/service/RequestParts";
import { pageParam, serviceListPage } from "@/lib/admin-lists";
import { useRequestActions } from "@/lib/admin-requests";
import { RowToggle } from "@/components/admin/PanelParts";

/**
 * SERVIS KAYITLARI (Panel › Teknik Servis; KARARLAR K-134, K-143)
 *
 * Siteden gelen talepler ve servislerin elden gelen makine icin actigi
 * kayitlar. Talep en yakin servis noktasina kendiliginden atanir; servis
 * kendi panelinden ustlenir ya da reddeder (reddedilen talep sirada
 * sonrakine gecer). Yonetici burada talebi herhangi bir noktaya atar, duruma
 * mudahale eder, ic not yazar; her degisiklik talebin kaydina (kim, ne
 * zaman) yazilir. 24 saattir yanit verilmeyen atanmis talep uyari olarak
 * gorunur; kendiliginden baska servise gecmez.
 *
 * Sayfa basina 50 kayit; veritabani modunda sunucu yalnizca bu sayfayi okur
 * (page), servis noktalari (points) ve makinelerin garanti kayitlari sunucudan
 * gelir. Talebin yazismalari detayin altindadir (K-116).
 */
export function ServiceRequestsClient({ page, points: serverPoints }: { page?: ServiceListPage; points?: ServicePoint[] }) {
  const db = useDatabase();
  const list = useListQuery();
  const data = page ?? serviceListPage(listServiceRequests(db), pageParam(list.get));
  const points = serverPoints ?? servicePointsOf(db);
  const requests = data.rows;
  const now = useMemo(() => new Date(), []);
  const [open, setOpen] = useState<string | null>(null);
  // Islemden sonra detay yeniden kurulur (key: updatedAt); sonuc mesaji bu yuzden burada tutulur.
  const [notice, setNotice] = useState<{ id: string; text: string } | null>(null);
  const category = (slug: string) => db.categories.find((c) => c.slug === slug)?.name ?? slug;
  const pointName = (r: ServiceRequest) => points.find((p) => p.id === pointOf(r))?.name;

  return (
    <>
      <AdminPageHeader
        title="Servis Kayıtları"
        description={`${data.total} kayıt · ${data.unassignedCount} atanmamış · ${data.unansweredCount} yanıtsız (24 saat)`}
      />

      {data.unansweredCount + data.unassignedCount > 0 && (
        <div className="mb-4" data-servis-uyarisi>
          <Alert tone="warning">
            {data.unassignedCount > 0 && <>Servis noktası atanmamış {data.unassignedCount} talep var. </>}
            {data.unansweredCount > 0 && <>{data.unansweredCount} talep 24 saattir servisin yanıtını bekliyor; gerekirse başka servise atayın.</>}
          </Alert>
        </div>
      )}

      <div
        className={`overflow-x-auto rounded-[4px] border border-zw-grey-200 bg-white transition-opacity ${list.pending ? "opacity-60" : ""}`}
        aria-busy={list.pending}
      >
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-zw-grey-50 text-left text-xs uppercase tracking-wide text-zw-grey-600">
            <tr>
              <th className="px-4 py-3">Talep</th>
              <th className="px-4 py-3">Firma / Şahıs</th>
              <th className="px-4 py-3">Makine</th>
              <th className="px-4 py-3">Neden</th>
              <th className="px-4 py-3">Durum / Servis</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zw-grey-100">
            {requests.map((r) => (
              <Fragment key={r.id}>
                <tr className="cursor-pointer hover:bg-zw-grey-50" onClick={() => setOpen(open === r.id ? null : r.id)} data-servis-kaydi={r.code}>
                  <td className="px-4 py-2.5">
                    <div className="font-semibold">{r.code}</div>
                    <div className="text-xs text-zw-grey-500">{formatDateTime(r.createdAt)}</div>
                    {r.origin === "service" && <div className="text-xs text-zw-grey-500">Serviste açıldı</div>}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="font-semibold">{r.companyName}</div>
                    <div className="text-xs text-zw-grey-500">
                      {r.district} / {r.city}
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    <div>{r.productName}</div>
                    <div className="font-mono text-xs text-zw-grey-500">{r.serialNumber ?? category(r.categorySlug)}</div>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-zw-grey-600">{r.reasons.map((x) => SERVICE_REASON_LABELS[x]).join(", ")}</td>
                  <td className="px-4 py-2.5">
                    <ServiceStatusBadge status={r.status} />
                    {pointName(r) && <div className="mt-1 text-xs text-zw-grey-500">{pointName(r)}</div>}
                    {isUnanswered(r, now) && (
                      <div className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-amber-700" data-yanitsiz>
                        <AlertTriangle size={12} /> 24 saattir yanıtsız
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <RowToggle open={open === r.id} onToggle={() => setOpen(open === r.id ? null : r.id)} label={r.code} />
                  </td>
                </tr>
                {open === r.id && (
                  <tr className="bg-zw-grey-50">
                    <td colSpan={6} className="px-4 py-4">
                      <RequestDetail
                        key={r.updatedAt}
                        request={r}
                        points={points}
                        done={notice?.id === r.id ? notice.text : null}
                        setDone={(text) => setNotice(text ? { id: r.id, text } : null)}
                      />
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {requests.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-zw-grey-500">
                  Henüz servis kaydı yok.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <ListPager page={data.page} total={data.total} hrefFor={(p) => list.hrefWith({ sayfa: p > 1 ? String(p) : undefined })} />
    </>
  );
}

function RequestDetail({
  request,
  points,
  done,
  setDone,
}: {
  request: ServiceRequest;
  points: ServicePoint[];
  done: string | null;
  setDone: (text: string | null) => void;
}) {
  const db = useDatabase();
  const { user } = useAuth();
  const actions = useRequestActions();
  const actorName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Yönetici";
  // Yakindan uzaga servis noktalari (merkez dahil); ilki talebin kendiliginden atanacagi nokta.
  const candidates = useMemo(() => serviceCandidates(request, points), [request, points]);
  const current = pointOf(request);
  const currentPoint = points.find((p) => p.id === current);
  // Ustlenilmis talepte yonetici yalnizca Tamamlandi ya da Iptal yapar; baska noktaya atama acik (K-134).
  const statusOptions = adminStatusOptions(request);
  const taken = tookOver(request, current);
  const [pointId, setPointId] = useState(current ?? candidates[0]?.point.id ?? "");
  const [status, setStatus] = useState<ServiceRequestStatus>(request.status);
  const [statusNote, setStatusNote] = useState("");
  const [note, setNote] = useState(request.adminNote ?? "");
  const [error, setError] = useState<string | null>(null);

  const run = async (label: string, action: Promise<{ ok: boolean; error?: string }>) => {
    setError(null);
    setDone(null);
    const answer = await action;
    if (answer.ok) setDone(label);
    else setError(answer.error ?? "Kaydedilemedi.");
  };
  const selected = candidates.find((c) => c.point.id === pointId)?.point;
  const row = (label: string, value: React.ReactNode) => (
    <div className="grid grid-cols-[130px_1fr] gap-2">
      <dt className="text-zw-grey-500">{label}</dt>
      <dd>{value || "—"}</dd>
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2" data-servis-detay={request.code}>
      <div className="space-y-4 text-sm">
        <div>
          <div className="mb-1 text-xs font-bold uppercase tracking-wide text-zw-grey-600">Müşteri şikayeti</div>
          <p className="whitespace-pre-line">{request.complaint}</p>
        </div>
        <dl className="space-y-1">
          {row("Seri numarası", <span className="font-mono">{request.serialNumber}</span>)}
          {row("Garanti", <WarrantyState serialNumber={request.serialNumber} warranties={db.warranties} />)}
          {row("Adres", `${request.address}, ${request.district} / ${request.city}`)}
          {row("E-posta", request.email)}
          {row("Telefon", request.phone)}
          {row("Yetkili kişi", request.contactName)}
          {row("Yetkili GSM", request.contactGsm)}
        </dl>
        <div>
          <div className="mb-1 text-xs font-bold uppercase tracking-wide text-zw-grey-600">Değişiklik kaydı</div>
          <ServiceHistory events={request.events} points={points} />
        </div>
        <div>
          <div className="mb-1 text-xs font-bold uppercase tracking-wide text-zw-grey-600">İş kaydı</div>
          {/* Panelde salt okunur: is kaydini talebi ustlenen servis tutar (K-153). */}
          <WorkRecord request={request} warrantyState={serialWarranty(request.serialNumber, db.warranties, turkeyDateKey()).state} />
        </div>
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wide text-zw-grey-600">Maliyet listesi</div>
          {/* Panelde salt okunur: listeyi talebi ustlenen servis olusturur (K-140). */}
          <CostList request={request} spareParts={db.spareParts} schematics={db.schematics} />
          <ChargeList request={request} />
          <CostSummary request={request} />
        </div>
        <div>
          <div className="mb-1 text-xs font-bold uppercase tracking-wide text-zw-grey-600">Ücret onayı</div>
          <ApprovalHistory request={request} />
        </div>
      </div>

      <div className="space-y-3">
        <div className="space-y-2 rounded-[4px] border border-zw-grey-200 bg-white p-3 text-sm" data-servis-atama>
          <div className="text-xs font-bold uppercase tracking-wide text-zw-grey-600">Servis noktası</div>
          <p>
            Şu anda: <b>{currentPoint?.name ?? "Atanmadı"}</b>
            {/* Yayindan kalkmis bayi ya da askidaki merkez: suren isi gorunur, yeni talep almaz (6.6). */}
            {currentPoint?.retired && <span className="text-zw-grey-500"> (yeni talep almıyor)</span>} · <ServiceStatusBadge status={request.status} />
          </p>
          <Select aria-label="Servis noktası" value={pointId} onChange={(e) => setPointId(e.target.value)}>
            {candidates.map((c) => (
              <option key={c.point.id} value={c.point.id}>
                {c.point.name} — {[c.point.district, c.point.city].filter(Boolean).join(" / ")} ({serviceMatchText(c)})
              </option>
            ))}
          </Select>
          {selected?.phone && <p className="text-xs text-zw-grey-500">{selected.phone}</p>}
          <Button
            size="sm"
            variant="outline"
            disabled={actions.pending || !selected}
            onClick={() => selected && void run(`${selected.name} noktasına atandı.`, actions.assignService(request, selected, actorName))}
          >
            Bu noktaya ata
          </Button>
          <p className="text-xs text-zw-grey-500">Atanan servise “yeni talebiniz var” e-postası gider; servis talebi kendi panelinden üstlenir.</p>
        </div>

        <div className="space-y-2 rounded-[4px] border border-zw-grey-200 bg-white p-3 text-sm">
          <div className="text-xs font-bold uppercase tracking-wide text-zw-grey-600">Duruma müdahale</div>
          <Select aria-label="Durum" value={status} onChange={(e) => setStatus(e.target.value as ServiceRequestStatus)}>
            {/* Ustlenilmis talepte yalnizca Tamamlandi ya da Iptal (K-134); bugunku durum gorunsun diye listede kalir. */}
            {SERVICE_STATUS_LIST.filter((s) => statusOptions.includes(s) || s === request.status).map((s) => (
              <option key={s} value={s}>
                {SERVICE_STATUS_LABELS[s]}
              </option>
            ))}
          </Select>
          {taken && <p className="text-xs text-zw-grey-500">{SERVICE_FLOW_ERRORS.adminTaken}</p>}
          <Textarea value={statusNote} onChange={(e) => setStatusNote(e.target.value)} placeholder="Neden (kayıtta görünür)" className="min-h-16 bg-white" />
          <Button
            size="sm"
            variant="outline"
            disabled={actions.pending || status === request.status}
            onClick={() => void run(`Durum: ${SERVICE_STATUS_LABELS[status]}.`, actions.setServiceStatus(request, status, statusNote, actorName))}
          >
            Durumu değiştir
          </Button>
        </div>

        <div className="space-y-2">
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="İç not (yalnızca panelde görünür)" className="min-h-20 bg-white" />
          <Button size="sm" disabled={actions.pending} onClick={() => void run("İç not kaydedildi.", actions.saveServiceNote(request, note))}>
            İç notu kaydet
          </Button>
        </div>
        {done && <Alert tone="success">{done}</Alert>}
        {error && <Alert tone="danger">{error}</Alert>}
      </div>

      <div className="lg:col-span-2">
        <RecordEmails emailType="servis" entity={{ type: "service_requests", id: request.id }} to={request.email} subject={`Servis talebiniz ${request.code} hakkında`} />
      </div>
    </div>
  );
}
