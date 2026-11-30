"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useServiceAuth } from "@zenweld/auth";
import Link from "@/components/common/Link";
import { ServiceAuthFrame } from "@/components/service/AuthFrame";
import { ServiceButton, ServiceField, ServiceNotice } from "@/components/service/ui";
import { useT } from "@/lib/i18n-client";

/**
 * TEKNIK SERVIS GIRISI (KARARLAR K-131)
 *
 * Ana sitenin uye girisinden ve yonetici girisinden tamamen ayri. Kullanici
 * adi ve sifreyle girilir; e-posta alani ve "Uye ol" yoktur (hesaplari
 * Zenweld acar). Veritabani modunda giris sunucuda yapilir (oturum 12 saat,
 * yanlis sifre siniri); demo modunda tarayicidadir.
 */
function LoginForm() {
  const t = useT().servicePanel;
  const { account, ready, login } = useServiceAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  // Yalnizca modul ici adreslere yonlendir (acik yonlendirme olmasin).
  const target = next && (next === "/teknik-servis" || next.startsWith("/teknik-servis/")) ? next : "/teknik-servis";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Zaten girisliyse dogrudan panele.
  useEffect(() => {
    if (ready && account) router.replace(target);
  }, [ready, account, router, target]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const result = await login(username, password);
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? null);
      return;
    }
    router.replace(target);
  };

  return (
    <ServiceAuthFrame title={t.loginTitle}>
      <form onSubmit={submit} className="space-y-5">
        {params.get("sifre") === "degisti" && !error && <ServiceNotice tone="success">{t.reset.done}</ServiceNotice>}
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
        <ServiceField
          label={t.password}
          name="password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <Link href="/teknik-servis/sifremi-unuttum" className="inline-block text-sm font-semibold text-sv-tint-blue underline-offset-4 hover:underline">
          {t.forgotPassword}
        </Link>

        <ServiceButton type="submit" disabled={busy} className="w-full">
          {t.submitLogin}
        </ServiceButton>
      </form>
    </ServiceAuthFrame>
  );
}

export default function ServiceLoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
