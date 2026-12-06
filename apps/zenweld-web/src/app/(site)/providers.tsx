"use client";

import type { ReactNode } from "react";
import type { UserRole } from "@zenweld/data";
import { AuthProvider } from "@zenweld/auth";
import { RenderTimeProvider, ServerDataProvider, type ServerData } from "@zenweld/store";
import { CartProvider } from "@/lib/cart";
import { FavouritesProvider } from "@/lib/favourites";
import { QuoteListProvider } from "@/lib/quote-list";

/**
 * Ana siteye giris yapabilecek roller: bireysel ve kurumsal musteriler.
 * Yoneticiler yalnizca yonetim panelinden (/yonetim) giris yapar.
 */
const SITE_ROLES: UserRole[] = ["individual", "business"];

/**
 * data: veri kaynagi veritabaniysa sunucuda okunan katalog (KARARLAR
 * K-88); demo modunda null, site tarayicidaki veriyle calisir. Veritabani
 * modunda uyelik de sunucudadir (Asama 4.2).
 *
 * renderedAt: sayfanin sunucuda hazirlandigi an; kampanya fiyati sunucuda ve
 * ilk cizimde buna gore hesaplanir (veritabani modu; demo modunda null).
 */
export function Providers({
  data,
  renderedAt,
  children,
}: {
  data: ServerData | null;
  renderedAt: number | null;
  children: ReactNode;
}) {
  return (
    <RenderTimeProvider at={renderedAt}>
      <ServerDataProvider data={data}>
        <AuthProvider roles={SITE_ROLES} api={data !== null ? "/api/uyelik" : undefined}>
          <CartProvider>
            <FavouritesProvider>
              <QuoteListProvider>{children}</QuoteListProvider>
            </FavouritesProvider>
          </CartProvider>
        </AuthProvider>
      </ServerDataProvider>
    </RenderTimeProvider>
  );
}
