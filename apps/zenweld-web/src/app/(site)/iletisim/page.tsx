"use client";

import { useState } from "react";
import { ExternalLink, MapPin, Navigation } from "lucide-react";
import { useAuth } from "@zenweld/auth";
import { addSupportMessage } from "@zenweld/store";
import { Alert, Button, FormRow, Input, Textarea } from "@zenweld/ui";
import { useBotTrap } from "@/components/common/BotTrap";
import Link from "@/components/common/Link";
import { PageHero } from "@/components/common/PageShell";
import { useCookieConsent } from "@/components/layout/CookieBanner";
import { KvkkNotice } from "@/components/legal/LegalLink";
import { useT } from "@/lib/i18n-client";
import { mapDirectionsUrl, mapEmbedUrl, useCompany, type Office } from "@/lib/menu";
import { notifyZenweld, reached } from "@/lib/notify";

export default function ContactPage() {
  const t = useT();
  const [sent, setSent] = useState(false);
  // Uye girisliyken mesaj hesaba baglandiysa Mesajlarim baglantisi (KARARLAR K-130).
  const [inAccount, setInAccount] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const bot = useBotTrap();
  const company = useCompany();
  const { api, user } = useAuth();

  // Mesaj info@zenweld.com'a e-postayla gider; gitmezse ziyaretciye soylenir.
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(false);
    const result = await notifyZenweld("iletisim", form, bot.website);
    setSending(false);
    if (!reached(result)) return setError(true);
    // Demo modunda mesaj panelde (Mesajlar) gorunsun diye tarayiciya da
    // kaydedilir; veritabani modunda sunucu kaydeder (KARARLAR K-109).
    const saved =
      api === null
        ? !bot.website &&
          addSupportMessage({
            type: "iletisim",
            name: form.name.trim() || undefined,
            email: form.email.trim() || undefined,
            subject: form.subject.trim() || undefined,
            message: form.message.trim(),
            pageUrl: "/iletisim",
            userId: user?.id,
          })
        : result.saved;
    setInAccount(Boolean(user) && saved);
    setSent(true);
  };

  return (
    <>
      <PageHero title={t.support.contactTitle} subtitle={t.support.subtitle} />

      <div className="zw-container py-12">
        {/* Form dar bir kolonda; iki ofis sagda yan yana. */}
        <div className="grid gap-10 lg:grid-cols-[340px_1fr] xl:grid-cols-[380px_1fr]">
          <div>
            {sent ? (
              <div className="space-y-3">
                <Alert tone="success">{t.support.sent}</Alert>
                {inAccount && (
                  <p className="text-sm text-zw-grey-600">
                    {t.support.inAccount}{" "}
                    <Link href="/hesabim/mesajlarim" className="font-semibold text-zw-red-700 hover:underline">
                      {t.account.myMessages}
                    </Link>
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                {error && <Alert tone="danger">{t.support.sendError}</Alert>}
                <FormRow label={t.support.name} required>
                  <Input required value={form.name} onChange={(e) => set("name", e.target.value)} />
                </FormRow>
                <FormRow label={t.support.email} required>
                  <Input type="email" required value={form.email} onChange={(e) => set("email", e.target.value)} />
                </FormRow>
                <FormRow label={t.support.subject} required>
                  <Input required value={form.subject} onChange={(e) => set("subject", e.target.value)} />
                </FormRow>
                <FormRow label={t.support.message} required>
                  <Textarea required value={form.message} onChange={(e) => set("message", e.target.value)} />
                </FormRow>
                {bot.field}
                <KvkkNotice />
                <Button type="submit" size="lg" disabled={sending}>
                  {sending ? t.support.sending : t.support.send}
                </Button>
              </form>
            )}
          </div>

          {/* Ofisler: iletisim bilgileri ve haritalar, yan yana */}
          <aside>
            <h2 className="font-display text-xl font-bold uppercase">
              {t.support.officesTitle}
            </h2>
            <p className="mt-1.5 text-sm text-zw-grey-600">{t.support.officesSubtitle}</p>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {company.offices.map((office, i) => (
                <OfficeCard
                  key={office.id}
                  office={office}
                  // Merkezde (ilk ofis) ticari unvan yazar.
                  title={i === 0 ? company.legalName : `Zenweld ${office.city}`}
                  email={company.email}
                />
              ))}
            </div>
          </aside>
        </div>

      </div>
    </>
  );
}

/** Ofis karti: adres, telefonlar, harita ve yol tarifi baglantisi. */
function OfficeCard({ office, title, email }: { office: Office; title: string; email: string }) {
  const t = useT();
  const [mapShown, setMapShown] = useState(false);
  const consent = useCookieConsent();

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[4px] border border-zw-grey-200 bg-white">
      <div className="flex-1 p-5">
        <div className="text-xs font-bold uppercase tracking-wide text-zw-red-600">
          {office.city}
        </div>
        <h3 className="mt-1 font-display text-lg font-bold leading-snug text-zw-ink">
          {title}
        </h3>
        <div className="mt-2.5 space-y-0.5 text-sm text-zw-grey-700">
          {office.addressLines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
        <div className="mt-2.5 space-y-0.5 text-sm">
          {office.phones.map((phone) => (
            <div key={phone}>
              <a
                href={`tel:${phone.replace(/\s/g, "")}`}
                className="font-semibold text-zw-ink hover:text-zw-red-600"
              >
                {phone}
              </a>
            </div>
          ))}
        </div>
        <a
          href={`mailto:${email}`}
          className="mt-2.5 inline-block text-sm text-zw-grey-700 hover:text-zw-red-600"
          title={t.support.emailNote}
        >
          {email}
        </a>
      </div>

      {/* Google haritasi cerezleri kabul eden ziyaretcide hemen, digerlerinde
          "Haritayi goster"e basinca yuklenir: Google'in cerezi izinsiz
          yazilmasin (kod incelemesi 8.12). Secim okunana kadar kutu bos. */}
      <div className="relative aspect-[16/10] w-full border-t border-zw-grey-200 bg-zw-grey-100">
        {consent === undefined ? null : mapShown || consent === "all" ? (
          <iframe
            src={mapEmbedUrl(office)}
            title={`${office.city} harita`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="absolute inset-0 h-full w-full border-0"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
            <MapPin size={28} className="text-zw-red-600" aria-hidden />
            <Button type="button" variant="outline" size="sm" onClick={() => setMapShown(true)}>
              {t.support.showMap}
            </Button>
            <p className="max-w-[260px] text-xs text-zw-grey-500">{t.support.mapNote}</p>
          </div>
        )}
      </div>

      <a
        href={mapDirectionsUrl(office)}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 border-t border-zw-grey-200 bg-zw-grey-50 py-3 text-sm font-semibold text-zw-ink transition-colors hover:bg-zw-red-600 hover:text-white"
      >
        <Navigation size={15} />
        {t.support.directions}
        <ExternalLink size={13} className="opacity-60" />
      </a>
    </div>
  );
}
