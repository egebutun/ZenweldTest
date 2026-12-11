"use client";

import { useState } from "react";
import { turkeyYear } from "@zenweld/data";
import { useNow } from "@zenweld/store";
import { ZenweldLogo } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { InstagramIcon, LinkedinIcon, YoutubeIcon } from "@/components/common/SocialIcons";
import { TikTokIcon } from "@/components/common/TikTokIcon";
import { KvkkNotice } from "@/components/legal/LegalLink";
import { useT } from "@/lib/i18n-client";
import { headOfficeAddress, socialLinks, useCompany, useFooterMenu } from "@/lib/menu";
import { fill } from "@zenweld/utils";

/** Sosyal medya simgeleri; hesap adresi panelden gelir (bos olan gosterilmez). */
const SOCIAL = {
  instagram: { Icon: InstagramIcon, label: "Instagram" },
  youtube: { Icon: YoutubeIcon, label: "YouTube" },
  linkedin: { Icon: LinkedinIcon, label: "LinkedIn" },
  tiktok: { Icon: TikTokIcon, label: "TikTok" },
};

export function Footer() {
  const t = useT();
  const columns = useFooterMenu();
  const company = useCompany();
  const now = useNow();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  // Ticari ileti onayi bos gelir; isaretlenmeden kayit yapilmaz.
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState(false);

  return (
    <footer className="mt-16 border-t border-zw-grey-200 bg-white">
      <div className="zw-container py-14">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 lg:grid-cols-6">
          {columns.map((col) => (
            <div key={col.title}>
              {/* h2: sayfanin basligindan (h1) sonra siradaki duzey (erisilebilirlik). */}
              <h2 className="mb-4 text-sm font-bold text-zw-ink">{col.title}</h2>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.href + link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-zw-grey-600 transition-colors hover:text-zw-red-600"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 grid grid-cols-1 gap-8 border-t border-zw-grey-200 pt-10 lg:grid-cols-2">
          <div>
            <ZenweldLogo className="h-8 w-auto" />
            <p className="mt-4 max-w-sm text-sm text-zw-grey-500">{headOfficeAddress(company)}</p>
            <p className="mt-1 text-sm text-zw-grey-500">
              {company.phone} · {company.email}
            </p>
            <div className="mt-5 flex gap-3">
              {socialLinks(company).map(({ key, url }) => {
                const { Icon, label } = SOCIAL[key];
                return (
                  <a
                    key={key}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    className="zw-tap relative text-zw-ink transition-colors hover:text-zw-red-600"
                  >
                    <Icon size={20} />
                  </a>
                );
              })}
            </div>
          </div>

          <div className="lg:justify-self-end lg:text-right">
            {subscribed ? (
              <p className="text-sm font-semibold text-emerald-700">
                {t.footer.newsletterThanks}
              </p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!consent) return setConsentError(true);
                  if (email.trim()) setSubscribed(true);
                }}
                className="flex w-full max-w-md gap-2 lg:ml-auto"
              >
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-label={t.footer.newsletterEmail}
                  placeholder={t.footer.newsletterPlaceholder}
                  data-own-focus=""
                  className="h-12 min-w-0 flex-1 rounded-[4px] border border-zw-grey-300 px-4 text-sm outline-none focus:border-zw-ink"
                />
                <button
                  type="submit"
                  className="h-12 shrink-0 rounded-[4px] bg-zw-ink px-6 text-sm font-semibold uppercase text-white transition-colors hover:bg-zw-grey-800"
                >
                  {t.footer.newsletterCta}
                </button>
              </form>
            )}
            {!subscribed && (
              <>
                <label className="mt-3 flex items-start gap-2 text-xs text-zw-grey-500 lg:justify-end">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => {
                      setConsent(e.target.checked);
                      setConsentError(false);
                    }}
                    className="mt-0.5 accent-zw-red-600"
                  />
                  <span className="max-w-md">{t.footer.newsletterConsent}</span>
                </label>
                {consentError && (
                  <p className="mt-1 text-xs font-semibold text-zw-red-600">{t.legal.newsletterRequired}</p>
                )}
                <KvkkNotice className="mt-1" />
              </>
            )}
          </div>
        </div>
      </div>

      <div className="bg-zw-grey-100">
        <div className="zw-container flex flex-col gap-3 py-5 text-xs text-zw-grey-600 sm:flex-row sm:items-center sm:justify-between">
          {/* Yil elle yazilmaz; her 1 Ocak'ta kendiliginden guncellenir. Ilk
              cizimde sayfanin hazirlandigi anin yili (sunucu ciktisiyla ayni),
              hemen ardindan tarayicinin saati: yil donunce eski sayfa hata
              vermez (kod incelemesi 8.7). Yil Turkiye saatine gore. */}
          <span>{fill(t.footer.rights, { year: turkeyYear(now) })}</span>
        </div>
      </div>
    </footer>
  );
}
