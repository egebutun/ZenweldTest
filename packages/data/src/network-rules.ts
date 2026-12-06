import { isValidBusinessTaxNumber } from "./payment";
import type { Dealer, ForceContact, Retailer, SalesRep } from "./types";

/**
 * BAYI AGI KAYIT KURALLARI — PANEL (demo ve veritabani modu ayni)
 *
 * Bayiler, Online Satıcılar ve Satış Temsilcileri formlarinin dogrulamasi.
 * Tarayici (panel ekranlari) ve sunucu (packages/db › admin-network.ts) ayni
 * kurallari kullanir; sunucu tarayicidan geleni yeniden denetler.
 */

/** Bir online magaza yalnizca bir bayiye baglanabilir (dealers.retailer_id tekil). */
export const DEALER_STORE_TAKEN =
  "Bu online mağaza başka bir bayiye bağlı. Bir online mağaza yalnızca bir bayiye bağlanabilir.";

/** Bayi: ad, sehir ve tur (Yetkili Bayi, Yetkili Servis ya da ikisi) zorunlu. Sorun yoksa null. */
export function dealerDraftError(dealer: Pick<Dealer, "name" | "city" | "badges" | "taxNumber">): string | null {
  if (!dealer.name.trim() || !dealer.city.trim()) return "Bayi adı ve şehir zorunludur.";
  if (!dealer.badges.length) return "Bayi türünü seçin: Yetkili Bayi, Yetkili Servis ya da ikisi.";
  // VKN isteğe bağlı; SAP'taki satış kaydının alıcısı bu numarayla bayiyle eşleşir (KARARLAR K-132).
  if (dealer.taxNumber && !isValidBusinessTaxNumber(dealer.taxNumber)) return DEALER_TAX_NUMBER_INVALID;
  return null;
}

export const DEALER_TAX_NUMBER_INVALID =
  "Vergi kimlik numarası geçersiz: 10 haneli VKN (şahıs firmalarında 11 haneli T.C. kimlik no) olmalı; haneleri kontrol edin.";

/** Bir Force bayisinde en fazla bu kadar yetkili (KARARLAR K-164). */
export const FORCE_CONTACT_LIMIT = 5;

/**
 * Force yetkilileri: en fazla 5; her yetkilide ad soyad ve telefon (en az 10
 * rakam) zorunlu, e-posta girildiyse gecerli. Sorun yoksa null.
 */
export function forceContactsError(contacts: readonly Pick<ForceContact, "name" | "phone" | "email">[]): string | null {
  if (contacts.length > FORCE_CONTACT_LIMIT) return `Bir bayide en fazla ${FORCE_CONTACT_LIMIT} Force yetkilisi olabilir.`;
  for (const [i, c] of contacts.entries()) {
    const label = `${i + 1}. Force yetkilisi`;
    if (!c.name.trim() || !c.phone.trim()) return `${label}: ad soyad ve telefon zorunludur.`;
    if (c.phone.replace(/\D/g, "").length < 10) return `${label}: telefon numarası eksik görünüyor (ör. +90 532 000 00 00).`;
    const email = c.email?.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return `${label}: e-posta adresi geçersiz görünüyor.`;
  }
  return null;
}

/** Online satici: ad ve site adresi zorunlu. Sorun yoksa null. */
export function retailerDraftError(retailer: Pick<Retailer, "name" | "websiteUrl">): string | null {
  if (!retailer.name.trim() || !retailer.websiteUrl.trim()) return "Satıcı adı ve site adresi zorunludur.";
  return null;
}

/** Satis temsilcisi: ad, bolge, telefon (en az 10 rakam) ve gecerli e-posta zorunlu. Sorun yoksa null. */
export function salesRepDraftError(rep: Pick<SalesRep, "name" | "region" | "phone" | "email">): string | null {
  const email = rep.email.trim();
  if (!rep.name.trim() || !rep.region.trim() || !rep.phone.trim() || !email) {
    return "Ad soyad, bölge / görev, telefon ve e-posta zorunludur.";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "E-posta adresi geçersiz görünüyor.";
  if (rep.phone.replace(/\D/g, "").length < 10) return "Telefon numarası eksik görünüyor (ör. +90 532 000 00 00).";
  return null;
}
