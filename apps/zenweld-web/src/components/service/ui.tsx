"use client";

import { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";

/**
 * TEKNIK SERVIS PANELININ ARAYUZ PARCALARI
 *
 * Panel ana siteden ve yonetim panelinden ayri bir gorunum kullanir
 * (KARARLAR K-131): sac grisi zemin, lacivert-siyah kenar cubugu, menevis
 * seridi. Alan, dugme ve uyari burada tek yerde tanimlidir.
 */

/** Etiketi alana bagli metin kutusu. */
export function ServiceField({
  label,
  hint,
  ...input
}: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const generated = useId();
  const id = input.id ?? generated;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-sv-ink">
        {label}
      </label>
      <input
        {...input}
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        data-own-focus=""
        className="block h-12 w-full rounded-md border border-sv-line bg-white px-3.5 text-base text-sv-ink outline-none transition-colors placeholder:text-sv-steel/70 focus:border-sv-tint-blue focus:ring-2 focus:ring-sv-tint-blue/25"
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-sv-steel">
          {hint}
        </p>
      )}
    </div>
  );
}

/** Servis hesabinin kullanici adi (giris ve sifremi unuttum): buyuk harf ve yazim denetimi kapali. */
export function ServiceUsernameField({ label, value, onValue }: { label: string; value: string; onValue: (value: string) => void }) {
  return (
    <ServiceField
      label={label}
      name="username"
      required
      autoComplete="username"
      autoCapitalize="none"
      spellCheck={false}
      value={value}
      onChange={(e) => onValue(e.target.value)}
    />
  );
}

export function ServiceButton({
  variant = "primary",
  className = "",
  ...button
}: { variant?: "primary" | "quiet" } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const look =
    variant === "primary"
      ? "bg-zw-red-600 text-white hover:bg-zw-red-700 disabled:bg-zw-red-600/60"
      : "border border-sv-line bg-white text-sv-ink hover:bg-sv-sheet disabled:opacity-60";
  return (
    <button
      type="button"
      {...button}
      // Odak servis panelinin mavi halkasiyla gorunur; genel kirmizi cerceve almaz (theme.css).
      data-own-focus=""
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-md px-5 text-base font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sv-tint-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed ${look} ${className}`}
    />
  );
}

const NOTICE = {
  danger: "border-zw-red-200 bg-zw-red-50 text-zw-red-800",
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  info: "border-sv-line bg-white text-sv-ink",
};

/** Hata uyarisi ekran okuyucuya hemen okunur (role="alert"). */
export function ServiceNotice({ tone, children }: { tone: keyof typeof NOTICE; children: ReactNode }) {
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={`rounded-md border px-4 py-3 text-sm leading-relaxed ${NOTICE[tone]}`}>
      {children}
    </div>
  );
}

/** Icerik kutusu: beyaz yuzey, ince cizgi. */
export function ServicePanel({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-lg border border-sv-line bg-white p-5 sm:p-6 ${className}`}>
      {title && <h2 className="mb-4 font-display text-2xl font-semibold text-sv-ink">{title}</h2>}
      {children}
    </section>
  );
}
