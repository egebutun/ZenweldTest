import type { ApprovalChannel, Dealer, ServiceAccount, ServiceApprovalLine, ServiceReason, ServiceRequest, ServiceRequestPoint, ServiceRequestStatus } from "./types";

/**
 * SERVIS TALEPLERI (KARARLAR K-134; docs/IS-KURALLARI.md › 9. Servis talebi)
 *
 * - Il, 81 illik listeden secilir (PROVINCES).
 * - Servis noktalari: Bayiler'deki yayindaki yetkili servisler ve merkez
 *   servis (konumu merkez servis hesabinda; K-134). Talep en yakin noktaya
 *   kendiliginden atanir: once ayni ilce, sonra ayni il, sonra musterinin il
 *   merkezine kus ucusu en yakin nokta.
 * - Durumlar ve gecisler: service-flow.ts.
 * - Servise "yeni talebiniz var" e-postasi musterinin kisisel bilgisini
 *   icermez; servis talebi panelinden ustlenince gorur.
 */

/** 81 il ve il merkezinin enlem/boylami (plaka sirasiyla). */
export const PROVINCES: readonly { name: string; lat: number; lng: number }[] = [
  { name: "Adana", lat: 37.0, lng: 35.3213 },
  { name: "Adıyaman", lat: 37.7648, lng: 38.2786 },
  { name: "Afyonkarahisar", lat: 38.7507, lng: 30.5567 },
  { name: "Ağrı", lat: 39.7191, lng: 43.0503 },
  { name: "Amasya", lat: 40.6499, lng: 35.8353 },
  { name: "Ankara", lat: 39.9334, lng: 32.8597 },
  { name: "Antalya", lat: 36.8969, lng: 30.7133 },
  { name: "Artvin", lat: 41.1828, lng: 41.8183 },
  { name: "Aydın", lat: 37.856, lng: 27.8416 },
  { name: "Balıkesir", lat: 39.6484, lng: 27.8826 },
  { name: "Bilecik", lat: 40.1451, lng: 29.9799 },
  { name: "Bingöl", lat: 38.8847, lng: 40.4939 },
  { name: "Bitlis", lat: 38.4006, lng: 42.1095 },
  { name: "Bolu", lat: 40.7392, lng: 31.6089 },
  { name: "Burdur", lat: 37.7203, lng: 30.2908 },
  { name: "Bursa", lat: 40.1885, lng: 29.061 },
  { name: "Çanakkale", lat: 40.1553, lng: 26.4142 },
  { name: "Çankırı", lat: 40.6013, lng: 33.6134 },
  { name: "Çorum", lat: 40.5506, lng: 34.9556 },
  { name: "Denizli", lat: 37.7765, lng: 29.0864 },
  { name: "Diyarbakır", lat: 37.9144, lng: 40.2306 },
  { name: "Edirne", lat: 41.6818, lng: 26.5623 },
  { name: "Elazığ", lat: 38.681, lng: 39.2264 },
  { name: "Erzincan", lat: 39.75, lng: 39.5 },
  { name: "Erzurum", lat: 39.9043, lng: 41.2679 },
  { name: "Eskişehir", lat: 39.7767, lng: 30.5206 },
  { name: "Gaziantep", lat: 37.0662, lng: 37.3833 },
  { name: "Giresun", lat: 40.9128, lng: 38.3895 },
  { name: "Gümüşhane", lat: 40.4386, lng: 39.5086 },
  { name: "Hakkari", lat: 37.5744, lng: 43.7408 },
  { name: "Hatay", lat: 36.2028, lng: 36.1606 },
  { name: "Isparta", lat: 37.7648, lng: 30.5566 },
  { name: "Mersin", lat: 36.8121, lng: 34.6415 },
  { name: "İstanbul", lat: 41.0082, lng: 28.9784 },
  { name: "İzmir", lat: 38.4237, lng: 27.1428 },
  { name: "Kars", lat: 40.6013, lng: 43.0975 },
  { name: "Kastamonu", lat: 41.3887, lng: 33.7827 },
  { name: "Kayseri", lat: 38.7312, lng: 35.4787 },
  { name: "Kırklareli", lat: 41.7333, lng: 27.2167 },
  { name: "Kırşehir", lat: 39.1425, lng: 34.1709 },
  { name: "Kocaeli", lat: 40.7654, lng: 29.9408 },
  { name: "Konya", lat: 37.8746, lng: 32.4932 },
  { name: "Kütahya", lat: 39.4167, lng: 29.9833 },
  { name: "Malatya", lat: 38.3552, lng: 38.3095 },
  { name: "Manisa", lat: 38.6191, lng: 27.4289 },
  { name: "Kahramanmaraş", lat: 37.5858, lng: 36.9371 },
  { name: "Mardin", lat: 37.3212, lng: 40.7245 },
  { name: "Muğla", lat: 37.2153, lng: 28.3636 },
  { name: "Muş", lat: 38.9462, lng: 41.7539 },
  { name: "Nevşehir", lat: 38.6939, lng: 34.6857 },
  { name: "Niğde", lat: 37.9667, lng: 34.6833 },
  { name: "Ordu", lat: 40.9839, lng: 37.8764 },
  { name: "Rize", lat: 41.0201, lng: 40.5234 },
  { name: "Sakarya", lat: 40.7569, lng: 30.3781 },
  { name: "Samsun", lat: 41.2928, lng: 36.3313 },
  { name: "Siirt", lat: 37.9333, lng: 41.95 },
  { name: "Sinop", lat: 42.0231, lng: 35.1531 },
  { name: "Sivas", lat: 39.7477, lng: 37.0179 },
  { name: "Tekirdağ", lat: 40.9833, lng: 27.5167 },
  { name: "Tokat", lat: 40.3167, lng: 36.55 },
  { name: "Trabzon", lat: 41.0015, lng: 39.7178 },
  { name: "Tunceli", lat: 39.1079, lng: 39.5401 },
  { name: "Şanlıurfa", lat: 37.1591, lng: 38.7969 },
  { name: "Uşak", lat: 38.6823, lng: 29.4082 },
  { name: "Van", lat: 38.4891, lng: 43.4089 },
  { name: "Yozgat", lat: 39.8181, lng: 34.8147 },
  { name: "Zonguldak", lat: 41.4564, lng: 31.7987 },
  { name: "Aksaray", lat: 38.3687, lng: 34.037 },
  { name: "Bayburt", lat: 40.2552, lng: 40.2249 },
  { name: "Karaman", lat: 37.1759, lng: 33.2287 },
  { name: "Kırıkkale", lat: 39.8468, lng: 33.5153 },
  { name: "Batman", lat: 37.8812, lng: 41.1351 },
  { name: "Şırnak", lat: 37.5164, lng: 42.4611 },
  { name: "Bartın", lat: 41.6344, lng: 32.3375 },
  { name: "Ardahan", lat: 41.1105, lng: 42.7022 },
  { name: "Iğdır", lat: 39.9237, lng: 44.045 },
  { name: "Yalova", lat: 40.65, lng: 29.2667 },
  { name: "Karabük", lat: 41.2061, lng: 32.6204 },
  { name: "Kilis", lat: 36.7184, lng: 37.1212 },
  { name: "Osmaniye", lat: 37.0742, lng: 36.2478 },
  { name: "Düzce", lat: 40.8438, lng: 31.1565 },
];

/** Il adlari alfabetik (formdaki acilir liste). */
export const PROVINCE_NAMES: readonly string[] = PROVINCES.map((p) => p.name).sort((a, b) => a.localeCompare(b, "tr"));

/**
 * Yer adlarini karsilastirma bicimi: buyuk/kucuk harf, sapka ve Turkce
 * harfler fark etmez ("ISTANBUL", "istanbul", "İstanbul"; "Hakkâri", "Hakkari").
 */
export function placeKey(name: string): string {
  return name
    .trim()
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ı/g, "i")
    .replace(/\s+/g, " ");
}

const BY_KEY = new Map(PROVINCES.map((p) => [placeKey(p.name), p]));

/** Yazilan il adinin listedeki hali; listede yoksa null. */
export function provinceName(name: string | undefined | null): string | null {
  return (name && BY_KEY.get(placeKey(name))?.name) || null;
}

/** Iki nokta arasindaki kus ucusu uzaklik (km). */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/* ------------------------------ Durumlar ------------------------------ */

export const SERVICE_STATUS_LIST: readonly ServiceRequestStatus[] = ["received", "assigned", "accepted", "inspecting", "price-pending", "in-progress", "done", "cancelled"];

/** Panelde, servis panelinde ve musteride ayni yazilir. */
export const SERVICE_STATUS_LABELS: Record<ServiceRequestStatus, string> = {
  received: "Talep alındı",
  assigned: "Servise atandı",
  accepted: "Servis üstlendi",
  inspecting: "İnceleniyor",
  "price-pending": "Ücret onayı bekleniyor",
  "in-progress": "İşlemde",
  done: "Tamamlandı",
  cancelled: "İptal",
};

export const SERVICE_REASON_LABELS: Record<ServiceReason, string> = {
  kurulum: "Kurulum",
  bakim: "Bakım",
  onarim: "Onarım",
  egitim: "Kullanım/Bakım Eğitimi",
};

const isServicePoint = (d: Pick<Dealer, "active" | "badges">) => d.active && d.badges.includes("yetkili-servis");

/* ---------------------------- Servis noktalari ---------------------------- */

/** Merkez servisin nokta kimligi (talepte serviceCenter). */
export const CENTER_POINT = "merkez";
export const CENTER_NAME = "Zenweld Merkez Servis";

/** Talebin atanabildigi yer: yetkili servis (bayi) ya da merkez servis. */
export interface ServicePoint {
  /** Bayi kimligi ya da "merkez" */
  id: string;
  name: string;
  center: boolean;
  city: string;
  district: string;
  address?: string;
  phone?: string;
  lat?: number;
  lng?: number;
  /**
   * Yalnizca gosterim icin (kod incelemesi 6.6): yayindan kalkmis ya da
   * "Yetkili Servis" rozeti kaldirilmis bayi, askidaki merkez. Suren
   * islerinde adi, adresi ve telefonu gorunur; yeni talep atanmaz, merkeze
   * devredilmez (serviceCandidates, centerOpen, adminServiceActionError).
   */
  retired?: boolean;
}

/**
 * Servis noktalari: yayindaki yetkili servisler ve merkez servis; ardindan
 * yalnizca gosterim icin (retired) yayinda olmayan bayiler ve aktif hesabi
 * olmayan merkez. Merkezin adresi ve konumu ilk aktif merkez servis
 * hesabindadir (hesaplar acilis sirasiyla verilir; 6.7); konumu girilmemisse
 * merkez listenin sonunda kalir (yalnizca baska nokta yoksa atanir).
 */
export function servicePoints(dealers: Dealer[], accounts: Pick<ServiceAccount, "kind" | "status" | "address" | "city" | "district" | "phone" | "lat" | "lng">[]): ServicePoint[] {
  const point = (d: Dealer): ServicePoint => ({
    id: d.id,
    name: d.name,
    center: false,
    city: d.city,
    district: d.district ?? "",
    address: d.address,
    phone: d.phone,
    lat: d.lat,
    lng: d.lng,
  });
  const points: ServicePoint[] = dealers.filter(isServicePoint).map(point);
  const activeCenter = accounts.find((a) => a.kind === "center" && a.status === "active");
  const center = activeCenter ?? accounts.find((a) => a.kind === "center");
  const centerPoint: ServicePoint = {
    id: CENTER_POINT,
    name: CENTER_NAME,
    center: true,
    city: center?.city ?? "",
    district: center?.district ?? "",
    address: center?.address,
    phone: center?.phone,
    lat: center?.lat,
    lng: center?.lng,
  };
  if (activeCenter) points.push(centerPoint);
  // Gosterim icin: suren islerinde servisin adi kaybolmasin (6.6).
  for (const d of dealers) if (!isServicePoint(d)) points.push({ ...point(d), retired: true });
  if (!activeCenter) points.push({ ...centerPoint, retired: true });
  return points;
}

/** Talebin servis noktasi ("merkez" ya da bayi kimligi); atanmamissa undefined. */
export const pointOf = (r: Pick<ServiceRequest, "serviceCenter" | "serviceDealerId">): string | undefined =>
  r.serviceCenter ? CENTER_POINT : r.serviceDealerId;

/** Yoneticinin talebi bu durumlara almasi, servis adina ustlenme sayilir (K-134). */
const ADMIN_TAKEOVER_STATUSES: readonly ServiceRequestStatus[] = ["accepted", "inspecting", "in-progress"];

/**
 * Nokta talebi ustlendi mi (KARARLAR K-134): talep su anda o noktada ve son
 * "Servise atandı"dan (atama, ret sonrasi gecis, devir, yoneticinin atamasi
 * ya da talebi "Servise atandı"ya geri almasi) sonra:
 * - nokta talebi ustlendi (servisin elden actigi kayit ustlenilmis baslar), ya da
 * - yonetici talebi calisma durumuna aldi (Servis üstlendi, İnceleniyor,
 *   İşlemde): "bu isi o servis yapiyor" demektir, servis adina ustlenme sayilir.
 * Yoneticinin ustlenilmemis talebi kapatmasi (Tamamlandı, İptal) ustlenme
 * sayilmaz: isi yapmamis servis musterinin bilgilerini gormez. Servisin
 * musteri bilgilerini ve faturayi, musterinin servis bilgisini gormesi buna
 * baglidir.
 */
export function tookOver(r: Pick<ServiceRequest, "events" | "serviceCenter" | "serviceDealerId">, point: string | undefined): boolean {
  if (!point || pointOf(r) !== point) return false;
  let taken = false;
  for (const e of r.events ?? []) {
    if (e.status === "assigned" || e.status === "received") taken = false;
    else if (e.point === point && (e.action === "accepted" || e.action === "created")) taken = true;
    else if (e.action === "status" && ADMIN_TAKEOVER_STATUSES.includes(e.status)) taken = true;
  }
  return taken;
}

/**
 * Nokta kimligini talebin alanlarina cevirir. Iki alan da her zaman yazilir:
 * talebin uzerine yayilinca (...pointFields) eski noktayi siler.
 */
export const pointFields = (
  point: string | undefined,
): Extract<ServiceRequestPoint, { serviceCenter: true }> & { serviceDealerId: undefined } | { serviceCenter: false; serviceDealerId: string | undefined } =>
  point === CENTER_POINT ? { serviceCenter: true, serviceDealerId: undefined } : { serviceCenter: false, serviceDealerId: point };

type ServiceMatch = "district" | "city" | "distance";

interface ServiceCandidate {
  point: ServicePoint;
  match: ServiceMatch;
  /** Musterinin il merkezinden noktaya kus ucusu (km); il ya da noktanin konumu bilinmiyorsa null */
  km: number | null;
}

const RANK: Record<ServiceMatch, number> = { district: 0, city: 1, distance: 2 };

/**
 * Servis noktalari, talebe yakindan uzaga: once ayni ilce, sonra ayni il,
 * sonra il merkezine kus ucusu uzaklik (uzakligi bilinmeyen en sonda). Ilk
 * satir talebin atanacagi noktadir.
 */
export function serviceCandidates(location: { city: string; district: string }, points: ServicePoint[]): ServiceCandidate[] {
  const province = BY_KEY.get(placeKey(location.city));
  const city = placeKey(location.city);
  const district = placeKey(location.district);
  // Yalnizca gosterim icin olan noktalar (retired) aday degildir.
  return points
    .filter((point) => !point.retired)
    .map((point) => {
      const sameCity = Boolean(point.city) && placeKey(point.city) === city;
      const match: ServiceMatch = sameCity && placeKey(point.district) === district ? "district" : sameCity ? "city" : "distance";
      const located = point.lat !== undefined && point.lng !== undefined;
      return { point, match, km: province && located ? Math.round(distanceKm(province, { lat: point.lat!, lng: point.lng! })) : null };
    })
    .sort(
      (a, b) =>
        RANK[a.match] - RANK[b.match] ||
        (a.km ?? Number.MAX_SAFE_INTEGER) - (b.km ?? Number.MAX_SAFE_INTEGER) ||
        a.point.name.localeCompare(b.point.name, "tr"),
    );
}

/** "aynı ilçe", "aynı il" ya da "yaklaşık 45 km" */
export function serviceMatchText(c: Pick<ServiceCandidate, "match" | "km">): string {
  if (c.match === "district") return "aynı ilçe";
  if (c.match === "city") return "aynı il";
  return c.km === null ? "uzaklık bilinmiyor" : `yaklaşık ${c.km} km`;
}

/* ------------------------------ E-postalar ------------------------------ */

export interface ServiceMail {
  subject: string;
  body: string;
}

type RequestFields = Pick<
  ServiceRequest,
  "code" | "productName" | "reasons" | "complaint" | "city" | "district" | "companyName" | "contactName" | "contactGsm" | "phone" | "email" | "address"
>;

const reasonsText = (r: Pick<ServiceRequest, "reasons">) => r.reasons.map((x) => SERVICE_REASON_LABELS[x]).join(", ");
const machineText = (r: Pick<ServiceRequest, "productName">, categoryName?: string) =>
  categoryName ? `${r.productName} (${categoryName})` : r.productName;

/** Ayni adrese saatte en cok bu kadar "talebiniz alindi" e-postasi gider (KARARLAR K-171). */
export const SERVICE_CONFIRMATIONS_PER_HOUR = 3;
/** "Talebiniz alindi" e-postasinin konusunun basi (saatlik sinirin sayimi icin). */
export const SERVICE_CONFIRMATION_SUBJECT = "Servis talebiniz alındı";

/**
 * Musteriye talep alininca giden e-posta. Servis bilgisi icermez
 * (KARARLAR K-117). Konudaki talep numarasi sayesinde musterinin yaniti
 * talebin yazismalarina girer (K-116).
 *
 * Formdan yazilan hicbir metin (ad, sikayet, ilce) yoktur; yalnizca sitenin
 * urettigi bilgiler: talep no, katalogdaki makine adi ve listeden secilen
 * talep konusu (KARARLAR K-171). Boylece form, baskasinin adresine bizim
 * adresimizden oltalama metni gondermek icin kullanilamaz.
 */
export function serviceCreatedMail(r: RequestFields, categoryName?: string): ServiceMail {
  return {
    subject: `${SERVICE_CONFIRMATION_SUBJECT} — ${r.code}`,
    body: [
      "Merhaba,",
      "",
      "Talebiniz başarıyla oluşturulmuştur. En yakın yetkili servisimiz sizinle iletişime geçecektir.",
      "",
      `Talep no: ${r.code}`,
      `Makine: ${machineText(r, categoryName)}`,
      `Talep konusu: ${reasonsText(r)}`,
      "",
      "Bu e-postayı yanıtlayarak bize ulaşabilirsiniz. Talebinizin durumunu sitemizdeki Servis Talebi › Talep Durumu sayfasından talep numaranız ve telefonunuzun son 4 hanesiyle sorgulayabilirsiniz; üyeyseniz Hesabım › Servis Taleplerim'den izleyebilirsiniz.",
      "",
      "Zenweld",
    ].join("\n"),
  };
}

/**
 * Servise "yeni talebiniz var" (atanma, devir, yonetici atamasi): musterinin
 * kisisel bilgileri yok; talep no, makine, sikayet ve ilce/il. Servis talebi
 * teknik servis panelinden ustlenir ya da reddeder (KARARLAR K-134).
 */
export function serviceAssignedMail(r: RequestFields, point: Pick<ServicePoint, "name">, panelUrl: string, categoryName?: string): ServiceMail {
  return {
    subject: `Yeni servis talebi — ${r.code} — ${r.district} / ${r.city}`,
    body: [
      `Merhaba ${point.name},`,
      "",
      "Size yeni bir servis talebi atandı. Talebi teknik servis panelinizden üstlenin ya da nedenini yazarak reddedin; müşterinin iletişim bilgileri üstlenince görünür.",
      "",
      `Talep no: ${r.code}`,
      `Talep konusu: ${reasonsText(r)}`,
      `Makine: ${machineText(r, categoryName)}`,
      `Müşteri şikayeti: ${r.complaint}`,
      `Konum: ${r.district} / ${r.city}`,
      "",
      `Teknik servis paneli: ${panelUrl}`,
      "",
      "Zenweld",
    ].join("\n"),
  };
}

/* ------------------------- Hesabim › Servis Taleplerim ------------------------- */

/** Musterinin gordugu servis: yalnizca servis ustlendikten sonra (K-134). */
type CustomerServiceInfo = Pick<ServicePoint, "name" | "address" | "phone" | "city" | "district">;

/**
 * Musterinin gordugu alanlar (Hesabim › Servis Taleplerim, durum
 * sorgulama): ic not, atama gecmisi ve servisin kim oldugu (ustlenmeden
 * once) yok. Durum gecmisi yalnizca tarih ve durumla.
 */
export type MemberServiceRequest = Pick<
  ServiceRequest,
  "id" | "code" | "status" | "categorySlug" | "productName" | "serialNumber" | "reasons" | "complaint" | "city" | "district" | "createdAt" | "updatedAt"
> & {
  service?: CustomerServiceInfo;
  history: { at: string; status: ServiceRequestStatus }[];
  /** Garanti disi iste son onaya gonderilen liste (5.2; K-153) */
  approval?: CustomerApproval;
  /** Talep onarilmadan kapandiysa nedeni */
  closedReason?: string;
};

/** Musteriye giden ucret onayi: son liste (musteri tutarlari; hakedis yok), karari ve kimin isledigi. */
export interface CustomerApproval {
  id: string;
  sentAt: string;
  lines: Pick<ServiceApprovalLine, "kind" | "name" | "quantity" | "amount">[];
  total: number;
  decision?: "approved" | "rejected";
  decidedAt?: string;
  channel?: ApprovalChannel;
  /** Musteri simdi karar verebilir mi */
  pending: boolean;
  /** Karar verilmeden geri cekildi (talep artik onay beklemiyor; kod incelemesi 6.4) */
  withdrawn: boolean;
}

export function customerApproval(r: Pick<ServiceRequest, "status" | "approvals">): CustomerApproval | undefined {
  const latest = r.approvals?.at(-1);
  if (!latest) return undefined;
  return {
    id: latest.id,
    sentAt: latest.sentAt,
    lines: latest.lines.map(({ kind, name, quantity, amount }) => ({ kind, name, quantity, amount })),
    total: latest.total,
    ...(latest.decision ? { decision: latest.decision, decidedAt: latest.decidedAt, channel: latest.channel } : {}),
    pending: r.status === "price-pending" && !latest.decision,
    withdrawn: r.status !== "price-pending" && !latest.decision,
  };
}

/** Talep onarilmadan kapandiysa (ucret reddedildi; K-153) musteriye gorunen neden. */
export const closedReason = (r: Pick<ServiceRequest, "status" | "events">): string | undefined => {
  const last = r.events?.at(-1);
  return r.status === "cancelled" && last?.action === "closed-unrepaired" ? last.note : undefined;
};

/** Servis bilgisi gorunen durumlar (iptal edilen talepte gorunmez). */
const SERVICE_VISIBLE: readonly ServiceRequestStatus[] = ["accepted", "inspecting", "price-pending", "in-progress", "done"];

export function memberServiceRequest(r: ServiceRequest, points: ServicePoint[]): MemberServiceRequest {
  // Servis bilgisi yalnizca talebin noktasi talebi ustlendiyse (K-134).
  const point = SERVICE_VISIBLE.includes(r.status) && tookOver(r, pointOf(r)) ? points.find((p) => p.id === pointOf(r)) : undefined;
  // Musteri yalnizca durum degisimlerini gorur (ret ve yeniden atama "Servise atandı" olarak tek satir).
  const history: { at: string; status: ServiceRequestStatus }[] = [];
  for (const e of r.events ?? []) {
    if (history.at(-1)?.status !== e.status) history.push({ at: e.at, status: e.status });
  }
  return {
    id: r.id,
    code: r.code,
    status: r.status,
    categorySlug: r.categorySlug,
    productName: r.productName,
    serialNumber: r.serialNumber,
    reasons: r.reasons,
    complaint: r.complaint,
    city: r.city,
    district: r.district,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    ...(point ? { service: { name: point.name, address: point.address, phone: point.phone, city: point.city, district: point.district } } : {}),
    history,
    ...(customerApproval(r) ? { approval: customerApproval(r) } : {}),
    ...(closedReason(r) ? { closedReason: closedReason(r) } : {}),
  };
}
