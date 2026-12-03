"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { isValidEmail, useAuth } from "@zenweld/auth";
import { Alert, Button, FormErrorSummary, FormRow, Input, useFormErrors } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { useT } from "@/lib/i18n-client";
import { nextQuery, siteInternal } from "@/lib/site-internal";

function LoginInner() {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const v = useFormErrors({
    email: !email.trim() ? t.form.required : !isValidEmail(email.trim()) && t.form.invalidEmail,
    password: !password && t.form.required,
  });
  const failed = v.message !== null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!v.check()) return;
    setBusy(true);
    const result = await login(email, password);
    setBusy(false);
    if (!result.ok) {
      v.fail(result.error ?? "Giriş yapılamadı.");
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

          <form onSubmit={submit} noValidate className="mt-8 space-y-4">
            {params.get("hesap") === "silindi" && !failed && <Alert tone="success">{t.account.accountDeleted}</Alert>}
            {params.get("sifre") === "degisti" && !failed && <Alert tone="success">{t.auth.reset.done}</Alert>}
            <FormErrorSummary form={v} text={t.form.summary} />

            <FormRow label={t.auth.email} required htmlFor="email" error={v.errors.email}>
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </FormRow>

            <FormRow label={t.auth.password} required htmlFor="password" error={v.errors.password}>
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
              {/* Odemeden gelen ziyaretci "Uye Ol"a basarsa da odemeye doner. */}
              <Link href={`/kayit${nextQuery(params.get("next"))}`} className="font-semibold text-zw-red-600 hover:underline">
                {t.nav.register}
              </Link>
            </p>
          </form>

          {/* Yetkili servisler ve merkez servis kendi panelinden girer (KARARLAR K-131). */}
          <p className="mt-8 border-t border-zw-grey-200 pt-5 text-center text-sm text-zw-grey-600">
            {t.servicePanel.siteLoginQuestion}{" "}
            <Link href="/teknik-servis/giris" className="font-semibold text-zw-ink underline underline-offset-4 hover:text-zw-red-600">
              {t.servicePanel.siteLoginLink}
            </Link>
          </p>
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
