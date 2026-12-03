"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Check } from "lucide-react";
import { CopyButton } from "@/components/shop/BankAccounts";

/**
 * FORM GONDERILDI: sitenin tek "talebiniz alindi" kalibi.
 *
 * Garanti kaydi, servis talebi, teklif, bayilik basvurusu ve iletisim
 * formu gonderilince formun yerinde ayni kutu acilir: yesil onay isareti,
 * baslik, (varsa) kopyalanabilen kayit numarasi, sirada ne oldugu ve
 * eylemler (once ana eylem, sonra ikincil). Kutu acilinca ekrana getirilir,
 * baslik odaklanir ve ekran okuyucu duyurur (role="status"); telefonda
 * onay alt bilgide kalmaz.
 */
export function FormSuccess({
  title,
  reference,
  children,
  actions,
}: {
  title: string;
  /** Talep, teklif numarasi: buyuk yazilir, yaninda Kopyala */
  reference?: { label: string; code: string };
  /** Sirada ne var: kisa paragraflar */
  children?: ReactNode;
  /** ButtonLink / Button; telefonda alt alta, genis ekranda yan yana */
  actions?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    box.current?.scrollIntoView({ block: "start" });
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div ref={box} role="status" data-form-sonuc="" className="mx-auto max-w-lg scroll-mt-4 py-8 text-center sm:py-12">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-zw-success-100 text-zw-success-600">
        <Check size={32} aria-hidden="true" />
      </div>
      <h2 ref={heading} tabIndex={-1} className="mt-6 font-display text-3xl font-bold uppercase">
        {title}
      </h2>
      {reference && (
        <div className="mt-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-zw-grey-600">{reference.label}</div>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <span className="font-display text-3xl font-bold" data-kayit-no>
              {reference.code}
            </span>
            <CopyButton value={reference.code} />
          </div>
        </div>
      )}
      {children && <div className="mt-4 space-y-2 text-zw-grey-600">{children}</div>}
      {actions && <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">{actions}</div>}
    </div>
  );
}
