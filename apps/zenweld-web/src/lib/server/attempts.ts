import { normalizeRequestCode } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { fill } from "@zenweld/utils";

/**
 * SERVIS TALEBI DURUM SORGUSU: YANLIS DENEME SINIRI (KARARLAR K-134)
 *
 * Uye olmayan musteri talebini talep no ve telefonunun son 4 hanesiyle
 * sorgular (ucret onayi da ayni bilgiyle). 15 dakikada 10 yanlis denemeden
 * sonra sorgu 15 dakika kapanir; sayac iki turludur:
 *
 * - ayni adresten (IP) yapilan yanlis denemeler,
 * - ayni talep numarasina yapilan yanlis denemeler (adres degistirilerek
 *   4 hane tahmin edilmesin; o talebin sorgusu dogru bilgiyle de kapanir).
 *
 * PANEL GIRISI: AYNI ADRESTEN YANLIS DENEME SINIRI (KARARLAR K-94)
 *
 * Ayni adresten (IP) 15 dakikada 10 basarisiz panel girisinden sonra o
 * adresten panele 15 dakika giris denenemez (hangi e-postayla olursa
 * olsun). Hesap kilidi (K-94; veritabaninda, hesap + adres basina) bir
 * e-postayi korur; bu sinir farkli e-postalarla art arda denemeyi ve Islem
 * Kaydi'nin basarisiz giris satirlariyla dolmasini durdurur (kod incelemesi
 * 2.3).
 *
 * Adres bilinmiyorsa (sunucu ayari eksik ya da yanlis) adres sayilmaz:
 * bilinmeyenler tek sayacta toplanip birinin yanlislari herkesi kilitlemesin.
 *
 * KAYITLI E-POSTAYLA KAYIT: HESABIN SAHIBINE BILGI E-POSTASI (KARARLAR K-184)
 *
 * Ayni e-postaya 15 dakikada en cok bir bilgi e-postasi gider: art arda
 * kayit denemesi hesabin sahibinin e-posta kutusunu doldurmasin.
 *
 * Sayaclar bu sunucunun belleginde tutulur; birden cok sunucu calisirsa her
 * biri ayri sayar (canlidan once paylasilan depoda istek siniri kurulacak:
 * docs/YAPILACAKLAR.md › Formlar — güvenlik; sayaclarin anlatimi
 * docs/SUNUCU.md › 7 Uyelik ve › 9 Formlar). Bellek buyumesin diye her sayacta en cok
 * MAX_ENTRIES kayit durur; dolarsa en eski kayit atilir.
 */

const WINDOW_MS = 15 * 60_000;
const LIMIT = 10;

/** Sayac dolunca donen mesajlar; sure sayacin suresinden doldurulur (metin kuralla birlikte degisir). */
export const PANEL_TOO_MANY = fill(tr.auth.errors.tooManyAttempts, { minutes: WINDOW_MS / 60_000 });
export const STATUS_TOO_MANY = fill(tr.service.statusTooMany, { minutes: WINDOW_MS / 60_000 });
const MAX_ENTRIES = 20_000;
/** Suresi dolanlar en cok dakikada bir temizlenir (her yanlista butun liste taranmasin). */
const SWEEP_MS = 60_000;

type Counter = { entries: Map<string, { count: number; since: number }>; sweptAt: number };
const byIp: Counter = { entries: new Map(), sweptAt: 0 };
const byCode: Counter = { entries: new Map(), sweptAt: 0 };
const panelByIp: Counter = { entries: new Map(), sweptAt: 0 };

/** Talep numarasi sayacin anahtari: sorgudaki gibi ilk 40 karakter, bosluksuz, buyuk harf (K-178). */
const codeKey = (code: unknown) => (typeof code === "string" ? normalizeRequestCode(code.trim().slice(0, 40)) : "");

function blocked(counter: Counter, key: string, now: number): boolean {
  if (!key) return false;
  const entry = counter.entries.get(key);
  if (!entry) return false;
  if (now - entry.since > WINDOW_MS) {
    counter.entries.delete(key);
    return false;
  }
  return entry.count >= LIMIT;
}

function failed(counter: Counter, key: string, now: number): void {
  if (!key) return;
  const entry = counter.entries.get(key);
  if (entry && now - entry.since <= WINDOW_MS) {
    entry.count += 1;
    return;
  }
  counter.entries.delete(key);
  counter.entries.set(key, { count: 1, since: now });
  if (now - counter.sweptAt > SWEEP_MS) {
    counter.sweptAt = now;
    for (const [k, value] of counter.entries) if (now - value.since > WINDOW_MS) counter.entries.delete(k);
  }
  // Ekleme sirasi = baslangic sirasi: en eskiler bastadir.
  for (const k of counter.entries.keys()) {
    if (counter.entries.size <= MAX_ENTRIES) break;
    counter.entries.delete(k);
  }
}

/**
 * Adres bilinmiyorsa (sunucu ayari eksik ya da yanlis) yalnizca talep
 * numarasi sayilir: bilinmeyenler tek sayacta toplanip birinin yanlislari
 * herkesin sorgusunu kapatmasin.
 */
export function statusQueryBlocked(ip: string | undefined, code: unknown, now = Date.now()): boolean {
  return blocked(byIp, ip ?? "", now) || blocked(byCode, codeKey(code), now);
}

export function statusQueryFailed(ip: string | undefined, code: unknown, now = Date.now()): void {
  failed(byIp, ip ?? "", now);
  failed(byCode, codeKey(code), now);
}

/** Bu adresten panele giris su an kapali mi (cok basarisiz deneme). */
export function panelLoginBlocked(ip: string | undefined, now = Date.now()): boolean {
  return blocked(panelByIp, ip ?? "", now);
}

/**
 * Panel girisi denemesi sayilir; bu denemeyle adres kapandiysa true. Deneme
 * sonucu beklenmeden, girisin basinda sayilir: ayni anda gelen istekler
 * de siniri birlikte asamaz. Giris basarili olursa sayac sifirlanir
 * (panelLoginSucceeded); boylece yalnizca basarisiz denemeler kalir.
 */
export function countPanelLogin(ip: string | undefined, now = Date.now()): boolean {
  failed(panelByIp, ip ?? "", now);
  return panelLoginBlocked(ip, now);
}

/** Basarili giris: bu adresin yanlis deneme sayaci sifirlanir. */
export function panelLoginSucceeded(ip: string | undefined): void {
  if (ip) panelByIp.entries.delete(ip);
}

const registerNotices: Counter = { entries: new Map(), sweptAt: 0 };

/**
 * Kayitli e-postayla kayit denendi: hesabin sahibine bilgi e-postasi gitsin
 * mi (bu e-postaya son 15 dakikada gitmediyse evet; gidecekse sayilir).
 */
export function registerNoticeDue(email: string, now = Date.now()): boolean {
  const key = email.trim().toLowerCase();
  if (!key) return false;
  const entry = registerNotices.entries.get(key);
  if (entry && now - entry.since <= WINDOW_MS) return false;
  failed(registerNotices, key, now);
  return true;
}
