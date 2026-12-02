"use client";

import type { Dealer, ZenweldDatabase } from "@zenweld/data";
import { getSnapshot, mutate } from "../database";
import { removeStockOfSource } from "./stock";

/* ------------------------------------------------------------------ */
/* Bayiler                                                             */
/* ------------------------------------------------------------------ */

export function listDealers(db: ZenweldDatabase = getSnapshot()): Dealer[] {
  return db.dealers.filter((d) => d.active);
}

/** Force sayfasinin bayileri (harita ve Bayi Bul): aktif ve Force Bayi isaretli (KARARLAR K-114, K-115). */
export function listForceDealers(db: ZenweldDatabase = getSnapshot()): Dealer[] {
  return listDealers(db).filter((d) => d.forceDealer);
}

/**
 * Bayiyi kaydeder. Secilen online magaza baska bir bayiye bagliysa
 * kaydetmez ve false doner: bir magaza yalnizca bir bayiye baglanabilir
 * (DB: dealers.retailer_id UNIQUE).
 */
export function saveDealer(dealer: Dealer): boolean {
  const taken = getSnapshot().dealers.some((d) => d.retailerId && d.retailerId === dealer.retailerId && d.id !== dealer.id);
  if (taken) return false;
  mutate((db) => {
    const idx = db.dealers.findIndex((d) => d.id === dealer.id);
    if (idx >= 0) db.dealers[idx] = dealer;
    else db.dealers.unshift(dealer);
  });
  return true;
}

/** Bayiyle birlikte stogu, teknik servis hesaplari ve teknisyenleri de silinir. */
export function deleteDealer(id: string): void {
  mutate((db) => {
    db.dealers = db.dealers.filter((d) => d.id !== id);
    removeStockOfSource(db, "dealer", id);
    db.serviceAccounts = db.serviceAccounts.filter((a) => a.dealerId !== id);
    db.serviceTechnicians = db.serviceTechnicians.filter((t) => t.dealerId !== id);
    // Seri numarasi kalir, bayi bagi bosalir (veritabanindaki kuralla ayni).
    db.machineSerials.forEach((m) => {
      if (m.dealerId === id) delete m.dealerId;
    });
  });
}
