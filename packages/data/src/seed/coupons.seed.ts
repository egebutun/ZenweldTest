import type { Coupon } from "../types";

/**
 * ORNEK KUPONLAR (KARARLAR K-85)
 *
 * Her durumdan bir kupon: butun urunlerde gecerli (bir sipariste
 * kullanildi), yalnizca bir kategoride gecerli, suresi dolmus, henuz
 * baslamamis ve kisiye ozel (iki e-postaya: biri demo kurumsal uye, biri
 * henuz uye degil; KARARLAR K-86). Tarihler kurulum anina gore verilir.
 */
const DAY = 86_400_000;

export function createSampleCoupons(now: number): Coupon[] {
  const at = (days: number) => new Date(now + days * DAY).toISOString();
  return [
    {
      id: "cpn-hosgeldin5",
      code: "HOSGELDIN5",
      name: "Hoş geldin indirimi",
      discountType: "percent",
      discountValue: 5,
      perUserLimit: 1,
      scope: "all",
      productIds: [],
      categoryIds: [],
      audience: "all",
      customerEmails: [],
      active: true,
      createdAt: at(-30),
      updatedAt: at(-30),
    },
    {
      id: "cpn-lazer25000",
      code: "LAZER25000",
      name: "Lazer kaynak makinelerinde 25.000 ₺",
      discountType: "amount",
      discountValue: 25000,
      minCartTotal: 500000,
      endsAt: at(60),
      totalUsageLimit: 20,
      scope: "targets",
      productIds: [],
      // Lazer Kaynak Makineleri
      categoryIds: ["c1.1.1"],
      audience: "all",
      customerEmails: [],
      active: true,
      createdAt: at(-10),
      updatedAt: at(-10),
    },
    {
      id: "cpn-yaz10",
      code: "YAZ10",
      name: "Yaz kampanyası",
      discountType: "percent",
      discountValue: 10,
      startsAt: at(-120),
      endsAt: at(-30),
      scope: "all",
      productIds: [],
      categoryIds: [],
      audience: "all",
      customerEmails: [],
      active: true,
      createdAt: at(-125),
      updatedAt: at(-125),
    },
    {
      id: "cpn-ozel15",
      code: "OZEL15",
      name: "Ürün tanıtımı ziyaretinde verilen kişiye özel kupon",
      discountType: "percent",
      discountValue: 15,
      endsAt: at(30),
      perUserLimit: 1,
      scope: "all",
      productIds: [],
      categoryIds: [],
      audience: "customers",
      customerEmails: ["kurumsal@demo.com", "usta@ornekatolye.com"],
      active: true,
      createdAt: at(-2),
      updatedAt: at(-2),
    },
    {
      id: "cpn-kis15",
      code: "KIS15",
      name: "Kış kampanyası",
      discountType: "percent",
      discountValue: 15,
      startsAt: at(10),
      endsAt: at(40),
      scope: "all",
      productIds: [],
      categoryIds: [],
      audience: "all",
      customerEmails: [],
      active: true,
      createdAt: at(-1),
      updatedAt: at(-1),
    },
  ];
}
