"use client";

import { useState } from "react";
import { ShieldCheck, ShieldX } from "lucide-react";
import { isValidEmail, useAuth } from "@zenweld/auth";
import { findProductById, findWarranty, submitNewInvoice, useDatabase } from "@zenweld/store";
import {
  INVOICE_FILE,
  INVOICE_FILE_ERRORS,
  WARRANTY_CHECK_LABELS,
  isValidSellerTaxNumber,
  isWarrantyValid,
  type WarrantyRecord,
} from "@zenweld/data";
import { Alert, Badge, Button, FormErrorSummary, FormRow, Input, useFormErrors } from "@zenweld/ui";
import { accountRequest } from "@/lib/account-api";
import { useT } from "@/lib/i18n-client";
import { readInvoiceFile } from "@/lib/stored-file";
import { WARRANTY_CHECK_TONE } from "@/components/account/status-tone";
import { SerialHelp } from "./SerialField";
import { formatDate, localDateKey, optimizeImageFile } from "@zenweld/utils";

/**
 * GARANTI SORGULAMA
 *
 * Garanti sayfasinin iki secenekinden biri (/garanti/sorgulama). Secim
 * kartlari her iki adreste de gorunur; ziyaretci kayit ile sorgulama
 * arasinda kolayca gecer. Veritabani modunda sorgu sunucuya gider
 * (/api/formlar/garanti; Asama 5.3) ve yalnizca bu kartta gorunen bilgiler
 * doner.
 *
 * Fatura Kontrol (adim 2.3; KARARLAR K-142): kartta kontrol durumu durur;
 * reddedilen kaydin garantisi gecersizdir. Zenweld yeni fatura istediyse
 * notu gorunur ve musteri yeni faturayi buradan, kayittaki e-postasini
 * yazarak yukler (uyelik gerekmez).
 */

type WarrantyResult = Pick<
  WarrantyRecord,
  "serialNumber" | "productId" | "ownerName" | "registeredAt" | "expiresAt" | "extended" | "check" | "checkNote"
>;
export function WarrantyCheck({ onRegister }: { onRegister: () => void }) {
  const t = useT();
  const db = useDatabase();
  const { api } = useAuth();
  const [serial, setSerial] = useState("");
  const [result, setResult] = useState<WarrantyResult | null | undefined>(undefined);
  // Seri numarasi zorunlu; sunucuya ulasilamazsa ozette yazar.
  const v = useFormErrors({ serial: !serial.trim() && t.form.required });
  // Yeni fatura gonderilince kayit "Kontrol bekliyor" olur, form kapanir; mesaj burada kalir.
  const [invoiceSent, setInvoiceSent] = useState(false);

  const product = result ? findProductById(result.productId, db) : undefined;
  // Bitis gunu dahil gecerli; faturasi reddedilen kayit gecersiz (panelle ayni kural).
  const expired = result ? result.expiresAt < localDateKey() : false;
  const valid = result ? isWarrantyValid(result, localDateKey()) : false;

  return (
    <div className="max-w-xl">
      <form
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          if (!v.check()) return;
          setInvoiceSent(false);
          if (api === null) return setResult(findWarranty(serial, db) ?? null);
          const answer = await accountRequest<{ warranty: WarrantyResult | null }>(
            "/api/formlar",
            `garanti?seri=${encodeURIComponent(serial)}`,
          );
          if (answer.ok) setResult(answer.warranty);
          else v.fail(answer.error);
        }}
        className="space-y-4"
      >
        <FormErrorSummary form={v} text={t.form.summary} />
        <FormRow
          error={v.errors.serial}
          label={t.warranty.serialNumber}
          required
          hint={t.warranty.serialNumberHint}
        >
          <Input
            required
            autoCapitalize="characters"
            spellCheck={false}
            value={serial}
            onChange={(e) => setSerial(e.target.value)}
            placeholder={t.warranty.serialPlaceholder}
          />
        </FormRow>
        <SerialHelp />
        <Button type="submit" size="lg" className="w-full sm:w-auto">
          {t.warranty.check}
        </Button>
      </form>

      {result === null && (
        <div className="mt-6">
          <Alert tone="warning">
            <span className="flex items-center gap-2">
              <ShieldX size={18} />
              {t.warranty.notFound}
            </span>
          </Alert>
          {/* Kaydi olmayan ziyaretci ayni sayfadan kayit adimina gecer. */}
          <button
            type="button"
            onClick={onRegister}
            className="mt-3 text-sm font-semibold text-zw-red-600 hover:underline"
          >
            {t.explore.registerWarranty} →
          </button>
        </div>
      )}

      {result && (
        <div className="mt-6 rounded-zw border border-zw-grey-200 p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck size={22} className="text-zw-success-600" />
            <h2 className="font-display text-xl font-bold uppercase">{t.warranty.found}</h2>
            {result.extended && <Badge tone="green">{t.warranty.extended}</Badge>}
            {result.check === "rejected" ? <Badge tone="red">{t.warranty.invalid}</Badge> : expired && <Badge tone="outline">Süresi Doldu</Badge>}
          </div>

          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-zw-grey-500">{t.warranty.product}</dt>
              <dd className="font-semibold">{product?.name ?? result.productId}</dd>
            </div>
            <div>
              <dt className="text-zw-grey-500">{t.warranty.serialNumber}</dt>
              <dd className="font-semibold">{result.serialNumber}</dd>
            </div>
            <div>
              <dt className="text-zw-grey-500">{t.warranty.owner}</dt>
              <dd className="font-semibold">{result.ownerName}</dd>
            </div>
            <div>
              <dt className="text-zw-grey-500">{t.warranty.registeredAt}</dt>
              <dd className="font-semibold">{formatDate(result.registeredAt)}</dd>
            </div>
            <div>
              <dt className="text-zw-grey-500">{t.warranty.expiresAt}</dt>
              <dd className={`font-semibold ${valid ? "text-zw-success-700" : "text-zw-grey-500"}`}>
                {formatDate(result.expiresAt)}
              </dd>
            </div>
            {result.check && (
              <div data-kontrol-durumu={result.check}>
                <dt className="text-zw-grey-500">{t.warranty.checkStatus}</dt>
                <dd>
                  <Badge tone={WARRANTY_CHECK_TONE[result.check]}>{WARRANTY_CHECK_LABELS[result.check]}</Badge>
                </dd>
              </div>
            )}
          </dl>

          {invoiceSent && (
            <div className="mt-4" data-yeni-fatura-sonuc>
              <Alert tone="success">{t.warranty.newInvoiceSent}</Alert>
            </div>
          )}
          {result.check === "pending" && !invoiceSent && <p className="mt-4 text-sm text-zw-grey-600">{t.warranty.pendingNotice}</p>}
          {(result.check === "rejected" || result.check === "invoice-requested") && (
            <div className="mt-4">
              <Alert tone={result.check === "rejected" ? "danger" : "warning"}>
                {result.check === "rejected" ? t.warranty.rejectedNotice : t.warranty.requestedNotice}
                {result.checkNote && (
                  <span className="mt-1 block" data-kontrol-notu>
                    <b>{t.warranty.checkNote}:</b> {result.checkNote}
                  </span>
                )}
              </Alert>
            </div>
          )}
          {result.check === "invoice-requested" && (
            <NewInvoiceForm
              serialNumber={result.serialNumber}
              server={api !== null}
              onSent={(next) => {
                setResult({ ...result, ...next });
                setInvoiceSent(true);
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Yeni fatura (Fatura Kontrol istedi): kayittaki e-posta, fatura no, tarih,
 * satici VKN ve dosya. Gonderilince kayit yeniden "Kontrol bekliyor" olur.
 */
function NewInvoiceForm({
  serialNumber,
  server,
  onSent,
}: {
  serialNumber: string;
  server: boolean;
  onSent: (next: Pick<WarrantyRecord, "check" | "checkNote" | "expiresAt">) => void;
}) {
  const t = useT();
  const [form, setForm] = useState({ email: "", invoiceNo: "", invoiceDate: "", sellerTaxNumber: "" });
  const [file, setFile] = useState<{ dataUrl: string; name: string; size: number } | null>(null);
  // Secilen dosya uygun degilse (tur, boyut) hemen dosya alaninin altinda yazar.
  const [fileError, setFileError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const max = server ? INVOICE_FILE.maxBytes : INVOICE_FILE.demoMaxBytes;
  // Fatura alanlarinin kurali (checkInvoiceFields) burada alan alan gosterilir.
  const today = localDateKey();
  const v = useFormErrors({
    email: !form.email.trim() ? t.form.required : !isValidEmail(form.email.trim()) && t.form.invalidEmail,
    invoiceNo: !form.invoiceNo.trim() && t.warranty.invoiceNoRequired,
    invoiceDate: !form.invoiceDate ? t.warranty.invoiceDateInvalid : form.invoiceDate > today && t.warranty.invoiceDateFuture,
    sellerTaxNumber: !form.sellerTaxNumber ? t.form.required : !isValidSellerTaxNumber(form.sellerTaxNumber) && t.warranty.invalidSellerTaxNumber,
    file: !file && t.warranty.invoiceFileRequired,
  });

  const pick = async (picked: File | undefined) => {
    setFileError(null);
    if (!picked) return setFile(null);
    if (!picked.type.startsWith("image/") && picked.type !== "application/pdf") return setFileError(INVOICE_FILE_ERRORS.type);
    const read = await readInvoiceFile(picked, (f) => optimizeImageFile(f));
    if (read.size > max) return setFileError(server ? INVOICE_FILE_ERRORS.size : INVOICE_FILE_ERRORS.demoSize);
    setFile({ dataUrl: read.dataUrl, name: picked.name, size: read.size });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!v.check()) return;
    if (server) {
      setSending(true);
      const answer = await accountRequest<{ check: WarrantyRecord["check"]; expiresAt: string }>("/api/formlar", "garanti-fatura", {
        ...form,
        serialNumber,
        invoiceFile: file ? { dataUrl: file.dataUrl, name: file.name } : undefined,
      });
      setSending(false);
      if (!answer.ok) return v.fail(answer.error);
      return onSent({ check: answer.check, checkNote: undefined, expiresAt: answer.expiresAt });
    }
    const saved = submitNewInvoice({ ...form, serialNumber, hasInvoiceFile: Boolean(file) }, file ? { url: file.dataUrl, name: file.name, size: file.size } : undefined);
    if (saved === null) return v.fail(t.common.storageFull);
    if (saved === "notFound") return v.fail(t.warranty.newInvoiceNotFound);
    if (typeof saved === "string") return v.fail(t.warranty[saved]);
    onSent({ check: saved.check, checkNote: undefined, expiresAt: saved.expiresAt });
  };

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="mt-5 space-y-3 border-t border-zw-grey-200 pt-4" data-yeni-fatura>
      <h3 className="font-display text-lg font-bold">{t.warranty.newInvoiceTitle}</h3>
      <p className="text-sm text-zw-grey-600">{t.warranty.newInvoiceIntro}</p>
      <FormErrorSummary form={v} text={t.form.summary} />
      <FormRow label={t.warranty.newInvoiceEmail} required error={v.errors.email}>
        <Input type="email" required autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
      </FormRow>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormRow label={t.warranty.invoiceNo} required error={v.errors.invoiceNo}>
          <Input required maxLength={40} value={form.invoiceNo} onChange={(e) => set("invoiceNo", e.target.value)} />
        </FormRow>
        <FormRow label={t.warranty.invoiceDate} required error={v.errors.invoiceDate}>
          <Input type="date" required max={localDateKey()} value={form.invoiceDate} onChange={(e) => set("invoiceDate", e.target.value)} />
        </FormRow>
      </div>
      <FormRow label={t.warranty.sellerTaxNumber} required hint={t.warranty.sellerTaxNumberHint} error={v.errors.sellerTaxNumber}>
        <Input
          required
          inputMode="numeric"
          maxLength={11}
          value={form.sellerTaxNumber}
          onChange={(e) => set("sellerTaxNumber", e.target.value.replace(/\D/g, ""))}
        />
      </FormRow>
      <FormRow
        label={t.warranty.invoiceFile}
        required
        hint={t.warranty.invoiceFileHint.replace("{max}", String(max / (1024 * 1024)))}
        error={fileError ?? v.errors.file}
      >
        <Input type="file" accept="image/*,application/pdf" onChange={(e) => void pick(e.target.files?.[0])} />
      </FormRow>
      {file && <p className="text-xs text-zw-grey-600">{t.warranty.invoiceFileChosen.replace("{name}", file.name)}</p>}
      <Button type="submit" disabled={sending}>
        {t.warranty.newInvoiceSubmit}
      </Button>
    </form>
  );
}
