"use client";

import { useEffect, useRef, useState } from "react";
import { Check, MapPin, MessageCircle } from "lucide-react";
import { salePriceExVat, type Product } from "@zenweld/data";
import { useNow } from "@zenweld/store";
import { Button } from "@zenweld/ui";
import { useStockSummary } from "./ProductDetailParts";
import { formatPrice, priceWithVat } from "@zenweld/utils";
import { useCart } from "@/lib/cart";
import { useT } from "@/lib/i18n-client";
import { openSupportChat } from "@/lib/support-chat";

/**
 * TELEFONDA ALTTA DURAN SATIN ALMA CUBUGU (1024 px altinda)
 *
 * Sayfadaki Sepete Ekle dugmesi ekranin ustunden cikinca gorunur: fiyat,
 * destek sohbeti, stoktaki bayiler (varsa) ve Sepete Ekle (secili
 * secenekten 1 adet; eklenince dugme iki saniye "Eklendi" yazar). Depoda
 * yoksa Sepete Ekle yerine stoktaki bayiler dugmesi ya da STOKTA YOK yazar. Bir pencere (bayi haritasi, menu, arama, destek
 * sohbeti) acikken gizlenir; cerez bildirimi ustunde kalir. Cubuk gorunurken
 * sayfanin altina cubuk kadar bosluk eklenir (globals.css), son icerik
 * cubugun altinda kalmaz.
 */
export function ProductBuyBar({
  product,
  variantId,
  inStock,
  onOpenDealers,
}: {
  product: Product;
  variantId?: string;
  inStock: boolean;
  onOpenDealers: () => void;
}) {
  const t = useT();
  const hasDealers = useStockSummary(product.id, variantId).dealers > 0;
  const now = useNow();
  const cart = useCart();
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const price = priceWithVat(salePriceExVat(product, now), product.vatRate);

  // Sayfanin altindaki bosluk icin isaret (yalnizca cubuk varken).
  useEffect(() => {
    document.documentElement.setAttribute("data-urun-cubugu", "");
    return () => {
      document.documentElement.removeAttribute("data-urun-cubugu");
      clearTimeout(timer.current);
    };
  }, []);

  const icon =
    "flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border border-zw-grey-300 bg-white text-zw-ink transition-colors hover:border-zw-ink zw-focus";

  return (
    <div
      role="region"
      aria-label={t.product.buyBarLabel}
      className="fixed inset-x-0 bottom-0 z-[90] border-t border-zw-grey-200 bg-white pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] lg:hidden [body:has([role=dialog])_&]:hidden"
    >
      <div className="zw-container flex items-center gap-2">
        <div className="mr-auto min-w-0">
          <div className="text-lg font-bold leading-tight tabular-nums text-zw-ink max-[389px]:text-base">{formatPrice(price)}</div>
          <div className="text-[11px] font-medium text-zw-grey-500">{t.product.priceIncVat}</div>
        </div>
        <button type="button" onClick={openSupportChat} aria-label={t.support.chatButton} title={t.support.chatButton} className={icon}>
          <MessageCircle size={20} aria-hidden="true" />
        </button>
        {inStock ? (
          <>
            {hasDealers && (
              <button type="button" onClick={onOpenDealers} aria-label={t.product.whereToBuy} title={t.product.whereToBuy} className={icon}>
                <MapPin size={20} aria-hidden="true" />
              </button>
            )}
            <Button
              className="h-11 whitespace-nowrap px-4 max-[389px]:px-2 max-[389px]:text-xs"
              onClick={() => {
                cart.add(product.id, variantId, 1);
                setAdded(true);
                clearTimeout(timer.current);
                timer.current = setTimeout(() => setAdded(false), 2000);
              }}
            >
              <span aria-live="polite" className="inline-flex items-center gap-1.5">
                {added ? (
                  <>
                    <Check size={16} aria-hidden="true" />
                    {/* Kisa: dugme genisligi degismesin; ekran okuyucu tam metni duyar. */}
                    <span aria-hidden="true">{t.product.buyBarAdded}</span>
                    <span className="sr-only">{t.cart.added}</span>
                  </>
                ) : (
                  t.cart.addToCart
                )}
              </span>
            </Button>
          </>
        ) : hasDealers ? (
          <Button className="h-11 whitespace-nowrap px-4 max-[389px]:px-2 max-[389px]:text-xs" onClick={onOpenDealers}>
            {t.product.stockedDealersShort}
          </Button>
        ) : (
          <span className="rounded-[4px] bg-zw-grey-100 px-3 py-2.5 text-sm font-semibold uppercase tracking-wide text-zw-grey-700">
            {t.product.outOfStock}
          </span>
        )}
      </div>
    </div>
  );
}
