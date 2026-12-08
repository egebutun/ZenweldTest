import type { BlogPost, FaqItem, Quote, WarrantyRecord } from "../types";

const lorem = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.";

const loremShort = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore.";

export const blogPosts: BlogPost[] = [
  { id: "b1", slug: "mig-kaynaginda-gaz-secimi", title: "MIG Kaynağında Doğru Gaz Seçimi", excerpt: loremShort, body: lorem, coverUrl: "", category: "Teknik Rehber", author: "Zenweld Teknik Ekip", publishedAt: "2026-08-28T10:00:00+03:00" },
  { id: "b2", slug: "alu-kaynaginda-5-ipucu", title: "Alüminyum Kaynağında 5 Pratik İpucu", excerpt: loremShort, body: lorem, coverUrl: "", category: "İpuçları", author: "Zenweld Teknik Ekip", publishedAt: "2026-08-14T10:00:00+03:00" },
  { id: "b3", slug: "plazma-kesmede-sarf-omru", title: "Plazma Kesmede Sarf Malzeme Ömrünü Uzatmak", excerpt: loremShort, body: lorem, coverUrl: "", category: "Bakım", author: "Zenweld Servis", publishedAt: "2026-07-30T10:00:00+03:00" },
  { id: "b4", slug: "kaynakci-guvenligi", title: "Atölyede Kaynakçı Güvenliği Kontrol Listesi", excerpt: loremShort, body: lorem, coverUrl: "", category: "Güvenlik", author: "Zenweld İSG", publishedAt: "2026-07-11T10:00:00+03:00" },
  { id: "b5", slug: "pulse-mig-nedir", title: "Pulse MIG Nedir, Ne Zaman Kullanılır?", excerpt: loremShort, body: lorem, coverUrl: "", category: "Teknik Rehber", author: "Zenweld Teknik Ekip", publishedAt: "2026-06-25T10:00:00+03:00" },
  { id: "b6", slug: "atolye-kurulumu", title: "Sıfırdan Atölye Kurulumu: Ekipman Listesi", excerpt: loremShort, body: lorem, coverUrl: "", category: "Rehber", author: "Zenweld", publishedAt: "2026-06-02T10:00:00+03:00" },
];

export const faqs: FaqItem[] = [
  { id: "f1", topic: "genel", question: "Zenweld ürünlerini doğrudan siteden satın alabilir miyim?", answer: "Evet. Üye girişi yaparak ürünleri sepete ekleyip kredi kartı (taksit seçenekleriyle) veya havale/EFT ile ödeyebilirsiniz. Siparişinizin durumunu ve kargo takip numarasını Hesabım > Siparişlerim sayfasından izlersiniz. Ürünlerimiz ayrıca yetkili bayilerimizde ve anlaşmalı online satıcılarda da bulunur; ürün sayfasındaki \"Stoktaki Bayileri Gör\" butonundan size en yakın bayiyi bulabilirsiniz." },
  { id: "f2", topic: "siparis", question: "Vadeli veya çekle ödeme yapabilir miyim?", answer: "Kurumsal müşterilerimiz için vadeli ödeme ve çek ile ödeme seçenekleri mevcuttur. \"Teklif Al\" formunu doldurduğunuzda satış ekibimiz sizinle iletişime geçer." },
  { id: "f3", topic: "garanti", question: "Makinemin garantisi ne kadar?", answer: "Zenweld ürünleri 24 ay garantilidir. Force serisi makinenizi bir Force bayisinden ya da doğrudan Zenweld'den (sitemiz dahil) alıp fatura tarihinden sonraki 30 gün içinde online kaydettirirseniz garantinize 1 yıl eklenir." },
  { id: "f4", topic: "garanti", question: "Garanti kaydımı nasıl yaparım?", answer: "Destek ve Garanti > Garanti Kaydı sayfasından seri numaranız ve satın alma bilgilerinizle kayıt oluşturabilirsiniz." },
  { id: "f5", topic: "teknik", question: "Makinem hangi şebekede çalışır?", answer: lorem, },
  { id: "f6", topic: "teknik", question: "Jeneratör ile kullanabilir miyim?", answer: lorem },
  { id: "f7", topic: "siparis", question: "Teklifim ne kadar sürede yanıtlanır?", answer: "Teklif talepleriniz iş günlerinde ortalama 24 saat içinde yanıtlanır." },
  { id: "f8", topic: "genel", question: "Bayi olmak için ne yapmalıyım?", answer: "Keşfet > Bayilik Başvurusu sayfasındaki formu doldurun; ekibimiz başvurunuzu inceleyip sizinle iletişime geçer." },
  // docs/SEO.md › 11: Hakkimizda'nin sonundaki soru-cevapla ayni (K-160).
  // docs/SEO.md › 11: "hangi ülkenin markası" aramaları; Google'a SSS sayfasından soru-cevap olarak gider (KARARLAR K-160, K-123).
  {
    id: "f9",
    topic: "genel",
    question: "Zenweld hangi ülkenin markası?",
    answer:
      "Zenweld, İstanbul merkezli bir Türk markasıdır. 2012’den bu yana Shenzhen Jasic’in Türkiye’deki yetkili distribütörü ve OEM çözüm ortağıyız; 2016’da İstanbul İkitelli OSB’de ilk üretim hattımızı kurduk, 2026’da resmî açılışını yaptığımız İzmir fabrikamızla küresel teknolojiyi Türkiye’de üretiyoruz.",
  },
];

export const quotes: Quote[] = [
  {
    id: "q1", code: "TKL-2026-0001", userId: "u-kurumsal", status: "reviewing",
    companyName: "Demir Metal Sanayi A.Ş.", contactName: "Elif Demir", email: "kurumsal@demo.com",
    phone: "+90 533 222 22 22", taxNumber: "1234567890", city: "İstanbul",
    paymentPreference: "vadeli", termDays: 60,
    items: [
      {
        productId: "p-ultimate-250-mtc",
        productName: "Ultimate 250 MTC MIG Gazaltı Kaynak Makinesi",
        sku: "ZW30100000024-3M",
        variantLabel: "Torç Uzunluğu: 3 m",
        quantity: 4,
      },
      { productId: "p-forcearc-200-mma", productName: "ForceArc 200 MMA Elektrot Kaynak Makinesi", sku: "ZW30100000072", quantity: 2 },
    ],
    message: "Teslimat Eylül sonuna kadar yapılabilir mi?",
    assignedTo: "Satış – Mehmet B.",
    adminNote: "Müşteri 60 gün vade talep ediyor, finans onayı bekleniyor.",
    createdAt: "2026-09-12T10:24:00+03:00", updatedAt: "2026-09-14T09:05:00+03:00",
  },
  {
    id: "q2", code: "TKL-2026-0002", status: "new",
    companyName: "Örnek Makina Ltd. Şti.", contactName: "Burak Şahin", email: "satinalma@ornekfirma.com",
    phone: "+90 535 333 33 33", taxNumber: "1122334455", city: "Bursa",
    paymentPreference: "cek",
    items: [{ productId: "p-multicut-85-cnc", productName: "Multicut 85 CNC Plazma Kesim Makinesi", sku: "ZW30100000043", quantity: 2 }],
    message: "Atölyemiz için iki plazma kesme makinesi düşünüyoruz; çekle ödeme mümkün mü?",
    createdAt: "2026-09-15T15:02:00+03:00", updatedAt: "2026-09-15T15:02:00+03:00",
  },
  // Her durumdan bir teklif (sahibinin karari): yeni, inceleniyor (yukarida), teklif gonderildi, kazanildi, kaybedildi.
  {
    id: "q3", code: "TKL-2026-0003", status: "sent",
    companyName: "Konya Tarım Makinaları San. Tic. A.Ş.", contactName: "Murat Koç", email: "murat.koc@example.com",
    phone: "+90 532 000 30 03", city: "Konya",
    paymentPreference: "havale",
    items: [{ productId: "p-forcemig-200", productName: "ForceMIG 200 Çok Fonksiyonlu Kaynak Makinesi", sku: "ZW30100000074", quantity: 6 }],
    createdAt: "2026-11-24T11:40:00+03:00", updatedAt: "2026-11-25T15:10:00+03:00",
  },
  {
    id: "q4", code: "TKL-2026-0004", status: "won",
    companyName: "Gebze Çelik Konstrüksiyon Ltd. Şti.", contactName: "Volkan Kurt", email: "volkan.kurt@example.com",
    phone: "+90 532 000 30 04", city: "Kocaeli",
    paymentPreference: "vadeli", termDays: 30,
    items: [{ productId: "p-ultimate-405-cel-mma", productName: "Ultimate 405 CEL MMA Elektrot Kaynak Makinesi", sku: "ZW30100000002", quantity: 3 }],
    createdAt: "2026-11-03T09:20:00+03:00", updatedAt: "2026-11-10T16:45:00+03:00",
  },
  {
    id: "q5", code: "TKL-2026-0005", status: "lost",
    companyName: "Akdeniz Tersanecilik A.Ş.", contactName: "Cem Aslan", email: "cem.aslan@example.com",
    phone: "+90 532 000 30 05", city: "Antalya",
    paymentPreference: "belirsiz",
    items: [{ productId: "p-multicut-105-cnc", productName: "Multicut 105 CNC Plazma Kesim Makinesi", sku: "ZW30100000042", quantity: 1 }],
    createdAt: "2026-10-20T14:05:00+03:00", updatedAt: "2026-10-28T10:30:00+03:00",
  },
];

export const warranties: WarrantyRecord[] = [
  {
    id: "w1", serialNumber: "ZW250-2026-004821", categorySlug: "mig-gazalti-kaynak-makineleri", productId: "p-ultimate-250-mtc",
    ownerName: "Ahmet Yılmaz", email: "bireysel@demo.com", phone: "+90 532 111 11 11",
    city: "İstanbul", postalCode: "34840", address: "Bağlarbaşı Mah. 12. Sok. No:5 D:8 Maltepe", sellerTaxNumber: "1112223334",
    registeredAt: "2026-04-20T12:00:00+03:00", expiresAt: "2028-04-20", extended: false,
  },
  {
    id: "w2", serialNumber: "ZWARC-2025-113407", categorySlug: "mma-ortulu-elektrod-kaynak-makineleri", productId: "p-forcearc-200-mma",
    ownerName: "Zeynep Arslan", email: "hobi@demo.com", phone: "+90 536 444 44 44",
    // Force serisi, Force bayisinin (Ostim Kaynak Ekipmanlari) faturasi, 30 gun icinde kayit: +1 yil (KARARLAR K-166).
    city: "Ankara", postalCode: "06370", address: "Ostim Cad. No:3 Yenimahalle", sellerTaxNumber: "3900000031",
    registeredAt: "2025-12-05T09:20:00+03:00", expiresAt: "2028-12-05", extended: true,
    proof: "invoice", check: "approved", purchaseDate: "2025-11-28", startsAt: "2025-12-05", invoiceNo: "OST2025000418",
    checkedAt: "2025-12-06T10:15:00+03:00", checkedBy: "Merkez servis · Murat Kaya",
  },
];
