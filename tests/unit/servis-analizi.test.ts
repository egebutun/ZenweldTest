import { describe, expect, it } from "vitest";
import { UNREPAIRED_NOTE, type ServicePartLine, type ServiceRequest, type ServiceRequestEvent } from "@zenweld/data";
import { serviceDashboard, type ServiceDashboardData } from "@/lib/service-stats";

/*
 * Panel ana sayfasi › Teknik Servis sekmesi (7. asama; docs/IS-KURALLARI.md
 * › Teknik servis analizi; KARARLAR K-135, K-148, K-156, K-157).
 */

/** 07.11.2026 10:00 Turkiye saati; "Hafta" 1–7 Kasım. */
const now = new Date("2026-11-07T10:00:00+03:00");
const H = 3_600_000;
const iso = (local: string, plusHours = 0) => new Date(Date.parse(`${local}+03:00`) + plusHours * H).toISOString();

const ev = (at: string, action: ServiceRequestEvent["action"], status: ServiceRequestEvent["status"], point?: string, note?: string): ServiceRequestEvent => ({
  at,
  actor: "x",
  action,
  status,
  ...(point ? { point } : {}),
  ...(note ? { note } : {}),
});

const part = (id: string, code: string, reason: ServicePartLine["reason"], quantity = 1): ServicePartLine => ({
  id,
  code,
  name: code === "YP-1" ? "Dijital panel" : "Fan",
  unitPrice: 1000,
  quantity,
  reason,
  at: iso("2026-11-03T12:00:00"),
  actor: "Servis · Usta",
});

let seq = 0;
/** Siteden gelen, d1'e atanan, 2 saatte ustlenilen, 26 saatte tamamlanan talep. */
function done(created: string, patch: Partial<ServiceRequest> = {}): ServiceRequest {
  const id = `r${++seq}`;
  return {
    id,
    code: `SRV-${id}`,
    status: "done",
    categorySlug: "k",
    productId: "m1",
    productName: "Model 1",
    reasons: ["onarim"],
    complaint: "",
    companyName: "Gizli Firma",
    address: "Gizli adres",
    city: "Konya",
    district: "",
    email: "gizli@ornek.com",
    phone: "05551112233",
    contactName: "Gizli Kişi",
    contactGsm: "05551112233",
    serviceDealerId: "d1",
    origin: "site",
    createdAt: iso(created),
    updatedAt: iso(created, 26),
    events: [
      ev(iso(created), "created", "received"),
      ev(iso(created, 1), "assigned", "assigned", "d1"),
      ev(iso(created, 2), "accepted", "accepted", "d1"),
      ev(iso(created, 26), "status", "done", "d1"),
    ],
    ...patch,
  } as ServiceRequest;
}

function data(requests: ServiceRequest[], extra: Partial<ServiceDashboardData> = {}): ServiceDashboardData {
  return { serviceRequests: requests, warranties: [], machineSerials: [], dealers: [{ id: "d1", name: "Konya Servis" }, { id: "d2", name: "Ankara Servis" }], ...extra };
}

describe("özet şeridi", () => {
  it("gelen talep, açık iş, ortalama üstlenme ve tamir süresi; servisin açtığı kayıt üstlenme süresine girmez", () => {
    const own = done("2026-11-04T09:00:00", {
      origin: "service",
      events: [ev(iso("2026-11-04T09:00:00"), "created", "accepted", "d1"), ev(iso("2026-11-04T09:00:00", 10), "status", "done", "d1")],
    });
    const open = done("2026-11-05T09:00:00", { status: "assigned", assignedAt: iso("2026-11-05T09:00:00", 1), events: [ev(iso("2026-11-05T09:00:00", 1), "assigned", "assigned", "d1")] });
    const s = serviceDashboard(data([done("2026-11-02T09:00:00"), done("2026-11-03T09:00:00"), own, open]), "week", now);
    expect(s.kpis.incoming).toMatchObject({ value: 4, prev: 0 });
    expect(s.kpis.open).toBe(1);
    // Yanitsiz: atanali 24 saatten fazla, ustlenilmemis.
    expect(s.kpis.unanswered).toBe(1);
    expect(s.kpis.toAccept.value).toBe(120);
    // Tamir: ustlenmeden tamamlanmaya (24 saat); servisin kaydinda 10 saat.
    expect(s.kpis.toFinish.value).toBe(Math.round((24 * 60 * 2 + 10 * 60) / 3));
    expect(s.pipeline.find((p) => p.status === "assigned")?.count).toBe(1);
  });

  it("hakediş ve müşteriden alınacak dönemde tamamlanan işlerden; garantili iş oranı garanti kararı verilmiş işlerde", () => {
    const charge = { id: "c", kind: "operation" as const, name: "Arıza tespiti", customerUnit: 750, serviceUnit: 600, quantity: 1, at: iso("2026-11-03T12:00:00"), actor: "x" };
    const s = serviceDashboard(
      data([
        done("2026-11-02T09:00:00", { work: { coverage: "warranty" }, parts: [part("a", "YP-1", "uretim-hatasi")], charges: [charge] }),
        done("2026-11-03T09:00:00", { work: { coverage: "paid" }, charges: [charge] }),
        done("2026-11-03T10:00:00"),
      ]),
      "week",
      now,
    );
    expect(s.kpis.zenweldPays.value).toBe(1600);
    expect(s.kpis.customerPays.value).toBe(750);
    expect(s.kpis.warrantyShare.value).toBe(0.5);
  });
});

describe("parça değişimleri (K-148, K-156)", () => {
  it("aynı işte aynı parça bir kez sayılır; adet sayılmaz", () => {
    const s = serviceDashboard(
      data([
        done("2026-11-02T09:00:00", { parts: [part("a", "YP-1", "uretim-hatasi", 2), part("b", "YP-1", "uretim-hatasi")] }),
        done("2026-11-03T09:00:00", { parts: [part("c", "YP-1", "uretim-hatasi"), part("d", "YP-2", "toz")] }),
      ]),
      "week",
      now,
    );
    expect(s.parts.rows.map((r) => [r.model, r.code, r.reason, r.effect, r.jobs])).toEqual([
      ["Model 1", "YP-1", "uretim-hatasi", "covered", 2],
      ["Model 1", "YP-2", "toz", "not-covered", 1],
    ]);
    expect(s.parts.top).toEqual([
      { code: "YP-1", name: "Dijital panel", jobs: 2, models: 1 },
      { code: "YP-2", name: "Fan", jobs: 1, models: 1 },
    ]);
    expect(s.parts.jobs).toBe(2);
  });

  it("ücreti reddedilip onarılmadan kapanan, iptal edilen ve bitmemiş işlerin parçaları sayılmaz", () => {
    const created = "2026-11-02T09:00:00";
    const unrepaired = done(created, {
      status: "cancelled",
      parts: [part("x", "YP-9", "darbe")],
      events: [ev(iso(created, 2), "accepted", "accepted", "d1"), ev(iso(created, 30), "closed-unrepaired", "cancelled", "d1", UNREPAIRED_NOTE)],
    });
    const cancelled = done(created, { status: "cancelled", parts: [part("y", "YP-9", "darbe")], events: [ev(iso(created, 30), "cancelled", "cancelled", "d1")] });
    const working = done(created, { status: "in-progress", parts: [part("z", "YP-9", "darbe")] });
    const s = serviceDashboard(data([unrepaired, cancelled, working]), "week", now);
    expect(s.parts.rows).toEqual([]);
    // Onarilmadan kapanan, diger iptallerden ayri sayilir.
    expect(s.flow.closed).toEqual({ done: 0, unrepaired: 1, cancelled: 1 });
    expect(s.approval.unrepaired).toBe(1);
  });
});

describe("servis noktaları ve teknisyenler", () => {
  it("atanan, üstlenme oranı ve yanıt süresi atama olaylarından; ret eden nokta da sayılır", () => {
    const created = "2026-11-03T09:00:00";
    const moved = done(created, {
      events: [
        ev(iso(created), "created", "received"),
        ev(iso(created, 1), "assigned", "assigned", "d2"),
        ev(iso(created, 4), "rejected", "assigned", "d2"),
        ev(iso(created, 5), "assigned", "assigned", "d1"),
        ev(iso(created, 6), "accepted", "accepted", "d1"),
        ev(iso(created, 30), "status", "done", "d1"),
      ],
      work: { technician: "Okan", laborMinutes: 90 },
    });
    const s = serviceDashboard(data([moved, done("2026-11-04T09:00:00", { work: { technician: "Okan", laborMinutes: 30 } })]), "week", now);
    const d1 = s.points.find((p) => p.id === "d1")!;
    const d2 = s.points.find((p) => p.id === "d2")!;
    expect(d1).toMatchObject({ name: "Konya Servis", assigned: 2, accepted: 2, rejected: 0, acceptRate: 1, avgResponse: 60, done: 2 });
    expect(d2).toMatchObject({ name: "Ankara Servis", assigned: 1, accepted: 0, rejected: 1, acceptRate: 0, avgResponse: 180, done: 0 });
    expect(s.technicians).toEqual([{ name: "Okan", point: "Konya Servis", jobs: 2, minutes: 120, avgMinutes: 60 }]);
  });
});

describe("modeller, ücret onayı, garanti, nedenler", () => {
  it("modele göre arıza: dönemde açılan onarım talepleri; 100 makinede oran seri numarası kayıtlarından", () => {
    const s = serviceDashboard(
      data([done("2026-11-02T09:00:00"), done("2026-11-03T09:00:00", { reasons: ["bakim"] }), done("2026-11-03T09:00:00", { productId: "m2", productName: "Model 2" })], {
        machineSerials: [{ productId: "m1" }, { productId: "m1" }, { productId: "m1" }, { productId: "m1" }, {}],
      }),
      "week",
      now,
    );
    expect(s.models).toEqual([
      { productId: "m1", name: "Model 1", repairs: 1, requests: 2, sold: 4, per100: 25 },
      { productId: "m2", name: "Model 2", repairs: 1, requests: 1, sold: 0, per100: null },
    ]);
    expect(s.reasons.find((r) => r.reason === "onarim")?.count).toBe(2);
    expect(s.cities).toEqual([{ name: "Konya", count: 3 }]);
  });

  it("ücret onayı: dönemde gönderilen listeler, kararlar ve ortalama karar süresi", () => {
    const approval = (sent: string, decision?: "approved" | "rejected", hours = 0) => ({
      id: `a${++seq}`,
      sentAt: iso(sent),
      sentBy: "x",
      lines: [],
      total: 1000,
      ...(decision ? { decision, decidedAt: iso(sent, hours), decidedBy: "Müşteri", channel: "site" as const } : {}),
    });
    const s = serviceDashboard(
      data([
        done("2026-11-02T09:00:00", {
          approvals: [approval("2026-11-02T12:00:00", "rejected", 1), approval("2026-11-03T12:00:00", "approved", 3), approval("2026-11-06T12:00:00")],
        }),
      ]),
      "week",
      now,
    );
    expect(s.approval).toEqual({ sent: 3, approved: 1, rejected: 1, waiting: 1, approvedTotal: 1000, avgDecision: 120, unrepaired: 0 });
  });

  it("garanti: dönemde yeni kayıt ve karar; Fatura Kontrol bekleyen şu an", () => {
    const s = serviceDashboard(
      data([], {
        warranties: [
          { registeredAt: iso("2026-11-02T09:00:00"), check: "pending" },
          { registeredAt: iso("2026-11-02T09:00:00"), check: "approved", checkedAt: iso("2026-11-03T09:00:00") },
          { registeredAt: iso("2026-01-02T09:00:00"), check: "rejected", checkedAt: iso("2026-11-03T09:00:00") },
          { registeredAt: iso("2026-01-02T09:00:00"), check: "invoice-requested" },
          { registeredAt: iso("2026-01-02T09:00:00") },
        ],
      }),
      "week",
      now,
    );
    expect(s.warranty).toMatchObject({ pending: 1, invoiceRequested: 1, approved: 1, rejected: 1 });
    expect(s.warranty.registered.value).toBe(2);
  });

  it("sonuçta müşterinin adı, e-postası, telefonu ve adresi yoktur", () => {
    const json = JSON.stringify(serviceDashboard(data([done("2026-11-02T09:00:00")]), "week", now));
    for (const secret of ["Gizli Firma", "Gizli adres", "gizli@ornek.com", "05551112233", "Gizli Kişi"]) expect(json).not.toContain(secret);
  });
});
