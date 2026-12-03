"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, Store, User as UserIcon } from "lucide-react";
import { PASSWORD_MIN_LENGTH, isValidEmail, passwordProblem, useAuth, type RegisterInput } from "@zenweld/auth";
import { Button, Checkbox, FormErrorSummary, FormRow, Input, useFormErrors } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { KvkkNotice, LegalLink } from "@/components/legal/LegalLink";
import { useBotTrap } from "@/components/common/BotTrap";
import { useT } from "@/lib/i18n-client";
import { notifyZenweld } from "@/lib/notify";
import { nextQuery, siteInternal } from "@/lib/site-internal";

type AccountType = "individual" | "business";

function RegisterInner() {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const { register } = useAuth();

  const [type, setType] = useState<AccountType>("individual");
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    city: "",
    password: "",
    passwordAgain: "",
    companyName: "",
    taxOffice: "",
    taxNumber: "",
    sector: "",
    newsletter: false,
    terms: false,
  });

  const set = (key: keyof typeof form, value: string | boolean) =>
    setForm((f) => ({ ...f, [key]: value }));
  const bot = useBotTrap();
  // Uyelik kurallari (IS-KURALLARI › 16): sunucu da ayni kurallari denetler.
  const v = useFormErrors({
    firstName: !form.firstName.trim() && t.form.required,
    lastName: !form.lastName.trim() && t.form.required,
    companyName: type !== "individual" && !form.companyName.trim() && t.form.required,
    email: !form.email.trim() ? t.form.required : !isValidEmail(form.email.trim()) && t.form.invalidEmail,
    phone: !form.phone.trim() && t.form.required,
    password: !form.password ? t.form.required : passwordProblem(form.password),
    passwordAgain: !form.passwordAgain ? t.form.required : form.password !== form.passwordAgain && t.auth.passwordMismatch,
    terms: !form.terms && t.legal.termsRequired,
  });

  const types: { id: AccountType; label: string; Icon: typeof UserIcon }[] = [
    {
      id: "individual",
      label: t.auth.accountTypeIndividual,
      Icon: UserIcon,
    },
    {
      id: "business",
      label: t.auth.accountTypeBusiness,
      Icon: Building2,
    },
  ];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!v.check()) return;

    const input: RegisterInput = {
      role: type,
      email: form.email,
      password: form.password,
      firstName: form.firstName,
      lastName: form.lastName,
      phone: form.phone,
      city: form.city,
      newsletter: form.newsletter,
      ...(type !== "individual"
        ? {
            companyName: form.companyName,
            taxOffice: form.taxOffice,
            taxNumber: form.taxNumber,
            sector: form.sector,
          }
        : {}),
    };

    const result = await register(input);
    if (!result.ok) {
      v.fail(result.error ?? "Kayıt oluşturulamadı.");
      return;
    }
    // Uye panelde Uyeler'de; info@zenweld.com'a da haber verilir.
    void notifyZenweld("uye", {
      name: `${input.firstName} ${input.lastName}`.trim(),
      email: input.email,
      phone: input.phone,
      city: input.city,
      type: type === "business" ? "Kurumsal" : "Bireysel",
      companyName: input.companyName,
      newsletter: input.newsletter ? "Evet" : "Hayır",
    }, bot.website);

    // Odemeden gelen uye sepetiyle odemeye doner; baska adres kabul edilmez.
    router.push(siteInternal(params.get("next")) ?? "/hesabim");
  };

  return (
    <div className="zw-container py-14">
      <div className="mx-auto max-w-2xl">
        <h1 className="font-display text-4xl font-bold uppercase">{t.auth.registerTitle}</h1>
        <p className="mt-2 text-sm text-zw-grey-600">{t.auth.registerSubtitle}</p>

        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          {types.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setType(id)}
              className={`rounded-[4px] border-2 p-4 text-left transition-colors ${
                type === id
                  ? "border-zw-red-600 bg-zw-red-50"
                  : "border-zw-grey-200 hover:border-zw-grey-400"
              }`}
            >
              <Icon size={22} className={type === id ? "text-zw-red-600" : "text-zw-grey-500"} />
              <div className="mt-2 font-display text-lg font-semibold uppercase">{label}</div>
            </button>
          ))}
        </div>

        {/* Bayiler ana sitede hesap acmaz; bayilik basvuru formuna yonlendirilir. */}
        <p className="mt-3 flex items-center gap-2 text-sm text-zw-grey-600">
          <Store size={16} className="text-zw-red-600" />
          {t.dealerApply.homeTitle}{" "}
          <Link
            href="/bayilik-basvurusu"
            className="font-semibold text-zw-red-600 hover:underline"
          >
            {t.dealerApply.homeCta} →
          </Link>
        </p>

        <form onSubmit={submit} noValidate className="mt-8 space-y-4">
          <FormErrorSummary form={v} text={t.form.summary} />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormRow label={t.auth.firstName} required error={v.errors.firstName}>
              <Input
                required
                autoComplete="given-name"
                value={form.firstName}
                onChange={(e) => set("firstName", e.target.value)}
              />
            </FormRow>
            <FormRow label={t.auth.lastName} required error={v.errors.lastName}>
              <Input
                required
                autoComplete="family-name"
                value={form.lastName}
                onChange={(e) => set("lastName", e.target.value)}
              />
            </FormRow>
          </div>

          {type !== "individual" && (
            <>
              <FormRow label={t.auth.companyName} required error={v.errors.companyName}>
                <Input
                  required
                  autoComplete="organization"
                  value={form.companyName}
                  onChange={(e) => set("companyName", e.target.value)}
                />
              </FormRow>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormRow label={t.auth.taxOffice}>
                  <Input
                    value={form.taxOffice}
                    onChange={(e) => set("taxOffice", e.target.value)}
                  />
                </FormRow>
                <FormRow label={t.auth.taxNumber}>
                  <Input
                    inputMode="numeric"
                    value={form.taxNumber}
                    onChange={(e) => set("taxNumber", e.target.value)}
                  />
                </FormRow>
              </div>
            </>
          )}

          {type === "business" && (
            <FormRow label={t.auth.sector}>
              <Input value={form.sector} onChange={(e) => set("sector", e.target.value)} />
            </FormRow>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormRow label={t.auth.email} required error={v.errors.email}>
              <Input
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
              />
            </FormRow>
            <FormRow label={t.auth.phone} required error={v.errors.phone}>
              <Input
                type="tel"
                required
                autoComplete="tel"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
              />
            </FormRow>
          </div>

          <FormRow label={t.auth.city}>
            <Input autoComplete="address-level1" value={form.city} onChange={(e) => set("city", e.target.value)} />
          </FormRow>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormRow label={t.auth.password} required hint={t.auth.passwordHint} error={v.errors.password}>
              <Input
                type="password"
                required
                autoComplete="new-password"
                minLength={PASSWORD_MIN_LENGTH}
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
              />
            </FormRow>
            <FormRow label={t.auth.passwordAgain} required error={v.errors.passwordAgain}>
              <Input
                type="password"
                required
                autoComplete="new-password"
                value={form.passwordAgain}
                onChange={(e) => set("passwordAgain", e.target.value)}
              />
            </FormRow>
          </div>

          {/* Kullanim Kosullari zorunlu; ticari ileti onayi ayri, istege bagli ve bos gelir. */}
          <div className="space-y-3">
            <Checkbox
              label={
                <>
                  {t.legal.termsBefore}
                  <LegalLink href="/yasal/kullanim-kosullari">{t.legal.termsLink}</LegalLink>
                  {t.legal.termsAfter}
                </>
              }
              checked={form.terms}
              onChange={(e) => set("terms", e.target.checked)}
              error={v.errors.terms}
            />
            <Checkbox
              label={t.auth.newsletter}
              checked={form.newsletter}
              onChange={(e) => set("newsletter", e.target.checked)}
            />
            <KvkkNotice />
          </div>

          {bot.field}
          <Button type="submit" size="lg" fullWidth>
            {t.auth.submitRegister}
          </Button>

          <p className="text-center text-sm text-zw-grey-600">
            {t.auth.hasAccount}{" "}
            <Link href={`/giris${nextQuery(params.get("next"))}`} className="font-semibold text-zw-red-600 hover:underline">
              {t.nav.login}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="zw-container py-20">…</div>}>
      <RegisterInner />
    </Suspense>
  );
}
