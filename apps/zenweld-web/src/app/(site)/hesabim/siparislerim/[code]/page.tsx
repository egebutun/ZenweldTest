"use client";

import { Suspense, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { CheckCircle2, ExternalLink, Truck } from "lucide-react";
import { useAuth } from "@zenweld/auth";
import { trackingLink, type Order, type OrderAddress } from "@zenweld/data";
import { getShopSettings, useDatabase } from "@zenweld/store";
import { Alert, Button, EmptyState, Modal } from "@zenweld/ui";
import { fill, formatDate, formatDateTime, formatPrice } from "@zenweld/utils";
import Link from "@/components/common/Link";
import { BankAccounts, CopyButton } from "@/components/shop/BankAccounts";
import {
  useDocumentTitle,
  LegalDocument,
  orderLegalContext,
  paymentSummary,
  type LegalDocumentKind,
} from "@/components/shop/LegalDocument";
import { OrderStatusBadge, OrderTimeline } from "@/components/shop/OrderParts";
import { ReturnRequestBox } from "@/components/shop/ReturnRequestBox";
import { useT } from "@/lib/i18n-client";
import { useMemberOrders } from "@/lib/member-orders";

const addressLines = (a: OrderAddress) => [a.fullName, a.phone, a.line, `${a.district} / ${a.city}`];

function OrderDetail() {
  const t = useT();
  const db = useDatabase();
  const { user } = useAuth();
  const params = useParams<{ code: string }>();
  const isNew = useSearchParams().get("yeni") === "1";
  const [doc, setDoc] = useState<LegalDocumentKind | null>(null);
  const docTitle = useDocumentTitle();
  const { orders, returnsFor, requestReturn, ready, failed, retry } = useMemberOrders();

  if (!user) return null;
  if (!ready) return <div className="py-10 text-center text-zw-grey-500">{t.common.loading}</div>;
  if (failed) return <EmptyState title={t.orders.loadFailed} action={<Button onClick={retry}>{t.errorPage.retry}</Button>} />;
  // Musteri yalnizca kendi siparisini gorebilir.
  const order = orders.find((o) => o.code === decodeURIComponent(params.code));
  if (!order) {
    return <EmptyState title={t.orders.notFound} />;
  }

  const shop = getShopSettings(db);
  const trackingUrl = order.shipment && trackingLink(shop.carriers, order.shipment);
  const paymentText = paymentSummary(order.payment, t);

  return (
    <div className="space-y-6">
      <Link href="/hesabim/siparislerim" className="text-sm font-semibold text-zw-grey-600 hover:text-zw-red-600">
        ← {t.orders.backToOrders}
      </Link>

      {isNew && (
        <div className="flex items-start gap-3 rounded-[4px] border border-emerald-200 bg-emerald-50 px-5 py-4 text-emerald-900">
          <CheckCircle2 size={24} className="mt-0.5 shrink-0" />
          <div>
            <div className="font-display text-xl font-bold uppercase">{t.orders.successTitle}</div>
            <p className="text-sm">
              {order.payment.method === "card" ? t.orders.successCard : t.orders.successTransfer}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-display text-2xl font-bold">{order.code}</h2>
        <OrderStatusBadge status={order.status} />
        <span className="ml-auto text-sm text-zw-grey-500">
          {t.orders.date}: {formatDateTime(order.createdAt)}
        </span>
      </div>

      <Box title={t.orders.timeline}>
        <OrderTimeline order={order} />
      </Box>

      {order.status === "awaiting_payment" && order.payment.dueAt && (
        <Box title={t.orders.transfer}>
          <Alert tone="warning">
            {fill(t.orders.awaitingTransfer, { date: formatDate(order.payment.dueAt), code: order.code })}
          </Alert>
          <div className="mt-4">
            <BankAccounts accounts={shop.bankAccounts} />
          </div>
        </Box>
      )}

      {order.shipment && (
        <Box title={t.orders.status.shipped}>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">
            <span className="flex items-center gap-2">
              <Truck size={18} className="text-zw-red-600" />
              <span className="text-zw-grey-500">{t.orders.carrier}:</span>
              <strong>{order.shipment.carrier}</strong>
            </span>
            <span className="flex items-center gap-2">
              <span className="text-zw-grey-500">{t.orders.trackingNo}:</span>
              <strong className="font-mono">{order.shipment.trackingNumber}</strong>
              <CopyButton value={order.shipment.trackingNumber.replace(/\s/g, "")} />
            </span>
            {/* Firmanin takip adresi Magaza Ayarlari'nda girildiyse (K-105). */}
            {trackingUrl && (
              <a
                href={trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-zw-red-600 hover:underline"
              >
                {t.orders.trackShipment} <ExternalLink size={13} />
              </a>
            )}
          </div>
        </Box>
      )}

      <Box title={t.orders.items}>
        <ul className="divide-y divide-zw-grey-100 text-sm">
          {order.items.map((item, i) => (
            <li key={i} className="flex justify-between gap-4 py-2.5">
              <span>
                <span className="font-semibold">
                  {item.quantity} × {item.productName}
                </span>
                {item.variantLabel && <span className="text-zw-grey-500"> — {item.variantLabel}</span>}
                <span className="block text-xs text-zw-grey-500">{item.sku}</span>
              </span>
              <span className="shrink-0 font-semibold">
                {formatPrice(item.unitPrice * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1.5 border-t border-zw-grey-200 pt-3 text-sm">
          <Row label={t.cart.subtotal} value={formatPrice(order.subtotal)} />
          {order.coupon && (
            <Row
              label={fill(t.cart.couponDiscount, { code: order.coupon.code })}
              value={<span className="text-emerald-700">−{formatPrice(order.coupon.discount)}</span>}
            />
          )}
          <Row
            label={t.cart.shipping}
            value={order.shipping === 0 ? t.cart.free : formatPrice(order.shipping)}
          />
          {order.installmentFee > 0 && (
            <Row label={t.checkout.installmentFee} value={formatPrice(order.installmentFee)} />
          )}
          <Row label={t.cart.total} value={<strong className="text-base">{formatPrice(order.total)}</strong>} />
        </dl>
      </Box>

      <ReturnRequestBox order={order} requests={returnsFor(order.id)} onSubmit={requestReturn} />

      <div className="grid gap-6 md:grid-cols-3">
        <Box title={t.orders.payment}>
          <p className="text-sm text-zw-grey-700">{paymentText}</p>
        </Box>
        <Box title={t.orders.shippingAddress}>
          <p className="text-sm text-zw-grey-700">
            {addressLines(order.shippingAddress).map((l, i) => (
              // Ayni iki satir olabilir (or. ilce ve sehir ayni); anahtar sirayi da tasir.
              <span key={`${i}:${l}`} className="block">{l}</span>
            ))}
          </p>
        </Box>
        <Box title={t.orders.invoice}>
          <p className="text-sm text-zw-grey-700">
            {invoiceLines(order).map((l, i) => (
              <span key={`${i}:${l}`} className="block">{l}</span>
            ))}
          </p>
        </Box>
      </div>

      <Box title={t.orders.documents}>
        <div className="flex flex-wrap gap-4 text-sm font-semibold">
          <button type="button" onClick={() => setDoc("preInfo")} className="text-zw-red-700 underline underline-offset-2">
            {t.checkout.preInfo}
          </button>
          <button type="button" onClick={() => setDoc("contract")} className="text-zw-red-700 underline underline-offset-2">
            {t.checkout.contract}
          </button>
        </div>
      </Box>

      <Modal open={doc !== null} onClose={() => setDoc(null)} title={doc ? docTitle(doc) : ""}>
        {doc && <LegalDocument kind={doc} context={orderLegalContext(order, order.createdAt, t)} />}
      </Modal>
    </div>
  );
}

export default function OrderDetailPage() {
  return (
    <Suspense>
      <OrderDetail />
    </Suspense>
  );
}

function invoiceLines(order: Order): string[] {
  const i = order.invoice;
  const who =
    i.type === "corporate"
      ? [i.companyName ?? "", `${i.taxOffice ?? ""} / ${i.taxNumber ?? ""}`]
      : [i.fullName ?? ""];
  return [...who, i.address.line, `${i.address.district} / ${i.address.city}`];
}

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[4px] border border-zw-grey-200 p-5">
      <h3 className="mb-4 text-xs font-bold uppercase tracking-wide text-zw-grey-600">{title}</h3>
      {children}
    </section>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-zw-grey-600">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
