"use client";

import type { ReactNode } from "react";
import { Truck } from "lucide-react";
import type { CartTotals } from "@zenweld/data";
import { formatPrice } from "@zenweld/utils";
import { useT } from "@/lib/i18n-client";

/**
 * Sepet ve odeme sayfasindaki tutar ozeti. Kupon indirimi ve taksitli
 * odemede vade farki ayri satirda gosterilir.
 */
export function OrderSummary({
  totals,
  couponCode,
  installmentFee = 0,
  before,
  children,
}: {
  totals: CartTotals;
  /** Uygulanan kuponun kodu (indirim satirinin adi) */
  couponCode?: string;
  installmentFee?: number;
  /** Tutarlarin ustunde gosterilir (sepette kupon alani) */
  before?: ReactNode;
  children?: ReactNode;
}) {
  const t = useT();
  const row = "flex justify-between gap-4";

  return (
    <div className="rounded-zw border border-zw-grey-200 bg-zw-grey-50 p-5">
      <h2 className="font-display text-xl font-bold uppercase">{t.cart.summary}</h2>
      {before && <div className="mt-4">{before}</div>}
      <dl className="mt-4 space-y-2 text-sm">
        <div className={row}>
          <dt className="text-zw-grey-600">{t.cart.subtotal}</dt>
          <dd className="font-semibold">{formatPrice(totals.subtotal)}</dd>
        </div>
        {totals.couponDiscount > 0 && (
          <div className={row} data-testid="coupon-row">
            <dt className="text-zw-grey-600">{t.cart.couponDiscount.replace("{code}", couponCode ?? "")}</dt>
            <dd className="font-semibold text-zw-success-700">−{formatPrice(totals.couponDiscount)}</dd>
          </div>
        )}
        <div className={`${row} text-xs text-zw-grey-500`}>
          <dt>{t.cart.vatIncluded}</dt>
          <dd>{formatPrice(totals.vat)}</dd>
        </div>
        <div className={row}>
          <dt className="text-zw-grey-600">{t.cart.shipping}</dt>
          <dd className={totals.shipping === 0 ? "font-semibold text-zw-success-700" : "font-semibold"}>
            {totals.shipping === 0 ? t.cart.free : formatPrice(totals.shipping)}
          </dd>
        </div>
        {installmentFee > 0 && (
          <div className={row}>
            <dt className="text-zw-grey-600">{t.checkout.installmentFee}</dt>
            <dd className="font-semibold">{formatPrice(installmentFee)}</dd>
          </div>
        )}
        <div className={`${row} border-t border-zw-grey-200 pt-3 text-base`}>
          <dt className="font-bold">{t.cart.total}</dt>
          <dd className="font-display text-2xl font-bold">
            {formatPrice(totals.total + installmentFee)}
          </dd>
        </div>
      </dl>

      {totals.subtotal > 0 && (
        <p
          className={`mt-4 flex items-center gap-2 rounded-zw px-3 py-2 text-xs font-semibold ${
            totals.remainingForFreeShipping > 0
              ? "bg-white text-zw-grey-700"
              : "bg-zw-success-50 text-zw-success-800"
          }`}
        >
          <Truck size={15} className="shrink-0" />
          {totals.remainingForFreeShipping > 0
            ? t.cart.freeShippingLeft.replace(
                "{amount}",
                formatPrice(totals.remainingForFreeShipping),
              )
            : t.cart.freeShippingReached}
        </p>
      )}

      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}
