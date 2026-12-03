"use client";

import type { ComponentProps, ReactNode } from "react";
import { buttonClasses, type ButtonSize, type ButtonVariant } from "@zenweld/ui";
import Link from "./Link";

/**
 * Dugme gibi gorunen baglanti: Button'in gorunumu, sitenin baglantisi (Link).
 * Bir sayfaya goturen eylemde <Link><Button> yerine bu kullanilir; boylece
 * eylem tek bir Tab duragidir ve ekran okuyucu onu baglanti olarak okur.
 */
export function ButtonLink({
  variant,
  size,
  fullWidth,
  leftIcon,
  rightIcon,
  className,
  children,
  ...rest
}: Omit<ComponentProps<typeof Link>, "className"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  className?: string;
}) {
  return (
    <Link {...rest} className={buttonClasses({ variant, size, fullWidth, className })}>
      {leftIcon}
      {children}
      {rightIcon}
    </Link>
  );
}
