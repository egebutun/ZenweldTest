"use client";

import {
  applySerialRead,
  rematchSerial,
  type MachineSerial,
  type SerialDraft,
  type SerialMatchContext,
  type ZenweldDatabase,
} from "@zenweld/data";
import { getSnapshot, mutate, uid } from "../database";

/* ------------------------------------------------------------------ */
/* Makine seri numaralari (demo modu; KARARLAR K-132)                  */
/* ------------------------------------------------------------------ */

const contextOf = (db: ZenweldDatabase): SerialMatchContext => ({
  products: db.products,
  dealers: db.dealers,
  orderCodes: new Set(db.orders.map((o) => o.code)),
});

/** Dosyadan okunan satirlari uygular (kurallar packages/data › serials.ts). Depo doluysa null. */
export function importMachineSerials(drafts: SerialDraft[]): { added: number; updated: number; unchanged: number } | null {
  const db = getSnapshot();
  const result = applySerialRead(db.machineSerials, drafts, contextOf(db), "panel", new Date().toISOString(), () => uid("ms"));
  const changed = new Map(result.rows.map((m) => [m.id, m]));
  const ok = mutate((draft) => {
    draft.machineSerials = draft.machineSerials.map((m) => changed.get(m.id) ?? m);
    const known = new Set(draft.machineSerials.map((m) => m.id));
    draft.machineSerials.unshift(...result.rows.filter((m) => !known.has(m.id)));
  });
  return ok ? { added: result.added, updated: result.updated, unchanged: result.unchanged } : null;
}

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
