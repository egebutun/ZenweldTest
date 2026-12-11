"use client";

import { usePathname } from "next/navigation";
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
import { EmailVerifyNotice } from "./EmailVerifyNotice";
import { useT } from "@/lib/i18n-client";
import { fill } from "@zenweld/utils";

export function AccountShell({ children }: { children: React.ReactNode }) {
  const t = useT();
  const { user, ready } = useAuth();
  const pathname = usePathname();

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
            // Giristen sonra acilmak istenen sayfaya donulur (kod incelemesi 8.10).
            <ButtonLink href={`/giris?next=${encodeURIComponent(pathname)}`} size="lg">{t.nav.login}</ButtonLink>
          }
        />
      </div>
    );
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
      <div className="mb-8">
        <h1 className="font-display text-4xl font-bold uppercase">{t.account.title}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-zw-grey-600">
          {fill(t.account.welcome, { name: `${user.firstName} ${user.lastName}` })}
          <Badge tone="dark">{ROLE_LABELS[user.role]}</Badge>
        </p>
      </div>

      <EmailVerifyNotice />

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside>
          <nav className="space-y-1">
            {items.map(({ href, label, Icon }) => {
              // Alt sayfalarda da (siparis detayi gibi) sekme secili kalir;
              // Genel Bakis yalnizca /hesabim'da secilidir.
              const active = href === "/hesabim" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-2.5 rounded-[4px] px-3 py-2.5 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-zw-ink text-white"
                      : "text-zw-grey-700 hover:bg-zw-grey-100"
                  }`}
                >
                  <Icon size={17} />
                  {label}
                </Link>
              );
            })}
            <Link
              href="/cikis"
              className="mt-3 block rounded-[4px] border border-zw-grey-300 px-3 py-2.5 text-center text-sm font-semibold text-zw-grey-700 hover:border-zw-ink"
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
