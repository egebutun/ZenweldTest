/**
 * MENU SEMBOLLERI
 *
 * Ust menudeki Destek ve Garanti ile Kesfet listeleri ve /destek
 * sayfasindaki kartlar bu sembolleri kullanir; urun menulerinin gruplari
 * GroupIcon'u. 24x24 izgarada cizildi; cizgi kalinligi ve renk
 * (currentColor) kullanildigi yerden gelir.
 */

export type MenuIconName =
  // Destek ve Garanti
  | "iletisim"
  | "sss"
  | "bayi-servis"
  | "servis-talebi"
  | "iade"
  | "garanti-kayit"
  | "garanti-sorgulama"
  | "garanti-kosullari"
  // Kesfet
  | "hakkimizda"
  | "satis-temsilcileri"
  | "bayilik-basvurusu"
  | "haberler"
  | "etkinlikler"
  | "blog"
  | "videolar"
  | "urun-secici"
  | "kaynak-rehberi"
  | "msds"
  | "parti-sertifikalari";

const PATHS: Record<MenuIconName, React.ReactNode> = {
  // Zarf
  iletisim: (
    <>
      <rect x="3" y="5.25" width="18" height="13.5" rx="2.25" />
      <path d="m3.75 6.75 8.25 6.25 8.25-6.25" />
    </>
  ),
  // Soru isareti, daire icinde
  sss: (
    <>
      <circle cx="12" cy="12" r="9.25" />
      <path d="M9.35 9.4a2.75 2.75 0 0 1 5.3.95c0 1.85-2.65 2.4-2.65 4.15" />
      <circle cx="12" cy="17.35" r="0.95" fill="currentColor" stroke="none" />
    </>
  ),
  // Konum isareti ve zemin cizgisi
  "bayi-servis": (
    <>
      <path d="M12 19.25s-6.25-5.2-6.25-10.3a6.25 6.25 0 0 1 12.5 0c0 5.1-6.25 10.3-6.25 10.3Z" />
      <circle cx="12" cy="8.95" r="2.3" />
      <path d="M7.25 21.75h9.5" />
    </>
  ),
  // Anahtar
  "servis-talebi": (
    <path d="M19.23 6.96 16.73 9.46a1.55 1.55 0 0 1-2.19-2.19l2.5-2.5a4.7 4.7 0 0 0-6.23 6.37l-6.44 6.43a1.45 1.45 0 0 0 2.06 2.06l6.43-6.44a4.7 4.7 0 0 0 6.37-6.23Z" />
  ),
  // Iki yonlu donus oklari
  iade: (
    <>
      <path d="M5.05 9.47A7.4 7.4 0 0 1 18.06 7.76" />
      <path d="M18.95 14.53A7.4 7.4 0 0 1 5.94 16.24" />
      <path d="M18.48 4.38 18.06 7.76l-3.31-.77" />
      <path d="M5.52 19.62 5.94 16.24l3.31.77" />
    </>
  ),
  // Kalkan ve arti: garantiyi kaydet
  "garanti-kayit": (
    <>
      <path d="M12 2.9 19 5.55v5.6c0 4.45-2.9 8.05-7 9.85-4.1-1.8-7-5.4-7-9.85v-5.6Z" />
      <path d="M12 8.6v6M9 11.6h6" />
    </>
  ),
  // Buyutec ve onay: garantiyi sorgula
  "garanti-sorgulama": (
    <>
      <circle cx="10.6" cy="10.6" r="6.6" />
      <path d="m15.4 15.4 5.1 5.1" />
      <path d="m7.9 10.75 1.95 1.95 3.45-3.6" />
    </>
  ),
  // Kosullar belgesi
  "garanti-kosullari": (
    <>
      <path d="M14.25 2.75H7.5a2.25 2.25 0 0 0-2.25 2.25v14a2.25 2.25 0 0 0 2.25 2.25h9a2.25 2.25 0 0 0 2.25-2.25V7.25Z" />
      <path d="M14.25 2.75v4.5h4.5" />
      <path d="M8.75 12.25h6.5M8.75 15.75h6.5M8.75 8.75h2.75" />
    </>
  ),
  // Fabrika
  "hakkimizda": (
    <>
      <path d="M2.75 20.25h18.5" />
      <path d="M4.25 20.25V10.5l4.75 3.25V10.5l4.75 3.25V4.75h4.5v15.5" />
      <path d="M7.25 17.25h2.5M11.75 17.25h2.5" />
    </>
  ),
  // Kulaklikli kisi
  "satis-temsilcileri": (
    <>
      <circle cx="12" cy="9.5" r="2.75" />
      <path d="M5 20.25c.55-3.55 3.4-5.75 7-5.75s6.45 2.2 7 5.75" />
      <path d="M6.25 10a5.75 5.75 0 0 1 11.5 0" />
      <path d="M17.75 10v1.25a2 2 0 0 1-2 2H14.5" />
    </>
  ),
  // Tenteli dukkan
  "bayilik-basvurusu": (
    <>
      <path d="M4.25 11.75v8h15.5v-8" />
      <path d="M3 9 4.5 4.25h15L21 9" />
      <path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
      <path d="M10 19.75v-4.5h4v4.5" />
    </>
  ),
  // Gazete
  "haberler": (
    <>
      <path d="M3.75 4.25h12.5v13.5a2 2 0 0 0 2 2H5.75a2 2 0 0 1-2-2Z" />
      <path d="M16.25 8.75h4v9a2 2 0 0 1-2 2" />
      <path d="M7 8.25h6M7 11.75h6M7 15.25h3.5" />
    </>
  ),
  // Takvim
  "etkinlikler": (
    <>
      <rect x="3.75" y="5.25" width="16.5" height="15" rx="2" />
      <path d="M3.75 9.75h16.5M8 3.25v4M16 3.25v4" />
      <circle cx="8.25" cy="13.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="12" cy="13.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="15.75" cy="13.5" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="8.25" cy="17" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  // Oynat isaretli ekran
  "videolar": (
    <>
      <rect x="3.75" y="5.25" width="16.5" height="13.5" rx="2" />
      <path d="m10.25 9.25 4.5 2.75-4.5 2.75Z" />
    </>
  ),
  // Kalem
  "blog": (
    <>
      <path d="M15 4.5 19.5 9 9.25 19.25l-5 1 1-5Z" />
      <path d="m12.75 6.75 4.5 4.5" />
      <path d="M13.5 20.25h6.75" />
    </>
  ),
  // Ayar surgusu
  "urun-secici": (
    <>
      <path d="M4 6.5h9M17 6.5h3M4 12h3M11 12h9M4 17.5h11M19 17.5h1" />
      <circle cx="15" cy="6.5" r="2" />
      <circle cx="9" cy="12" r="2" />
      <circle cx="17" cy="17.5" r="2" />
    </>
  ),
  // Acik kitap
  "kaynak-rehberi": (
    <>
      <path d="M12 6.5c-1.9-1.5-4.6-2-8.25-1.75v13c3.65-.25 6.35.25 8.25 1.75 1.9-1.5 4.6-2 8.25-1.75v-13C16.6 4.5 13.9 5 12 6.5Z" />
      <path d="M12 6.5v13" />
    </>
  ),
  // Deney sisesi
  "msds": (
    <>
      <path d="M9.25 3.25h5.5" />
      <path d="M10 3.25v5.5l-5.1 8.9a1.75 1.75 0 0 0 1.5 2.6h11.2a1.75 1.75 0 0 0 1.5-2.6L14 8.75v-5.5" />
      <path d="M7.1 14.75h9.8" />
    </>
  ),
  // Muhurlu sertifika
  "parti-sertifikalari": (
    <>
      <path d="M20.25 10.25V6a1.75 1.75 0 0 0-1.75-1.75h-13A1.75 1.75 0 0 0 3.75 6v10.5a1.75 1.75 0 0 0 1.75 1.75h6" />
      <path d="M7.25 8.5h9.5M7.25 12h4.5" />
      <circle cx="16.75" cy="14" r="2.75" />
      <path d="m15.1 16.2-.6 4.3 2.25-1.1 2.25 1.1-.6-4.3" />
    </>
  ),
};

/**
 * URUN MENULERINDEKI GRUP SIMGELERI (Ekipmanlar, Guvenlik, Aksesuarlar,
 * Dolgu Metalleri; KARARLAR K-161)
 *
 * Grubun adresine (slug) gore; panelden eklenen yeni grupta genel kutu
 * simgesi. Gecicidir, yeniden tasarlanacak (docs/YAPILACAKLAR.md).
 */
const GROUP_PATHS: Record<string, React.ReactNode> = {
  // Ekranli, dugmeli inverter kaynak makinesi
  "kaynak-makineleri": (
    <>
      <rect x="3.25" y="7.75" width="17.5" height="12" rx="1.75" />
      <path d="M8.75 7.75v-2a1 1 0 0 1 1-1h4.5a1 1 0 0 1 1 1v2" />
      <rect x="6" y="10.5" width="6" height="3" rx="0.5" />
      <circle cx="16.5" cy="12" r="1.6" />
      <circle cx="7.5" cy="16.75" r="1" />
      <circle cx="11.5" cy="16.75" r="1" />
      <path d="M15 16.75h3" />
    </>
  ),
  // Lazer kafasi, kesikli isin ve kivilcim
  "lazer-makineleri": (
    <>
      <rect x="7.75" y="2.75" width="8.5" height="5" rx="1" />
      <path d="M10 7.75h4l-.75 2.75h-2.5Z" />
      <path d="M12 10.5v1.5M12 14v1.5" />
      <path d="M3.75 20.25h16.5" />
      <path d="M12 17.5v.01" />
      <path d="M9.5 18.5l-1.25-.75M14.5 18.5l1.25-.75" />
    </>
  ),
  // Onden kaynak maskesi ve cami
  "kaynak-maskeleri": (
    <>
      <path d="M5.25 10a6.75 6.75 0 0 1 13.5 0v4.5a5.75 5.75 0 0 1-5.75 5.75h-2a5.75 5.75 0 0 1-5.75-5.75Z" />
      <rect x="8" y="10.25" width="8" height="3.75" rx="0.75" />
      <path d="M10 17.25h4" />
    </>
  ),
  // Boyun askili, cepli kaynak onlugu
  "koruyucu-giyim": (
    <>
      <path d="M9.25 3.5c0 2 1.2 3.75 2.75 3.75s2.75-1.75 2.75-3.75" />
      <path d="M7.5 7.25h9l1.25 13H6.25Z" />
      <path d="M7.35 10.75H4.5M16.65 10.75h2.85" />
      <path d="M9.75 13.5h4.5v3.25h-4.5Z" />
    </>
  ),
  // El tipi lazer kaynak kafasi
  "lazer-aksesuarlari": (
    <>
      <path d="M3.75 9.25h10.5a1.75 1.75 0 0 1 1.75 1.75v.5a1.75 1.75 0 0 1-1.75 1.75H3.75Z" />
      <path d="M16 10.25h2.25v2h-2.25" />
      <path d="M7 13.25l-1.75 6.5h3l1.5-6.5" />
      <path d="M20.25 11.25h.01" />
      <path d="M19.75 7.75l1.5-1.25M19.75 14.75l1.5 1.25" />
    </>
  ),
  // Kugu boyunlu MIG torcu
  "mig-aksesuarlari": (
    <>
      <path d="M3.5 19 7.75 14.75l2.25 2.25-4.25 4.25Z" />
      <path d="M8.9 15.85c.35-4.6 3.4-8.1 8.1-8.6" />
      <path d="M16 5.25 18.75 8l2-2L18 3.25Z" />
      <path d="M7.25 17.75l.75.75" />
    </>
  ),
  // TIG torcu: arka kapak, seramik meme, tungsten
  "tig-aksesuarlari": (
    <>
      <rect x="14" y="2.75" width="3.75" height="7" rx="1.5" />
      <path d="M13.75 9.75h4.25l-.75 3.5h-2.75Z" />
      <path d="M15.88 13.25v3.5" />
      <path d="M14 8.5 5 17.5l2.25 2.25 7.5-7.5" />
    </>
  ),
  // Kaplamali elektrot ve ucunda kivilcim
  "mma-aksesuarlari": (
    <>
      <path d="M5.25 16.5 14.5 7.25l2.25 2.25-9.25 9.25Z" />
      <path d="M6.4 17.6 3.25 20.75" />
      <path d="M17.75 6.25l.75-.75" />
      <path d="M19.75 6.75h1.75M17.25 4.25V2.5M19.5 4.5l1.25-1.25" />
    </>
  ),
  // Plazma memesi ve ikiye kesilen sac
  "plazma-kesme-aksesuarlari": (
    <>
      <path d="M9.75 3.25h4.5l-.75 6.25h-3Z" />
      <path d="M11 9.5h2l-1 2.25Z" />
      <path d="M12 13v2.5" />
      <path d="M3.75 18.25h6.75M13.5 18.25h6.75" />
      <path d="M10.5 18.25l1.5-1 1.5 1" />
      <path d="M8.25 15.5l-1-1M15.75 15.5l1-1" />
    </>
  ),
  // Alet cantasi
  "diger-aksesuarlar": (
    <>
      <rect x="3.25" y="9" width="17.5" height="11" rx="1.5" />
      <path d="M9 9V6.75A1.25 1.25 0 0 1 10.25 5.5h3.5A1.25 1.25 0 0 1 15 6.75V9" />
      <path d="M3.25 13.5h17.5" />
      <path d="M10.5 12.25v2.5h3v-2.5" />
    </>
  ),
  // Tel makarasi ve cikan tel
  "mig-telleri": (
    <>
      <circle cx="12" cy="12.75" r="8" />
      <circle cx="12" cy="12.75" r="3" />
      <path d="M12 4.75h8.25" />
      <path d="M7.5 12.75h1.5M15 12.75h1.5" />
    </>
  ),
  // Bagli duz TIG cubuklari
  "tig-telleri": (
    <>
      <path d="M3.75 15.75 15.75 3.75" />
      <path d="M5.75 17.75 17.75 5.75" />
      <path d="M7.75 19.75 19.75 7.75" />
      <path d="M8.75 12.25l3 3" />
      <path d="M15.75 3.75l1 1M17.75 5.75l1 1M19.75 7.75l1 1" />
    </>
  ),
};

/** Adresi listede olmayan (panelden eklenen) grubun simgesi: kutu. */
const GROUP_FALLBACK = (
  <>
    <path d="M3.75 7.5 12 3.25l8.25 4.25v9L12 20.75 3.75 16.5Z" />
    <path d="M3.75 7.5 12 11.75l8.25-4.25M12 11.75v9" />
  </>
);

export function GroupIcon({ slug, size = 20, className }: { slug: string; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-grup-simge={slug}
      className={className}
    >
      {GROUP_PATHS[slug] ?? GROUP_FALLBACK}
    </svg>
  );
}

export function MenuIcon({
  name,
  size = 24,
  strokeWidth = 1.75,
  className,
}: {
  name: MenuIconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {PATHS[name]}
    </svg>
  );
}
