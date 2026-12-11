"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * Kartla odeme acik mi (KARARLAR K-182). Karari sunucu verir (odeme
 * sayfasinin layout'u; lib/server/payment.ts › cardPaymentOpen): canli
 * adreste odeme saglayicisi temsiliyse kart kapalidir, yalnizca havale
 * kalir. Varsayilan acik.
 */
const CardPaymentContext = createContext(true);

export function CardPaymentProvider({ open, children }: { open: boolean; children: ReactNode }) {
  return <CardPaymentContext.Provider value={open}>{children}</CardPaymentContext.Provider>;
}

export const useCardPaymentOpen = () => useContext(CardPaymentContext);
