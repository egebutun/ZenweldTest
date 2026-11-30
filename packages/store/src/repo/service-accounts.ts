"use client";

import type { ServiceAccount, ServiceTechnician, ZenweldDatabase } from "@zenweld/data";
import { getSnapshot, mutate } from "../database";

/* ------------------------------------------------------------------ */
/* Teknik servis hesaplari ve teknisyenler (demo modu; KARARLAR K-131) */
/* ------------------------------------------------------------------ */

/** Hesaplar: once merkez servis, sonra yetkili servisler; kullanici adina gore. */
export function listServiceAccounts(db: ZenweldDatabase = getSnapshot()): ServiceAccount[] {
  return [...db.serviceAccounts].sort(
    (a, b) => Number(b.kind === "center") - Number(a.kind === "center") || a.username.localeCompare(b.username),
  );
}

export function findServiceAccount(id: string, db: ZenweldDatabase = getSnapshot()): ServiceAccount | undefined {
  return db.serviceAccounts.find((a) => a.id === id);
}

/** Tarayici deposuna yazilamazsa (depo dolu) false doner. */
export function saveServiceAccount(account: ServiceAccount): boolean {
  return mutate((db) => {
    const idx = db.serviceAccounts.findIndex((a) => a.id === account.id);
    if (idx >= 0) db.serviceAccounts[idx] = account;
    else db.serviceAccounts.push(account);
  });
}

export function deleteServiceAccount(id: string): boolean {
  return mutate((db) => {
    db.serviceAccounts = db.serviceAccounts.filter((a) => a.id !== id);
  });
}

/** Teknisyenler ada gore. */
export function listServiceTechnicians(db: ZenweldDatabase = getSnapshot()): ServiceTechnician[] {
  return [...db.serviceTechnicians].sort((a, b) => a.name.localeCompare(b.name, "tr"));
}

export function saveServiceTechnician(technician: ServiceTechnician): boolean {
  return mutate((db) => {
    const idx = db.serviceTechnicians.findIndex((t) => t.id === technician.id);
    if (idx >= 0) db.serviceTechnicians[idx] = technician;
    else db.serviceTechnicians.push(technician);
  });
}

export function deleteServiceTechnician(id: string): boolean {
  return mutate((db) => {
    db.serviceTechnicians = db.serviceTechnicians.filter((t) => t.id !== id);
  });
}
