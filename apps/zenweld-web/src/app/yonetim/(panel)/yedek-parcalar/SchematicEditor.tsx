"use client";

import { useState } from "react";
import { ImagePlus, MapPin, Pencil, Trash2 } from "lucide-react";
import {
  SCHEMATIC_ERRORS,
  SCHEMATIC_NUMBER_MAX,
  SCHEMATIC_TITLE_MAX,
  addSchematicNumber,
  isPlaced,
  nextSchematicNumber,
  placeSchematicNumber,
  removeSchematicNumber,
  type Schematic,
  type SchematicDraft,
  type SparePart,
} from "@zenweld/data";
import { Alert, Badge, Button, Input, Select } from "@zenweld/ui";
import { parseDigits } from "@zenweld/utils";
import { SchematicView } from "@/components/service/Schematic";
import { FILE_PICKER_FOCUS, useUploads } from "@/lib/admin-files";
import type { PanelAnswer } from "@/lib/admin-panel";
import type { usePriceActions } from "@/lib/admin-prices";

/**
 * PATLAK SEMANIN PANELDE DUZENLENMESI (KARARLAR K-151)
 *
 * Semanin gorseli dosyayla yuklenir ya da degistirilir; numara eklenir
 * (parcasi modelin parca listesinden), silinir; numaranin yeri "Yerini
 * isaretle" ile gorsele tiklanarak kaydedilir. Her degisiklik hemen
 * kaydedilir (veritabani modunda sunucuya, demo modunda tarayiciya).
 */
export function SchematicEditor({
  schematic,
  modelParts,
  allParts,
  actions,
}: {
  schematic: Schematic;
  /** Modelin parca listesi (numaraya baglanabilecek parcalar) */
  modelParts: readonly SparePart[];
  allParts: readonly SparePart[];
  actions: ReturnType<typeof usePriceActions>;
}) {
  const uploads = useUploads();
  const [placing, setPlacing] = useState<number | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [number, setNumber] = useState("");
  const [partId, setPartId] = useState("");
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const busy = actions.pending;

  const save = async (change: Partial<SchematicDraft>, success: string): Promise<boolean> => {
    setNotice(null);
    const answer: PanelAnswer = await actions.saveSchematic(
      { productId: schematic.productId, title: schematic.title, imageUrl: schematic.imageUrl, parts: schematic.parts, ...change },
      schematic,
    );
    setNotice(answer.ok ? { tone: "success", text: success } : { tone: "danger", text: answer.error });
    return answer.ok;
  };

  const addNumber = async () => {
    // Yalnizca rakam: "1e2" gibi yazim numara sayilmaz, kayit hatayla reddedilir.
    const n = number.trim() ? parseDigits(number) : nextSchematicNumber(schematic.parts);
    if (Number.isNaN(n)) return setNotice({ tone: "danger", text: SCHEMATIC_ERRORS.number });
    const part = modelParts.find((p) => p.id === partId);
    if (!part) return setNotice({ tone: "danger", text: "Parçayı seçin." });
    if (!(await save({ parts: addSchematicNumber(schematic.parts, n, part.id) }, `${n} numarası eklendi${schematic.imageUrl ? "; yerini görsele tıklayarak işaretleyin" : ""}.`))) return;
    setNumber("");
    setPartId("");
    if (schematic.imageUrl) setPlacing(n);
  };
  const removeNumber = async (n: number) => {
    if (!window.confirm(`${n} numarası şemadan silinsin mi?`)) return;
    if (placing === n) setPlacing(null);
    await save({ parts: removeSchematicNumber(schematic.parts, n) }, `${n} numarası silindi.`);
  };
  const place = async (x: number, y: number) => {
    // Numara ekranin gordugu kayitta yoksa (yenileme gelmeden) yazilmaz.
    if (placing === null || !schematic.parts.some((p) => p.number === placing)) return;
    const n = placing;
    if (await save({ parts: placeSchematicNumber(schematic.parts, n, x, y) }, `${n} numarasının yeri kaydedildi.`)) setPlacing(null);
  };
  const rename = async () => {
    if (renaming === null) return;
    if (await save({ title: renaming }, "Şemanın adı kaydedildi.")) setRenaming(null);
  };
  const remove = async () => {
    if (!window.confirm(`“${schematic.title}” şeması numaralarıyla birlikte silinsin mi?`)) return;
    const answer = await actions.deleteSchematic(schematic);
    if (!answer.ok) setNotice({ tone: "danger", text: answer.error });
  };
  const pickImage = (files: FileList | null) => {
    setNotice(null);
    uploads.readImages(
      files,
      (url) => void save({ imageUrl: url }, "Şemanın görseli kaydedildi."),
      (message) => setNotice({ tone: "danger", text: message }),
    );
  };

  const partOf = (id: string) => allParts.find((p) => p.id === id);
  const placed = schematic.parts.filter(isPlaced).length;

  return (
    <div className="space-y-3 rounded-[4px] border border-zw-grey-200 bg-white p-4" data-sema-kutusu={schematic.title}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        {renaming === null ? (
          <div>
            <h3 className="font-display text-base font-bold">{schematic.title}</h3>
            <p className="text-xs text-zw-grey-600">
              {schematic.parts.length} numara · {placed} yeri işaretli{!schematic.imageUrl && " · görsel yüklenmedi (servis bu şemayı görmez)"}
            </p>
          </div>
        ) : (
          <form
            className="flex flex-1 flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void rename();
            }}
          >
            <Input aria-label="Şema adı" value={renaming} maxLength={SCHEMATIC_TITLE_MAX} onChange={(e) => setRenaming(e.target.value)} className="max-w-xs" />
            <Button size="sm" type="submit" disabled={busy}>
              Kaydet
            </Button>
            <Button size="sm" type="button" variant="ghost" onClick={() => setRenaming(null)}>
              Vazgeç
            </Button>
          </form>
        )}
        <div className="flex flex-wrap gap-1">
          {uploads.imageNote ? (
            <span className="text-xs text-zw-grey-500">{uploads.imageNote}</span>
          ) : (
            <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-zw-grey-300 px-3 py-1.5 text-xs font-semibold hover:border-zw-ink ${FILE_PICKER_FOCUS} ${busy ? "pointer-events-none opacity-50" : ""}`}>
              <ImagePlus size={14} />
              {schematic.imageUrl ? "Görseli değiştir" : "Görsel yükle"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                aria-label={`${schematic.title} görseli`}
                disabled={busy}
                className="sr-only"
                onChange={(e) => {
                  pickImage(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          )}
          {renaming === null && (
            <Button size="sm" variant="ghost" onClick={() => setRenaming(schematic.title)}>
              <Pencil size={14} /> Adını değiştir
            </Button>
          )}
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void remove()}>
            <Trash2 size={14} /> Şemayı sil
          </Button>
        </div>
      </div>

      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}

      {placing !== null && (
        <div className="flex flex-wrap items-center gap-3 rounded-[4px] bg-zw-red-50 px-3 py-2 text-sm" data-isaretleme-notu>
          <span>
            <b>{placing}</b> numarasının yerini işaretlemek için görselde parçanın üzerine tıklayın.
          </span>
          <button type="button" onClick={() => setPlacing(null)} className="text-xs font-semibold text-zw-grey-700 hover:underline">
            Vazgeç
          </button>
        </div>
      )}

      <SchematicView schematic={schematic} parts={allParts} placing={placing ?? undefined} onPlace={busy ? undefined : (x, y) => void place(x, y)} />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <thead className="text-left text-xs text-zw-grey-600">
            <tr>
              <th className="py-1.5 pr-3">Numara</th>
              <th className="py-1.5 pr-3">Parça</th>
              <th className="py-1.5 pr-3">Yeri</th>
              <th className="py-1.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zw-grey-100">
            {schematic.parts.map((p) => {
              const part = partOf(p.partId);
              return (
                <tr key={p.number} data-sema-satiri={p.number}>
                  <td className="py-2 pr-3 font-bold">{p.number}</td>
                  <td className="py-2 pr-3">
                    {part ? (
                      <>
                        <span className="font-mono text-xs text-zw-grey-500">{part.code}</span> {part.name}
                        {!part.productIds.includes(schematic.productId) && <div className="text-xs font-semibold text-zw-red-600">Parça bu modelin parça listesinde yok.</div>}
                      </>
                    ) : (
                      <span className="text-xs font-semibold text-zw-red-600">Parça bulunamadı</span>
                    )}
                  </td>
                  <td className="py-2 pr-3">{isPlaced(p) ? <Badge tone="green">İşaretli</Badge> : <Badge tone="grey">İşaretlenmedi</Badge>}</td>
                  <td className="py-2 text-right">
                    <div className="inline-flex gap-1">
                      {schematic.imageUrl && (
                        <Button size="sm" variant="ghost" disabled={busy} aria-label={`${p.number} numarasının yerini işaretle`} onClick={() => setPlacing(placing === p.number ? null : p.number)}>
                          <MapPin size={14} /> {isPlaced(p) ? "Yerini değiştir" : "Yerini işaretle"}
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" disabled={busy} aria-label={`${p.number} numarasını sil`} onClick={() => void removeNumber(p.number)}>
                        <Trash2 size={14} /> Sil
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {schematic.parts.length === 0 && (
              <tr>
                <td colSpan={4} className="py-4 text-center text-zw-grey-500">
                  Şemada numara yok.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <form
        className="flex flex-wrap items-end gap-2"
        data-numara-ekle
        onSubmit={(e) => {
          e.preventDefault();
          void addNumber();
        }}
      >
        <label className="block text-xs font-semibold">
          Numara
          <Input
            type="number"
            min={1}
            max={SCHEMATIC_NUMBER_MAX}
            value={number}
            placeholder={String(nextSchematicNumber(schematic.parts))}
            onChange={(e) => setNumber(e.target.value)}
            className="mt-1 w-24"
          />
        </label>
        <label className="block min-w-[220px] flex-1 text-xs font-semibold">
          Parça
          <Select value={partId} onChange={(e) => setPartId(e.target.value)} className="mt-1">
            <option value="">Parça seçin</option>
            {modelParts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} · {p.name}
              </option>
            ))}
          </Select>
        </label>
        <Button size="sm" type="submit" disabled={busy}>
          Numara ekle
        </Button>
      </form>
    </div>
  );
}
