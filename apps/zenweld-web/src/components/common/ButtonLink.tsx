import type { ComponentProps, ReactNode } from "react";
import { buttonClass, type ButtonLook } from "@zenweld/ui";
import Link from "./Link";

/**
 * DUGME GORUNUMLU BAGLANTI
 *
 * Baska sayfaya gotururken dugme gibi gorunen baglanti. Baglantinin icine
 * Button konmaz (<a><button>: ekran okuyucu ve Tab iki oge sayar; kalan
 * notlar 7.8); bunun yerine bu kullanilir. Gorunum Button ile ayni
 * (buttonClass); onceden indirme sitenin Link'iyle ayni.
 */
export function ButtonLink({
  variant,
  size,
  fullWidth,
  className,
  leftIcon,
  rightIcon,
  children,
  ...props
}: Omit<ComponentProps<typeof Link>, "className"> & ButtonLook & { leftIcon?: ReactNode; rightIcon?: ReactNode }) {
  return (
    <Link {...props} className={buttonClass({ variant, size, fullWidth, className })}>
      {leftIcon}
      {children}
      {rightIcon}
    </Link>
  );
}
