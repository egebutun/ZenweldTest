"use client";

import { useState } from "react";
import {
  CHARGE_QUANTITY_MAX,
  COVERAGE_LABELS,
  chargeCustomerTotal,
  chargeServiceTotal,
  serviceCosts,
  type ChargeInput,
  type ServicePriceList,
  type ServiceRequest,
} from "@zenweld/data";
import { formatAmount, formatDateTime } from "@zenweld/utils";

/**
 * MALIYET LISTESINDEKI UCRETLER VE TOPLAM (teknik servis 5.1; KARARLAR
 * K-146, K-149, K-150, K-153)
 *
 * Iscilik islemi (Fiyat Listeleri'ndeki aktif islemlerden, adetle),
 * kurulum (modelin fiyati) ve yol (servis musterinin adresine gittiyse;
 * tek yon km yazilir, gidis-donus sayilir). Her satirda musteriye yansiyan
 * tutar ve servis hakedisi. Toplam garanti kararina gore: garantili iste
 * musteri odemez, Zenweld hakedisi oder; garanti disinda musteri oder.
 */

type Answer = { ok: true } | { ok: false; error: string };

export function ChargeList({
  request,
  prices,
  onAdd,
  onRemove,
  busy,
}: {
  request: ServiceRequest;
  /** Fiyat listeleri (ekleme icin; salt okunurken gerekmez) */
  prices?: ServicePriceList;
  /** Verilmezse liste salt okunur */
  onAdd?: (input: ChargeInput) => Promise<Answer>;
  onRemove?: (lineId: string) => Promise<Answer>;
  busy?: boolean;
}) {
  const lines = request.charges ?? [];
  const editable = Boolean(onAdd && prices);
  const operations = prices?.operations.filter((o) => o.active) ?? [];
  const installation = prices?.installations.find((p) => p.productId === request.productId);
  const hasInstallation = lines.some((l) => l.kind === "installation");
  const hasTravel = lines.some((l) => l.kind === "travel");
  const [operationId, setOperationId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [km, setKm] = useState("");
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const add = async (input: ChargeInput, done: string, reset?: () => void) => {
    if (!onAdd) return;
    setNotice(null);
    const answer = await onAdd(input);
    if (!answer.ok) return setNotice({ tone: "danger", text: answer.error });
    setNotice({ tone: "success", text: done });
    reset?.();
  };
  const remove = async (lineId: string) => {
    if (!onRemove) return;
    setNotice(null);
    const answer = await onRemove(lineId);
    if (!answer.ok) setNotice({ tone: "danger", text: answer.error });
  };
  const button = "rounded-md border border-zw-grey-300 bg-white px-3.5 py-2 text-sm font-semibold hover:bg-zw-grey-50 disabled:opacity-50";

  return (
    <div className="space-y-3" data-ucretler>
      {lines.length === 0 ? (
        <p className="text-sm text-zw-grey-600">İşçilik, kurulum ya da yol ücreti yok.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-left text-xs text-zw-grey-600">
              <tr>
                <th className="py-1.5 pr-3">Ücret</th>
                <th className="py-1.5 pr-3 text-right">Adet / km</th>
                <th className="py-1.5 pr-3 text-right">Müşteri tutarı</th>
                <th className="py-1.5 pr-3 text-right">Servis hakedişi</th>
                {editable && <th className="py-1.5" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-zw-grey-100">
              {lines.map((l) => (
                <tr key={l.id} data-ucret-satiri={l.name}>
                  <td className="py-2 pr-3">
                    <div className="font-semibold">{l.name}</div>
                    <div className="text-xs text-zw-grey-500">
                      {l.kind === "travel" ? `gidiş-dönüş ${l.quantity} km × ${formatAmount(l.customerUnit)}` : `birim ${formatAmount(l.customerUnit)} / ${formatAmount(l.serviceUnit)}`} · {l.actor} ·{" "}
                      {formatDateTime(l.at)}
                    </div>
                  </td>
                  <td className="py-2 pr-3 text-right">{l.kind === "travel" ? `${l.quantity} km` : l.quantity}</td>
                  <td className="py-2 pr-3 text-right">{formatAmount(chargeCustomerTotal(l))}</td>
                  <td className="py-2 pr-3 text-right">{formatAmount(chargeServiceTotal(l))}</td>
                  {editable && (
                    <td className="py-2 text-right">
                      <button type="button" disabled={busy} onClick={() => void remove(l.id)} className="text-xs font-semibold text-zw-red-600 hover:underline disabled:opacity-50">
                        Sil
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editable && (
        <div className="space-y-3 rounded-md border border-zw-grey-200 bg-zw-grey-50 p-3" data-ucret-ekle>
          <div className="flex flex-wrap items-end gap-2">
            <label className="block min-w-[220px] flex-1 text-sm font-semibold">
              İşçilik işlemi
              <select value={operationId} onChange={(e) => setOperationId(e.target.value)} className="mt-1 block h-11 w-full rounded-md border border-zw-grey-300 bg-white px-3">
                <option value="">İşlem seçin</option>
                {operations.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} · {formatAmount(o.customerPrice)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block w-24 text-sm font-semibold">
              Adet
              <input type="number" min={1} max={CHARGE_QUANTITY_MAX} value={quantity} onChange={(e) => setQuantity(e.target.value)} className="mt-1 block h-11 w-full rounded-md border border-zw-grey-300 px-3" />
            </label>
            <button
              type="button"
              disabled={busy}
              className={button}
              onClick={() =>
                void add({ kind: "operation", operationId, quantity: Number(quantity) }, `${operations.find((o) => o.id === operationId)?.name ?? "İşlem"} eklendi.`, () => {
                  setOperationId("");
                  setQuantity("1");
                })
              }
            >
              İşçilik ekle
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {installation ? (
              <button type="button" disabled={busy || hasInstallation} className={button} onClick={() => void add({ kind: "installation" }, "Kurulum ücreti eklendi.")}>
                Kurulum ücreti ekle ({formatAmount(installation.customerPrice)})
              </button>
            ) : (
              <span className="text-xs text-zw-grey-600">Bu modelin kurulum fiyatı girilmemiş.</span>
            )}
          </div>
          {!hasTravel && (
            <div className="flex flex-wrap items-end gap-2" data-yol-ucreti>
              <label className="block w-56 text-sm font-semibold">
                Müşteriye mesafe (tek yön, km)
                <input inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} className="mt-1 block h-11 w-full rounded-md border border-zw-grey-300 px-3" />
              </label>
              <button
                type="button"
                disabled={busy}
                className={button}
                onClick={() => void add({ kind: "travel", km: Number(km.replace(",", ".")) }, "Yol ücreti eklendi.", () => setKm(""))}
              >
                Yol ücreti ekle
              </button>
              <p className="w-full text-xs text-zw-grey-600">
                Yalnızca müşterinin adresine gittiyseniz ekleyin; km gidiş-dönüş sayılır (km ücreti {formatAmount(prices!.kmPrice)}). Google Haritalar bağlanınca mesafe
                kendiliğinden hesaplanacak.
              </p>
            </div>
          )}
        </div>
      )}
      {notice && (
        <p role={notice.tone === "danger" ? "alert" : "status"} className={`text-sm font-semibold ${notice.tone === "danger" ? "text-zw-red-600" : "text-zw-success-700"}`}>
          {notice.text}
        </p>
      )}
    </div>
  );
}

/** Maliyetin ozeti: parcalar, ucretler ve garanti kararina gore kimin ne odeyecegi. */
export function CostSummary({ request }: { request: ServiceRequest }) {
  const costs = serviceCosts(request);
  const coverage = request.work?.coverage;
  const row = (label: string, value: string, attr?: Record<string, string>) => (
    <div className="flex justify-between gap-4 py-1" {...attr}>
      <span className="text-zw-grey-700">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
  return (
    <div className="rounded-md border border-zw-grey-200 bg-white p-3 text-sm" data-maliyet-ozeti={coverage ?? "karar-yok"}>
      {row("Parçalar", formatAmount(costs.parts))}
      {row("İşçilik, kurulum ve yol (müşteri fiyatı)", formatAmount(costs.chargesCustomer))}
      {row("İşçilik, kurulum ve yol (servis hakedişi)", formatAmount(costs.chargesService))}
      <div className="mt-2 border-t border-zw-grey-200 pt-2">
        {coverage ? (
          <>
            <div className="mb-1 text-xs font-bold uppercase tracking-wide text-zw-grey-600">{COVERAGE_LABELS[coverage]} iş</div>
            {row("Müşteriden alınacak (KDV dahil)", formatAmount(costs.customerPays ?? 0), { "data-musteri-odeyecek": String(costs.customerPays ?? 0) })}
            {row("Zenweld'in servise ödeyeceği (hakediş)", formatAmount(costs.zenweldPays ?? 0), { "data-zenweld-odeyecek": String(costs.zenweldPays ?? 0) })}
            {coverage === "warranty" && <p className="mt-1 text-xs text-zw-grey-600">Garantili işte parça yerine konmaz; bedeli hakedişe eklenir.</p>}
          </>
        ) : (
          <p className="text-zw-grey-600">Garanti kararı verilmedi; kimin ödeyeceği iş kaydında seçilir.</p>
        )}
      </div>
    </div>
  );
}
