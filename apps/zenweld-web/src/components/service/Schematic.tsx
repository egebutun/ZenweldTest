"use client";

import { useRef, useState } from "react";
import { isPlaced, pointOnImage, type Schematic, type SparePart } from "@zenweld/data";
import { formatAmount } from "@zenweld/utils";

/**
 * PATLAK SEMA (KARARLAR K-140, K-147, K-151)
 *
 * Semanin gorseli ve uzerindeki parca numaralari. Fare bir numaranin
 * uzerine gelince (klavyede odaklaninca) onizleme cikar: numara, ad, kod,
 * fiyat. onSelect verilirse numaraya tiklamak (telefonda ve tablette
 * dokunmak) parcayi secer; verilmezse sema yalnizca gosterilir (panel).
 * Yeri isaretlenmemis numara gosterilmez. Panelde placing verilirse
 * gorsele tiklanan nokta o numaranin yeri olur (onPlace).
 */
export function SchematicView({
  schematic,
  parts,
  selected,
  onSelect,
  placing,
  onPlace,
}: {
  schematic: Schematic;
  parts: readonly SparePart[];
  selected?: number;
  onSelect?: (part: SparePart, number: number) => void;
  /** Panel: yeri isaretlenen numara */
  placing?: number;
  onPlace?: (x: number, y: number) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const image = useRef<HTMLImageElement>(null);
  const partOf = (id: string) => parts.find((p) => p.id === id);
  // Onizleme: uzerine gelinen ya da secilen numara.
  const shown = hover ?? selected ?? null;
  const marking = placing !== undefined && Boolean(onPlace);

  if (!schematic.imageUrl) {
    return (
      <div className="flex aspect-[4/3] w-full items-center justify-center rounded-md border border-dashed border-zw-grey-300 bg-zw-grey-50 text-sm text-zw-grey-600" data-sema={schematic.id} data-sema-gorsel-yok>
        Görsel yüklenmedi
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden rounded-md border bg-white ${marking ? "cursor-crosshair border-zw-red-600 ring-2 ring-zw-red-600/30" : "border-zw-grey-200"}`}
      data-sema={schematic.id}
      data-sema-isaretleme={marking ? placing : undefined}
      onClick={(e) => {
        if (!marking || !image.current) return;
        const { x, y } = pointOnImage(image.current.getBoundingClientRect(), e.clientX, e.clientY);
        onPlace?.(x, y);
      }}
    >
      {/* Sema dosya deposundan ya da sitenin sabit gorselinden gelir; olculeri bilinmez. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={image} src={schematic.imageUrl} alt={schematic.title} className="block h-auto w-full select-none" draggable={false} />
      {schematic.parts.filter(isPlaced).map((p) => {
        const part = partOf(p.partId);
        if (!part) return null;
        const active = shown === p.number && !marking;
        return (
          <div key={p.number} className={`absolute ${marking ? "pointer-events-none" : ""}`} style={{ left: `${p.x}%`, top: `${p.y}%`, transform: "translate(-50%, -50%)" }}>
            <button
              type="button"
              data-sema-numara={p.number}
              aria-label={`${p.number} · ${part.name} · ${part.code} · ${formatAmount(part.price)}`}
              aria-pressed={onSelect ? selected === p.number : undefined}
              onMouseEnter={() => setHover(p.number)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(p.number)}
              onBlur={() => setHover(null)}
              onClick={() => onSelect?.(part, p.number)}
              className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm font-bold shadow-sm transition-colors ${
                selected === p.number || placing === p.number ? "border-zw-red-600 bg-zw-red-600 text-white" : "border-zw-red-600 bg-white text-zw-red-600 hover:bg-zw-red-50"
              } ${onSelect ? "cursor-pointer" : "cursor-help"}`}
            >
              {p.number}
            </button>
            {active && (
              <div
                role="tooltip"
                data-sema-onizleme={p.number}
                className="absolute right-0 top-11 z-10 w-56 rounded-md border border-zw-grey-200 bg-white p-3 text-left text-sm shadow-lg"
              >
                <div className="font-semibold">
                  {p.number} · {part.name}
                </div>
                <div className="text-xs text-zw-grey-600">Kod: {part.code}</div>
                <div className="mt-1 font-semibold">{formatAmount(part.price)} (KDV dahil)</div>
                {onSelect && selected !== p.number && <div className="mt-1 text-xs text-zw-grey-500">Seçmek için tıklayın.</div>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
