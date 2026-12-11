import { normalizeRequestCode, normalizeSerial } from "./forms";
import { CENTER_POINT, pointFields, pointOf, serviceCandidates, tookOver, type ServicePoint } from "./service";
import type { ServiceRequest, ServiceRequestEvent, ServiceRequestStatus, WarrantyRecord } from "./types";
import { isWarrantyValid } from "./warranty";
import { fill } from "@zenweld/utils";

/**
 * SERVIS TALEBININ AKISI (teknik servis modulu, 3. asama; KARARLAR K-134,
 * K-143; docs/IS-KURALLARI.md › 9)
 *
 * Tarayici (demo) ve sunucu ayni kurali kullanir:
 * - Talep gelince en yakin servis noktasina (merkez dahil) kendiliginden
 *   atanir: "Servise atandı". Nokta yoksa "Talep alındı" kalir, yonetici atar.
 * - Servis ustlenir ("Servis üstlendi") ya da nedenini yazarak reddeder;
 *   reddedilen talep sirada reddetmemis bir sonraki noktaya gecer.
 * - Ustlenen servis durumu ilerletir (Inceleniyor, Islemde, Tamamlandi),
 *   nedenini yazarak iptal eder ya da (yetkili servis) merkez servise
 *   devreder (aktif merkez servis hesabi yoksa devredilemez).
 * - Servis musterinin iletisim bilgilerini, musteri servisin bilgisini
 *   servis talebi ustlenince gorur; yoneticinin talebi calisma durumuna
 *   almasi da ustlenme sayilir, kapatmasi sayilmaz (tookOver).
 * - Yonetici talebi herhangi bir noktaya atar ve durumu degistirebilir;
 *   talep ustlenildiyse yalnizca Tamamlandı ya da İptal yapar (adminStatusOptions).
 * - Her degisiklik talebin kaydina (events) kim, ne zaman, ne yaptiyla yazilir.
 * - 24 saattir yanit verilmeyen atanmis talep panelde uyari olarak gorunur;
 *   kendiliginden baska servise gecmez (K-143).
 */

/** Servisin yaniti icin beklenen en uzun sure (saat); asilinca panelde uyari. */
export const UNANSWERED_HOURS = 24;

export const SERVICE_FLOW_ERRORS = {
  notYours: "Bu talep size atanmamış.",
  notAssigned: "Talep şu anda üstlenilecek ya da reddedilecek durumda değil.",
  notOpen: "Talep açık değil; bu işlem yapılamaz.",
  rejectNote: "Reddetme nedenini yazın.",
  cancelNote: "İptal nedenini yazın.",
  transferNote: "Devir nedenini yazın (merkez servis ne yapacağını bilsin).",
  transferCenter: "Merkez servis talebi kendine devredemez.",
  /** Aktif merkez servis hesabi yoksa (hic yok ya da askida) talep merkeze gitmez. */
  noCenter: "Merkez servis şu anda talep almıyor; talep devredilemez. Zenweld'e bildirin.",
  sameStatus: "Talep zaten bu durumda.",
  invalidStatus: "Geçersiz durum.",
  unknownPoint: "Seçilen servis noktası bulunamadı.",
  assignFirst: "Önce talebi bir servis noktasına atayın.",
  noteLength: "Not en fazla 500 karakter olabilir.",
  /** Liste musterinin onayindayken degismez (5.2; K-153). */
  priceLocked: "Liste müşterinin onayını bekliyor; bu sırada değiştirilemez.",
  /** Ayni makinede acik talep varken yeni kayit acilmaz (K-159). */
  openRequest: "Bu makine için açık bir servis talebi var; aynı makine için yeni kayıt açılamaz. Talep size atanmışsa Talepler listenizdedir; değilse Zenweld'e bildirin.",
  /** Yonetici kapanmis talebi, makinenin baska acik talebi varken yeniden acamaz (K-159). */
  reopenOpenRequest: "Bu makinenin açık bir servis talebi daha var ({code}); bu talep yeniden açılamaz. Önce o talep tamamlanmalı ya da iptal edilmeli.",
  /** Ustlenilmis talepte yonetici yalnizca kapatir ya da baska noktaya atar (K-134). */
  adminTaken: "Talep servis tarafından üstlenildi: yönetici yalnızca Tamamlandı ya da İptal yapabilir; servis talebi bırakmak isterse talebi başka bir servis noktasına atayın.",
};

const SERVICE_NOTE_MAX = 500;

/** Servisin ustlendikten sonra ilerletebildigi durumlar. */
export const SERVICE_WORK_STATUSES = ["inspecting", "in-progress", "done"] as const;
type ServiceWorkStatus = (typeof SERVICE_WORK_STATUSES)[number];

/** Ustlenilmis ve bitmemis: servis is yapabilir. */
const WORKING: readonly ServiceRequestStatus[] = ["accepted", "inspecting", "in-progress"];
export const isWorking = (r: Pick<ServiceRequest, "status">) => WORKING.includes(r.status);
/** Servisin ustlendigi ve kapanmamis talep: is suruyor ya da ucret onayi bekleniyor. */
export const isTaken = (r: Pick<ServiceRequest, "status">) => isWorking(r) || r.status === "price-pending";
/** Kapanmamis talep (tamamlanmamis, iptal edilmemis). */
export const isOpenRequest = (r: Pick<ServiceRequest, "status">) => r.status !== "done" && r.status !== "cancelled";

/** Yanitsiz: servise atanali 24 saatten fazla olmus ve hala ustlenilmemis/reddedilmemis. */
export function isUnanswered(r: Pick<ServiceRequest, "status" | "assignedAt">, now: Date): boolean {
  return r.status === "assigned" && Boolean(r.assignedAt) && now.getTime() - Date.parse(r.assignedAt!) > UNANSWERED_HOURS * 3_600_000;
}

/** Talebi reddetmis noktalar (sira bir daha onlara gelmez). */
const rejectedPoints = (r: Pick<ServiceRequest, "events">): Set<string> =>
  new Set((r.events ?? []).filter((e) => e.action === "rejected" && e.point).map((e) => e.point!));

/** Olay kaydindaki kisi: "Yönetici · Ad", "<nokta> · Ad". */
export const adminActor = (name: string) => `Yönetici · ${name}`;
export const serviceActor = (point: Pick<ServicePoint, "name">, contactName: string) => `${point.name} · ${contactName}`;
export const SYSTEM_ACTOR = "Sistem";
export const CUSTOMER_ACTOR = "Müşteri";

export const event = (at: Date, actor: string, action: ServiceRequestEvent["action"], status: ServiceRequestStatus, extra: Partial<ServiceRequestEvent> = {}): ServiceRequestEvent => ({
  at: at.toISOString(),
  actor,
  action,
  status,
  ...extra,
});

type Assignable = Pick<ServiceRequest, "city" | "district" | "events" | "status" | "serviceCenter" | "serviceDealerId" | "assignedAt">;

/**
 * Talebi en yakin, reddetmemis noktaya atar ("Servise atandı"); nokta
 * kalmadiysa servissiz "Talep alındı" olur (yonetici atar). Doner: talebin
 * yeni alanlari ve kayda eklenecek olay.
 */
export function autoAssign<T extends Assignable>(r: T, points: ServicePoint[], at: Date): T {
  const rejected = rejectedPoints(r);
  const next = serviceCandidates(r, points).find((c) => !rejected.has(c.point.id));
  if (!next) {
    return {
      ...r,
      ...pointFields(undefined),
      status: "received",
      assignedAt: undefined,
      events: [...(r.events ?? []), event(at, SYSTEM_ACTOR, "assigned", "received", { note: "Uygun servis noktası kalmadı; Zenweld atayacak." })],
    };
  }
  return {
    ...r,
    ...pointFields(next.point.id),
    status: "assigned",
    assignedAt: at.toISOString(),
    events: [...(r.events ?? []), event(at, SYSTEM_ACTOR, "assigned", "assigned", { point: next.point.id })],
  };
}

/* ------------------------------ Servisin islemleri ------------------------------ */

export type ServiceAction =
  | { type: "accept" }
  | { type: "reject"; note: string }
  | { type: "status"; status: ServiceWorkStatus }
  | { type: "cancel"; note: string }
  | { type: "transfer"; note: string };

/** Islemi yapan servis: noktasi ve olay kaydindaki adi. */
export interface ServiceActor {
  point: string;
  actor: string;
}

/** Merkez servis talep alabiliyor mu: noktalar arasinda (aktif merkez servis hesabi var). */
export const centerOpen = (points: readonly Pick<ServicePoint, "id" | "retired">[]): boolean => points.some((p) => p.id === CENTER_POINT && !p.retired);

/**
 * Islemin sorunu; yoksa null. Servis yalnizca kendisine atanmis talepte
 * islem yapar. points: servis noktalari (merkez yoksa devir olmaz).
 */
export function serviceActionError(
  r: Pick<ServiceRequest, "status" | "serviceCenter" | "serviceDealerId">,
  action: ServiceAction,
  by: Pick<ServiceActor, "point">,
  points: readonly Pick<ServicePoint, "id" | "retired">[],
): string | null {
  if (pointOf(r) !== by.point) return SERVICE_FLOW_ERRORS.notYours;
  const note = "note" in action ? action.note.trim() : "";
  if (note.length > SERVICE_NOTE_MAX) return SERVICE_FLOW_ERRORS.noteLength;
  switch (action.type) {
    case "accept":
      return r.status === "assigned" ? null : SERVICE_FLOW_ERRORS.notAssigned;
    case "reject":
      if (r.status !== "assigned") return SERVICE_FLOW_ERRORS.notAssigned;
      return note ? null : SERVICE_FLOW_ERRORS.rejectNote;
    case "status":
      if (r.status === "price-pending") return SERVICE_FLOW_ERRORS.priceLocked;
      if (!isWorking(r)) return SERVICE_FLOW_ERRORS.notOpen;
      if (!SERVICE_WORK_STATUSES.includes(action.status)) return SERVICE_FLOW_ERRORS.invalidStatus;
      return action.status === r.status ? SERVICE_FLOW_ERRORS.sameStatus : null;
    case "cancel":
      // Ucret onayi beklerken de (musteriye ulasilamazsa) iptal edilir.
      if (!isTaken(r)) return SERVICE_FLOW_ERRORS.notOpen;
      return note ? null : SERVICE_FLOW_ERRORS.cancelNote;
    case "transfer":
      if (by.point === CENTER_POINT) return SERVICE_FLOW_ERRORS.transferCenter;
      if (!isWorking(r)) return SERVICE_FLOW_ERRORS.notOpen;
      if (!centerOpen(points)) return SERVICE_FLOW_ERRORS.noCenter;
      return note ? null : SERVICE_FLOW_ERRORS.transferNote;
  }
}

/**
 * Islemin sonucu: talebin yeni hali (olaylariyla). Once serviceActionError
 * denetlenmis olmali. Reddedilen talep sirada reddetmemis sonraki noktaya,
 * devredilen talep merkez servise atanir.
 */
export function applyServiceAction<T extends Assignable>(r: T, action: ServiceAction, by: ServiceActor, points: ServicePoint[], at: Date): T {
  const note = "note" in action ? action.note.trim().slice(0, SERVICE_NOTE_MAX) : undefined;
  const log = (a: ServiceRequestEvent["action"], status: ServiceRequestStatus, extra: Partial<ServiceRequestEvent> = {}) =>
    [...(r.events ?? []), event(at, by.actor, a, status, { point: by.point, ...extra })];
  switch (action.type) {
    case "accept":
      return { ...r, status: "accepted", events: log("accepted", "accepted") };
    case "reject":
      return autoAssign({ ...r, events: log("rejected", r.status, { note }) }, points, at);
    case "status":
      return { ...r, status: action.status, events: log("status", action.status) };
    case "cancel":
      return { ...r, status: "cancelled", events: log("cancelled", "cancelled", { note }) };
    case "transfer":
      return {
        ...r,
        ...pointFields(CENTER_POINT),
        status: "assigned",
        assignedAt: at.toISOString(),
        events: [...log("transferred", "assigned", { note }), event(at, SYSTEM_ACTOR, "assigned", "assigned", { point: CENTER_POINT })],
      };
  }
}

/* ------------------------------ Yoneticinin islemleri ------------------------------ */

export type AdminServiceAction = { type: "assign"; point: string } | { type: "status"; status: ServiceRequestStatus; note?: string };

/** Yoneticinin alabilecegi durumlar ("Ücret onayı bekleniyor" yalnizca servisin listeyi onaya gondermesiyle olur). */
const ADMIN_STATUSES: readonly ServiceRequestStatus[] = ["received", "assigned", "accepted", "inspecting", "in-progress", "done", "cancelled"];

/**
 * Yoneticinin bu talepte secebilecegi durumlar (KARARLAR K-134; panel listesi,
 * sunucu ayni kurali denetler). Talep ustlenildiyse (servis ustlendi ya da
 * yonetici calisma durumuna aldi; tookOver) yonetici isin akisina karismaz:
 * yalnizca Tamamlandı ya da İptal yapar; servis talebi birakmak isterse
 * talebi baska bir noktaya atar (atama ayri islem, her zaman acik).
 */
export const adminStatusOptions = (r: Pick<ServiceRequest, "events" | "serviceCenter" | "serviceDealerId">): readonly ServiceRequestStatus[] =>
  tookOver(r, pointOf(r)) ? ["done", "cancelled"] : ADMIN_STATUSES;

export function adminServiceActionError(
  r: Pick<ServiceRequest, "status" | "events" | "serviceCenter" | "serviceDealerId">,
  action: AdminServiceAction,
  points: ServicePoint[],
): string | null {
  if (action.type === "assign") {
    // Yalnizca gosterim icin olan noktaya (yayinda olmayan bayi; 6.6) atanmaz.
    if (!points.some((p) => p.id === action.point && !p.retired)) return SERVICE_FLOW_ERRORS.unknownPoint;
    return null;
  }
  if (!ADMIN_STATUSES.includes(action.status)) return SERVICE_FLOW_ERRORS.invalidStatus;
  if (!adminStatusOptions(r).includes(action.status)) return SERVICE_FLOW_ERRORS.adminTaken;
  if ((action.note ?? "").trim().length > SERVICE_NOTE_MAX) return SERVICE_FLOW_ERRORS.noteLength;
  // Servisin isi olan durumlar bir servis noktasi ister (yoksa talebi hicbir servis goremez).
  if (NEEDS_POINT.includes(action.status) && !pointOf(r)) return SERVICE_FLOW_ERRORS.assignFirst;
  return action.status === r.status ? SERVICE_FLOW_ERRORS.sameStatus : null;
}

const NEEDS_POINT: readonly ServiceRequestStatus[] = ["assigned", "accepted", "inspecting", "price-pending", "in-progress"];

/**
 * Yonetici atamasi: secilen noktaya "Servise atandı" (onceki retler dikkate
 * alinmaz); durum mudahalesi. "Servise atandı"ya geri alinan talepte 24
 * saatlik yanit suresi yeniden baslar; "Talep alındı" atamayi kaldirir.
 */
export function applyAdminServiceAction<T extends Assignable>(r: T, action: AdminServiceAction, actor: string, at: Date): T {
  if (action.type === "assign") {
    return {
      ...r,
      ...pointFields(action.point),
      status: "assigned",
      assignedAt: at.toISOString(),
      events: [...(r.events ?? []), event(at, actor, "assigned", "assigned", { point: action.point })],
    };
  }
  const note = action.note?.trim() || undefined;
  return {
    ...r,
    status: action.status,
    ...(action.status === "received" ? { ...pointFields(undefined), assignedAt: undefined } : {}),
    ...(action.status === "assigned" ? { assignedAt: at.toISOString() } : {}),
    events: [...(r.events ?? []), event(at, actor, action.status === "cancelled" ? "cancelled" : "status", action.status, { note })],
  };
}

/* ------------------------------ Servisin gordugu ------------------------------ */

/** Servisin gormedigi musteri bilgileri: talebi ustlenmeden (K-134). */
const CONTACT_FIELDS = ["companyName", "contactName", "contactGsm", "phone", "email", "address"] as const;

/**
 * Servis bu talepte musterinin iletisim bilgilerini gorur mu: talep onun ve
 * ustlenilmis (servis ustlendi, elden kaydi acti ya da yonetici calisma
 * durumuna aldi; tookOver).
 */
export const seesContact = (r: Pick<ServiceRequest, "events" | "serviceCenter" | "serviceDealerId">, point: string | undefined): boolean => tookOver(r, point);

/** Servise gosterilen hali: ic not yok; iletisim bilgileri yalnizca ustlenince. */
export function serviceView(r: ServiceRequest, point: string | undefined): ServiceRequest {
  const copy: ServiceRequest = { ...r, adminNote: undefined };
  if (!seesContact(r, point)) for (const key of CONTACT_FIELDS) copy[key] = "";
  return copy;
}

/**
 * Servise giden garanti kaydi: yalnizca garanti durumu ve fatura icin
 * gerekenler. Garanti sahibinin adi, e-postasi, telefonu, adresi ve
 * saticinin VKN'si gitmez (musteri bilgisi talebi ustlenince talepten
 * gorunur; K-134).
 */
export const serviceWarrantyView = (w: WarrantyRecord): WarrantyRecord => ({
  ...w,
  ownerName: "",
  email: "",
  phone: "",
  city: "",
  postalCode: "",
  address: "",
  sellerTaxNumber: "",
});

/**
 * Servis bu seri numarasinin garanti faturasini acabilir mi (K-133, K-134):
 * merkez servis her faturayi (Fatura Kontrol); yetkili servis yalnizca bu
 * seri numarasinda ustlendigi, musteri bilgilerini gordugu talep varsa.
 * requests: servisin gordugu talepler.
 */
export function seesInvoice(
  point: string | undefined,
  serialNumber: string | undefined,
  requests: readonly Pick<ServiceRequest, "serialNumber" | "events" | "serviceCenter" | "serviceDealerId">[],
): boolean {
  if (point === CENTER_POINT) return true;
  const key = serialNumber ? normalizeSerial(serialNumber) : "";
  return Boolean(key) && requests.some((r) => Boolean(r.serialNumber) && normalizeSerial(r.serialNumber!) === key && seesContact(r, point));
}

/** Servisin listesinde gorunen talepler: yetkili serviste kendisine atanmis olanlar; merkez serviste hepsi. */
export const visibleToService = (r: Pick<ServiceRequest, "serviceCenter" | "serviceDealerId">, point: string | undefined): boolean =>
  point === CENTER_POINT || (Boolean(point) && pointOf(r) === point);

/* ------------------------------ Garanti durumu ------------------------------ */

export type ServiceWarrantyState = "valid" | "checking" | "expired" | "invalid" | "none";

export const SERVICE_WARRANTY_LABELS: Record<ServiceWarrantyState, string> = {
  valid: "Garantili",
  checking: "Garanti: fatura kontrolde",
  expired: "Garanti süresi dolmuş",
  invalid: "Garanti geçersiz (fatura reddedildi)",
  none: "Garanti kaydı yok",
};

/** Seri numarasinin garanti kaydina gore durumu (today: Turkiye gunu). */
export function serialWarranty(serialNumber: string | undefined, warranties: readonly WarrantyRecord[], today: string): { state: ServiceWarrantyState; warranty?: WarrantyRecord } {
  const target = serialNumber ? normalizeSerial(serialNumber) : "";
  const warranty = target ? warranties.find((w) => normalizeSerial(w.serialNumber) === target) : undefined;
  if (!warranty) return { state: "none" };
  if (warranty.check === "rejected") return { state: "invalid", warranty };
  if (warranty.check === "pending" || warranty.check === "invoice-requested") return { state: "checking", warranty };
  return { state: isWarrantyValid(warranty, today) ? "valid" : "expired", warranty };
}

/* ------------------------------ Durum sorgulama ------------------------------ */

/** Telefonun son 4 hanesi (yalnizca rakamlar). */
const lastDigits = (phone: string) => phone.replace(/\D/g, "").slice(-4);

/**
 * Uye olmayan musterinin sorgusu: talep numarasi (buyuk/kucuk harf ve
 * bosluk onemsiz) ve talepteki telefonlardan birinin son 4 hanesi.
 */
export function matchesStatusQuery(r: Pick<ServiceRequest, "code" | "phone" | "contactGsm">, code: string, last4: string): boolean {
  const digits = last4.replace(/\D/g, "");
  if (digits.length !== 4) return false;
  if (normalizeRequestCode(r.code) !== normalizeRequestCode(code)) return false;
  return lastDigits(r.phone) === digits || lastDigits(r.contactGsm) === digits;
}

/**
 * Makinenin acik talebi (K-159): ayni seri numarasinda (buyuk/kucuk harf ve
 * bosluk gozetilmez) tamamlanmamis ve iptal edilmemis talep. Varken ayni
 * makine icin yeni talep acilmaz (site formu ve servisin elden kaydi).
 */
export function openRequestFor<T extends Pick<ServiceRequest, "status" | "serialNumber">>(serialNumber: string | undefined, requests: readonly T[]): T | undefined {
  const key = serialNumber ? normalizeSerial(serialNumber) : "";
  return key ? requests.find((r) => isOpenRequest(r) && Boolean(r.serialNumber) && normalizeSerial(r.serialNumber!) === key) : undefined;
}

/**
 * Yonetici islemi kapanmis (tamamlanmis ya da iptal edilmis) talebi yeniden
 * aciyor mu: bir noktaya atama ya da acik bir duruma alma.
 */
export const reopensRequest = (r: Pick<ServiceRequest, "status">, action: AdminServiceAction): boolean =>
  !isOpenRequest(r) && (action.type === "assign" || (action.status !== "done" && action.status !== "cancelled"));

/**
 * Kapanmis talep yeniden acilirken makinenin baska acik talebi varsa sorun
 * (K-159); yoksa null. requests: butun talepler (talebin kendisi dahil olabilir).
 */
export function reopenConflictError(
  r: Pick<ServiceRequest, "id" | "status" | "serialNumber">,
  action: AdminServiceAction,
  requests: readonly Pick<ServiceRequest, "id" | "code" | "status" | "serialNumber">[],
): string | null {
  if (!reopensRequest(r, action)) return null;
  const other = openRequestFor(
    r.serialNumber,
    requests.filter((x) => x.id !== r.id),
  );
  return other ? fill(SERVICE_FLOW_ERRORS.reopenOpenRequest, { code: other.code }) : null;
}

/** Talebin acik seri numaralari: Fatura Kontrol'de bu makineler once (K-143). */
export const openRequestSerials = (requests: readonly Pick<ServiceRequest, "status" | "serialNumber">[]): Set<string> =>
  new Set(requests.filter((r) => isOpenRequest(r) && r.serialNumber).map((r) => normalizeSerial(r.serialNumber!)));
