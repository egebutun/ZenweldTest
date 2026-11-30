import type { ServiceAccount, ServiceTechnician } from "../types";
import { demoHash } from "./users.seed";

/**
 * DEMO teknik servis hesaplari ve teknisyenleri (KARARLAR K-131).
 *
 * Giris bilgileri yalnizca README.md'de yazar (Demo Hesaplar). Bu hesaplar
 * canli ve deneme veritabanina yuklenmez (K-91); gercek hesaplar yonetim
 * panelinden acilir.
 */
export const serviceAccounts: ServiceAccount[] = [
  {
    id: "sa-merkez",
    username: "merkez",
    passwordHash: demoHash("servis123"),
    kind: "center",
    contactName: "Murat Kaya",
    email: "merkez.servis@zenweld.example.com",
    status: "active",
    createdAt: "2026-11-02T09:00:00+03:00",
  },
  {
    id: "sa-ostim",
    username: "ostim",
    passwordHash: demoHash("servis123"),
    kind: "authorized",
    dealerId: "d-ostim-kaynak",
    contactName: "Hakan Aydın",
    email: "servis@ostim-kaynak.example.com",
    status: "active",
    createdAt: "2026-11-02T09:10:00+03:00",
  },
  {
    id: "sa-ege",
    username: "ege",
    passwordHash: demoHash("servis123"),
    kind: "authorized",
    dealerId: "d-ege-kaynak",
    contactName: "Selin Arslan",
    email: "servis@ege-kaynak.example.com",
    status: "active",
    createdAt: "2026-11-02T09:20:00+03:00",
  },
];

export const serviceTechnicians: ServiceTechnician[] = [
  { id: "st-merkez-1", name: "Cem Yıldız", active: true },
  { id: "st-merkez-2", name: "Emre Şahin", active: true },
  { id: "st-merkez-3", name: "Burak Çelik", active: true },
  { id: "st-ostim-1", dealerId: "d-ostim-kaynak", name: "Okan Demirtaş", active: true },
  { id: "st-ostim-2", dealerId: "d-ostim-kaynak", name: "Tolga Polat", active: true },
  { id: "st-ege-1", dealerId: "d-ege-kaynak", name: "Kerem Aksoy", active: true },
  { id: "st-ege-2", dealerId: "d-ege-kaynak", name: "Deniz Korkmaz", active: true },
];
