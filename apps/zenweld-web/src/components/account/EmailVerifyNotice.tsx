"use client";

import { useState } from "react";
import { MailWarning } from "lucide-react";
import { useAuth } from "@zenweld/auth";
import { Alert, Button } from "@zenweld/ui";
import { fill } from "@zenweld/utils";
import { accountRequest } from "@/lib/account-api";
import { useT } from "@/lib/i18n-client";

/**
 * E-POSTA DOGRULANMADI UYARISI (Hesabim; KARARLAR K-184)
 *
 * Yalnizca veritabani modunda, e-postasi dogrulanmamis uyede gorunur:
 * garanti kayitlari ve kisiye ozel kuponlar dogrulayinca acilir.
 * "Baglantiyi Yeniden Gonder" yeni dogrulama baglantisi ister (15 dakikada
 * bir; yenisi eskisini gecersiz kilar).
 */
export function EmailVerifyNotice() {
  const t = useT();
  const { user, api } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  if (!api || !user || user.emailVerified !== false) return null;

  const resend = async () => {
    setBusy(true);
    const answer = await accountRequest<{ email?: string; verified?: boolean }>(api, "dogrulama-gonder", {});
    setBusy(false);
    if (!answer.ok) return setMessage({ tone: "error", text: answer.error });
    setMessage(
      answer.verified
        ? { tone: "ok", text: t.auth.verify.alreadyVerified }
        : { tone: "ok", text: fill(t.auth.verify.resent, { email: answer.email ?? user.email }) },
    );
  };

  return (
    <div data-dogrulama className="mb-6">
      <Alert tone="warning">
        <p className="flex items-start gap-2">
          <MailWarning size={18} className="mt-0.5 shrink-0" />
          <span>{fill(t.auth.verify.banner, { email: user.email })}</span>
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void resend()}>
            {t.auth.verify.resend}
          </Button>
          {message && (
            <span className={message.tone === "ok" ? "font-semibold" : "font-semibold text-zw-red-700"}>
              {message.text}
            </span>
          )}
        </div>
      </Alert>
    </div>
  );
}
