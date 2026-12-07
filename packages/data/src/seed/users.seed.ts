import { demoHash } from "../demo-hash";
import { SAMPLE_PASSWORDS } from "./sample-passwords";
import type { Address, User } from "../types";

/**
 * DEMO hesaplar.
 *
 * Sifreler (sample-passwords.ts) demo ozetiyle (demo-hash.ts) yazilir; demo
 * modunda giris gercek guvenlik degildir. Veritabanina yuklenirken guclu
 * ozete cevrilir (packages/db › seed.ts).
 */

export const users: User[] = [
  {
    id: "u-admin",
    role: "admin",
    status: "active",
    email: "admin@zenweld.com",
    passwordHash: demoHash(SAMPLE_PASSWORDS.admin),
    firstName: "Zenweld",
    lastName: "Yönetici",
    phone: "+90 850 000 00 00",
    city: "İstanbul",
    createdAt: "2026-01-02T09:00:00+03:00",
    lastLoginAt: "2026-09-16T08:10:00+03:00",
    newsletter: false,
  },
  {
    id: "u-bireysel",
    role: "individual",
    status: "active",
    email: "bireysel@demo.com",
    passwordHash: demoHash(SAMPLE_PASSWORDS.member),
    firstName: "Ahmet",
    lastName: "Yılmaz",
    phone: "+90 532 111 11 11",
    city: "İstanbul",
    createdAt: "2026-03-14T11:20:00+03:00",
    newsletter: true,
  },
  {
    id: "u-kurumsal",
    role: "business",
    status: "active",
    email: "kurumsal@demo.com",
    passwordHash: demoHash(SAMPLE_PASSWORDS.member),
    firstName: "Elif",
    lastName: "Demir",
    phone: "+90 533 222 22 22",
    companyName: "Demir Metal Sanayi A.Ş.",
    taxOffice: "Kadıköy",
    taxNumber: "1234567890",
    sector: "Metal İmalat",
    city: "İstanbul",
    createdAt: "2026-02-08T14:05:00+03:00",
    newsletter: true,
  },
  {
    id: "u-kurumsal-2",
    role: "business",
    status: "active",
    email: "satinalma@ornekfirma.com",
    passwordHash: demoHash(SAMPLE_PASSWORDS.member),
    firstName: "Burak",
    lastName: "Şahin",
    phone: "+90 535 333 33 33",
    companyName: "Örnek Makina Ltd. Şti.",
    taxOffice: "Nilüfer",
    taxNumber: "1122334455",
    sector: "Otomotiv Yan Sanayi",
    city: "Bursa",
    createdAt: "2026-09-10T16:40:00+03:00",
    newsletter: false,
  },
  {
    id: "u-bireysel-2",
    role: "individual",
    status: "active",
    email: "hobi@demo.com",
    passwordHash: demoHash(SAMPLE_PASSWORDS.member),
    firstName: "Zeynep",
    lastName: "Arslan",
    phone: "+90 536 444 44 44",
    city: "Ankara",
    createdAt: "2026-07-01T18:15:00+03:00",
    newsletter: true,
  },

];

export const addresses: Address[] = [
  { id: "a1", userId: "u-kurumsal", title: "Fabrika", fullName: "Elif Demir", phone: "+90 533 222 22 22", city: "İstanbul", district: "Tuzla", line: "Lorem OSB 3. Cadde No:17", isDefault: true },
  { id: "a2", userId: "u-bireysel", title: "Ev", fullName: "Ahmet Yılmaz", phone: "+90 532 111 11 11", city: "İstanbul", district: "Maltepe", line: "Lorem Mah. 12. Sok. No:5 D:8", isDefault: true },
];
