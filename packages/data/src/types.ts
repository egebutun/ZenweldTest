/** Zenweld — paylasilan veri tipleri */

import type { CardProgram } from "./checkout";

/* ------------------------------------------------------------------ */
/* Kategori                                                            */
/* ------------------------------------------------------------------ */

export type TopLevelSection =
  | "ekipmanlar"
  | "guvenlik"
  | "aksesuarlar"
  | "dolgu-metalleri";

/**
 * Secenek tanimi (panelde Ürünler › Seçenek Tanımları): adi ve sirali
 * degerleri. Tanimlar tek yerde durur; kategoriler hangi tanimlarin
 * listelenecegini secer (Category.optionIds), urun secenekleri tanima ve
 * degere kimlikle baglanir. Kategori silinse ya da urun baska kategoriye
 * tasinsa da tanimlar ve bagli urunler bozulmaz.
 */
export interface OptionDefinition {
  id: string;
  /** Orn. "Soğutma", "Torç Uzunluğu" */
  name: string;
  values: OptionValue[];
  /** Son degisiklik ani; yalnizca veritabani modunda panelin okudugu kayitta dolu (KARARLAR K-99). */
  updatedAt?: string;
}

export interface OptionValue {
  /** Degerin ilk adindan uretilir ve degismez (urunler bu kimlige baglanir) */
  id: string;
  /** Orn. "4 m", "10'lu" */
  label: string;
}

export interface Category {
  id: string;
  /** Kategori tablosundaki numara (or. "1.2.3"). */
  code?: string;
  slug: string;
  section: TopLevelSection;
  /** Ust kategori slug'i (mega menude sol kolon) */
  group: string;
  name: string;
  description: string;
  icon?: string;
  /** Grup sayfasindaki kart gorseli; yoksa kategorinin ilk urununun fotografi */
  image?: string;
  order: number;
  /** Sayfanin altindaki tanitim metni ("... Hakkinda"); bossa gosterilmez */
  aboutText?: string;
  /**
   * Bu kategorideki urune secenek eklenirken listelenen tanimlar
   * (OptionDefinition kimlikleri). Yalnizca baglanti; tanimlar ortaktir.
   */
  optionIds?: string[];
  /**
   * Kategori sayfasindaki filtreler (Model Serisi, Çalışma Modu ...), sirayla.
   * Kategoriye ozeldir: ayni adli filtrenin degerleri kategoriye gore
   * degisir (TIG'de DC / AC/DC, MIG'de Standart / Puls). Urunun degerleri
   * Product.filterValues'tadir.
   */
  filters?: CategoryFilter[];
  seo?: SeoFields;
  /** Eski adresleri (tam yol): link, grup veya grubun linki degisince yeni adrese yonlenir */
  previousPaths?: string[];
  /** Son degisiklik ani; yalnizca veritabani modunda panelin okudugu kayitta dolu (KARARLAR K-99). */
  updatedAt?: string;
}

/** Kategori filtresi: ad ve sirali degerler. Degeri olmayan filtre sitede gorunmez. */
export interface CategoryFilter {
  /** Ilk addan uretilir ve degismez; sayfa adresinde kullanilir (?model-serisi=...) */
  id: string;
  /** Orn. "Model Serisi", "Fiziki Yapı" */
  name: string;
  /** Orn. "Portatif", "Kompakt"; kimlik ilk addan uretilir ve degismez */
  values: OptionValue[];
}

/** Urunun filtre degerleri: filtre kimligi -> isaretli deger kimlikleri (birden cok olabilir). */
export type ProductFilterValues = Record<string, string[]>;

/** Mega menude sol kolonda duran gruplar */
export interface CategoryGroup {
  id: string;
  /** Kategori tablosundaki numara (or. "1.2"). */
  code?: string;
  slug: string;
  section: TopLevelSection;
  name: string;
  /** Bolum sayfasindaki kart gorseli; yoksa gruptaki ilk urunun fotografi */
  image?: string;
  order: number;
  /** Grup sayfasindaki kisa aciklama; bossa kategori adlarindan uretilir */
  description?: string;
  /** Sayfanin altindaki tanitim metni ("... Hakkinda"); bossa gosterilmez */
  aboutText?: string;
  seo?: SeoFields;
  /** Eski adresleri (tam yol): link degisince yeni adrese yonlenir */
  previousPaths?: string[];
  /** Son degisiklik ani; yalnizca veritabani modunda panelin okudugu kayitta dolu (KARARLAR K-99). */
  updatedAt?: string;
}

/* ------------------------------------------------------------------ */
/* Urun                                                                */
/* ------------------------------------------------------------------ */

export interface SpecRow {
  label: string;
  value: string;
}

/* ------------------------------------------------------------------ */
/* Urun secenekleri (varyantlar)                                       */
/*                                                                     */
/* Ornek: bir TIG makinesinin Soğutma (Hava / Su) ve Torç Uzunluğu      */
/* (4 m / 8 m) secenekleri. Urun en fazla 3 secenek tanimi kullanir     */
/* (OptionDefinition); satilan her kombinasyon bir varyanttir (Su ·     */
/* 8 m). Ad ve sira tanimdan okunur; varyant yalnizca bu urune ozel     */
/* olanlari (kod, fiyat farki, farkli olan bilgiler) tutar. Satilmayan  */
/* kombinasyonun varyanti yoktur.                                       */
/* ------------------------------------------------------------------ */

export interface ProductVariant {
  /**
   * Varyantin urundeki kimligi (stok, sepet, teklif, ?secenek= linki).
   * Olusturuldugu andaki deger kimliklerinden uretilir ("su-sogutmali_8-m";
   * tek secenekli urunde degerin kimligi, "4-m") ve sonra degismez.
   */
  id: string;
  /** Kombinasyon: secenek tanimi kimligi -> deger kimligi; urunun her seceneginden bir deger */
  values: Record<string, string>;
  /** Varyantin kendi urun kodu (zorunlu, benzersiz) */
  sku: string;
  /** Ana fiyata eklenecek fark (KDV haric, TRY). Eksi de olabilir. */
  priceDeltaExVat: number;
  /** Yalnizca farkli olan teknik ozellikler: ayni etiketli satirin yerine gecer, yoksa eklenir */
  specOverrides?: SpecRow[];
  /** Bossa urunun kutu icerigi */
  inTheBox?: string[];
  /** Bossa urunun fotograflari */
  image?: string;
  /** Varyant onceden ayri bir urunken kullanilan linkler; bu varyantla acilir */
  previousSlugs?: string[];
}

export interface ProductOptions {
  /** Kullanilan secenek tanimlari (OptionDefinition kimlikleri), sayfadaki sirasiyla; en fazla 3 */
  optionIds: string[];
  variants: ProductVariant[];
}

export interface ProductImage {
  /** Uzak gorsel (Unsplash). Yuklenemezse markali SVG placeholder devreye girer. */
  url: string;
  alt: string;
}

export type WeldingProcess =
  | "MIG"
  | "MAG"
  | "TIG"
  | "MMA"
  | "PULSE"
  | "PLAZMA"
  | "MULTI";

/**
 * Urun indirimi. Normal fiyat urunde kalir; indirim yalnizca gecerlilik
 * suresi icinde uygulanir (bkz. packages/data/src/discount.ts).
 */
export interface ProductDiscount {
  /** Indirim orani (%), 1–90 */
  percent: number;
  /** Kampanya baslangici (ISO). Bos: kayit aninda baslar. */
  startsAt?: string;
  /** Kampanya bitisi (ISO). Bos: suresiz. */
  endsAt?: string;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  /** Model kodu, orn. "Z03.01.15" */
  modelCode?: string;
  /** Marka (orn. "Jasic"); bossa Zenweld. Arama motorlarina giden urun bilgisinde kullanilir. */
  brand?: string;
  section: TopLevelSection;
  categorySlug: string;
  processes: WeldingProcess[];
  shortDescription: string;
  description: string;
  /**
   * KDV haric NORMAL fiyat (TRY) — indirimsiz, yonetim panelinde girilen.
   * Musterinin odedigi fiyat icin salePriceExVat() kullanilir; kampanya
   * varsa indirim orada uygulanir.
   */
  priceExVat: number;
  vatRate: number;
  currency: "TRY";
  images: ProductImage[];
  specs: SpecRow[];
  /** "Kutu Icerigi" maddeleri */
  inTheBox: string[];
  highlights: string[];
  /**
   * Kampanya / indirim. Gecerli oldugu surece urun indirimli fiyatla
   * gosterilir ve anasayfadaki "Hot Sale" bolumune kendiliginden girer;
   * suresi bitince kendiliginden cikar. Ayrica isaretlemeye gerek yok.
   */
  discount?: ProductDiscount;
  /**
   * Secenekli urunler (orn. 3 m / 5 m torc). Secim fiyati, urun kodunu,
   * teknik ozellikleri ve bayi bulunurlugunu degistirebilir.
   */
  options?: ProductOptions;
  /**
   * Kategori filtrelerindeki degerleri (Category.filters). Yalnizca kendi
   * kategorisinin filtrelerine ait degerler tutulur; secenekli urunde deger
   * urune baglidir, secenege degil.
   */
  filterValues?: ProductFilterValues;
  /**
   * Kategori icindeki sira (panelde "Sıra"): kategori sayfasindaki "Önerilen"
   * siralama ve kategori kartindaki gorsel buna gore. Kucuk numara once;
   * bos olan sona, esitler ada gore.
   */
  order?: number;
  manualUrl?: string;
  warrantyMonths: number;
  createdAt: string;
  updatedAt: string;
  active: boolean;
  /**
   * Satistan kalkti (KARARLAR K-169): yayinda olmayan eski model; garanti
   * kaydi, servis talebi ve servis panelindeki elden kayitta yine
   * secilebilir. Hic yayinlanmamis taslakta bos.
   */
  discontinued?: boolean;
  /** Arama motoru bilgileri; bos alanlarda otomatik deger kullanilir */
  seo?: SeoFields;
  /** Urunun eski adresleri (slug): link degisince eski adres yenisine yonlenir */
  previousSlugs?: string[];
}

/** Sabit sayfalarin (Hakkimizda, SSS ...) panelden degistirilen alanlari. */
export type PageSeoFields = Pick<SeoFields, "title" | "description"> & {
  /** Panel (veritabani modu): son degisiklik ani; ayni anda duzenleme denetimi icin. */
  updatedAt?: string;
};

/** Panelin SEO sekmesi: urun, blog yazisi, haber ve etkinlik. */
export interface SeoFields {
  /** Sayfa basligi (tam haliyle; bossa otomatik, orn. "Urun adi | ZENWELD") */
  title?: string;
  /** Arama sonucunda basligin altindaki aciklama (bossa kisa aciklama/ozet) */
  description?: string;
  /** Site aramasinda ve keywords etiketinde kullanilir */
  keywords?: string[];
}

/* ------------------------------------------------------------------ */
/* Bayiler (fiziksel satis noktalari)                                  */
/* ------------------------------------------------------------------ */

export type DealerBadge = "yetkili-satici" | "yetkili-servis";

export interface Dealer {
  id: string;
  name: string;
  city: string;
  district: string;
  address: string;
  phone: string;
  whatsapp?: string;
  lat: number;
  lng: number;
  badges: DealerBadge[];
  workingHours: string;
  /**
   * Bayinin online magazasi (Online Saticilar'daki kaydi). Varsa bayinin stok
   * dosyasindaki Link sutunu da okunur; urunler hem haritada hem bu
   * magazanin online satici kartinda gorunur. Bir magaza yalnizca bir
   * bayiye baglanabilir (bkz. saveDealer).
   */
  retailerId?: string;
  /**
   * Force bayisi: Force sayfasindaki Turkiye haritasinda; bayi haritalarinda
   * F harfli isaretle ve listede "Force Bayi" rozetiyle (KARARLAR K-115, K-163).
   */
  forceDealer: boolean;
  /**
   * Force yetkilileri (KARARLAR K-164): sitede yalnizca Force bayisinin
   * kartinda, panelde verilen sirayla; en fazla FORCE_CONTACT_LIMIT. Yoksa bos.
   */
  forceContacts?: ForceContact[];
  /**
   * Vergi kimlik numarasi (10 ya da 11 hane). Sitede gosterilmez; SAP'taki
   * satis kaydinin alicisi ve musteri faturasindaki satici bu numarayla
   * bayiyle eslesir (KARARLAR K-132).
   */
  taxNumber?: string;
  active: boolean;
  /** Son degisiklik ani; yalnizca veritabani modunda panelin okudugu kayitta dolu (KARARLAR K-99). */
  updatedAt?: string;
}

/** Force bayisinin yetkilisi (KARARLAR K-164). */
export interface ForceContact {
  id: string;
  name: string;
  /** Gorevi ("Force Satış Sorumlusu" gibi); bos olabilir */
  title: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  /** Yoksa sitede ad soyadin bas harfleri */
  photoUrl?: string;
}

/* ------------------------------------------------------------------ */
/* Online saticilar (e-ticaret siteleri)                               */
/* ------------------------------------------------------------------ */

export interface Retailer {
  id: string;
  name: string;
  /** Site ana sayfasi */
  websiteUrl: string;
  /** Logo yerine kullanilacak kisa metin (logo dosyasi yoksa) */
  logoText: string;
  logoUrl?: string;
  /** Zenweld'in kendi online magazasi mi (urun sayfasinda kirmizi rozetle en basta) */
  isOwnStore: boolean;
  city?: string;
  active: boolean;
  /** Son degisiklik ani; yalnizca veritabani modunda panelin okudugu kayitta dolu (KARARLAR K-99). */
  updatedAt?: string;
}

/* ------------------------------------------------------------------ */
/* Stok — bayi ve online satici stoklari (bkz. docs/STOK.md)           */
/* ------------------------------------------------------------------ */

export type StockSourceType = "dealer" | "retailer";

/**
 * Bir stok listesindeki bir urun satiri. Bayiler ve saticilar her gun
 * kod + adet (+ fiyat, link) listesi gonderir; liste panelden yuklenir.
 * Sitede "stokta" sayilmasi icin: adet > 0 ve kayit, panelde ayarlanan gun
 * sayisindan (settings.stock.staleDays) eski olmamali.
 */
export interface StockRow {
  productId: string;
  /** Secenekli urunde varyantin kimligi; bos ise urunun tum varyantlari. */
  variantId?: string;
  /** Dosyadaki kod (bizim SKU ya da bayinin kendi kodu) */
  sku: string;
  quantity: number;
  /** Bayinin/saticinin satis fiyati (KDV dahil). Sitede gosterilmez. */
  price?: number;
  /**
   * Urunun saticinin sitesindeki sayfasi. Online satici kartinda bu linke
   * gidilir; link yoksa satici o urunde gosterilmez.
   */
  url?: string;
  updatedAt: string;
}

/**
 * Bayi stogu (DB: dealer_stock). Urun sayfasindaki "Stoktaki Bayileri Gor"
 * haritasi buradan gelir. Bayinin online magazasi varsa (Dealer.retailerId)
 * linkli satirlar o magazanin online satici kartinda da gorunur; bu
 * bayiler tek dosya gonderir.
 */
export interface DealerStock extends StockRow {
  dealerId: string;
}

/** Online satici stogu (DB: retailer_stock). Bir bayiye bagli olmayan saticilar. */
export interface RetailerStock extends StockRow {
  retailerId: string;
}

/** Stok dosyasi yuklemesi, elle duzeltme ya da geri alma kaydi (DB: stock_imports). */
export interface StockImport {
  id: string;
  sourceType: StockSourceType;
  sourceId: string;
  kind: "file" | "manual" | "revert";
  fileName?: string;
  createdAt: string;
  /** Islemi yapan yonetici */
  createdBy?: string;
  /** Elle duzeltmelerde degisikligin aciklamasi */
  note?: string;
  summary: StockImportSummary;
  /** Geri alma icin: islemden onceki stok satirlari (son yuklemelerde tutulur) */
  previous?: StockRow[];
  /** Geri alindiysa zamani */
  revertedAt?: string;
}

export interface StockImportSummary {
  /** Dosyadaki veri satiri sayisi */
  rows: number;
  matched: number;
  unmatched: number;
  invalid: number;
  /** Stoga giren (0 -> adet) */
  added: number;
  /** Adedi ya da fiyati/linki degisen */
  changed: number;
  /** Stoktan cikan (adet -> 0 ya da dosyada yok) */
  zeroed: number;
}

/**
 * Zenweld depo stogu: SAP'in "kullanilabilir stok" gorunumundeki bir kalem
 * (DB: warehouse_stock, KARARLAR K-82). Sunucu gorunumu duzenli araliklarla
 * okuyup yazar; demoda ornek veridir. Urun ve secenek kodlariyla eslesmesi:
 * packages/data/src/warehouse.ts.
 */
export interface WarehouseStockRow {
  /** SAP kalem kodu (bosluksuz, buyuk harf) */
  sapItemCode: string;
  /** SAP'taki kalem adi */
  itemName?: string;
  /** Kullanilabilir stok */
  quantity: number;
  /** SAP'tan okundugu an */
  syncedAt: string;
}

/* ------------------------------------------------------------------ */
/* Kuponlar (KARARLAR K-85, IS-KURALLARI › Kuponlar)                    */
/* ------------------------------------------------------------------ */

export type CouponDiscountType = "percent" | "amount";

export interface Coupon {
  id: string;
  /** Musterinin yazdigi kod: buyuk harf, harf/rakam/tire (bkz. normalizeCouponCode) */
  code: string;
  /** Panelde tanimak icin ad ya da not */
  name?: string;
  /** Yuzde ya da sabit TL */
  discountType: CouponDiscountType;
  /** Yuzde (1-100) ya da TL (KDV dahil); tam sayi */
  discountValue: number;
  /** En az sepet tutari: urunlerin KDV dahil toplami (kargo ve kupon haric) */
  minCartTotal?: number;
  /** Bossa hemen gecerli */
  startsAt?: string;
  /** Bossa suresiz */
  endsAt?: string;
  /** Toplam kullanim siniri; bossa sinirsiz */
  totalUsageLimit?: number;
  /** Uye basina kullanim siniri; bossa sinirsiz */
  perUserLimit?: number;
  /** "all": butun urunler; "targets": yalnizca productIds ve categoryIds */
  scope: "all" | "targets";
  productIds: string[];
  /** Kategori kimlikleri (Category.id); kategorideki butun urunler */
  categoryIds: string[];
  /**
   * Kimler kullanabilir: "all" herkes; "customers" yalnizca customerEmails'teki
   * e-postayla giris yapan uye (kisiye ozel kupon, KARARLAR K-86)
   */
  audience: "all" | "customers";
  /** Kisiye ozel kuponun e-posta adresleri (kucuk harf); audience "all" ise bos */
  customerEmails: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Kuponun kullanildigi siparis (DB: coupon_redemptions). */
export interface CouponRedemption {
  id: string;
  couponId: string;
  /** Kopya */
  couponCode: string;
  userId?: string;
  orderId: string;
  /** Uygulanan indirim (KDV dahil) */
  discountAmount: number;
  createdAt: string;
  /** Siparis iptal edilince dolar; kullanim sinirlarinda sayilmaz */
  releasedAt?: string;
}

/** Bayinin kendi urun kodu -> bizim urunumuz (DB: sku_aliases). */
export interface SkuAlias {
  sourceId: string;
  /** Bayinin dosyasindaki kod (buyuk harf, bosluksuz saklanir) */
  code: string;
  productId: string;
  variantId?: string;
}

/* ------------------------------------------------------------------ */
/* Kullanicilar                                                        */
/* ------------------------------------------------------------------ */

export type UserRole = "individual" | "business" | "admin";
export type UserStatus = "active" | "suspended";

export interface User {
  id: string;
  role: UserRole;
  status: UserStatus;
  email: string;
  /** Demo amacli basit hash */
  passwordHash: string;
  firstName: string;
  lastName: string;
  phone: string;
  /** Kurumsal hesaplar icin */
  companyName?: string;
  taxOffice?: string;
  taxNumber?: string;
  sector?: string;
  city?: string;
  createdAt: string;
  lastLoginAt?: string;
  newsletter: boolean;
  /** Son degisiklik ani; yalnizca veritabani modunda panelin okudugu uyede (K-99) */
  updatedAt?: string;
  /**
   * E-posta dogrulanmadiysa false (yalnizca veritabani modu; KARARLAR K-184).
   * Yoksa dogrulanmis sayilir: demo modunda dogrulama yoktur.
   */
  emailVerified?: false;
}

export interface Address {
  id: string;
  userId: string;
  title: string;
  fullName: string;
  phone: string;
  city: string;
  district: string;
  line: string;
  isDefault: boolean;
}

/* ------------------------------------------------------------------ */
/* Teklifler ve siparisler                                             */
/* ------------------------------------------------------------------ */

export type QuoteStatus = "new" | "reviewing" | "sent" | "won" | "lost";
export type PaymentPreference = "vadeli" | "cek" | "havale" | "belirsiz";

interface QuoteItem {
  productId: string;
  productName: string;
  /** Teklif anindaki urun kodu (secenekli urunde secenegin kodu) */
  sku?: string;
  /** Teklif anindaki secenekler, orn. "Soğutma: Su Soğutmalı · Torç Uzunluğu: 8 m" */
  variantLabel?: string;
  quantity: number;
  note?: string;
}

export interface Quote {
  id: string;
  code: string;
  userId?: string;
  status: QuoteStatus;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  taxNumber?: string;
  city: string;
  paymentPreference: PaymentPreference;
  termDays?: number;
  items: QuoteItem[];
  message?: string;
  assignedTo?: string;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

/* ------------------------------------------------------------------ */
/* Online siparisler (ana sitedeki magaza)                             */
/*                                                                     */
/* Siparisi yalnizca uye musteriler verir. Akis:                       */
/*   kartla odeme   -> preparing                                       */
/*   havale/EFT     -> awaiting_payment -> (odeme alindi) preparing    */
/*   preparing -> shipped (kargo firmasi + takip no) -> delivered      */
/* Her durum degisikligi history'ye yazilir; musteri Hesabim >         */
/* Siparislerim'de bu zaman cizelgesini gorur.                         */
/* ------------------------------------------------------------------ */

export type OrderStatus =
  | "awaiting_payment"
  | "preparing"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface OrderItem {
  productId: string;
  productName: string;
  sku: string;
  /** Secili secenekler, orn. "Soğutma: Su Soğutmalı · Torç Uzunluğu: 8 m" */
  variantLabel?: string;
  quantity: number;
  /** Siparis anindaki birim fiyat (KDV haric, indirim uygulanmis) */
  unitPriceExVat: number;
  vatRate: number;
  /** Siparis anindaki birim fiyat (KDV dahil) */
  unitPrice: number;
  /**
   * Kupon indiriminin bu satira dusen payi (satirin tamami icin, KDV dahil).
   * Iadede musteriye odenecek tutar bu pay dusulerek bulunur. Kupon yoksa bos.
   */
  couponDiscount?: number;
}

export interface OrderAddress {
  fullName: string;
  phone: string;
  city: string;
  district: string;
  line: string;
}

/** Fatura bilgileri (e-Arsiv / e-Fatura icin). */
export interface OrderInvoice {
  type: "individual" | "corporate";
  /** Bireysel: ad soyad */
  fullName?: string;
  /** Bireysel: T.C. kimlik no */
  tcKimlikNo?: string;
  /** Kurumsal */
  companyName?: string;
  taxOffice?: string;
  taxNumber?: string;
  address: OrderAddress;
}

export type PaymentMethod = "card" | "transfer";

/** Kart ve havalede ortak: odeme alindigi an. */
interface PaymentCommon {
  /** Odeme alindigi an. Havalede yonetici "Odeme alindi" deyince dolar. */
  paidAt?: string;
}

/** Kartla odeme: kartin ve cekimin bilgileri; havalenin son odeme tarihi yok. */
export interface CardPayment extends PaymentCommon {
  method: "card";
  /** Taksit sayisi (1 = tek cekim) */
  installments?: number;
  /** "Visa", "Mastercard", "Troy" */
  cardBrand?: string;
  /** Banka kart programi (Bonus, World ...) */
  cardProgram?: string;
  cardLast4?: string;
  /** Cekimin yapildigi POS (siparis anindaki adi ve komisyon orani saklanir) */
  posId?: string;
  posName?: string;
  /** Bankanin bu cekimden kestigi komisyon (%), siparis anindaki firma taksit orani */
  commissionPercent?: number;
  dueAt?: undefined;
}

/** Havale/EFT: son odeme tarihi; kart alanlari yok. */
export interface TransferPayment extends PaymentCommon {
  method: "transfer";
  /** Bu tarihe kadar odenmezse siparis iptal edilir. */
  dueAt?: string;
  installments?: undefined;
  cardBrand?: undefined;
  cardProgram?: undefined;
  cardLast4?: undefined;
  posId?: undefined;
  posName?: undefined;
  commissionPercent?: undefined;
}

/**
 * Siparisin odemesi: ya kart ya havale (kod incelemesi 4. parca). Iki
 * yontemin alanlari birlikte tasinamaz; method'a bakilarak ayrilir.
 */
export type OrderPayment = CardPayment | TransferPayment;

export interface OrderShipment {
  carrier: string;
  trackingNumber: string;
  shippedAt: string;
  deliveredAt?: string;
}

/** Sipariste kullanilan kupon (siparis anindaki kopya). */
interface OrderCoupon {
  couponId: string;
  code: string;
  /** Uygulanan indirim (KDV dahil) */
  discount: number;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  at: string;
  note?: string;
}

export interface Order {
  id: string;
  code: string;
  /** Siparisi veren uye; uye hesabini sildiyse bos (kopya bilgiler kalir; Not 3.6) */
  userId?: string;
  status: OrderStatus;
  customerName: string;
  email: string;
  phone: string;
  shippingAddress: OrderAddress;
  invoice: OrderInvoice;
  items: OrderItem[];
  /** Urunler toplami (KDV dahil, kupon oncesi) */
  subtotal: number;
  /** Kullanilan kupon; indirim subtotal'dan dusulur (IS-KURALLARI › Kuponlar) */
  coupon?: OrderCoupon;
  /** Urunlere odenen tutar (subtotal - kupon) icindeki KDV (bilgi amacli) */
  vat: number;
  /** Kargo ucreti (KDV dahil); esigin uzerinde 0 */
  shipping: number;
  /** Taksitli odemede vade farki */
  installmentFee: number;
  /** Musterinin odedigi toplam */
  total: number;
  payment: OrderPayment;
  shipment?: OrderShipment;
  history: OrderStatusEvent[];
  customerNote?: string;
  /** Yalnizca yonetim panelinde gorunur */
  adminNote?: string;
  /** SAP'a aktarimin durumu; yalnizca veritabani modunda panelin okudugu sipariste (K-108) */
  sapExport?: OrderSapExport;
  /** Musteri on bilgilendirme formu ve mesafeli satis sozlesmesini onayladi */
  termsAcceptedAt: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Siparisin SAP'a aktarimi (KARARLAR K-84, K-108): bekliyor, gonderildi,
 * basarisiz (deneme hakki bitti) ya da atlandi (gonderilmeden iptal edildi).
 */
export interface OrderSapExport {
  status: "pending" | "sent" | "failed" | "skipped";
  attempts: number;
  /** Bekleyen siparisin en erken gonderilecegi an */
  nextAttemptAt?: string;
  /** SAP'in verdigi belge numarasi */
  sapDocNo?: string;
  lastError?: string;
  sentAt?: string;
}

/* ------------------------------------------------------------------ */
/* Icerik                                                              */
/* ------------------------------------------------------------------ */

export interface BlogPost {
  id: string;
  /** Adres parcasi: /blog/<slug> */
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  coverUrl: string;
  category: string;
  author: string;
  publishedAt: string;
  /**
   * Yayinda mi? Yonetim panelinden kapatilan yazi sitede gorunmez. Eski kayitlarda alan yoksa yayinda sayilir.
   */
  active?: boolean;
  seo?: SeoFields;
  /** Eski adresler: link degisince eski adres yenisine yonlenir */
  previousSlugs?: string[];
  /** Son degisiklik ani; yalnizca veritabani modunda panelin okudugu kayitta dolu (KARARLAR K-99). */
  updatedAt?: string;
}

/* ------------------------------------------------------------------ */
/* Urun degerlendirmeleri                                              */
/* ------------------------------------------------------------------ */

/** Yoruma eklenen gorsel ya da video. */
export interface ReviewMedia {
  /** data: URL ya da dosya yolu */
  url: string;
  kind: "image" | "video";
}

export interface ProductReview {
  id: string;
  productId: string;
  /** Yorumu yazan uyenin id'si; uye degilse bos. */
  userId?: string;
  authorName: string;
  /** 1 - 5 arasi yildiz */
  rating: number;
  title?: string;
  body: string;
  media: ReviewMedia[];
  /** Urunu gercekten satin almis mi (dogrulanmis alici rozeti). */
  verifiedPurchase?: boolean;
  /** Yonetim panelinde onaylandi mi; yalnizca onaylilar yayinda. */
  approved: boolean;
  /** Anasayfadaki kayan seritte gosterilsin mi (en fazla 10 tane). */
  featured: boolean;
  createdAt: string;
  /**
   * Son degisiklik ani. Yalnizca veritabani modunda panelin okudugu kayitta
   * dolu (ayni kaydi iki yonetici duzenlerse; KARARLAR K-99).
   */
  updatedAt?: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  topic: "genel" | "garanti" | "siparis" | "teknik";
  /** Son degisiklik ani; yalnizca veritabani modunda panelin okudugu kayitta dolu (KARARLAR K-99). */
  updatedAt?: string;
}

/* ------------------------------------------------------------------ */
/* Belgeler — Kesfet > Diger: MSDS, Ultimate Kaynak Rehberi,            */
/* Parti Sertifikalari (panelden yuklenir, sitede liste)                */
/* ------------------------------------------------------------------ */

export type DocumentSection = "msds" | "kaynak-rehberi" | "parti-sertifikalari";

/** Belge sayfasinin panelden duzenlenen basligi ve aciklamasi. */
export interface DocumentPage {
  section: DocumentSection;
  title: string;
  subtitle: string;
  /** Panel (veritabani modu): son degisiklik ani; ayni anda duzenleme denetimi icin. */
  updatedAt?: string;
}

export interface DocumentFile {
  id: string;
  section: DocumentSection;
  title: string;
  /** Belgenin ait oldugu urun (istege bagli) */
  productId?: string;
  /** Yalnizca parti sertifikalari: parti / lot numarasi */
  lotNumber?: string;
  fileName: string;
  mimeType: string;
  /** Bayt; adresi girilen belgede bilinmez (0) */
  size: number;
  /**
   * Dosyanin icerigi nerede: demoda tarayicinin dosya deposundaki anahtar
   * (bkz. packages/store/src/files.ts). Veritabani modunda dosya deposu
   * gelene kadar dosyanin adresi ("https://…"; KARARLAR K-104,
   * content-rules.ts › isDocumentAddress).
   */
  fileKey: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/* ------------------------------------------------------------------ */
/* Etkinlikler (fuarlar, sponsorluklar)                                */
/* ------------------------------------------------------------------ */

export interface ZenweldEvent {
  id: string;
  slug: string;
  /** Etkinlik adi (fuar adi) */
  title: string;
  /** Kart uzerinde gorunen kisa aciklama */
  summary: string;
  /** Detay sayfasindaki uzun metin */
  description: string;
  /** ISO tarih: "2025-06-16" */
  startDate: string;
  endDate: string;
  /** Etkinlik mekani, orn. "Istanbul Fuar Merkezi" */
  venue: string;
  city: string;
  country: string;
  /** Kart basligindaki etkinlik logosu */
  logoUrl: string;
  /** Detay sayfasindaki fotograf galerisi */
  images: string[];
  websiteUrl?: string;
  active: boolean;
  seo?: SeoFields;
  /** Eski adresler: link degisince eski adres yenisine yonlenir */
  previousSlugs?: string[];
  /** Son degisiklik ani; yalnizca veritabani modunda panelin okudugu kayitta dolu (KARARLAR K-99). */
  updatedAt?: string;
}

/* ------------------------------------------------------------------ */
/* Haberler                                                            */
/* ------------------------------------------------------------------ */

export interface NewsItem {
  id: string;
  /** Adres parcasi: /haberler/<slug> */
  slug: string;
  title: string;
  summary: string;
  body: string;
  /** Kart ve haber basindaki ana gorsel */
  coverUrl: string;
  /** Haber sayfasindaki fotograf galerisi (etkinliklerdeki gibi) */
  images: string[];
  publishedAt: string;
  active: boolean;
  seo?: SeoFields;
  /** Eski adresler: link degisince eski adres yenisine yonlenir */
  previousSlugs?: string[];
  /** Son degisiklik ani; yalnizca veritabani modunda panelin okudugu kayitta dolu (KARARLAR K-99). */
  updatedAt?: string;
}

/**
 * Garantinin dayanagi (KARARLAR K-133): Zenweld'in dogrudan sattigi
 * makinede SAP satis kaydi, bayiden alinan makinede musterinin faturasi.
 */
type WarrantyProof = "sap" | "invoice";
/**
 * Fatura Kontrol durumu (adim 2.3; KARARLAR K-133, K-142): onayli, kontrol
 * bekliyor, reddedildi (garanti gecersiz) ya da musteriden yeni fatura
 * istendi.
 */
export type WarrantyCheck = "approved" | "pending" | "rejected" | "invoice-requested";

/** Garanti kaydindaki fatura dosyasi (fotograf ya da PDF). */
export interface WarrantyInvoiceFile {
  /** Demo modunda dosyanin kendisi (data:); veritabani modunda yetkiyle acilan adres */
  url: string;
  name: string;
  /** Bayt */
  size: number;
}

export interface WarrantyRecord {
  id: string;
  serialNumber: string;
  /** Urun kategorisi (slug) */
  categorySlug: string;
  /** Model (urun) */
  productId: string;
  ownerName: string;
  email: string;
  phone: string;
  city: string;
  postalCode: string;
  address: string;
  /** Urunu satan firmanin vergi kimlik numarasi; Zenweld'in dogrudan satisinda bos */
  sellerTaxNumber: string;
  /** Kayit ani. Eski kayitta (dayanagi yok) garanti kayit gununden baslar. */
  registeredAt: string;
  expiresAt: string;
  extended: boolean;
  /** Garantinin dayanagi; yoksa 2.2'den (faturali kayit) onceki kayit: "Eski kayıt" */
  proof?: WarrantyProof;
  /** Fatura Kontrol durumu; eski kayitta yok */
  check?: WarrantyCheck;
  /** Fatura tarihi ya da dogrudan satista SAP satis tarihi (YYYY-AA-GG) */
  purchaseDate?: string;
  /** Garanti baslangici (YYYY-AA-GG): 30 gun icinde kayitta kayit gunu, gec kayitta fatura tarihi */
  startsAt?: string;
  invoiceNo?: string;
  invoiceFile?: WarrantyInvoiceFile;
  /** Fatura Kontrol kararinin notu: ret nedeni ya da musteriden istenen (musteri gorur) */
  checkNote?: string;
  /** Kararin ani */
  checkedAt?: string;
  /** Karari veren: "Yönetici · Ad" ya da "Merkez servis · Ad" */
  checkedBy?: string;
  /**
   * Son degisiklik ani. Yalnizca veritabani modunda panelin okudugu kayitta
   * dolu (ayni kaydi iki yonetici duzenlerse; KARARLAR K-99).
   */
  updatedAt?: string;
}

/* ------------------------------------------------------------------ */
/* Hakkimizda sayfasi ve satis temsilcileri (yonetim panelinden)       */
/* ------------------------------------------------------------------ */

/*
 * HAKKIMIZDA (KARARLAR K-45, K-160)
 *
 * Sayfanin bolumleri ve sirasi sabittir (tasarim bozulmasin); her yazi,
 * madde, rakam, yil, adres ve gorsel panelden degisir. Bos birakilan
 * bolum sitede gosterilmez.
 */

/** Dugme ya da kart baglantisi; adres sitenin icindedir ("/" ile baslar). */
interface AboutLink {
  label: string;
  href: string;
}

/** Rakam kutusu ("25+" / "yıllık sektör deneyimi"). */
interface AboutStat {
  id: string;
  value: string;
  label: string;
}

/** Baslikli kisa madde (cozum ortakligi, degerler). */
export interface AboutItem {
  id: string;
  title: string;
  text: string;
}

/** "Ne sunuyoruz" karti; baglantisi istege bagli. */
interface AboutCard extends AboutItem {
  href?: string;
}

/** Zaman cizelgesinde bir yil. */
interface AboutMilestone {
  id: string;
  year: string;
  text: string;
}

/** Tesis karti (Istanbul merkez, Izmir fabrika). */
interface AboutSite {
  id: string;
  label: string;
  title: string;
  text: string;
  address: string;
}

/** Aciklamali fotograf (tesislerin altindaki fotograflar). */
interface AboutPhoto {
  id: string;
  url: string;
  caption: string;
}

/** Bolum basligi: ustteki kucuk etiket ve baslik. */
export interface AboutHeading {
  eyebrow: string;
  title: string;
}

export interface AboutContent {
  /** Ust bolum: baslik sayfanin tek H1'i; gorsel sayfanin ilk ekranindaki en buyuk icerik. */
  hero: AboutHeading & { text: string; primary: AboutLink; secondary: AboutLink; image?: string; imageAlt: string };
  stats: AboutStat[];
  /** Biz kimiz: metin (bos satir yeni paragraf) ve vurgu kutusu. */
  story: AboutHeading & { body: string; image?: string; imageAlt: string; highlight: AboutHeading & { text: string } };
  /** Ne sunuyoruz: giris paragrafi, genis gorsel ve kartlar. */
  offer: AboutHeading & { intro: string; image?: string; imageAlt: string; cards: AboutCard[] };
  journey: AboutHeading & { items: AboutMilestone[] };
  partnership: AboutHeading & { intro: string; items: AboutItem[] };
  facilities: AboutHeading & { image?: string; imageAlt: string; sites: AboutSite[]; photos: AboutPhoto[] };
  vision: { eyebrow: string; text: string };
  mission: { eyebrow: string; text: string };
  values: AboutHeading & { items: AboutItem[] };
  updatedAt: string;
}

/* ------------------------------------------------------------------ */
/* Form kayitlari: bayilik basvurusu, mesaj (K-100, K-109)            */
/* ------------------------------------------------------------------ */

/** Bayilik basvurusu (sitedeki Bayimiz Olun formu). */
export interface DealerApplication {
  id: string;
  status: "new" | "reviewing" | "approved" | "rejected";
  companyName: string;
  taxInfo?: string;
  city?: string;
  sector?: string;
  yearsInSector?: string;
  brands?: string;
  hasShowroom?: boolean;
  hasService?: boolean;
  contactName?: string;
  email: string;
  phone?: string;
  message?: string;
  userId?: string;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

/** Iletisim formu ya da urun sayfasindaki destek sorusu. */
export interface SupportMessage {
  id: string;
  type: "iletisim" | "urun-destek";
  status: "new" | "read" | "answered";
  name?: string;
  email?: string;
  phone?: string;
  subject?: string;
  message: string;
  productId?: string;
  productName?: string;
  productSku?: string;
  pageUrl?: string;
  userId?: string;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

/** Kesfet > Satis Temsilcilerimiz */
export interface SalesRep {
  id: string;
  name: string;
  /** Sorumlu oldugu bolge veya gorevi ("Ege Bolge", "Demo ve Satis Sonrasi ...") */
  region: string;
  phone: string;
  email: string;
  photoUrl?: string;
  /** Listede siralama (kucuk olan once) */
  order: number;
  active: boolean;
  /** Son degisiklik ani; yalnizca veritabani modunda panelin okudugu kayitta dolu (KARARLAR K-99). */
  updatedAt?: string;
}

/* ------------------------------------------------------------------ */
/* Yasal metinler (alt bilgideki Politikalar & Yasal)                  */
/* ------------------------------------------------------------------ */

/**
 * Yonetim panelinden duzenlenen yasal metin. Sayfanin adresi sabittir
 * (id -> adres eslemesi: packages/data/src/legal.ts); baslik ve metin
 * panelden degisir.
 */
export interface LegalPage {
  id: string;
  title: string;
  /** Bicimlendirme haberlerle ayni: "## ara baslik", "- madde", "**kalin**" */
  body: string;
  updatedAt: string;
}

/* ------------------------------------------------------------------ */
/* Iade (cayma) talepleri (Hesabim > Siparislerim)                     */
/* ------------------------------------------------------------------ */

export type ReturnRequestStatus = "new" | "reviewing" | "approved" | "rejected";
export type ReturnReason = "changed_mind" | "defective" | "wrong_item" | "other";

/** Iade edilen siparis satiri; siparis anindaki bilgilerin kopyasi. */
interface ReturnRequestItem {
  /** Siparisin items dizisindeki sirasi (0'dan) */
  line: number;
  productId: string;
  productName: string;
  sku: string;
  variantLabel?: string;
  quantity: number;
}

/** Uyenin (bireysel ya da kurumsal) teslim edilen siparisi icin actigi iade talebi (DB: return_requests). */
export interface ReturnRequest {
  id: string;
  /** IAD-<yil>-<4 hane> */
  code: string;
  orderId: string;
  orderCode: string;
  /** Talebi acan uye; uye hesabini sildiyse bos (Not 3.6) */
  userId?: string;
  customerName: string;
  email: string;
  phone: string;
  items: ReturnRequestItem[];
  reason: ReturnReason;
  note?: string;
  status: ReturnRequestStatus;
  /** Yalnizca yonetim panelinde gorunur */
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

/* ------------------------------------------------------------------ */
/* Servis talepleri (Destek ve Garanti > Servis Talebi)                */
/* ------------------------------------------------------------------ */

export type ServiceReason = "kurulum" | "bakim" | "onarim" | "egitim";
/** Yetkili servis atanmasi bekleniyor → Yetkili servis atandi → Tamamlandi (KARARLAR K-117) */
/**
 * Servis talebinin durumu (teknik servis modulu, 3. asama; KARARLAR K-134):
 * Talep alindi (servis atanmamis) → Servise atandi (servisin yaniti
 * bekleniyor) → Servis ustlendi → Inceleniyor → Islemde → Tamamlandi; ya da
 * Iptal. Kurallar: packages/data/src/service-flow.ts.
 */
export type ServiceRequestStatus = "received" | "assigned" | "accepted" | "inspecting" | "price-pending" | "in-progress" | "done" | "cancelled";

/** Talebi acan: musteri (site formu) ya da servis (elden getirilen makine). */
type ServiceRequestOrigin = "site" | "service";

/** Talepteki bir degisiklik: kim, ne zaman, ne yapti (KARARLAR K-134). */
export interface ServiceRequestEvent {
  at: string;
  /** "Müşteri", "Yönetici · Ad", "<servis noktası> · Ad" ya da "Sistem" */
  actor: string;
  action:
    | "created"
    | "assigned"
    | "accepted"
    | "rejected"
    | "status"
    | "transferred"
    | "cancelled"
    /** Ucret onayi (5.2; K-153): liste onaya gonderildi, onaylandi, reddedildi; ret sonrasi onarmadan kapatildi */
    | "price-sent"
    | "price-approved"
    | "price-rejected"
    | "closed-unrepaired";
  /** Degisiklikten sonraki durum */
  status: ServiceRequestStatus;
  /** Ilgili servis noktasi: bayi kimligi ya da "merkez" */
  point?: string;
  /** Ret nedeni, iptal nedeni, devir notu */
  note?: string;
}

/**
 * Talebin servis noktasi: ya merkez servis (serviceCenter) ya bir yetkili
 * servis (serviceDealerId) ya da henuz atanmamis; ikisi birden olamaz (kod
 * incelemesi 4. parca; veritabaninda service_requests_point kurali).
 */
export type ServiceRequestPoint =
  | { serviceCenter: true; serviceDealerId?: undefined }
  | { serviceCenter?: false; serviceDealerId?: string };

/** Servis talebinin nokta disindaki alanlari. */
export interface ServiceRequestFields {
  id: string;
  code: string;
  status: ServiceRequestStatus;
  /** Makine turu: kategori slug'i (Kaynak / Lazer makineleri altinda) */
  categorySlug: string;
  productId: string;
  productName: string;
  reasons: ServiceReason[];
  complaint: string;
  companyName: string;
  address: string;
  city: string;
  district: string;
  email: string;
  phone: string;
  contactName: string;
  contactGsm: string;
  /** Uye giris yapmissa */
  userId?: string;
  /** Makinenin seri numarasi (3. asamadan once acilan taleplerde yok) */
  serialNumber?: string;
  /** Servise atandigi an (yanitsiz talep uyarisi; 24 saat) */
  assignedAt?: string;
  origin?: ServiceRequestOrigin;
  /** Degisikliklerin kaydi, eskiden yeniye */
  events?: ServiceRequestEvent[];
  /** Maliyet listesi: servisin degistirdigi parcalar (K-140; satirlar eklenir ve silinir) */
  parts?: ServicePartLine[];
  /** Is kaydi: teknisyen, tespit, iscilik suresi, garanti karari (5. asama; K-135, K-153) */
  work?: ServiceWorkRecord;
  /** Maliyet listesindeki ucretler: iscilik islemleri, kurulum, yol (K-146, K-153) */
  charges?: ServiceChargeLine[];
  /** Ucret onaylari (garanti disi is; 5.2): musteriye gonderilen listeler, eskiden yeniye */
  approvals?: ServiceApproval[];
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Servis talebi. Servis noktasi (ServiceRequestPoint) yetkili servis
 * (Bayiler'deki kayit) ya da merkez servistir; servis ustlenmeden musteriye
 * gosterilmez.
 */
export type ServiceRequest = ServiceRequestFields & ServiceRequestPoint;

/* ------------------------------------------------------------------ */
/* Teknik servis modulu (docs/TEKNIK-SERVIS.md; KARARLAR K-131)        */
/* ------------------------------------------------------------------ */

/** Hesabin turu: Zenweld'in merkez servisi ya da bir yetkili servis. */
export type ServiceAccountKind = "center" | "authorized";
export type ServiceAccountStatus = "active" | "suspended";

/**
 * Teknik servis panelinin (/teknik-servis) giris hesabi. Site uyeliginden
 * ve yonetici hesabindan ayridir; kullanici adiyla girilir, hesabi Zenweld
 * (yonetim paneli) acar.
 */
export interface ServiceAccount {
  id: string;
  /** Giris adi: kucuk harf, benzersiz (kural: service-accounts.ts) */
  username: string;
  /** Demo modunda basit ozet; veritabani modunda tarayiciya bos gider */
  passwordHash: string;
  kind: ServiceAccountKind;
  /** Yetkili servis hesabinda: Bayiler'deki yetkili servis kaydi. Merkez serviste yok. */
  dealerId?: string;
  /**
   * Merkez servis hesabinda servis noktasinin adresi ve konumu (en yakin
   * servis siralamasi; K-134). Yetkili serviste Bayiler'deki kayittadir.
   */
  address?: string;
  city?: string;
  district?: string;
  phone?: string;
  lat?: number;
  lng?: number;
  /** Hesabi kullanan kisi */
  contactName: string;
  /** Sifre sifirlama baglantisi bu adrese gider; giriste sorulmaz */
  email: string;
  status: ServiceAccountStatus;
  createdAt: string;
  lastLoginAt?: string;
  /** Son degisiklik ani; yalnizca veritabani modunda panelin okudugu kayitta dolu (KARARLAR K-99). */
  updatedAt?: string;
}

/**
 * Teknisyen: servis is kaydinda secilen bir isim; giris yapmaz. Servis
 * noktasina baglidir: yetkili serviste Bayiler'deki kayda, merkez serviste
 * hicbir kayda (dealerId yok).
 */
export interface ServiceTechnician {
  id: string;
  dealerId?: string;
  name: string;
  /** Pasif teknisyen yeni kayitta secilemez; eski kayitlarda adi kalir */
  active: boolean;
  updatedAt?: string;
}

/* ------------------------------------------------------------------ */
/* Makine seri numaralari (KARARLAR K-132)                             */
/* ------------------------------------------------------------------ */

/**
 * Makinenin Zenweld'den kime satildigi: bayi ya da son kullanici (Zenweld'in
 * dogrudan satisi; online ya da fiziki). Tur SAP kaydindan gelir (K-132).
 */
export type SerialBuyerKind = "dealer" | "customer";

/**
 * Satilmis bir makinenin seri numarasi: Zenweld'den ne zaman, kime ciktigi.
 * SAP satis kayitlarindan okunur; garanti kaydi ve servis talebi seri
 * numarasiyla bu kayda baglanir.
 */
export interface MachineSerial {
  id: string;
  /** Buyuk harf, kirpilmis (garanti kaydindaki seri numarasiyla ayni bicim) */
  serialNumber: string;
  /** SAP kalem kodu: bosluksuz, buyuk harf */
  sapItemCode: string;
  /** SAP'taki kalem adi (urun eslesmediginde tanimak icin) */
  itemName?: string;
  /** Eslesen urun; kod tek bir secenegi gosteriyorsa secenek de */
  productId?: string;
  variantId?: string;
  /** Zenweld'den cikis: SAP belge tarihi (YYYY-AA-GG) */
  soldAt?: string;
  sapDocNo?: string;
  buyerName?: string;
  /** Alicinin vergi ya da T.C. kimlik numarasi (yalnizca rakam) */
  buyerTaxNumber?: string;
  buyerKind: SerialBuyerKind;
  /** Alici bayiyse Bayiler'deki kaydi (VKN'si eslesen bayi) */
  dealerId?: string;
  /** Site siparis numarasi (SAP kaydinda varsa) */
  orderCode?: string;
  createdAt: string;
}

/* ------------------------------------------------------------------ */
/* Veritabani anlik goruntusu (localStorage'da tutulan sekil)          */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Gorunum ayarlari                                                     */
/* ------------------------------------------------------------------ */

/**
 * Bicimli metinlerin ("## baslik", "- madde", "**kalin**") gorunumu: haber,
 * etkinlik, blog, Hakkimizda, yasal metinler ve kategori/grup tanitimi.
 * Yonetim panelindeki Gorunum sayfasindan degistirilir.
 */
export interface RichTextStyle {
  /** Ara baslik punto (px) */
  headingSize: number;
  headingColor: string;
  /** Ara basliklar BUYUK HARF gosterilsin mi */
  headingUppercase: boolean;
  /** Baslik altindaki cizgi ve madde noktasi rengi */
  accentColor: string;
  /** Baslik altindaki cizginin genisligi (px); 0 ise cizgi gizlenir */
  accentWidth: number;
  /** Giris paragrafi punto (px) */
  leadSize: number;
  /** Govde metni punto (px) */
  bodySize: number;
  bodyColor: string;
  /** Kalin vurgulu metinlerin rengi */
  strongColor: string;
  /** Panel (veritabani modu): son degisiklik ani; ayni anda duzenleme denetimi icin. */
  updatedAt?: string;
}

/* ------------------------------------------------------------------ */
/* Magaza ayarlari (kargo, taksit, havale)                             */
/* ------------------------------------------------------------------ */

export interface InstallmentOption {
  /** Taksit sayisi: 2, 3, 6, 9, 12 */
  count: number;
  /** Musteriye yansitilan vade farki (%). 0 = pesin fiyatina taksit. */
  ratePercent: number;
  enabled: boolean;
}

/**
 * Banka sanal POS'u (Magaza Ayarlari > Kartla Taksit). Kart, programi
 * eslesen POS'tan o bankanin taksitleriyle cekilir; eslesmeyen kartlar
 * varsayilan POS'tan tek cekim (bkz. posForCard).
 */
export interface PaymentPos {
  id: string;
  /** Logo yerine etikette gorunen kisa banka adi: "Garanti" */
  bankShortName: string;
  /** "Garanti Bonus" */
  name: string;
  /** Taksit yapilan kart programi; bos ise program yok (orn. odeme kurulusu) */
  program?: CardProgram;
  /** Bankanin verdigi uye isyeri (magaza) numarasi */
  merchantNo: string;
  posName: string;
  active: boolean;
  /** Programi eslesmeyen kartlar bu POS'tan tek cekim odenir (tek POS isaretlenir) */
  isDefault: boolean;
  /** Musteriye sunulan taksitler ve vade farki */
  installments: InstallmentOption[];
  /** Firma taksit oranlari: bankanin Zenweld'den kestigi komisyon (count 1 = tek cekim) */
  commissions: { count: number; ratePercent: number }[];
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountHolder: string;
  iban: string;
}

/**
 * Kargo firmasi (Magaza Ayarlari > Kargo ve Odeme). Ad tekildir; gonderi
 * firmanin adini kendi kopyasinda tutar ve takip baglantisi bu adla bulunur
 * (shipping.ts > trackingLink).
 *
 * Kargo firmasinin API'si baglanirsa (etiket, durum, teslim bilgisi;
 * YAPILACAKLAR > Online satis) baglanti bilgisi bu kayda eklenir; anahtar ve
 * sifre yalnizca sunucuda ortam degiskeni olur.
 */
export interface Carrier {
  name: string;
  /** Takip sayfasinin adresi; {takip} yerine takip numarasi yazilir. Bossa takip baglantisi verilmez. */
  trackingUrl?: string;
}

export interface ShopSettings {
  /** Bu tutar ve ustu (KDV dahil sepet) kargo bedava */
  freeShippingThreshold: number;
  /** Esigin altindaki siparislerde kargo ucreti (KDV dahil) */
  shippingFee: number;
  /** Kartla odeme alinan banka POS'lari; ayni programda listede ustteki gecerli */
  pos: PaymentPos[];
  /** Taksit secenekleri bu tutarin altindaki siparislerde gosterilmez */
  minInstallmentAmount: number;
  bankAccounts: BankAccount[];
  /** Havale/EFT icin odeme suresi (gun); dolunca siparis iptal edilir */
  transferDueDays: number;
  /** Kargo firmalari (siparise takip no girilirken secilir) */
  carriers: Carrier[];
  /** Son degisiklik ani; yalnizca veritabani modunda panelin okudugu kayitta dolu (KARARLAR K-99). */
  updatedAt?: string;
}

/**
 * Bir e-posta turunun adresleri (Panel › E-posta › Adresler; KARARLAR
 * K-116). Satiri olmayan tur, gondericisi ya da alicisi bos tur varsayilan
 * adresi (info@zenweld.com) kullanir.
 */
export interface EmailSetting {
  /** E-posta turu (packages/data › email.ts › EMAIL_KINDS) */
  type: string;
  /** Gonderici adres; bos = varsayilan */
  sender?: string;
  /** Zenweld'e giden e-postanin alicilari; bos = varsayilan */
  recipients: string[];
  /** Son degisiklik ani; yalnizca veritabani modunda dolu. */
  updatedAt?: string;
}

/**
 * Sitenin gonderdigi ya da posta kutusundan panele aldigi bir e-posta
 * (Panel › E-posta › Yazismalar; KARARLAR K-116). Veritabani modunda
 * email_log satiridir.
 */
export interface EmailMessage {
  id: string;
  /** Gonderilme ya da gelme ani */
  at: string;
  /** E-posta turu (EMAIL_KINDS) */
  type: string;
  /** out: siteden giden; in: posta kutusundan gelen */
  direction: "out" | "in";
  from?: string;
  to: string[];
  /** Yanitin gidecegi adres (formu dolduranin adresi) */
  replyTo?: string;
  subject: string;
  /** Duz metin; metin saklanmadan once gonderilen e-postalarda yok */
  body?: string;
  status: "sent" | "failed" | "skipped" | "received";
  /** Gonderilemediyse nedeni */
  error?: string;
  /** Bagli kayit (servis talebi, siparis ...) */
  entityType?: string;
  entityId?: string;
  /** Formun gonderildigi sayfa */
  sourcePath?: string;
  /** Panelden gonderen yonetici */
  actorName?: string;
  /** Yanitlanan e-posta */
  parentId?: string;
  /** Gelen e-postanin ek dosyalarinin adlari (dosyalar posta kutusunda kalir) */
  attachments?: string[];
  /**
   * Gelen e-posta yalnizca kayit numarasiyla eslesti ve gonderen kayittaki
   * e-posta degil (veritabani modu; panelde uyari, kod incelemesi 5.12)
   */
  senderMismatch?: boolean;
}

export interface StockSettings {
  /** Bu kadar gunden eski stok kayitlari sitede gosterilmez (0 = sinir yok). */
  staleDays: number;
  /** Son degisiklik ani; yalnizca veritabani modunda panelin okudugu kayitta dolu (KARARLAR K-99). */
  updatedAt?: string;
}

/** Sirketin bir ofisi; ilki merkezdir (sozlesmelerdeki Satici adresi). */
export interface CompanyOffice {
  id: string;
  /** Sitede ofisin adi: "İstanbul" */
  city: string;
  addressLines: string[];
  phones: string[];
}

/** Resmi sosyal medya hesaplari; bos olan sitede gosterilmez. */
export interface CompanySocial {
  instagram: string;
  youtube: string;
  linkedin: string;
  tiktok: string;
}

/**
 * Sirket ve iletisim bilgileri (Magaza Ayarlari > Sirket ve Iletisim;
 * KARARLAR K-105): alt bilgi, Iletisim sayfasi, sozlesmelerdeki Satici
 * bolumu ve arama motorlarina verilen kurulus bilgisi buradan okunur.
 */
export interface CompanySettings {
  /** Ticari unvan */
  legalName: string;
  /** MERSIS numarasi (16 hane); bossa sozlesmede "[—]" yazar */
  mersisNo: string;
  /** Ana telefon (alt bilgi, sozlesmeler) */
  phone: string;
  /** Genel e-posta adresi */
  email: string;
  offices: CompanyOffice[];
  social: CompanySocial;
  /** Son degisiklik ani; yalnizca veritabani modunda panelin okudugu kayitta dolu (KARARLAR K-99). */
  updatedAt?: string;
}

/**
 * ANASAYFA TANITIM ALANI (kayan sayfalar; panel › Anasayfa Tanıtım,
 * KARARLAR K-45). Kurallar: hero-rules.ts.
 */

/** Sayfanin hazir gorunumu: fotograf arka planli, koyu atolyede urun, teknik cizimde urun. */
export type HeroLook = "photo" | "product-dark" | "product-blueprint";

export interface HeroButton {
  label: string;
  /** Site ici adres (/...) ya da https:// */
  href: string;
}

export interface HeroSlide {
  id: string;
  /** Yayinda mi (kapaliysa sitede gorunmez) */
  active: boolean;
  /** Alttaki sekmede yazan ad; telefonda basligin ustunde */
  tab: string;
  title: string;
  text: string;
  /** Onay isaretli maddeler (en fazla 3) */
  points: string[];
  /** Kutucuk etiketler (en fazla 4; telefonda gosterilmez) */
  chips: string[];
  look: HeroLook;
  /** Fotograf arka planli gorunumde tam ekran fotograf; urun gorunumlerinde arka plani saydam urun fotografi */
  image: string;
  /** Urun gorunumlerinde arka plandaki ici bos dev yazi; bos: yok */
  bigWord: string;
  /** Kirmizi dugme */
  primary: HeroButton;
  /** Cerceveli dugme; yoksa gosterilmez */
  secondary?: HeroButton;
  /** Yayin tarihi (Turkiye gunu, YYYY-AA-GG); bossa sinirsiz */
  startsOn?: string;
  endsOn?: string;
}

export interface HomeHeroSettings {
  /** Her sayfanin ekranda kalma suresi (saniye) */
  intervalSeconds: number;
  slides: HeroSlide[];
  /** Son degisiklik ani; yalnizca veritabani modunda panelin okudugu kayitta dolu (KARARLAR K-99). */
  updatedAt?: string;
}

/**
 * Video kutuphanesi (panel › Videolar; KARARLAR K-125). Her video bir kez
 * eklenir: bagli urunun sayfasinda, "Anasayfada goster" isaretliyse
 * anasayfada ve Videolar sayfasinda gorunur. Kurallar: video-rules.ts.
 */
type VideoSource = "youtube" | "file";

/**
 * Kendi videomuzun sunucuda hazirlanan dosyalari (KARARLAR K-125). Orijinal
 * dosya hazirlanana kadar dosya deposunda durur, sonra silinir.
 */
interface VideoFile {
  /** Hazirlanma durumu */
  status: "processing" | "ready" | "failed";
  /** 1080p surumun adresi (/dosya/video/…) */
  hd?: string;
  /** 720p surumun adresi (telefon) */
  sd?: string;
  /** Videodan alinan kapak karesinin adresi */
  poster?: string;
  /** Sure (saniye) */
  durationSeconds?: number;
  width?: number;
  height?: number;
}

export interface SiteVideo {
  id: string;
  source: VideoSource;
  /** YouTube video kimligi (11 karakter); source youtube ise */
  youtubeId?: string;
  /** Kendi videomuz; source file ise */
  file?: VideoFile;
  /** Videonun basligi; bossa urunun adi */
  title?: string;
  /** Altinda adi gorunen urun; bossa urun satiri yok */
  productId?: string;
  /**
   * Bagli urunun sayfasinda (galeride) gorunur; secilmezse video yalnizca
   * anasayfada (isaretliyse) ve Videolar sayfasinda gorunur. Urun yoksa false.
   */
  showOnProduct: boolean;
  /** Kapak gorseli; bossa YouTube'un ya da videonun kapak karesi */
  cover?: string;
  /** Anasayfadaki video seridinde gorunur */
  showOnHome: boolean;
  active: boolean;
  /** Videonun siteye eklendigi an (Google'a "yuklenme tarihi") */
  createdAt: string;
  /** Son degisiklik ani; yalnizca veritabani modunda panelin okudugu kayitta dolu (KARARLAR K-99). */
  updatedAt?: string;
}

/** Anasayfanin video bolumu (panel › Videolar › Bölüm başlığı). */
export interface HomeVideoSettings {
  /** Bolumun basligi */
  title: string;
  /** Son degisiklik ani; yalnizca veritabani modunda panelin okudugu kayitta dolu (KARARLAR K-99). */
  updatedAt?: string;
}

export interface SiteSettings {
  richText: RichTextStyle;
  homeHero: HomeHeroSettings;
  homeVideos: HomeVideoSettings;
  shop: ShopSettings;
  stock: StockSettings;
  company: CompanySettings;
}

export interface ZenweldDatabase {
  version: number;
  products: Product[];
  categories: Category[];
  categoryGroups: CategoryGroup[];
  /** Ortak secenek tanimlari (Soğutma, Torç Uzunluğu ...) */
  optionDefinitions: OptionDefinition[];
  dealers: Dealer[];
  retailers: Retailer[];
  dealerStock: DealerStock[];
  retailerStock: RetailerStock[];
  stockImports: StockImport[];
  skuAliases: SkuAlias[];
  /** Zenweld depo stogu (SAP), KARARLAR K-82 */
  warehouseStock: WarehouseStockRow[];
  users: User[];
  addresses: Address[];
  quotes: Quote[];
  orders: Order[];
  coupons: Coupon[];
  couponRedemptions: CouponRedemption[];
  blogPosts: BlogPost[];
  events: ZenweldEvent[];
  news: NewsItem[];
  faqs: FaqItem[];
  /** Video kutuphanesi, paneldeki sirayla (KARARLAR K-125) */
  videos: SiteVideo[];
  documentPages: DocumentPage[];
  /** Sitede listedeki sirayla gosterilir */
  documents: DocumentFile[];
  reviews: ProductReview[];
  warranties: WarrantyRecord[];
  about: AboutContent;
  salesReps: SalesRep[];
  legalPages: LegalPage[];
  serviceRequests: ServiceRequest[];
  /** Teknik servis panelinin hesaplari ve teknisyen isimleri (KARARLAR K-131) */
  serviceAccounts: ServiceAccount[];
  serviceTechnicians: ServiceTechnician[];
  /** Satilmis makinelerin seri numaralari (SAP satis kayitlari; KARARLAR K-132) */
  machineSerials: MachineSerial[];
  /** Yedek parca listesi ve patlak semalar (KARARLAR K-140, K-147) */
  spareParts: SparePart[];
  schematics: Schematic[];
  /** Servis fiyat listeleri: iscilik (islem basina), kurulum (modele gore), km ucreti (K-146, K-150) */
  servicePrices: ServicePriceList;
  returnRequests: ReturnRequest[];
  /**
   * Son verilen kayit numaralari (on ek -> sayi; "TKL-2026-" -> 49).
   * Silinen kaydin numarasi, en sonuncusu dahil, yeniden verilmez.
   */
  recordCounters: Record<string, number>;
  /**
   * Sabit sayfalarin panelden degistirilen arama basligi ve aciklamasi
   * (sayfa adresi -> alanlar; Icerik > Sayfa SEO). Eski kayitlarda yok.
   */
  pageSeo?: Record<string, PageSeoFields>;
  /** E-posta adresleri (tur basina). Yoksa hepsi varsayilan adresi kullanir. */
  emailSettings?: EmailSetting[];
  /**
   * Yazismalar (demo modu; KARARLAR K-116). Veritabani modunda yalnizca
   * sunucuda, email_log'da durur.
   */
  emailMessages?: EmailMessage[];
  /**
   * Form kayitlari (demo modu; KARARLAR K-109). Veritabani modunda bu
   * kayitlar yalnizca sunucuda, tablolarda durur. Eski kayitlarda yok.
   */
  dealerApplications?: DealerApplication[];
  supportMessages?: SupportMessage[];
  settings: SiteSettings;
}

/**
 * Veritabani modunda sunucudan sayfaya giden veri (KARARLAR K-88;
 * packages/store › server-data.tsx). Tur burada durur ki sitenin sunucu
 * kodu tarayici deposunu (packages/store) ice almadan kullanabilsin.
 */
export type ServerData = Partial<ZenweldDatabase>;

/** Sayfa cercevesinin verdigi katalog. */
export type CatalogData = Pick<
  ZenweldDatabase,
  "products" | "categories" | "categoryGroups" | "optionDefinitions" | "warehouseStock" | "settings"
>;

/**
 * Panel ana sayfasi › Ana site sekmesinin hesabinda kullanilan kayitlar
 * (demo modunda tarayicidaki veri, veritabani modunda readDashboardPanel;
 * kod incelemesi 0.5: iki modda tek tip).
 */
export type SiteDashboardData = Pick<
  ZenweldDatabase,
  | "products"
  | "categories"
  | "categoryGroups"
  | "retailers"
  | "dealers"
  | "retailerStock"
  | "dealerStock"
  | "settings"
  | "orders"
  | "quotes"
  | "users"
  | "events"
  | "news"
> & {
  returnRequests: Pick<ReturnRequest, "status" | "createdAt">[];
  reviews: Pick<ProductReview, "approved">[];
  supportMessages: Pick<SupportMessage, "status">[];
  dealerApplications: Pick<DealerApplication, "status">[];
};

/* ------------------------------------------------------------------ */
/* Yedek parca, patlak sema ve maliyet listesi (KARARLAR K-140, K-147)  */
/* ------------------------------------------------------------------ */

export interface SparePart {
  id: string;
  /** Parca kodu (benzersiz; Excel yuklemesinde parca bu kodla bulunur) */
  code: string;
  name: string;
  /** Fiyat, TL, KDV dahil */
  price: number;
  /** Kullanildigi modeller (sitedeki urunler); bir parca birden cok modelde */
  productIds: string[];
}

/**
 * Semadaki parca: numarasi, yedek parca listesindeki parcasi ve sema
 * uzerindeki yeri. Yer panelde gorsele tiklayarak isaretlenir (K-151);
 * isaretlenmemis numarada x ve y yoktur, semada gosterilmez.
 */
export interface SchematicPart {
  number: number;
  partId: string;
  /** Numaranin yeri: gorselin genisliginin ve yuksekliginin yuzdesi (0-100) */
  x?: number;
  y?: number;
}

/** Modelin patlak semasi (parcalanmis urun cizimi ya da fotografi); bir modelin birden cok semasi olabilir. */
export interface Schematic {
  id: string;
  productId: string;
  title: string;
  /** Gorselin adresi; Excel'le acilip gorseli henuz yuklenmemis semada yok (servis bu semayi gormez). */
  imageUrl?: string;
  parts: SchematicPart[];
  /** Son degisiklik ani (yalnizca panelin veritabani okumasinda; "baskasi degistirdi" denetimi) */
  updatedAt?: string;
}

/** Parca degisim nedeni (sabit liste; K-141). */
export type PartChangeReason =
  | "uretim-hatasi"
  | "asinma"
  | "asiri-yuk"
  | "sebeke"
  | "hatali-kullanim"
  | "darbe"
  | "nem"
  | "toz"
  | "yetkisiz-mudahale"
  | "baska-parca"
  | "onleyici"
  | "diger";

/**
 * Maliyet listesindeki parca satiri ve parca degisim kaydi (K-140): parca,
 * adet, birim fiyat (eklendigi anki fiyat), neden ve aciklama; kim, ne
 * zaman ekledi. Model ve seri numarasi talepten gelir.
 */
export interface ServicePartLine {
  id: string;
  /** Yedek parca listesindeki parca (silinirse bos kalir; kod ve ad kopyadir) */
  partId?: string;
  code: string;
  name: string;
  /** TL, KDV dahil */
  unitPrice: number;
  quantity: number;
  reason: PartChangeReason;
  note?: string;
  at: string;
  /** "<servis noktasi> · <yetkili kisi>" */
  actor: string;
}

/** Isin garanti karari (K-153): garantili (butun tutari Zenweld oder) ya da garanti disi (musteri oder). */
export type ServiceCoverage = "warranty" | "paid";

/** Servisin is kaydi (5. asama; K-135). Talebi ustlenen servis is bitene kadar degistirir. */
export interface ServiceWorkRecord {
  /** Isi yapan teknisyen (servis noktasinin teknisyen listesinden; ad kopyadir) */
  technician?: string;
  /** Tespit: arizanin nedeni ve bulunanlar */
  finding?: string;
  /** Teknisyenin girdigi iscilik suresi (dakika) */
  laborMinutes?: number;
  coverage?: ServiceCoverage;
}

/** Ucret onayinin karari kim adina, nasil verildi: musteri sitede ya da servis musteri adina. */
export type ApprovalChannel = "site" | "phone" | "in-person";

/** Onaya gonderilen listedeki satir: musteriye yansiyan tutar (hakedis yok). */
export interface ServiceApprovalLine {
  /** Maliyet listesindeki satirin kimligi (onaydan sonra liste degisti mi) */
  ref: string;
  kind: "part" | ServiceChargeKind;
  name: string;
  quantity: number;
  /** Musteri tutari (TL, KDV dahil) */
  amount: number;
}

/**
 * Garanti disi iste musteriye onaya gonderilen maliyet listesi (5.2;
 * K-153). Gonderildigi anki satirlarin kopyasidir; karar verilince
 * degismez. Reddedilen liste de kayitta kalir.
 */
export interface ServiceApproval {
  id: string;
  sentAt: string;
  /** "<servis noktasi> · <yetkili kisi>" */
  sentBy: string;
  lines: ServiceApprovalLine[];
  /** Musteriden alinacak toplam (TL, KDV dahil) */
  total: number;
  decision?: "approved" | "rejected";
  decidedAt?: string;
  /** "Müşteri" ya da "<servis noktasi> · <yetkili kisi>" (musteri adina) */
  decidedBy?: string;
  channel?: ApprovalChannel;
}

/** Ucret satirinin turu: iscilik islemi, kurulum, yol. */
type ServiceChargeKind = "operation" | "installation" | "travel";

/**
 * Maliyet listesindeki ucret satiri (K-146, K-153). Birim tutarlar eklendigi
 * andaki fiyat listesinden kopyalanir (TL, KDV dahil); fiyat sonradan
 * degisse de satir degismez.
 */
export interface ServiceChargeLine {
  id: string;
  kind: ServiceChargeKind;
  /** Iscilik isleminin kimligi (fiyat listesinde) */
  operationId?: string;
  /** Islemin adi; kurulumda "Kurulum", yolda "Yol ücreti" */
  name: string;
  /** Birim: musteriye yansiyan ve servis hakedisi */
  customerUnit: number;
  serviceUnit: number;
  /** Adet; yolda gidis-donus km */
  quantity: number;
  at: string;
  /** "<servis noktasi> · <yetkili kisi>" */
  actor: string;
}

/* ------------------------------------------------------------------ */
/* Servis fiyat listeleri (KARARLAR K-135, K-146, K-150)                */
/* ------------------------------------------------------------------ */

/** Iscilik: islem basina fiyat (ör. "Arıza tespiti"). Tutarlar TL, KDV dahil. */
export interface ServiceOperation {
  id: string;
  name: string;
  /** Garanti disi iste musteriye yansiyan */
  customerPrice: number;
  /** Servisin hakedisi (garantili iste Zenweld oder) */
  servicePay: number;
  /** Pasif islem yeni iste secilemez */
  active: boolean;
  updatedAt?: string;
}

/** Kurulum: modele gore fiyat. */
export interface InstallationPrice {
  productId: string;
  customerPrice: number;
  servicePay: number;
  updatedAt?: string;
}

export interface ServicePriceList {
  operations: ServiceOperation[];
  installations: InstallationPrice[];
  /** Yol ucreti, TL/km (gidis-donus km; butun servislerde ayni; K-146) */
  kmPrice: number;
  kmUpdatedAt?: string;
}

/**
 * Panelde reddedilen kaydin hatali alani (demo ve veritabani modu; kalan
 * notlar 6.3). Form hatayi bu alanin sekmesinde gosterir; hata metninden
 * sekme tahmin edilmez. slug: link/adres; images: gorseller; options:
 * secenekler; filters: filtreler; scope: kuponun kapsami (urun ve
 * kategoriler); audience: kuponun kisileri. Alan yoksa formun ilk sekmesi.
 */
export type ErrorField = "slug" | "images" | "options" | "filters" | "scope" | "audience";
