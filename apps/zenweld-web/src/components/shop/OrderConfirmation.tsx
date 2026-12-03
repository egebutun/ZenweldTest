"use client";

import type { ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";
import type { Order } from "@zenweld/data";
import { getShopSettings, useDatabase } from "@zenweld/store";
import { buttonClasses } from "@zenweld/ui";
import { formatDate, formatDateTime, formatPrice } from "@zenweld/utils";
import Link from "@/components/common/Link";
import { BankAccounts, CopyButton } from "@/components/shop/BankAccounts";
import { paymentSummary } from "@/components/shop/LegalDocument";
import { OrderItemsTotals, OrderStatusBadge } from "@/components/shop/OrderParts";
import { useT } from "@/lib/i18n-client";

/** Siparis verildigi andaki durumunda mi (kartla Hazirlaniyor, havalede Odeme Bekleniyor)? */
export function isJustPlaced(order: Order): boolean {
  return order.payment.method === "card" ? order.status === "preparing" : order.status === "awaiting_payment";
}

/**
 * SIPARIS ONAYI (/hesabim/siparislerim/<no>?yeni=1)
 *
 * Siparis verilince acilir; hesap menusu yoktur (AccountShell). Ustte
 * siparis numarasi, tarih, toplam ve odeme; sonra sirada ne oldugu uc
 * adimda (havalede ilk adim banka hesaplari ve son gun), makine varsa garanti
 * kaydi hatirlatmasi, Sipariş Detayını Gör ve Alışverişe Devam Et. Yanda
 * (telefonda altta) urunler ve tutarlar.
 */
export function OrderConfirmation({ order }: { order: Order }) {
  const t = useT();
  const db = useDatabase();
  const shop = getShopSettings(db);
  const transfer = order.payment.method === "transfer";
  // Garantisi olan urun (makine) varsa garanti kaydi hatirlatilir (KARARLAR K-133, K-139, K-152).
  const hasWarranty = order.items.some((item) => (db.products.find((p) => p.id === item.productId)?.warrantyMonths ?? 0) > 0);

  return (
    <div className="space-y-8" data-testid="order-confirmation">
      <header className="border-b border-zw-grey-200 pb-6">
        <div className="flex items-center gap-3">
          <CheckCircle2 size={32} aria-hidden className="shrink-0 text-emerald-700" />
          <h1 className="font-display text-3xl font-bold uppercase sm:text-4xl">{t.orders.successTitle}</h1>
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 text-sm lg:grid-cols-4">
          <Fact label={t.orders.orderNo}>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-display text-xl font-bold">{order.code}</span>
              <CopyButton value={order.code} />
            </span>
          </Fact>
          <Fact label={t.orders.date}>
            <span className="flex flex-wrap items-center gap-2">
              {formatDateTime(order.createdAt)}
              <OrderStatusBadge status={order.status} />
            </span>
          </Fact>
          <Fact label={t.orders.total}>
            <span className="font-display text-xl font-bold">{formatPrice(order.total)}</span>
          </Fact>
          <Fact label={t.orders.payment}>{paymentSummary(order.payment, t)}</Fact>
        </dl>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-8">
          <section aria-labelledby="siparis-sirada">
            <h2 id="siparis-sirada" className="mb-5 font-display text-2xl font-bold uppercase">
              {t.orders.nextTitle}
            </h2>
            <ol className="space-y-6">
              {transfer ? (
                <NextStep n={1} title={t.orders.nextPayment}>
                  <p>
                    {t.orders.awaitingTransfer
                      .replace("{date}", order.payment.dueAt ? formatDate(order.payment.dueAt) : "")
                      .replace("{code}", order.code)}
                  </p>
                  <div className="mt-3">
                    <BankAccounts accounts={shop.bankAccounts} />
                  </div>
                </NextStep>
              ) : (
                <NextStep n={1} title={t.orders.nextPreparing}>
                  <p>{t.orders.nextPreparingCard}</p>
                </NextStep>
              )}
              <NextStep n={2} title={t.orders.nextShipping}>
                <p>{t.orders.nextShippingText}</p>
              </NextStep>
              <NextStep n={3} title={t.orders.nextDelivery}>
                <p>{t.orders.nextDeliveryText}</p>
              </NextStep>
            </ol>
          </section>

          {hasWarranty && (
            <section className="rounded-[4px] border border-zw-grey-200 p-5" aria-labelledby="siparis-garanti">
              <h2 id="siparis-garanti" className="font-display text-xl font-bold uppercase">
                {t.orders.warrantyTitle}
              </h2>
              <p className="mt-2 text-sm text-zw-grey-700">{t.orders.warrantyText}</p>
              <Link href="/garanti/kayit" className={buttonClasses({ variant: "outline", className: "mt-4" })}>
                {t.orders.warrantyCta}
              </Link>
            </section>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href={`/hesabim/siparislerim/${encodeURIComponent(order.code)}`} className={buttonClasses({ size: "lg" })}>
              {t.orders.viewOrder}
            </Link>
            <Link href="/" className={buttonClasses({ size: "lg", variant: "outline" })}>
              {t.cart.continueShopping}
            </Link>
          </div>
        </div>

        <aside className="min-w-0">
          <section className="rounded-[4px] border border-zw-grey-200 bg-zw-grey-50 p-5" aria-labelledby="siparis-ozet">
            <h2 id="siparis-ozet" className="mb-3 font-display text-xl font-bold uppercase">
              {t.cart.summary}
            </h2>
            <OrderItemsTotals order={order} />
            <h3 className="mt-5 font-sans text-xs font-semibold uppercase tracking-wide text-zw-grey-600">
              {t.orders.shippingAddress}
            </h3>
            <p className="mt-1 text-sm text-zw-grey-700">
              {[order.shippingAddress.fullName, order.shippingAddress.line, `${order.shippingAddress.district} / ${order.shippingAddress.city}`].map((l, i) => (
                <span key={i} className="block">
                  {l}
                </span>
              ))}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-zw-grey-600">{label}</dt>
      <dd className="mt-1 text-zw-ink">{children}</dd>
    </div>
  );
}

function NextStep({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-4">
      <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zw-ink text-sm font-semibold text-white">
        {n}
      </span>
      <div className="min-w-0 text-sm text-zw-grey-700">
        <h3 className="font-sans text-base font-semibold text-zw-ink">{title}</h3>
        <div className="mt-1">{children}</div>
      </div>
    </li>
  );
}
