"use client";

import type { ReactNode } from "react";

/**
 * FLAS INDIRIM CERCEVESI
 *
 * Esigi asan urun kartini sabit kirmizi cercevenin icine alir (stil:
 * packages/ui/src/theme.css › .zw-flash). Hareket yoktur.
 */
export function FlashFrame({ children }: { children: ReactNode }) {
  return <div className="zw-flash h-full">{children}</div>;
}
