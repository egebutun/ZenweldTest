"use client";

import { useState } from "react";
import type { Schematic, SparePart } from "@zenweld/data";
import { formatAmount } from "@zenweld/utils";

/**
 * PATLAK SEMA (KARARLAR K-140, K-147)
 *
 * Semanin gorseli ve uzerindeki parca numaralari. Fare bir numaranin
 * uzerine gelince (klavyede odaklaninca) onizleme cikar: numara, ad, kod,
 * fiyat. onSelect verilirse numaraya tiklamak (telefonda ve tablette
 * dokunmak) parcayi secer; verilmezse sema yalnizca gosterilir (panel).
 */
export function SchematicView({
  schematic,
  parts,
  selected,
  onSelect,
}: {
  schematic: Schematic;
  parts: readonly SparePart[];
  selected?: number;
  onSelect?: (part: SparePart, number: number) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const partOf = (id: string) => parts.find((p) => p.id === id);
  // Onizleme: uzerine gelinen ya da secilen numara.
  const shown = hover ?? selected ?? null;

  return (
    <div className="relative w-full overflow-hidden rounded-md border border-zw-grey-200 bg-white" data-sema={schematic.id}>
      {/* Sema dosya deposundan ya da sitenin sabit gorselinden gelir; olculeri bilinmez. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={schematic.imageUrl} alt={schematic.title} className="block h-auto w-full select-none" draggable={false} />
      {schematic.parts.map((p) => {
        const part = partOf(p.partId);
        if (!part) return null;
        const active = shown === p.number;
        return (
          <div key={p.number} className="absolute" style={{ left: `${p.x}%`, top: `${p.y}%`, transform: "translate(-50%, -50%)" }}>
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
                selected === p.number ? "border-zw-red-600 bg-zw-red-600 text-white" : "border-zw-red-600 bg-white text-zw-red-600 hover:bg-zw-red-50"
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
