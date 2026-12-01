import {
  CENTER_NAME,
  CENTER_POINT,
  PART_CHANGE_REASON_LABELS,
  PART_REASON_WARRANTY,
  SERVICE_REASON_LABELS,
  isOpenRequest,
  isUnanswered,
  pointOf,
  requestDurations,
  serviceCosts,
  type Dealer,
  type MachineSerial,
  type PartChangeReason,
  type ReasonWarrantyEffect,
  type ServiceReason,
  type ServiceRequest,
  type ServiceRequestStatus,
  type WarrantyRecord,
} from "@zenweld/data";
import {
  average,
  binned,
  inPeriod,
  inPrevPeriod,
  makeRange,
  metricOf,
  ratio,
  round2,
  sum,
  top,
  type RangeKey,
} from "./admin-stats";

/**
 * YONETIM PANELI ANA SAYFASI — TEKNIK SERVIS SEKMESI (7. asama; K-135, K-157)
 *
 * Teknik servis modulunun analizi; yalnizca Zenweld gorur (servis
 * panelinde yoktur). Donem secimi Ana site sekmesiyle ortaktir
 * (lib/admin-stats.ts › makeRange). Kurallar: docs/IS-KURALLARI.md ›
 * Teknik servis analizi.
 *
 * - Gelen talep: talebin acildigi an. Tamamlanan: son "Tamamlandı" olayi.
 * - Sureler talep detayindakiyle ayni (requestDurations): ustlenme talepten
 *   ilk ustlenmeye (servisin kendi actigi talepler haric; onlar hic
 *   atanmadi), tamir ilk ustlenmeden tamamlanmaya.
 * - Tutarlar (hakedis, musteriden alinacak) donemde tamamlanan islerin
 *   maliyet listesinden (serviceCosts; TL, KDV dahil).
 * - Parca raporu donemde tamamlanan islerden: iptal edilen ve onarilmadan
 *   kapanan isler sayilmaz (K-148); ayni iste ayni parca bir kez sayilir
 *   (K-156).
 *
 * Hesap tek yerdedir: demo modunda tarayicida, veritabani modunda sunucuda.
 * Sonucta musterinin adi, e-postasi, telefonu ve adresi yoktur.
 */

export type ServiceDashboardData = {
  serviceRequests: ServiceRequest[];
  warranties: Pick<WarrantyRecord, "registeredAt" | "check" | "checkedAt">[];
  machineSerials: Pick<MachineSerial, "productId">[];
  dealers: Pick<Dealer, "id" | "name">[];
};

type Request = ServiceRequest;

/** Acik islerin hatti: kapanmamis durumlar, akis sirasiyla. */
export const OPEN_STAGES: { status: ServiceRequestStatus; label: string }[] = [
  { status: "received", label: "Servis atanmadı" },
  { status: "assigned", label: "Servisin yanıtı bekleniyor" },
  { status: "accepted", label: "Servis üstlendi" },
  { status: "inspecting", label: "İnceleniyor" },
  { status: "price-pending", label: "Ücret onayı bekleniyor" },
  { status: "in-progress", label: "İşlemde" },
];

/** Talebin son "Tamamlandı" ani; tamamlanmamissa yok. */
const doneAt = (r: Request) => (r.status === "done" ? (r.events ?? []).filter((e) => e.status === "done").at(-1)?.at : undefined);
/** Iptal ani ve onarilmadan mi kapandi (ucreti reddedildi; K-153). */
const cancelOf = (r: Request) => {
  if (r.status !== "cancelled") return undefined;
  const last = (r.events ?? []).filter((e) => e.status === "cancelled").at(-1);
  return last ? { at: last.at, unrepaired: last.action === "closed-unrepaired" } : undefined;
};
/** Ilk ustlenme ani; servisin kendi actigi talepte yok (hic atanmadi). */
const acceptedAt = (r: Request) => (r.origin === "service" ? undefined : (r.events ?? []).find((e) => e.status === "accepted")?.at);

const minutesBetween = (from: string, to: string) => Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 60_000));
const avgRound = (xs: number[]) => {
  const a = average(xs);
  return a === null ? null : Math.round(a);
};

export function serviceDashboard(data: ServiceDashboardData, rangeKey: RangeKey, now: Date) {
  const range = makeRange(rangeKey, now);
  const cur = (iso: string | undefined) => inPeriod(range, iso);
  const prev = (iso: string | undefined) => inPrevPeriod(range, iso);
  const requests = data.serviceRequests;
  const pointName = (id: string) => (id === CENTER_POINT ? CENTER_NAME : (data.dealers.find((d) => d.id === id)?.name ?? "Silinmiş servis noktası"));

  const doneCur = requests.filter((r) => cur(doneAt(r)));
  const donePrev = requests.filter((r) => prev(doneAt(r)));
  const costs = new Map(requests.map((r) => [r.id, serviceCosts(r)]));
  const zenweld = (r: Request) => costs.get(r.id)!.zenweldPays ?? 0;
  const customer = (r: Request) => costs.get(r.id)!.customerPays ?? 0;

  /* 1. Ozet */
  const incomingBins = binned(range, requests, (r) => r.createdAt);
  const doneBins = binned(range, requests, doneAt);
  const zenweldBins = binned(range, requests, doneAt, zenweld);
  const customerBins = binned(range, requests, doneAt, customer);
  const toAcceptOf = (rs: Request[]) => avgRound(rs.map((r) => requestDurations(r).toAccept).filter((m): m is number => m !== undefined));
  const toFinishOf = (rs: Request[]) => avgRound(rs.map((r) => requestDurations(r).toFinish).filter((m): m is number => m !== undefined));
  const warrantyShareOf = (rs: Request[]) => {
    const decided = rs.filter((r) => r.work?.coverage);
    return ratio(decided.filter((r) => r.work!.coverage === "warranty").length, decided.length);
  };
  const kpis = {
    incoming: metricOf(incomingBins),
    open: requests.filter(isOpenRequest).length,
    unanswered: requests.filter((r) => isUnanswered(r, now)).length,
    toAccept: { value: toAcceptOf(requests.filter((r) => cur(acceptedAt(r)))), prev: toAcceptOf(requests.filter((r) => prev(acceptedAt(r)))) },
    toFinish: { value: toFinishOf(doneCur), prev: toFinishOf(donePrev) },
    warrantyShare: { value: warrantyShareOf(doneCur), prev: warrantyShareOf(donePrev) },
    zenweldPays: metricOf(zenweldBins),
    customerPays: metricOf(customerBins),
  };

  /* 2. Gelen ve tamamlanan; donemde kapananlar */
  const closedCur = requests.map(cancelOf).filter((c) => c && cur(c.at));
  const flow = {
    incoming: incomingBins.cur,
    done: doneBins.cur,
    closed: {
      done: doneCur.length,
      unrepaired: closedCur.filter((c) => c!.unrepaired).length,
      cancelled: closedCur.filter((c) => !c!.unrepaired).length,
    },
  };

  /* 3. Acik isler (su an) */
  const pipeline = OPEN_STAGES.map((s) => ({ ...s, count: requests.filter((r) => r.status === s.status).length }));

  /* 4. Servis noktalari */
  type PointRow = {
    id: string;
    assigned: number;
    accepted: number;
    rejected: number;
    response: number[];
    done: number;
    finish: number[];
    open: number;
    unanswered: number;
    zenweldPays: number;
  };
  const points = new Map<string, PointRow>();
  const pointRow = (id: string) => {
    let row = points.get(id);
    if (!row) {
      row = { id, assigned: 0, accepted: 0, rejected: 0, response: [], done: 0, finish: [], open: 0, unanswered: 0, zenweldPays: 0 };
      points.set(id, row);
    }
    return row;
  };
  for (const r of requests) {
    const events = r.events ?? [];
    events.forEach((e, i) => {
      if (e.action !== "assigned" || !e.point || !cur(e.at)) return;
      const row = pointRow(e.point);
      row.assigned += 1;
      // Atamadan sonra ayni noktanin ilk yaniti: ustlendi ya da reddetti.
      const answer = events.slice(i + 1).find((x) => x.point === e.point && (x.action === "accepted" || x.action === "rejected"));
      if (!answer) return;
      if (answer.action === "accepted") row.accepted += 1;
      else row.rejected += 1;
      row.response.push(minutesBetween(e.at, answer.at));
    });
    const point = pointOf(r);
    if (!point) continue;
    if (isOpenRequest(r)) pointRow(point).open += 1;
    if (isUnanswered(r, now)) pointRow(point).unanswered += 1;
    if (cur(doneAt(r))) {
      const row = pointRow(point);
      row.done += 1;
      row.zenweldPays += zenweld(r);
      const finish = requestDurations(r).toFinish;
      if (finish !== undefined) row.finish.push(finish);
    }
  }
  const pointRows = [...points.values()]
    .map((p) => ({
      id: p.id,
      name: pointName(p.id),
      center: p.id === CENTER_POINT,
      assigned: p.assigned,
      accepted: p.accepted,
      rejected: p.rejected,
      acceptRate: ratio(p.accepted, p.accepted + p.rejected),
      avgResponse: avgRound(p.response),
      done: p.done,
      avgFinish: avgRound(p.finish),
      open: p.open,
      unanswered: p.unanswered,
      zenweldPays: round2(p.zenweldPays),
    }))
    .sort((a, b) => b.assigned - a.assigned || b.done - a.done || a.name.localeCompare(b.name, "tr"));

  /* 5. Teknisyenler: donemde tamamlanan isler */
  const techs = new Map<string, { name: string; point: string; jobs: number; minutes: number; timed: number }>();
  for (const r of doneCur) {
    const name = r.work?.technician;
    const point = pointOf(r);
    if (!name || !point) continue;
    const key = `${point}|${name}`;
    const row = techs.get(key) ?? { name, point, jobs: 0, minutes: 0, timed: 0 };
    row.jobs += 1;
    if (r.work?.laborMinutes !== undefined) {
      row.minutes += r.work.laborMinutes;
      row.timed += 1;
    }
    techs.set(key, row);
  }
  const technicians = [...techs.values()]
    .map((t) => ({ name: t.name, point: pointName(t.point), jobs: t.jobs, minutes: t.minutes, avgMinutes: t.timed ? Math.round(t.minutes / t.timed) : null }))
    .sort((a, b) => b.jobs - a.jobs || b.minutes - a.minutes || a.name.localeCompare(b.name, "tr"));

  /* 6. Parca degisimleri: donemde tamamlanan isler; ayni iste ayni parca bir kez (K-156) */
  const partRows = new Map<string, { productId: string; model: string; code: string; name: string; reason: PartChangeReason; jobs: Set<string> }>();
  const partTotals = new Map<string, { code: string; name: string; jobs: Set<string>; models: Set<string> }>();
  const reasonTotals = new Map<PartChangeReason, Set<string>>();
  for (const r of doneCur) {
    for (const l of r.parts ?? []) {
      const key = `${r.productId}|${l.code}|${l.reason}`;
      const row = partRows.get(key) ?? { productId: r.productId, model: r.productName, code: l.code, name: l.name, reason: l.reason, jobs: new Set<string>() };
      row.jobs.add(r.id);
      partRows.set(key, row);
      const total = partTotals.get(l.code) ?? { code: l.code, name: l.name, jobs: new Set<string>(), models: new Set<string>() };
      total.jobs.add(r.id);
      total.models.add(r.productId);
      partTotals.set(l.code, total);
      const reason = reasonTotals.get(l.reason) ?? new Set<string>();
      reason.add(r.id);
      reasonTotals.set(l.reason, reason);
    }
  }
  const effect = (reason: PartChangeReason): ReasonWarrantyEffect => PART_REASON_WARRANTY[reason];
  const parts = {
    jobs: doneCur.filter((r) => (r.parts ?? []).length > 0).length,
    rows: [...partRows.values()]
      .map((p) => ({ productId: p.productId, model: p.model, code: p.code, name: p.name, reason: p.reason, reasonLabel: PART_CHANGE_REASON_LABELS[p.reason], effect: effect(p.reason), jobs: p.jobs.size }))
      .sort((a, b) => b.jobs - a.jobs || a.model.localeCompare(b.model, "tr") || a.code.localeCompare(b.code, "tr")),
    top: [...partTotals.values()]
      .map((p) => ({ code: p.code, name: p.name, jobs: p.jobs.size, models: p.models.size }))
      .sort((a, b) => b.jobs - a.jobs || a.code.localeCompare(b.code, "tr"))
      .slice(0, 8),
    reasons: [...reasonTotals.entries()]
      .map(([reason, jobs]) => ({ reason, label: PART_CHANGE_REASON_LABELS[reason], effect: effect(reason), jobs: jobs.size }))
      .sort((a, b) => b.jobs - a.jobs || a.label.localeCompare(b.label, "tr")),
  };

  /* 7. Modele gore ariza: donemde acilan onarim talepleri; satilan makine seri numaralarindan */
  const sold = new Map<string, number>();
  for (const s of data.machineSerials) if (s.productId) sold.set(s.productId, (sold.get(s.productId) ?? 0) + 1);
  const byModel = new Map<string, { name: string; repairs: number; requests: number }>();
  for (const r of requests) {
    if (!cur(r.createdAt)) continue;
    const row = byModel.get(r.productId) ?? { name: r.productName, repairs: 0, requests: 0 };
    row.requests += 1;
    if (r.reasons.includes("onarim")) row.repairs += 1;
    byModel.set(r.productId, row);
  }
  const models = [...byModel.entries()]
    .map(([productId, m]) => {
      const machines = sold.get(productId) ?? 0;
      return { productId, name: m.name, repairs: m.repairs, requests: m.requests, sold: machines, per100: machines ? round2((m.repairs / machines) * 100) : null };
    })
    .sort((a, b) => b.repairs - a.repairs || b.requests - a.requests || a.name.localeCompare(b.name, "tr"))
    .slice(0, 10);

  /* 8. Ucret onayi: donemde musteriye gonderilen listeler */
  const approvals = requests.flatMap((r) => (r.approvals ?? []).filter((a) => cur(a.sentAt)));
  const decided = approvals.filter((a) => a.decision && a.decidedAt);
  const approval = {
    sent: approvals.length,
    approved: approvals.filter((a) => a.decision === "approved").length,
    rejected: approvals.filter((a) => a.decision === "rejected").length,
    waiting: approvals.filter((a) => !a.decision).length,
    approvedTotal: round2(sum(approvals.filter((a) => a.decision === "approved").map((a) => a.total))),
    avgDecision: avgRound(decided.map((a) => minutesBetween(a.sentAt, a.decidedAt!))),
    unrepaired: flow.closed.unrepaired,
  };

  /* 9. Garanti kayitlari */
  const warrantyBins = binned(range, data.warranties, (w) => w.registeredAt);
  const warranty = {
    registered: metricOf(warrantyBins),
    pending: data.warranties.filter((w) => w.check === "pending").length,
    invoiceRequested: data.warranties.filter((w) => w.check === "invoice-requested").length,
    approved: data.warranties.filter((w) => w.check === "approved" && cur(w.checkedAt)).length,
    rejected: data.warranties.filter((w) => w.check === "rejected" && cur(w.checkedAt)).length,
  };

  /* 10. Talep nedenleri ve iller: donemde acilan talepler */
  const incoming = requests.filter((r) => cur(r.createdAt));
  const reasons = (Object.keys(SERVICE_REASON_LABELS) as ServiceReason[])
    .map((reason) => ({ reason, label: SERVICE_REASON_LABELS[reason], count: incoming.filter((r) => r.reasons.includes(reason)).length }))
    .sort((a, b) => b.count - a.count);
  const byCity = new Map<string, number>();
  for (const r of incoming) byCity.set(r.city, (byCity.get(r.city) ?? 0) + 1);
  const cities = top([...byCity.entries()], (v) => v, 8).map(([name, count]) => ({ name, count }));

  return { range, kpis, flow, pipeline, points: pointRows, technicians, parts, models, approval, warranty, reasons, cities };
}

export type ServiceSummary = ReturnType<typeof serviceDashboard>;
