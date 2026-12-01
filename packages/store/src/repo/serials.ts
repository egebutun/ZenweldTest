"use client";

import { rematchSerial, type MachineSerial, type SerialMatchContext, type ZenweldDatabase } from "@zenweld/data";
import { getSnapshot, mutate } from "../database";

/* ------------------------------------------------------------------ */
/* Makine seri numaralari (demo modu; KARARLAR K-132)                  */
/* ------------------------------------------------------------------ */

const contextOf = (db: ZenweldDatabase): SerialMatchContext => ({
  products: db.products,
  dealers: db.dealers,
  orderCodes: new Set(db.orders.map((o) => o.code)),
});

export function saveMachineSerial(serial: MachineSerial): boolean {
  return mutate((db) => {
    const idx = db.machineSerials.findIndex((m) => m.id === serial.id);
    if (idx >= 0) db.machineSerials[idx] = serial;
    else db.machineSerials.unshift(serial);
  });
}

export function deleteMachineSerial(id: string): boolean {
  return mutate((db) => {
    db.machineSerials = db.machineSerials.filter((m) => m.id !== id);
  });
}

/** Eksik urun ve alici eslesmelerini tamamlar; degisen kayit sayisi (depo doluysa null). */
export function rematchMachineSerials(): number | null {
  const db = getSnapshot();
  const context = contextOf(db);
  const now = new Date().toISOString();
  const changed = new Map(db.machineSerials.flatMap((m) => rematchSerial(m, context, now) ?? []).map((m) => [m.id, m]));
  if (changed.size === 0) return 0;
  const ok = mutate((draft) => {
    draft.machineSerials = draft.machineSerials.map((m) => changed.get(m.id) ?? m);
  });
  return ok ? changed.size : null;
}
