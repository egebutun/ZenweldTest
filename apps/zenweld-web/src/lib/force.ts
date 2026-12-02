"use client";

import { useMemo } from "react";
import type { Product } from "@zenweld/data";
import { listProducts, useDatabase } from "@zenweld/store";
import { FORCE_SHOWCASE, type ForceMachineKey } from "./force-showcase";

/**
 * FORCE SAYFASI URUN KAYITLARI (/force; KARARLAR K-114)
 *
 * Tanitilan dort makine lib/force-showcase.ts'te. Fiyat, stok, sepet ve urun
 * sayfasi baglantisi urun kayitlarindan gelir (slug ile bulunur).
 */

/** Tanitilan dort makinenin urun kaydi (yayinda degilse undefined): fiyat, stok, sepet. */
export function useForceProducts(): Record<ForceMachineKey, Product | undefined> {
  const db = useDatabase();
  return useMemo(() => {
    const visible = listProducts(db);
    return Object.fromEntries(FORCE_SHOWCASE.map((m) => [m.key, visible.find((p) => p.slug === m.slug)])) as Record<
      ForceMachineKey,
      Product | undefined
    >;
  }, [db]);
}
