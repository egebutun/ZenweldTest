"use client";

import { useState } from "react";
import {
  PART_CHANGE_REASONS,
  PART_CHANGE_REASON_LABELS,
  PART_QUANTITY_MAX,
  PART_REASON_WARRANTY,
  REASON_WARRANTY_LABELS,
  lineTotal,
  partsForProduct,
  partsTotal,
  schematicsForService,
  type PartChangeReason,
  type PartInput,
  type Schematic,
  type ServiceRequest,
  type SparePart,
} from "@zenweld/data";
import { formatAmount, formatDateTime } from "@zenweld/utils";
import { SchematicView } from "./Schematic";

/**
 * MALIYET LISTESI VE PARCA DEGISIM KAYDI (KARARLAR K-140, K-141, K-147)
 *
 * Servisin degistirdigi parcalar: parca, degisim nedeni ve aciklama, adet,
 * birim fiyat (eklendigi anki fiyat, KDV dahil), tutar ve toplam. Servis
 * ustlendigi talebe parcayi makinenin patlak semasindan (numaraya tiklayip)
 * ya da modelin parca listesinden secer; degisim nedeni sabit listeden
 * zorunludur. Yonetim panelinde liste salt okunur gosterilir.
 */

type Answer = { ok: true } | { ok: false; error: string };

export function CostList({
  request,
  spareParts,
  schematics,
  onAdd,
  onRemove,
  busy,
}: {
  request: ServiceRequest;
  spareParts: readonly SparePart[];
  schematics: readonly Schematic[];
  /** Verilmezse liste salt okunur */
  onAdd?: (input: PartInput) => Promise<Answer>;
  onRemove?: (lineId: string) => Promise<Answer>;
  busy?: boolean;
}) {
  const lines = request.parts ?? [];
  const editable = Boolean(onAdd);
  const modelParts = partsForProduct(request.productId, spareParts);
  const modelSchematics = schematicsForService(request.productId, schematics);
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState(0);
  // Gosterilen sayfa; modelin semasi yoksa undefined.
  const shownSheet = modelSchematics[Math.min(sheet, modelSchematics.length - 1)];
  const [picked, setPicked] = useState<{ part: SparePart; number?: number } | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [reason, setReason] = useState<PartChangeReason | "">("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const reset = () => {
    setPicked(null);
    setQuantity("1");
    setReason("");
    setNote("");
  };
  const add = async () => {
    if (!picked || !onAdd) return;
    setError(null);
    setDone(null);
    const answer = await onAdd({ partId: picked.part.id, quantity: Number(quantity), reason, note });
    if (!answer.ok) return setError(answer.error);
    setDone(`${picked.part.name} maliyet listesine eklendi.`);
    reset();
  };
  const remove = async (lineId: string) => {
    if (!onRemove) return;
    setError(null);
    setDone(null);
    const answer = await onRemove(lineId);
    if (!answer.ok) setError(answer.error);
  };

  return (
    <div className="space-y-3" data-maliyet-listesi>
      {lines.length === 0 ? (
        <p className="text-sm text-zw-grey-600">Maliyet listesinde parça yok.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-left text-xs text-zw-grey-600">
              <tr>
                <th className="py-1.5 pr-3">Parça</th>
                <th className="py-1.5 pr-3">Değişim nedeni</th>
                <th className="py-1.5 pr-3 text-right">Adet</th>
                <th className="py-1.5 pr-3 text-right">Birim fiyat</th>
                <th className="py-1.5 pr-3 text-right">Tutar</th>
                {editable && <th className="py-1.5" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-zw-grey-100">
              {lines.map((l) => (
                <tr key={l.id} data-maliyet-satiri={l.code}>
                  <td className="py-2 pr-3">
                    <div className="font-semibold">{l.name}</div>
                    <div className="text-xs text-zw-grey-500">
                      {l.code} · {l.actor} · {formatDateTime(l.at)}
                    </div>
                  </td>
                  <td className="py-2 pr-3">
                    {PART_CHANGE_REASON_LABELS[l.reason]}
                    <div className="text-xs font-semibold text-zw-grey-600" data-garanti-etkisi={PART_REASON_WARRANTY[l.reason]}>
                      {REASON_WARRANTY_LABELS[PART_REASON_WARRANTY[l.reason]]}
                    </div>
                    {l.note && <div className="text-xs text-zw-grey-600">{l.note}</div>}
                  </td>
                  <td className="py-2 pr-3 text-right">{l.quantity}</td>
                  <td className="py-2 pr-3 text-right">{formatAmount(l.unitPrice)}</td>
                  <td className="py-2 pr-3 text-right font-semibold">{formatAmount(lineTotal(l))}</td>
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
            <tfoot>
              <tr>
                <td colSpan={4} className="pt-2 text-right font-semibold">
                  Toplam (KDV dahil)
                </td>
                <td className="pt-2 pr-3 text-right font-bold" data-maliyet-toplam>
                  {formatAmount(partsTotal(lines))}
                </td>
                {editable && <td />}
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {editable && !open && (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setDone(null);
          }}
          className="rounded-md border border-zw-grey-300 bg-white px-3.5 py-2 text-sm font-semibold hover:bg-zw-grey-50"
        >
          Şemadan parça ekle
        </button>
      )}

      {editable && open && (
        <div className="space-y-3 rounded-md border border-zw-grey-200 bg-zw-grey-50 p-3" data-parca-secimi>
          {!shownSheet ? (
            <p className="text-sm text-zw-grey-600">Bu modelin patlak şeması yok; parçayı aşağıdaki listeden seçin.</p>
          ) : (
            <>
              {modelSchematics.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {modelSchematics.map((s, i) => (
                    <button key={s.id} type="button" onClick={() => setSheet(i)} className={`rounded-md border px-3 py-1.5 text-xs font-semibold ${i === sheet ? "border-zw-ink bg-zw-ink text-white" : "border-zw-grey-300 bg-white"}`}>
                      {s.title}
                    </button>
                  ))}
                </div>
              )}
              <p className="text-xs text-zw-grey-600">Parçanın numarasının üzerine gelin (telefonda dokunun); seçmek için tıklayın.</p>
              <SchematicView
                schematic={shownSheet}
                parts={spareParts}
                selected={picked?.number}
                onSelect={(part, number) => {
                  setPicked({ part, number });
                  setError(null);
                }}
              />
            </>
          )}

          <label className="block text-sm font-semibold">
            Ya da listeden seçin
            <select
              className="mt-1 block h-11 w-full rounded-md border border-zw-grey-300 bg-white px-3"
              value={picked?.part.id ?? ""}
              onChange={(e) => {
                const part = modelParts.find((p) => p.id === e.target.value);
                setPicked(part ? { part } : null);
              }}
            >
              <option value="">Parça seçin</option>
              {modelParts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.name} · {formatAmount(p.price)}
                </option>
              ))}
            </select>
          </label>

          {picked && (
            <div className="space-y-3 rounded-md border border-zw-grey-200 bg-white p-3" data-secilen-parca={picked.part.code}>
              <p className="text-sm">
                Seçilen parça: <b>{picked.number ? `${picked.number} · ` : ""}{picked.part.name}</b> · {picked.part.code} · {formatAmount(picked.part.price)} (KDV dahil)
              </p>
              <div className="grid gap-3 sm:grid-cols-[100px_1fr]">
                <label className="block text-sm font-semibold">
                  Adet
                  <input type="number" min={1} max={PART_QUANTITY_MAX} value={quantity} onChange={(e) => setQuantity(e.target.value)} className="mt-1 block h-11 w-full rounded-md border border-zw-grey-300 px-3" />
                </label>
                <label className="block text-sm font-semibold">
                  Değişim nedeni
                  <select value={reason} onChange={(e) => setReason(e.target.value as PartChangeReason | "")} className="mt-1 block h-11 w-full rounded-md border border-zw-grey-300 bg-white px-3">
                    <option value="">Neden seçin</option>
                    {PART_CHANGE_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {PART_CHANGE_REASON_LABELS[r]}
                      </option>
                    ))}
                  </select>
                  {reason && (
                    <span className="mt-1 block text-xs font-normal text-zw-grey-600">
                      {REASON_WARRANTY_LABELS[PART_REASON_WARRANTY[reason]]} (örnek sınıflandırma; Zenweld'in listesi gelince değişecek)
                    </span>
                  )}
                </label>
              </div>
              <label className="block text-sm font-semibold">
                Açıklama
                <textarea value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} className="mt-1 block min-h-16 w-full rounded-md border border-zw-grey-300 p-3" />
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busy} onClick={() => void add()} className="rounded-md bg-zw-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-zw-red-700 disabled:opacity-50">
                  Maliyet listesine ekle
                </button>
                <button type="button" onClick={reset} className="rounded-md border border-zw-grey-300 px-4 py-2 text-sm font-semibold">
                  Vazgeç
                </button>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              reset();
            }}
            className="text-xs font-semibold text-zw-grey-600 hover:underline"
          >
            Seçimi kapat
          </button>
        </div>
      )}
      {error && (
        <p className="text-sm font-semibold text-zw-red-600" role="alert">
          {error}
        </p>
      )}
      {done && <p className="text-sm font-semibold text-emerald-700">{done}</p>}
    </div>
  );
}
