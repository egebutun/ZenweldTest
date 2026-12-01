"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ClipboardList, FileCheck, LayoutDashboard, LogOut, Menu, UserRound, X, type LucideIcon } from "lucide-react";
import { useServiceAuth } from "@zenweld/auth";
import { SERVICE_KIND_LABELS } from "@zenweld/data";
import { ZenweldLogo } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { useT } from "@/lib/i18n-client";

/**
 * TEKNIK SERVIS PANELININ CERCEVESI (KARARLAR K-131)
 *
 * Yetkili servislerin ve merkez servisin girdigi panel. Ana sitenin ust
 * menusu, alt bilgisi ve sayfalari burada yoktur; kendi kenar cubugu ve
 * kendi oturumu vardir. Giris yapilmamissa kendi giris sayfasina
 * (/teknik-servis/giris) yonlendirir; giristen sonra ayni sayfaya donulur.
 *
 * Demo modunda yetki yalnizca tarayicida denetlenir (gercek guvenlik
 * degildir); veritabani modunda sayfalar sunucuda da korunur
 * (app/teknik-servis/(panel)/layout.tsx).
 */

interface NavItem {
  href: string;
  label: string;
  Icon: LucideIcon;
}

export function ServiceShell({ children }: { children: React.ReactNode }) {
  const t = useT().servicePanel;
  const { account, ready, logout } = useServiceAuth();
  const pathname = usePathname();
  const router = useRouter();
  // Bilerek cikis yapildiysa "geri donulecek sayfa" eklenmez.
  const leaving = useRef(false);
  // Telefonda ve tablette menu kapali gelir.
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!ready || account || leaving.current) return;
    router.replace(`/teknik-servis/giris?next=${encodeURIComponent(pathname)}`);
  }, [ready, account, pathname, router]);

  if (!ready || !account) {
    return <div className="flex min-h-screen items-center justify-center bg-sv-sheet text-sv-steel">{t.loading}</div>;
  }

  const nav: NavItem[] = [
    { href: "/teknik-servis", label: t.nav.overview, Icon: LayoutDashboard },
    { href: "/teknik-servis/talepler", label: t.nav.requests, Icon: ClipboardList },
    // Fatura Kontrol karari merkez servisindir; yetkili servis gormez (KARARLAR K-133).
    ...(account.kind === "center" ? [{ href: "/teknik-servis/fatura-kontrol", label: t.nav.invoiceCheck, Icon: FileCheck }] : []),
    { href: "/teknik-servis/hesap", label: t.nav.account, Icon: UserRound },
  ];
  const signOut = async () => {
    leaving.current = true;
    await logout();
    router.replace("/teknik-servis/giris");
  };

  return (
    <div className="min-h-screen bg-sv-sheet text-sv-ink">
      <div className="sv-tint" aria-hidden />
      <div className="lg:grid lg:min-h-[calc(100vh-5px)] lg:grid-cols-[248px_1fr]">
        <aside className="bg-sv-ink text-white lg:flex lg:flex-col">
          <div className="flex items-center justify-between gap-3 px-5 py-4 lg:block lg:px-6 lg:py-7">
            <Link href="/teknik-servis" className="block" onClick={() => setMenuOpen(false)}>
              <ZenweldLogo variant="light" className="h-6 w-auto" />
              <span className="mt-2 block font-display text-2xl font-semibold leading-none">{t.name}</span>
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="servis-menu"
              aria-label="Menü"
              className="rounded-md p-2 text-white/80 hover:bg-white/10 hover:text-white lg:hidden"
            >
              {menuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>

          <div id="servis-menu" className={`${menuOpen ? "block" : "hidden"} px-3 pb-4 lg:flex lg:flex-1 lg:flex-col lg:pb-6`}>
            <nav aria-label={t.name} className="space-y-1">
              {nav.map(({ href, label, Icon }) => {
                const active = pathname === href || (href !== "/teknik-servis" && pathname.startsWith(`${href}/`));
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-md px-3 py-3 text-base font-semibold transition-colors ${
                      active ? "bg-sv-rail text-white" : "text-white/70 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <Icon size={20} />
                    {label}
                  </Link>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={() => void signOut()}
              className="mt-4 flex w-full items-center gap-3 rounded-md px-3 py-3 text-left text-base font-semibold text-white/70 transition-colors hover:bg-white/5 hover:text-white lg:mt-auto"
            >
              <LogOut size={20} />
              {t.logout}
            </button>
          </div>
        </aside>

        <div className="min-w-0">
          <header className="border-b border-sv-line bg-white px-4 py-4 sm:px-8">
            <p data-servis-adi className="font-display text-2xl font-semibold leading-tight">
              {account.serviceName}
            </p>
            <p className="mt-0.5 text-sm text-sv-steel">
              {[SERVICE_KIND_LABELS[account.kind], account.serviceLocation, account.contactName].filter(Boolean).join(", ")}
            </p>
          </header>
          <main className="px-4 py-6 sm:px-8 sm:py-8">{children}</main>
        </div>
      </div>
    </div>
  );
}

/** Oturum yoksa (veritabani modunda sunucu fark eder) giris sayfasina; donuste ayni sayfaya gelinir. */
export function ServiceLoginRedirect() {
  const t = useT().servicePanel;
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    router.replace(`/teknik-servis/giris?next=${encodeURIComponent(pathname)}`);
  }, [pathname, router]);
  return <div className="flex min-h-screen items-center justify-center bg-sv-sheet text-sv-steel">{t.redirecting}</div>;
}
