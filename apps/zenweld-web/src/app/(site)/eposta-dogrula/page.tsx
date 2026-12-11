"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@zenweld/auth";
import { Alert, Button } from "@zenweld/ui";
import { ButtonLink } from "@/components/common/ButtonLink";
import { useT } from "@/lib/i18n-client";

/**
 * E-POSTA DOGRULAMA (KARARLAR K-184; yalnizca veritabani modu)
 *
 * E-postadaki baglanti /eposta-dogrula?anahtar=... adresini acar. Dogrulama
 * dugmeye basinca yapilir (sayfanin acilmasi dogrulamaz: e-posta
 * programlarinin baglantiyi onceden acmasi ise yaramasin). Anahtar 24 saat
 * gecerli ve tek kullanimliktir; oturum gerekmez. Demo modunda dogrulama
 * yoktur; baglanti gecersiz sayilir.
 */
function VerifyForm() {
  const t = useT();
  const token = useSearchParams().get("anahtar") ?? "";
  const { user, verifyEmail } = useAuth();
  const [error, setError] = useState<string | null>(token ? null : t.auth.errors.verifyLinkInvalid);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <div className="zw-container py-16">
      <div className="mx-auto max-w-md">
        <h1 className="font-display text-3xl font-bold uppercase">{t.auth.verify.title}</h1>
        {done ? (
          <div className="mt-6 space-y-4">
            <Alert tone="success">{t.auth.verify.done}</Alert>
            <ButtonLink href={user ? "/hesabim" : "/giris?next=%2Fhesabim"} size="lg" fullWidth>
              {t.auth.verify.goAccount}
            </ButtonLink>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <p className="text-sm text-zw-grey-600">{t.auth.verify.intro}</p>
            {error && <Alert tone="danger">{error}</Alert>}
            <Button
              type="button"
              fullWidth
              size="lg"
              disabled={busy || !token}
              onClick={async () => {
                setBusy(true);
                const result = await verifyEmail(token);
                setBusy(false);
                if (!result.ok) {
                  setError(result.error ?? t.auth.errors.verifyLinkInvalid);
                  return;
                }
                setError(null);
                setDone(true);
              }}
            >
              {t.auth.verify.submit}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyForm />
    </Suspense>
  );
}
