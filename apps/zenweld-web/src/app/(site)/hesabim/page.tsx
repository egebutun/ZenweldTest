"use client";

import { FileText, Heart, MessageSquare, Package, ShieldCheck, Wrench } from "lucide-react";
import { useAuth } from "@zenweld/auth";
import Link from "@/components/common/Link";
import { useFavourites } from "@/lib/favourites";
import { useT } from "@/lib/i18n-client";
import { useMemberOrders } from "@/lib/member-orders";
import { useMemberRecords } from "@/lib/member-records";

export default function AccountHome() {
  const t = useT();
  const { user } = useAuth();
  const favourites = useFavourites();
  const { orders, ready, failed } = useMemberOrders();
  const records = useMemberRecords();

  if (!user) return null;

  // Okunamayan listenin sayisi "—" (0 denmez; kalan notlar 7.11).
  const count = (failed: boolean, length: number) => (failed ? "—" : records.ready ? length : "…");
  const quotes = count(records.failed.quotes, records.quotes.length);
  const warranties = count(records.failed.warranties, records.warranties.length);
  const services = count(records.failed.serviceRequests, records.serviceRequests.length);
  const messages = count(records.failed.messages, records.messages.length);

  const cards = [
    { href: "/hesabim/tekliflerim", label: t.account.myQuotes, value: quotes, Icon: FileText, show: user.role !== "admin" },
    { href: "/hesabim/siparislerim", label: t.account.myOrders, value: failed ? "—" : ready ? orders.length : "…", Icon: Package, show: user.role !== "admin" },
    { href: "/hesabim/favorilerim", label: t.account.favourites, value: favourites.failed ? "—" : favourites.ids.length, Icon: Heart, show: true },
    { href: "/hesabim/garantilerim", label: t.account.warranties, value: warranties, Icon: ShieldCheck, show: user.role !== "admin" },
    { href: "/hesabim/servis-taleplerim", label: t.account.myServiceRequests, value: services, Icon: Wrench, show: user.role !== "admin" },
    { href: "/hesabim/mesajlarim", label: t.account.myMessages, value: messages, Icon: MessageSquare, show: user.role !== "admin" },
  ].filter((c) => c.show);

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map(({ href, label, value, Icon }) => (
        <Link
          key={href}
          href={href}
          className="rounded-[4px] border border-zw-grey-200 p-5 transition-colors hover:border-zw-ink"
        >
          <Icon size={22} className="text-zw-red-600" />
          <div className="mt-3 font-display text-3xl font-bold">{value}</div>
          <div className="text-sm text-zw-grey-600">{label}</div>
        </Link>
      ))}
    </div>
  );
}
