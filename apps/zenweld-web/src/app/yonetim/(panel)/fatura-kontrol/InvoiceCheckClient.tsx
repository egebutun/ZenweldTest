"use client";

import { useAuth } from "@zenweld/auth";
import { forceSellersOf, openRequestSerials, type ForceSeller } from "@zenweld/data";
import { useDatabase } from "@zenweld/store";
import { AdminPageHeader } from "@/components/admin/AdminShell";
import { InvoiceCheckBoard } from "@/components/warranty/InvoiceCheckBoard";
import { useRequestActions } from "@/lib/admin-requests";

/**
 * FATURA KONTROL (yonetim paneli; adim 2.3; KARARLAR K-133, K-142)
 *
 * Faturayla yapilmis garanti kayitlarinin kontrolu. Ayni ekrani teknik
 * servis panelinde merkez servis kullanir (components/warranty/
 * InvoiceCheckBoard.tsx). Demo modunda karar tarayiciya, veritabani
 * modunda sunucuya yazilir (/api/yonetim/talepler/fatura-karar).
 */
export function InvoiceCheckClient({ openSerials, forceSellers }: { openSerials?: string[]; forceSellers?: ForceSeller[] }) {
  const db = useDatabase();
  const { user } = useAuth();
  const actions = useRequestActions();
  const productName = (id: string) => db.products.find((p) => p.id === id)?.name ?? id;
  const by = `Yönetici · ${[user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Yönetici"}`;

  return (
    <>
      <AdminPageHeader
        title="Fatura Kontrol"
        description="Faturayla yapılan garanti kayıtları: fatura, müşterinin yazdıkları ve SAP satış kaydı yan yana; karar onay, ret ya da yeni fatura isteme."
      />
      <InvoiceCheckBoard
        warranties={db.warranties}
        serials={db.machineSerials}
        productName={productName}
        forceSellers={forceSellers ?? forceSellersOf(db.dealers)}
        busy={actions.pending}
        priority={openSerials ? new Set(openSerials) : openRequestSerials(db.serviceRequests)}
        decide={(w, decision, note) => actions.decideInvoice(w, decision, note, by)}
      />
    </>
  );
}
