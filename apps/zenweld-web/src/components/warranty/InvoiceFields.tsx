"use client";

import { useState } from "react";
import { INVOICE_FILE, INVOICE_FILE_ERRORS, INVOICE_NO_MAX, turkeyDateKey } from "@zenweld/data";
import { FormRow, Input } from "@zenweld/ui";
import { fill } from "@zenweld/utils";
import { optimizeImageFile } from "@zenweld/utils/images";
import { useT } from "@/lib/i18n-client";
import { readInvoiceFile } from "@/lib/stored-file";

/**
 * FATURA ALANLARI
 *
 * Garanti kaydi (/garanti/kayit) ve sorgulamadaki yeni fatura formu ayni
 * fatura bilgilerini ister: fatura no, fatura tarihi (bugunden ileri
 * olamaz), satici vergi/TC kimlik no (yalnizca rakam) ve fatura dosyasi
 * (gorsel ya da PDF; veritabani modunda daha buyuk sinir).
 */

type InvoiceKey = "invoiceNo" | "invoiceDate" | "sellerTaxNumber";

interface ChosenInvoice {
  dataUrl: string;
  name: string;
  size: number;
}

/** Secilen fatura dosyasi: tur ve boyut denetlenir; hata onError'a gider. */
export function useInvoiceFile(server: boolean, onError: (message: string | null) => void) {
  const [file, setFile] = useState<ChosenInvoice | null>(null);
  const maxBytes = server ? INVOICE_FILE.maxBytes : INVOICE_FILE.demoMaxBytes;

  const pick = async (picked: File | undefined) => {
    onError(null);
    if (!picked) return setFile(null);
    if (!picked.type.startsWith("image/") && picked.type !== "application/pdf") return onError(INVOICE_FILE_ERRORS.type);
    const read = await readInvoiceFile(picked, (f) => optimizeImageFile(f));
    if (read.size > maxBytes) return onError(server ? INVOICE_FILE_ERRORS.size : INVOICE_FILE_ERRORS.demoSize);
    setFile({ dataUrl: read.dataUrl, name: picked.name, size: read.size });
  };

  return { file, pick, maxBytes };
}

export function InvoiceFields({
  values,
  set,
  invoice,
  dense = false,
}: {
  values: Record<InvoiceKey, string>;
  set: (key: InvoiceKey, value: string) => void;
  invoice: ReturnType<typeof useInvoiceFile>;
  /** Sik formda alanlar arasi bosluk daha az. */
  dense?: boolean;
}) {
  const t = useT();
  return (
    <>
      <div className={`grid sm:grid-cols-2 ${dense ? "gap-3" : "gap-4"}`}>
        <FormRow label={t.warranty.invoiceNo} required>
          <Input required maxLength={INVOICE_NO_MAX} value={values.invoiceNo} onChange={(e) => set("invoiceNo", e.target.value)} />
        </FormRow>
        <FormRow label={t.warranty.invoiceDate} required>
          <Input type="date" required max={turkeyDateKey()} value={values.invoiceDate} onChange={(e) => set("invoiceDate", e.target.value)} />
        </FormRow>
      </div>
      <FormRow label={t.warranty.sellerTaxNumber} required hint={t.warranty.sellerTaxNumberHint}>
        <Input
          required
          inputMode="numeric"
          maxLength={11}
          value={values.sellerTaxNumber}
          onChange={(e) => set("sellerTaxNumber", e.target.value.replace(/\D/g, ""))}
        />
      </FormRow>
      <FormRow label={t.warranty.invoiceFile} required hint={fill(t.warranty.invoiceFileHint, { max: invoice.maxBytes / (1024 * 1024) })}>
        <Input type="file" accept="image/*,application/pdf" onChange={(e) => void invoice.pick(e.target.files?.[0])} />
      </FormRow>
      {invoice.file && <p className="text-xs text-zw-grey-600">{fill(t.warranty.invoiceFileChosen, { name: invoice.file.name })}</p>}
    </>
  );
}
