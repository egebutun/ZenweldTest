"use client";

import type { ReactNode } from "react";
import { ServiceAuthProvider } from "@zenweld/auth";

/**
 * Teknik servis oturumu ana siteden ve yonetim panelinden AYRI tutulur
 * (kendi anahtari ya da cerezi). sessionApi: veritabani modunda oturumun
 * sunucudaki ucu; yoksa demo, oturum tarayicida.
 */
export function Providers({ children, sessionApi }: { children: ReactNode; sessionApi?: string }) {
  return <ServiceAuthProvider api={sessionApi}>{children}</ServiceAuthProvider>;
}
