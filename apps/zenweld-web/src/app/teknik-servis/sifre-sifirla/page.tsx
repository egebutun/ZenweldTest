"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PASSWORD_HINT, PASSWORD_MIN_LENGTH, useServiceAuth } from "@zenweld/auth";
import Link from "@/components/common/Link";
import { ServiceAuthFrame } from "@/components/service/AuthFrame";
import { ServiceButton, ServiceField, ServiceNotice } from "@/components/service/ui";
import { useT } from "@/lib/i18n-client";

/**
 * TEKNIK SERVIS: YENI SIFRE (sifre sifirlama baglantisi; KARARLAR K-131)
 *
 * E-postadaki baglanti /teknik-servis/sifre-sifirla?anahtar=... adresini
 * acar. Anahtar 1 saat gecerli ve tek kullanimliktir. Sifre degisince
 * hesabin butun oturumlari kapanir; giris sayfasina gidilir.
 */
function ResetForm() {
  const all = useT();
  const t = all.servicePanel;
  const router = useRouter();
  const token = useSearchParams().get("anahtar") ?? "";
  const { resetPassword } = useServiceAuth();
  const [form, setForm] = useState({ password: "", again: "" });
  const [error, setError] = useState<string | null>(token ? null : all.auth.errors.resetLinkInvalid);
  const [busy, setBusy] = useState(false);
  const invalidLink = error === all.auth.errors.resetLinkInvalid;

  return (
    <ServiceAuthFrame title={t.reset.title} subtitle={t.reset.subtitle}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (form.password !== form.again) {
            setError(all.auth.passwordMismatch);
            return;
          }
          setBusy(true);
          const result = await resetPassword(token, form.password);
          setBusy(false);
          if (!result.ok) {
            setError(result.error ?? all.auth.errors.failed);
            return;
          }
          router.replace("/teknik-servis/giris?sifre=degisti");
        }}
        className="space-y-5"
      >
        {error && (
          <ServiceNotice tone="danger">
            {error}
            {invalidLink && (
              <>
                {" "}
                <Link href="/teknik-servis/sifremi-unuttum" className="font-semibold underline">
                  {t.reset.newRequest}
                </Link>
              </>
            )}
          </ServiceNotice>
        )}
        <ServiceField
          label={t.account.newPassword}
          hint={PASSWORD_HINT}
          type="password"
          required
          minLength={PASSWORD_MIN_LENGTH}
          autoComplete="new-password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <ServiceField
          label={t.account.newPasswordAgain}
          type="password"
          required
          autoComplete="new-password"
          value={form.again}
          onChange={(e) => setForm({ ...form, again: e.target.value })}
        />
        <ServiceButton type="submit" disabled={busy || !token} className="w-full">
          {t.reset.submit}
        </ServiceButton>
      </form>
    </ServiceAuthFrame>
  );
}

export default function ServiceResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetForm />
    </Suspense>
  );
}
