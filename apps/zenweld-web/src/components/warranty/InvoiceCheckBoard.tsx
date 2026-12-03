"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ExternalLink } from "lucide-react";
import {
  INVOICE_CHECK_FILTERS,
  INVOICE_DECISIONS,
  INVOICE_NOTE_MAX,
  WARRANTY_CHECK_LABELS,
  invoiceCheckList,
  invoiceWarnings,
  normalizeSerial,
  warrantyCheckOf,
  type ForceSeller,
  type InvoiceCheckFilter,
  type InvoiceDecision,
  type MachineSerial,
  type WarrantyInvoiceFile,
  type WarrantyRecord,
} from "@zenweld/data";
import { Alert, Badge, Button, Textarea } from "@zenweld/ui";
import { formatDate, formatDateTime } from "@zenweld/utils";
import { dataUrlBlob, openStoredFile } from "@/lib/stored-file";
import { CHECK_TONE } from "./check-tone";

/**
 * FATURA KONTROL EKRANI (adim 2.3; KARARLAR K-133, K-142)
 *
 * Yonetim paneli (Teknik Servis › Fatura Kontrol) ve teknik servis panelinde
 * merkez servis ayni ekrani kullanir; karar verme yolu (decide) disaridan
 * gelir. Liste: faturayla yapilmis garanti kayitlari, varsayilan "Kontrol
 * bekleyenler" (en eski kayit once). Kayit acilinca bir yanda fatura, obur
 * yanda musterinin yazdiklari, SAP satis kaydi ve sistemin uyarilari durur;
 * altta karar: Onayla, Yeni fatura iste, Reddet (son ikisinde not zorunlu,
 * musteri notu gorur). Kurallar: packages/data › invoice-check.ts.
 */

export type InvoiceDecide = (w: WarrantyRecord, decision: InvoiceDecision, note: string) => Promise<{ ok: true } | { ok: false; error: string }>;

interface BoardProps {
  warranties: WarrantyRecord[];
  serials: MachineSerial[];
  productName: (id: string) => string;
  /** Force bayileri (ad, VKN): faturadaki satici Force bayisi mi (K-166) */
  forceSellers: readonly ForceSeller[];
  decide: InvoiceDecide;
  /** Istek surerken dugmeler kapali */
  busy?: boolean;
  /** Acik servis talebi olan makineler: bekleyenlerde once (K-143) */
  priority?: ReadonlySet<string>;
}

const FILTERS = Object.keys(INVOICE_CHECK_FILTERS) as InvoiceCheckFilter[];

export function InvoiceCheckBoard({ warranties, serials, productName, forceSellers, decide, busy, priority }: BoardProps) {
  const [filter, setFilter] = useState<InvoiceCheckFilter>("pending");
  const [openId, setOpenId] = useState<string | null>(null);
  const serialOf = (w: WarrantyRecord) => serials.find((m) => normalizeSerial(m.serialNumber) === normalizeSerial(w.serialNumber));
  const warningsOf = (w: WarrantyRecord) => invoiceWarnings(w, { serial: serialOf(w), warranties, productName });
  const rows = invoiceCheckList(warranties, filter, priority);
  const open = openId ? warranties.find((w) => w.id === openId) : undefined;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Fatura Kontrol süzgeci">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={`rounded-[3px] border px-3 py-1.5 text-sm font-semibold ${
              filter === f ? "border-zw-ink bg-zw-ink text-white" : "border-zw-grey-300 bg-white text-zw-grey-700 hover:border-zw-ink"
            }`}
          >
            {INVOICE_CHECK_FILTERS[f]} ({invoiceCheckList(warranties, f).length})
          </button>
        ))}
      </div>

      {open && (
        <InvoiceCheckDetail
          key={open.id}
          w={open}
          serial={serialOf(open)}
          productName={productName}
          forceSeller={forceSellers.find((f) => f.taxNumber === open.sellerTaxNumber?.trim())}
          warnings={warningsOf(open)}
          decide={decide}
          busy={busy}
          onClose={() => setOpenId(null)}
        />
      )}

      <div className="overflow-x-auto rounded-[4px] border border-zw-grey-200 bg-white">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="bg-zw-grey-50 text-left text-xs uppercase tracking-wide text-zw-grey-600">
            <tr>
              <th className="px-4 py-3">Ürün / Seri No</th>
              <th className="px-4 py-3">Müşteri</th>
              <th className="px-4 py-3">Fatura</th>
              <th className="px-4 py-3">Uyarı</th>
              <th className="px-4 py-3">Durum</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zw-grey-100">
            {rows.map((w) => {
              const warnings = warningsOf(w);
              const state = warrantyCheckOf(w);
              return (
                <tr key={w.id} data-fatura-kayit={w.serialNumber} className={w.id === openId ? "bg-amber-50/50" : undefined}>
                  <td className="px-4 py-2.5">
                    <div className="font-semibold">{productName(w.productId)}</div>
                    <div className="font-mono text-xs text-zw-grey-500">{w.serialNumber}</div>
                    {priority?.has(normalizeSerial(w.serialNumber)) && (
                      <div className="mt-1" data-servis-talebi-var>
                        <Badge tone="red">Servis talebi var</Badge>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="font-semibold">{w.ownerName}</div>
                    <div className="text-xs text-zw-grey-500">Kayıt: {formatDate(w.registeredAt)}</div>
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    <div>
                      {w.invoiceNo} · {w.purchaseDate ? formatDate(w.purchaseDate) : "—"}
                    </div>
                    <div className="font-mono text-zw-grey-500">VKN {w.sellerTaxNumber}</div>
                  </td>
                  <td className="px-4 py-2.5">
                    {warnings.length ? (
                      <Badge tone="amber">
                        <AlertTriangle size={12} /> {warnings.length}
                      </Badge>
                    ) : (
                      <span className="text-xs text-zw-grey-400">Yok</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge tone={CHECK_TONE[state]}>{WARRANTY_CHECK_LABELS[state]}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Button size="sm" variant="outline" onClick={() => setOpenId(w.id)}>
                      İncele
                    </Button>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-zw-grey-500">
                  {filter === "pending" ? "Kontrol bekleyen fatura yok." : "Bu süzgece uyan kayıt yok."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Facts({ title, rows }: { title: string; rows: [string, React.ReactNode][] }) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-zw-grey-600">{title}</h3>
      <dl className="grid grid-cols-[minmax(110px,auto)_1fr] gap-x-4 gap-y-1.5 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-zw-grey-500">{label}</dt>
            <dd className="font-semibold">{value || "—"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function InvoiceCheckDetail({
  w,
  serial,
  productName,
  forceSeller,
  warnings,
  decide,
  busy,
  onClose,
}: {
  w: WarrantyRecord;
  serial?: MachineSerial;
  productName: (id: string) => string;
  /** Faturadaki VKN'nin ait oldugu Force bayisi; yoksa Force bayisi degil */
  forceSeller?: ForceSeller;
  warnings: ReturnType<typeof invoiceWarnings>;
  decide: InvoiceDecide;
  busy?: boolean;
  onClose: () => void;
}) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const state = warrantyCheckOf(w);

  const send = async (decision: InvoiceDecision) => {
    setError(null);
    setDone(null);
    const answer = await decide(w, decision, note);
    if (!answer.ok) return setError(answer.error);
    setDone(`Karar kaydedildi: ${WARRANTY_CHECK_LABELS[INVOICE_DECISIONS[decision].check]}.`);
    setNote("");
  };

  return (
    <div className="rounded-[4px] border border-zw-grey-300 bg-white p-4 sm:p-5" data-fatura-detay={w.serialNumber}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-xl font-bold">
            {productName(w.productId)} · <span className="font-mono text-base">{w.serialNumber}</span>
          </h2>
          <Badge tone={CHECK_TONE[state]}>{WARRANTY_CHECK_LABELS[state]}</Badge>
        </div>
        <Button size="sm" variant="ghost" onClick={onClose}>
          Kapat
        </Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <InvoicePreview file={w.invoiceFile} />

        <div className="space-y-5">
          <Facts
            title="Müşterinin yazdıkları"
            rows={[
              ["Ad Soyad", w.ownerName],
              ["E-posta", w.email],
              ["Telefon", w.phone],
              ["Adres", `${w.address}, ${w.postalCode} ${w.city}`],
              ["Model", productName(w.productId)],
              ["Fatura No", w.invoiceNo],
              ["Fatura Tarihi", w.purchaseDate && formatDate(w.purchaseDate)],
              ["Satıcı VKN", <span key="vkn" className="font-mono">{w.sellerTaxNumber}</span>],
              // Faturadaki VKN bir Force bayisinin mi (Force serisinde +1 yil; K-166)
              ["Satıcı", <span key="satici" data-force-satici={forceSeller ? "force" : "diger"}>{forceSeller ? `Force bayisi: ${forceSeller.name}` : "Force bayisi değil"}</span>],
              ["Kayıt", formatDateTime(w.registeredAt)],
              ["Garanti", `${w.startsAt ? formatDate(w.startsAt) : formatDate(w.registeredAt)} – ${formatDate(w.expiresAt)}${w.extended ? " (+12 ay)" : ""}`],
            ]}
          />

          {serial ? (
            <Facts
              title="SAP satış kaydı"
              rows={[
                ["Model", serial.productId ? productName(serial.productId) : `${serial.itemName ?? serial.sapItemCode} (sitede eşleşmiyor)`],
                ["Zenweld'den çıkış", serial.soldAt && formatDate(serial.soldAt)],
                ["Alıcı", `${serial.buyerName ?? "—"} (${serial.buyerKind === "dealer" ? "bayi" : "son kullanıcı"})`],
                ["Alıcı VKN", <span key="vkn" className="font-mono">{serial.buyerTaxNumber ?? "—"}</span>],
                ["SAP belge no", serial.sapDocNo],
                ...(serial.orderCode ? ([["Site siparişi", serial.orderCode]] as [string, string][]) : []),
              ]}
            />
          ) : (
            <section>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-zw-grey-600">SAP satış kaydı</h3>
              <p className="text-sm text-zw-grey-600">Bu seri numarası satış kayıtlarında yok.</p>
            </section>
          )}

          <section data-uyarilar>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-zw-grey-600">Sistemin uyarıları</h3>
            {warnings.length ? (
              <ul className="space-y-1.5">
                {warnings.map((x) => (
                  <li key={x.code} data-uyari={x.code} className="flex gap-2 rounded-[3px] bg-amber-50 px-3 py-2 text-sm text-amber-800">
                    <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                    {x.text}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-zw-grey-600">Uyarı yok.</p>
            )}
          </section>
        </div>
      </div>

      <section className="mt-5 border-t border-zw-grey-200 pt-4">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-zw-grey-600">Karar</h3>
        {w.checkedBy && (
          <p className="mb-2 text-sm text-zw-grey-600" data-son-karar>
            Son karar: <b>{WARRANTY_CHECK_LABELS[state]}</b> · {w.checkedBy}
            {w.checkedAt ? ` · ${formatDateTime(w.checkedAt)}` : ""}
            {w.checkNote ? ` — “${w.checkNote}”` : ""}
          </p>
        )}
        <label className="mb-1 block text-sm font-semibold" htmlFor={`karar-notu-${w.id}`}>
          Not (ret nedeni ya da müşteriden istenen; müşteri görür)
        </label>
        <Textarea id={`karar-notu-${w.id}`} rows={3} maxLength={INVOICE_NOTE_MAX} value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={() => void send("approve")} disabled={busy}>
            {INVOICE_DECISIONS.approve.label}
          </Button>
          <Button variant="outline" onClick={() => void send("request")} disabled={busy}>
            {INVOICE_DECISIONS.request.label}
          </Button>
          <Button variant="danger" onClick={() => void send("reject")} disabled={busy}>
            {INVOICE_DECISIONS.reject.label}
          </Button>
        </div>
        {error && (
          <div className="mt-3">
            <Alert tone="danger">{error}</Alert>
          </div>
        )}
        {done && (
          <div className="mt-3">
            <Alert tone="success">{done}</Alert>
          </div>
        )}
      </section>
    </div>
  );
}

/**
 * Faturanin kendisi: PDF ya da fotograf cercevede gorunur. Demo modunda
 * dosya kaydin icindedir (data:), tarayici icinde bir dosyaya (blob)
 * cevrilir; veritabani modunda yetki denetleyen uctur.
 */
function InvoicePreview({ file }: { file?: WarrantyInvoiceFile }) {
  const [address, setAddress] = useState<string | null>(null);
  useEffect(() => {
    if (!file) return setAddress(null);
    if (!file.url.startsWith("data:")) return setAddress(file.url);
    const local = URL.createObjectURL(dataUrlBlob(file.url));
    setAddress(local);
    return () => URL.revokeObjectURL(local);
  }, [file]);

  if (!file) {
    return <div className="flex min-h-64 items-center justify-center rounded-[3px] bg-zw-grey-50 text-sm text-zw-grey-500">Fatura dosyası yok.</div>;
  }
  return (
    <div className="space-y-2">
      {address && <iframe src={address} title="Fatura" className="h-[560px] w-full rounded-[3px] border border-zw-grey-200 bg-zw-grey-50" />}
      <button
        type="button"
        onClick={() => openStoredFile(file.url)}
        className="inline-flex items-center gap-1 text-sm font-semibold text-zw-red-600 hover:underline"
      >
        <ExternalLink size={14} />
        Faturayı yeni sekmede aç
      </button>
    </div>
  );
}
