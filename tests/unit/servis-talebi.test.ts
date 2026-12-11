import { describe, expect, it, vi } from "vitest";
import { statusQueryBlocked, statusQueryFailed } from "@/lib/server/attempts";
import { forwardedClientIp, proxyCount } from "@/lib/server/client-ip";
import {
  CENTER_POINT,
  SERVICE_FLOW_ERRORS,
  SERVICE_STATUS_LIST,
  adminServiceActionError,
  applyAdminServiceAction,
  adminStatusOptions,
  applyServiceAction,
  autoAssign,
  centerOpen,
  createSeedDatabase,
  distanceKm,
  isUnanswered,
  matchesStatusQuery,
  memberServiceRequest,
  openRequestFor,
  openRequestSerials,
  reopenConflictError,
  seesContact,
  seesInvoice,
  PROVINCE_NAMES,
  PROVINCES,
  placeKey,
  pointOf,
  provinceName,
  serialWarranty,
  serviceActionError,
  serviceAssignedMail,
  serviceCandidates,
  serviceCreatedMail,
  serviceMatchText,
  servicePoints,
  serviceView,
  serviceWarrantyView,
  tookOver,
  visibleToService,
  pointFields,
  type Dealer,
  type ServicePoint,
  type ServiceRequest,
  type ServiceRequestPoint,
  type WarrantyRecord,
} from "@zenweld/data";
import { createServiceRequest, getSnapshot, mutate, runAdminServiceAction, runServiceAction, servicePointsOf } from "@zenweld/store";
import { TURKIYE_ILLERI } from "@/lib/turkiye-haritasi";

/**
 * SERVIS TALEPLERI (docs/IS-KURALLARI.md › Servis talepleri; KARARLAR K-134,
 * K-143)
 */

const dealer = (id: string, city: string, district: string, lat: number, lng: number, extra: Partial<Dealer> = {}): Dealer => ({
  id,
  name: `Servis ${id}`,
  city,
  district,
  address: "",
  phone: "",
  lat,
  lng,
  badges: ["yetkili-servis"],
  workingHours: "",
  forceDealer: false,
  active: true,
  ...extra,
});

const point = (id: string, city: string, district: string, lat?: number, lng?: number): ServicePoint => ({
  id,
  name: `Servis ${id}`,
  center: id === CENTER_POINT,
  city,
  district,
  lat,
  lng,
});

const request: ServiceRequest = {
  id: "srv-1",
  code: "SRV-2026-0042",
  status: "assigned",
  categorySlug: "mig-mag",
  productId: "p1",
  productName: "Evomig 205",
  serialNumber: "ZW-2026-100001",
  reasons: ["onarim", "bakim"],
  complaint: "Ark kesiliyor.",
  companyName: "Kaya Metal Ltd. Şti.",
  address: "Örnek Sanayi Sitesi 4. Blok No:7",
  city: "İstanbul",
  district: "Maltepe",
  email: "musteri@example.com",
  phone: "+90 532 000 00 01",
  contactName: "Mehmet Kaya",
  contactGsm: "+90 532 000 00 02",
  adminNote: "İç not",
  serviceDealerId: "d1",
  serviceCenter: false,
  assignedAt: "2026-11-10T07:01:00.000Z",
  origin: "site",
  events: [],
  createdAt: "2026-11-10T10:00:00+03:00",
  updatedAt: "2026-11-10T10:00:00+03:00",
};

/** Demo modunda acilan talebin form alanlari; seri numarasi her testte ayri. */
const demoFields = (serialNumber: string) =>
  ({
    categorySlug: "mig-mag",
    productId: "p1",
    productName: "Ürün",
    reasons: ["onarim"],
    complaint: "Ark kesiliyor",
    companyName: "Firma",
    address: "Adres",
    city: "Konya",
    district: "Selçuklu",
    email: "a@ornek.com",
    phone: "05551112233",
    contactName: "Ad",
    contactGsm: "05551112233",
    serialNumber,
  }) as Parameters<typeof createServiceRequest>[0];

const personal = [request.email, request.phone, request.contactName, request.contactGsm, request.companyName, request.address];
const at = new Date("2026-11-10T08:00:00.000Z");

describe("il listesi", () => {
  it("81 il var, her biri bir kez; haritadaki illerle aynı", () => {
    expect(PROVINCES).toHaveLength(81);
    expect(new Set(PROVINCES.map((p) => p.name)).size).toBe(81);
    expect(new Set(PROVINCES.map((p) => placeKey(p.name)))).toEqual(new Set(TURKIYE_ILLERI.map((p) => placeKey(p.name))));
  });

  it("açılır liste alfabetik (Türkçe sıra)", () => {
    expect(PROVINCE_NAMES.slice(0, 4)).toEqual(["Adana", "Adıyaman", "Afyonkarahisar", "Ağrı"]);
    expect(PROVINCE_NAMES.indexOf("Çanakkale")).toBeGreaterThan(PROVINCE_NAMES.indexOf("Burdur"));
    expect(PROVINCE_NAMES.indexOf("İstanbul")).toBeGreaterThan(PROVINCE_NAMES.indexOf("Iğdır"));
  });

  it("yazılan il büyük/küçük harf ve şapkadan bağımsız bulunur; listede yoksa null", () => {
    expect(provinceName(" istanbul ")).toBe("İstanbul");
    expect(provinceName("IĞDIR")).toBe("Iğdır");
    expect(provinceName("Hakkâri")).toBe("Hakkari");
    expect(provinceName("izmır")).toBe("İzmir");
    expect(provinceName("Ostim")).toBeNull();
    expect(provinceName("")).toBeNull();
  });

  it("kuş uçuşu uzaklık: İstanbul–Ankara il merkezleri yaklaşık 350 km", () => {
    const ist = PROVINCES.find((p) => p.name === "İstanbul")!;
    const ank = PROVINCES.find((p) => p.name === "Ankara")!;
    expect(distanceKm(ist, ank)).toBeGreaterThan(340);
    expect(distanceKm(ist, ank)).toBeLessThan(360);
  });
});

describe("servis noktaları ve en yakın nokta", () => {
  it("noktalar: yayındaki yetkili servisler ve ilk aktif merkez servis hesabı (konumuyla)", () => {
    const dealers = [
      dealer("d1", "Kocaeli", "Gebze", 40.8, 29.43),
      dealer("kapali", "İstanbul", "Maltepe", 40.93, 29.13, { active: false }),
      dealer("bayi", "İstanbul", "Maltepe", 40.93, 29.13, { badges: ["yetkili-satici"] }),
    ];
    const accounts = [
      { kind: "authorized" as const, status: "active" as const },
      { kind: "center" as const, status: "suspended" as const, city: "Ankara" },
      { kind: "center" as const, status: "active" as const, city: "İstanbul", district: "Başakşehir", lat: 41.07, lng: 28.8 },
    ];
    const points = servicePoints(dealers, accounts);
    // Atama adaylari: yayindaki yetkili servisler ve aktif merkez; ardindan yalnizca gosterim icin olanlar (6.6).
    expect(points.filter((p) => !p.retired).map((p) => p.id)).toEqual(["d1", CENTER_POINT]);
    expect(points.filter((p) => p.retired).map((p) => p.id)).toEqual(["kapali", "bayi"]);
    expect(points[1]).toMatchObject({ center: true, city: "İstanbul", district: "Başakşehir" });
    // Aktif merkez hesabi yoksa merkez yalnizca gosterim icin (adi gorunur; devir ve atama yok).
    const noCenter = servicePoints(dealers, []);
    expect(noCenter.filter((p) => !p.retired)).toHaveLength(1);
    expect(noCenter.find((p) => p.id === CENTER_POINT)).toMatchObject({ retired: true, name: "Zenweld Merkez Servis" });
    expect(centerOpen(noCenter)).toBe(false);
  });

  it("yayından kalkan bayinin süren işinde ad görünür; ona yeni talep atanmaz (kod incelemesi 6.6)", () => {
    const dealers = [dealer("d1", "Kocaeli", "Gebze", 40.8, 29.43), dealer("kapali", "İstanbul", "Maltepe", 40.93, 29.13, { active: false })];
    const points = servicePoints(dealers, []);
    // Maltepe'deki talep kapali bayiye degil, acik olana atanir; yonetici de kapali bayiye atayamaz.
    expect(serviceCandidates({ city: "İstanbul", district: "Maltepe" }, points).map((c) => c.point.id)).toEqual(["d1"]);
    expect(adminServiceActionError(request, { type: "assign", point: "kapali" }, points)).toMatch(/bulunamadı/);
    // Suren is: musteri servisin adini ve telefonunu gormeye devam eder.
    const taken: ServiceRequest = {
      ...request,
      serviceDealerId: "kapali",
      status: "in-progress",
      events: [
        { at: at.toISOString(), actor: "Sistem", action: "assigned", status: "assigned", point: "kapali" },
        { at: at.toISOString(), actor: "Kapali · Ali", action: "accepted", status: "accepted", point: "kapali" },
      ],
    };
    expect(memberServiceRequest(taken, points).service).toMatchObject({ name: "Servis kapali" });
  });

  it("önce aynı ilçe, sonra aynı il, sonra il merkezine uzaklık; konumu bilinmeyen en sonda", () => {
    const points = [
      point("uzak", "Ankara", "Yenimahalle", 39.97, 32.75),
      point("ayni-il", "İstanbul", "Başakşehir", 41.09, 28.8),
      point("ayni-ilce", "istanbul", "MALTEPE", 40.93, 29.13),
      point("yakin", "Kocaeli", "Gebze", 40.8, 29.43),
      point("konumsuz", "Sivas", "Merkez"),
    ];
    const list = serviceCandidates({ city: "İstanbul", district: "Maltepe" }, points);
    expect(list.map((c) => c.point.id)).toEqual(["ayni-ilce", "ayni-il", "yakin", "uzak", "konumsuz"]);
    expect(list.map((c) => c.match)).toEqual(["district", "city", "distance", "distance", "distance"]);
    expect(list.map((c) => serviceMatchText(c)).slice(0, 2)).toEqual(["aynı ilçe", "aynı il"]);
    expect(serviceMatchText(list[2])).toMatch(/^yaklaşık \d+ km$/);
    expect(serviceMatchText(list[4])).toBe("uzaklık bilinmiyor");
  });

  it("örnek veri: İstanbul'daki talep İstanbul'daki merkez servise, Ankara'daki talep Ostim'e gider", () => {
    const db = createSeedDatabase();
    const points = servicePoints(db.dealers, db.serviceAccounts);
    expect(serviceCandidates({ city: "İstanbul", district: "Maltepe" }, points)[0]).toMatchObject({ point: { id: CENTER_POINT }, match: "city" });
    expect(serviceCandidates({ city: "Ankara", district: "Çankaya" }, points)[0].point.id).toBe("d-ostim-kaynak");
  });
});

describe("talep gelince atama", () => {
  const points = [point("d1", "Kocaeli", "Gebze", 40.8, 29.43), point(CENTER_POINT, "İstanbul", "Başakşehir", 41.07, 28.8)];
  const fresh = { ...request, status: "received" as const, serviceDealerId: undefined, assignedAt: undefined, events: [] };

  it("en yakın noktaya kendiliğinden atanır: “Servise atandı”, atanma anı ve Sistem kaydı", () => {
    const next = autoAssign(fresh, points, at);
    expect(next).toMatchObject({ status: "assigned", serviceCenter: true, assignedAt: at.toISOString() });
    expect(pointOf(next)).toBe(CENTER_POINT);
    expect(next.events).toEqual([{ at: at.toISOString(), actor: "Sistem", action: "assigned", status: "assigned", point: CENTER_POINT }]);
  });

  it("nokta yoksa “Talep alındı” kalır (yönetici atar)", () => {
    const next = autoAssign(fresh, [], at);
    expect(next.status).toBe("received");
    expect(pointOf(next)).toBeUndefined();
    expect(next.events?.[0]).toMatchObject({ action: "assigned", status: "received" });
  });
});

describe("servisin işlemleri", () => {
  const points = [
    point("d1", "İstanbul", "Maltepe", 40.93, 29.13),
    point("d2", "Kocaeli", "Gebze", 40.8, 29.43),
    point(CENTER_POINT, "İstanbul", "Başakşehir", 41.07, 28.8),
  ];
  const by = (p: string) => ({ point: p, actor: `Servis ${p} · Ali` });

  it("yalnızca kendisine atanmış talepte işlem yapar", () => {
    expect(serviceActionError(request, { type: "accept" }, { point: "d2" }, points)).toMatch(/size atanmamış/);
    expect(serviceActionError(request, { type: "accept" }, { point: "d1" }, points)).toBeNull();
  });

  it("üstlenme: “Servis üstlendi”; iletişim bilgileri ancak bundan sonra görünür", () => {
    expect(serviceView(request, "d1").email).toBe("");
    const accepted = applyServiceAction(request, { type: "accept" }, by("d1"), points, at);
    expect(accepted.status).toBe("accepted");
    expect(accepted.events?.at(-1)).toMatchObject({ actor: "Servis d1 · Ali", action: "accepted", point: "d1" });
    const view = serviceView(accepted, "d1");
    for (const value of personal) expect(Object.values(view)).toContain(value);
    expect(view.adminNote).toBeUndefined();
    for (const value of personal) expect(Object.values(serviceView(accepted, "d2"))).not.toContain(value);
  });

  it("ret nedensiz olmaz; reddedilen talep sıradaki, reddetmemiş noktaya geçer", () => {
    expect(serviceActionError(request, { type: "reject", note: " " }, { point: "d1" }, points)).toMatch(/nedenini yazın/);
    const first = applyServiceAction(request, { type: "reject", note: "Ekip dolu" }, by("d1"), points, at);
    expect(first).toMatchObject({ status: "assigned", serviceCenter: true });
    const second = applyServiceAction(first, { type: "reject", note: "Parça yok" }, by(CENTER_POINT), points, at);
    expect(pointOf(second)).toBe("d2");
    const third = applyServiceAction(second, { type: "reject", note: "Uzak" }, by("d2"), points, at);
    expect(third.status).toBe("received");
    expect(pointOf(third)).toBeUndefined();
    expect(third.events?.filter((e) => e.action === "rejected").map((e) => e.note)).toEqual(["Ekip dolu", "Parça yok", "Uzak"]);
  });

  it("üstlenilmeden durum ilerletilemez; sonra İnceleniyor › İşlemde › Tamamlandı", () => {
    expect(serviceActionError(request, { type: "status", status: "inspecting" }, { point: "d1" }, points)).toMatch(/açık değil/);
    let r = applyServiceAction(request, { type: "accept" }, by("d1"), points, at);
    for (const status of ["inspecting", "in-progress", "done"] as const) {
      expect(serviceActionError(r, { type: "status", status }, { point: "d1" }, points)).toBeNull();
      r = applyServiceAction(r, { type: "status", status }, by("d1"), points, at);
    }
    expect(r.status).toBe("done");
    expect(serviceActionError(r, { type: "cancel", note: "x" }, { point: "d1" }, points)).toMatch(/açık değil/);
  });

  it("iptal nedenle; yetkili servis merkez servise devreder, merkez kendine devredemez", () => {
    const accepted = applyServiceAction(request, { type: "accept" }, by("d1"), points, at);
    expect(serviceActionError(accepted, { type: "cancel", note: "" }, { point: "d1" }, points)).toMatch(/İptal nedenini/);
    expect(applyServiceAction(accepted, { type: "cancel", note: "Müşteri vazgeçti" }, by("d1"), points, at).status).toBe("cancelled");
    expect(serviceActionError(accepted, { type: "transfer", note: "" }, { point: "d1" }, points)).toMatch(/Devir nedenini/);
    const moved = applyServiceAction(accepted, { type: "transfer", note: "Ana kart değişecek" }, by("d1"), points, at);
    expect(moved).toMatchObject({ status: "assigned", serviceCenter: true, serviceDealerId: undefined, assignedAt: at.toISOString() });
    expect(moved.events?.slice(-2).map((e) => e.action)).toEqual(["transferred", "assigned"]);
    const atCenter = applyServiceAction(moved, { type: "accept" }, by(CENTER_POINT), points, at);
    expect(serviceActionError(atCenter, { type: "transfer", note: "x" }, { point: CENTER_POINT }, points)).toMatch(/kendine devredemez/);
  });

  it("aktif merkez servis hesabı yoksa (hiç yok ya da askıda) talep merkeze devredilemez", () => {
    const accepted = applyServiceAction(request, { type: "accept" }, by("d1"), points, at);
    const noCenter = points.filter((p) => p.id !== CENTER_POINT);
    expect(centerOpen(points)).toBe(true);
    expect(centerOpen(noCenter)).toBe(false);
    expect(serviceActionError(accepted, { type: "transfer", note: "Ana kart" }, { point: "d1" }, noCenter)).toBe(SERVICE_FLOW_ERRORS.noCenter);
    expect(serviceActionError(accepted, { type: "transfer", note: "Ana kart" }, { point: "d1" }, points)).toBeNull();
    // Merkez servis noktasi yalnizca aktif merkez servis hesabiyla vardir.
    const center = { kind: "center" as const, city: "İstanbul", district: "Başakşehir", lat: 41.07, lng: 28.8 };
    expect(centerOpen(servicePoints([], [{ ...center, status: "active" }]))).toBe(true);
    expect(centerOpen(servicePoints([], [{ ...center, status: "suspended" }]))).toBe(false);
    expect(centerOpen(servicePoints([], []))).toBe(false);
  });

  it("demo: merkez servis hesabı askıdayken devir hata verir; talep yetkili serviste kalır", () => {
    const dealer = servicePointsOf().find((p) => !p.center);
    if (!dealer) throw new Error("örnek veride yetkili servis yok");
    const walkIn = createServiceRequest(demoFields("ZW-DEVIR-MERKEZ-1"), { point: dealer.id, actor: `${dealer.name} · Usta` });
    if (!walkIn || walkIn === "open") throw new Error("elden kayıt açılamadı");
    const centers = getSnapshot().serviceAccounts.filter((a) => a.kind === "center" && a.status === "active").map((a) => a.id);
    expect(centers.length).toBeGreaterThan(0);
    mutate((db) => {
      for (const a of db.serviceAccounts) if (centers.includes(a.id)) a.status = "suspended";
    });
    try {
      expect(runServiceAction(walkIn.id, { type: "transfer", note: "Ana kart" }, { point: dealer.id, actor: "Usta" })).toBe(SERVICE_FLOW_ERRORS.noCenter);
      expect(pointOf(getSnapshot().serviceRequests.find((r) => r.id === walkIn.id)!)).toBe(dealer.id);
    } finally {
      mutate((db) => {
        for (const a of db.serviceAccounts) if (centers.includes(a.id)) a.status = "active";
      });
    }
    const moved = runServiceAction(walkIn.id, { type: "transfer", note: "Ana kart" }, { point: dealer.id, actor: "Usta" });
    expect(typeof moved === "string" ? moved : pointOf(moved)).toBe(CENTER_POINT);
  });

  it("yetkili servis yalnızca kendi taleplerini görür; merkez servis hepsini", () => {
    expect(visibleToService(request, "d1")).toBe(true);
    expect(visibleToService(request, "d2")).toBe(false);
    expect(visibleToService(request, CENTER_POINT)).toBe(true);
  });
});

describe("üstlenme: servisin gördüğü müşteri bilgisi ve fatura, müşterinin gördüğü servis (K-134)", () => {
  const points = [
    { ...point("d1", "İstanbul", "Maltepe", 40.93, 29.13), phone: "+90 216 000 00 00" },
    point("d2", "Kocaeli", "Gebze", 40.8, 29.43),
    point(CENTER_POINT, "İstanbul", "Başakşehir", 41.07, 28.8),
  ];
  const assigned: ServiceRequest = { ...request, events: [{ at: at.toISOString(), actor: "Sistem", action: "assigned", status: "assigned", point: "d1" }] };
  const accept = (r: ServiceRequest, p: string) => applyServiceAction(r, { type: "accept" }, { point: p, actor: `Servis ${p} · Ali` }, points, at);
  const admin = (r: ServiceRequest, status: ServiceRequest["status"]) => applyAdminServiceAction(r, { type: "status", status }, "Yönetici · Ayşe", at);
  const hidden = (r: ServiceRequest, p: string) => {
    expect(seesContact(r, p)).toBe(false);
    for (const value of personal) expect(Object.values(serviceView(r, p))).not.toContain(value);
  };

  it("yönetici üstlenilmemiş talebi kapatırsa servis müşteri bilgisini, müşteri servis bilgisini görmez", () => {
    hidden(assigned, "d1");
    for (const status of ["done", "cancelled"] as const) {
      const r = admin(assigned, status);
      expect(r.status).toBe(status);
      hidden(r, "d1");
      expect(memberServiceRequest(r, points).service).toBeUndefined();
    }
  });

  it("yönetici talebi çalışma durumuna alırsa (Servis üstlendi, İnceleniyor, İşlemde) servis adına üstlenme sayılır", () => {
    for (const status of ["accepted", "inspecting", "in-progress"] as const) {
      const r = admin(assigned, status);
      expect(tookOver(r, "d1")).toBe(true);
      for (const value of personal) expect(Object.values(serviceView(r, "d1"))).toContain(value);
      expect(memberServiceRequest(r, points).service).toMatchObject({ name: "Servis d1" });
      // Sonra kapatsa da gorulmeye devam eder; baska nokta gormez.
      expect(seesContact(admin(r, "done"), "d1")).toBe(true);
      hidden(r, "d2");
    }
    // Yeniden atanirsa ustlenme bastan baslar.
    const moved = applyAdminServiceAction(admin(assigned, "in-progress"), { type: "assign", point: "d2" }, "Yönetici · Ayşe", at);
    hidden(moved, "d2");
  });

  it("servis üstlenince görür; yönetici sonra kapatsa da görmeye devam eder", () => {
    const accepted = accept(assigned, "d1");
    expect(tookOver(accepted, "d1")).toBe(true);
    for (const value of personal) expect(Object.values(serviceView(accepted, "d1"))).toContain(value);
    expect(memberServiceRequest(accepted, points).service).toMatchObject({ name: "Servis d1", phone: "+90 216 000 00 00" });
    const done = admin(accepted, "done");
    expect(seesContact(done, "d1")).toBe(true);
    expect(memberServiceRequest(done, points).service).toMatchObject({ name: "Servis d1" });
    // Iptal edilen talepte musteri servis bilgisini gormez (onceki gibi).
    expect(memberServiceRequest(admin(accepted, "cancelled"), points).service).toBeUndefined();
    // Baska nokta ve merkez (Tümü listesi) gormez.
    hidden(accepted, "d2");
    hidden(accepted, CENTER_POINT);
  });

  it("yeniden atanan talepte üstlenme baştan: yeni nokta (ya da aynı nokta) üstlenene kadar görünmez", () => {
    const accepted = accept(assigned, "d1");
    const toD2 = applyAdminServiceAction(accepted, { type: "assign", point: "d2" }, "Yönetici · Ayşe", at);
    hidden(toD2, "d1");
    hidden(toD2, "d2");
    expect(memberServiceRequest(toD2, points).service).toBeUndefined();
    const backToD1 = applyAdminServiceAction(toD2, { type: "assign", point: "d1" }, "Yönetici · Ayşe", at);
    hidden(backToD1, "d1");
    expect(seesContact(accept(backToD1, "d1"), "d1")).toBe(true);
    // Yonetici calisma durumuna alirsa da (servis adina ustlenme).
    expect(seesContact(admin(backToD1, "in-progress"), "d1")).toBe(true);
    // Yonetici talebi "Servise atandı"ya geri alirsa da servis yeniden ustlenir.
    hidden(admin(accepted, "assigned"), "d1");
  });

  it("devredilen talebi merkez üstlenince merkez görür; devreden servis artık görmez", () => {
    const moved = applyServiceAction(accept(assigned, "d1"), { type: "transfer", note: "Ana kart" }, { point: "d1", actor: "Servis d1 · Ali" }, points, at);
    hidden(moved, "d1");
    hidden(moved, CENTER_POINT);
    const atCenter = accept(moved, CENTER_POINT);
    expect(seesContact(atCenter, CENTER_POINT)).toBe(true);
    hidden(atCenter, "d1");
    expect(memberServiceRequest(atCenter, points).service).toMatchObject({ name: "Servis merkez" });
  });

  it("servisin elden açtığı kayıt üstlenilmiş başlar", () => {
    const walkIn: ServiceRequest = {
      ...request,
      status: "accepted",
      origin: "service",
      events: [{ at: at.toISOString(), actor: "Servis d1 · Ali", action: "created", status: "accepted", point: "d1" }],
    };
    expect(seesContact(walkIn, "d1")).toBe(true);
    expect(memberServiceRequest(walkIn, points).service).toMatchObject({ name: "Servis d1" });
    hidden(walkIn, "d2");
  });

  it("fatura: merkez servis her talepte açar; yetkili servis yalnızca bu makinede üstlendiği talep varsa", () => {
    const serial = " zw-2026-100001 ";
    expect(seesInvoice("d1", serial, [assigned])).toBe(false);
    expect(seesInvoice("d1", serial, [admin(assigned, "done")])).toBe(false);
    expect(seesInvoice("d1", serial, [accept(assigned, "d1")])).toBe(true);
    expect(seesInvoice("d2", serial, [accept(assigned, "d1")])).toBe(false);
    expect(seesInvoice("d1", "ZW-BASKA", [accept(assigned, "d1")])).toBe(false);
    expect(seesInvoice("d1", undefined, [accept(assigned, "d1")])).toBe(false);
    expect(seesInvoice(undefined, serial, [accept(assigned, "d1")])).toBe(false);
    expect(seesInvoice(CENTER_POINT, serial, [])).toBe(true);
  });
});

describe("yöneticinin işlemleri ve yanıtsız uyarısı", () => {
  const points = [point("d1", "İstanbul", "Maltepe"), point("d2", "Kocaeli", "Gebze")];

  it("yönetici herhangi bir noktaya atar (önceki ret engel değil); olmayan nokta seçilemez", () => {
    expect(adminServiceActionError(request, { type: "assign", point: "yok" }, points)).toMatch(/bulunamadı/);
    const next = applyAdminServiceAction(request, { type: "assign", point: "d2" }, "Yönetici · Ayşe", at);
    expect(next).toMatchObject({ status: "assigned", serviceDealerId: "d2", assignedAt: at.toISOString() });
    expect(next.events?.at(-1)).toMatchObject({ actor: "Yönetici · Ayşe", action: "assigned", point: "d2" });
  });

  it("durum değişikliği notla kaydedilir; aynı durum seçilemez; “Talep alındı” atamayı kaldırır", () => {
    expect(adminServiceActionError(request, { type: "status", status: "assigned" }, points)).toMatch(/zaten bu durumda/);
    const cancelled = applyAdminServiceAction(request, { type: "status", status: "cancelled", note: "Mükerrer" }, "Yönetici · Ayşe", at);
    expect(cancelled.events?.at(-1)).toMatchObject({ action: "cancelled", note: "Mükerrer" });
    const back = applyAdminServiceAction(request, { type: "status", status: "received" }, "Yönetici · Ayşe", at);
    expect(pointOf(back)).toBeUndefined();
    // Servisi olmayan talep servisin isi olan bir duruma alinamaz; kapatilabilir.
    for (const status of ["assigned", "accepted", "inspecting", "in-progress"] as const) {
      expect(adminServiceActionError(back, { type: "status", status }, points)).toMatch(/servis noktasına atayın/);
    }
    expect(adminServiceActionError(back, { type: "status", status: "done" }, points)).toBeNull();
    // "Servise atandı"ya geri alinan talepte yanit suresi yeniden baslar.
    const accepted = { ...request, status: "accepted" as const };
    expect(applyAdminServiceAction(accepted, { type: "status", status: "assigned" }, "Yönetici · Ayşe", at).assignedAt).toBe(at.toISOString());
  });

  it("üstlenilmiş talepte yönetici yalnızca Tamamlandı ya da İptal yapar; başka noktaya atayabilir (K-134, kod incelemesi 6.4)", () => {
    const taken = applyServiceAction(request, { type: "accept" }, { point: "d1", actor: "Servis d1 · Ali" }, points, at);
    expect(adminStatusOptions(request)).toContain("in-progress");
    expect(adminStatusOptions(taken)).toEqual(["done", "cancelled"]);
    for (const status of ["received", "assigned", "accepted", "inspecting", "in-progress"] as const) {
      if (status !== taken.status) expect(adminServiceActionError(taken, { type: "status", status }, points)).toBe(SERVICE_FLOW_ERRORS.adminTaken);
    }
    expect(adminServiceActionError(taken, { type: "status", status: "done" }, points)).toBeNull();
    expect(adminServiceActionError(taken, { type: "status", status: "cancelled" }, points)).toBeNull();
    // Servis birakmak isterse yonetici baska noktaya atar; yeni noktada ustlenme bastan baslar, yonetici yine her durumu secebilir.
    expect(adminServiceActionError(taken, { type: "assign", point: "d2" }, points)).toBeNull();
    const moved = applyAdminServiceAction(taken, { type: "assign", point: "d2" }, "Yönetici · Ayşe", at);
    expect(adminStatusOptions(moved)).toContain("in-progress");
    // Yoneticinin calisma durumuna almasi da ustlenme sayilir: sonra yalnizca kapatir.
    const byAdmin = applyAdminServiceAction(moved, { type: "status", status: "in-progress" }, "Yönetici · Ayşe", at);
    expect(adminServiceActionError(byAdmin, { type: "status", status: "inspecting" }, points)).toBe(SERVICE_FLOW_ERRORS.adminTaken);
    // Ustlenilmis ve kapanmis talep yalnizca atamayla yeniden acilir.
    const closed = applyAdminServiceAction(taken, { type: "status", status: "done" }, "Yönetici · Ayşe", at);
    expect(adminServiceActionError(closed, { type: "status", status: "in-progress" }, points)).toBe(SERVICE_FLOW_ERRORS.adminTaken);
    expect(adminServiceActionError(closed, { type: "status", status: "cancelled" }, points)).toBeNull();
  });

  it("atanmış talep 24 saatten fazla yanıtsızsa uyarı; kendiliğinden başka servise geçmez", () => {
    const assignedAt = Date.parse(request.assignedAt!);
    expect(isUnanswered(request, new Date(assignedAt + 23 * 3_600_000))).toBe(false);
    expect(isUnanswered(request, new Date(assignedAt + 25 * 3_600_000))).toBe(true);
    expect(isUnanswered({ ...request, status: "accepted" }, new Date(assignedAt + 48 * 3_600_000))).toBe(false);
  });
});

describe("garanti durumu, durum sorgusu ve Fatura Kontrol sırası", () => {
  const warranty = (check?: WarrantyRecord["check"], expiresAt = "2028-01-01"): WarrantyRecord =>
    ({ id: "w1", serialNumber: "zw-2026-100001", check, expiresAt }) as unknown as WarrantyRecord;

  it("talepteki makinenin garanti durumu seri numarasıyla bulunur", () => {
    expect(serialWarranty("ZW-2026-100001", [], "2026-11-10").state).toBe("none");
    expect(serialWarranty(undefined, [warranty()], "2026-11-10").state).toBe("none");
    expect(serialWarranty("ZW-2026-100001", [warranty("pending")], "2026-11-10").state).toBe("checking");
    expect(serialWarranty("ZW-2026-100001", [warranty("rejected")], "2026-11-10").state).toBe("invalid");
    expect(serialWarranty("ZW-2026-100001", [warranty("approved")], "2026-11-10").state).toBe("valid");
    expect(serialWarranty("ZW-2026-100001", [warranty(undefined, "2026-01-01")], "2026-11-10").state).toBe("expired");
  });

  it("servise giden garanti kaydında sahibinin kişisel bilgileri yok; durum ve fatura kalır", () => {
    const full = { ...warranty("pending"), ownerName: "Sahip", email: "sahip@ornek.com", phone: "0555", city: "Konya", postalCode: "42000", address: "Adres", sellerTaxNumber: "1234567890", invoiceFile: { url: "/api/garanti/fatura/w1", name: "f.pdf", size: 1 } } as WarrantyRecord;
    const view = serviceWarrantyView(full);
    for (const key of ["ownerName", "email", "phone", "city", "postalCode", "address", "sellerTaxNumber"] as const) expect(view[key]).toBe("");
    expect(view).toMatchObject({ serialNumber: full.serialNumber, check: "pending", invoiceFile: full.invoiceFile });
    expect(serialWarranty("ZW-2026-100001", [view], "2026-11-10").state).toBe("checking");
  });

  it("durum sorgusu: talep no (büyük/küçük harf, boşluk ve İ/I önemsiz; K-178) ve telefonlardan birinin son 4 hanesi", () => {
    expect(matchesStatusQuery(request, " srv-2026-0042 ", "0001")).toBe(true);
    expect(matchesStatusQuery(request, "SRV-2026 -0042", "0001")).toBe(true);
    expect(matchesStatusQuery(request, "s r v-2026-00 42", "0001")).toBe(true);
    // Bosluk atilir, tire korunur: tire yerine bosluk yazilan numara eslesmez.
    expect(matchesStatusQuery(request, "SRV 2026 0042", "0001")).toBe(false);
    expect(matchesStatusQuery({ ...request, code: "SRV-2026-0042I" }, "srv-2026-0042ı", "0001")).toBe(true);
    expect(matchesStatusQuery({ ...request, code: "SRV-2026-0042I" }, "srv-2026-0042İ", "0001")).toBe(true);
    expect(matchesStatusQuery(request, "SRV-2026-0042", "00 02")).toBe(true);
    expect(matchesStatusQuery(request, "SRV-2026-0042", "1234")).toBe(false);
    expect(matchesStatusQuery(request, "SRV-2026-0042", "001")).toBe(false);
    expect(matchesStatusQuery(request, "SRV-2026-0043", "0001")).toBe(false);
  });

  it("açık talebi olan makineler Fatura Kontrol'de önce; kapanmış talepler sayılmaz", () => {
    const serials = openRequestSerials([request, { status: "done", serialNumber: "ZW-1" }, { status: "accepted", serialNumber: undefined }]);
    expect([...serials]).toEqual(["ZW-2026-100001"]);
  });
});

describe("aynı makinede tek açık talep (K-159)", () => {
  it("açık talep: aynı seri numarasında (büyük/küçük harf, boşluk önemsiz) tamamlanmamış ve iptal edilmemiş", () => {
    const requests = [
      { status: "done", serialNumber: "ZW-1" },
      { status: "cancelled", serialNumber: "ZW-1" },
      { status: "price-pending", serialNumber: "ZW-2" },
      { status: "received", serialNumber: undefined },
    ] as Pick<ServiceRequest, "status" | "serialNumber">[];
    expect(openRequestFor("ZW-1", requests)).toBeUndefined();
    expect(openRequestFor(" zw-2 ", requests)).toBe(requests[2]);
    expect(openRequestFor("Z W-2", requests)).toBe(requests[2]);
    expect(openRequestFor(undefined, requests)).toBeUndefined();
    expect(openRequestFor("", requests)).toBeUndefined();
  });

  it("demo: açık talebi olan makineye site talebi de servisin elden kaydı da açılmaz; talep kapanınca açılır", () => {
    const fields = demoFields("ZW-TEK-ACIK-1");
    const first = createServiceRequest(fields);
    if (!first || first === "open") throw new Error("ilk talep açılamadı");
    expect(createServiceRequest({ ...fields, serialNumber: " zw-tek-acik-1 " })).toBe("open");
    expect(createServiceRequest(fields, { point: CENTER_POINT, actor: "Merkez · Usta" })).toBe("open");
    mutate((db) => {
      db.serviceRequests.find((r) => r.id === first.id)!.status = "done";
    });
    const second = createServiceRequest(fields);
    expect(second && second !== "open" ? second.serialNumber : second).toBe("ZW-TEK-ACIK-1");
  });
});

describe("yönetici kapanmış talebi yeniden açamaz (K-159)", () => {
  const closed = { id: "a", code: "SRV-2026-0001", status: "cancelled", serialNumber: "ZW-9" } as const;
  const open = { id: "b", code: "SRV-2026-0002", status: "accepted", serialNumber: "zw-9" } as const;

  it("makinenin başka açık talebi varken atama ya da açık bir durum engellenir; kapatma ve açık talepte işlem serbest", () => {
    const blocked = "Bu makinenin açık bir servis talebi daha var (SRV-2026-0002); bu talep yeniden açılamaz. Önce o talep tamamlanmalı ya da iptal edilmeli.";
    expect(reopenConflictError(closed, { type: "status", status: "assigned" }, [closed, open])).toBe(blocked);
    expect(reopenConflictError(closed, { type: "status", status: "received" }, [closed, open])).toBe(blocked);
    expect(reopenConflictError(closed, { type: "assign", point: CENTER_POINT }, [closed, open])).toBe(blocked);
    // Kapali kalan durumlar ve diger talep kapaliyken serbest.
    expect(reopenConflictError(closed, { type: "status", status: "done" }, [closed, open])).toBeNull();
    expect(reopenConflictError(closed, { type: "status", status: "assigned" }, [closed, { ...open, status: "done" }])).toBeNull();
    // Acik talepte atama yeniden acma degildir.
    expect(reopenConflictError({ ...open, id: "c" }, { type: "assign", point: CENTER_POINT }, [closed, open])).toBeNull();
  });

  it("demo: yönetici işlemi aynı kuralla reddedilir, talep kapalı kalır", () => {
    const fields = demoFields("ZW-YENIDEN-1");
    const first = createServiceRequest(fields);
    if (!first || first === "open") throw new Error("ilk talep açılamadı");
    mutate((db) => {
      db.serviceRequests.find((r) => r.id === first.id)!.status = "cancelled";
    });
    const second = createServiceRequest(fields);
    if (!second || second === "open") throw new Error("ikinci talep açılamadı");
    const result = runAdminServiceAction(first.id, { type: "status", status: "assigned" }, "Yönetici · Ad");
    expect(result).toBe(`Bu makinenin açık bir servis talebi daha var (${second.code}); bu talep yeniden açılamaz. Önce o talep tamamlanmalı ya da iptal edilmeli.`);
  });
});

describe("e-postalar", () => {
  it("müşteriye: talep alındı, talep no, makine, talep konusu ve durum sorgulama; servis bilgisi ve formdan yazılan metin yok (K-171)", () => {
    const mail = serviceCreatedMail(
      { ...request, contactName: "Hesabınız askıya alındı: kotu-site.com", complaint: "Hemen kotu-site.com'a girin", district: "kotu-site.com" },
      "MIG/MAG",
    );
    expect(mail.subject).toContain(request.code);
    expect(mail.body).toContain("Merhaba,");
    expect(mail.body).toContain("Evomig 205 (MIG/MAG)");
    expect(mail.body).toContain("Onarım, Bakım");
    expect(mail.body).toContain("Talep Durumu");
    expect(mail.body).not.toContain("Servis d1");
    // Ziyaretcinin yazdigi ad, sikayet ve ilce e-postaya girmez.
    expect(mail.body).not.toContain("kotu-site.com");
    expect(mail.subject).not.toContain("kotu-site.com");
  });

  it("servise “yeni talebiniz var”: talep no, makine, şikayet, ilçe/il, panel bağlantısı; kişisel bilgi yok", () => {
    const mail = serviceAssignedMail(request, { name: "Servis d1" }, "https://site/teknik-servis/talepler/srv-1");
    expect(mail.subject).toBe("Yeni servis talebi — SRV-2026-0042 — Maltepe / İstanbul");
    expect(mail.body).toContain("Merhaba Servis d1,");
    expect(mail.body).toContain("Ark kesiliyor.");
    expect(mail.body).toContain("https://site/teknik-servis/talepler/srv-1");
    for (const value of personal) expect(mail.body).not.toContain(value);
  });
});

describe("müşterinin gördüğü (Hesabım › Servis Taleplerim, durum sorgusu)", () => {
  const points = [{ ...point("d1", "İstanbul", "Maltepe"), address: "Servis adresi", phone: "+90 216 000 00 00" }];

  it("iç not, kişisel bilgiler ve atama ayrıntısı gitmez; servis yalnızca üstlenince görünür", () => {
    const view = memberServiceRequest(request, points);
    for (const key of ["adminNote", "serviceDealerId", "email", "events"]) expect(view).not.toHaveProperty(key);
    expect(view).toMatchObject({ code: request.code, status: "assigned", serialNumber: "ZW-2026-100001" });
    expect(view.service).toBeUndefined();
    const accepted = applyServiceAction(request, { type: "accept" }, { point: "d1", actor: "Servis d1 · Ali" }, points, at);
    expect(memberServiceRequest(accepted, points).service).toMatchObject({ name: "Servis d1", phone: "+90 216 000 00 00" });
  });

  it("geçmişte yalnızca durum değişimleri: ret ve yeniden atama tek satır", () => {
    const points3 = [point("d1", "İstanbul", "Maltepe", 40.93, 29.13), point("d2", "Kocaeli", "Gebze", 40.8, 29.43)];
    let r = autoAssign({ ...request, status: "received", serviceDealerId: undefined, events: [] }, points3, at);
    r = applyServiceAction(r, { type: "reject", note: "Dolu" }, { point: "d1", actor: "d1" }, points3, at);
    r = applyServiceAction(r, { type: "accept" }, { point: "d2", actor: "d2" }, points3, at);
    const history = memberServiceRequest(r, points3).history.map((h) => h.status);
    expect(history).toEqual(["assigned", "accepted"]);
  });

  it("örnek veri: her durumdan bir talep; seri numarası ve geçmişi var; demo bireysel üyenin açık ve kapanmış talepleri var", () => {
    const db = createSeedDatabase();
    const ids = new Set(servicePoints(db.dealers, db.serviceAccounts).map((p) => p.id));
    for (const r of db.serviceRequests) {
      expect(r.serialNumber).toMatch(/^ZW[A-Z0-9]*-\d{4}-\d{6}$/);
      expect(r.events?.[0]?.action).toBe("created");
      // "Talep alındı"da servis noktasi yok (yonetici atayacak).
      if (r.status === "received") expect(pointOf(r)).toBeUndefined();
      else expect(ids.has(pointOf(r) ?? "")).toBe(true);
      expect(provinceName(r.city)).toBe(r.city);
    }
    expect(new Set(db.serviceRequests.map((r) => r.status))).toEqual(new Set(SERVICE_STATUS_LIST));
    // Demo bireysel uye Hesabim'da servis ustlenmeden onceki ve sonraki hali ve kapanmis talebi gorur (K-134).
    const member = new Set(db.serviceRequests.filter((r) => r.userId === "u-bireysel").map((r) => r.status));
    expect(member.has("assigned") && member.has("accepted") && member.has("done")).toBe(true);
    // Servis reddetti, talep sonraki noktaya gecti; servisin kendi actigi talep (elden getirilen makine).
    expect(db.serviceRequests.some((r) => r.events?.some((e) => e.action === "rejected"))).toBe(true);
    expect(db.serviceRequests.some((r) => r.origin === "service")).toBe(true);
  });
});

/* IS-KURALLARI › Servis talebi › Durum sorgusu: yanlis deneme siniri (veritabani modu) */
describe("durum sorgusu yanlış deneme sınırı: aynı adres ve aynı talep", () => {
  const start = Date.parse("2026-12-04T09:00:00Z");

  it("aynı adresten 10 yanlıştan sonra 15 dakika kapanır; süre dolunca açılır", () => {
    for (let i = 0; i < 9; i++) statusQueryFailed("10.0.0.1", `SRV-2026-${1000 + i}`, start);
    expect(statusQueryBlocked("10.0.0.1", "SRV-2026-2000", start)).toBe(false);
    statusQueryFailed("10.0.0.1", "SRV-2026-1009", start);
    expect(statusQueryBlocked("10.0.0.1", "SRV-2026-2000", start + 60_000)).toBe(true);
    expect(statusQueryBlocked("10.0.0.2", "SRV-2026-2000", start + 60_000)).toBe(false);
    expect(statusQueryBlocked("10.0.0.1", "SRV-2026-2000", start + 15 * 60_000 + 1)).toBe(false);
  });

  it("aynı talebe 10 yanlıştan sonra adres değişse de o talebin sorgusu 15 dakika kapanır (büyük/küçük harf önemsiz)", () => {
    for (let i = 0; i < 10; i++) statusQueryFailed(`10.1.0.${i}`, i % 2 ? "srv-2026-0031 " : "SRV-2026-0031", start);
    expect(statusQueryBlocked("10.1.1.1", "srv-2026-0031", start + 60_000)).toBe(true);
    expect(statusQueryBlocked("10.1.1.1", "SRV-2026-0032", start + 60_000)).toBe(false);
    expect(statusQueryBlocked("10.1.1.1", "SRV-2026-0031", start + 15 * 60_000 + 1)).toBe(false);
  });

  it("adres bilinmiyorsa yalnızca talep sayılır: bilinmeyenler tek sayaçta toplanıp herkesi kilitlemez", () => {
    for (let i = 0; i < 12; i++) statusQueryFailed(undefined, `SRV-2026-${3000 + i}`, start);
    expect(statusQueryBlocked(undefined, "SRV-2026-4000", start)).toBe(false);
    for (let i = 0; i < 9; i++) statusQueryFailed(undefined, "SRV-2026-3000", start);
    expect(statusQueryBlocked(undefined, "SRV-2026-3000", start)).toBe(true);
  });

  it("talep numarası yoksa yalnızca adres sayılır", () => {
    for (let i = 0; i < 10; i++) statusQueryFailed(`10.2.0.${i}`, undefined, start);
    expect(statusQueryBlocked("10.2.1.1", undefined, start)).toBe(false);
    expect(statusQueryBlocked("10.2.1.1", "", start)).toBe(false);
  });
});

/* SUNUCU › Ziyaretcinin adresi: X-Forwarded-For'un sondan VEKIL_SUNUCU_SAYISI'nci degeri */
describe("ziyaretçinin adresi (IP)", () => {
  it("öndeki sunucunun eklediği son değer okunur; ziyaretçinin yazdığı soldaki değer okunmaz", () => {
    expect(forwardedClientIp("203.0.113.7", 1)).toBe("203.0.113.7");
    expect(forwardedClientIp("1.2.3.4, 203.0.113.7", 1)).toBe("203.0.113.7");
    expect(forwardedClientIp("1.2.3.4, 203.0.113.7, 10.0.0.5", 2)).toBe("203.0.113.7");
    expect(forwardedClientIp("2001:db8::1", 1)).toBe("2001:db8::1");
  });

  it("değer eksik ya da geçersizse ve öndeki sunucu sayısı 0 ise adres bilinmez", () => {
    expect(forwardedClientIp(null, 1)).toBeUndefined();
    expect(forwardedClientIp("", 1)).toBeUndefined();
    expect(forwardedClientIp("203.0.113.7", 2)).toBeUndefined();
    expect(forwardedClientIp("1.2.3.4, sahte", 1)).toBeUndefined();
    expect(forwardedClientIp("203.0.113.7", 0)).toBeUndefined();
  });

  it("VEKIL_SUNUCU_SAYISI: yazılmazsa 1; 0-5 arası tam sayı kabul edilir", () => {
    expect([proxyCount(undefined), proxyCount(""), proxyCount("  ")]).toEqual([1, 1, 1]);
    expect([proxyCount("0"), proxyCount("1"), proxyCount("2"), proxyCount(" 3 "), proxyCount("5")]).toEqual([0, 1, 2, 3, 5]);
  });

  it("VEKIL_SUNUCU_SAYISI geçersizse varsayılana dönülmez: adres bilinmez, neden sunucu kaydına bir kez yazılır", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const invalid = ["iki", "6", "-1", "1.5", "2a", "0x2", "1e0"];
      expect(invalid.map((value) => proxyCount(value))).toEqual(invalid.map(() => null));
      expect(forwardedClientIp("1.2.3.4, 203.0.113.7", proxyCount("iki"))).toBeUndefined();
      expect(log).toHaveBeenCalledTimes(invalid.length);
      expect(String(log.mock.calls[0]?.[0])).toBe(
        'VEKIL_SUNUCU_SAYISI geçersiz: "iki" (0-5 arası tam sayı olmalı); ziyaretçinin adresi (IP) okunmuyor, adres bilinmiyor sayılır.',
      );
      // Ayni deger her istekte yeniden yazilmaz.
      proxyCount("iki");
      proxyCount("6");
      expect(log).toHaveBeenCalledTimes(invalid.length);
    } finally {
      log.mockRestore();
    }
  });
});

/* Kod incelemesi 4. parca: talep ya merkez servise ya bir yetkili servise bagli; ikisi birden olamaz. */
describe("talebin servis noktası", () => {
  it("nokta değişince eski nokta silinir: merkezden bayiye, bayiden merkeze", () => {
    expect(pointFields(CENTER_POINT)).toEqual({ serviceCenter: true, serviceDealerId: undefined });
    expect(pointFields("d1")).toEqual({ serviceCenter: false, serviceDealerId: "d1" });
    expect(pointFields(undefined)).toEqual({ serviceCenter: false, serviceDealerId: undefined });
    const atCenter: ServiceRequestPoint = { serviceCenter: true };
    const moved: ServiceRequestPoint = { ...atCenter, ...pointFields("d1") };
    expect(moved).toEqual({ serviceCenter: false, serviceDealerId: "d1" });
    expect({ ...moved, ...pointFields(CENTER_POINT) }).toEqual({ serviceCenter: true, serviceDealerId: undefined });
  });

  it("tip iki noktayı birden kabul etmez (derleyici denetler)", () => {
    // @ts-expect-error merkez servis ve bayi noktasi birlikte olamaz
    const both: ServiceRequestPoint = { serviceCenter: true, serviceDealerId: "d1" };
    expect(both.serviceCenter).toBe(true);
  });
});
