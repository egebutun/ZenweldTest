"use client";

import { useState } from "react";
import { ShoppingCart, Trash2 } from "lucide-react";
import { Button, EmptyState, ProductImage } from "@zenweld/ui";
import { fill, formatPrice } from "@zenweld/utils";
import Link from "@/components/common/Link";
import { ButtonLink } from "@/components/common/ButtonLink";
import { QuantityStepper, StockLimitNote } from "@/components/product/QuantityStepper";
import { CouponField } from "@/components/shop/CouponField";
import { OrderSummary } from "@/components/shop/OrderSummary";
import { MAX_LINE_QUANTITY, useCart } from "@/lib/cart";
import { couponProblemText } from "@/lib/coupon";
import { useT } from "@/lib/i18n-client";

export default function CartPage() {
  const t = useT();
  const cart = useCart();
  // Stok uyarisinin ciktigi satir (K-181).
  const [limitLine, setLimitLine] = useState<string | null>(null);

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
            <ButtonLink href="/" size="lg">{t.cart.continueShopping}</ButtonLink>
          }
        />
      </div>
    );
  }

  // Stokta olmayan urun, stoktan fazla adet (K-181) ya da uygulanamayan kupon varsa odemeye gecilmez.
  const block = cart.hasOutOfStock
    ? t.cart.outOfStockBlock
    : cart.hasOverStock
      ? t.cart.stockLimitBlock
      : cart.coupon && !cart.coupon.result.ok
      ? fill(t.cart.couponBlock, { reason: couponProblemText(cart.coupon.result, t) })
      : null;

  return (
    <div className="zw-container py-10">
      <h1 className="font-display text-4xl font-bold uppercase">{t.cart.title}</h1>
      <p className="mt-1 text-sm text-zw-grey-500">
        {fill(t.cart.items, { count: cart.count })}
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <ul className="divide-y divide-zw-grey-200 border-y border-zw-grey-200">
          {cart.lines.map((line) => (
            <li key={line.key} className="flex gap-4 py-5">
              <Link
                href={`/urun/${line.product.slug}`}
                className="h-24 w-24 shrink-0 overflow-hidden rounded-[4px] bg-zw-grey-50"
              >
                <ProductImage
                  src={line.image}
                  alt={line.product.name}
                  label={line.product.name}
                  className="h-full w-full object-contain p-2"
                />
              </Link>

              <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-start">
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
                  {line.inStock && (line.overStock || limitLine === line.key) && (
                    <StockLimitNote count={line.stockUnits} className="mt-1" />
                  )}
                  <div className="mt-1 text-xs text-zw-grey-500">
                    {t.cart.unitPrice}: {formatPrice(line.unitIncVat)}
                  </div>
                </div>

                {/* Dar telefonda adet kutusu ve Kaldir sigmazsa alt satira gecer (ekrandan tasmasin). */}
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:flex-col sm:flex-nowrap sm:items-end">
                  <div className="font-display text-xl font-bold">
                    {formatPrice(line.totalIncVat)}
                  </div>
                  <div className="flex items-center gap-2">
                    <QuantityStepper
                      value={line.quantity}
                      // Stok siniri (K-181): stoktan fazlasi istenince adet stokta kalir, uyari cikar.
                      max={line.maxQuantity < MAX_LINE_QUANTITY ? Math.max(1, line.maxQuantity) : undefined}
                      onLimit={line.maxQuantity < MAX_LINE_QUANTITY ? () => setLimitLine(line.key) : undefined}
                      onChange={(q) => setLimitLine(cart.setQuantity(line.key, q) !== undefined ? line.key : null)}
                    />
                    <button
                      type="button"
                      onClick={() => cart.remove(line.key)}
                      aria-label={t.cart.remove}
                      title={t.cart.remove}
                      className="zw-tap relative rounded-[4px] p-2 text-zw-grey-500 hover:bg-zw-grey-100 hover:text-zw-red-600"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <OrderSummary totals={cart.totals} couponCode={cart.coupon?.code} before={<CouponField />}>
            {block ? (
              <>
                <Button size="lg" fullWidth disabled>
                  {t.cart.checkout}
                </Button>
                <p className="mt-2 text-center text-sm font-semibold text-zw-red-600">{block}</p>
              </>
            ) : (
              <ButtonLink href="/odeme" size="lg" fullWidth>
                  {t.cart.checkout}
                </ButtonLink>
            )}
            <p className="mt-2 text-center text-xs text-zw-grey-500">{t.cart.loginToCheckout}</p>
            <Link
              href="/"
              className="mt-4 block text-center text-sm font-semibold text-zw-grey-700 hover:text-zw-red-600"
            >
              {t.cart.continueShopping}
            </Link>
          </OrderSummary>
        </aside>
      </div>
    </div>
  );
}
