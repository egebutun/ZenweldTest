"use client";

import { useState } from "react";
import { PASSWORD_HINT, PASSWORD_MIN_LENGTH, useServiceAuth } from "@zenweld/auth";
import { ServiceButton, ServiceField, ServiceNotice, ServicePanel } from "@/components/service/ui";
import { useT } from "@/lib/i18n-client";

const EMPTY = { current: "", next: "", again: "" };

/**
 * TEKNIK SERVIS › HESABIM: SIFRE DEGISTIRME (KARARLAR K-131)
 *
 * Sifreyi ilk kez Zenweld verir; servis buradan kendi sifresini belirler.
 * Mevcut sifre dogru olmali; yeni sifre uyelikteki kurala uyar (en az 8
 * karakter). Veritabani modunda hesabin diger oturumlari kapanir.
 */
export default function ServiceAccountPage() {
  const all = useT();
  const t = all.servicePanel.account;
  const { account, changePassword } = useServiceAuth();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!account) return null;

  const set = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setDone(false);
    setForm({ ...form, [key]: e.target.value });
  };

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="font-display text-4xl font-semibold leading-tight">{t.title}</h1>
      <ServicePanel title={t.changePassword}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            setDone(false);
            if (form.next !== form.again) {
              setError(all.auth.passwordMismatch);
              return;
            }
            setBusy(true);
            const result = await changePassword(form.current, form.next);
            setBusy(false);
            if (!result.ok) {
              setError(result.error ?? all.auth.errors.failed);
              return;
            }
            setForm(EMPTY);
            setDone(true);
          }}
          className="space-y-5"
        >
          {error && <ServiceNotice tone="danger">{error}</ServiceNotice>}
          {done && <ServiceNotice tone="success">{t.changed}</ServiceNotice>}
          <ServiceField label={t.currentPassword} type="password" required autoComplete="current-password" value={form.current} onChange={set("current")} />
          <ServiceField
            label={t.newPassword}
            hint={PASSWORD_HINT}
            type="password"
            required
            minLength={PASSWORD_MIN_LENGTH}
            autoComplete="new-password"
            value={form.next}
            onChange={set("next")}
          />
          <ServiceField label={t.newPasswordAgain} type="password" required autoComplete="new-password" value={form.again} onChange={set("again")} />
          <ServiceButton type="submit" disabled={busy}>
            {t.submit}
          </ServiceButton>
        </form>
      </ServicePanel>
    </div>
  );
}
