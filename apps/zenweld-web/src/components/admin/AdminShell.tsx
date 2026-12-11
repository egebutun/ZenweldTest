"use client";

import { useEffect, useRef, useState } from "react";
import Link from "@/components/common/Link";
import { usePathname, useRouter } from "next/navigation";
import {
  Boxes,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  Contact,
  ExternalLink,
  FileText,
  FolderOpen,
  FolderTree,
  Clapperboard,
  GalleryHorizontal,
  Handshake,
  HelpCircle,
  Info,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  LogOut,
  MapPin,
  MessageSquare,
  Newspaper,
  Package,
  Palette,
  PenLine,
  RotateCcw,
  Scale,
  ScanBarcode,
  Search,
  Settings,
  History,
  Mail,
  Menu,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Star,
  Store,
  TicketPercent,
  Users,
  Wrench,
  FileCheck,
  Cog,
  Banknote,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@zenweld/auth";
import { dismissWriteFailed, useWriteFailed } from "@zenweld/store";
import { Alert, ZenweldLogo } from "@zenweld/ui";
import { siteUrl } from "@/lib/admin-links";

/**
 * YONETIM PANELI KABUGU
 *
 * Panel ana sitenin icinde, kendi bolumunde calisir (app/yonetim): kendi
 * kabugu, kendi giris ekrani ve sitedeki musteri oturumundan ayri kendi
 * oturumu vardir. Adresi zenweld.com/yonetim; ana sitede hicbir yerden
 * baglanti verilmez.
 * Giris yapilmamissa kendi giris ekranina (/yonetim/giris) yonlendirir.
 *
 * !! GUVENLIK UYARISI !!
 * Demo amaclidir. Backend olmadigi icin yetki kontrolu yalnizca
 * tarayicida yapilir ve gelistirici araclariyla asilabilir. Canliya
 * cikmadan once sunucu tarafi kimlik dogrulama/yetkilendirme sarttir.
 */

/**
 * Sol menu gruplari. Grup basligina tiklayinca altindaki sayfalar acilir;
 * acik sayfanin grubu kendiliginden acik gelir.
 */
const DATABASE_MODE = process.env.NEXT_PUBLIC_DATA_SOURCE === "database";

const NAV_GROUPS: NavGroup[] = [
  {
    id: "satis",
    label: "Satış",
    Icon: ShoppingCart,
    items: [
      { href: "/yonetim/siparisler", label: "Siparişler", Icon: ShoppingCart },
      { href: "/yonetim/teklifler", label: "Teklifler", Icon: FileText },
      { href: "/yonetim/iade-talepleri", label: "İade Talepleri", Icon: RotateCcw },
      { href: "/yonetim/kuponlar", label: "Kuponlar", Icon: TicketPercent },
      { href: "/yonetim/magaza", label: "Mağaza Ayarları", Icon: SlidersHorizontal },
    ],
  },
  {
    id: "urunler",
    label: "Ürünler",
    Icon: Package,
    items: [
      { href: "/yonetim/urunler", label: "Ürünler", Icon: Package },
      { href: "/yonetim/kategoriler", label: "Kategoriler", Icon: FolderTree },
      { href: "/yonetim/secenekler", label: "Seçenek Tanımları", Icon: ListChecks },
      { href: "/yonetim/stok", label: "Stok Matrisi", Icon: Boxes },
      { href: "/yonetim/yorumlar", label: "Yorumlar", Icon: Star },
    ],
  },
  {
    id: "ag",
    label: "Bayi ve Satış Ağı",
    Icon: MapPin,
    items: [
      { href: "/yonetim/bayiler", label: "Bayiler", Icon: MapPin },
      { href: "/yonetim/bayilik-basvurulari", label: "Bayilik Başvuruları", Icon: Handshake },
      { href: "/yonetim/saticilar", label: "Online Satıcılar", Icon: Store },
      { href: "/yonetim/satis-temsilcileri", label: "Satış Temsilcileri", Icon: Contact },
    ],
  },
  {
    id: "musteriler",
    label: "Müşteriler ve Servis",
    Icon: Users,
    items: [
      { href: "/yonetim/uyeler", label: "Üyeler", Icon: Users },
      { href: "/yonetim/garantiler", label: "Garantiler", Icon: ShieldCheck },
      { href: "/yonetim/mesajlar", label: "Mesajlar", Icon: MessageSquare },
      { href: "/yonetim/e-posta", label: "E-posta", Icon: Mail },
    ],
  },
  {
    // Teknik servis modulu (docs/TEKNIK-SERVIS.md): asamalar bittikce ekranlari buraya eklenir.
    // Servis Kayitlari (eski Servis Talepleri) de sahibinin karariyla bu gruptadir (KARARLAR K-131, K-134).
    id: "teknik-servis",
    label: "Teknik Servis",
    Icon: Wrench,
    items: [
      { href: "/yonetim/servis-talepleri", label: "Servis Kayıtları", Icon: ClipboardList },
      // SAP'tan okunan seri numaralari arka plan verisidir: canlida (veritabani
      // modu) panelde gosterilmez; demo modunda salt okunur liste (K-132).
      ...(DATABASE_MODE ? [] : [{ href: "/yonetim/seri-numaralari", label: "Seri Numaraları", Icon: ScanBarcode }]),
      { href: "/yonetim/fatura-kontrol", label: "Fatura Kontrol", Icon: FileCheck },
      { href: "/yonetim/yedek-parcalar", label: "Yedek Parça ve Şemalar", Icon: Cog },
      { href: "/yonetim/fiyat-listeleri", label: "Fiyat Listeleri", Icon: Banknote },
      { href: "/yonetim/servis-hesaplari", label: "Servis Hesapları", Icon: KeyRound },
    ],
  },
  {
    id: "icerik",
    label: "İçerik",
    Icon: Newspaper,
    items: [
      { href: "/yonetim/tanitim", label: "Ana Sayfa Tanıtım", Icon: GalleryHorizontal },
      { href: "/yonetim/videolar", label: "Videolar", Icon: Clapperboard },
      { href: "/yonetim/haberler", label: "Haberler", Icon: Newspaper },
      { href: "/yonetim/etkinlikler", label: "Etkinlikler", Icon: CalendarDays },
      { href: "/yonetim/blog", label: "Blog", Icon: PenLine },
      { href: "/yonetim/hakkimizda", label: "Hakkımızda", Icon: Info },
      { href: "/yonetim/sss", label: "Sık Sorulan Sorular", Icon: HelpCircle },
      { href: "/yonetim/belgeler", label: "Belgeler", Icon: FolderOpen },
      { href: "/yonetim/yasal-metinler", label: "Yasal Metinler", Icon: Scale },
      { href: "/yonetim/sayfa-seo", label: "Sayfa SEO", Icon: Search },
    ],
  },
  {
    id: "ayarlar",
    label: "Ayarlar",
    Icon: Settings,
    items: [
      { href: "/yonetim/gorunum", label: "Görünüm", Icon: Palette },
      { href: "/yonetim/islem-kaydi", label: "İşlem Kaydı", Icon: History },
    ],
  },
];

interface NavItem {
  href: string;
  label: string;
  Icon: LucideIcon;
}

interface NavGroup {
  id: string;
  label: string;
  Icon: LucideIcon;
  items: NavItem[];
}

const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/** Acik sayfanin menudeki adi (telefondaki Menu dugmesinde yazar). */
function currentLabel(pathname: string): string {
  if (pathname === "/yonetim") return "Panel";
  return NAV_GROUPS.flatMap((g) => g.items).find((i) => isActive(pathname, i.href))?.label ?? "";
}

/** onNavigate: bir sayfaya tiklaninca (telefonda menu kapanir). */
function AdminNav({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  const current = NAV_GROUPS.find((g) => g.items.some((i) => isActive(pathname, i.href)))?.id;
  const [open, setOpen] = useState<Set<string>>(() => new Set(current ? [current] : []));

  // Baska bir gruptaki sayfaya gidilince o grup da acilir.
  useEffect(() => {
    if (current) setOpen((prev) => (prev.has(current) ? prev : new Set(prev).add(current)));
  }, [current]);

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const linkClass = (active: boolean) =>
    `flex items-center gap-2.5 rounded-[4px] px-3 py-2 text-sm font-semibold transition-colors ${
      active ? "bg-zw-ink text-white" : "text-zw-grey-700 hover:bg-zw-grey-200"
    }`;

  return (
    <nav className="space-y-1">
      <Link href="/yonetim" onClick={onNavigate} className={linkClass(pathname === "/yonetim")}>
        <LayoutDashboard size={17} />
        Panel
      </Link>

      {NAV_GROUPS.map((group) => {
        const expanded = open.has(group.id);
        return (
          <div key={group.id}>
            <button
              type="button"
              onClick={() => toggle(group.id)}
              aria-expanded={expanded}
              className={`flex w-full items-center gap-2.5 rounded-[4px] px-3 py-2.5 text-left text-sm font-bold transition-colors hover:bg-zw-grey-200 ${
                group.id === current ? "text-zw-red-700" : "text-zw-ink"
              }`}
            >
              <group.Icon size={17} />
              <span className="flex-1">{group.label}</span>
              <ChevronDown size={15} className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
            </button>
            {expanded && (
              <div className="mb-1 ml-4 space-y-0.5 border-l border-zw-grey-200 pl-2">
                {group.items.map(({ href, label, Icon }) => (
                  <Link key={href} href={href} onClick={onNavigate} className={linkClass(isActive(pathname, href))}>
                    <Icon size={15} />
                    {label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, ready, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  // Bilerek cikis yapildiysa "geri donulecek sayfa" eklenmez.
  const leaving = useRef(false);
  const writeFailed = useWriteFailed();
  // Telefonda ve tablette (lg altinda) menu kapali gelir; Menu dugmesiyle acilir.
  const [menuOpen, setMenuOpen] = useState(false);

  // Giris yoksa panelin kendi giris ekranina; donuste ayni sayfaya gelinir.
  useEffect(() => {
    if (!ready || user || leaving.current) return;
    router.replace(`/yonetim/giris?next=${encodeURIComponent(pathname)}`);
  }, [ready, user, pathname, router]);

  if (!ready || !user) {
    return <div className="py-20 text-center text-zw-grey-500">Yükleniyor…</div>;
  }

  return (
    <div className="min-h-screen bg-zw-grey-50">
      {/* Panelin kendi ust cubugu — ana sitenin menusu burada yok. */}
      <header className="bg-zw-ink text-white">
        <div className="zw-container flex flex-wrap items-center gap-3 py-3">
          <Link href="/yonetim" className="flex items-center gap-3">
            <ZenweldLogo variant="light" className="h-6 w-auto" />
            <span className="rounded-[3px] bg-zw-red-600 px-2 py-0.5 text-[11px] font-bold uppercase">
              Yönetim Paneli
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-4 text-sm">
            <a
              href={siteUrl("/")}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-white/80 hover:text-white"
            >
              <ExternalLink size={15} />
              Siteyi aç
            </a>
            <span className="hidden text-white/60 sm:inline">
              {user.firstName} {user.lastName}
            </span>
            <button
              type="button"
              onClick={async () => {
                leaving.current = true;
                await logout();
                router.replace("/yonetim/giris");
              }}
              className="flex items-center gap-1.5 rounded-[4px] bg-white/10 px-3 py-1.5 font-semibold hover:bg-white/20"
            >
              <LogOut size={15} />
              Çıkış
            </button>
          </div>
        </div>
      </header>

      <div className="zw-container py-8">
        <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
          <aside>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="panel-menu"
              className="flex w-full items-center gap-2.5 rounded-[4px] border border-zw-grey-200 bg-white px-3 py-2.5 text-left text-sm font-bold lg:hidden"
            >
              <Menu size={17} />
              <span className="flex-1">Menü</span>
              <span className="truncate font-semibold text-zw-grey-500">{currentLabel(pathname)}</span>
              <ChevronDown size={15} className={`shrink-0 transition-transform ${menuOpen ? "rotate-180" : ""}`} />
            </button>
            <div id="panel-menu" className={menuOpen ? "mt-2 lg:mt-0" : "hidden lg:block"}>
              <AdminNav onNavigate={() => setMenuOpen(false)} />
            </div>
          </aside>

          <div className="min-w-0">
            {/* Tum panel icin tek uyari: kayit tarayici deposuna yazilamadi. */}
            {writeFailed && (
              <div role="alert" className="sticky top-0 z-30 mb-4">
                <Alert tone="danger">
                  <span className="flex items-start justify-between gap-3">
                    <span>
                      <strong>Kaydedilemedi:</strong> tarayıcı deposu dolu, son değişiklik uygulanmadı.
                      Büyük görselleri ya da kullanılmayan kayıtları silip tekrar deneyin.
                    </span>
                    <button type="button" onClick={dismissWriteFailed} className="shrink-0 font-semibold hover:underline">
                      Kapat
                    </button>
                  </span>
                </Alert>
              </div>
            )}
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminPageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-3xl font-bold uppercase">{title}</h1>
        {description && <p className="mt-1 text-sm text-zw-grey-600">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function AdminCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[4px] border border-zw-grey-200 bg-white p-5 ${className}`}>
      {children}
    </div>
  );
}
