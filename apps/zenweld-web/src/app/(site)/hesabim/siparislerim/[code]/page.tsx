"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useParams, useRouter, useSearchParams } from "next/navigation";
import { ExternalLink, Truck } from "lucide-react";
import { useAuth } from "@zenweld/auth";
import { trackingLink, type Order, type OrderAddress } from "@zenweld/data";
import { getShopSettings, useDatabase } from "@zenweld/store";
import { Alert, EmptyState, Modal } from "@zenweld/ui";
import { formatDate, formatDateTime } from "@zenweld/utils";
import Link from "@/components/common/Link";
import { BankAccounts, CopyButton } from "@/components/shop/BankAccounts";
import {
  useDocumentTitle,
  LegalDocument,
  orderLegalContext,
  paymentSummary,
  type LegalDocumentKind,
} from "@/components/shop/LegalDocument";
import { OrderConfirmation, isJustPlaced } from "@/components/shop/OrderConfirmation";
import { OrderItemsTotals, OrderStatusBadge, OrderTimeline } from "@/components/shop/OrderParts";
import { ReturnRequestBox } from "@/components/shop/ReturnRequestBox";
import { useT } from "@/lib/i18n-client";
import { useMemberOrders } from "@/lib/member-orders";

const addressLines = (a: OrderAddress) => [a.fullName, a.phone, a.line, `${a.district} / ${a.city}`];

function OrderDetail() {
  const t = useT();
  const db = useDatabase();
  const { user } = useAuth();
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const pathname = usePathname();
  const isNew = useSearchParams().get("yeni") === "1";
  const [doc, setDoc] = useState<LegalDocumentKind | null>(null);
  const docTitle = useDocumentTitle();
  const { orders, returnsFor, requestReturn, ready } = useMemberOrders();
  // Musteri yalnizca kendi siparisini gorebilir.
  const order = orders.find((o) => o.code === decodeURIComponent(params.code));
  // Onay adresi sonradan acilirsa (siparis ilerlemis ya da iptal edilmis)
  // onay yerine siparis detayi gosterilir.
  const confirmation = isNew && order !== undefined && isJustPlaced(order);
  const stale = isNew && order !== undefined && !confirmation;
  useEffect(() => {
    if (stale) router.replace(pathname);
  }, [stale, router, pathname]);

  if (!user) return null;
  if (!ready) return <div className="py-10 text-center text-zw-grey-500">{t.common.loading}</div>;
  if (!order) {
    return <EmptyState title={t.orders.notFound} />;
  }
  if (confirmation) return <OrderConfirmation order={order} />;
  if (stale) return null;

  const shop = getShopSettings(db);
  const trackingUrl = order.shipment && trackingLink(shop.carriers, order.shipment);
  const paymentText = paymentSummary(order.payment, t);

  return (
    <div className="space-y-6">
      <Link href="/hesabim/siparislerim" className="text-sm font-semibold text-zw-grey-600 hover:text-zw-red-600">
        ← {t.orders.backToOrders}
      </Link>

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
            {t.orders.awaitingTransfer
              .replace("{date}", formatDate(order.payment.dueAt))
              .replace("{code}", order.code)}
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
        <OrderItemsTotals order={order} />
      </Box>

      <ReturnRequestBox order={order} requests={returnsFor(order.id)} onSubmit={requestReturn} />

      <div className="grid gap-6 md:grid-cols-3">
        <Box title={t.orders.payment}>
          <p className="text-sm text-zw-grey-700">{paymentText}</p>
        </Box>
        <Box title={t.orders.shippingAddress}>
          <p className="text-sm text-zw-grey-700">
            {addressLines(order.shippingAddress).map((l) => (
              <span key={l} className="block">{l}</span>
            ))}
          </p>
        </Box>
        <Box title={t.orders.invoice}>
          <p className="text-sm text-zw-grey-700">
            {invoiceLines(order).map((l) => (
              <span key={l} className="block">{l}</span>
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
      <h3 className="mb-4 font-sans text-xs font-semibold uppercase tracking-wide text-zw-grey-600">{title}</h3>
      {children}
    </section>
  );
}
