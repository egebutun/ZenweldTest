"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useServiceAuth } from "@zenweld/auth";
import { forceSellersOf, openRequestSerials, type ForceSeller } from "@zenweld/data";
import { decideInvoice, useDatabase } from "@zenweld/store";
import { InvoiceCheckBoard, type InvoiceDecide } from "@/components/warranty/InvoiceCheckBoard";
import { ServiceNotice } from "@/components/service/ui";
import { useT } from "@/lib/i18n-client";

/** Veri kaynagi veritabani mi (derlemede belirlenir; packages/store › database.ts ile ayni). */
const SERVER_DATA = process.env.NEXT_PUBLIC_DATA_SOURCE === "database";

/**
 * TEKNIK SERVIS › FATURA KONTROL (merkez servis; adim 2.3; KARARLAR K-133,
 * K-142). Yonetim panelindeki ekranin aynisi. Demo modunda karar
 * tarayiciya, veritabani modunda sunucuya yazilir
 * (/api/teknik-servis/fatura-kontrol); ardindan sayfanin verisi yenilenir.
 */
export function ServiceInvoiceCheck({ openSerials, forceSellers }: { openSerials?: string[]; forceSellers?: ForceSeller[] }) {
  const t = useT().servicePanel;
  const db = useDatabase();
  const { account } = useServiceAuth();
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  if (!account) return null;
  if (account.kind !== "center") return <ServiceNotice tone="info">{t.invoiceCheck.centerOnly}</ServiceNotice>;

  const by = `Merkez servis · ${account.contactName}`;
  const productName = (id: string) => db.products.find((p) => p.id === id)?.name ?? id;
  const decide: InvoiceDecide = async (w, decision, note) => {
    if (!SERVER_DATA) {
      const result = decideInvoice(w.id, decision, note, by);
      return typeof result === "string" ? { ok: false, error: result } : { ok: true };
    }
    setSending(true);
    try {
      const response = await fetch("/api/teknik-servis/fatura-kontrol", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: w.id, updatedAt: w.updatedAt ?? "", decision, note }),
      });
      const answer = (await response.json().catch(() => ({ ok: false, error: t.invoiceCheck.failed }))) as { ok: boolean; error?: string };
      if (!answer.ok) return { ok: false, error: answer.error ?? t.invoiceCheck.failed };
      startRefresh(() => router.refresh());
      return { ok: true };
    } catch {
      return { ok: false, error: t.invoiceCheck.failed };
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-4xl font-semibold leading-tight">{t.invoiceCheck.title}</h1>
        <p className="mt-2 max-w-3xl text-sv-steel">{t.invoiceCheck.intro}</p>
      </div>
      <InvoiceCheckBoard
        warranties={db.warranties}
        serials={db.machineSerials}
        productName={productName}
        forceSellers={forceSellers ?? forceSellersOf(db.dealers)}
        decide={decide}
        busy={sending || refreshing}
        priority={openSerials ? new Set(openSerials) : openRequestSerials(db.serviceRequests)}
      />
    </div>
  );
}
