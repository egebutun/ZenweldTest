"use client";

import Link from "@/components/common/Link";
import { MessageSquare } from "lucide-react";
import { useAuth } from "@zenweld/auth";
import { Badge, Button, EmptyState } from "@zenweld/ui";
import { formatDate } from "@zenweld/utils";
import { useT } from "@/lib/i18n-client";
import { useMemberRecords } from "@/lib/member-records";

/**
 * HESABIM › MESAJLARIM (KARARLAR K-130)
 *
 * Uyenin giris yapmisken gonderdigi mesajlar (iletisim formu ve urun
 * sayfasindaki soru), durumu ve Zenweld'in panelden yazdigi yanitlar.
 * Panelde "Yanıtlandı" olan mesaj burada da "Yanıtlandı"; "Yeni" ve
 * "Okundu" musteriye "Yanıt bekleniyor" diye gorunur. Ic not, Zenweld'e
 * giden bildirim ve yaniti yazan yoneticinin adi gosterilmez.
 */
export default function MyMessagesPage() {
  const t = useT();
  const { user } = useAuth();
  const { messages, ready, failed, retry } = useMemberRecords();

  if (!user) return null;
  if (!ready) return <div className="py-10 text-center text-zw-grey-500">{t.common.loading}</div>;
  if (failed.messages) {
    return <EmptyState icon={<MessageSquare size={38} />} title={t.account.loadFailed} action={<Button onClick={retry}>{t.errorPage.retry}</Button>} />;
  }

  if (messages.length === 0) {
    return (
      <EmptyState
        icon={<MessageSquare size={38} />}
        title={t.account.noMessages}
        action={
          <Link href="/iletisim">
            <Button>{t.account.newMessage}</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {messages.map((m) => {
        const answered = m.status === "answered";
        return (
          <div key={m.id} data-mesaj className="rounded-[4px] border border-zw-grey-200 p-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-display text-lg font-bold">{m.productName ?? m.subject ?? t.account.messageContact}</span>
              <Badge tone={answered ? "green" : "amber"}>{answered ? t.account.messageAnswered : t.account.messageWaiting}</Badge>
              <span className="ml-auto text-sm text-zw-grey-500">{formatDate(m.createdAt)}</span>
            </div>
            <div className="mt-1 text-xs font-semibold uppercase tracking-wide text-zw-grey-500">
              {m.type === "urun-destek" ? t.account.messageProduct : t.account.messageContact}
            </div>
            <p className="mt-3 whitespace-pre-line text-sm text-zw-grey-700">{m.message}</p>
            {m.replies.map((r) => (
              <div key={r.at} data-yanit className="mt-4 border-l-2 border-zw-red-600 bg-zw-grey-50 px-4 py-3">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold">{t.account.messageReply}</span>
                  <span className="ml-auto text-zw-grey-500">{formatDate(r.at)}</span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm text-zw-grey-700">{r.body}</p>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
