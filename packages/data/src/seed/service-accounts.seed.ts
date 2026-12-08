import type { ServiceAccount, ServiceTechnician } from "../types";
import { demoHash } from "../demo-hash";
import { SAMPLE_PASSWORDS } from "./sample-passwords";

/**
 * DEMO teknik servis hesaplari ve teknisyenleri (KARARLAR K-131).
 *
 * Giris bilgileri belgelerde yalnizca README.md'de yazar (Demo Hesaplar);
 * sifre sample-passwords.ts'de. Bu hesaplar
 * canli ve deneme veritabanina yuklenmez (K-91); gercek hesaplar yonetim
 * panelinden acilir.
 */
export const serviceAccounts: ServiceAccount[] = [
  {
    id: "sa-merkez",
    username: "merkez",
    passwordHash: demoHash(SAMPLE_PASSWORDS.service),
    kind: "center",
    contactName: "Murat Kaya",
    email: "merkez.servis@zenweld.example.com",
    // Merkez servis noktasi: sirketin Istanbul adresi (sahibinin karari, K-143); panelden degisir.
    address: "İkitelli O.S.B. Demirciler Sitesi A1 Blok No.7",
    city: "İstanbul",
    district: "Başakşehir",
    phone: "+90 212 549 61 86",
    lat: 41.0703,
    lng: 28.7966,
    status: "active",
    createdAt: "2026-11-02T09:00:00+03:00",
  },
  {
    id: "sa-ostim",
    username: "ostim",
    passwordHash: demoHash(SAMPLE_PASSWORDS.service),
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
    passwordHash: demoHash(SAMPLE_PASSWORDS.service),
    kind: "authorized",
    dealerId: "d-ege-kaynak",
    contactName: "Selin Arslan",
    email: "servis@ege-kaynak.example.com",
    status: "active",
    createdAt: "2026-11-02T09:20:00+03:00",
  },
  // Askiya alinmis hesap (giris yapamaz; panelde "Askıda").
  {
    id: "sa-kayseri",
    username: "kayseri",
    passwordHash: demoHash(SAMPLE_PASSWORDS.service),
    kind: "authorized",
    dealerId: "d-kayseri-metal",
    contactName: "Volkan Özkan",
    email: "servis@kayseri-metal.example.com",
    status: "suspended",
    createdAt: "2026-11-02T09:30:00+03:00",
  },
];

/**
 * Her hesaba bir teknisyen; Ostim'de ayrica isten ayrilmis (pasif) bir teknisyen.
 * Ostim'in teknisyenleri bilerek alfabetik sirada degil: panel listesinin adla
 * siralandigi testte gorulur.
 */
export const serviceTechnicians: ServiceTechnician[] = [
  { id: "st-merkez-1", name: "Emre Şahin", active: true },
  { id: "st-ostim-2", dealerId: "d-ostim-kaynak", name: "Tolga Polat", active: false },
  { id: "st-ostim-1", dealerId: "d-ostim-kaynak", name: "Okan Demirtaş", active: true },
  { id: "st-ege-1", dealerId: "d-ege-kaynak", name: "Kerem Aksoy", active: true },
];
