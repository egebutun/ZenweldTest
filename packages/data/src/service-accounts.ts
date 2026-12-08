import { CENTER_POINT } from "./service";
import type { Dealer, ServiceAccount, ServiceAccountKind, ServiceTechnician } from "./types";
import { isValidEmail } from "./email-address";

/**
 * TEKNIK SERVIS HESAPLARI VE TEKNISYENLER — KURALLAR (docs/IS-KURALLARI.md ›
 * 28; KARARLAR K-131)
 *
 * Teknik servis paneline (/teknik-servis) yetkili servisler ve merkez
 * servis girer. Hesap kullanici adiyla acilir; hesabi Zenweld yonetim
 * panelinden acar. Tarayici (panel ekrani, demo modu) ve sunucu
 * (packages/db › admin-service.ts) ayni kurallari kullanir.
 */

export const SERVICE_KIND_LABELS: Record<ServiceAccountKind, string> = {
  center: "Merkez Servis",
  authorized: "Yetkili Servis",
};

/** Merkez servis hesaplarinin servis noktasi adi. */
export const CENTER_SERVICE_NAME = "Zenweld Merkez Servis";

/** Kullanici adi: 3–32 karakter; kucuk harf, rakam, nokta, tire, alt cizgi; harf ya da rakamla baslar. */
const USERNAME_RULE = /^[a-z0-9][a-z0-9._-]{2,31}$/;

/** Kullanici adi kirpilip kucuk harfe cevrilerek saklanir ve karsilastirilir. */
export const normalizeUsername = (value: string) => value.trim().toLowerCase();

export const SERVICE_ACCOUNT_ERRORS = {
  required: "Kullanıcı adı, yetkili kişi ve e-posta zorunludur.",
  username:
    "Kullanıcı adı 3–32 karakter olmalı; yalnızca küçük harf (a–z), rakam, nokta, tire ve alt çizgi içerebilir.",
  usernameTaken: "Bu kullanıcı adı başka bir hesapta kullanılıyor.",
  email: "E-posta adresi geçersiz görünüyor.",
  location: "Konum enlem ve boylamla birlikte girilmeli (ör. 41.0703 ve 28.7966).",
  dealerRequired: "Yetkili servis hesabı için Bayiler'deki yetkili servisi seçin.",
  dealerInvalid: "Seçilen kayıt bir yetkili servis değil (Bayiler'de “Yetkili Servis” türü).",
  passwordRequired: "Yeni hesap için şifre belirleyin.",
  technicianRequired: "Teknisyenin adını yazın.",
  technicianTaken: "Bu serviste aynı adla bir teknisyen var.",
};

export type ServiceAccountDraft = Pick<ServiceAccount, "username" | "kind" | "dealerId" | "contactName" | "email" | "status"> &
  /** Merkez servis noktasinin adresi ve konumu (K-134, K-143); yetkili serviste bos */
  Partial<Pick<ServiceAccount, "address" | "city" | "district" | "phone" | "lat" | "lng">>;

/** Konum: enlem -90..90, boylam -180..180; ikisi birlikte girilir. */
const validLocation = (lat: number | undefined, lng: number | undefined): boolean =>
  (lat === undefined && lng === undefined) ||
  (lat !== undefined && lng !== undefined && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180);

/**
 * Hesap formunun dogrulamasi; sorun yoksa null.
 * usernameTaken: ad baska bir hesapta var mi. dealer: secilen bayi kaydi
 * (yetkili servis hesabinda; bulunamadiysa undefined).
 */
export function serviceAccountDraftError(
  draft: ServiceAccountDraft,
  check: { usernameTaken: boolean; dealer?: Pick<Dealer, "badges"> },
): string | null {
  const username = normalizeUsername(draft.username);
  const email = draft.email.trim();
  if (!username || !draft.contactName.trim() || !email) return SERVICE_ACCOUNT_ERRORS.required;
  if (!USERNAME_RULE.test(username)) return SERVICE_ACCOUNT_ERRORS.username;
  if (check.usernameTaken) return SERVICE_ACCOUNT_ERRORS.usernameTaken;
  if (!isValidEmail(email)) return SERVICE_ACCOUNT_ERRORS.email;
  if (draft.kind === "authorized") {
    if (!draft.dealerId) return SERVICE_ACCOUNT_ERRORS.dealerRequired;
    if (!isServiceDealer(check.dealer)) return SERVICE_ACCOUNT_ERRORS.dealerInvalid;
  }
  if (!validLocation(draft.lat, draft.lng)) return SERVICE_ACCOUNT_ERRORS.location;
  return null;
}

/** Bayi kaydi yetkili servis mi (Bayiler'de "Yetkili Servis" turu). */
export const isServiceDealer = (dealer: Pick<Dealer, "badges"> | undefined): boolean =>
  Boolean(dealer?.badges.includes("yetkili-servis"));

/**
 * Hesap giris yapabilir mi: aktif olmali; yetkili servis hesabinda bagli
 * bayi Bayiler'de hala "Yetkili Servis" turunde olmali (bayi yayinda
 * olmasa da girer).
 */
export function canServiceAccountSignIn(
  account: Pick<ServiceAccount, "status" | "kind">,
  dealer: Pick<Dealer, "badges"> | undefined,
): boolean {
  return account.status === "active" && (account.kind === "center" || isServiceDealer(dealer));
}

/**
 * Hesabin talep atamasindaki servis noktasi: merkez serviste "merkez"
 * (CENTER_POINT), yetkili serviste bayi kimligi. Servis paneli ve sunucu
 * ayni kurali kullanir (Not 5.2).
 */
export const accountPoint = (account: Pick<ServiceAccount, "kind" | "dealerId">): string | undefined =>
  account.kind === "center" ? CENTER_POINT : account.dealerId;

/** Teknisyenler servis noktasina baglidir: yetkili serviste bayi kimligi, merkez serviste bos. */
export const servicePointOf = (account: Pick<ServiceAccount, "kind" | "dealerId">): string | undefined =>
  account.kind === "authorized" ? account.dealerId : undefined;

const nameKey = (name: string) => name.trim().toLocaleLowerCase("tr");

/** Teknisyen adi: zorunlu; ayni serviste ayni ad iki kez olmaz. others: o servisin diger teknisyenleri. */
export function technicianDraftError(name: string, others: Pick<ServiceTechnician, "name">[]): string | null {
  if (!name.trim()) return SERVICE_ACCOUNT_ERRORS.technicianRequired;
  if (others.some((t) => nameKey(t.name) === nameKey(name))) return SERVICE_ACCOUNT_ERRORS.technicianTaken;
  return null;
}

/**
 * Servis panelinde giris yapmis hesap: sifre ozeti yoktur; servis
 * noktasinin adi, yeri ve teknisyenleri hazir gelir.
 */
export interface ServiceSessionAccount {
  id: string;
  username: string;
  kind: ServiceAccountKind;
  dealerId?: string;
  contactName: string;
  email: string;
  /** Yetkili serviste bayinin adi; merkez serviste "Zenweld Merkez Servis" */
  serviceName: string;
  /** Yetkili serviste "ilce / il" */
  serviceLocation?: string;
  /** Servis noktasinin aktif teknisyenleri, ada gore */
  technicians: string[];
}

export function serviceSessionAccount(
  account: ServiceAccount,
  dealer: Pick<Dealer, "name" | "city" | "district"> | undefined,
  technicians: ServiceTechnician[],
): ServiceSessionAccount {
  const point = servicePointOf(account);
  return {
    id: account.id,
    username: account.username,
    kind: account.kind,
    dealerId: point,
    contactName: account.contactName,
    email: account.email,
    serviceName: account.kind === "center" ? CENTER_SERVICE_NAME : (dealer?.name ?? ""),
    serviceLocation: account.kind === "authorized" && dealer ? `${dealer.district} / ${dealer.city}` : undefined,
    technicians: technicians
      .filter((t) => t.active && t.dealerId === point)
      .map((t) => t.name)
      .sort((a, b) => a.localeCompare(b, "tr")),
  };
}
