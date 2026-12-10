import type { DealerApplication } from "../types";

/**
 * ORNEK BAYILIK BASVURULARI (Panel › Bayilik Basvurulari; KARARLAR K-109,
 * K-176)
 *
 * Sitedeki Bayimiz Olun formundan gelmis gibi, her durumdan bir basvuru:
 * yeni, inceleniyor, onaylandi, reddedildi. En yeninin Zenweld'e giden
 * bildirimi ornek yazismalarda (emails.seed.ts). Demo modunda tarayicida,
 * veritabani modunda db:seed ile dealer_applications'ta durur; db:yukle
 * yuklemez (ornek hareket).
 */

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

export function createSampleApplications(now: number): DealerApplication[] {
  const at = (ms: number) => new Date(now - ms).toISOString();
  return [
    {
      id: "bas-ornek-1",
      status: "new",
      companyName: "Trakya Hırdavat ve Yapı Malzemeleri Ltd. Şti.",
      taxInfo: "Edirne / 8790012345",
      city: "Edirne",
      sector: "Hırdavat ve endüstriyel malzeme satışı",
      yearsInSector: "6-10",
      brands: "Yerli ve ithal el aletleri, kaynak sarf malzemeleri",
      hasShowroom: true,
      hasService: false,
      contactName: "Serdar Uçar",
      email: "serdar.ucar@example.com",
      phone: "+90 532 000 40 01",
      message: "Edirne ve Kırklareli'de kaynak makinesi satışı için bayilik almak istiyoruz. Mağazamız merkezde, iki satış personelimiz var.",
      createdAt: at(5 * HOUR),
      updatedAt: at(5 * HOUR),
    },
    {
      id: "bas-ornek-2",
      status: "reviewing",
      companyName: "Karadeniz Endüstri Market A.Ş.",
      taxInfo: "Samsun / 5120098765",
      city: "Samsun",
      sector: "Endüstriyel malzeme ve makine satışı",
      yearsInSector: "10+",
      brands: "Kompresör, jeneratör ve kesme makineleri",
      hasShowroom: true,
      hasService: true,
      contactName: "Levent Akın",
      email: "levent.akin@example.com",
      phone: "+90 532 000 40 02",
      message: "Servis atölyemiz de var; satış ve servis bayiliğine birlikte başvuruyoruz.",
      adminNote: "Bölge satış temsilcisi atölyeyi ziyaret edecek.",
      createdAt: at(6 * DAY),
      updatedAt: at(4 * DAY),
    },
    {
      id: "bas-ornek-3",
      status: "approved",
      companyName: "Çukurova Kaynak Teknik Ltd. Şti.",
      taxInfo: "Adana / 3310045678",
      city: "Adana",
      sector: "Kaynak makineleri ve sarf malzemeleri",
      yearsInSector: "10+",
      brands: "Kaynak teli, elektrot, torç",
      hasShowroom: true,
      hasService: true,
      contactName: "Hakan Yurt",
      email: "hakan.yurt@example.com",
      phone: "+90 532 000 40 03",
      adminNote: "Sözleşme imzalandı; bayi kaydı açılacak.",
      createdAt: at(30 * DAY),
      updatedAt: at(21 * DAY),
    },
    {
      id: "bas-ornek-4",
      status: "rejected",
      companyName: "Yeni Adım Ticaret",
      taxInfo: "Kocaeli / 6040012399",
      city: "Kocaeli",
      sector: "İnternetten satış",
      yearsInSector: "0-2",
      hasShowroom: false,
      hasService: false,
      contactName: "Burak Ersoy",
      email: "burak.ersoy@example.com",
      phone: "+90 532 000 40 04",
      message: "Yalnızca pazar yerlerinden satış yapıyoruz.",
      adminNote: "Bölgede yetkili bayimiz var; mağazası ve servisi olmayan başvuru şimdilik alınmıyor.",
      createdAt: at(45 * DAY),
      updatedAt: at(40 * DAY),
    },
  ];
}
