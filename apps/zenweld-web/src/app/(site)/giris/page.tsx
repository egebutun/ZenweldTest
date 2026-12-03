"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@zenweld/auth";
import { Alert, Button, FormRow, Input } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { useT } from "@/lib/i18n-client";

/**
 * Giristen sonra gidilecek adres yalnizca site iciyse kullanilir:
 * "/giris?next=https://sahte-site" ile gelen ziyaretci baska siteye gitmesin.
 * Adres tarayicinin kendi kuraliyla cozulur; "/\t/sahte-site" gibi gorunmez
 * karakterli hileler de yakalanir.
 */
function siteInternal(next: string | null): string | null {
  if (!next) return null;
  try {
    const url = new URL(next, window.location.origin);
    return url.origin === window.location.origin ? url.pathname + url.search + url.hash : null;
  } catch {
    return null;
  }
}

function LoginInner() {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const result = await login(email, password);
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? "Giriş yapılamadı.");
      return;
    }
    router.push(siteInternal(params.get("next")) ?? "/hesabim");
  };

  return (
    <div className="zw-container py-14">
      <div className="mx-auto max-w-md">
        <div>
          <h1 className="font-display text-4xl font-bold uppercase">{t.auth.loginTitle}</h1>
          <p className="mt-2 text-sm text-zw-grey-600">{t.auth.loginSubtitle}</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            {params.get("hesap") === "silindi" && !error && <Alert tone="success">{t.account.accountDeleted}</Alert>}
            {params.get("sifre") === "degisti" && !error && <Alert tone="success">{t.auth.reset.done}</Alert>}
            {error && <Alert tone="danger">{error}</Alert>}

            <FormRow label={t.auth.email} required htmlFor="email">
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </FormRow>

            <FormRow label={t.auth.password} required htmlFor="password">
              <Input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </FormRow>

            <div className="flex items-center justify-between">
              <Link
                href="/sifremi-unuttum"
                className="text-sm text-zw-grey-600 hover:text-zw-red-600"
              >
                {t.auth.forgotPassword}
              </Link>
            </div>

            <Button type="submit" size="lg" fullWidth disabled={busy}>
              {t.auth.submitLogin}
            </Button>

            <p className="text-center text-sm text-zw-grey-600">
              {t.auth.noAccount}{" "}
              <Link href="/kayit" className="font-semibold text-zw-red-600 hover:underline">
                {t.nav.register}
              </Link>
            </p>
          </form>

          {/* Yetkili servisler ve merkez servis kendi panelinden (K-131), bayiler ve satis temsilcileri B2B'den (K-165) girer. */}
          <div className="mt-8 space-y-2 border-t border-zw-grey-200 pt-5 text-center text-sm text-zw-grey-600">
            <p>
              {t.servicePanel.siteLoginQuestion}{" "}
              <Link href="/teknik-servis/giris" className="font-semibold text-zw-ink underline underline-offset-4 hover:text-zw-red-600">
                {t.servicePanel.siteLoginLink}
              </Link>
            </p>
            <p>
              {t.b2b.siteLoginQuestion}{" "}
              <Link href="/b2b" className="font-semibold text-zw-ink underline underline-offset-4 hover:text-zw-red-600">
                {t.b2b.siteLoginLink}
              </Link>
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="zw-container py-20">…</div>}>
      <LoginInner />
    </Suspense>
  );
}
