"use client";

import type { InstallationPrice, Schematic, ServiceOperation, SparePart } from "@zenweld/data";
import { mutate } from "../database";

/**
 * SERVIS FIYAT LISTELERI, YEDEK PARCA VE PATLAK SEMALAR (demo modu;
 * KARARLAR K-146, K-147, K-150, K-151). Kurallar packages/data ›
 * service-prices.ts, spare-parts-import.ts, schematics.ts; ekran once
 * kurali denetler, sonra buraya yazar. Tarayici deposuna yazilamazsa false.
 */

export function saveServiceOperation(operation: ServiceOperation): boolean {
  return mutate((db) => {
    const list = db.servicePrices.operations;
    const idx = list.findIndex((o) => o.id === operation.id);
    if (idx >= 0) list[idx] = operation;
    else list.push(operation);
  });
}

export function deleteServiceOperation(id: string): boolean {
  return mutate((db) => {
    db.servicePrices.operations = db.servicePrices.operations.filter((o) => o.id !== id);
  });
}

export function saveInstallationPrice(price: InstallationPrice): boolean {
  return mutate((db) => {
    const list = db.servicePrices.installations;
    const idx = list.findIndex((p) => p.productId === price.productId);
    if (idx >= 0) list[idx] = price;
    else list.push(price);
  });
}

export function saveKmPrice(price: number): boolean {
  return mutate((db) => {
    db.servicePrices.kmPrice = price;
  });
}

/** Yedek parca listesinin Excel'le yuklenmis hali (K-147; kural packages/data › applySparePartImport). */
export function replaceSpareParts(parts: SparePart[]): boolean {
  return mutate((db) => {
    db.spareParts = parts;
  });
}

/** Patlak sema: yeni ya da degisen (K-151; kural packages/data › schematicDraftError). */
export function saveSchematic(schematic: Schematic): boolean {
  return mutate((db) => {
    const idx = db.schematics.findIndex((s) => s.id === schematic.id);
    if (idx >= 0) db.schematics[idx] = schematic;
    else db.schematics.push(schematic);
  });
}

export function deleteSchematic(id: string): boolean {
  return mutate((db) => {
    db.schematics = db.schematics.filter((s) => s.id !== id);
  });
}

/** Sema numaralarinin Excel'le yuklenmis hali (K-151; kural packages/data › applySchematicImport). */
export function replaceSchematics(schematics: Schematic[]): boolean {
  return mutate((db) => {
    db.schematics = schematics;
  });
}
