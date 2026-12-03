"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  FileText,
  Heart,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  Package,
  ShieldCheck,
  User as UserIcon,
  Wrench,
} from "lucide-react";
import { useAuth, ROLE_LABELS } from "@zenweld/auth";
import { Badge, EmptyState } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { ButtonLink } from "@/components/common/ButtonLink";
import { useT } from "@/lib/i18n-client";

/** Siparis verilince acilan onay sayfasi: /hesabim/siparislerim/<no>?yeni=1 */
const ORDER_PAGE = /^\/hesabim\/siparislerim\/[^/]+$/;

export function AccountShell({ children }: { children: React.ReactNode }) {
  const t = useT();
  // Adresteki ?yeni=1 tarayicida okunur; sunucuda bekleme yazisi gorunur
  // (giris bilgisi de tarayicida oldugu icin sunucuda zaten o gorunur).
  return (
    <Suspense fallback={<div className="zw-container py-20 text-center text-zw-grey-500">{t.common.loading}</div>}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const t = useT();
  const { user, ready } = useAuth();
  const pathname = usePathname();
  const search = useSearchParams();
  const isNewOrder = ORDER_PAGE.test(pathname) && search.get("yeni") === "1";
  const navRef = useRef<HTMLElement>(null);

  // Telefonda menü tek satırda yana kayar; seçili bölüm görünür kalsın.
  // (Yalnızca satırı kaydırır, sayfayı değil.)
  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && current && nav.scrollWidth > nav.clientWidth) {
      nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
    }
  }, [pathname, user]);

  if (!ready) {
    return <div className="zw-container py-20 text-center text-zw-grey-500">{t.common.loading}</div>;
  }

  if (!user) {
    return (
      <div className="zw-container py-20">
        <EmptyState
          icon={<UserIcon size={40} />}
          title={t.auth.loginTitle}
          text={t.auth.loginSubtitle}
          action={
            <ButtonLink href="/giris" size="lg">{t.nav.login}</ButtonLink>
          }
        />
      </div>
    );
  }

  // Siparis onayi kendi basligiyla, hesap menusu olmadan gorunur; sayfa
  // siparis henuz ilk durumundaysa onayi, degilse detayi gosterir.
  if (isNewOrder) {
    return <div className="zw-container py-10">{children}</div>;
  }

  const items = [
    { href: "/hesabim", label: t.account.overview, Icon: LayoutDashboard },
    { href: "/hesabim/profil", label: t.account.profile, Icon: UserIcon },
    { href: "/hesabim/tekliflerim", label: t.account.myQuotes, Icon: FileText },
    { href: "/hesabim/siparislerim", label: t.account.myOrders, Icon: Package },
    { href: "/hesabim/favorilerim", label: t.account.favourites, Icon: Heart },
    { href: "/hesabim/garantilerim", label: t.account.warranties, Icon: ShieldCheck },
    { href: "/hesabim/servis-taleplerim", label: t.account.myServiceRequests, Icon: Wrench },
    { href: "/hesabim/mesajlarim", label: t.account.myMessages, Icon: MessageSquare },
    { href: "/hesabim/adreslerim", label: t.account.addresses, Icon: MapPin },
  ];

  return (
    <div className="zw-container py-10">
      <div className="mb-5 lg:mb-8">
        <h1 className="font-display text-4xl font-bold uppercase">{t.account.title}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-zw-grey-600">
          {t.account.welcome.replace("{name}", `${user.firstName} ${user.lastName}`)}
          <Badge tone="dark">{ROLE_LABELS[user.role]}</Badge>
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr] lg:gap-8">
        <aside className="min-w-0">
          {/* lg altında: başlığın altında tek satır, yana kayan bölüm sekmeleri
              (bütün bağlantılar ve sıra aynı). lg ve üstünde: soldaki liste. */}
          <nav
            ref={navRef}
            aria-label={t.account.title}
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:-mx-8 md:px-8 lg:mx-0 lg:block lg:space-y-1 lg:overflow-visible lg:px-0 lg:pb-0"
          >
            {items.map(({ href, label, Icon }) => {
              // Alt sayfalarda da (siparis detayi gibi) sekme secili kalir;
              // Genel Bakis yalnizca /hesabim'da secilidir.
              const active = href === "/hesabim" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-zw border px-3.5 text-sm font-semibold transition-colors lg:min-h-0 lg:border-transparent lg:px-3 lg:py-2.5 ${
                    active
                      ? "border-zw-ink bg-zw-ink text-white"
                      : "border-zw-grey-300 text-zw-grey-700 hover:bg-zw-grey-100 lg:border-transparent"
                  }`}
                >
                  <Icon size={17} />
                  {label}
                </Link>
              );
            })}
            <Link
              href="/cikis"
              className="flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-zw border border-zw-grey-300 px-3.5 text-sm font-semibold text-zw-grey-700 hover:border-zw-ink lg:mt-3 lg:block lg:min-h-0 lg:py-2.5 lg:text-center"
            >
              {t.nav.logout}
            </Link>
          </nav>
        </aside>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
