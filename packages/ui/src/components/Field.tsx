"use client";

import { createContext, useContext, useId } from "react";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

/*
 * FormRow'un etiketi icindeki alana baglanir: FormRow bir kimlik (id) uretir,
 * Input, Textarea ve Select bunu kendiliginden alir. Etikete tiklayinca alan
 * secilir, ekran okuyucu alanin adini okur, testler alani etiketiyle bulur.
 * Satirda hata ya da aciklama varsa alan onlara da baglanir: hata varsa
 * aria-invalid, aciklama ve hata aria-describedby ile okunur.
 */
interface RowInfo {
  id: string;
  describedBy?: string;
  invalid: boolean;
}
const FieldRowContext = createContext<RowInfo | undefined>(undefined);

/**
 * Alanlarin gorunumu. Ana site SiteFieldStyle ile sarilir: kenarlik daha
 * belirgin (beyaz zeminde 3:1'in ustunde), telefonda yazi 16 px (iPhone
 * odaklaninca sayfayi buyutmesin), hatali alanin kenarligi kirmizi, alan
 * odaklaninca etiketi yapiskan ust menunun altinda kalmaz. Kirmizi yalnizca
 * hatayi gosterir: odaklanan alanin cercevesi ve isaretli onay kutusu
 * murekkep rengindedir (hatali alan odaklaninca kirmizi kalir). Paneller
 * (yonetim, teknik servis) bugunku gorunumde kalir.
 */
const SiteStyleContext = createContext(false);

export function SiteFieldStyle({ children }: { children: ReactNode }) {
  return <SiteStyleContext.Provider value>{children}</SiteStyleContext.Provider>;
}

/**
 * Icinde bulunulan FormRow'un alan kimligi. Ozel alanlar (ImageField gibi)
 * kendi kutularina vermek icin kullanir; verilen id her zaman onceliklidir.
 */
export function useFieldId(id?: string): string | undefined {
  const row = useContext(FieldRowContext);
  return id ?? row?.id;
}

type AriaProps = {
  id?: string;
  "aria-invalid"?: InputHTMLAttributes<HTMLInputElement>["aria-invalid"];
  "aria-describedby"?: string;
  className?: string;
};

/** Alanin kimligi, erisilebilirlik baglari ve sinifi (gorunume gore). */
function useControl({ id, "aria-invalid": ariaInvalid, "aria-describedby": describedBy, className = "" }: AriaProps) {
  const row = useContext(FieldRowContext);
  const site = useContext(SiteStyleContext);
  const invalid = ariaInvalid === undefined ? Boolean(row?.invalid) : ariaInvalid === true || ariaInvalid === "true";
  const describedByAll = [describedBy, row?.describedBy].filter(Boolean).join(" ") || undefined;
  const look = site
    ? `scroll-mt-8 text-base placeholder:text-zw-grey-500 sm:text-sm ${invalid ? "border-zw-red-600 focus:border-zw-red-600 focus:ring-zw-red-600" : "border-zw-grey-500 focus:border-zw-ink focus:ring-zw-ink"}`
    : "border-zw-grey-300 text-sm placeholder:text-zw-grey-400 focus:border-zw-red-600 focus:ring-zw-red-600";
  return {
    id: id ?? row?.id,
    "aria-invalid": ariaInvalid ?? (invalid || undefined),
    "aria-describedby": describedByAll,
    className: `${base} ${look} ${className}`,
  };
}

const base =
  "w-full rounded-zw border bg-white px-3 py-2.5 text-zw-ink transition-colors focus:outline-none focus:ring-1 disabled:bg-zw-grey-100";

const labelClass = "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zw-grey-600";

export function Label({
  children,
  required,
  htmlFor,
}: {
  children: ReactNode;
  required?: boolean;
  htmlFor?: string;
}) {
  return (
    <label htmlFor={htmlFor} className={labelClass}>
      {children}
      {required && <span className="ml-0.5 text-zw-red-600">*</span>}
    </label>
  );
}

export function Input({
  className,
  id,
  "aria-invalid": ariaInvalid,
  "aria-describedby": describedBy,
  ...rest
}: InputHTMLAttributes<HTMLInputElement>) {
  const control = useControl({ id, "aria-invalid": ariaInvalid, "aria-describedby": describedBy, className });
  return <input {...control} {...rest} />;
}

export function Textarea({
  className = "",
  id,
  "aria-invalid": ariaInvalid,
  "aria-describedby": describedBy,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const control = useControl({ id, "aria-invalid": ariaInvalid, "aria-describedby": describedBy, className: `min-h-28 ${className}` });
  return <textarea {...control} {...rest} />;
}

export function Select({
  className,
  id,
  "aria-invalid": ariaInvalid,
  "aria-describedby": describedBy,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement>) {
  const control = useControl({ id, "aria-invalid": ariaInvalid, "aria-describedby": describedBy, className });
  return (
    <select {...control} {...rest}>
      {children}
    </select>
  );
}

/** Alanin altindaki aciklama ve hata; hata varken aciklama gizlenir. */
function RowNotes({ hint, error, hintId, errorId }: { hint?: ReactNode; error?: ReactNode; hintId: string; errorId: string }) {
  return (
    <>
      {hint && !error && (
        <p id={hintId} className="mt-1 text-xs text-zw-grey-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1 text-xs font-medium text-zw-red-600">
          {error}
        </p>
      )}
    </>
  );
}

/**
 * Etiketli form satiri. Etiket icindeki alana kendiliginden baglanir
 * (htmlFor verilirse o kimlik kullanilir). Alan tek bir kutu degilse (dugme
 * grubu, kilitli deger) group verilir: etiket gruba ad olur.
 *
 * error verilince mesaj alanin altinda yazar; alan aria-invalid olur ve
 * mesaj alana baglanir (aria-describedby). Satir data-field-error tasir;
 * useFormErrors gonderimde ilk hatali satira gider.
 */
export function FormRow({
  label,
  required,
  hint,
  error,
  htmlFor,
  group,
  children,
}: {
  label: ReactNode;
  required?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  htmlFor?: string;
  group?: boolean;
  children: ReactNode;
}) {
  const auto = useId();
  const id = htmlFor ?? auto;
  const hintId = `${auto}-aciklama`;
  const errorId = `${auto}-hata`;
  const describedBy = error ? errorId : hint ? hintId : undefined;
  const notes = <RowNotes hint={hint} error={error} hintId={hintId} errorId={errorId} />;
  const marker = error ? { "data-field-error": "" } : {};
  if (group) {
    return (
      <div role="group" aria-labelledby={id} aria-describedby={describedBy} {...marker}>
        <span id={id} className={labelClass}>
          {label}
          {required && <span className="ml-0.5 text-zw-red-600">*</span>}
        </span>
        {children}
        {notes}
      </div>
    );
  }
  return (
    <div {...marker}>
      <Label required={required} htmlFor={id}>
        {label}
      </Label>
      <FieldRowContext.Provider value={{ id, describedBy, invalid: Boolean(error) }}>{children}</FieldRowContext.Provider>
      {notes}
    </div>
  );
}

/**
 * Onay kutusu. error verilince mesaj kutunun altinda yazar ve kutuya
 * baglanir (FormRow'daki gibi).
 */
export function Checkbox({
  label,
  className = "",
  error,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; error?: ReactNode }) {
  const errorId = `${useId()}-hata`;
  const site = useContext(SiteStyleContext);
  const box = (
    <label className={`flex cursor-pointer items-start gap-2.5 text-sm text-zw-grey-700 ${error ? "" : className}`}>
      <input
        type="checkbox"
        className={`mt-0.5 h-4 w-4 shrink-0 ${site ? "accent-zw-ink" : "accent-zw-red-600"}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...rest}
      />
      <span>{label}</span>
    </label>
  );
  if (!error) return box;
  return (
    <div className={className} data-field-error="">
      {box}
      <p id={errorId} className="mt-1 pl-6.5 text-xs font-medium text-zw-red-600">
        {error}
      </p>
    </div>
  );
}
