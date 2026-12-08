"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "dark" | "light" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary:
    "bg-zw-red-600 text-white hover:bg-zw-red-700 border border-transparent",
  dark: "bg-zw-ink text-white hover:bg-zw-grey-800 border border-transparent",
  // Kirmizi/koyu zeminlerde kullanilir. className ile bg ezmek Tailwind'de
  // guvenilir degil (kural sirasi belirleyici), bu yuzden ayri varyant.
  light: "bg-white text-zw-red-700 hover:bg-zw-grey-100 border border-transparent",
  outline:
    "bg-white text-zw-ink border border-zw-grey-300 hover:border-zw-ink hover:bg-zw-grey-50",
  ghost: "bg-transparent text-zw-ink hover:bg-zw-grey-100 border border-transparent",
  danger: "bg-white text-zw-red-700 border border-zw-red-200 hover:bg-zw-red-50",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-5 text-sm",
  lg: "h-14 px-7 text-base",
};

/** Dugmenin gorunumu (Button ve dugme gorunumlu baglanti ButtonLink ortak). */
export interface ButtonLook {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  className?: string;
}

/**
 * Dugme gorunumunun sinif listesi. Baska sayfaya giden "dugme" bir
 * baglantidir: baglantinin icine dugme konmaz (<a><button> ekran okuyucuda
 * ve klavyede iki oge sayilir; kalan notlar 7.8), baglanti bu siniflarla
 * dugme gibi gorunur (site › ButtonLink).
 */
export function buttonClass({ variant = "primary", size = "md", fullWidth, className = "" }: ButtonLook = {}): string {
  return [
    "inline-flex items-center justify-center gap-2 rounded-[4px] font-semibold uppercase tracking-wide",
    "transition-colors duration-150 zw-focus disabled:opacity-50 disabled:cursor-not-allowed",
    variants[variant],
    sizes[size],
    fullWidth ? "w-full" : "",
    className,
  ].join(" ");
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

/**
 * Dugme. Turu yazilmazsa "button": formun icinde (ya da formun icindeki
 * bir pencerede) duran dugme formu kendiliginden gondermesin; formu
 * gonderen dugmeye type="submit" yazilir (kod incelemesi 7.1).
 */
export function Button({
  variant = "primary",
  size = "md",
  fullWidth,
  leftIcon,
  rightIcon,
  className = "",
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={buttonClass({ variant, size, fullWidth, className })} {...rest}>
      {leftIcon}
      {children}
      {rightIcon}
    </button>
  );
}
