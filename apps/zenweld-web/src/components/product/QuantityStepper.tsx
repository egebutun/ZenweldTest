"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { clampQuantity as clamp, MAX_LINE_QUANTITY } from "@zenweld/data";
import { fill } from "@zenweld/utils";
import { useT } from "@/lib/i18n-client";

/**
 * - [adet] + kutusu; sepet, urun sayfasi ve urun kartlarinda ortak. "sm"
 * urun kartlari icindir: kucuk; dar kartta tum genisligi kaplar.
 *
 * max: adedin ust siniri (varsayilan 99). Stok sinirinda (K-181) onLimit
 * verilir: + ile ya da yazarak sinirin ustune cikilmak istenince adet sinirda
 * kalir ve onLimit cagrilir (cagiran "stokta yalnizca N adet" uyarisini
 * gosterir). onLimit yoksa + dugmesi sinirda kapanir.
 */
export function QuantityStepper({
  value,
  onChange,
  size = "md",
  max = MAX_LINE_QUANTITY,
  onLimit,
}: {
  value: number;
  onChange: (value: number) => void;
  size?: "sm" | "md" | "lg";
  max?: number;
  onLimit?: () => void;
}) {
  const t = useT();
  // Yazilirken kutu bos kalabilir (1'i silip 5 yazmak icin); gecerli bir
  // sayi yazilinca adet hemen guncellenir, kutudan cikinca bos kalmaz.
  const [draft, setDraft] = useState<string | null>(null);
  const limit = Math.max(1, Math.min(max, MAX_LINE_QUANTITY));
  const height = size === "lg" ? "h-14" : size === "sm" ? "h-9" : "h-10";
  const set = (n: number) => {
    const c = clamp(n);
    if (c > limit) {
      onChange(limit);
      onLimit?.();
    } else onChange(c);
  };
  const step = (n: number) => {
    setDraft(null);
    set(n);
  };
  const button = `flex ${size === "sm" ? "w-8" : "w-10"} items-center justify-center text-zw-grey-600 hover:text-zw-ink disabled:opacity-30`;
  return (
    <div className={`flex shrink-0 items-stretch rounded-[4px] border border-zw-grey-300 bg-white ${height}`}>
      <button type="button" aria-label={t.cart.decrease} className={button} disabled={value <= 1} onClick={() => step(value - 1)}>
        <Minus size={16} />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={limit}
        aria-label={t.cart.quantity}
        value={draft ?? value}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (n >= 1) {
            // Sinirin ustu (500 -> 99, stokta 3 varken 5 -> 3) ya da kesirli yazilirsa kutu gecerli adedi gosterir.
            set(n);
            setDraft(String(Math.min(clamp(n), limit)));
          } else setDraft(e.target.value);
        }}
        onBlur={() => setDraft(null)}
        className={`${size === "sm" ? "w-9 min-w-0 grow" : "w-12"} border-x border-zw-grey-200 bg-white text-center text-sm font-semibold text-zw-ink [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none`}
      />
      <button
        type="button"
        aria-label={t.cart.increase}
        className={button}
        disabled={value >= limit && !onLimit}
        // Sinirdayken (ya da stok sonradan azalip adet sinirin ustundeyken) + adedi
        // degistirmez, yalnizca uyariyi gosterir.
        onClick={() => (value >= limit ? onLimit?.() : step(value + 1))}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}

/** Stok uyarisi (K-181): "Bu ürün için stokta yalnızca N adet bulunuyor." */
export function StockLimitNote({ count, className = "" }: { count: number; className?: string }) {
  const t = useT();
  return (
    <p role="alert" className={`text-sm font-semibold text-zw-red-600 ${className}`}>
      {fill(t.cart.stockLimit, { count })}
    </p>
  );
}
