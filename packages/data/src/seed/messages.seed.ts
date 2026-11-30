import type { Product, SupportMessage, User } from "../types";

/**
 * ORNEK MESAJLAR (Panel › Mesajlar, Hesabim › Mesajlarim; KARARLAR K-130)
 *
 * Iletisim formundan ve urun sayfasindaki destek sorusundan gelmis gibi
 * alti mesaj: ikisi demo bireysel uyenin, biri demo kurumsal uyenin, ucu
 * ziyaretcinin. Yanitlananlarin panelden yazilan yaniti ornek yazismalarda
 * (emails.seed.ts; metinleri MESSAGE_REPLIES). Demo modunda tarayicida,
 * veritabani modunda db:seed ile support_messages'ta durur; db:yukle
 * yuklemez (ornek hareket).
 */

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

/** Yanitlanmis ornek mesajlarin panelden yazilan yaniti. */
export const MESSAGE_REPLIES: Record<string, string> = {
  "msg-ornek-1":
    "Merhaba Ahmet Bey,\n\nForceMIG 200'ü Kartal'daki yetkili bayimizde yerinde görebilir, deneme kaynağı yapabilirsiniz. Bayilerin adresi ve çalışma saatleri sitemizdeki Yetkili Bayi ve Servis Ağı sayfasında.\n\nİyi çalışmalar,\nZenweld",
  "msg-ornek-3":
    "Merhaba Elif Hanım,\n\n10 adet Evomig 205 P için teslim süresi siparişten sonra 5 iş günüdür. Toplu alım fiyatı için Teklif Al formundan talep oluşturabilirsiniz; satış temsilcimiz aynı gün dönüş yapar.\n\nİyi çalışmalar,\nZenweld",
  "msg-ornek-6":
    "Merhaba Okan Bey,\n\nMulticut 105 CNC'nin CNC masasına bağlantısını ve ilk ayarlarını yetkili servisimiz yerinde yapar. Bölgenizdeki servisin sizi aramasını isterseniz Servis Talebi formundan talep oluşturabilirsiniz.\n\nİyi çalışmalar,\nZenweld",
};

export function createSampleMessages(data: { users: User[]; products: Product[] }, now: number): SupportMessage[] {
  const at = (ms: number) => new Date(now - ms).toISOString();
  const member = (id: string) => {
    const u = data.users.find((x) => x.id === id);
    return u ? { userId: u.id, name: `${u.firstName} ${u.lastName}`, email: u.email, phone: u.phone } : {};
  };
  const product = (slug: string) => {
    const p = data.products.find((x) => x.slug === slug);
    return p ? { productId: p.id, productName: p.name, productSku: p.sku, pageUrl: `/urun/${p.slug}` } : {};
  };
  const list: SupportMessage[] = [
    {
      id: "msg-ornek-1",
      type: "iletisim",
      status: "answered",
      ...member("u-bireysel"),
      subject: "Maltepe'ye yakın bayi",
      message: "Merhaba, ForceMIG 200'ü almadan önce yerinde görmek istiyorum. Maltepe'ye yakın bir bayiniz var mı?",
      pageUrl: "/iletisim",
      createdAt: at(6 * DAY),
      updatedAt: at(6 * DAY - 3 * HOUR),
    },
    {
      id: "msg-ornek-2",
      type: "urun-destek",
      status: "new",
      ...member("u-bireysel"),
      ...product("forcemig-200"),
      message: "Bu makineyle 1 mm sac kaynatabilir miyim? Gazsız özlü tel de kullanılabiliyor mu?",
      createdAt: at(20 * HOUR),
      updatedAt: at(20 * HOUR),
    },
    {
      id: "msg-ornek-3",
      type: "urun-destek",
      status: "answered",
      ...member("u-kurumsal"),
      ...product("evomig-205-p"),
      message: "10 adet alırsak teslim süresi ne olur?",
      createdAt: at(4 * DAY),
      updatedAt: at(4 * DAY - 3 * HOUR),
    },
    {
      id: "msg-ornek-4",
      type: "iletisim",
      status: "read",
      name: "Kemal Aydın",
      email: "kemal.aydin@example.com",
      phone: "+90 532 000 10 04",
      subject: "Operatör eğitimi",
      message: "Atölyemizdeki 4 operatör için kaynak makinesi kullanım eğitimi veriyor musunuz?",
      pageUrl: "/iletisim",
      createdAt: at(3 * DAY),
      updatedAt: at(3 * DAY - HOUR),
    },
    {
      id: "msg-ornek-5",
      type: "iletisim",
      status: "new",
      name: "Selin Kara",
      email: "selin.kara@example.com",
      subject: "Ürün kataloğu",
      message: "Güncel ürün kataloğunuzu PDF olarak gönderebilir misiniz?",
      pageUrl: "/iletisim",
      createdAt: at(3 * HOUR),
      updatedAt: at(3 * HOUR),
    },
    {
      id: "msg-ornek-6",
      type: "urun-destek",
      status: "answered",
      name: "Okan Polat",
      email: "okan.polat@example.com",
      phone: "+90 532 000 10 06",
      ...product("multicut-105-cnc"),
      message: "CNC masasıyla birlikte kurulumu siz mi yapıyorsunuz?",
      createdAt: at(9 * DAY),
      updatedAt: at(9 * DAY - 3 * HOUR),
    },
  ];
  return list;
}
