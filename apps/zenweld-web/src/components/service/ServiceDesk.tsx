"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useServiceAuth } from "@zenweld/auth";
import {
  accountPoint,
  CENTER_POINT,
  PROVINCE_NAMES,
  SERVICE_FLOW_ERRORS,
  SERVICE_REASON_LABELS,
  SERVICE_REASONS,
  SERVICE_STATUS_LABELS,
  SERVICE_WORK_STATUSES,
  centerOpen,
  isTaken,
  isUnanswered,
  isWorking,
  latestApproval,
  normalizeSerial,
  pointOf,
  seesContact,
  seesInvoice,
  serialWarranty,
  serviceActor,
  serviceView,
  visibleToService,
  type ApprovalDecision,
  type ChargeInput,
  type PartInput,
  type ServiceAction,
  type ServicePoint,
  type ServiceReason,
  type ServiceRequest,
  type WorkInput,
  isServiceableProduct,
} from "@zenweld/data";
import {
  addServiceChargeLine,
  addServicePartLine,
  closeServiceUnrepaired,
  createServiceRequest,
  decideServiceApprovalForCustomer,
  removeServiceChargeLine,
  removeServicePartLine,
  runServiceAction,
  saveServiceWorkRecord,
  sendServiceApproval,
  servicePointsOf,
  useDatabase,
} from "@zenweld/store";
import { formatDateTime, turkeyDateKey } from "@zenweld/utils";
import Link from "@/components/common/Link";
import { recordAssignedMail, recordDoneMail, recordPriceMail } from "@/lib/service-mail-demo";
import { openStoredFile } from "@/lib/stored-file";
import { ApprovalHistory } from "./ApprovalHistory";
import { ChargeList, CostSummary } from "./ChargeList";
import { CostList } from "./CostList";
import { ServiceHistory, ServiceStatusBadge, WarrantyState } from "./RequestParts";
import { ServiceButton, ServiceField, ServiceNotice, ServicePanel } from "./ui";
import { tr } from "@zenweld/i18n";
import { WorkRecord } from "./WorkRecord";

/**
 * TEKNIK SERVIS PANELI › TALEPLER (3. asama; KARARLAR K-134, K-143)
 *
 * Yetkili servis kendisine atanmis talepleri, merkez servis butun talepleri
 * gorur; islemi yalnizca kendisine atanmis talepte yapar: ustlen, reddet
 * (neden zorunlu; talep sirada sonrakine gecer), durumu ilerlet, iptal et,
 * merkez servise devret (yetkili servis; aktif merkez servis hesabi varsa).
 * Musterinin iletisim bilgileri ve faturasi talebi ustlenince gorunur
 * (merkez servis faturalari her talepte acar). Elden getirilen makine icin
 * kaydi servis acar.
 *
 * Demo modunda veri ve islemler tarayicidadir (servisin noktasi ve adi
 * oturumdan); veritabani modunda veri sayfanin sunucu bileseninden gelir
 * (yalnizca bu servise gorunenler), islem /api/teknik-servis/talep'e gider.
 */

const SERVER_DATA = process.env.NEXT_PUBLIC_DATA_SOURCE === "database";

type Answer = { ok: true; id?: string } | { ok: false; error: string };

async function post(action: string, body: unknown): Promise<Answer & { id?: string }> {
  try {
    const response = await fetch(`/api/teknik-servis/talep/${action}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const answer = (await response.json().catch(() => null)) as { ok: boolean; error?: string; id?: string } | null;
    return answer?.ok ? { ok: true, id: answer.id } : { ok: false, error: answer?.error ?? "İşlem yapılamadı. Lütfen tekrar deneyin." };
  } catch {
    return { ok: false, error: "İşlem yapılamadı. Lütfen tekrar deneyin." };
  }
}

/** Servisin talepleri ve islemleri (iki modda ayni arayuz). */
function useServiceDesk(serverPoints?: ServicePoint[]) {
  const db = useDatabase();
  const { account } = useServiceAuth();
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [sending, setSending] = useState(false);
  const point = account ? accountPoint(account) : undefined;
  const points = serverPoints ?? servicePointsOf(db);
  const me = points.find((p) => p.id === point);
  const actor = account ? serviceActor(me ?? { name: account.serviceName }, account.contactName) : "";
  // Veritabani modunda sunucu yalnizca bu servise gorunenleri, gorunur haliyle gonderir.
  const requests = SERVER_DATA ? db.serviceRequests : db.serviceRequests.filter((r) => visibleToService(r, point)).map((r) => serviceView(r, point));

  const act = async (id: string, action: ServiceAction): Promise<Answer> => {
    if (!point) return { ok: false, error: tr.servicePanel.sessionEnded };
    if (!SERVER_DATA) {
      const before = db.serviceRequests.find((r) => r.id === id);
      const result = runServiceAction(id, action, { point, actor });
      if (typeof result === "string") return { ok: false, error: result };
      // Musteriye "tamamlandi" (demo: yazismalara "Gönderilmedi"; 5.3).
      if (result.status === "done") recordDoneMail(result, "/teknik-servis");
      // Ret ya da devirle yeni noktaya atandiysa o servise "yeni talebiniz var" (6.8).
      recordAssignedMail(result, before);
      return { ok: true };
    }
    setSending(true);
    const answer = await post("islem", { id, action: action.type, ...("status" in action ? { status: action.status } : {}), ...("note" in action ? { note: action.note } : {}) });
    setSending(false);
    if (answer.ok) startRefresh(() => router.refresh());
    return answer;
  };

  const walkIn = async (fields: Omit<ServiceRequest, "id" | "code" | "status" | "createdAt" | "updatedAt" | "events" | "serviceDealerId" | "serviceCenter" | "assignedAt" | "origin">): Promise<Answer> => {
    if (!point) return { ok: false, error: tr.servicePanel.sessionEnded };
    if (!SERVER_DATA) {
      const saved = createServiceRequest(fields, { point, actor });
      if (saved === "open") return { ok: false, error: SERVICE_FLOW_ERRORS.openRequest };
      return saved ? { ok: true, id: saved.id } : { ok: false, error: "Kaydedilemedi: tarayıcının deposu dolu." };
    }
    setSending(true);
    const answer = await post("yeni", fields);
    setSending(false);
    return answer;
  };

  // Maliyet listesi (K-140) ve is kaydi (5.1; K-153).
  const partCall = async (
    action: "parca" | "parca-sil" | "is-kaydi" | "ucret" | "ucret-sil" | "onaya-gonder" | "musteri-karari" | "onarmadan-kapat",
    body: Record<string, unknown>,
    local: () => ServiceRequest | string,
  ): Promise<Answer> => {
    if (!point) return { ok: false, error: tr.servicePanel.sessionEnded };
    if (!SERVER_DATA) {
      const result = local();
      return typeof result === "string" ? { ok: false, error: result } : { ok: true };
    }
    setSending(true);
    const answer = await post(action, body);
    setSending(false);
    if (answer.ok) startRefresh(() => router.refresh());
    return answer;
  };
  const addPart = (id: string, input: PartInput) => partCall("parca", { id, ...input }, () => addServicePartLine(id, input, { point: point!, actor }));
  const removePart = (id: string, lineId: string) => partCall("parca-sil", { id, lineId }, () => removeServicePartLine(id, lineId, { point: point!, actor }));
  const technicians = account?.technicians ?? [];
  const saveWork = (id: string, input: WorkInput) =>
    partCall("is-kaydi", { id, ...input }, () => saveServiceWorkRecord(id, input, { point: point!, actor }, technicians));
  const addCharge = (id: string, input: ChargeInput) => partCall("ucret", { id, ...input }, () => addServiceChargeLine(id, input, { point: point!, actor }));
  const removeCharge = (id: string, lineId: string) => partCall("ucret-sil", { id, lineId }, () => removeServiceChargeLine(id, lineId, { point: point!, actor }));
  // Ucret onayi (5.2; K-153).
  const sendApproval = (id: string) =>
    partCall("onaya-gonder", { id }, () => {
      const result = sendServiceApproval(id, { point: point!, actor });
      // Musteriye "ucret onayinizi bekliyor" (demo: yazismalara "Gönderilmedi"; 5.3).
      if (typeof result !== "string") recordPriceMail(result, "/teknik-servis");
      return result;
    });
  const decideForCustomer = (id: string, approvalId: string, decision: ApprovalDecision, channel: "phone" | "in-person") =>
    partCall("musteri-karari", { id, approvalId, decision, channel }, () => decideServiceApprovalForCustomer(id, approvalId, decision, channel, { point: point!, actor }));
  const closeUnrepaired = (id: string) => partCall("onarmadan-kapat", { id }, () => closeServiceUnrepaired(id, { point: point!, actor }));

  return {
    account,
    point,
    points,
    requests,
    warranties: db.warranties,
    spareParts: db.spareParts,
    schematics: db.schematics,
    act,
    walkIn,
    addPart,
    removePart,
    technicians,
    servicePrices: db.servicePrices,
    saveWork,
    addCharge,
    removeCharge,
    sendApproval,
    decideForCustomer,
    closeUnrepaired,
    busy: sending || refreshing,
  };
}

/* ------------------------------ Liste ------------------------------ */

type Tab = "new" | "open" | "closed" | "all";

export function ServiceRequestList({ points: serverPoints }: { points?: ServicePoint[] }) {
  const desk = useServiceDesk(serverPoints);
  const [tab, setTab] = useState<Tab>("new");
  const now = useMemo(() => new Date(), []);
  if (!desk.account) return null;
  const mine = desk.requests.filter((r) => pointOf(r) === desk.point);
  const groups: Record<Tab, ServiceRequest[]> = {
    new: mine.filter((r) => r.status === "assigned"),
    open: mine.filter(isTaken),
    closed: mine.filter((r) => r.status === "done" || r.status === "cancelled"),
    all: desk.requests,
  };
  const tabs: [Tab, string][] = [
    ["new", "Yeni (bana atanan)"],
    ["open", "Üstlendiklerim"],
    ["closed", "Bitenler"],
    ...(desk.account.kind === "center" ? ([["all", "Tümü"]] as [Tab, string][]) : []),
  ];
  const rows = [...groups[tab]].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-4xl font-semibold leading-tight">Talepler</h1>
        <Link href="/teknik-servis/talepler/yeni">
          <ServiceButton variant="quiet">Elden gelen makine için kayıt aç</ServiceButton>
        </Link>
      </div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Talepler">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`rounded-md border px-3.5 py-2 text-sm font-semibold ${tab === key ? "border-sv-ink bg-sv-ink text-white" : "border-sv-line bg-white text-sv-ink"}`}
          >
            {label} ({groups[key].length})
          </button>
        ))}
      </div>
      <ServicePanel>
        {rows.length === 0 ? (
          <p className="text-sv-steel">{tab === "new" ? "Size atanmış yeni talep yok." : "Bu listede talep yok."}</p>
        ) : (
          <ul className="divide-y divide-sv-line">
            {rows.map((r) => (
              <li key={r.id} data-servis-talebi={r.code}>
                <Link href={`/teknik-servis/talepler/${r.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-sv-sheet/60">
                  <span className="w-32 font-semibold">{r.code}</span>
                  <span className="min-w-48 flex-1">
                    {r.productName}
                    <span className="block font-mono text-xs text-sv-steel">{r.serialNumber}</span>
                  </span>
                  <span className="w-40 text-sm text-sv-steel">
                    {r.district} / {r.city}
                  </span>
                  <span className="flex flex-col items-start gap-1">
                    <ServiceStatusBadge status={r.status} />
                    {isUnanswered(r, now) && pointOf(r) === desk.point && <span className="text-xs font-semibold text-amber-700">24 saattir yanıt bekliyor</span>}
                  </span>
                  <span className="text-xs text-sv-steel">{formatDateTime(r.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </ServicePanel>
    </div>
  );
}

/* ------------------------------ Talep ------------------------------ */

export function ServiceRequestView({ id, points: serverPoints }: { id: string; points?: ServicePoint[] }) {
  const desk = useServiceDesk(serverPoints);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  if (!desk.account) return null;
  const r = desk.requests.find((x) => x.id === id);
  if (!r) return <ServiceNotice tone="info">Talep bulunamadı ya da size atanmamış.</ServiceNotice>;

  const mine = pointOf(r) === desk.point;
  const { warranty, state: warrantyState } = serialWarranty(r.serialNumber, desk.warranties, turkeyDateKey());
  const editing = mine && isWorking(r);
  const contact = seesContact(r, desk.point);
  const run = async (label: string, action: ServiceAction) => {
    setError(null);
    setDone(null);
    const answer = await desk.act(r.id, action);
    if (!answer.ok) return setError(answer.error);
    setDone(label);
    setNote("");
  };
  // Ucret onayi: onaya gonderme, musteri adina karar, onarmadan kapatma (5.2; K-153).
  const latest = latestApproval(r);
  const approvalStep = async (label: string, call: () => Promise<{ ok: true } | { ok: false; error: string }>) => {
    setError(null);
    setDone(null);
    const answer = await call();
    if (!answer.ok) return setError(answer.error);
    setDone(label);
  };
  const fact = (label: string, value: React.ReactNode) => (
    <div className="grid grid-cols-[140px_1fr] gap-3 py-1.5">
      <dt className="text-sv-steel">{label}</dt>
      <dd className="font-semibold">{value || "—"}</dd>
    </div>
  );

  return (
    <div className="max-w-5xl space-y-5" data-servis-talep-detayi={r.code}>
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/teknik-servis/talepler" className="text-sm font-semibold text-sv-steel hover:text-sv-ink">
          ← Talepler
        </Link>
        <h1 className="font-display text-3xl font-semibold">{r.code}</h1>
        <ServiceStatusBadge status={r.status} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <ServicePanel title="Makine ve arıza">
          <dl className="text-sm">
            {fact("Makine", r.productName)}
            {fact("Seri numarası", <span className="font-mono">{r.serialNumber}</span>)}
            {fact("Garanti", <WarrantyState serialNumber={r.serialNumber} warranties={desk.warranties} />)}
            {fact("Talep nedeni", r.reasons.map((x) => SERVICE_REASON_LABELS[x]).join(", "))}
            {fact("Şikayet", <span className="whitespace-pre-line font-normal">{r.complaint}</span>)}
            {fact("Konum", `${r.district} / ${r.city}`)}
          </dl>
          {warranty?.invoiceFile && seesInvoice(desk.point, warranty.serialNumber, desk.requests) && (
            <button type="button" onClick={() => openStoredFile(warranty.invoiceFile!.url)} className="mt-3 text-sm font-semibold text-zw-red-600 hover:underline">
              Faturayı aç
            </button>
          )}
        </ServicePanel>
        <ServicePanel title="Müşteri">
          {contact ? (
            <dl className="text-sm" data-musteri-bilgisi>
              {fact("Firma / Şahıs", r.companyName)}
              {fact("Yetkili kişi", r.contactName)}
              {fact("Yetkili GSM", r.contactGsm)}
              {fact("Telefon", r.phone)}
              {fact("E-posta", r.email)}
              {fact("Adres", `${r.address}, ${r.district} / ${r.city}`)}
            </dl>
          ) : (
            <p className="text-sm text-sv-steel" data-musteri-gizli>
              {mine ? "Müşterinin iletişim bilgileri talebi üstlenince görünür." : "Bu talep başka bir servis noktasında; müşterinin bilgileri o serviste görünür."}
            </p>
          )}
        </ServicePanel>
      </div>

      {mine && (r.status === "assigned" || isTaken(r)) && (
        <ServicePanel title="İşlem">
          <div className="space-y-3">
            <label htmlFor="servis-notu" className="block text-sm font-semibold">
              Not (reddetme, iptal ya da devir nedeni)
            </label>
            <textarea
              id="servis-notu"
              value={note}
              maxLength={500}
              onChange={(e) => setNote(e.target.value)}
              data-own-focus=""
              className="block min-h-20 w-full rounded-md border border-sv-line bg-white p-3 text-base outline-none focus:border-sv-tint-blue"
            />
            <div className="flex flex-wrap gap-2">
              {r.status === "assigned" && (
                <>
                  <ServiceButton disabled={desk.busy} onClick={() => void run("Talebi üstlendiniz.", { type: "accept" })}>
                    Üstlen
                  </ServiceButton>
                  <ServiceButton variant="quiet" disabled={desk.busy} onClick={() => void run("Talebi reddettiniz; sıradaki servise geçti.", { type: "reject", note })}>
                    Reddet
                  </ServiceButton>
                </>
              )}
              {isWorking(r) &&
                SERVICE_WORK_STATUSES.filter((s) => s !== r.status).map((s) => (
                  <ServiceButton key={s} variant={s === "done" ? "primary" : "quiet"} disabled={desk.busy} onClick={() => void run(`Durum: ${SERVICE_STATUS_LABELS[s]}.`, { type: "status", status: s })}>
                    {SERVICE_STATUS_LABELS[s]}
                  </ServiceButton>
                ))}
              {isWorking(r) && desk.point !== CENTER_POINT && centerOpen(desk.points) && (
                <ServiceButton variant="quiet" disabled={desk.busy} onClick={() => void run("Talep merkez servise devredildi.", { type: "transfer", note })}>
                  Merkez servise devret
                </ServiceButton>
              )}
              {isTaken(r) && (
                <ServiceButton variant="quiet" disabled={desk.busy} onClick={() => void run("Talep iptal edildi.", { type: "cancel", note })}>
                  İptal et
                </ServiceButton>
              )}
            </div>
            {isWorking(r) && r.work?.coverage === "paid" && (
              <div className="flex flex-wrap items-center gap-3 rounded-md border border-sv-line bg-sv-sheet/60 p-3" data-onaya-gonder>
                <p className="text-sm">
                  Garanti dışı iş: onarım müşterinin onayından sonra yapılır; iş, onaylanan liste değişmeden tamamlanır.
                  {latest?.decision === "approved" && " Son liste onaylandı."}
                  {latest?.decision === "rejected" && " Müşteri son listeyi reddetti."}
                </p>
                <ServiceButton disabled={desk.busy} onClick={() => void approvalStep("Liste müşteriye onaya gönderildi.", () => desk.sendApproval(r.id))}>
                  Müşteriye onaya gönder
                </ServiceButton>
                {latest?.decision === "rejected" && (
                  <ServiceButton
                    variant="quiet"
                    disabled={desk.busy}
                    onClick={() => {
                      if (window.confirm("İş onarılmadan kapatılsın mı? Talep “İptal” olur; müşteri nedeni görür.")) void approvalStep("İş onarılmadan kapatıldı.", () => desk.closeUnrepaired(r.id));
                    }}
                  >
                    Onarmadan kapat
                  </ServiceButton>
                )}
              </div>
            )}
            {r.status === "price-pending" && latest && <CustomerDecisionForm busy={desk.busy} onDecide={(decision, channel) => approvalStep(decision === "approved" ? "Müşterinin onayı işlendi." : "Müşterinin reddi işlendi.", () => desk.decideForCustomer(r.id, latest.id, decision, channel))} />}
            {error && <ServiceNotice tone="danger">{error}</ServiceNotice>}
            {done && <ServiceNotice tone="success">{done}</ServiceNotice>}
          </div>
        </ServicePanel>
      )}
      {!mine && done && <ServiceNotice tone="success">{done}</ServiceNotice>}

      <ServicePanel title="İş kaydı">
        <WorkRecord
          key={`${r.id}-${editing}`}
          request={r}
          warrantyState={warrantyState}
          technicians={desk.technicians}
          busy={desk.busy}
          {...(editing ? { onSave: (input: WorkInput) => desk.saveWork(r.id, input) } : {})}
        />
      </ServicePanel>

      <ServicePanel title="Maliyet listesi">
        <div className="space-y-5">
          <div>
            <h3 className="mb-2 text-sm font-bold">Parçalar</h3>
            <CostList
              request={r}
              spareParts={desk.spareParts}
              schematics={desk.schematics}
              busy={desk.busy}
              {...(editing ? { onAdd: (input: PartInput) => desk.addPart(r.id, input), onRemove: (lineId: string) => desk.removePart(r.id, lineId) } : {})}
            />
          </div>
          <div>
            <h3 className="mb-2 text-sm font-bold">İşçilik, kurulum ve yol</h3>
            <ChargeList
              request={r}
              prices={desk.servicePrices}
              busy={desk.busy}
              {...(editing ? { onAdd: (input: ChargeInput) => desk.addCharge(r.id, input), onRemove: (lineId: string) => desk.removeCharge(r.id, lineId) } : {})}
            />
          </div>
          <CostSummary request={r} />
        </div>
      </ServicePanel>

      <ServicePanel title="Ücret onayı">
        <ApprovalHistory request={r} />
      </ServicePanel>

      <ServicePanel title="Değişiklik kaydı">
        <ServiceHistory events={r.events} points={desk.points} />
      </ServicePanel>
    </div>
  );
}

/** Liste musterinin onayindayken servis musteri adina karari isler (telefonla ya da yuz yuze). */
function CustomerDecisionForm({ busy, onDecide }: { busy: boolean; onDecide: (decision: ApprovalDecision, channel: "phone" | "in-person") => Promise<void> }) {
  const [channel, setChannel] = useState<"phone" | "in-person" | "">("");
  return (
    <div className="space-y-2 rounded-md border border-amber-200 bg-amber-50 p-3" data-musteri-adina>
      <p className="text-sm">Liste müşterinin onayını bekliyor; bu sırada değiştirilemez. Müşteri kararını size bildirdiyse buradan işleyin.</p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm font-semibold">
          Nasıl bildirdi
          <select value={channel} onChange={(e) => setChannel(e.target.value as "phone" | "in-person" | "")} className="ml-2 h-10 rounded-md border border-sv-line bg-white px-2">
            <option value="">Seçin</option>
            <option value="phone">Telefonla</option>
            <option value="in-person">Yüz yüze</option>
          </select>
        </label>
        {/* Kanal secilmeden dugmeler kapali (Not 5.1); sunucu da bos kanali reddeder. */}
        <ServiceButton disabled={busy || !channel} onClick={() => channel && void onDecide("approved", channel)}>
          Müşteri onayladı
        </ServiceButton>
        <ServiceButton variant="quiet" disabled={busy || !channel} onClick={() => channel && void onDecide("rejected", channel)}>
          Müşteri reddetti
        </ServiceButton>
      </div>
    </div>
  );
}

/* ------------------------------ Elden gelen makine ------------------------------ */

const EMPTY = {
  serialNumber: "",
  categorySlug: "",
  productId: "",
  complaint: "",
  companyName: "",
  contactName: "",
  contactGsm: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  district: "",
};

/**
 * Musteri makineyi servise elden getirdiyse kaydi servis acar: kayit o
 * servisin ustlendigi is olarak baslar (atama ve ustlenme adimi yok).
 */
export function ServiceWalkInForm() {
  const desk = useServiceDesk();
  const db = useDatabase();
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [reasons, setReasons] = useState<ServiceReason[]>(["onarim"]);
  const [error, setError] = useState<string | null>(null);
  const set = (key: keyof typeof EMPTY, value: string) => setForm((f) => ({ ...f, [key]: value }));
  if (!desk.account) return null;

  // Seri numarasi satis kayitlarindaysa (demo modu) model oradan gelir; sunucu da ayni kurali uygular.
  const sold = db.machineSerials.find((m) => normalizeSerial(m.serialNumber) === normalizeSerial(form.serialNumber));
  const soldProduct = sold?.productId ? db.products.find((p) => p.id === sold.productId && isServiceableProduct(p)) : undefined;
  const machines = db.categories.filter((c) => c.section === "ekipmanlar");
  // Yayindaki ve satistan kalkmis makineler; taslak yok (KARARLAR K-169).
  const models = db.products.filter((p) => isServiceableProduct(p) && p.categorySlug === form.categorySlug);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const product = soldProduct ?? db.products.find((p) => p.id === form.productId);
    if (!form.serialNumber.trim()) return setError("Makinenin seri numarasını yazın.");
    if (!product && !SERVER_DATA) return setError("Makinenin modelini seçin.");
    if (reasons.length === 0) return setError("En az bir talep nedeni seçin.");
    const answer = await desk.walkIn({
      ...form,
      serialNumber: normalizeSerial(form.serialNumber),
      categorySlug: product?.categorySlug ?? form.categorySlug,
      productId: product?.id ?? form.productId,
      productName: product?.name ?? "",
      reasons,
    });
    if (!answer.ok) return setError(answer.error);
    router.push(answer.id ? `/teknik-servis/talepler/${answer.id}` : "/teknik-servis/talepler");
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="max-w-3xl space-y-5" data-elden-kayit>
      <div>
        <h1 className="font-display text-4xl font-semibold leading-tight">Elden gelen makine</h1>
        <p className="mt-2 text-sv-steel">Müşteri makineyi servisinize getirdiyse kaydı burada açın; kayıt sizin üstlendiğiniz iş olarak başlar.</p>
      </div>
      <ServicePanel title="Makine">
        <div className="grid gap-4 sm:grid-cols-2">
          <ServiceField label="Seri Numarası" required value={form.serialNumber} onChange={(e) => set("serialNumber", e.target.value)} />
          {soldProduct ? (
            <p className="self-end text-sm text-sv-steel">Makine kayıtlarımızda: {soldProduct.name}.</p>
          ) : (
            <>
              <label className="block text-sm font-semibold">
                Makine Türü
                <select required className="mt-1.5 block h-12 w-full rounded-md border border-sv-line bg-white px-3" value={form.categorySlug} onChange={(e) => setForm((f) => ({ ...f, categorySlug: e.target.value, productId: "" }))}>
                  <option value="">Seçin</option>
                  {machines.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-semibold">
                Model
                <select required className="mt-1.5 block h-12 w-full rounded-md border border-sv-line bg-white px-3" value={form.productId} onChange={(e) => set("productId", e.target.value)}>
                  <option value="">Seçin</option>
                  {models.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>
        <fieldset className="mt-4">
          <legend className="mb-1.5 text-sm font-semibold">Talep nedeni</legend>
          <div className="flex flex-wrap gap-4">
            {SERVICE_REASONS.map((x) => (
              <label key={x} className="inline-flex items-center gap-2 text-sm">
                <input type="checkbox" checked={reasons.includes(x)} onChange={() => setReasons((list) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]))} />
                {SERVICE_REASON_LABELS[x]}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="mt-4 block text-sm font-semibold">
          Şikayet
          <textarea required maxLength={400} value={form.complaint} onChange={(e) => set("complaint", e.target.value)} className="mt-1.5 block min-h-20 w-full rounded-md border border-sv-line bg-white p-3" />
        </label>
      </ServicePanel>
      <ServicePanel title="Müşteri">
        <div className="grid gap-4 sm:grid-cols-2">
          <ServiceField label="Firma / Şahıs Adı" required value={form.companyName} onChange={(e) => set("companyName", e.target.value)} />
          <ServiceField label="Yetkili Kişi" required value={form.contactName} onChange={(e) => set("contactName", e.target.value)} />
          <ServiceField label="Yetkili Kişi GSM" required value={form.contactGsm} onChange={(e) => set("contactGsm", e.target.value)} />
          <ServiceField label="Telefon" required value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          <ServiceField label="E-posta" type="email" required value={form.email} onChange={(e) => set("email", e.target.value)} />
          <ServiceField label="Adres" required value={form.address} onChange={(e) => set("address", e.target.value)} />
          <label className="block text-sm font-semibold">
            İl
            <select required className="mt-1.5 block h-12 w-full rounded-md border border-sv-line bg-white px-3" value={form.city} onChange={(e) => set("city", e.target.value)}>
              <option value="">Seçin</option>
              {PROVINCE_NAMES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <ServiceField label="İlçe" required value={form.district} onChange={(e) => set("district", e.target.value)} />
        </div>
      </ServicePanel>
      {error && <ServiceNotice tone="danger">{error}</ServiceNotice>}
      <ServiceButton type="submit" disabled={desk.busy}>
        Kaydı aç
      </ServiceButton>
    </form>
  );
}
