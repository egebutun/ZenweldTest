import type { ProductReview } from "../types";

/**
 * ORNEK URUN DEGERLENDIRMELERI
 *
 * !! DEMO VERI — GERCEK MUSTERI YORUMU DEGILDIR !!
 * Gercek yorumlar geldiginde bu dosya bosaltilmalidir. Gercek bir
 * markanin sitesinde uydurma yorum yayinlamak hem yaniltici hem de
 * ticari uygulama mevzuati acisindan sorunludur.
 *
 * featured: true olanlar anasayfadaki kayan seritte gorunur.
 */
const STAMP = "2026-09-20T10:00:00+03:00";

function review(
  id: string,
  productId: string,
  authorName: string,
  rating: number,
  title: string,
  body: string,
  extra: Partial<ProductReview> = {},
): ProductReview {
  return {
    id,
    productId,
    authorName,
    rating,
    title,
    body,
    media: [],
    verifiedPurchase: true,
    approved: true,
    featured: false,
    createdAt: STAMP,
    ...extra,
  };
}

export const reviews: ProductReview[] = [
  // Her durumdan bir yorum (sahibinin karari).
  // Anasayfa seridinde, dogrulanmis alici.
  review("rv1", "p-ultimate-250-mtc", "Mehmet A.", 5, "Atölyede günlük kullanımda",
    "Üç aydır her gün kullanıyoruz, ark tutuşu çok stabil. Ayarları kolay; yeni başlayan çırak bile düzgün dikiş atabiliyor.",
    { featured: true }),
  // Yalnizca urun sayfasinda (anasayfa seridinde degil).
  review("rv4", "p-forcearc-200-mma", "Yusuf D.", 5, "Şantiyede iş görüyor",
    "Şantiyede kolayca taşıyorum, elektrot kaynağında ark çok kararlı. Şimdiye kadar hiç sorun çıkarmadı."),
  // Fotografli; urunu siteden almamis (dogrulanmis alici rozeti yok).
  review("rv8", "p-forcemig-200", "Okan S.", 4, "Küçük atölye için yeterli",
    "Gazaltı ve elektrot kaynağını aynı makinede yapabiliyorum. Hafif, servis aracına rahat sığıyor.",
    { featured: true, verifiedPurchase: false, media: [{ url: "/images/products/forcemig-200-2.webp", kind: "image" }] }),
  // Onay bekleyen (yonetim panelinde gorunur, sitede gorunmez).
  review("rv11", "p-ultimate-255-mma", "Kemal T.", 3, "Fena değil",
    "İşimi görüyor ama kablo biraz kısa geldi.",
    { approved: false }),
];
