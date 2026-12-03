"use client";

import type { PaymentMethod } from "@zenweld/data";
import { LegalLink } from "@/components/legal/LegalLink";
import { useT } from "@/lib/i18n-client";
import { useCompany } from "@/lib/menu";

const contactLink =
  "font-semibold text-zw-ink underline underline-offset-2 hover:text-zw-red-600 pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center";

/**
 * Odeme dugmesinin altindaki bilgiler: kartta guvenli odeme notu, iade
 * hakki (teslimden itibaren 14 gun; KARARLAR K-65) ve sirketin telefonu ile
 * e-postasi (Magaza Ayarlari › Sirket ve Iletisim). Yalnizca var olan
 * kurallar ve bilgiler yazilir.
 */
export function PaymentAssurance({ method, className = "" }: { method: PaymentMethod; className?: string }) {
  const t = useT();
  const company = useCompany();
  return (
    <dl data-testid="payment-assurance" className={`space-y-2.5 text-xs leading-relaxed text-zw-grey-700 ${className}`}>
      {method === "card" && (
        <div>
          <dt className="font-semibold text-zw-ink">{t.checkout.assuranceSecure}</dt>
          <dd>{t.checkout.secure}</dd>
        </div>
      )}
      <div>
        <dt className="font-semibold text-zw-ink">{t.checkout.assuranceReturn}</dt>
        <dd>
          {t.checkout.assuranceReturnText}{" "}
          <LegalLink href="/yasal/iade">{t.nav.returnsExchange}</LegalLink>
        </dd>
      </div>
      <div>
        <dt className="font-semibold text-zw-ink">{t.checkout.assuranceContact}</dt>
        <dd>
          <a href={`tel:${company.phone.replace(/[^+\d]/g, "")}`} className={contactLink}>
            {company.phone}
          </a>
          {" · "}
          <a href={`mailto:${company.email}`} className={contactLink}>
            {company.email}
          </a>
        </dd>
      </div>
    </dl>
  );
}
