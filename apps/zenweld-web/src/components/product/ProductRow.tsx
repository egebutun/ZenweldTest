"use client";

import type { ReactNode } from "react";
import type { Product } from "@zenweld/data";
import { ScrollRow } from "@zenweld/ui";
import { useT } from "@/lib/i18n-client";
import { ProductCard } from "./ProductCard";

/**
 * ANASAYFADAKI URUN SERIDI (Force Serisi, Jasic Lazer, Kampanyali Urunler)
 *
 * Urunler elle kaydirilan bir sirada durur (packages/ui › ScrollRow):
 * serit kendiliginden kaymaz; parmakla ya da Onceki / Sonraki dugmeleriyle
 * ilerlenir. Her urun bir kez basilir. Urunler ekrana sigiyorsa serit sabit
 * bir siradir, dugmeler gorunmez ve kartlar genisligi esit paylasir.
 *
 * preset "series": Force seridi; genis ekranda yan sutunun yaninda 3 kart.
 * lead: siranin basindaki ozet kutusu (Kampanyali Urunler).
 */
export function ProductRow({
  products,
  label,
  dark,
  preset = "product",
  lead,
}: {
  products: Product[];
  label: string;
  dark?: boolean;
  preset?: "product" | "series";
  lead?: ReactNode;
}) {
  const t = useT();
  if (products.length === 0) return null;
  return (
    <ScrollRow
      preset={preset}
      lead={lead}
      label={label}
      previousLabel={t.home.rowPrevious}
      nextLabel={t.home.rowNext}
      tone={dark ? "dark" : "light"}
    >
      {products.map((product) => (
        <ProductCard key={product.id} product={product} compact />
      ))}
    </ScrollRow>
  );
}
