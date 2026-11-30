"use client";

import { useState } from "react";
import { useServiceAuth } from "@zenweld/auth";
import Link from "@/components/common/Link";
import { ServiceAuthFrame } from "@/components/service/AuthFrame";
import { ServiceButton, ServiceField, ServiceNotice } from "@/components/service/ui";
import { useT } from "@/lib/i18n-client";

/**
 * TEKNIK SERVIS: SIFREMI UNUTTUM (KARARLAR K-131)
 *
 * Kullanici adi yazilir; baglanti hesabin kayitli e-postasina gider (e-posta
 * burada sorulmaz). Hesap olsa da olmasa da ayni mesaj gosterilir.
 * Veritabani modunda baglanti 1 saat gecerli ve tek kullanimliktir (ayni
 * hesap icin 15 dakikada bir). Demo modunda e-posta gitmez.
 */
export default function ServiceForgotPasswordPage() {
  const t = useT().servicePanel;
  const { requestPasswordReset } = useServiceAuth();
  const [username, setUsername] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <ServiceAuthFrame title={t.reset.requestTitle} subtitle={sent ? undefined : t.reset.requestSubtitle}>
      {sent ? (
        <ServiceNotice tone="success">{t.reset.requestSent}</ServiceNotice>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const result = await requestPasswordReset(username);
            setBusy(false);
            if (result.ok) setSent(true);
            else setError(result.error ?? null);
          }}
          className="space-y-5"
        >
          {error && <ServiceNotice tone="danger">{error}</ServiceNotice>}
          <ServiceField
            label={t.username}
            name="username"
            required
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <ServiceButton type="submit" disabled={busy} className="w-full">
            {t.reset.requestSubmit}
          </ServiceButton>
        </form>
      )}
      <p className="mt-6">
        <Link href="/teknik-servis/giris" className="text-sm font-semibold text-sv-tint-blue underline-offset-4 hover:underline">
          {t.backToLogin}
        </Link>
      </p>
    </ServiceAuthFrame>
  );
}
