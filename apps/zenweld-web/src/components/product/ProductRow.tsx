"use client";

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
 * bir siradir, dugmeler gorunmez.
 */
export function ProductRow({ products, label, dark }: { products: Product[]; label: string; dark?: boolean }) {
  const t = useT();
  if (products.length === 0) return null;
  return (
    <ScrollRow
      preset="product"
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
