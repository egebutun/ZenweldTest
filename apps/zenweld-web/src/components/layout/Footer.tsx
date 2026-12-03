"use client";

import { useState } from "react";
import { ChevronDown, Instagram, Linkedin, Youtube } from "lucide-react";
import { ZenweldLogo } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { TikTokIcon } from "@/components/common/TikTokIcon";
import { KvkkNotice } from "@/components/legal/LegalLink";
import { useT } from "@/lib/i18n-client";
import { headOfficeAddress, socialLinks, useCompany, useFooterMenu } from "@/lib/menu";

/** Sosyal medya simgeleri; hesap adresi panelden gelir (bos olan gosterilmez). */
const SOCIAL = {
  instagram: { Icon: Instagram, label: "Instagram" },
  youtube: { Icon: Youtube, label: "YouTube" },
  linkedin: { Icon: Linkedin, label: "LinkedIn" },
  tiktok: { Icon: TikTokIcon, label: "TikTok" },
};

export function Footer() {
  const t = useT();
  const menu = useFooterMenu();
  // Yasal metinler ayrı, sıkı bir şeritte durur (alttaki gri şerit); sütunlar
  // yalnızca destek, garanti ve keşfet bağlantılarıdır.
  const columns = menu.filter((col) => col.title !== t.footer.legal);
  const legalLinks = menu.find((col) => col.title === t.footer.legal)?.links ?? [];
  // Telefonda yasal liste kapalı gelir (iki ekran boyunda alt bilgi olmasın).
  const [legalOpen, setLegalOpen] = useState(false);
  const company = useCompany();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  // Ticari ileti onayi bos gelir; isaretlenmeden kayit yapilmaz.
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState(false);

  return (
    <footer className="mt-16 border-t border-zw-grey-200 bg-white">
      <div className="zw-container py-14">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 lg:grid-cols-5">
          {columns.map((col) => (
            <div key={col.title}>
              {/* h2: sayfanin basligindan (h1) sonra siradaki duzey (erisilebilirlik). */}
              <h2 className="mb-4 font-sans text-[13px] font-semibold uppercase tracking-[0.08em] text-zw-ink">{col.title}</h2>
              {/* Dokunmatik ekranda her baglanti 44 px yuksekliginde bir satir. */}
              <ul className="space-y-2.5 pointer-coarse:space-y-0">
                {col.links.map((link) => (
                  <li key={link.href + link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-zw-grey-600 transition-colors hover:text-zw-red-600 pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:min-w-11 pointer-coarse:items-center"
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
            {/* Telefon ve e-posta ayrı satırlarda, dokunulabilir bağlantı. */}
            <p className="mt-2 text-sm">
              <a
                href={`tel:${company.phone.replace(/[^+\d]/g, "")}`}
                className="block text-zw-grey-600 hover:text-zw-red-600 pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center"
              >
                {company.phone}
              </a>
              <a
                href={`mailto:${company.email}`}
                className="block text-zw-grey-600 hover:text-zw-red-600 pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center"
              >
                {company.email}
              </a>
            </p>
            <div className="mt-5 flex gap-3 pointer-coarse:-ml-3 pointer-coarse:gap-0">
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
                    className="text-zw-ink transition-colors hover:text-zw-red-600 pointer-coarse:flex pointer-coarse:h-11 pointer-coarse:w-11 pointer-coarse:items-center pointer-coarse:justify-center"
                  >
                    <Icon size={20} />
                  </a>
                );
              })}
            </div>
          </div>

          <div className="lg:justify-self-end lg:text-right">
            {subscribed ? (
              <p className="text-sm font-semibold text-zw-success-700">
                {t.footer.newsletterThanks}
              </p>
            ) : (
              <>
                <h2 id="footer-newsletter" className="mb-1 font-sans text-[13px] font-semibold uppercase tracking-[0.08em] text-zw-ink">
                  {t.footer.newsletterTitle}
                </h2>
                <p className="mb-3 text-sm text-zw-grey-600">{t.footer.newsletterHint}</p>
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
                  name="email"
                  autoComplete="email"
                  aria-labelledby="footer-newsletter"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.footer.newsletterPlaceholder}
                  className="h-12 min-w-0 flex-1 rounded-zw border border-zw-grey-500 px-4 text-sm outline-none placeholder:text-zw-grey-500 focus:border-zw-ink focus:ring-2 focus:ring-zw-ink"
                />
                <button
                  type="submit"
                  className="h-12 shrink-0 rounded-zw bg-zw-ink px-6 text-sm font-semibold uppercase text-white transition-colors hover:bg-zw-grey-800"
                >
                  {t.footer.newsletterCta}
                </button>
              </form>
              </>
            )}
            {!subscribed && (
              <>
                {/* Dokunmatik ekranda onay satiri ve KVKK baglantisi en az 44 px
                    yuksekliginde (etiketin tamami kutuyu isaretler). */}
                <label className="mt-3 flex items-start gap-2 text-xs text-zw-grey-500 pointer-coarse:min-h-11 lg:justify-end">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => {
                      setConsent(e.target.checked);
                      setConsentError(false);
                    }}
                    className="mt-0.5 accent-zw-ink"
                  />
                  <span className="max-w-md">{t.footer.newsletterConsent}</span>
                </label>
                {consentError && (
                  <p className="mt-1 text-xs font-semibold text-zw-red-600">{t.legal.newsletterRequired}</p>
                )}
                <KvkkNotice className="mt-1 pointer-coarse:mt-0 pointer-coarse:[&_a]:inline-flex pointer-coarse:[&_a]:min-h-11 pointer-coarse:[&_a]:items-center" />
              </>
            )}
          </div>
        </div>
      </div>

      <div className="bg-zw-grey-100">
        <div className="zw-container pt-3 md:pt-5">
          <nav aria-label={t.footer.legal}>
            <h2 className="mb-2 hidden font-sans text-[13px] font-semibold uppercase tracking-[0.08em] text-zw-ink md:block">
              {t.footer.legal}
            </h2>
            <button
              type="button"
              aria-expanded={legalOpen}
              aria-controls="footer-legal"
              onClick={() => setLegalOpen((v) => !v)}
              className="flex min-h-11 w-full items-center justify-between font-sans text-[13px] font-semibold uppercase tracking-[0.08em] text-zw-ink md:hidden"
            >
              {t.footer.legal}
              <ChevronDown size={18} className={`transition-transform ${legalOpen ? "rotate-180" : ""}`} />
            </button>
            <ul id="footer-legal" className={`${legalOpen ? "flex" : "hidden"} flex-col pb-2 md:flex md:flex-row md:flex-wrap md:gap-x-6 md:gap-y-1 md:pb-0`}>
              {legalLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-xs text-zw-grey-600 hover:text-zw-red-600 hover:underline pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:min-w-11 pointer-coarse:items-center"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="zw-container flex flex-col gap-3 py-4 text-xs text-zw-grey-600 sm:flex-row sm:items-center sm:justify-between md:py-5">
          {/* Yil elle yazilmaz; her 1 Ocak'ta kendiliginden guncellenir. */}
          <span>{t.footer.rights.replace("{year}", String(new Date().getFullYear()))}</span>
        </div>
      </div>
    </footer>
  );
}
