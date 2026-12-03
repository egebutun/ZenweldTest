"use client";

import { ShoppingCart, Trash2 } from "lucide-react";
import { Button, EmptyState, ProductImage } from "@zenweld/ui";
import { formatPrice } from "@zenweld/utils";
import Link from "@/components/common/Link";
import { QuantityStepper } from "@/components/product/QuantityStepper";
import { CouponField } from "@/components/shop/CouponField";
import { OrderSummary } from "@/components/shop/OrderSummary";
import { useCart } from "@/lib/cart";
import { couponProblemText } from "@/lib/coupon";
import { useT } from "@/lib/i18n-client";

export default function CartPage() {
  const t = useT();
  const cart = useCart();

  if (!cart.ready) {
    return <div className="zw-container py-20 text-center text-zw-grey-500">{t.common.loading}</div>;
  }

  if (cart.lines.length === 0) {
    return (
      <div className="zw-container py-16">
        <EmptyState
          icon={<ShoppingCart size={40} />}
          title={t.cart.empty}
          text={t.cart.emptyText}
          action={
            <Link href="/">
              <Button size="lg">{t.cart.continueShopping}</Button>
            </Link>
          }
        />
      </div>
    );
  }

  // Stokta olmayan urun ya da uygulanamayan kupon varsa odemeye gecilmez.
  const block = cart.hasOutOfStock
    ? t.cart.outOfStockBlock
    : cart.coupon && !cart.coupon.result.ok
      ? t.cart.couponBlock.replace("{reason}", couponProblemText(cart.coupon.result, t))
      : null;

  return (
    <div className="zw-container py-10">
      <h1 className="font-display text-4xl font-bold uppercase">{t.cart.title}</h1>
      <p className="mt-1 text-sm text-zw-grey-500">
        {t.cart.items.replace("{count}", String(cart.count))}
      </p>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <ul className="min-w-0 divide-y divide-zw-grey-200 border-y border-zw-grey-200">
          {cart.lines.map((line) => (
            <li key={line.key} className="grid grid-cols-[5rem_minmax(0,1fr)] gap-x-4 gap-y-3 py-5 sm:flex">
              <Link
                href={`/urun/${line.product.slug}`}
                className="h-20 w-20 shrink-0 overflow-hidden sm:h-24 sm:w-24 rounded-[4px] bg-zw-grey-50"
              >
                <ProductImage
                  src={line.image}
                  alt={line.product.name}
                  label={line.product.name}
                  className="h-full w-full object-contain p-2"
                />
              </Link>

              <div className="contents sm:flex sm:min-w-0 sm:flex-1 sm:flex-row sm:items-start sm:gap-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/urun/${line.product.slug}`}
                    className="font-display text-lg font-semibold leading-tight hover:text-zw-red-600"
                  >
                    {line.product.name}
                  </Link>
                  {line.variantLabel && (
                    <div className="mt-0.5 text-sm text-zw-grey-600">{line.variantLabel}</div>
                  )}
                  <div className="mt-0.5 text-xs text-zw-grey-500">{line.sku}</div>
                  {!line.inStock && (
                    <div className="mt-1 inline-block rounded-[3px] bg-zw-ink px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                      {t.product.outOfStock}
                    </div>
                  )}
                  <div className="mt-1 text-xs text-zw-grey-500">
                    {t.cart.unitPrice}: {formatPrice(line.unitIncVat)}
                  </div>
                </div>

                <div className="col-span-2 flex items-center justify-between gap-3 sm:col-auto sm:flex-col sm:items-end sm:gap-4">
                  <div className="font-display text-xl font-bold">
                    {formatPrice(line.totalIncVat)}
                  </div>
                  <div className="flex items-center gap-2">
                    <QuantityStepper
                      value={line.quantity}
                      onChange={(q) => cart.setQuantity(line.key, q)}
                    />
                    <button
                      type="button"
                      onClick={() => cart.remove(line.key)}
                      aria-label={t.cart.remove}
                      title={t.cart.remove}
                      className="rounded-[4px] p-2 text-zw-grey-500 hover:bg-zw-grey-100 hover:text-zw-red-600 pointer-coarse:p-[13px]"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <OrderSummary totals={cart.totals} couponCode={cart.coupon?.code} before={<CouponField />}>
            {block ? (
              <>
                <Button size="lg" fullWidth disabled>
                  {t.cart.checkout}
                </Button>
                <p className="mt-2 text-center text-sm font-semibold text-zw-red-600">{block}</p>
              </>
            ) : (
              <Link href="/odeme">
                <Button size="lg" fullWidth>
                  {t.cart.checkout}
                </Button>
              </Link>
            )}
            <p className="mt-2 text-center text-xs text-zw-grey-500">{t.cart.loginToCheckout}</p>
            <Link
              href="/"
              className="mt-4 block text-center text-sm font-semibold text-zw-grey-700 hover:text-zw-red-600 pointer-coarse:mt-2 pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center pointer-coarse:justify-center"
            >
              {t.cart.continueShopping}
            </Link>
          </OrderSummary>
        </aside>
      </div>
    </div>
  );
}
