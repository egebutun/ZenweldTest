"use client";

import { FileText, Plus, ShieldCheck } from "lucide-react";
import { useAuth } from "@zenweld/auth";
import { findProductById, useDatabase } from "@zenweld/store";
import { Badge, Button, EmptyState } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { ButtonLink } from "@/components/common/ButtonLink";
import { useT } from "@/lib/i18n-client";
import { WARRANTY_CHECK_LABELS, isWarrantyValid } from "@zenweld/data";
import { CHECK_TONE } from "@/components/warranty/check-tone";
import { useMemberRecords } from "@/lib/member-records";
import { openStoredFile } from "@/lib/stored-file";
import { formatDate, turkeyDateKey } from "@zenweld/utils";

export default function MyWarrantiesPage() {
  const t = useT();
  const { user } = useAuth();
  const db = useDatabase();
  const { warranties: records, ready, failed, retry } = useMemberRecords();

  if (!user) return null;
  // Garantiler uyenin e-postasiyla eslesir: e-posta dogrulanana kadar kapali (KARARLAR K-184; yalnizca veritabani modu).
  if (user.emailVerified === false) {
    return <EmptyState icon={<ShieldCheck size={38} />} title={t.auth.verify.warrantiesLocked} />;
  }
  if (!ready) return <div className="py-10 text-center text-zw-grey-500">{t.common.loading}</div>;
  if (failed.warranties) {
    return <EmptyState icon={<ShieldCheck size={38} />} title={t.account.loadFailed} action={<Button onClick={retry}>{t.errorPage.retry}</Button>} />;
  }

  if (records.length === 0) {
    return (
      <EmptyState
        icon={<ShieldCheck size={38} />}
        title={t.account.noWarranties}
        action={
          <ButtonLink href="/garanti/kayit">{t.explore.registerWarranty}</ButtonLink>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <ButtonLink href="/garanti/kayit" leftIcon={<Plus size={17} />}>{t.account.newWarranty}</ButtonLink>
      </div>
      {records.map((w) => {
        const product = findProductById(w.productId, db);
        return (
          <div key={w.id} data-garanti={w.serialNumber} className="rounded-[4px] border border-zw-grey-200 p-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-display text-lg font-bold">{w.productName ?? product?.name ?? w.productId}</span>
              {w.extended && <Badge tone="green">{t.warranty.extended}</Badge>}
              {/* Fatura Kontrol durumu (KARARLAR K-142); eski kayitta yok. */}
              {w.check && (
                <Badge tone={CHECK_TONE[w.check]}>
                  {t.warranty.checkStatus}: {WARRANTY_CHECK_LABELS[w.check]}
                </Badge>
              )}
              {w.check === "rejected" && <Badge tone="red">{t.warranty.invalid}</Badge>}
            </div>
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-zw-grey-500">{t.warranty.serialNumber}</dt>
                <dd className="font-semibold">{w.serialNumber}</dd>
              </div>
              <div>
                <dt className="text-zw-grey-500">{t.warranty.registeredAt}</dt>
                <dd className="font-semibold">{formatDate(w.registeredAt)}</dd>
              </div>
              {w.startsAt && w.startsAt !== w.registeredAt.slice(0, 10) && (
                <div>
                  <dt className="text-zw-grey-500">{t.warranty.startsAt}</dt>
                  <dd className="font-semibold">{formatDate(w.startsAt)}</dd>
                </div>
              )}
              <div>
                <dt className="text-zw-grey-500">{t.warranty.expiresAt}</dt>
                <dd className={`font-semibold ${isWarrantyValid(w, turkeyDateKey()) ? "text-zw-red-600" : "text-zw-grey-500 line-through"}`}>
                  {formatDate(w.expiresAt)}
                </dd>
              </div>
            </dl>
            {(w.check === "rejected" || w.check === "invoice-requested") && (
              <p className="mt-3 text-sm text-zw-grey-700" data-kontrol-notu>
                {w.check === "rejected" ? t.warranty.rejectedNotice : t.warranty.requestedNoticeAccount}
                {w.checkNote && (
                  <>
                    {" "}
                    <b>{t.warranty.checkNote}:</b> {w.checkNote}
                  </>
                )}
                {w.check === "invoice-requested" && (
                  <>
                    {" "}
                    <Link href="/garanti/sorgulama" className="font-semibold text-zw-red-600 hover:underline">
                      {t.nav.warrantyCheck}
                    </Link>
                  </>
                )}
              </p>
            )}
            {w.invoiceFile && (
              <button
                type="button"
                data-fatura-ac
                onClick={() => openStoredFile(w.invoiceFile!.url)}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-zw-red-600 hover:underline"
              >
                <FileText size={15} />
                {t.warranty.openInvoice}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
