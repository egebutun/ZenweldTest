"use client";

import { useId, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import Link from "@/components/common/Link";
import { useT } from "@/lib/i18n-client";

/**
 * "Seri numarası nerede?" (garanti kaydı, garanti sorgulama, servis talebi):
 * alanın hemen altında açılıp kapanan kısa yardım. Etiketin yeri, yazılış
 * ve örnek biçim (gerçek bir kayda ait değil), etiket okunmuyorsa İletişim.
 */
export function SerialHelp() {
  const t = useT();
  const help = t.warranty.serialHelp;
  return (
    <details className="group -mt-1 text-sm" data-seri-yardim>
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 font-semibold text-zw-ink underline-offset-2 hover:underline [&::-webkit-details-marker]:hidden">
        {help.title}
        <ChevronDown size={16} aria-hidden className="transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-2 rounded-[4px] border border-zw-grey-200 bg-zw-grey-50 p-4 text-zw-grey-700">
        <p>{help.where}</p>
        <p>
          {help.format}{" "}
          <span className="whitespace-nowrap rounded-[3px] border border-zw-grey-300 bg-white px-1.5 py-0.5 font-mono text-sm text-zw-ink">
            {t.warranty.serialPlaceholder}
          </span>
        </p>
        <p>
          {help.unreadableBefore}
          <Link href="/iletisim" target="_blank" rel="noopener noreferrer" className="font-semibold text-zw-ink underline underline-offset-2 hover:text-zw-red-600">
            {help.unreadableLink}
          </Link>
          {help.unreadableAfter}
        </p>
      </div>
    </details>
  );
}

/**
 * Uzun formların başlıklı bölümü (garanti kaydı, servis talebi): başlık,
 * bir satırlık açıklama ve alanlar. Bölümler ince bir çizgiyle ayrılır.
 */
export function FormSection({
  title,
  intro,
  first = false,
  children,
  ...rest
}: { title: ReactNode; intro?: ReactNode; first?: boolean; children: ReactNode } & { [key: `data-${string}`]: string }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={`space-y-4 ${first ? "" : "border-t border-zw-grey-200 pt-8"}`} {...rest}>
      <div>
        <h3 id={id} className="font-display text-xl font-bold uppercase leading-tight text-zw-ink">{title}</h3>
        {intro && <p className="mt-1 text-sm text-zw-grey-600">{intro}</p>}
      </div>
      {children}
    </section>
  );
}
