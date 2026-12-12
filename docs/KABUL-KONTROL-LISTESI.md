# Kabul Kontrol Listesi — "Bitti mi?" Sorusunun Ölçüsü

Bu dosya sitenin ve panelin beklendiği gibi çalıştığını madde madde
doğrulamak içindir. Site yeniden kurulduğunda, büyük bir değişiklikten sonra
ya da canlıya çıkmadan önce baştan sona uygulanır.

**Nasıl kullanılır:**

- Her madde bir **işlem → beklenen sonuç** çiftidir. Sonuç tutuyorsa kutu
  işaretlenir.
- Parantez içindeki somut değerler bugünkü **örnek veriden** gelir (ör.
  Ultimate 250 MTC). Örnek veri değiştiyse aynı durumu gösteren başka bir
  kayıtla denenir; kural aynıdır.
- Denemeye **temiz tarayıcı verisiyle** başlanır (gizli pencere ya da site
  verisi silinmiş tarayıcı); panelde yapılan denemeler örnek veriyi değiştirir.
- Maddeler aksi yazmadıkça **iki modda da** (demo ve veritabanı) denenir
  (KARARLAR K-110); "veritabanı modunda" yazan maddeler yalnızca o modda
  denenir. Veritabanı modunu bilgisayarda açmak: [README](../README.md) ›
  Veritabanı.
- Demo hesapların giriş bilgileri ve test kartı [README](../README.md)'dedir.
- Ayrıntılı davranış için: [WEBSITE-KULLANIM.md](WEBSITE-KULLANIM.md),
  [ADMIN-KULLANIM.md](ADMIN-KULLANIM.md), [IS-KURALLARI.md](IS-KURALLARI.md).

---

## İçindekiler

1. [Hazırlık](#1-hazırlık)
2. [Genel](#2-genel)
3. [Menü, alt bilgi ve ana sayfa](#3-menü-alt-bilgi-ve-ana-sayfa)
4. [Katalog](#4-katalog)
5. [Ürün sayfası ve seçenekler](#5-ürün-sayfası-ve-seçenekler)
6. [Arama ve Ürün Seçici](#6-arama-ve-ürün-seçici)
7. [Sepet](#7-sepet)
8. [Ödeme ve sipariş](#8-ödeme-ve-sipariş)
9. [Üyelik ve Hesabım](#9-üyelik-ve-hesabım)
10. [Teklif Al](#10-teklif-al)
11. [Formlar ve e-posta](#11-formlar-ve-e-posta)
12. [Garanti](#12-garanti)
13. [İçerik sayfaları, belgeler ve yasal metinler](#13-i̇çerik-sayfaları-belgeler-ve-yasal-metinler)
14. [Arama motorları ve adresler](#14-arama-motorları-ve-adresler)
15. [Panel: giriş ve çerçeve](#15-panel-giriş-ve-çerçeve)
16. [Panel: satış](#16-panel-satış)
17. [Panel: ürünler, kategoriler, seçenekler ve filtreler](#17-panel-ürünler-kategoriler-seçenekler-ve-filtreler)
18. [Panel: stok](#18-panel-stok)
19. [Panel: bayi ağı, müşteriler ve servis](#19-panel-bayi-ağı-müşteriler-ve-servis)
20. [Panel: içerik ve ayarlar](#20-panel-içerik-ve-ayarlar)
21. [Veri ve kalıcılık](#21-veri-ve-kalıcılık)
22. [Teknik servis modülü](#22-teknik-servis-modülü)

---

## 1. Hazırlık

- [ ] `npm install` ve `npm run build` hatasız biter.
- [ ] `npm run start --workspace apps/zenweld-web` ile site açılır; ana sayfa
      200 döner.
- [ ] Tip kontrolü (`npm run typecheck`) hatasız geçer.
- [ ] Kod denetimi (`npm run lint`) hata ve uyarı vermez.
- [ ] `npm audit --omit=dev` (siteye giden kütüphaneler) açık göstermez.
- [ ] İş kuralları testleri (`npm test`) geçer.
- [ ] Tarayıcı testleri (`npm run build` sonra `npm run test:e2e`) geçer.
      Bunlar şu maddeleri kendiliğinden dener: bütün sayfaların açılması
      (hata, 404, "demo" yazısı, İngilizce, güvenlik politikası), güvenlik
      başlıkları, seçenekli ürünün kartla satın alınması, iki seçenekli
      üründe kombinasyon seçimi, sepette adet sınırı, teklif gönderme ve numarası, belge yükleme/açma/indirme,
      garanti bitiş günü, şifre değiştirme ve hesap silme, iade talebi,
      depo stoğu (STOKTA YOK, sepet ve ödeme engeli, panel sütunu), kupon
      (panelde oluşturma ve hata, sepette uygulama ve geçersiz kod, sonradan
      geçersiz kalan kuponla ödeme engeli, kuponlu sipariş ve kişi başı
      sınır, kişiye özel kupon panelde ve sepette), servis talebi, kategori
      filtreleri, ekran genişlikleri, form kayıtları, liste sayfalaması,
      yapısal veri, eski site yönlendirmeleri, Panel › E-posta, Force
      sayfası, ana sayfa ve tanıtım alanı, Destek, panel listeleri, teknik
      servis girişi, Servis Hesapları, Seri Numaraları, garanti kaydı ve
      Fatura Kontrol.
- [ ] Veritabanı: boş bir PostgreSQL'de `npm run db:migrate` hatasız biter
      ve 71 tablo kurulur; ikinci çalıştırmada bir şey değişmez.
      `npm run db:generate` "No schema changes" der.
- [ ] `npm run db:seed` boş veritabanına örnek veriyi yükler ve tablo
      tablo satır sayılarını yazar (ör. products 40, orders 133); ikinci
      çalıştırmada "Veritabanında kayıt var…" deyip durur. `npm run
      db:studio`'da ürünler, siparişler ve kuponlar görünür.
- [ ] Veri yükleme (KARARLAR K-91): yalnızca `npm run db:migrate`
      çalışmış bir veritabanında `npm run db:yukle canli` katalog, içerik,
      ayarlar ve bayileri yükler ve tablo tablo eklenenleri yazar;
      `users`, `orders`, `reviews`, `coupons`, `dealer_stock` ve
      `warehouse_stock` boş kalır (depo stoğu SAP okumasından gelir,
      K-122). Aynı komut ikinci kez çalışınca her satır "zaten var"dır.
      `npm run db:yukle deneme` ayrıca yorum, kupon, depo ve bayi
      stoklarını ekler. `db:studio`'da bir ürünün fiyatı değiştirilince
      `npm run db:yukle canli` ona dokunmaz, `npm run db:yukle canli
      guncelle` eski fiyata döndürür (ekrana "panelde yapılan değişiklikler
      kaybolur" yazar). `npm run db:yukle canli eksikler` kullanım
      bilgisini gösterip durur. Adres `localhost` değilse komut veritabanının
      adını sorar; yanlış yazılırsa hiçbir şey yüklemez.
- [ ] Yorum fotoğraf ve videoları (K-128; veritabanı modu): ürün
      sayfasında Değerlendirme Yaz'da "Video en fazla 10 MB olabilir"
      yazar (demo sitede 2 MB). Fotoğraflı yorum gönderilince `reviews.media`
      adresi `/dosya/yorum/<yıl>/<ay>/<16 hane>.webp` olur, adres açılır;
      video diye gönderilen fotoğraf "Video MP4, MOV, M4V ya da WebM olmalı."
      ile reddedilir; 10 MB'tan büyük video ve toplamı 30 MB'ı aşan dosyalar
      kaydedilmez (`tests/db/formlar.test.ts`,
      `tests/e2e-db/formlar.spec.ts`). İşlenemeyen (bozuk) video eklenen
      yorum kaydedilir, video alınmaz; başarı mesajının altında "Video
      alınamadı: dosya işlenemedi. Yorumunuz ve fotoğraflarınız
      kaydedildi." yazar.
- [ ] Veri yüklemede görseller: `DOSYA_KLASORU` tanımsızken
      `npm run db:yukle canli` "Dosya deposu tanımlı değil" yazıp hiçbir şey
      yüklemez. Tanımlıyken "Görseller: 52 dosya depoya kopyalandı" yazar;
      ürünlerin, haberlerin, etkinliklerin, ana sayfa tanıtımının ve
      Hakkımızda'nın görsel adresleri `/dosya/gorsel/…` olur, kategori
      çizimleri `/images/…` kalır; sitede görseller açılır. İkinci
      çalıştırmada "0 dosya depoya kopyalandı, 55 dosya zaten depodaydı"
      (`tests/db/yukleme.test.ts`).
- [ ] Yönetici hesabı (`npm run yonetici:olustur`): boş bir veritabanında
      e-posta, ad, soyad, telefon ve iki kez şifre sorar; şifre ekranda
      görünmez; 8 karakterden kısa şifre ve eşleşmeyen tekrar kabul
      edilmez. `db:studio`'da `users`'ta rolü `admin`, şifre özeti
      `$argon2id$` ile başlar. Aynı e-postayla tekrar çalışınca şifre
      değiştirmeyi sorar; bir üyenin e-postasıyla hesap açmaz.
- [ ] SAP stok okuma (deneme dosyası; README › SAP stok okuma): site
      veritabanı modunda, `CRON_SECRET` ve `SAP_STOK_DOSYASI` tanımlıyken
      `npm run sap:stok` "50 kalem" okur. Dosyada stokta olan bir ürünün
      miktarı 0 yapılıp komut tekrar çalışınca "1 değişti" der ve ürün
      sayfası hemen STOKTA YOK olur; aynı komut değişiklik yokken "Değişiklik
      yok" der. Dosyada bir satırın kodu silinince komut "Stok okunamadı,
      son stok korundu" der, sayfa değişmez; `db:studio`'da `sap_sync_runs`'ta
      okumalar `success` / `failed` ve hata metniyle görünür. Dosyada
      miktar `12,5` yazılınca 12,5, `1.250` yazılınca 1.250 okunur. Dosyada
      yalnızca 5 satır bırakılınca komut "Yarım okuma olabilir" der ve stok
      değişmez; `npm run sap:stok zorla` ile uygulanır (KARARLAR K-93).
      Anahtarsız ya da yanlış anahtarla `/api/sap/stok` çalışmaz.
- [ ] SAP seri numarası okuma (deneme dosyası; README › SAP seri numarası
      okuma): site veritabanı modunda, `CRON_SECRET` ve `SAP_SERI_DOSYASI`
      tanımlıyken `npm run sap:seri` "4 satır, 4 yeni" okur; kayıtlar
      `db:studio`'da `machine_serials`'ta görünür ve `sap_sync_runs`'ta
      okuma `success`, 4 satır olarak yazılır. Komut ikinci kez çalışınca
      "0 yeni, 0 güncellendi" der. Dosyadan bir satır silinip komut
      çalışınca o seri numarası tabloda kalır. Bir satırın tarihi
      `31.02.2026` yapılınca ya da alıcı türü (son sütun) silinince komut
      "Seri numaraları okunamadı, kayıtlara dokunulmadı" der, tablo
      değişmez, `sap_sync_runs`'ta okuma `failed` ve hata metniyle yazılır.
      Anahtarsız ya da yanlış anahtarla `/api/sap/seri` çalışmaz.
- [ ] Veritabanı testleri (`npm run test:db`) geçer. Şunları dener: tablo
      listesi ve kolonlar [VERITABANI.md](VERITABANI.md) ile aynı; ürün ve
      varyant kodları tek havuzda; Türkçe harf duyarsız adlar; üye e-postası;
      silme kuralları; filtre değerinin kategoriyle uyumu; tek varsayılan
      adres ve POS; kayıt numarası; değişiklik kaydının korunması ve 2 yıllık
      temizlik; kupon kodu, sınırları ve kullanımı; kişiye özel kupon
      e-postaları; kargo gönderisi; SAP depo stoğu; makine seri numaraları
      (SAP okuması ve panel); form kayıtlarının sabit
      değerleri; örnek verinin tablolara hatasız yüklenmesi, satır sayıları
      ve başlıca bağlar; tablolardan geri okunan verinin örnek veriyle
      birebir aynı olması (okuma katmanı); üyelik ve oturum, sipariş ve
      ödeme, formlar ve e-posta yazışmaları, SAP sipariş aktarımı, veri
      yükleme (`db:yukle`) ve panelin bütün ekranlarının sunucu kuralları;
      iki bağlantıyla aynı anda gelen istekler (kupon sınırı, aynı sipariş
      isteği, aynı makineye iki servis talebi, aynı anda iki talebin
      numarası, ürün kaydı ile stok dosyasının gerçek kilitlenmesinde ürün
      kaydının bir kez yeniden denenmesi); `db:reset`, `db:seed` ve
      `db:yukle`'nin "bilgisayarda" denetimi (`npm test`).

---

## 2. Genel

- [ ] Sitede ve panelde İngilizce arayüz metni yoktur (ana sayfadaki "Hot
      Sale" hariç; [KARARLAR.md](KARARLAR.md) K-01).
- [ ] `/tr`, `/en/...` adresleri 404 verir.
- [ ] Sitede ve panelde "demo" yazısı geçmez.
- [ ] Var olmayan bir adres 404 sayfası gösterir; panelde "Sayfa bulunamadı"
      ve "Panele dön".
- [ ] Tarayıcıda çerezler/site verisi engelliyken (ör. iPhone › Ayarlar ›
      Safari › Tüm Çerezleri Engelle) site açılır, "Bir sorun oluştu"
      çıkmaz; ürün sepete eklenir (`tests/e2e/depo-kapali.spec.ts`).
- [ ] Bir sayfa hata verirse "Bir sorun oluştu", **Tekrar Dene** ve **Ana
      sayfaya dön** çıkar; üst menü ve alt bilgi yerinde kalır. (Elle
      denemek için geçici olarak hata veren bir sayfa gerekir; yazılımcı
      dener.)
- [ ] Her yanıtta güvenlik başlıkları vardır (tarayıcının geliştirici
      araçları › Ağ ya da `curl -I`): `Content-Security-Policy`,
      `Strict-Transport-Security`, `X-Frame-Options: DENY`,
      `X-Content-Type-Options: nosniff`, `Referrer-Policy`,
      `Permissions-Policy`. `X-Powered-By` başlığı yoktur.
- [ ] Sitede ve panelde gezinirken tarayıcı konsolunda "Content Security
      Policy" uyarısı çıkmaz; bayi haritası, iletişim sayfasındaki Google
      Haritalar, blog/haber görselleri ve panelde açılan PDF belgeler
      görünür.
- [ ] Yayında olmayan ürün, blog yazısı, haber ve etkinliğin adresi 404
      verir; listelerde ve aramada görünmez.
- [ ] Formlarda etikete tıklayınca alan seçilir (ör. Üye Ol'da "E-posta",
      panelde ürün formunda "Ürün Adı"). Sayfa taraması her sayfada her
      etiketin bir alana bağlı olduğunu da dener
      (`tests/e2e/tarama.spec.ts`).
- [ ] Kırmızı hata kutusu ekran okuyucuya hemen okunur (`role="alert"`);
      diğer kutular `role="status"`.
- [ ] Pencereler (karşılama, arama, telefon menüsü, telefon filtre,
      panelde ör. Yeni Bayi) açılınca odak içeri gelir, Tab içeride döner,
      Esc kapatır ve odak açan düğmeye döner (`tests/e2e/pencereler.spec.ts`).
- [ ] Karşılama penceresi yalnızca ana sayfada çıkar (K-187): siteye
      ürün, ödeme ya da giriş sayfasından girilince çıkmaz, form hemen
      kullanılır; aynı oturumda logoyla ana sayfaya geçilince çıkar ve Esc
      ile kapanır; sayfa yenilenince o oturumda yeniden çıkmaz.
- [ ] Başka sayfaya götüren düğmeler (Ödemeye Geç, Yeni Ürün…) bağlantıdır,
      içlerinde ayrı düğme yoktur; kart kalbi favoride olup olmadığını
      söyler (`aria-pressed`); hesap menüsü Esc ile kapanır.
- [ ] Panelde açılır satırlar (ör. Mesajlar) satır sonundaki ok düğmesiyle
      klavyeden açılıp kapanır; "Dosya Yükle" Tab ile seçilir; simge
      düğmelerinin adı vardır ("2. görseli sil")
      (`tests/e2e/panel-erisilebilirlik.spec.ts`).
- [ ] Panelde uzun formda (ör. ürün) sayfanın altına inip Kaydet'e basınca
      hata çıkarsa ekran üstteki hataya kayar; aynı hata yeniden çıkınca da.
- [ ] Panel listesinde arama yazıp hemen bir kayda tıklayınca o kayıt açılır;
      bekleyen arama listeye geri döndürmez.
- [ ] Demo modunda tarayıcı deposu doluyken panel işlemleri (stok süresi,
      yayına al/kaldır) "İşlem yapılamadı" der, "Kaydedildi" demez.
- [ ] Telefon genişliğinde menü, ürün sayfası, sepet, ödeme ve panel
      kullanılabilir.
- [ ] Telefonda, tablette ve dizüstünde hiçbir sayfa yana taşmaz; sekmeler
      sığmayınca alt satıra geçer, hiçbir sekme ekranın dışında kalmaz
      (panelde ürün düzenleme ve Mağaza Ayarları, sitede ürün sayfası).
      Geniş tablolar kendi kutusunda yana kayar. Tarayıcı testi de dener
      (`tests/e2e/genislik.spec.ts`).
- [ ] Hız ([SEO.md](SEO.md) › 18; tarayıcının geliştirici araçları › Ağ):
  - Sayfa açılınca bağlantıların sayfaları önceden indirilmez (istek
    başlığında `next-router-prefetch` olan istek yok); masaüstünde bir
    bağlantının üzerine gelince, telefonda dokununca o sayfanın isteği
    gider ve sayfa açılır (madde 9).
  - Kategori sayfasında ilk ürün kartının, ürün sayfasında ana fotoğrafın
    görseli `fetchpriority="high"`; aşağıdaki görseller `loading="lazy"`
    (madde 16).
  - `/images/...` ve `/icons/...` yanıtında `Cache-Control: public,
    max-age=604800, stale-while-revalidate=86400`; sayfaların yanıtında bu
    yok (madde 3).
  - Gövde yazıları Inter ile çizilir (Öğeler › Hesaplanan › Görüntülenen
    yazı tipleri: "Inter Variable"); Türkçe harfli sayfada `inter-turkce`
    dosyası iner, `latin-ext` dosyaları inmez (madde 10).
  - Ana sayfada ve haber sayfasında yüklenirken içerik kaymaz (madde 6).
  - Tarayıcı testleri: `tests/e2e/hiz.spec.ts`, `tests/e2e/anasayfa.spec.ts`,
    `tests/e2e/tarama.spec.ts`.
- [ ] Erişilebilirlik (K-191; tarayıcı testi `tests/e2e/erisilebilirlik.spec.ts`):
  - Sayfada ilk **Tab** sol üstte "İçeriğe atla"yı gösterir; Enter'dan sonra
    Tab menüye değil sayfa içeriğindeki ilk öğeye gider.
  - Tab ile gezinirken her bağlantı ve düğmenin çevresinde kırmızı çerçeve
    görünür (ürün sayfasındaki adet kutusu dahil; panelde de); form
    alanlarında kenarlık kızarır, ikinci çerçeve çıkmaz; fareyle tıklanan
    düğmede çerçeve çıkmaz.
  - Telefonda başlıktaki simgelere, ürün kartındaki kalbe, adet artır/azalt
    düğmelerine, sepetteki **Kaldır**'a ve pencerelerin **Kapat**'ına
    simgenin biraz dışından dokununca da çalışır; görünüşleri değişmemiştir.
  - Dar telefonda (390 px) sepetteki **Kaldır** tam görünür (adet kutusuyla
    fiyatın altına geçer).

---

## 3. Menü, alt bilgi ve ana sayfa

- [ ] Üst menü: FORCE · Ekipmanlar · Güvenlik · Aksesuarlar · Dolgu
      Metalleri · Destek ve Garanti · Keşfet. FORCE menü açmaz, `/force`'u
      açar (telefon menüsünde de en üstte; `tests/e2e/force.spec.ts`).
- [ ] Ürün menülerinde (Ekipmanlar, Güvenlik, Aksesuarlar, Dolgu
      Metalleri) her grubun yanında kendi simgesi, telefon menüsünde de;
      panelden eklenen yeni grupta genel kutu simgesi; geniş ekranda grup
      adları tek satır (K-161; `tests/e2e/destek.spec.ts`).
- [ ] `/force`: açılışta dev FORCE yazısı, önünde ortada Force kataloğunun
      kapağındaki kaynak ustası, ustanın altında aralıklı dört makine
      (gerçek renkli fotoğraflar; üst üste binmez); yazı okunur, usta
      makinelerin arkasında kalmaz; açılışta slogan, düğme ve kırmızı
      "Zenweld Force Serisi" üst yazısı yok. Kaydırınca makineler ve
      usta yerinden oynamaz; kıvılcım, yanıp sönen zemin çizgisi, "Kaydırın"
      yazısı, bölüm başlarında uzayan çizgi, sıra numarası ve sayan rakam
      yoktur; bölümler yalnızca yumuşakça belirir. Dört makine bölümünde
      Force kataloğundaki tür ve slogan ("MIG kaynağında profesyonel
      çözüm!"), Öne Çıkan Özellikleri listesi, görselin altında özellik
      simgeleri, rakamlar, fiyat, Sepete Ekle, kalp ve Ürünü İncele (ürün
      sayfası) vardır. Hareket azaltma tercihinde her şey sabit ve görünür.
- [ ] `/force` kayan şeridin altında garanti vurgusu: "2 yıl garantili" |
      "Force bayiden al, +1 yıl kazan" (aynı boyda, arada kalın dik çizgi;
      30 gün açıklaması yok); **Garantini Başlat** `/garanti/kayit`'ı açar.
      Altında "Kompakt gövde. Tam güç." başlığı ve açıklaması (kırmızı
      "Zenweld Force Serisi" üst yazısı yok) ve makine kartları
      (`tests/e2e/force.spec.ts`).
- [ ] `/force` her makine bölümünde ve Teknik Özellikler tablosunda Sepete
      Ekle'nin altında **Bayi Bul**: ürün sayfasındaki Stoktaki Bayileri
      Gör'ün aynısı; o makineyi güncel stokta tutan bütün aktif bayiler
      (sayısı ürün sayfasındakiyle aynı; Force Bayi işareti kaldırılan bayi
      de görünür). Pencere üst menünün üstünde açılır, yazılar okunur
      (`tests/e2e/force.spec.ts`; veritabanı modu
      `tests/e2e-db/force.spec.ts`).
- [ ] ForceMIG 200, ForceTIG 200, ForceArc 200 ve ForceCut 45'in ürün
      sayfasında (ve ürün kartlarında) Force sayfasındaki gerçek renkli
      fotoğrafın aynısı görünür (açık gri zeminde).
- [ ] `/force` Teknik Özellikler (sayfanın en altı): yalnızca dört makine,
      açılışta dördü seçili; çarpı kolonu çıkarır, Seçimi temizle hepsini
      kaldırır (tablo yerine yönlendiren yazı). 11 satır ve değerler Force
      kataloğundaki gibi (ör. ForceTIG 200: 220 V, 5,00 kg; ForceCut 45:
      18–45 A, 340 V; makine kodu "ZW"siz). Ürün sayfalarındaki teknik
      özellikler değişmez. Her kolonun altında ürün kaydından fiyat, Sepete
      Ekle ve kalp; depoda olmayanda "STOKTA YOK" (iki modda;
      `tests/e2e-db/force.spec.ts`).
- [ ] `/force` kapanış teknik özelliklerin üstünde: "Force'u yakından görün." altında Destek ve Garanti
      (`/destek`); Yetkili Bayi Bul yok. Altında Force Bayileri haritası:
      örnek veride 19 bayi · 18 il, her ile bir nokta (Ankara'da "2"); ilin
      noktası ili seçer (tek bayili ilde bayinin bilgileri hemen açılır);
      listedeki bayiye dokununca adres, çalışma saatleri, Ara / WhatsApp /
      Yol Tarifi; İl seçimi listeyi daraltır. Panel › Bayiler'de Force Bayi işareti kaldırılan bayi
      haritadan çıkar; Yetkili Bayi ve Servis Ağı'nda rozetsiz ve normal
      işaretle görünür (iki modda; `tests/e2e/force.spec.ts`,
      `tests/e2e-db/force.spec.ts`, `tests/e2e-db/panel-bayi-agi.spec.ts`).
- [ ] Force yetkilileri (K-164): Force sayfasındaki haritada Ostim Kaynak
      Ekipmanları'nın kartında "Force yetkilileri" başlığıyla 2 kişi, sırayla
      Ayşe Demir (AD, Force Satış Sorumlusu; telefon, WhatsApp ve e-posta
      bağlantı) ve Hakan Çelik (yalnızca telefon). Aynı kart Yetkili Bayi ve
      Servis Ağı'nda, ana sayfa haritasında ve Bayi Bul'da da görünür; Force
      bayisi olmayan kartta yetkili yok.
- [ ] Panel › Bayiler: Force Bayi işaretli bayide **Force yetkilileri**;
      Yetkili Ekle, yukarı/aşağı taşı, sil; boş ad ya da telefonla, eksik
      telefonla, geçersiz e-postayla kaydedilmez (hata sırayı söyler); en
      fazla 5 kişi. Kaydedince listede "N yetkili" ve sitedeki kartlarda
      yeni sırayla görünür; Force Bayi işareti kalkınca sitede görünmez
      (iki modda; `tests/e2e/force.spec.ts`, `tests/e2e-db/force.spec.ts`,
      `tests/db/panel-bayi-agi.test.ts`).
- [ ] Ana sayfa tanıtım alanında **Force Serisini İncele** `/force`'u açar.
- [ ] Bölüm menüsünde grup başlığı grup sayfasına, kategori kategori
      sayfasına gider; bölüm adına tıklanınca bölüm sayfası açılır.
- [ ] Destek ve Garanti menüsü: solda başlık, açıklama ve **Tümünü Gör**;
      sağda iki kolonda sembolleriyle sekiz bağlantı: İletişim, Yetkili Bayi
      ve Servis Bul, Servis Talebi, Sık Sorulan Sorular | Garanti Kaydı,
      Garanti Sorgulama, Garanti Koşulları, İade ve Değişim. **Tümünü Gör**
      ve **Destek ve Garanti** başlığı `/destek`'i açar
      (`tests/e2e/destek.spec.ts`).
- [ ] Keşfet menüsü: başlığa tıklamak sayfa açmaz; solda başlık ve
      açıklama, "Tümünü Gör" yok; sağda Kurumsal (3), Güncel (3), Diğer (4)
      başlıklı kolonlarda sembollü bağlantılar.
- [ ] Bir menü açıkken arkadaki sayfa bulanık görünür; bulanık alana
      tıklayınca ya da **Esc** ile menü kapanır.
- [ ] `/destek`: sekiz kart menüdeki sırayla (İletişim ilk) sayfalara
      gider; sayfada adres ve telefon kutusu yoktur. İletişim sayfasındaki
      e-posta, iki ofisin adresi ve telefonları Mağaza Ayarları › Şirket ve
      İletişim'dekilerle aynıdır (iki modda; `tests/e2e-db/destek.spec.ts`).
- [ ] Mobil menüde her bölümde ve Destek ve Garanti'de **Tümünü Gör** vardır;
      Keşfet'te Kurumsal, Güncel, Diğer başlıkları vardır, Destek ve
      Garanti'de kolon başlığı yoktur; **Teklif Al bağlantısı yoktur**
      (masaüstüyle aynı).
- [ ] Alt bilgi sütunları: Destek, Garanti, Kurumsal, Güncel, Diğer,
      Politikalar & Yasal; İletişim Destek sütunundadır.
- [ ] Sağ üstteki kullanıcı menüsünde Hesabım ve Siparişlerim vardır,
      **Tekliflerim yoktur**.
- [ ] Alt bilgide Politikalar & Yasal altında 11 yasal metin vardır.
- [ ] Alt bilgide bülten kaydı: izin kutusu boş gelir; işaretlemeden kayıt
      olmaz ("Bülten kaydı için onay kutusunu işaretleyin."); kayıt hiçbir
      yere gönderilmez.
- [ ] İlk ziyarette çerez bandı çıkar (Tümünü Kabul Et / Tümünü Reddet /
      Tanımlama Bilgisi Ayarları); seçim yapılınca aynı tarayıcıda bir daha
      sorulmaz.
- [ ] İletişim haritası (K-172): çerezleri kabul eden tarayıcıda iki ofis
      haritası hemen görünür. "Tümünü Reddet" denmiş ya da seçim yapılmamış
      tarayıcıda harita yerine "Haritayı göster" düğmesi çıkar ve Google'a
      istek gitmez (geliştirici araçları › Ağ); düğmeye basınca o ofisin
      haritası açılır. Seçim yapılmamışken bantta "Tümünü Kabul Et"e
      basınca iki harita sayfa yenilenmeden açılır.
- [ ] Alt bilgideki yıl tarayıcının saatinden gelir: yıl değiştikten sonra
      eski sayfa açılınca yeni yıl yazar, konsolda hata çıkmaz.
- [ ] Ana sayfa sırası: tanıtım alanı → güven şeridi → Ne arıyorsunuz?
      (kategori kartları) → Force Serisi → Jasic Lazer Ürünleri →
      Kampanyalı Ürünler → Ürün Seçici bandı → bayi haritası → videolar
      ("Gerçek İşler, Gerçek Kaynak") → Neden Zenweld? → Müşterilerimiz Ne Diyor? → kurumsal teklif ve bayilik
      kartları → Sık Sorulan Sorular (ilk 6) ve Blog (en yeni 3)
      (`tests/e2e/anasayfa.spec.ts`).
- [ ] Ana sayfa videoları (K-125): sayfa açılınca videoların yalnızca kapak
      resmi görünür, sayfada YouTube oynatıcısı (iframe) yoktur; ortadaki
      kartta **Oynat**'a basınca `youtube-nocookie.com` oynatıcısı açılır ve
      video oynar; ok, nokta ya da yandaki karta tıklanınca bütün şerit
      kayar, o video ortaya gelir (uzar, renklenir) ve oynatıcı kapanır;
      liste sonsuz döner; telefonda parmakla kaydırılır. Kapak resmi
      bulanık değildir (YouTube'un yüksek çözünürlüklü kapağı). Ürünü
      olan videonun sağında yapışık ürün kartı durur (fotoğraf, ad, geniş
      ekranda öne çıkan özellikler, fiyat, favori, adet ve Sepete Ekle;
      Y300 QCW'de Sepete Ekle hızlı seçim penceresini açar, Tepe Güç
      seçilir); kartın adı ve fotoğrafı ürün sayfasını açar;
      kaydırınca video ve kart birlikte kayar; videonun altında ayrıca
      ürün satırı yoktur. Örnek veride 5 video Y300 QCW'nin kartıyla
      görünür, Y300 QCW'nin ürün sayfasında video yoktur
      (`tests/e2e/anasayfa.spec.ts`).
- [ ] Tanıtım alanı 7 saniyede bir sonraki sayfaya geçer (Zenweld → Force
      Serisi → Jasic Lazer); fare üzerindeyken durur; sekmeler ve oklar
      sayfayı değiştirir; telefonda parmakla kaydırılır. Telefonda sayfanın
      sekme adı başlığın üstünde yazar.
- [ ] Güven şeridi sabit yazıdır (29+ bayi ve servis noktası, 25 şehir,
      +12 ay, 12 taksit, ₺5.000, 14 gün iade hakkı, Havale & Kredi Kartı &
      Vadeli & Çek, 2 ofis); panelde bayiler, mağaza ayarları ya da şirket
      bilgileri değişse de aynı kalır (iki modda;
      `tests/e2e/anasayfa.spec.ts`, `tests/e2e-db/anasayfa.spec.ts`).
- [ ] Kategori kartları Ekipmanlar'ın kategorilerini panel sırasıyla ve
      ürün sayılarıyla gösterir (sıra numarası yok), kategori sayfasına
      gider; altta
      Güvenlik, Aksesuarlar ve Dolgu Metalleri kartları bölüm sayfasına
      gider.
- [ ] Force Serisi şeridinde Model Serisi Force olan, Jasic şeridinde
      markası Jasic olan yayındaki ürünler vardır.
- [ ] Jasic şeridinden sonra Çok Fonksiyonlu Kaynak Makineleri şeridi
      ("Multiprocess") vardır: o kategorinin yayındaki ürünleri; "Tümünü
      Gör" kategori sayfasını açar. Kampanyalı Ürünler bölümü yoktur.
- [ ] Ana sayfa yorum şeridinde panelde "Ana sayfada göster" denmiş en fazla 10
      onaylı yorum görünür.

---

## 4. Katalog

- [ ] `/ekipmanlar` grupları **resimli kartlarla** gösterir (Lazer Makineleri,
      Kaynak Makineleri).
- [ ] `/ekipmanlar/kaynak-makineleri` kategorileri **kartlarla** gösterir,
      ürün listelemez.
- [ ] Aksesuarlar menüsünün ilk grubu **Lazer Aksesuarları**'dır; altında
      Lazer Kaynak Kafaları, Lazer Temizleme Kafaları, Lazer Tel Sürme
      Üniteleri, Lazer Sarf Malzemeleri ve Lazer Yedek Parçaları vardır.
      Kartlarda sahibinin notlarından yazılan açıklama ve "0 ürün" görünür;
      kategori sayfası "Bu kategoriye henüz ürün eklenmedi." yazar.
- [ ] Güvenlik, Aksesuarlar ve Dolgu Metalleri'nde ürün yoktur (KARARLAR
      K-78): menüleri, bölüm ve grup sayfaları açılır; kartlarda "0 ürün",
      kategori sayfalarında "Bu kategoriye henüz ürün eklenmedi." yazar.
- [ ] Ekipmanlar'da sahibinin listelerindeki 40 ürün vardır (MMA 6, TIG 8,
      MIG 9, Çok Fonksiyonlu 6, Plazma 4, Lazer Kaynak 1, Lazer Temizleme 3,
      Lazer Markalama 3). Lazer Kaynak'ta yalnızca Y300 QCW var (Jasic lazer
      kaynaklar sonra, KARARLAR K-74). Fiyatlar temsili: 999.999 ₺ + KDV.
- [ ] ForceMIG serisi (125, 185 MP, 200, 205 DP) Çok Fonksiyonlu'dadır.
      Force serisi ürünlerin sayfasında Teknik Özellikler, Ürün Açıklaması,
      Kutu İçeriği ve Öne Çıkan Özellikler sahibinin listesindeki gibidir (ör.
      ForceArc 200: "Ağırlık: 3,56 kg"); yeni 5 Force ürününün kodu
      `ZW-GECICI-…`.
- [ ] Ürün adı model ve türü içerir (ör. "Ultimate 405 THP TIG Argon Kaynak
      Makinesi"); Jasic ürünlerinin adında "Jasic" yazar.
- [ ] Ultimate 405 MTS'de Hava Soğutmalı ve Su Soğutmalı seçilince fotoğraf
      o halin fotoğrafına değişir; `?secenek=su_3-m_5-m` linki su
      fotoğrafıyla açılır.
- [ ] Fotoğrafı olmayan ürün (ör. Ultimate 255 MMA) ve soğutma hali (ör.
      Ultimate 405 THP'de Hava) alt kategorinin kart çizimini gösterir;
      Force serisinin 5 ürünü (ör. ForceArc 250 MMA) ortak geçici
      fotoğrafı; ForceArc 200 MMA, ForceTIG 200, ForceMIG 200 ve ForceCut
      45 kendi fotoğrafını; ForceArc 400 CEL MMA alt kategorinin çizimini
      gösterir;
      Ultimate 505 MTS'nin kartında su soğutmalı fotoğrafı görünür.
- [ ] Kategori sayfası ürünleri listeler; aynı gruptaki diğer kategorilerin
      şeridi yoktur.
- [ ] Kategoride "Önerilen" sıralama paneldeki Sıra numarasına göredir;
      eşit numaralar ada göre.
- [ ] MIG kategorisinde solda Model Serisi (Ultimate (6), Evomig (3)),
      Çalışma Modu ve Fiziki Yapı görünür; Şebeke Voltajı ve Amper görünmez.
      Lazer Temizleme'de Fiziki Yapı ve Lazer Tipi görünür, Güç görünmez.
- [ ] Evomig seçilince 3 ürün kalır ve adres `?model-serisi=evomig` olur;
      Puls da seçilince liste değişmez (Çalışma Modu eşlenmemiş).
- [ ] Panelde bir ürüne Fiziki Yapı: Kompakt işaretlenince sitede Kompakt
      seçilince yalnızca o ürün kalır; diğer Fiziki Yapı değerleri (0) ve
      soluk görünür.
- [ ] Filtreli adres yeni sekmede aynı seçimle açılır; ürün sayfasından geri
      dönülünce seçim korunur.
- [ ] Uyan ürün yoksa "Seçtiğiniz filtrelere uyan ürün yok." ve **Filtreleri
      Temizle** çıkar; Filtreleri Temizle seçimi ve sıralamayı sıfırlar,
      adres filtresiz olur.
- [ ] Telefonda filtreler "Filtreler (N)" penceresinde açılır.
- [ ] Filtresi olmayan kategoride (ör. MIG Torçları) yalnızca sıralama
      vardır.
- [ ] `/ekipmanlar?grup=kaynak-makineleri` 404 verir.
- [ ] Konum satırında (breadcrumb) her seviye tıklanabilir.
- [ ] Kategori ve grup kartında görsel yoksa ilk ürünün fotoğrafı görünür
      (örnek veride her kartın çizimi var; panelden Kart Görseli kaldırılarak
      denenir).
- [ ] Tanıtım metni girilmiş grup ve kategoride sayfanın altında "<ad>
      Hakkında" bölümü çıkar; boşsa çıkmaz.

---

## 5. Ürün sayfası ve seçenekler

**Fiyat ve kampanya:**

- [ ] Büyük fiyat KDV dahildir; altında "<tutar> KDV Hariç · KDV %20" yazar.
- [ ] Kampanyalı üründe normal fiyat üstü çizili, kampanya fiyatı vurgulu
      (Ultimate 250 MTC: normal 1.199.999 ₺, kampanya %12 → **1.055.999 ₺**,
      KDV hariç 879.999 ₺).
- [ ] %25 ve üzeri kampanyada "Flaş İndirim" yazar (ForceArc 200 MMA: %25 →
      899.999 ₺).
- [ ] (Veritabanı modu) Yayından sonra panelde başlatılan ya da biten
      kampanya, JavaScript kapalı açılan ürün sayfasında da o anın fiyatıyla
      görünür (sayfanın kaynağında ve Google'a giden fiyatta aynı tutar).

**Seçenekler** (Ultimate 250 MTC; torç uzunlukları temsili):

- [ ] Sayfa açılınca ilk seçenek seçilidir (3 m), kod **ZW30100000024-3M**.
- [ ] **4 m** seçilince ürün kodu **ZW30100000024-4M**, adres `?secenek=4-m`.
- [ ] **5 m** seçilince kod **ZW30100000024-5M**; Teknik Özellikler'de "Ürün
      Kodu: ZW30100000024-5M" ve "Torç Uzunluğu: 5 m".
- [ ] `/urun/ultimate-250-mtc?secenek=5-m` doğrudan açılınca 5 m seçili gelir.
- [ ] Kombinasyona panelde ayrı fiyat farkı, kutu içeriği ya da teknik değer
      girilince o kombinasyon seçildiğinde sitede o değerler görünür (örnek
      veride yok; panelde Seçenekler sekmesinden denenir).
- [ ] Seçenek değişince **yorumlar değişmez** (ortak havuz).
- [ ] Seçenek değişince "Stoktaki Bayileri Gör" ve online satıcılar o
      seçeneği stokta tutanlara göre değişir.

**Birden çok seçenek** (Ultimate 405 THP ve Ultimate 405 MTS):

- [ ] Ultimate 405 THP'de Soğutma (Hava / Su) ve Torç Uzunluğu (4 m / 8 m)
      ayrı satırdır; ilk kombinasyon Hava · 4 m seçili gelir, kod
      **ZW30100000011-4M**.
- [ ] **Su** ve **8 m** seçilince kod **ZW30100000012-8M**, adres
      `?secenek=su_8-m`; Teknik Özellikler'de "Soğutma: Su Soğutmalı",
      "Torç Uzunluğu: 8 m". Bu link o kombinasyonla açılır.
- [ ] Ultimate 405 MTS'de üç seçenek (Soğutma, Torç Uzunluğu 3/4/5 m, Ara
      Paket Uzunluğu 5/10 m); ör. Hava · 3 m · 5 m kodu
      **ZW30100000027-3M-AP5M**.
- [ ] Panelden bir kombinasyon çıkarılınca (ör. Su · 4 m) o değer diğer
      seçimle birlikte kesik çizgili ve soluk görünür; seçilince satılan ilk
      kombinasyona geçilir.
- [ ] Sepette ve teklif listesinde satır "Soğutma: Su Soğutmalı · Torç
      Uzunluğu: 8 m" yazar ve kombinasyonun kodunu gösterir.
- [ ] Y300 QCW'de Tepe Güç seçenekleri: 600 W (**ZW40100000113**), 1000 W
      (**ZW40100000114**).

**Diğer:**

- [ ] Sekmeler: Teknik Özellikler, Ürün Açıklaması, Kutu İçeriği, Garanti,
      SSS; kutu içeriği boş üründe Kutu İçeriği sekmesi görünmez.
- [ ] JavaScript kapalı açılan ürün sayfasında beş sekmenin metni de var
      (Ürün Açıklaması, Kutu İçeriği, Garanti, SSS soruları); seçili
      olmayan gizli. Kutu içeriği olmayan kombinasyona geçilince Teknik
      Özellikler gösterilir.
- [ ] Favori kalbi **Sepete Ekle düğmesinin yanındadır**; tıklanınca ürün
      Favorilerim'e girer.
- [ ] Ürün sayfasında **teklif düğmesi ya da teklif yazısı yoktur.**
- [ ] Sepete Ekle, depoda stoğu olan her yayındaki üründe çalışır; stoğu
      olmayan üründe STOKTA YOK görünür (bkz. 7 › Zenweld depo stoğu).
- [ ] Online satıcı kartları yalnızca stokta ve ürün linki olan satıcılardır;
      kart ürünün satıcıdaki sayfasına yeni sekmede gider; kartta "STOKTA"
      yazmaz, fiyat ve adet görünmez; Zenweld'in kendi mağazası en baştadır.
- [ ] "Stoktaki Bayileri Gör" yalnızca stoğu olan bayileri haritada gösterir.
- [ ] Değerlendirme yazılabilir; puan, ad ve yorum zorunlu; gönderince
      "Değerlendirmeniz alındı. Yayınlanmadan önce ekibimiz tarafından kontrol
      edilecek." yazar ve yorum panelde onaylanana kadar görünmez.
- [ ] Ürün destek sorusu gönderilebilir; soru boşken ve üye olmayan
      ziyaretçide e-posta ya da telefon olmadan gönderilmez.

---

## 6. Arama ve Ürün Seçici

- [ ] Arama Türkçe karakter farkını gözetmez ("kaynak" / "KAYNAK").
- [ ] Kategoride "İsme göre (A-Z)" seçilince adres `?siralama=ad` olur;
      2. sayfa aynı sıralamayla açılır, iki sayfada ortak ürün olmaz;
      **Filtreleri Temizle** sıralamayı da kaldırır.
- [ ] Teklif listesi: tarayıcıdaki kayıt bozulsa da (`zenweld.quotelist.v1`)
      site açılır, liste boş başlar; adet kutusuna 50000 yazılınca 9999 olur.
- [ ] Aramada sabit sayfanın başlığı sayfanın adıdır: "teklif" → "Teklif
      Al", "nereden alabilirim" → "Yetkili Bayi ve Servis Ağı".
- [ ] Panelde ürüne yazılan anahtar kelimeyle ürün aramada bulunur.
- [ ] Aramadaki fiyat ürünün kendi KDV oranıyla hesaplanır.
- [ ] Seçenekli ürün kombinasyon koduyla bulunur (ör. `ZW30100000012` →
      Ultimate 405 THP). Seçenekli ürünün kartında kod yazmaz.
- [ ] Ürün Seçici açılır, üç soruyu sorar ve sonuç ekranına gelir.
      Sonuçların doğruluğu denenmez: sorular ve süzme mantığı bütün ürünler
      kesinleşince en son kurulacak ([KARARLAR.md](KARARLAR.md) K-69).

---

## 7. Sepet

- [ ] Tutarlar tam liraya yuvarlanmaz (K-180): KDV hariç 999.999 ₺'lik
      ürün sitede ₺1.199.998,80 görünür; panelde KDV hariç fiyatı 1.250,50
      olan ürün sitede ₺1.500,60, %10 kampanyayla ₺1.350,54 görünür. Tam
      tutar kuruşsuz yazılır (₺1.200). Sepet, ödeme, sipariş detayı,
      sözleşme ve "Yeni sipariş" e-postası aynı kuruşlu tutarı gösterir
      (iki modda da).
- [ ] Aynı ürün ve seçenek tekrar eklenince adet artar; farklı seçenek ayrı
      satırdır ve seçenek adıyla kodu yazar.
- [ ] Adet 1–99 arasında kalır (500 yazılınca 99 olur).
- [ ] Adet depo stoğuyla sınırlı (K-181; iki modda): panelde ya da
      veritabanında bir ürünün depo stoğu 3 yapılır. Ürün sayfasında +
      ile 4 istenince adet 3'te kalır ve "Bu ürün için stokta yalnızca 3
      adet bulunuyor." yazar; 3 adet sepete eklenir, bir daha Sepete
      Ekle'ye basılınca eklenmez, aynı uyarı çıkar. Sepette + ile 4
      istenince adet 3'te kalır, uyarı çıkar. Stok 2'ye inince satırda
      "…yalnızca 2 adet…" yazar, Ödemeye Geç kapanır; adet 2 yapılınca
      açılır. Veritabanı modunda ödeme sayfası açıkken stok düşerse
      sipariş alınmaz ("Sepetinizdeki bir ürünün adedi stoktakinden
      fazla…").
- [ ] Ürün kartında adet ve Sepete Ekle (K-126): her kartta adet kutusu
      (– / +) ve Sepete Ekle var, "Seçenekleri Gör" yok. Seçeneksiz üründe
      (ForceMIG 200) adet 2 → Sepete Ekle: pencere açılmaz, sepete 2 adet
      girer. Seçenekli üründe (Ultimate 405 MTS) Sepete Ekle "Seçenek
      Seçin" penceresini açar; karttaki adet pencereye gelir, ilk
      kombinasyon seçilidir; seçim değişince fotoğraf, kod ve fiyat
      değişir; Su Soğutmalı seçilince düğme STOKTA YOK. Pencerede Sepete
      Ekle seçilen kombinasyonu ve adedi ekler ve pencere kapanır; ✕, Esc
      ve dışına tıklama da kapatır. Eklenince kart düğmesi 2 saniye "Sepete
      eklendi" yazar, sonra yine Sepete Ekle; adet 1'e döner; üstteki sepet
      sayısı artar. Aynı ürünün iki kombinasyonu sepette ayrı satırdır.
      Telefonda, video yanındaki kartta ve Force sayfasında adet kutusu ve
      düğme sığar (`tests/e2e/secenek.spec.ts`,
      `tests/e2e-db/hizli-secim.spec.ts`).
- [ ] Ara toplam 5.000 ₺ altındaysa kargo 250 ₺ ve "ücretsiz kargoya kalan"
      tutar görünür; 5.000 ₺ ve üzerinde kargo ücretsiz. (Örnek fiyatlar 999.999 ₺;
      Mağaza Ayarları'nda sınır ürün fiyatının üstüne çıkarılarak ya da
      panelde bir ürünün fiyatı düşürülerek denenir.)
- [ ] Yayından kaldırılan ürünün satırı sepette görünmez.
- [ ] Ürünün sepetteki seçeneği panelden kaldırılınca o satır görünmez.
- [ ] Sepet sayfa yenilenince ve sekmeler arasında korunur.

**Zenweld depo stoğu** (örnek veride ForceArc 280 MMA ve UV-5 stoksuz,
Ultimate 405 MTS'nin su soğutmalı kalemi stoksuz; [IS-KURALLARI.md ›
20](IS-KURALLARI.md#20-zenweld-depo-stoğu)):

- [ ] ForceArc 280 MMA'nın kartında görselin altında STOKTA YOK yazar ve
      kart düğmesi devre dışı STOKTA YOK'tur; ürün sayfasında adet kutusu ve
      Sepete Ekle yerine devre dışı STOKTA YOK görünür.
- [ ] Ultimate 405 MTS'nin kartında STOKTA YOK yazmaz; ürün sayfasında Su
      Soğutmalı seçilince STOKTA YOK, Hava Soğutmalı seçilince Sepete Ekle.
- [ ] Sepete eklenmiş bir ürünün stoğu 0 olunca sepette STOKTA YOK yazar,
      Ödemeye Geç devre dışı kalır ve uyarı çıkar; ödeme sayfasında Siparişi
      Tamamla aynı uyarıyı verir.
- [ ] Stoksuz ürün için Teklif Al'da teklif istenebilir; stoktaki bayiler
      ürün sayfasında gösterilmeye devam eder.

**Kupon** (örnek veride HOSGELDIN5, LAZER25000, YAZ10, KIS15 (henüz
başlamadı), OZEL15;
[IS-KURALLARI.md › 21](IS-KURALLARI.md#21-kuponlar)):

- [ ] Sepette "hosgeldin5" yazılıp Uygula'ya basılınca "HOSGELDIN5 kuponu
      uygulandı." ve özette "Kupon (HOSGELDIN5)" satırı çıkar; indirim
      ara toplamın %5'idir (kuruşuyla; K-180).
- [ ] YAZ10: "Bu kuponun süresi dolmuş."; olmayan kod: "Bu kupon kodu
      geçerli değil."; kod sepete kaydedilmez.
- [ ] LAZER25000 lazer kaynak makinesi olmayan sepette "Sepetinizde bu
      kuponun geçerli olduğu ürün yok."; 500.000 ₺ altındaki sepette en az
      tutar uyarısı verir (örnek fiyatlar 999.999 ₺ olduğundan panelde
      kuponun En az sepet tutarı ürün fiyatının üstüne çıkarılarak denenir).
- [ ] Kupon düşüldükten sonra tutar ücretsiz kargo sınırının altına inerse
      kargo ücreti eklenir; kupon kargoya uygulanmaz. (Örnek fiyatlar 999.999 ₺;
      Mağaza Ayarları'nda sınır ürün fiyatının üstüne çıkarılarak ya da
      panelde bir ürünün fiyatı düşürülerek denenir.)
- [ ] Kişiye özel OZEL15: girişsiz sepette uygulanır ve "ödeme adımında
      … kontrol edilir" notu çıkar; README'deki Bireysel hesapla giriş
      yapılınca "Bu kupon hesabınıza tanımlı değil…" olur ve ödemeye
      geçilmez. Panelde OZEL15'e bu hesabın e-postası eklenince uygulanır.
- [ ] Uygulanmış kupon panelden pasife alınınca sepette kırmızı uyarı çıkar,
      indirim düşülmez ve Ödemeye Geç devre dışı kalır; Kuponu kaldır ile
      devam edilir.

---

## 8. Ödeme ve sipariş

- [ ] Girişsiz `/odeme`: "Sipariş vermek için giriş yapın…" ve Giriş Yap /
      Üye Ol; girişten sonra ödemeye dönülür, sepet korunur.
- [ ] Kayıtlı adres seçilebilir; yeni adres girilip "adreslerime kaydet"
      ile kaydedilebilir.
- [ ] Bireysel faturada geçersiz T.C. kimlik no: "Geçerli bir T.C. kimlik
      numarası girin."
- [ ] Kurumsal faturada 10 haneden farklı ya da sağlaması tutmayan VKN (ör.
      1234567891): "Vergi numarası geçersiz: 10 haneli olmalı; haneleri
      kontrol edin." 1234567890 kabul edilir.
- [ ] Geçersiz kart numarası, son kullanma ya da CVC hata verir.
- [ ] Kart kapalı (K-182; canlı sunucuda, `ODEME_SAGLAYICI` boşken):
      zenweld.com'da ödeme sayfasında Kredi / Banka Kartı görünmez, Havale
      / EFT seçili gelir ve "Kartla ödeme şu an kullanılamıyor…" yazar;
      kartlı sipariş isteği 409 ile reddedilir. `ODEME_SAGLAYICI`'ya
      kuruluşun adı yazılınca kart görünür. Demo ve deneme adresinde kart
      açıktır.
- [ ] Test kartı girilince kart programı ve banka görünür; Tek Çekim her
      zaman vardır; taksitler o bankanın açık taksitleridir.
- [ ] Toplam 1.000 ₺ altındaysa yalnızca tek çekim sunulur. (Örnek fiyatlar
      999.999 ₺; Mağaza Ayarları'nda taksit alt sınırı ürün fiyatının
      üstüne çıkarılarak ya da panelde bir ürünün fiyatı düşürülerek
      denenir.)
- [ ] Vade farklı taksitte vade farkı ayrı satırda görünür ve düğmedeki tutara
      eklenir.
- [ ] Sözleşme onayı işaretlenmeden sipariş verilmez; bağlantılar siparişin
      bilgileriyle doldurulmuş Ön Bilgilendirme Formu ve Mesafeli Satış
      Sözleşmesi'ni açar.
- [ ] Kartla sipariş: "3D Secure doğrulanıyor…" beklemesi, sonra sipariş
      **Hazırlanıyor** durumunda açılır; numara `SIP-<yıl>-<5 hane>`.
- [ ] "3D Secure doğrulanıyor…" sırasında **Sepete dön**'e basılırsa sipariş
      verilmez, sepet olduğu gibi kalır, sayfa sepette kalır.
- [ ] Ödemede girişsizken **Üye Ol** → üyelikten sonra ödeme sayfası açılır.
- [ ] Havaleyle sipariş **Ödeme Bekleniyor** açılır; son ödeme bugün + 3 gün;
      banka hesapları ve IBAN kopyalama görünür.
- [ ] Ödemesi beklenen 2 havale siparişi olan üye üçüncü havale siparişini
      veremez: "Ödemesi beklenen 2 havale / EFT siparişiniz var…" yazar,
      sepet ve form kalır; aynı sepet kartla verilir. Siparişlerden biri
      panelde **Ödeme Alındı** yapılınca havale siparişi yeniden verilir
      (iki modda da; K-179).
- [ ] Sipariş sonrası sepet boşalır ve sipariş detayı açılır.
- [ ] Sipariş detayında ürün adı, seçenek ve kod sipariş anındaki gibidir;
      ürün panelde değiştirilse de değişmez.
- [ ] Kuponlu siparişte ödeme özetinde, sözleşmelerde, sipariş detayında ve
      "Yeni sipariş" e-postasında kupon satırı görünür; vade farkı kupon
      düşülmüş toplamdan hesaplanır.
- [ ] Kişi başı 1 kullanımlı kuponla sipariş veren üye aynı kuponu tekrar
      uyguladığında "Bu kuponu kullanım hakkınız dolmuş." görür.
- [ ] (Veritabanı modu) Ödeme sayfası açıkken panelde ürünün fiyatı
      değiştirilir; Öde'ye basınca "Fiyatlar güncellendi…" çıkar, özet
      kendiliğinden yeni tutarı gösterir (yüzdelik kuponlu sepette indirim
      de yeni fiyatla), formdaki bilgiler kalır; yeniden basınca sipariş
      yeni tutarla verilir.
- [ ] Kupon indirimi satırlara dağıtılırken hiçbir satıra eksi pay düşmez
      (ör. 18 satırlı sepete 1 ₺ kupon); sipariş hatasız verilir.
- [ ] (Veritabanı modu) Kupon denetimi sunucuya ulaşamazsa "Bu kupon kodu
      geçerli değil." yazmaz; "Kupon şu an doğrulanamadı…" yazar ve sunucu
      cevap verince kupon kendiliğinden uygulanır.
- [ ] (Veritabanı modu) Siparişlerim okunamazsa "Henüz siparişiniz yok."
      yazmaz; "Siparişleriniz şu an okunamadı…" ve **Tekrar Dene** çıkar.
- [ ] Veritabanı modunda Tekliflerim, Favorilerim, Garantilerim, Servis
      Taleplerim, Mesajlarım ve Adreslerim okunamazsa "kayıt yok" yazmaz;
      "Kayıtlarınız şu an okunamadı…" ve **Tekrar Dene** çıkar; Genel
      Bakış'ta sayı "—" (`tests/e2e-db/hesap-verisi.spec.ts`).
- [ ] (Demo modu) Tarayıcının deposu doluyken sipariş verilmez: ödeme
      sayfasında hata yazar, sepet boşalmaz.
- [ ] Panelde reddedilmiş iade talebi, siparişin diğer talepleriyle
      birlikte sipariş adedini aşıyorsa yeniden açılmaz ("Bu talep yeniden
      açılamaz…").

---

## 9. Üyelik ve Hesabım

- [ ] Üye Ol'da "Kullanım Koşulları" kutusu zorunludur ve boş gelir; kampanya
      e-postası kutusu isteğe bağlı ve boş gelir.
- [ ] Kayıt olan üye **hemen** giriş yapmış olur ve Hesabım'a gider; panel
      onayı gerekmez; "Onay Bekliyor" yazısı hiçbir yerde yoktur.
- [ ] Aynı e-postayla ikinci kayıt: "Bu e-postayla hesap açılamadı. Hesabınız
      varsa giriş yapın ya da şifrenizi sıfırlayın."
- [ ] Yönetici hesabıyla sitede giriş: "E-posta ya da şifre hatalı." (olmayan
      hesapla ve yanlış şifreyle de aynı mesaj).
- [ ] Panelde askıya alınan üye giriş yapamaz; açık oturumu kapanır.
- [ ] `/giris?next=https://baska-site` girişten sonra dış siteye gitmez;
      `/kayit?next=https://baska-site` üyelikten sonra da gitmez (Hesabım açılır).
- [ ] Oturum kapalıyken `/hesabim/siparislerim` açılıp **Giriş Yap**'a
      basılınca girişten sonra Siparişlerim açılır; girişteki **Üye Ol**
      bağlantısı da `?next=` adresini taşır.
- [ ] Veritabanı modunda Üye Ol'da **Hesap Oluştur**'a, Adreslerim'de
      **Kaydet**'e, sepette kupon **Uygula**'ya çift tıklama tek istek
      gönderir (tek üye, tek adres; "hesap açılamadı" hatası çıkmaz).
- [ ] `/giris`'te Teknik Servis Girişi'nin altında "Bayi ya da satış
      temsilcisi misiniz? **B2B Girişi**"; bağlantı `/b2b`'yi açar:
      bembeyaz sayfa, üst menü, alt bilgi ve çerez kutusu yok, yalnızca
      "zenweld.com'a geri dön" düğmesi (ana sayfaya gider); sayfa ve
      `X-Robots-Tag` başlığı noindex (K-165; `tests/e2e/b2b.spec.ts`,
      `tests/e2e/tarama.spec.ts`).
- [ ] Hesabım menüsü: Genel Bakış, Profil, Tekliflerim, Siparişlerim,
      Favorilerim, Garantilerim, Servis Taleplerim, Mesajlarım, Adreslerim
      (bireysel ve kurumsal üyede aynı).
- [ ] Siparişlerim'de durum geçmişi ve kargo takip numarası görünür.
- [ ] Panelde teklife, siparişe ve iade talebine iç not yazılıp teklife
      temsilci atanınca üyenin Tekliflerim ve Siparişlerim sayfalarında
      bunlar görünmez; veritabanı modunda `/api/formlar/teklifler` ve
      `/api/siparis/liste` yanıtlarında da `adminNote` ve `assignedTo`
      yoktur.
- [ ] Garantilerim'de "Yeni Garanti Kaydı" garanti kayıt sayfasına gider;
      form üyenin adı ve e-postasıyla dolu gelir.
- [ ] Adreslerim'de yeni adres eklenir; ilk adres varsayılan olur.
- [ ] Profil › Şifre Değiştir: yanlış mevcut şifre "Mevcut şifre hatalı.",
      tekrar farklıysa "Şifreler eşleşmiyor.", 8 karakterden kısa yeni şifre
      reddedilir; başarılıysa "Şifreniz değiştirildi." Çıkış yapınca eski
      şifreyle giriş "E-posta ya da şifre hatalı." der, yenisiyle girilir.
- [ ] Profil › Hesabımı Sil: yanlış şifreyle silinmez; doğru şifre ve onayla
      silinir, Giriş sayfasında "Hesabınız silindi." yazar; aynı e-postayla
      giriş "E-posta ya da şifre hatalı." der. Üyenin siparişleri panelde durur.
- [ ] Bireysel ve kurumsal üyede teslim edilen siparişin detayında **İade
      Talebi Oluştur** teslim gününden itibaren 14 gün görünür, sonra
      görünmez.
- [ ] Ürün seçmeden gönderilen talep: "İade edilecek en az bir ürün seçin."
      Gönderilen talep `IAD-<yıl>-<4 hane>` numarası ve "Yeni" durumuyla
      görünür; açık talep varken düğme görünmez.
- [ ] Site ve panel oturumu ayrıdır; birinden çıkış diğerini etkilemez.
- [ ] (Veritabanı modu, K-184) Yeni üye olunca Hesabım'ın üstünde "E-posta
      adresiniz (…) henüz doğrulanmadı…" uyarısı çıkar; `users`'ta
      `email_verified_at` boştur. Garantilerim "Garanti kayıtlarınızı görmek
      için e-posta adresinizi doğrulayın." der (e-postaya kayıtlı garanti
      olsa da). **Bağlantıyı Yeniden Gönder** hemen basılınca "Yeni bağlantı
      15 dakikada bir istenebilir…" çıkar.
- [ ] (Veritabanı modu, K-184) E-postadaki bağlantı `/eposta-dogrula`'yı
      açar; sayfa açılınca doğrulamaz, **E-postamı Doğrula**'ya basınca
      "E-posta adresiniz doğrulandı…" çıkar, Hesabım'daki uyarı kalkar ve
      Garantilerim kayıtları gösterir. Aynı bağlantı ikinci kez "Bağlantı
      geçersiz ya da süresi dolmuş…" verir. Yazışmalar › Üyelik'te
      doğrulama e-postası bağlantısız görünür.
- [ ] (Veritabanı modu, K-184) Kişiye özel kupon, e-postası doğrulanmamış
      üyede "Bu kişiye özel kuponu kullanmak için e-posta adresinizi
      doğrulayın…" der; doğrulanınca uygulanır.
- [ ] Kayıtlı bir e-postayla Üye Ol denenince "Bu e-postayla hesap
      açılamadı. Hesabınız varsa giriş yapın ya da şifrenizi sıfırlayın."
      çıkar (e-postanın kayıtlı olduğu söylenmez). Veritabanı modunda
      hesabın sahibine "Zenweld hesabınızla yeniden kayıt denendi" gider
      (Yazışmalar › Üyelik); 15 dakika içinde tekrar denenince ikincisi
      gitmez.
- [ ] Veritabanı modunda üyelik: üye olunca `db:studio`'da
      `users`'ta görünür, şifre özeti `$argon2id$` ile başlar. Tarayıcının
      geliştirici araçlarında `zw_oturum` çerezi HttpOnly'dir; sayfa
      yenilense de oturum açık kalır. Çıkışta `sessions`'taki satır silinir.
      Bir hesaba aynı tarayıcıdan 10 kez yanlış şifre girilince "Çok fazla
      deneme yapıldı. 15 dakika sonra tekrar deneyin." çıkar, doğru şifreyle
      de girilmez; başka bir ağdan (ör. telefonun mobil verisi) aynı hesaba
      girilir. `login_attempts`'ta e-posta + adres satırı ve `*` (toplam)
      satırı görünür. Olmayan bir e-postayla 10 kez denenince de aynı
      mesajlar çıkar (K-183). İki
      tarayıcıda aynı üyeyle girilip birinde şifre değiştirilince diğerinde
      Hesabım "Giriş Yap" kutusunu gösterir. `db:seed` ile yüklenen örnek
      hesapların `password_hash`'i `$argon2id$` ile başlar (`zw1$` yok).
- [ ] Şifre sıfırlama (veritabanı modu, K-95): Şifremi Unuttum'da kayıtlı ve
      kayıtsız e-postayla aynı mesaj çıkar; kayıtlı üye için
      `password_reset_tokens`'a bir satır yazılır, 15 dakika içinde tekrar
      istenince yeni satır yazılmaz. Resend tanımlıysa üyeye "Zenweld şifre
      sıfırlama" e-postası gelir; bağlantıyla yeni şifre belirlenince Giriş
      sayfasında "Şifreniz değiştirildi…" yazar, diğer cihazdaki oturum
      kapanır. Aynı bağlantı ikinci kez ve 1 saatten sonra "Bağlantı geçersiz
      ya da süresi dolmuş." der; `/sifre-sifirla` bağlantısız açılınca da.
- [ ] Adresler ve favoriler (veritabanı modu, K-96): Adreslerim'de
      eklenen adres `addresses`'ta görünür; varsayılan değiştirilince ve
      varsayılan silinince kalan ilk adres varsayılan olur. Başka tarayıcıda
      aynı üyeyle girilince aynı adresler görünür; ödeme sayfasında
      varsayılan adres seçili gelir. 21. adres "En fazla 20 adres
      kaydedebilirsiniz." der. Giriş yapmadan iki ürünün kalbine basılır;
      giriş yapınca ikisi `favourites`'a yazılır ve Favorilerim'de görünür.
      Başka tarayıcıda biri çıkarılınca ilk tarayıcıda sayfa yenilenince o da
      gider. Çıkış yapınca kalpler boş görünür; tekrar girişte favoriler
      geri gelir. Favorilerim açılırken liste gelene kadar "Yükleniyor…"
      yazar; bir an "Henüz favori ürününüz yok." görünmez.
- [ ] Siparişler (veritabanı modu, K-97): sepette veritabanına
      eklenen bir kuponun kodu uygulanır, olmayan kod "Bu kupon kodu geçerli
      değil." der. Kartla verilen sipariş `orders`'ta "preparing" durumunda,
      sunucunun hesapladığı tutarla görünür; `card_last4` son 4 hanedir, kart
      numarasının tamamı hiçbir yerde yoktur. `payment_transactions`'ta o
      siparişin `sale` / `success` satırı vardır (`provider_ref`
      `TEMSILI-…`; K-108). Sipariş başka tarayıcıda aynı
      üyeyle Siparişlerim'de görünür. Ödeme sayfası açıkken ürünün fiyatı
      veritabanında değiştirilip "Öde"ye basılınca sipariş alınmaz ve
      "Fiyatlar güncellendi; ödenecek tutar artık <tutar>." çıkar. Havale
      siparişinin `due_at`'i geçmişe çekilince Siparişlerim açılırken sipariş
      "İptal Edildi" olur ve geçmişte "Ödeme süresi doldu" yazar. Teslim
      edilmiş siparişte açılan iade talebi `return_requests`'te görünür.
- [ ] SAP'a sipariş aktarımı (veritabanı modu, K-108; README › SAP sipariş
      aktarımı): kartla verilen siparişin `sap_order_exports`'ta `pending`
      satırı vardır; havale siparişinin yoktur, panelde **Ödeme Alındı**
      denince olur. Panel sipariş detayında SAP Aktarımı kutusu "Sırada"
      der. `npm run sap:siparis` siparişi `SAP_SIPARIS_DOSYASI`'na bir satır
      olarak yazar; kutu "Aktarıldı" ve "DENEME-<sipariş no>" gösterir.
      Satır `failed` yapılınca kutu "Aktarılamadı", son hata ve **Yeniden
      sıraya al** gösterir; basınca "Sırada" olur ve `audit_log`'a yazılır.
      Ödenip gönderilmeden iptal edilen sipariş "Aktarılmadı" olur.
      Anahtarsız ya da yanlış anahtarla `/api/sap/siparis` çalışmaz.
- [ ] Formlar (veritabanı modu, K-98): ziyaretçi olarak gönderilen
      teklif `quotes`'ta `TKL-…` numarasıyla görünür; üyenin teklifi
      Tekliflerim'de görünür. Servis talebi `service_requests`'te, garanti
      kaydı `warranties`'te görünür; aynı seri numarası küçük harfle
      tekrar girilince "Bu seri numarası daha önce kaydedilmiş." der. Garanti
      sorgulamada seri numarası küçük harf ve boşlukla yazılsa da bulunur;
      Garantilerim'de görünür. Değerlendirme `reviews`'ta onaysız durur.
      İletişim formu `support_messages`'ta, bayilik başvurusu
      `dealer_applications`'ta görünür; başvurunun e-postasında Showroom ve
      Servis kabiliyeti "Evet" / "Hayır" yazar. Her form için `email_log`'da bir satır vardır (Resend
      tanımlı değilse durumu `skipped`).
- [ ] Veritabanı modunda panel: oturumsuz `/yonetim/urunler`
      giriş ekranına (`?next=%2Fyonetim%2Furunler`) gider; yönetici girişinden
      sonra Ürünler açılır. `zw_panel` çerezi HttpOnly'dir; `sessions`'ta
      `admin` satırının bitişi girişten 8 saat sonradır. Sitede giriş yapmış
      üye `/yonetim`'i açınca giriş ekranını görür; üyenin bilgileriyle
      panele girilmez. Çıkış ya da yöneticinin askıya alınması oturumu
      kapatır.

---

## 10. Teklif Al

- [ ] Sayfa girişsiz de açılır; üyede bilgiler hesaptan gelir.
- [ ] Yetkili, geçerli e-posta ve telefon olmadan 2. adıma geçilmez;
      ziyaretçi ve kurumsal üyede firma ünvanı zorunlu, bireysel üyede
      isteğe bağlı.
- [ ] 2. adımda ürünler Lazer Makineleri / Kaynak Makineleri ve onların
      türlerine ayrılmış, fotoğraflı listelenir. Grupların "N model"
      toplamı Ekipmanlar'daki yayındaki ürün sayısıdır; başka bölümün ürünü
      yoktur (panelde bir ürünü Aksesuarlar'a taşıyınca listeden çıkar).
- [ ] Modele tıklayınca altında panel açılır. Seçenekli modelde
      (ör. Ultimate 405 MTS) Su Soğutmalı seçilince fotoğraf su soğutmalı
      hale, ürün kodu o kombinasyonun koduna geçer.
- [ ] Adet artırılıp **Teklif Listesine Ekle**'ye basınca "Teklif listenize
      eklendi." yazar; Teklif Listeniz'de satır o kombinasyonun fotoğrafı,
      seçenekleri ve koduyla görünür; modelde "✓ Listede" çıkar.
- [ ] Liste boşken "Teklif listeniz boş. Yukarıdan model seçip listeye
      ekleyin." yazar; ürün sayfasına yönlendiren yazı yoktur.
- [ ] Ürün eklenmeden teklif gönderilmez.
- [ ] Vadeli ödemede vade 30/45/60/90/120 gün (varsayılan 60).
- [ ] Gönderince teklif numarası `TKL-<yıl>-<4 hane>` görünür; liste boşalır;
      üyede teklif Tekliflerim'de durur.
- [ ] Panelde silinen teklifin numarası yeni teklife verilmez; en son
      teklif silinse de (örnek: TKL-…-0049 silinince yeni teklif 0050 olur).

---

## 11. Formlar ve e-posta

- [ ] Kişisel veri alan her formda "Kişisel verileriniz KVKK Aydınlatma
      Metni kapsamında işlenir." notu vardır; bağlantı yeni sekmede açılır.
- [ ] Formlardaki yasal bağlantılar yeni sekmede açılır; form kaybolmaz.
- [ ] Onay kutuları boş gelir (Kullanım Koşulları, sözleşme onayı, servis
      gizlilik onayı, kampanya e-postası izni, bülten izni).
- [ ] İletişim, Bayilik Başvurusu ve ürün destek sorusu gönderilir; demo adresinde e-posta servisi tanımlı değilse başarılı
      görünür.
- [ ] Bayilik Başvurusu'nda şehir, yetkili ya da telefon yalnızca boşluksa
      ya da e-posta "ad@alan" ise form gönderilmez, uyarı çıkar; ürün
      sorusunda "ad@alan" e-postası da uyarı verir. Aynı eksik gönderim
      doğrudan `/api/bayilik` ya da `/api/destek`'e yapılırsa 400 döner.
- [ ] Veritabanı modunda giriş yapmamış birinin ürün sorusunun e-postasında
      (Panel › E-posta) "Üye mi: Hayır" yazar.
- [ ] E-posta anahtarı tanımlıyken her form varsayılan adrese
      (`info@zenweld.com`; veritabanı modunda türün panelde yazılan
      alıcılarına)
      [IS-KURALLARI.md](IS-KURALLARI.md#18-e-postalar)'daki konu ve
      alanlarla e-posta gönderir; **Yanıtla** formu doldurana gider (yorum
      e-postası hariç).
- [ ] Sipariş e-postasında T.C. kimlik no ve kart bilgisi yoktur.
- [ ] Bot tuzağı alanı doldurulmuş gönderim e-posta üretmez.
- [ ] Servis Talebi: seri numarası yazılmadan gönderilmez ("Makinenin seri
      numarasını yazın."); talep nedeni seçilmeden gönderilmez; şikayet en
      fazla 400 karakter; gizlilik onayı zorunlu; talep `SRV-<yıl>-<4 hane>`
      numarasıyla en yakın servis noktasında "Servise atandı" durumunda
      panele düşer (K-134).
- [ ] Servis Talebi: satış kaydındaki seri numarası (ör. ZW-2026-900001)
      yazılınca "Makineniz kayıtlarımızda: Ultimate 250 MTC …" ve garanti
      durumu çıkar, makine türü ve model sorulmaz. Garanti kaydı yoksa
      **Faturamı ekle (garanti kaydı açılsın)** işaretlenip fatura eklenince
      talep kaydedilirken garanti kaydı da açılır (Kontrol bekliyor) ve
      Fatura Kontrol'de "Servis talebi var" yazısıyla en üstte durur
      (K-143).
- [ ] Servis Talebi sayfasının üstünde "Açtığınız talebin durumunu öğrenmek
      için: **Talep Durumu**" bağlantısı vardır. Talep Durumu'nda talep no ve
      telefonun son 4 hanesi tutmazsa "Talep numarası ve telefon
      eşleşmedi." yazar; tutarsa talebin kartı (durum, geçmiş) çıkar.
      Talep no küçük harfle, arasına boşluk konarak ya da Türkçe "ı/İ"
      ile yazılsa da bulunur ("srv-2026- 0001" = "SRV-2026-0001"; K-178).
      Veritabanı modunda aynı adresten ya da aynı talebe 10 yanlış
      denemeden sonra "Çok fazla deneme yapıldı. 15 dakika sonra tekrar
      deneyin."; talebe göre kapandıysa başka adresten de (adres
      değiştirmek sınırı aşmaz).
- [ ] Servis Talebi: İl 81 illik açılır listedir; demo bireysel üyede
      İstanbul seçili gelir. Onayın üstünde "Talebinizin yerine
      getirilebilmesi için adınız, telefonunuz, e-postanız ve adresiniz,
      talebinizi üstlenecek Zenweld yetkili servis noktasıyla paylaşılır."
      yazar. Gönderince "Talebiniz başarıyla oluşturulmuştur. En yakın
      yetkili servisimiz sizinle iletişime geçecektir." ve "Talebiniz en
      yakın servis noktamıza iletildi; …" yazar; üyede **Servis
      Taleplerim** düğmesi, üye olmayanda **Talep Durumu** bağlantısı çıkar
      (K-117, K-134).
- [ ] Servis talebi gönderilince panelde talebin yazışmalarında müşteriye
      giden "Servis talebiniz alındı — <no>" e-postası görünür; metninde
      servis bilgisi, formda yazılan ad ve şikayet yoktur; "Merhaba," ile
      başlar, talep no, makine ve talep konusu vardır (demo: "Gönderilmedi").
- [ ] Veritabanı modunda aynı e-postayla bir saat içinde 4 servis talebi
      açılınca dördü de açılır, müşteriye yalnızca ilk 3'ünün onay
      e-postası gider (K-171).
- [ ] Veritabanı modunda servis talebine API'yle listede olmayan il
      ("Ostim") gönderilince "İli listeden seçin." döner; "KONYA" "Konya"
      olarak saklanır.

---

## 12. Garanti

- [ ] Panelde ürün formunda **Satıştan kalktı** kutusu vardır. Yayında
      olmayan ve işaretli makine Garanti Kaydı, Servis Talebi ve servis
      panelindeki elden kayıtta Model listesinde çıkar; yayında olmayan
      işaretsiz (taslak) ürün çıkmaz. İşaretli ürün vitrinde, sepette ve
      aramada görünmez (K-169). İki modda da denenir.
- [ ] Garanti kaydında "12 ay ücretsiz garanti uzatması" kutusu yoktur;
      müşteri +1 yıl seçemez (K-166). Force serisi makinede (demo:
      `ZW-2026-900003`, ForceArc 200) +1 yılın koşullarını anlatan not
      çıkar; Force serisi olmayanda çıkmaz.
- [ ] Force +1 yıl (K-166): `ZW-2026-900003` Force bayisi Başak
      Hırdavat'ın VKN'siyle (`3900000015`) ve bugünkü faturayla kaydedilince
      sonuçta "Force serisi +1 yıl garanti eklendi." yazar, bitiş 36 ay
      sonradır ve panelde "+12 ay" işaretlidir. `ZW-2026-900006` (ForceArc)
      Force bayisi olmayan Bornova Hırdavat'ın VKN'siyle (`3900000064`)
      kaydedilince +1 yıl yoktur (bitiş 24 ay). Fatura 30 günden eskiyse
      Force bayisinin faturasında da +1 yıl yoktur. Zenweld'in doğrudan
      sattığı Force makinesi 30 gün içinde kaydedilince +1 yıl alır (iki
      modda; `tests/e2e/garanti-kaydi.spec.ts`,
      `tests/e2e-db/garanti-kaydi.spec.ts`, `tests/db/formlar.test.ts`).
- [ ] Garanti kaydında ilk alan Seri Numarası'dır. Satış kayıtlarındaki bir
      seri numarası yazılınca "Makineniz kayıtlarımızda: <model>." yazar,
      kategori ve model sorulmaz (demo: `ZW-2026-900003`).
- [ ] Zenweld'in doğrudan sattığı makinede (demo: `ZW-2026-900008`) "fatura
      gerekmez" yazar, fatura bölümü görünmez; kayıt panelde "Onaylı",
      "Doğrudan satış (fatura gerekmez)".
- [ ] Sitede satılan makinede kayıt yalnızca siparişteki e-postayla
      açılır (K-152): bireysel üyeyle `ZW-2026-900007` (kurumsal üyenin
      siparişi) kaydedilmez, "Bu makine sitemizden başka bir e-posta
      adresiyle satın alınmış. …" yazar; `ZW-2026-900008` (bireysel üyenin
      siparişi) kaydedilir. Servis talebi formunda "Faturamı ekle" ile
      `ZW-2026-900008` başka e-postayla gönderilmez, bireysel@demo.com ile
      gönderilir.
- [ ] Bayiden alınan ya da kayıtlarda olmayan makinede Fatura No, Fatura
      Tarihi, Satıcı VKN ve fatura dosyası (fotoğraf ya da PDF) zorunludur;
      dosyasız kayıt "Faturanızın fotoğrafını ya da PDF'ini ekleyin." der.
      Kayıt panelde "Kontrol bekliyor", fatura no ve tarihiyle; **Faturayı
      aç** faturayı yeni sekmede açar. Başarı mesajında "Faturanız Zenweld
      tarafından kontrol edilecek." yazar.
- [ ] Fatura No kutusuna 40 karakterden fazlası yazılamaz; sunucuya daha
      uzunu gelirse kayıt "Fatura numarası en fazla 40 karakter olabilir."
      uyarısıyla alınmaz (kesilip kaydedilmez).
- [ ] Seri numarası boşluklu ya da küçük harfle yazılsa da ("zw 2026
      900008") aynı makine bulunur; kayıt boşluksuz büyük harfle saklanır
      (K-178).
- [ ] Kayıtlarda olmayan seri numarasında "satış kayıtlarımızda
      bulunamadı" yazar; kategori ve model sorulur.
- [ ] Fatura tarihi 30 günden eskiyse "… gün önce kesilmiş" uyarısı çıkar
      (Force serisinde "Force serisinin +1 yıl garantisi de verilmez.");
      garanti fatura tarihinden başlar (bitiş = fatura tarihi + 24 ay). Fatura tarihi bugünden sonra seçilemez.
- [ ] **Fatura Kontrol** (Panel › Teknik Servis; KARARLAR K-142): faturalı
      bir kayıt "Kontrol bekleyenler"de görünür. **İncele**: solda fatura
      çerçevede açılır, sağda müşterinin yazdıkları, SAP satış kaydı ve
      uyarılar (ör. satıcı VKN bayininki değilse "Alt satıcı olabilir.").
      Satıcı VKN'nin altında "Satıcı": Force bayisinin faturasında "Force
      bayisi: <ad>" (demo: `3900000015` → Başak Hırdavat), değilse "Force
      bayisi değil"; yönetim panelinde ve merkez servisin panelinde aynı
      (iki modda; `tests/e2e/fatura-kontrol.spec.ts`,
      `tests/db/fatura-kontrol.test.ts`).
- [ ] Not yazmadan **Reddet** ya da **Yeni fatura iste** hata verir;
      **Onayla** not istemez. Karar "Son karar: … · Yönetici · <ad>"
      olarak görünür.
- [ ] Yeni fatura istenen kayıt garanti sorgulamada "Yeni fatura
      bekleniyor" ve Zenweld'in notuyla görünür; yükleme formunda yanlış
      e-posta "… eşleşen bir garanti kaydı bulunamadı." der; kayıttaki
      e-postayla gönderilince "Yeni faturanız alındı" ve kayıt yeniden
      "Kontrol bekliyor".
- [ ] Reddedilen kayıt sorgulamada "Geçersiz", panel Garantiler'de
      "Geçersiz" ve "Not: …"; "Garantisi devam eden" süzgecinde yoktur.
      Garantilerim'de durum rozeti ve not görünür; kararı verenin adı ve
      zamanı yoktur (veritabanı modunda `/api/formlar/garantiler`
      yanıtında da yoktur).
- [ ] Teknik servis panelinde merkez servisin menüsünde **Fatura Kontrol**
      vardır ve karar verir (kayıtta "Merkez servis · <ad>"); yetkili
      servisin menüsünde yoktur, adres açılırsa "Fatura Kontrol yalnızca
      merkez servis içindir." yazar. Veritabanı modunda yetkili servisin
      ve ziyaretçinin karar isteği reddedilir.
- [ ] 2.2'den önceki kayıtlar (örnek veri) panelde "Eski kayıt" yazar ve
      geçerli kalır.
- [ ] Hesabım › Garantilerim'de faturalı kaydın **Faturayı aç** düğmesi
      faturayı açar; geç kayıtta Garanti Başlangıcı da görünür.
- [ ] Veritabanı modunda fatura `/dosya/…` adresinden açılmaz; yalnızca
      `/api/garanti/fatura/<id>` ucundan kaydın sahibi üye, yönetici ve
      teknik servis hesabı açar, ziyaretçi ve başka üye "bulunamadı" alır.
      `DOSYA_KLASORU` boşsa faturalı kayıt "Fatura şu anda yüklenemiyor."
      der.
- [ ] Aynı seri numarası ikinci kez kaydedilemez: "Bu seri numarası daha önce
      kaydedilmiş." (büyük/küçük harf ve boşluk farkı önemsiz).
- [ ] Bitiş = başlangıç (30 gün içindeki kayıtta kayıt günü) + ürünün
      garanti süresi (+ Force serisinin +1 yılı hak edildiyse 12 ay) (24 ay;
      +1 yılla 36 ay sonrası).
- [ ] Sık Sorulan Sorular'da ve ürün sayfalarında garanti süresi 24 ay
      yazar; panelde yeni ürünün garantisi 24 ay gelir (KARARLAR K-139).
- [ ] Demo bireysel üyenin (Ahmet Yılmaz) Ultimate 250 MTC garantisi
      20.04.2026 → 20.04.2028 (24 ay; Force serisi değil); demo hobi
      üyesinin ForceArc 200 garantisi (Force bayisinin faturası)
      05.12.2025 → 05.12.2028 (24 + 12 ay). Hesabım › Garantilerim'de ve
      garanti sorgulamada aynı tarih görünür.
- [ ] Gece 00:00–03:00 arasında yapılan kayıtta bitiş tarihi bir gün erken
      çıkmaz.
- [ ] Garanti Sorgulama seri numarasıyla kaydı bulur; bitiş günü dahil
      "geçerli", ertesi gün "Süresi Doldu".
- [ ] Kayıt, büyük harfle yazılmış e-postayla yapılsa da üyenin
      Garantilerim sayfasında görünür.

---

## 13. İçerik sayfaları, belgeler ve yasal metinler

- [ ] Haberler blog düzeninde, aynı boyutta kartlar; manşet yok.
- [ ] Etkinlikler ülke süzgeci ve Yaklaşan/Geçmiş ayrımıyla çalışır; bitiş
      günü dahil "yaklaşan".
- [ ] Satış Temsilcilerimiz'de bölge düğmeleri temsilcilerin bölgelerinden
      oluşur; Ara ve WhatsApp düğmeleri çalışır; panelde "Gizli" yapılan
      temsilci görünmez.
- [ ] Yetkili Bayi ve Servis Ağı haritası açılır; bayi türü rozetleri ve yol
      tarifi bağlantısı çalışır.
- [ ] Ana sayfadaki bayi haritası açılırken (yakınlaşırken) başka sayfaya
      geçilince tarayıcı konsolunda hata çıkmaz
      (`tests/e2e/anasayfa.spec.ts`).
- [ ] MSDS, Kaynak Rehberi ve Parti Sertifikaları sayfalarında panelden
      yüklenen belgeler listelenir; ad, ürün, kod ve parti numarasıyla
      aranır; PDF "Görüntüle" ile, diğerleri "İndir" ile açılır; ürünü yayında
      olmayan belgede ürün adı tıklanamaz.
- [ ] 11 yasal metin kendi adresinde açılır (ör. `/yasal/kvkk`,
      `/garanti/kosullar`).
- [ ] `/yasal/iade`'de başlığın hemen altında koyu yazıyla "İade veya
      Değişim Talebi işlemleriniz için SİPARİŞLERİM menüsündeki…" yazar
      (iki modda da); panelde metin değişse de bu yazı kalır. Diğer yasal
      metinlerde bu yazı yoktur.

---

## 14. Arama motorları ve adresler

- [ ] Sayfa başlıkları "<sayfa> | ZENWELD" biçimindedir; ürün de "<ad> |
      ZENWELD" (kategori eklenmez).
- [ ] Panelde ürüne Marka yazılınca (ör. Jasic) sayfa kaynağındaki ürün
      bilgisinde (`"brand"` ve `product:brand`) o marka, boşsa Zenweld yazar.
- [ ] Zenweld deposunda stoğu olmayan ürünün sayfa kaynağındaki ürün
      bilgisinde `OutOfStock`, stoktaki üründe `InStock` yazar.
- [ ] Demo adresinde ve yerel bilgisayarda her sayfada "noindex" vardır;
      `robots.txt` site haritasını bildirmez. Tarayıcı testi bunu bilgisayarda
      her çalıştırmada dener (`tests/e2e/tarama.spec.ts`); canlı demo
      adresinde sayfa kaynağında `noindex` aranarak elle bakılır.
- [ ] `robots.txt` yalnızca `/api/` kapatır.
- [ ] Veritabanı modunda `NEXT_PUBLIC_SITE_URL` tanımlı değilken `npm run
      build` "NEXT_PUBLIC_SITE_URL derlemede tanımlı değil…" hatasıyla durur
      (Vercel'deki demo derlemesi etkilenmez). Canlıda derlemeden sonra
      `https://zenweld.com/robots.txt` site haritasını bildirir.
- [ ] `/sitemap.xml`: aramaya açık sabit sayfalar, bölüm/grup/kategori,
      yayındaki ürünler (seçeneksiz tek adres), blog, haber ve etkinlikler
      vardır; panel, hesap, sepet, ödeme, giriş, arama ve yasal metinler
      yoktur.
- [ ] Her sayfa kendi adresini canonical olarak bildirir.
- [ ] Panelde linki değiştirilen ürün/kategori/grup/blog/haber/etkinliğin
      eski adresi yeni adrese gider; grubun linki değişince kategorilerinin
      eski adresleri de yönlenir.
- [ ] Paylaşım önizlemesinde başlık, açıklama ve görsel vardır.
- [ ] Yapısal veri (K-123): bir ürün sayfasının kaynağındaki
      `application/ld+json` içinde `shippingDetails` (Türkiye; fiyat
      ücretsiz kargo sınırına ulaşıyorsa 0, değilse kargo ücreti) ve
      `hasMerchantReturnPolicy` (14 gün) var. Veritabanı modunda onaylı
      yorumu olan üründe `aggregateRating` (ortalama ve sayı sitedekiyle
      aynı); yorum onaylanmadıkça sayılmaz. Blog yazısında `BlogPosting`
      (başlık, özet, tarih, yayıncı). Seçenekli üründe `ProductGroup` ve
      her seçenek kendi kodu, fiyatı ve `?secenek=` linkiyle. Ana sayfada
      `WebSite` (ZENWELD) ve `Organization`'da `legalName` = Mağaza
      Ayarları'ndaki ticari unvan. Etkinlikte ülke `TR`, `organizer` yok, stok
      fotoğraf yok. Google'ın "Zengin Sonuçlar Testi"
      (search.google.com/test/rich-results) canlı adreste hatasız. Test:
      `tests/e2e/yapisal-veri.spec.ts`, `tests/e2e-db/yapisal-veri.spec.ts`.
- [ ] Sayfalama (K-124): 12'den fazla haberde `/haberler` 12 kart ve altta
      sayfa numaraları gösterir; **2** `/haberler/sayfa/2`'yi açar.
      `/haberler/sayfa/2`'nin başlığı "Haberler — Sayfa 2 | ZENWELD", asıl
      adresi kendisi; `/haberler/sayfa/1` → 301 `/haberler`. Kategoride 24'ten
      fazla üründe aynısı; filtre seçiliyken sayfa bağlantıları filtreyi
      korur, filtre değişince 1. sayfaya dönülür. Veritabanı modunda kayıt
      sayısının dışındaki sayfa 404. Test: `tests/e2e/sayfalama.spec.ts`,
      `tests/e2e-db/sayfalama.spec.ts`.
- [ ] Eski zenweld.com adresleri (iki modda da): `curl -I
      <site>/urunler/argon-kaynak-makineleri-dc/ultimate-320-thp-su-sogutmali-arabali`
      → 301, `Location: /urun/ultimate-320-thp-ipanel?secenek=su_4-m`;
      tarayıcıda açınca ürün sayfası "Su Soğutmalı" seçili gelir.
      `/urunler/elektrot-kaynak-makineleri/arc-200` →
      `/ekipmanlar/kaynak-makineleri/mma-ortulu-elektrod-kaynak-makineleri`
      (MMA (Stick) Örtülü Elektrot Kaynak Makineleri); `/kurumsal/hakkimizda` → `/hakkimizda` (KARARLAR K-121). Test: `tests/e2e/eski-site.spec.ts`.

---

## 15. Panel: giriş ve çerçeve

- [ ] Girişsiz `/yonetim/...` → `/yonetim/giris?next=...`; girişten sonra
      istenen sayfa açılır.
- [ ] Site hesabıyla panele giriş yapılamaz.
- [ ] Panel sayfalarında `X-Robots-Tag: noindex` başlığı vardır.
- [ ] Bir panel ekranı hata verirse "Bir sorun oluştu", **Tekrar dene** ve
      **Panele dön** çıkar; sol menü yerinde kalır. (Elle denemek için
      geçici olarak hata veren bir ekran gerekir; yazılımcı dener.)
- [ ] Sol menü grupları: Satış, Ürünler, Bayi ve Satış Ağı, Müşteriler ve
      Servis, İçerik, Ayarlar; açık sayfanın grubu açık gelir.
- [ ] Telefonda menü kapalı gelir, sayfanın başlığı ilk ekranda görünür;
      üstteki **Menü** düğmesinde açık sayfanın adı yazar. Düğmeyle menü
      açılır, bir sayfa seçilince kapanır. Dizüstünde düğme yoktur, menü
      solda açıktır.
- [ ] Panelde her silme onay ister (yorum silme dahil).
- [ ] Tarayıcı deposu dolunca kırmızı "Kaydedilemedi…" bandı çıkar ve
      "kaydedildi" mesajı görünmez.

- [ ] Veritabanı modunda oturum panel açıkken bitince (ör. oturum çerezi
      silinince) menüden geçilen ekran ve kaydedilen işlem giriş ekranına
      götürür; girişten sonra aynı ekrana dönülür (7.2).
- [ ] Görsel yüklenirken Kaydet kapalıdır; bu sırada yazılan başlık ya da
      telefon görsel gelince silinmez (Videolar, Satış Temsilcileri,
      Bayiler › Force yetkilileri, Hakkımızda; 7.5).
- [ ] Üyeler'de rol değiştirilince onay sorulur; Yönetici yapılırken
      ayrıca "DİKKAT: …" uyarısı çıkar; vazgeçilirse rol değişmez (7.8).
- [ ] Garantiler'de bitiş tarihi yazarken kaydedilmez; alandan çıkınca ya
      da Enter ile bir kez kaydedilir (7.3).
- [ ] Mesajlar'da başka siteye giden eski "Sayfa" adresi bağlantı olmaz,
      "(sitenin sayfası değil)" yazar; ürün sorusu başka site adresiyle
      gönderilirse sayfa kaydedilmez (7.6).

---

## 16. Panel: satış

**Panel ana sayfası** (K-157):

- [ ] İki sekme var: **Ana site** ve **Teknik Servis**. Teknik Servis'e
      geçince adres `/yonetim?sekme=teknik-servis` olur; sayfa yenilenince
      sekme kalır; iki modda da aynı.
- [ ] Dönem seçimi **Gün / Hafta / Ay / Yıl** (varsayılan Ay); seçim iki
      sekmeyi de değiştirir ve hatırlanır. Altında dönemin ve önceki
      dönemin tarihleri yazar.
- [ ] Veritabanı modunda dönem ya da sekme değişince pano kısa süre
      soluklaşır ve sunucudan gelen yeni sonuçla çizilir; sayfa kaynağında
      siparişlerin, üyelerin ve servis taleplerinin e-posta, telefon ve
      adresleri yoktur.
- [ ] Değişim önceki dönemin aynı anına kadarki kısmıyla karşılaştırılır
      (sabah saatlerinde anlamsız "−%70" çıkmaz); önceki dönemde kayıt
      yoksa "Önceki dönemde kayıt yok" yazar.
- [ ] Ana site › Ciro grafiğinde gri çizgi önceki dönemdir; ipucunda iki
      değer ve sipariş sayısı görünür.
- [ ] Ana site › İşlem bekleyenler'deki sayılar ilgili ekranlardaki
      sayılarla aynıdır; satıra tıklanınca ekran süzgeci seçili açılır
      (ör. Siparişler › Ödeme Bekleniyor).
- [ ] Yeni üye sayısı yöneticiyi saymaz.
- [ ] "Online stoğu olmayan ürünler"deki ürün, Stok Matrisi › Ürün
      Bazında'da o ürünü açık getirir.
- [ ] Teknik Servis › Açık iş, Servis Kayıtları'ndaki tamamlanmamış ve
      iptal edilmemiş taleplerin sayısıyla aynıdır.
- [ ] Teknik Servis › Parça değişimleri: bir işte aynı parçadan 2 adet
      eklenip iş tamamlanınca o satır 1 iş artar (K-156); ücreti
      reddedilip onarılmadan kapanan işin parçası sayılmaz (K-148).
- [ ] Teknik Servis › Servis noktaları: talebi reddeden nokta "ret"
      sayısında görünür; üstlenen noktanın yanıt süresi atamadan
      üstlenmeye kadardır.
- [ ] Telefon genişliğinde özet kutuları iki sütundur; sayfa yana kaymaz
      (tablolar kendi içinde kayar).

**Siparişler:**

- [ ] Liste 50'şer sayfalanır: altta "1–50 / <toplam>", **Sonraki →** 2.
      (Örnek veride 8 sipariş var; elle denemek için 50'den fazla sipariş
      gerekir. Tarayıcı testleri bu kayıtları kendisi ekler:
      `tests/liste-hacmi.ts`, KARARLAR K-176.)
      sayfayı açar (`?sayfa=2`). Durum sekmesi ya da arama 1. sayfaya
      döner ve adrese yazılır; geri tuşu önceki listeye döner. "ışık"
      araması "IŞIK" adlı müşteriyi bulur. Veritabanı modunda sayfa
      kaynağında 51. sipariş yoktur (`tests/e2e/panel-listeler.spec.ts`,
      `tests/e2e-db/panel-listeler.spec.ts`).
- [ ] Teklifler, Servis Kayıtları, Garantiler ve Yorumlar da 50'şer
      sayfalanır. Teklifler'de durum süzgeci, Garantiler'de arama ve
      süzgeç, Yorumlar'da arama ve "Onay bekleyenler" adrese yazılır;
      Servis Kayıtları'nda süzgeç ve arama yoktur. Garantiler'de **CSV indir**
      yalnızca görünen 50 kaydı değil, süzgece uyan kayıtların tamamını
      indirir (örnek veride 7 garanti kaydı var; 50'den fazlasıyla
      sayfalamayı ve CSV'yi tarayıcı testleri kendi eklediği kayıtlarla
      dener: `tests/liste-hacmi.ts`, KARARLAR K-176). Oturumsuz
      `/api/yonetim/csv/garantiler` 401 verir.
- [ ] Sitede yeni gönderilen servis talebi Servis Kayıtları listesinin en
      üstündedir; aynı günün örnek kayıtlarının altına düşmez (listeler
      saate göre sıralanır; `tests/e2e/form-kayitlari.spec.ts`).
- [ ] Üyeler, Mesajlar ve Bayilik Başvuruları da 50'şer
      sayfalanır. Üyeler'de rol süzgeci adrese yazılır (`?rol=business`)
      ve açıklamadaki sayı süzgece uyan hesaplardır; **CSV İndir** bütün
      sayfalardaki hesapları indirir, CSV'de şifre özeti yoktur. Mesajlar'da
      tür süzgeci `?tur=` olur; başlıktaki "<n> mesaj · <n> yeni" bütün
      kayıtları sayar.
- [ ] Havale siparişinde **Ödeme Alındı** → Hazırlanıyor.
- [ ] Kargo firması ve takip numarası olmadan **Kargoya Ver** çalışmaz;
      girilince Kargoda; müşteri Siparişlerim'de takip numarasını görür.
- [ ] Kargoda iken takip numarası düzeltilebilir; **Teslim Edildi** → Teslim
      Edildi.
- [ ] Teslim edilmemiş sipariş nedenle iptal edilir; neden müşteride görünür;
      ödemesi alınmış siparişte iade uyarısı çıkar.
- [ ] Son ödeme günü geçmiş havale siparişi sayfa açılınca "Ödeme süresi
      doldu" notuyla iptal olur ve onaylanamaz; son gün 23:59'a kadar
      onaylanabilir.
- [ ] Kartlı siparişte tahmini banka komisyonu ve net tahsilat görünür.
- [ ] Kuponlu siparişte "Kupon (<KOD>)" satırı kupona bağlantılıdır ve her
      ürün satırında "Kupon payı" yazar; sipariş iptal edilince kuponun
      Kullanımlar sekmesinde "İptal edildi · sayılmıyor" olur ve kullanım
      sayısı azalır.

**Teklifler:**

- [ ] Durum değişikliği müşterinin Tekliflerim sayfasına yansır.
- [ ] Temsilci ve iç not alandan çıkınca kaydedilir.
- [ ] CSV indirilir; `=` ile başlayan hücre Excel'de formül olarak çalışmaz.

**İade Talepleri:**

- [ ] Sitede açılan talep listede görünür; satıra tıklayınca ürünler,
      açıklama, iletişim bilgileri ve para iadesi uyarısı çıkar.
- [ ] Durum Onaylandı yapılıp kaydedilince müşteri sipariş detayında
      "Onaylandı" görür ve kalan ürünler için süre içinde yeni talep açabilir.

**Kuponlar:**

- [ ] Satış › Kuponlar'da örnek kuponlar durumlarıyla görünür (YAZ10
      "Süresi doldu"); arama ve durum süzgeci çalışır.
- [ ] Yeni kupon: kod yazarken büyük harfe döner; "AB" gibi kısa kod,
      %101, bitişi başlangıçtan önce tarih ve aynı kod kaydedilmez, mesaj
      verir.
- [ ] Kapsam "Yalnızca seçilen…" iken seçim yapılmadan kaydedilmez; seçilen
      kategori ve ürünler etiket olarak görünür. Kuponu Oluştur başka
      sekmedeyken basılsa da hata Kapsam sekmesinde açılır (iki modda).
- [ ] Kimler Kullanabilir › "Yalnızca belirli kişiler" seçilip e-posta
      eklenmeden kaydedilmez (hata Kimler Kullanabilir sekmesinde açılır);
      geçersiz e-posta eklenmez; üye olan e-postanın
      yanında adı, olmayanın yanında "henüz üye değil" yazar; listede
      "kişiye özel (<n> e-posta)" görünür.
- [ ] Pasife alınan kupon sepette "Bu kupon kodu geçerli değil." verir.
- [ ] Kullanılmamış kupon silinir; siparişte kullanılmış kuponun sil simgesi
      soluktur.

**Veritabanı modunda Satış ekranları (KARARLAR K-99):**

- [ ] Sitede verilen sipariş ve açılan iade talebi panelde görünür; sitede
      kullanılan kupon Kuponlar'da kullanım sayısına eklenir.
- [ ] Ödeme Alındı, Kargoya Ver, Teslim Edildi, iptal ve iç not başka
      tarayıcıda açılan panelde de görünür; müşteri Siparişlerim'de görür.
- [ ] Sipariş detayında takip numarası yazılıp kargoya verilmeden iç not
      kaydedilince yazılan takip numarası silinmez.
- [ ] Bir sekmede açık sipariş, başka sekmede değiştirilince (ör. kargoya
      verilince) ilk sekmede kaydedilmez: "Bu kayıt siz açtıktan sonra
      değişti; sayfayı yenileyin." Sayfa yenilenince kaydedilir.
- [ ] Aynı denemeler iade talebinde (durum, not) ve kuponda (düzenleme,
      aktif/pasif, silme) de geçerlidir.
- [ ] Yeni kupon oluşturulunca düzenleme sayfası açılır; sitede kupon kodu
      hemen kullanılabilir.
- [ ] Panel oturumu kapanmışken (ör. başka sekmede çıkış) yapılan işlem
      kaydedilmez: "Panel oturumunuz kapanmış. Lütfen yeniden giriş yapın."
- [ ] `npm run db:studio` › `audit_log`: her işlem, panel girişi ve çıkışı
      yöneticinin adıyla, değişen alanların eski ve yeni haliyle yazılmıştır;
      başarısız panel girişi `login_failed` olarak (yazılan e-posta ve sonuç).

**Veritabanı modunda Talepler ekranları (KARARLAR K-99, K-100):**

- [ ] Sitede gönderilen teklif, servis talebi, garanti kaydı ve yorum
      panelde görünür.
- [ ] Teklifin durumu seçilip hemen ardından iç not yazılınca ikisi de
      kaydedilir ("kayıt değişti" uyarısı çıkmaz); müşteri Tekliflerim'de
      yeni durumu görür.
- [ ] Panelde onaylanan yorum ürün sayfasında hemen görünür; yayından
      kaldırılınca gider; ana sayfaya alınan yorum ana sayfa şeridinde görünür.
- [ ] Ürünler listesinde bitişi olan kampanyanın rozeti "Kampanya %X ·
      Bitiş: <tarih saat>" yazar (gece yarısından sonraki saatte de ek
      getirilmez; K-196).
- [ ] Garantide "+12 ay" işaretlenince bitiş tarihi 12 ay ileri gider;
      müşterinin Garantilerim sayfasında ve garanti sorgulamada görünür.
- [ ] Sitedeki Bayimiz Olun formu Bayi ve Satış Ağı › Bayilik
      Başvuruları'nda; iletişim formu ve ürün sayfasındaki destek sorusu
      Müşteriler ve Servis › Mesajlar'da görünür. Demo modunda da (aynı
      tarayıcıda) görünür; durum ve not çalışır (KARARLAR K-109; tarayıcı
      testi: `tests/e2e/form-kayitlari.spec.ts`). Bayilik Başvuruları'nda
      örnek veriden dört başvuru (her durumdan bir) vardır: "4 başvuru · 1
      yeni" (K-176).
- [ ] Başvurunun ve mesajın durumu ve iç notu kaydedilir; başvuru ve mesaj
      için silme düğmesi yoktur.
- [ ] Mesajlar'da bir mesaja **E-posta gönder**'den yazılınca (iki modda)
      gönderim sonucu ekranda kalır ve mesajın durumu kendiliğinden
      "Yanıtlandı" olur; E-posta'da mesaja bağlı bir e-postaya **Yanıtla**
      denince de olur. Veritabanı modunda İşlem Kaydı'nda mesajın satırı
      çıkar (durum Yeni → Yanıtlandı) (KARARLAR K-130; tarayıcı testleri:
      `tests/e2e/mesajlar.spec.ts`, `tests/e2e-db/mesajlar.spec.ts`).
- [ ] Örnek veride Mesajlar'da 6 mesaj vardır (2 yeni, 1 okundu, 3
      yanıtlandı); yanıtlanmışların yazışmalarında panelden yazılan yanıt
      görünür.
- [ ] Hesabım › Mesajlarım: demo bireysel üyede iki mesaj vardır; "Maltepe'ye
      yakın bayi" "Yanıtlandı"dır ve altında "Zenweld'in yanıtı" görünür,
      ForceMIG 200 sorusu "Yanıt bekleniyor"dur. Üye girişliyken ürün
      sayfasından ya da İletişim'den mesaj gönderilince teşekkür yazısının
      altında **Mesajlarım** bağlantısı çıkar (ziyaretçide çıkmaz); mesaj
      burada "Yanıt bekleniyor" diye görünür; panelden yanıt yazılınca "Yanıtlandı" olur ve
      yanıtın metni görünür. İç not ve yanıtı yazan yöneticinin adı
      görünmez; veritabanı modunda `/api/formlar/mesajlar` yanıtında da
      yoktur. Mesajı yoksa "Henüz mesajınız yok." ve **Bize Yazın**.
- [ ] Bir sekmede açık kayıt başka sekmede değiştirilince ilk sekmede
      kaydedilmez: "Bu kayıt siz açtıktan sonra değişti; sayfayı yenileyin."

**Mağaza Ayarları:**

- [ ] Kargo sınırı ve ücreti değişince sepetteki kargo değişir.
- [ ] Kargo firması listesi boş kaydedilemez.
- [ ] POS kapatılınca o programdaki kart varsayılan POS'tan tek çekim olur.
      Aktif varsayılan POS yoksa panelde uyarı çıkar; programı eşleşmeyen
      kartla ödemede "Bu kartla şu an ödeme alınamıyor…" yazar.
- [ ] Aynı programda iki aktif POS varsa alttakinde "Kullanılmıyor: aynı
      programda üstte aktif POS var" yazar.
- [ ] Bir taksitin vade farkı değişince ödeme sayfasındaki tutar değişir.
- [ ] Havale süresi değişince yeni siparişlerin son ödeme tarihi değişir.
- [ ] POS API anahtarı ya da şifresi için alan yoktur.
- [ ] Aynı kargo firması iki kez yazılıp kaydedilince bir kez kalır.
- [ ] Kargo ve Ödeme sekmesinde değişiklik yapıp Şirket ve İletişim
      sekmesine geçip dönünce değişiklik durur.
- [ ] Mağaza Ayarları'nda E-posta Alıcıları sekmesi yoktur (adresler
      Müşteriler ve Servis › E-posta › Adresler'dedir).
- [ ] Kargo Firmaları'nda bir firmaya `https://…{takip}` biçiminde takip
      adresi girilip kaydedilince o firmayla kargoya verilmiş siparişte
      müşterinin sipariş detayında **Kargoyu takip et**, panel sipariş
      detayında "<firma> takip sayfasını aç" çıkar ve takip numarasıyla
      firmanın sayfasını açar. `{takip}` içermeyen adres kaydedilmez.
- [ ] Şirket ve İletişim'de MERSİS no girilince Ön Bilgilendirme Formu ve
      Mesafeli Satış Sözleşmesi'nin Satıcı bölümünde görünür (boşsa
      "[—]"); 16 rakam değilse kaydedilmez.
- [ ] Telefon, e-posta ya da merkez ofisin adresi değişince alt bilgide;
      ofisler değişince İletişim sayfasında değişir. Boş bırakılan sosyal
      medya simgesi alt bilgide görünmez.

**Veritabanı modunda Mağaza Ayarları (KARARLAR K-99, K-105):**

- [ ] Kargo ücreti değişince sepetteki kargo hemen değişir; işlem kaydına
      eski ve yeni değer yazılır. Hemen ardından eski değer yazılınca uyarı
      çıkmaz.
- [ ] Bir sekmede Mağaza Ayarları açıkken başka sekmede kaydedilirse ilk
      sekmede kaydedilmez ("Bu kayıt siz açtıktan sonra değişti; sayfayı
      yenileyin.").
- [ ] Varsayılan POS başka bir POS'a alınıp kaydedilince `db:studio`'da
      `payment_pos`'ta yalnızca o POS varsayılandır.
- [ ] Kargo firmasına girilen takip adresi `db:studio` › `carriers` ›
      `tracking_url`'de görünür.
- [ ] Şirket ve İletişim kaydı sitede (alt bilgi, İletişim, sözleşmeler)
      hemen görünür; `settings`'te `company` satırı ve işlem kaydı
      yazılmıştır. Hemen ardından ikinci kayıtta uyarı çıkmaz.

---

## 17. Panel: ürünler, kategoriler, seçenekler ve filtreler

**Ürünler:**

- [ ] Yeni ürün oluşturulur ve sitede `/urun/<ad>` adresinde açılır; ada
      "Zenweld" yazılmaz.
- [ ] Sıra numarası verilen ürün kategoride o sırada görünür; boşsa sona
      eklenir.
- [ ] Başka ürünün kodu ya da başka ürünün **seçenek kodu** verilince kayıt
      olmaz (boşluk/büyük-küçük harf farkı da yakalanır).
- [ ] Kampanya %0 ya da %91 kaydedilmez; bitiş başlangıçtan önce olamaz;
      başlangıç gelecekteyse "Planlandı" rozeti çıkar ve fiyat değişmez.
- [ ] Bilgisayarın saat dilimi başka bir ülkeye alınıp (ör. New York)
      kampanya başlangıcı 09:00 girilince, Türkiye saatine dönülünce alan
      yine 09:00 gösterir (kupon ve blog/haber yayın tarihi de aynı).
- [ ] Boş bırakılan öne çıkan özellik, kutu içeriği ve teknik özellik satırı
      kaydedilmez; ürün sayfasında boş satır çıkmaz.
- [ ] Kullanım kılavuzuna `www.…` yazılınca kayıt olmaz; `https://…`, `/…`
      ve örnek ürünlerdeki `#` kaydedilir.
- [ ] Seçenekli üründe Fiyat farkı kutusuna `-1500` harf harf yazılabilir
      (eksiyle başlarken kutu 0'a dönmez).
- [ ] Haber, blog ya da etkinlik başlığına "Hakkâri Kâğıt" yazılınca link
      `hakkari-kagit` olur.
- [ ] Görsel yükleme: büyük dosya küçültülür; çoklu seçimde sıra korunur;
      ilk görsel kapaktır.
- [ ] Seçenekler sekmesinde yalnızca kategoride işaretli tanımlar listelenir;
      kodsuz kombinasyon kaydedilmez; kombinasyonun fiyatı eksiye düşemez.
- [ ] En fazla 3 seçenek eklenir. Değer işaretlenince kombinasyonlar
      kendiliğinden oluşur; çöp kombinasyonu "Satılmayan kombinasyonlar"a
      taşır, oradan geri eklenir.
- [ ] Seçenekli ürüne ikinci seçenek eklenip ilk değeri işaretlenince var
      olan kombinasyonların kodları korunur; yeni değerin kombinasyonları boş
      kodla gelir ve kod girilmeden kayıt olmaz.
- [ ] Değer üründen kaldırılıp kaydedilince o değerin stok satırları silinir.
- [ ] Link değiştirilince eski link yeni linke yönlenir; aynı link başka
      üründe varsa kayıt olmaz.
- [ ] Ürün silinince stok satırları silinir; geçmiş sipariş ve teklifler
      etkilenmez.

**Kategoriler:**

- [ ] Ürünü olan kategori ve kategorisi olan grup silinemez.
- [ ] Oklarla sıra değişince menü ve kartlar değişir.
- [ ] Kategori başka gruba taşınınca adresi değişir, eski adres yönlenir,
      ürünleri kategoriyle gider.
- [ ] Kategoride kullanılan bir seçenek tanımının işareti kaldırılırken "N
      üründe kullanılıyor…" onayı çıkar; ürünlerin seçenekleri bozulmaz.
- [ ] Ekipmanların 8 alt kategorisinin Filtreler sekmesinde filtreler
      KARARLAR K-76'daki gibidir (ör. MIG: Model Serisi, Şebeke Voltajı,
      Amper, Çalışma Modu, Fiziki Yapı); Şebeke Voltajı, Amper ve Güç (W)
      "Değer yok; sitede görünmez" yazar.
- [ ] Ürünlerin Değerleri tablosunda Model Serisi her üründe işaretlidir
      (MIG: Ultimate 6, Evomig 3); diğer sütunlar açık sarıdır.
- [ ] Tabloda bir ürüne değer işaretlenip kaydedilince ürünün Filtreler
      sekmesinde aynı değer işaretli görünür; tersi de geçerlidir.
- [ ] Filtreye değer eklenince, adı düzeltilince ve sırası değişince
      sitede ve ürünün Filtreler sekmesinde de değişir; ürünlerde işaretli değer
      silinirken "N üründe işaretli" onayı çıkar ve kaydedince ürünlerden
      kalkar.
- [ ] Aynı adla ikinci filtre ya da filtre içinde aynı değer kaydedilemez.
- [ ] Ürünün kategorisi değiştirilip kaydedilince eski kategorinin filtre
      değerleri silinir.

**Seçenek Tanımları:**

- [ ] Üründe kullanılan tanım ve değer silinemez (kaç üründe kullanıldığı
      yazar).
- [ ] Değerin adı düzeltilince ürün sayfasında ve sepette yeni ad görünür;
      `?secenek=` bağlantısı çalışmaya devam eder.
- [ ] Aynı adla ikinci tanım, tanım içinde aynı değer iki kez kaydedilemez.

**Veritabanı modunda Seçenek Tanımları, Kategoriler ve gruplar, Ürünler (KARARLAR K-99, K-101):**

- [ ] Yeni seçenek tanımı, kategori ya da grup kaydedilince başka
      tarayıcıda açılan panelde de görünür; kategori ve grup sitenin
      menüsünde ve bölüm sayfasında hemen görünür.
- [ ] Kategorinin linki ya da grubu değişince sitede eski adres yeni adrese
      yönlenir ve yeni ad hemen görünür; grubun linki değişince gruptaki
      kategorilerin eski adresleri de yönlenir.
- [ ] Linki değişen ürün, grup, kategori, blog yazısı, haber ve etkinliğin
      eski adresine yönlendirme izlenmeden istek atılınca (ör.
      `curl -I <adres>`) cevap **301**'dir ve `Location` bugünkü adrestir;
      seçeneğe dönüşen eski ürün `?secenek=<değer>` ile açılır, eski
      adresteki `?utm_source=…` gibi parametreler korunur. Hiç kullanılmamış
      bir adres 404 döner (KARARLAR K-120; `tests/e2e-db/yonlendirme.spec.ts`).
- [ ] Dosya deposu ayarlıyken (`DOSYA_KLASORU`, K-108) Kart Görseli
      alanında **Dosya Yükle** ile seçilen görsel yüklenir, alana
      `/dosya/gorsel/…` adresi gelir; kaydedilince sitede görünür. Depo
      ayarlı değilken **Dosya Yükle** yoktur; "Görsel yükleme şu an
      kullanılamıyor; görsel adresini girin." yazar; görsel adresi girilip
      kaydedilince sitede görünür.
- [ ] Bir sekmede açık kategori formu, başka sekmede aynı kategori
      kaydedilince ilk sekmede kaydedilmez: "Bu kayıt siz açtıktan sonra
      değişti; sayfayı yenileyin." Oklarla sıra değiştirmek açık formu
      eskitmez.
- [ ] Filtreler sekmesindeki tabloda değer işaretlenmiş bir ürün, bu arada
      ürün formundan kaydedilmişse kategori kaydedilmez (aynı uyarı).
- [ ] Yeni tanım hemen ardından düzenlenince "kayıt değişti" uyarısı
      çıkmaz.
- [ ] Yeni ürün oluşturulunca düzenleme sayfası açılır; ürün sitede
      `/urun/<link>` adresinde girilen fiyatla görünür. Hemen ardından fiyat
      ve link değiştirilip kaydedilince uyarı çıkmaz; sitede yeni fiyat
      görünür, eski link yeni linke yönlenir.
- [ ] Ürünün Görseller sekmesinde (depo ayarlıyken) **Dosya Yükle** ile
      birkaç görsel seçilince seçilme sırasıyla eklenir; ürün kaydedilince
      sitede görünür, `DOSYA_KLASORU`'nda `gorsel/<yıl>/<ay>/` altında
      dosyaları vardır. SVG ya da içi görsel olmayan dosya "Bu dosya türü
      yüklenemez…" der. Depo ayarlı değilken **Dosya Yükle** yoktur; görsel
      adresi eklenince sitede görünür.
- [ ] Listede göz ile yayından kaldırılan ürünün sayfası açılmaz
      ("Sayfa bulunamadı"); yayına alınınca açılır. Silinen ürün listeden ve
      siteden gider; geçmiş tekliflerde adı kalır.
- [ ] Başka üründe kullanılan kod (büyük/küçük harf ve boşluk farkıyla da)
      ya da link girilince kaydedilmez.
- [ ] Kombinasyonu kaldırılan ürünün o kombinasyona ait bayi stok satırları
      Stok Matrisi'nden kalkar (`db:studio` › `dealer_stock`).
- [ ] `npm run db:studio` › `audit_log`: tanım, kategori ve grup
      değişiklikleri ile tablodan değişen ürünlerin filtre değerleri
      yazılmıştır; `redirects`'te eski adresler vardır.

- [ ] Kategori formunda **Yeni Seçenek Tanımı** penceresinde Kaydet,
      Vazgeç, X ya da Enter kategoriyi kaydetmez; yeni kategoride
      kategori oluşmaz (7.1).
- [ ] Ürün formunda fiyat boşaltılınca "Normal fiyatı (KDV hariç, ₺)
      yazın.", KDV 150 girilince "KDV (%) 0 ile 100 arasında olmalı.",
      garanti 12,5 girilince "Garanti (ay) 0 ya da daha büyük tam sayı
      olmalı (ör. 24)." çıkar; iki modda kaydedilmez. Kuruşlu fiyat
      (1.250,50) kaydedilir (7.7, 4.12).

---

## 18. Panel: stok

- [ ] Ürünler listesinde Depo Stoğu sütunu vardır; üstte "Depo stoğu SAP'tan
      okunur, panelden değiştirilmez · son okuma: …" yazar. ForceArc 280 MMA
      "Stokta yok"; Ultimate 405 MTS "<N> adet" ve "1/2 SAP kalemi stoksuz".

- [ ] Şablon İndir: yayındaki ürünler ve her kombinasyon kendi koduyla ayrı
      satırda. Kaynakta ana kodla 5 adet girilmiş seçenekli ürün şablonda ana
      kodla tek satır (5); şablon aynen geri yüklenince adet 5 kalır.
- [ ] Dosyada adet `1E3`, `12 adet` ya da tarih biçimli hücre olan satır
      "Adet okunamadı"; `1.000.001` "Adet çok büyük" hatası verir.
- [ ] Dosyada adet `0.500` olan satır "Adet tam sayı olmalı (0.500)" der
      (500 okunmaz); fiyat `0.500` 0,5 ₺ okunur; `1.500` adet 1500'dür.
- [ ] Dosya yüklenince önizleme açılır: okunan sütunlar, eşleşen /
      tanınmayan / hatalı satırlar, stoğa girecek / değişecek / çıkacak.
- [ ] Dosyada olmayan ürün stoktan çıkar (tam liste).
- [ ] Önceki listede ≥10 stoklu ürün varken yarıdan az ürünlü dosya, "tam
      liste" onayı olmadan uygulanmaz.
- [ ] Başlık satırı olmayan dosya uygulanmaz.
- [ ] Tanınmayan kod bir ürüne eşleştirilince sonraki dosyada kendiliğinden
      tanınır.
- [ ] Son yükleme **geri alınır**; stok önceki haline döner.
- [ ] Adet/fiyat/link tabloda düzeltilir; boş adet eski değerine döner; Tab
      ile sonraki alana geçilir. Fiyata `1.250` yazılınca 1.250 ₺ kaydedilir
      (1,25 değil); okunamayan fiyatta ve 1.000.000'u aşan adette uyarı çıkar.
- [ ] Stok geçerlilik süresi (3 gün) aşılan kaynağın ürünleri sitede
      görünmez ve listede "sitede gizli" uyarısı çıkar; 0 yapılınca sınır
      kalkar.
- [ ] Online mağazası olan bayinin linkli satırları hem haritada hem o
      mağazanın online satıcı kartında görünür; linksiz satır yalnızca
      haritada.
- [ ] Kombinasyon koduyla gelen satır yalnızca o kombinasyonu, ana kodla
      gelen satır bütün kombinasyonları stokta gösterir.

**Veritabanı modunda Stok Matrisi (KARARLAR K-99, K-103):**

- [ ] Listede her kaynağın "stoktaki / satır" sayısı `db:studio`'daki
      satırlarla aynıdır.
- [ ] Kaynak sayfasında adet 0 yapılınca ürün sayfasında o bayi "stoktaki
      bayiler"den hemen çıkar; geçmişte "Elle" kaydı yöneticinin adıyla
      görünür. Hemen ardından eski adet yazılınca uyarı çıkmaz.
- [ ] Kaynak sayfasında adet kaydedilip ekran yenilenmeden eski değere
      döndürülürse bu da kaydedilir (`db:studio`'da eski değer; geçmişte
      iki "Elle" kaydı); ekran yenilenince kutu eski değerde kalır, uyarı
      çıkmaz.
- [ ] Yavaş bağlantıda (tarayıcının ağ ayarından) adet art arda iki kez
      düzeltilince ikinci kayıt birincinin yanıtından sonra gider; ikisi de
      geçmişte sırayla görünür, uyarı çıkmaz.
- [ ] Bir sekmede kaynak sayfası açıkken başka sekmede aynı satır
      düzeltilirse ilk sekmedeki düzeltme kaydedilmez ("Bu kayıt siz
      açtıktan sonra değişti; sayfayı yenileyin.") ve kutudaki değer geri
      gelir.
- [ ] **Satır ekle** ile eklenen satır ve silinen satır `db:studio`'da
      görünür/kalkar; geçmişte "(yeni satır)" ve "listeden çıkarıldı"
      yazar.
- [ ] Dosya yüklendikten sonra içindeki bir ürün silinip yükleme geri
      alınınca geri alma hata vermez; silinen ürünün satırı gelmez, geçmişte
      "silinmiş 1 ürün satırı atlandı" yazar.
- [ ] Stok geçerlilik süresi değişince ürün sayfalarındaki stoktaki
      bayiler hemen değişir.
- [ ] Dosya yüklenip **Stoğu Güncelle** denince satırlar `db:studio`'da
      dosyadaki listeyle değişir; ürün sayfasındaki stoktaki bayiler hemen
      değişir; geçmişte "Dosya" kaydı yöneticinin adıyla görünür.
- [ ] Önizleme açıkken başka sekmede aynı kaynağın bir satırı düzeltilirse
      **Stoğu Güncelle** uygulanmaz ("Bu kayıt siz açtıktan sonra değişti;
      sayfayı yenileyin.").
- [ ] Tanınmayan kod **Eşleştir** ile bağlanınca `sku_aliases`'ta görünür
      ve pencerede tanınmış olur.
- [ ] **Bu yüklemeyi geri al** ile stok `db:studio`'da yüklemeden önceki
      haline döner; geçmişte "Geri alma" kaydı düşer, düğme kaybolur.
- [ ] Altıncı dosya yüklemesinden sonra en eski yüklemenin `previous`
      kolonu boşalır; geçmiş kayıtları silinmez.

- [ ] Stok satırında adet değiştirilip hemen fiyata geçilince, adet
      kaydedilirken fiyat kutusuna yazılan değer geri dönmez (7.4).

---

## 19. Panel: bayi ağı, müşteriler ve servis

- [ ] Bayi adı ve şehri, bayi türü olmadan bayi kaydedilmez; başka bayiye
      bağlı online mağaza seçilemez.
- [ ] Pasif bayi haritada görünmez.
- [ ] Online satıcının adı ve site adresi olmadan kayıt olmaz; pasif satıcı
      hiçbir ürün sayfasında görünmez.
- [ ] Satış temsilcisinde telefon 10 rakamdan azsa ya da e-posta geçersizse
      kayıt olmaz; sıra okları sitedeki sırayı değiştirir.
- [ ] Üyeler: rol seçimi hemen kaydedilir; kendi rolünü değiştiremez,
      kendini askıya alamaz; son aktif yönetici düşürülemez ya da
      silinemez.
- [ ] Askıdaki üyede **Aktifleştir** vardır; "Onayla" düğmesi yoktur.
- [ ] Üye silinince kayıtlı adresleri de silinir; siparişleri kalır.
- [ ] Servis Kayıtları'nda atama (**Bu noktaya ata**), durum (**Durumu
      değiştir**) ve iç not (**İç notu kaydet**) ayrı ayrı kaydedilir;
      sonucu yazar ("<nokta> noktasına atandı.", "Durum: …", "İç not
      kaydedildi.").
- [ ] Garantiler: bitiş tarihi değişikliği sitedeki sorgulamaya yansır; "+12
      ay" bitişe 12 ay ekler, kaldırılınca çıkarır; elle girilen tarih
      korunur.
- [ ] Garantiler: bitişi 29.02.2028 olan kayıtta "+12 ay" 28.02.2029 yapar;
      kaldırılınca 28.02.2028 olur (ayın son günü; K-192).

**Veritabanı modunda Üyeler (KARARLAR K-35, K-36, K-99):**

- [ ] Sitede yeni üye olunca panelde Üyeler listesinde görünür (sayfa
      yenilenince); yönetici hesapları da listededir.
- [ ] Üyenin rolü Kurumsal yapılır, hemen ardından **Askıya al**'a basılır:
      uyarı çıkmaz, `db:studio`'da ikisi de görünür, işlem kaydına iki satır
      düşer. Askıdaki üye sitede giriş yapamaz; açık oturumu bir sonraki
      tıklamada kapanır.
- [ ] Kendi satırında rol listesi kapalıdır, **Askıya al** yoktur; yönetici
      satırında **Sil** kapalıdır.
- [ ] İki yönetici varken biri diğerini askıya alır; kalan tek aktif
      yönetici (başka tarayıcıdan) askıya alınmaya çalışılınca "Son aktif
      yöneticinin rolü değiştirilemez, askıya alınamaz." çıkar.
- [ ] Üye silinince `db:studio`'da adresleri ve oturumları da yoktur;
      siparişleri kalır, siparişin üye bağı boşalır.

**Veritabanı modunda İşlem Kaydı (KARARLAR K-81, K-98, K-99):**

- [ ] Ayarlar menüsünde İşlem Kaydı vardır (E-posta Kaydı yoktur). Demo
      modunda da menüdedir; ekran açılır, tablo boştur ve kaydın
      veritabanına bağlanınca tutulacağını yazar.
- [ ] Panelde bir siparişin iç notu kaydedilince İşlem Kaydı'nda en üstte
      "Değiştirdi · Sipariş · SIP-…" satırı çıkar; "1 alan" açılınca eski
      ve yeni not görünür; sipariş adına tıklanınca sipariş açılır.
- [ ] Görünüm'de punto ya da Stok'ta "kaç günden eski" ayarı kaydedilince
      İşlem Kaydı'ndaki "Görünüm" / "Stok ayarı" satırının bağlantısı
      Görünüm / Stok ekranını açar (Mağaza Ayarları'nı değil).
- [ ] İşlem "Giriş yaptı" seçilip **Süz**'e basılınca yalnızca girişler
      kalır; adres çubuğunda `islem=login` vardır, sayfa yenilenince süzgeç
      kalır. Bugünün tarihi başlangıç ve bitişe yazılınca yalnızca bugünün
      kayıtları görünür.
- [ ] 50'den çok kayıt varsa **Daha eski kayıtlar →** sonraki 50'yi
      getirir; **← En yeni kayıtlar** başa döner.
- [ ] Panele yanlış şifreyle giriş denenince İşlem Kaydı'nda "Bilinmiyor ·
      Başarısız giriş · Panel girişi · <yazılan e-posta>" satırı çıkar;
      "1 alan" açılınca "E-posta ya da şifre hatalı" yazar.
- [ ] (Veritabanı modu, canlı sunucuda ya da adres başlığıyla) Aynı
      adresten farklı e-postalarla 10 başarısız panel girişinden sonra o
      adresten doğru şifreyle de "Çok fazla deneme yapıldı. 15 dakika sonra
      tekrar deneyin." çıkar; İşlem Kaydı'nda 10 satır vardır, sonuncusunda
      "bu adresten giriş 15 dakika kapatıldı" yazar, sonraki denemeler
      yazılmaz. Başka adresten giriş yapılabilir.
- [ ] (Veritabanı modu) Sitede yönetici e-postasıyla 10 kez yanlış şifre
      denenince sitede "Çok fazla deneme yapıldı…" çıkar; aynı adresten
      panele o yöneticiyle doğru şifreyle girilir (sayaçlar ayrı; K-183).
- [ ] (Veritabanı modu) `db:studio`'da bir hesabın `login_attempts`
      satırlarından `*` olanın `locked_until`'u 15 dakika sonraya yazılınca
      o hesaba hiçbir adresten (doğru şifreyle de) girilmez, aynı mesaj
      çıkar; şifre sıfırlanınca hesabın bütün satırları silinir ve girilir
      (hesap başına üst sınır; K-183).
- [ ] Kilitlenen yöneticinin şifresi `npm run yonetici:olustur` ile
      değiştirilince yönetici 15 dakika beklemeden yeni şifreyle girer.

- [ ] Bayi formunda enlem kutusuna "41.0082, 28.9784" yapıştırılınca
      enlem ve boylam ayrı ayrı dolar; enlem boşken ya da 95 iken
      "Enlemi (lat) yazın (ör. 41.0082)." / "Enlem (lat) -90 ile 90
      arasında olmalı." çıkar, iki modda kaydedilmez (7.7).

**Panel › E-posta (KARARLAR K-116; iki modda):**

- [ ] Müşteriler ve Servis menüsünde **E-posta** vardır; 12 tür sekmesi
      (Sipariş … Bülten) ve her birinde Yazışmalar ile Adresler görünür.
      Sekmenin altında "Gönderen: info@zenweld.com" yazar.
- [ ] Servis sekmesinde örnek yazışmalar görünür; Gelen satıra
      tıklanınca metni ve "Ekler (posta kutusunda): …" çıkar.
- [ ] **Yanıtla**: Kime gönderen, konu "Re: …", metnin altında önceki
      e-posta "> " ile; **Gönder** sonrası (e-posta servisi ayarlı değilse)
      "E-posta gönderilmedi; kaydı Yazışmalar'da." yazar ve en üstte "Gönderilmedi" satırı çıkar.
- [ ] Veritabanı modunda e-posta gönderildikten sonra işlem kaydı
      yazılamazsa (veritabanı hatası) yanıt 500 değildir: "Kaydı
      tamamlanamadı (Yazışmalar ya da işlem kaydı)." uyarısıyla e-postanın
      sonucu görünür (`tests/e2e-db/eposta.spec.ts`).
- [ ] Veritabanı modunda posta kutusundan, gönderen kayıttaki adres
      olmayan ve yalnızca kayıt numarası taşıyan bir e-posta alınınca
      satırda "Gönderen farklı" yazar; açılınca "Gönderen kayıttaki adres
      değil: …" uyarısı çıkar. Kaydın kendi e-postasından gelende çıkmaz.
- [ ] Adresler'de Servis'e gönderici "servis@zenweld.com" yazılıp
      kaydedilince sekmede "Gönderen: servis@zenweld.com" yazar; Yeni
      e-posta bu adresten gönderilir. Yanlış adres kaydedilmez
      ("Gönderici: "…" geçerli bir e-posta adresi değil."). Şifre
      Sıfırlama ve Bülten'de alıcı kutusu yoktur.
- [ ] Servis Kayıtları'nda bir talep açılınca altında "Yazışmalar (<n>)"
      ve **E-posta gönder** vardır; alıcı talebin e-postası, konu "Servis
      talebiniz <kod> hakkında" gelir. Mesajlar'da da aynı kutu vardır.
- [ ] Servis Kayıtları: açıklamada "<N> kayıt · <N> atanmamış · <N>
      yanıtsız (24 saat)" yazar; atanmamış ya da 24 saattir yanıtsız talep
      varsa üstte uyarı çıkar, yanıtsız satırda "24 saattir yanıtsız"
      yazar. İstanbul'dan gelen talep merkez servise ("aynı il"),
      Ankara'dan gelen Ostim'e atanır; **Servis noktası** listesi yakından
      uzağa sıralıdır. Atanan talebin satırında noktanın adı görünür;
      **Değişiklik kaydı**'nda "Yönetici · <ad>" satırı çıkar (K-134,
      K-143).
- [ ] Servisi olmayan (Talep alındı) talep "İşlemde" yapılınca "Önce talebi
      bir servis noktasına atayın." çıkar.
- [ ] Paneldeki eski iki hazır e-posta ("Servise talep bildirimi",
      "Servise müşteri bilgileri") yoktur; veritabanı modunda atanan
      servise "Yeni servis talebi — <no> — <ilçe> / <il>" e-postası gider,
      metninde müşterinin adı, telefonu, e-postası ve adresi yoktur.
- [ ] Teknik servis panelinde (ör. ostim) **Talepler**: Yeni (bana atanan)
      sekmesinde Ankara'dan gelen talep görünür; açılınca müşterinin
      bilgileri gizlidir. **Reddet** nedensiz kaydedilmez; **Üstlen**
      sonrası müşteri bilgileri görünür; **İnceleniyor**, **İşlemde**,
      **Tamamlandı**, **İptal et** (nedenli) ve **Merkez servise devret**
      (nedenli) çalışır. Devredilen talep merkez servisin Yeni sekmesine
      düşer; merkezde "Merkez servise devret" yoktur.
- [ ] Yönetici "Servise atandı"daki talebi Tamamlandı yapınca servis
      "Bitenler"de müşteri bilgisini görmez; müşteri Hesabım'da
      "Servisiniz"i görmez. Yönetici aynı talebi "İşlemde" yaparsa servis
      müşteri bilgisini ve faturayı görür, müşteri servisi görür (K-134).
- [ ] Veritabanı modunda yetkili servis üstlenmeden **Faturayı aç**
      görmez, fatura adresi 404; üstlenince açılır; devirden sonra yine
      404. Merkez servis her talepte açar (K-133).
- [ ] Merkez servis hesabı askıdayken yetkili serviste **Merkez servise
      devret** görünmez; istek doğrudan gönderilirse "Merkez servis şu
      anda talep almıyor; talep devredilemez. Zenweld'e bildirin." döner.
- [ ] Servis talebi üstlendikten sonra panelde **Duruma müdahale**
      listesinde yalnızca Tamamlandı ve İptal vardır; altında "Talep
      servis tarafından üstlenildi: …" yazar. **Bu noktaya ata** açıktır.
      Üstlenilmemiş talepte bütün durumlar seçilebilir (K-134).
- [ ] Ücret onayı bekleyen talebi yönetici iptal edince müşteride liste
      "Bu liste geri çekildi; sizden karar beklenmiyor." notuyla, düğmesiz
      görünür; panelde ve servis panelinde "Geri çekildi" yazar.
- [ ] Müşteri listeyi onayladıktan sonra liste değişir ve yönetici işi
      tamamlarsa "Servis talebiniz tamamlandı" e-postasında tutar yazmaz.
- [ ] Servis talebi formunda faturayla garanti kaydı da açılınca Zenweld'e
      servis bildiriminin yanında garanti bildirimi de gider.
- [ ] Bayi pasif yapılınca, üstlendiği süren işte müşteri "Servisiniz"de
      adını görmeye devam eder; panelde "Şu anda: <ad> (yeni talep
      almıyor)" yazar; o bayi atama listesinde yoktur.
- [ ] Demo modunda talep bir servise atanınca (form, yönetici ataması,
      ret sonrası geçiş, devir) talebin yazışmalarında servise giden "Yeni
      servis talebi — <no> — <ilçe> / <il>" e-postası "Gönderilmedi"
      olarak görünür.
- [ ] Teknik servis panelinde üstlenilmiş talebin **Maliyet listesi**'nde
      **Şemadan parça ekle** açılır; "1"in üzerine gelince "1 · Dijital
      panel · YP-0001 · 1.000 ₺ (KDV dahil)" önizlemesi çıkar; tıklayınca
      seçilir. Neden seçmeden "Değişim nedenini seçin.", "Diğer"de
      açıklamasız "“Diğer” nedeni için açıklama yazın." çıkar. 2 adet
      eklenince toplam 2.000 ₺; satır **Sil** ile kalkar. Bitmiş ya da
      başka servisin talebinde ekleme düğmesi yoktur (K-140, K-147).
- [ ] Satırda değişim nedeninin altında garantiye etkisi yazar (ör.
      "Normal aşınma" → "Garanti kapsamı dışında"; örnek sınıflandırma,
      K-148).
- [ ] Panel › Teknik Servis › **Yedek Parça ve Şemalar**: "1 parça · <N>
      patlak şema"; Dijital panel 1.000 ₺, "<N> model"; model seçilince
      şema ve önizleme. Servis Kayıtları'nda talebin maliyet listesi salt
      okunurdur (Sil yok).
- [ ] Panel › Yedek Parça ve Şemalar › **Excel'le yükle**: **Şablonu
      indir (CSV)** dosyası iner; hatalı satırlı dosyada satır numaralı
      hatalar çıkar ve **Yükle** düğmesi yoktur; doğru dosyada "1 yeni
      parça, 1 güncellenecek" önizlemesi, yükleyince yeni parça tabloda
      (₺350,50, "2 model") ve güncellenen parçanın fiyatı değişmiş olur
      (K-147). Kayıtlı `Kit-i1` kodlu parça dosyada `KIT-I1` gelince aynı
      parça sayılır (yeni parça değil).
- [ ] Şema numarası yalnızca rakamdır: Excel'le şema yüklemesinde "0x10"
      ya da "1e2" yazılan numara satır hatası verir; **Modele göre**'de
      numara kutusuna "1e2" yazılırsa "Numara 1 ile 999 arasında bir tam
      sayı olmalı." çıkar. İş kaydındaki işçilik süresi de yalnızca rakam
      kabul eder.
- [ ] Panel › Yedek Parça ve Şemalar › **Modele göre**: modelde aynı adla
      şema eklenmez ("Bu modelde aynı adla bir şema var."); yeni şema
      "Görsel yüklenmedi" der; görselsiz eklenen numara "İşaretlenmedi"
      olur ve "Yerini işaretle" düğmesi çıkmaz. **Görsel yükle** ile PNG
      seçilince görsel görünür; **Yerini işaretle** → görsele tıklanınca
      "1 numarasının yeri kaydedildi." ve numara tıklanan yerde durur;
      üzerine gelince önizleme çıkar (K-151).
- [ ] Görseli yüklenmiş şema servisin talebinde **Şemadan parça ekle**'de
      şema düğmesi olarak çıkar ve numarası seçilir; görselsiz şema
      servise çıkmaz (K-151).
- [ ] **Şema numaralarını Excel'le yükle**: **Şablonu indir (CSV)**
      (`sema-numaralari-sablonu.csv`); "0" numaralı ya da olmayan parça
      kodlu satırda hata ve **Yükle** yok; doğru dosyada "1 yeni şema, 2
      numara eklenecek, …" ve "Açılacak şemalar: …"; yükleyince yeni şema
      görselsiz açılır, var olan numaranın yeri korunur. Şemanın **Adını
      değiştir**, numara **Sil** ve **Şemayı sil** çalışır (K-151).
- [ ] Veritabanı modunda şema görseli dosya deposuna yazılır (görselin
      adresi `/dosya/gorsel/…`), numaranın yeri `schematic_parts`'a ve her
      değişiklik işlem kaydına yazılır (K-151).
- [ ] Teknik servis paneli › talep › **İş kaydı** (K-153): garanti kaydı
      olmayan makinede "Garantili" kapalı, altında "Makinenin garantisi
      geçerli değil; …" yazar. Teknisyen (noktanın listesi), tespit,
      süre (1 sa 75 dk kaydedilmez; 1 sa 30 dk kaydedilir), "Garanti
      dışı" → "İş kaydı kaydedildi."
- [ ] Maliyet listesinde **İşçilik ekle** (Arıza tespiti, müşteri ₺750 /
      hakediş ₺600), **Kurulum ücreti ekle** (bir kez), mesafe 35,5 km →
      **Yol ücreti ekle** "71 km"; özet garanti dışı işte "Müşteriden
      alınacak" = toplam, "Zenweld'in servise ödeyeceği" ₺0.
- [ ] Garantisi geçerli makinede kapsam dışı nedenli parça varken
      "Garantili" seçilemez; kapsamdaki nedenle seçilir ve kaydedilince
      kapsam dışı nedenle parça eklenmez ("İş garantili seçili; …"). Özet:
      müşteri ₺0, Zenweld parça bedeli + hakediş.
- [ ] Panel › Servis Kayıtları'nda iş kaydı, ücretler ve özet salt
      okunur (Sil ve ekleme yok).
- [ ] **Ücret onayı** (5.2; K-153, K-154): garanti dışı, listesi olan işte
      **Tamamlandı** → "Garanti dışı işte liste müşteriye onaylatılmadan iş
      tamamlanamaz."; **Müşteriye onaya gönder** → durum "Ücret onayı
      bekleniyor", parça ve ücret ekleme kapanır, "Ücret onayı" kutusunda
      "Onay bekliyor".
- [ ] Üye olmayan müşteri `/servis-talebi/durum`'da talep no ve son 4
      haneyle listeyi ve toplamı görür (hakediş yok); **Reddediyorum**
      (onay sorusu) → "Ücreti reddettiniz", durum İnceleniyor. Servis
      **Onarmadan kapat** → İptal; müşteri sorguda "Kapanış nedeni: Müşteri
      ücreti reddetti; makine onarılmadan iade edildi." görür.
- [ ] Üye Hesabım › Servis Taleplerim'de **Ücreti onaylıyorum** → "Ücreti
      onayladınız", durum İşlemde; servis işi tamamlar.
- [ ] Servis müşteri adına işler: kanal seçmeden "Müşterinin kararını nasıl
      bildirdiğini seçin."; Telefonla → İşlemde, geçmişte "Müşteri adına:
      telefonla". Onaydan sonra yol ücreti eklenirse **Tamamlandı** → "Liste
      onaydan sonra değişti; …"; yeniden onaylanınca tamamlanır.
- [ ] **Boş liste** (K-167): "Garanti dışı" kaydedilmiş işte listedeki
      bütün satırlar silinir → **Tamamlandı** onaysız çalışır, durum
      Tamamlandı; "Servis talebiniz tamamlandı" e-postasında tutar yazmaz.
- [ ] Panel › Servis Kayıtları'nda ücret onayı geçmişi ve değişiklik
      kaydında "Onarmadan kapattı"; Duruma müdahale listesinde "Ücret onayı
      bekleniyor" yok.
- [ ] Liste onaya gidince ve iş tamamlanınca (servis ya da yönetici)
      talebin Yazışmalar'ında müşteriye "Servis ücreti onayınızı bekliyor —
      <no>" (satırlar, toplam, onay sayfası) ve "Servis talebiniz tamamlandı
      — <no>" görünür; gönderen info@zenweld.com; demo modunda
      "Gönderilmedi" (K-155).
- [ ] Panel › Teknik Servis › **Fiyat Listeleri**: örnek işlemler (Arıza
      tespiti 750 / 600 ₺ …) görünür; **İşlem ekle** ile aynı ad
      (büyük/küçük harf farkıyla da) kaydedilmez ("Bu adla bir işlem
      var."); "1.250,50" yazılan fiyat ₺1.250,50 olarak kaydedilir;
      işlem düzenlenip pasif yapılır, silinir. Kurulumda "-5"
      kaydedilmez, "2.750" 2.750 ₺ olur. Km ücreti 15 → 17,5 kaydedilir
      (K-146, K-150).
- [ ] Teknik servis panelinde **Elden gelen makine için kayıt aç** ile
      açılan kayıt "Servis üstlendi" başlar; panelde "Serviste açıldı"
      yazar.
- [ ] Açık talebi olan makinenin seri numarasıyla (küçük harfle de) sitede
      servis talebi gönderilince "Bu makine için açık bir servis talebi
      var; …" çıkar, talep ve garanti kaydı eklenmez; servis panelinde
      aynı seri numarasıyla elden kayıt da açılmaz. Talep tamamlanınca ya da
      iptal edilince aynı makine için talep açılır (K-159;
      `tests/e2e/servis-talebi.spec.ts`, `tests/e2e-db/formlar.spec.ts`).
- [ ] Panel › Servis Kayıtları'nda iptal edilmiş bir talep, aynı makinenin
      başka açık talebi varken **Bu noktaya ata** ya da **Durumu değiştir**
      (ör. Servise atandı) ile yeniden açılamaz; "Bu makinenin açık bir
      servis talebi daha var (<talep no>); …" çıkar, talep İptal kalır.
      Tamamlandı yapmak serbesttir (K-159).
- [ ] Hesabım › Servis Taleplerim'de üyenin talepleri, seri numarası ve
      durum geçmişi görünür; Servise atandı talepte servisin adı görünmez,
      servis üstlenince **Servisiniz** (ad, adres, telefon) çıkar. Demo
      bireysel üyede servise atandı, servis üstlendi ve tamamlandı, demo
      kurumsal üyede inceleniyor birer talep vardır (K-176). Veritabanı modunda
      `/api/formlar/servis-talepleri` yanıtında iç not ve değişiklik kaydı
      yoktur.
- [ ] Servis Hesapları'nda merkez servis hesabı düzenlenince **Servis
      noktası** alanları (Adres, İl, İlçe, Telefon, Enlem, Boylam) vardır;
      örnekte İstanbul / Başakşehir. Enlem "40.99" tuş tuş yazılabilir;
      yalnızca enlem girilirse "Konum enlem ve boylamla birlikte
      girilmeli …" çıkar.
- [ ] Bayiler'de bayi penceresinde **E-posta** alanı yoktur (K-145);
      servis talebi e-postaları Servis Hesapları'ndaki adreslere gider.
- [ ] Veritabanı modunda: sitede teklif formu gönderilince E-posta ›
      Teklif'te satırı çıkar, açılınca e-postanın metni görünür; e-posta
      servisi ayarlı değilse durumu "Gönderilmedi"dir. Teklif numarasına
      tıklanınca Teklifler açılır.
- [ ] Veritabanı modunda: Adresler'de İletişim'e alıcı yazılınca iletişim
      formunun sonraki e-postası `email_log`'da bu alıcıyla ve
      göndericiyle görünür; ikisi boşaltılınca varsayılana döner.
- [ ] Veritabanı modunda: panelden gönderilen e-posta İşlem Kaydı'nda
      "Ekledi · E-posta" olarak görünür.
- [ ] Veritabanı modunda posta kutusu (`POSTA_KLASORU` ya da IMAP):
      konusunda bir talebin numarası geçen e-posta **Şimdi oku** ile Servis
      sekmesine ve talebin yazışmalarına "Gelen" olarak girer; numarası
      olmayan reklam e-postası girmez; aynı e-posta ikinci okumada tekrar
      girmez. Posta kutusu tanımlı değilse "Gelen yanıtlar şu an panele
      alınmıyor." yazar. Metninde NUL karakteri olan e-posta da alınır (karakter atılır);
      veritabanının kabul etmediği bir e-posta kutuyu durdurmaz, panelde
      "N e-posta alınamadı ve atlandı…" yazar. Gelen e-postanın saati
      e-postanın kendi tarihidir (okunduğu an değil); tarihi yoksa ya da
      ileri bir tarihse okunduğu an.
- [ ] Veritabanı modunda şifre sıfırlama e-postasının yazışmadaki metninde
      bağlantı yoktur ("(sıfırlama bağlantısı; güvenlik için saklanmaz)").

**Veritabanı modunda panel ana sayfası (KARARLAR K-99):**

- [ ] Ana site › İşlem bekleyenler'deki ödeme bekleyen ve hazırlanacak
      sipariş, yeni teklif, onay bekleyen yorum ve yeni mesaj sayıları ile
      Katalog ve içerik › Aktif ürün `db:studio`'daki satır sayılarıyla
      aynıdır; Müşteriler › Toplam üye yöneticileri saymaz.
- [ ] Sitede kartla sipariş verilince sayfa yenilenince Sipariş sayısı bir
      artar; Ciro grafiğinde son dilime eklenir ("Gün" seçiliyken).
- [ ] Ödeme süresi geçmiş havale siparişi ana sayfa açılınca "İptal Edildi"
      olur ve "işlem bekliyor"da sayılmaz.
- [ ] Servis panelinde bir iş tamamlanınca Teknik Servis sekmesi yenilenince
      Gelen ve tamamlanan grafiğinde ve servis noktasının "Tamamlanan"
      sayısında görünür.

**Veritabanı modunda Bayiler, Online Satıcılar, Satış Temsilcileri (KARARLAR K-99, K-103):**

- [ ] Yeni bayi kaydedilince Yetkili Bayi ve Servis Ağı haritasında hemen
      görünür; adı değişince haritada da değişir; hemen ardından yeniden
      kaydetmek "kayıt değişti" uyarısı vermez.
- [ ] Silinen bayinin stok satırları, stok geçmişi ve kod eşleştirmeleri
      `db:studio`'da da yoktur; bayilik başvurusundaki bağlantısı boştur.
- [ ] Bir sekmede bayi formu açıkken başka sekmede bağlı olduğu online
      mağaza silinirse ilk sekmede kaydedilmez ("Bu kayıt siz açtıktan
      sonra değişti; sayfayı yenileyin.").
- [ ] Temsilci formunda **Dosya yükle** yoktur; fotoğraf adresi girilir.
      Eklenen temsilci Satış Temsilcilerimiz sayfasında hemen görünür,
      gizlenince gider.
- [ ] `db:studio` › `audit_log`: bayi, satıcı ve temsilci değişiklikleri
      yazılmıştır.

---

## 20. Panel: içerik ve ayarlar

- [ ] Yorum: Onayla → üründe görünür; Ana sayfada göster en fazla 10; sınıra
      yalnızca onaylı ve ürünü yayında olanlar sayılır.
- [ ] Haber, blog, etkinlik "Yayında" kaydedilince **hemen** sitede görünür
      (ileri tarih seçilse de).
- [ ] Etkinlikte "Öne çıkan" seçeneği yoktur; bitiş başlangıçtan önce olamaz.
- [ ] Etkinlik web sitesine `www.fuar.com` yazılınca kayıt olmaz;
      `https://www.fuar.com` kaydedilir.
- [ ] Blog yazarı boşsa "Zenweld" olur.
- [ ] Hakkımızda (K-160): panelde on bölüm sabit sırayla gelir. Başlık
      zorunlu; düğme ya da kart adresine `https://…` yazılınca "Bağlantı
      adresi sitenin içinde olmalı…" çıkar. Kart başlığı değiştirilip bir
      değer silinince sitede hemen görünür; listelerde "… ekle" sınırda
      pasifleşir (ör. rakam 8).
- [ ] Sitede Hakkımızda: metin sahibinin taslağıyla aynı; tek H1 (üst
      bölümün başlığı); 5 rakam, 6 kart, 8 yıl, 4 madde, 2 tesis ve 2
      açıklamalı fotoğraf, vizyon ve misyon ve 5 değer; soru-cevap bölümü
      yok; altta ayrı iletişim bandı yok. Kartlar
      ilgili sayfaya gider (Kişisel koruyucu ekipman → `/guvenlik`). Sekme
      başlığı "Hakkımızda: Türk Kaynak Makinesi Markası | ZENWELD";
      sayfa kaynağında soru-cevap (`FAQPage`) yok. Telefonda yana
      taşmaz; açılırken kaymaz; ilk fotoğraf dışındakiler aşağı inildikçe
      yüklenir (`tests/e2e/hakkimizda.spec.ts`).
- [ ] SSS sayfasının sonunda "Zenweld hangi ülkenin markası?" sorusu (bu
      soru Hakkımızda'da yok).
- [ ] SSS sırası sitedeki SSS sayfasında, ürün sekmesinde (bütün sorular,
      bugün 9) ve ana sayfada (ilk 6) aynıdır.
- [ ] Google'a giden soru-cevap bilgisi (`FAQPage`) yalnızca SSS sayfasının
      kaynağında var ve bütün soruları taşır; ana sayfanın ve Hakkımızda'nın
      kaynağında yok. Hiçbir soru iki kez işaretli değil (iki mod;
      `tests/e2e/sss.spec.ts`, `tests/e2e-db/sss.spec.ts`).
- [ ] JavaScript kapalı açılan ana sayfada ilk 6 sorunun, SSS sayfasında
      bütün soruların cevabı sayfada var; kapalı soruların cevabı gizli,
      SSS sayfasında ilk soru açık. Soruya basınca cevabı açılır, açık
      olanınki kapanır (iki mod; `tests/e2e/sss.spec.ts`,
      `tests/e2e-db/sss.spec.ts`).
- [ ] Belgeler: dosya seçicide yalnızca PDF, Word, Excel, JPG, PNG ve ZIP
      çıkar; 25 MB'tan büyük dosya yüklenmez; yayından kaldırılan belge
      sitede görünmez.
- [ ] Yasal metin başlığı değişince alt bilgideki ad da değişir; adres
      değişmez.
- [ ] Sayfa SEO: başlık değişince sayfanın sekme başlığı değişir; Varsayılana
      dön + Kaydet varsayılana döndürür.
- [ ] Ana Sayfa Tanıtım: sayfa oklarla ya da sürükleyerek taşınır; başlık,
      madde ve etiket değişikliği alttaki önizlemede (Masaüstü ve Telefon)
      kaydetmeden görünür; kaydedince ana sayfada sıra ve yazılar aynıdır
      (iki modda; `tests/e2e/tanitim.spec.ts`,
      `tests/e2e-db/panel-tanitim.spec.ts`).
- [ ] Ana Sayfa Tanıtım: kapatılan ya da yayın tarihi dışındaki sayfa
      ana sayfada görünmez; listede "Kapalı" / "Tarih dışı" yazar. Başlığı
      boş sayfa kaydedilmez ("<n>. sayfa (<sekme adı>): başlık yazılmalı.").
      Tek sayfa yayındaysa ana sayfada sekmeler ve oklar görünmez.
- [ ] Ana Sayfa Tanıtım: veritabanı modunda kayıt İşlem Kaydı'na "Ana Sayfa
      Tanıtım" olarak girer; **Varsayılana Dön** + kaydet başlangıçtaki üç
      sayfayı geri getirir.
- [ ] Videolar (K-125): YouTube videosu eklenir, düzenlenir (başlık, ürün,
      kapak, Ana sayfada göster, Yayında), yukarı/aşağı taşınır, silinir;
      ana sayfada sıra, başlık ve ürün adı aynıdır. Kapatılan ya da
      "Ana sayfada göster" işareti kaldırılan video ana sayfada görünmez;
      gösterilecek video yoksa bölüm görünmez. Bozuk link ("YouTube linki
      okunamadı…") ve kütüphanede olan video ("Bu YouTube videosu
      kütüphanede zaten var.") kaydedilmez. Ana sayfa bölüm başlığı ayrı
      kaydedilir. Veritabanı modunda İşlem Kaydı'na "Video" ve "Ana sayfa
      video bölümü" olarak girer (iki modda; `tests/e2e/videolar.spec.ts`,
      `tests/e2e-db/panel-videolar.spec.ts`).
- [ ] Videolar sitede (K-125): ürüne bağlanan ve "Ürün sayfasında göster"
      işaretlenen video o ürünün sayfasında fotoğrafların ardından küçük
      resim olarak görünür, seçilip Oynat'a basınca orada oynar; aynı
      ürünün işaretsiz videosu ürün sayfasında görünmez (Videolar
      sayfasında görünür). Ürün seçilmeden işaret konamaz. Ana sayfada videolar kategori sekmelerine ayrılır
      (menüdeki sırayla, "Tümü" yok, ilk sekme seçili, ürünsüzler "Genel"de;
      tek grup varsa sekme yok); "Tüm videolar →" `/videolar`'ı seçili
      sekmenin kategorisiyle açar. `/videolar`'da aynı sekmeler; seçilen
      kategorinin videoları altında, adres `?kategori=…` olur ve bu adresle
      açılınca o sekme seçili gelir; başlık satırında "· <n> video" ve
      sağda "Tüm <kategori adı> →"; her kartta ürünün adı ürün sayfasına
      gider. Menüde
      Keşfet › Güncel › Videolar. Sayfa kaynağında her video için
      `VideoObject`, site haritasında video bilgisi vardır
      (`tests/e2e/videolar.spec.ts`, `tests/e2e/yapisal-veri.spec.ts`).
- [ ] Kendi videomuz (veritabanı modu, dosya deposu ve ffmpeg varken): Yeni
      Video › Kendi videomuz ile iPhone'dan bir MOV seçilince ilerleme
      çubuğuyla yüklenir; kaydedince "Hazırlanıyor…", birkaç saniye ya da
      dakika sonra liste kendiliğinden yenilenir ve "Kendi videomuz · süre ·
      1080×1920" yazar. Video hazırlanırken ana sayfa açılmış olsa da
      hazırlanınca ana sayfa hemen yeni videoyu gösterir (`REVALIDATE_SECRET`
      tanımlıyken). Ana sayfada kapak karesi görünür; Oynat'a basınca
      bilgisayarda 1080p, telefonda 720p oynar; iPhone Safari'de oynar ve
      ileri sarılır. Görüntü keskin, iPhone HDR çekiminin renkleri soluk
      değildir. 1 GB'tan büyük dosya ve video olmayan dosya yüklenmez.
      Demo modunda seçenek kapalıdır ve nedeni yazar
      (`tests/e2e-db/panel-videolar.spec.ts`).
- [ ] Görünüm: punto ve renk değişikliği haber, etkinlik, blog, Hakkımızda,
      yasal metin ve kategori/grup tanıtım metinlerine yansır; Varsayılana Dön + Ayarları Kaydet başlangıç
      değerlerine döndürür.
- [ ] Görünüm: Gövde rengi kod kutusuna "#fff" ya da "kırmızı" yazılınca
      kaydedilmez; "Gövde rengi #RRGGBB biçiminde olmalı…" uyarısı çıkar.

**Veritabanı modunda içerik (KARARLAR K-99, K-101, K-104, K-108):**

- [ ] Yeni haber (etkinlik, blog yazısı) kaydedilince `db:studio`'da görünür
      ve sitede hemen açılır; işlem kaydına yazılır.
- [ ] Haberin linki değişince eski adres yeni adrese gider; haber
      silinince `redirects`'teki satırı da silinir.
- [ ] Görseller sekmesinde (depo ayarlıyken) **Dosya Yükle** görseli
      yükler; kaydedilen haber sitede görseliyle açılır. Depo ayarlı
      değilken **Dosya Yükle** yoktur, "Görsel yükleme şu an
      kullanılamıyor…" notu vardır; adres girilerek görsel eklenir.
- [ ] Bir sekmede açık haber başka sekmede kaydedilince ilk sekmede
      kaydedilmez ("Bu kayıt siz açtıktan sonra değişti; sayfayı
      yenileyin.").
- [ ] SSS'te soru eklenir, oklarla taşınır, silinir; SSS sayfası hemen
      değişir. Taşıdıktan sonra aynı soru pencerede düzeltilip kaydedilir
      (uyarı çıkmaz).
- [ ] Hakkımızda kaydı sitede hemen görünür; hemen ardından ikinci kayıtta
      uyarı çıkmaz.
- [ ] Belgeler (depo ayarlıyken, K-108): Belge Ekle penceresinde PDF
      seçilip kaydedilince belge sitedeki sayfada hemen görünür, listede
      boyutu yazar; **Görüntüle** dosyayı `/dosya/belge/…` adresinde açar.
      Adı `.pdf` olup içi PDF olmayan dosya "Bu dosya türü yüklenemez…"
      der; 25 MB'tan büyük dosya yüklenmez. Yayından kaldırılan belge
      sitede görünmez; silinen belge `db:studio`'da da yoktur.
- [ ] Belgeler (depo ayarlı değilken, K-104): Belge Ekle penceresinde dosya
      seçme yoktur; **Dosya adresi** alanı ve "Dosya yükleme şu an
      kullanılamıyor…" notu vardır. `https://` ile başlamayan adres
      kaydedilmez. Adresle eklenen belge sitedeki sayfada hemen görünür,
      **Görüntüle** o adresi yeni sekmede açar; boyut yazmaz.
- [ ] Yükleme ucu (`/api/yonetim/dosya`) panel oturumu olmadan çalışmaz;
      `/dosya/` altında olmayan ya da geçersiz bir adres "bulunamadı" der.
- [ ] Belge sayfasının başlığı ve açıklaması sitede hemen değişir.
- [ ] Yasal metin kaydı sitede hemen görünür; hemen ardından ikinci kayıtta
      uyarı çıkmaz. Bir sekmede açık metin başka sekmede kaydedilince ilk
      sekmede kaydedilmez.
- [ ] Sayfa SEO: kaydedilen başlık sayfanın sekme başlığında hemen görünür;
      Varsayılana dön + Kaydet ile `page_seo` satırı silinir.
- [ ] Görünüm kaydı sitedeki biçimli metinlere hemen yansır; hemen ardından
      ikinci kayıtta uyarı çıkmaz.
- [ ] Görünüm, Ana Sayfa Tanıtım, Mağaza Ayarları ve Şirket ve İletişim'de
      kayıttan hemen sonra (ekran yenilenmeden) bir alan eski değerine
      geri alınırsa, ekran yenilenince bu düzeltme kaybolmaz; Kaydet açık
      kalır ve ikinci kayıt eski değeri yazar.
- [ ] `db:studio` › `audit_log`: yasal metin, sayfa SEO, belge ve Görünüm
      değişiklikleri yazılmıştır.

---

## 21. Veri ve kalıcılık

- [ ] Panelde yapılan değişiklik sayfa yenilenince korunur.
- [ ] Panel bir sekmede, site başka sekmede açıkken değişiklikler birbirini
      silmez; diğer sekme güncel veriyi görür.
- [ ] Demo modunda tarayıcı deposu doluyken (ör. geliştirici araçlarında
      depo kotası düşürülerek) Teklif Al, servis talebi, garanti kaydı,
      iade talebi, yeni adres, profil ve Üye Ol "Gönderilemedi: tarayıcınızın
      deposu dolu…" (Üye Ol'da "Üyelik oluşturulamadı…") yazar; kayıt
      oluşmaz, e-posta gitmez, başarı ekranı (talep numarası, "Profiliniz
      güncellendi.") açılmaz. Panelde kupon kaydı ve "Ödeme Alındı"
      "İşlem yapılamadı" der.
- [ ] Örnek veri değiştirildiğinde `DB_VERSION` artırılmışsa tarayıcıdaki
      veri örnek veriyle yeniden kurulur.
- [ ] Demo modunda siteyi açan tarayıcı 4 gün sonra (veri sürümü
      değişmeden; ör. bilgisayarın saati ileri alınarak) yeniden açınca
      ürün sayfalarında Stoktaki Bayiler ve online satıcılar görünür; Panel
      › Stok Matrisi'nde yalnızca bilerek eski bırakılan 1 bayi ve 1 satıcı
      "güncellenmedi · sitede gizli" görünür. Panelden dosya yüklenmiş ya da
      elle değiştirilmiş kaynağın tarihi değişmez.
- [ ] `DATA_SOURCE` boşken site demo modunda çalışır: panelde değiştirilen
      ürün fiyatı aynı tarayıcıda sitede görünür.
- [ ] `DATA_SOURCE=database` ile derlenip açılan sitede (README ›
      Veritabanı) ürünler, kategoriler, seçenekler, depo stoğu ve mağaza
      ayarları veritabanından gelir: `db:studio`'da bir ürünün fiyatı
      değiştirilince en geç bir dakika sonra ürün sayfasında, menüde ve
      sepette yeni fiyat görünür; depo stoğu 0 yapılan ürün STOKTA YOK
      olur ve sepete eklenmez.
- [ ] Aynı modda: `db:studio`'da bir ürüne online satıcı stoğu (adet > 0,
      link, bugünün tarihi) eklenince en geç bir dakikada ürün sayfasında
      satıcı kartı çıkar; bir bayinin o üründeki stoğu 0 yapılınca
      "Stoktaki bayileri gör" listesinden düşer; bayinin adı değişince Bayi
      Bul'da, öne çıkan yorumun başlığı değişince ana sayfada yeni hali
      görünür. Sayfa kaynağında satıcının fiyatı ve başka ürünlerin bayi
      stoğu yer almaz.
- [ ] Aynı modda içerik: `db:studio`'da blog yazısının başlığı ve metni,
      bir yasal metin, bir SSS sorusu, bir haber başlığı, bir satış
      temsilcisinin adı ve Sayfa SEO'da bir sabit sayfanın başlığı
      (`page_seo`) değiştirilince en geç bir dakikada sitede, sekme
      başlığında ve site haritasında (yeni blog yazısı) görünür. Yasal
      metnin ve blog yazısının gövdesi yalnızca kendi sayfasının kaynağında
      yer alır.
- [ ] Aynı modda `REVALIDATE_SECRET` tanımlıyken: `db:studio`'da yapılan
      değişiklikten sonra `npm run site:yenile` çalıştırılınca sayfa bir
      sonraki açılışta yenidir (beklemeden). Anahtarsız ya da yanlış
      anahtarla yenileme isteği reddedilir; anahtar tanımlı değilse uç
      kapalıdır (tarayıcı testi de dener).
- [ ] Menü bağlantıları sayfanın HTML'inde (K-194): sayfa kaynağında
      (Ctrl+U) ürün bölümlerinin grup ve kategori bağlantıları vardır;
      ekranda görünmezler. Kapalı menüde Tab üst menüden doğrudan sayfa
      içeriğine geçer. Telefonda menü açılıp bir bölüme dokununca kategoriler
      görünür ve tıklanınca sayfası açılır; menü yeniden açılınca bölümler
      kapalı gelir. Masaüstünde mega menünün kodu sayfa açılışında inmez,
      menüye yönelince iner (geliştirici araçları › Ağ; tarayıcı testi de
      dener).
- [ ] Geçersiz ortam değişkeni siteyi durdurmaz, yalnızca o işi kapatır ve
      nedenini sunucu kaydına bir kez yazar (K-193):
      - `REVALIDATE_SECRET` ya da `CRON_SECRET` 32 karakterden kısayken
        ilgili uçlar kapalıdır (404); kayıtta "… en az 32 karakter olmalı
        (şu an N karakter)" yazar, anahtarın kendisi yazmaz;
        `npm run site:yenile` ve `npm run sap:stok` siteyi çağırmadan durur;
      - `VEKIL_SUNUCU_SAYISI=iki` iken ziyaretçinin adresi bilinmez (1
        sayılmaz) ve kayıtta "VEKIL_SUNUCU_SAYISI geçersiz" yazar;
      - veritabanı modunda `IMAP_PORT=143a` iken **Şimdi oku** "Posta kutusu
        okunamadı: IMAP_PORT geçersiz: 143a (1-65535 arası tam sayı
        olmalı)" yazar; varsa öbür kutu okunur;
      - veritabanı modunda `VERITABANI_SORGU_SURESI_SN=otuz` iken site
        varsayılanla (30 sn) çalışır; kayıtta "VERITABANI_SORGU_SURESI_SN
        geçersiz" yazar.
- [ ] Aynı modda veritabanı kapanırsa yayındaki sayfalar son hazırlanmış
      haliyle açılmaya devam eder; veritabanı açılınca güncel veri gelir.
- [ ] Aynı modda tarayıcıda örnek veri yok: sitede ve panelde
      gezildikten sonra tarayıcının geliştirici araçlarında (Application ›
      Local Storage) `zenweld.db.v1` yoktur; demodan kalmışsa ilk açılışta
      silinir. Sitenin JavaScript dosyalarında demo hesaplar, örnek
      teklifler, ürün ve temsilci adları geçmez (tarayıcı testi de dener).
      Panelde Belgeler › Belge Ekle'nin Ürün listesi veritabanındaki
      ürünlerdir: `db:studio`'da adı değiştirilen ürün yeni adıyla görünür.
- [ ] `npm run test:e2e:db` geçer: veritabanı modunda bütün sayfalar
      hatasız açılır; bütün ürünlerin fiyatı ve stok durumu veritabanıyla
      aynıdır; değişiklik yenilemeden sonra hemen görünür; bayi stoğu,
      satıcı fiyatı ve yasal metin gövdesi yalnızca gereken sayfadadır; üye
      kartla satın alabilir. (Yukarıdaki veritabanı modu maddelerinin
      çoğunu bu test dener.)
- [ ] **Canlıya çıkmadan:** canlı veritabanında örnek üye, teknik servis
      hesabı, sipariş, teklif, servis ve garanti kaydı, örnek yorum, kupon,
      depo stoğu ve bayi/satıcı stoğu yoktur (`db:yukle canli` bunları
      yüklemez, K-91, K-122);
      gerçek kargo/POS/IBAN değerleri ve gerçek yasal metinler girilmiş,
      e-posta anahtarı tanımlanmıştır ([YAPILACAKLAR.md](YAPILACAKLAR.md) ›
      Canlıya giden yol).

---

## 22. Teknik servis modülü

Modülün özeti ve aşamaları: [TEKNIK-SERVIS.md](TEKNIK-SERVIS.md). Bugün 1.
aşama (giriş ve çerçeve) ve 2. aşamanın ilk adımı (seri numarası kaydı)
vardır; örnek hesaplar [README](../README.md)'de (Merkez Servis, Yetkili
Servis).

**Giriş ve çerçeve**

- [ ] `/giris` sayfasında formun altında "Yetkili servis misiniz? Teknik
      Servis Girişi" yazar; bağlantı `/teknik-servis/giris`'i açar.
- [ ] Teknik servis girişinde yalnızca Kullanıcı adı, Şifre, Şifremi
      unuttum ve Giriş Yap vardır; e-posta alanı ve "Üye Ol" yoktur.
      Sitenin üst menüsü ve alt bilgisi görünmez.
- [ ] Yanlış şifre, olmayan kullanıcı adı, site üyesinin ve yöneticinin
      bilgileri: hepsinde "Kullanıcı adı ya da şifre hatalı."
- [ ] Yetkili servis hesabıyla girilince panel açılır: üstte servisin adı
      (Ostim Kaynak Ekipmanları), hesap türü, ilçe / il ve yetkili kişi;
      Genel Bakış'ta hesap bilgileri ve teknisyenler (Okan Demirtaş; pasif
      teknisyen Tolga Polat görünmez). Merkez servis hesabında servis adı
      "Zenweld Merkez Servis".
- [ ] Kullanıcı adı büyük harfle ya da başında/sonunda boşlukla yazılsa da
      girilir.
- [ ] Giriş yapmadan `/teknik-servis/hesap` açılınca giriş sayfasına
      gidilir; girişten sonra o sayfa açılır.
      `/teknik-servis/giris?next=https://baska-site` dış siteye gitmez.
- [ ] Servis hesabının e-postası ve şifresiyle sitede (`/giris`) ve
      panelde (`/yonetim/giris`) giriş yapılamaz. Teknik servis oturumu
      açıkken Hesabım ve yönetim paneli yine giriş ister.
- [ ] **Çıkış** giriş sayfasına döner; panel sayfaları yeniden giriş ister.
- [ ] Telefonda (390 px) sayfalar yana taşmaz; menü düğmeyle açılır, sayfa
      seçilince kapanır.
- [ ] `/teknik-servis` sayfaları site haritasında yoktur; sayfa etiketi ve
      `X-Robots-Tag` başlığı "noindex" taşır.

**Şifre**

- [ ] Hesabım'da şifre değiştirme: yanlış mevcut şifrede "Mevcut şifre
      hatalı.", farklı tekrar için "Şifreler eşleşmiyor.", kısa şifrede
      "Şifre en az 8 karakter olmalıdır."; doğru girişte "Şifreniz
      değiştirildi." Çıkıp eski şifreyle girilemez, yenisiyle girilir.
- [ ] Veritabanı modunda şifre değiştirme ve hesap silmede mevcut şifre 15
      dakikada 10 kez yanlış girilince "Çok fazla deneme yapıldı. 15 dakika
      sonra tekrar deneyin." çıkar; bu sürede doğru şifre de geçmez, giriş
      de yapılamaz (teknik servis panelinde şifre değiştirmede de aynı).
- [ ] Şifre sıfırlama e-postası "Merhaba," ile başlar; üyenin adı yazılmaz.
- [ ] Şifremi unuttum'da kullanıcı adı sorulur (e-posta değil); hesap olsa
      da olmasa da aynı mesaj çıkar.
- [ ] Veritabanı modunda: sıfırlama isteği yazışmalara "Şifre Sıfırlama"
      türüyle, hesabın e-postasına ve bağlantısız kaydedilir; bağlantıyla
      yeni şifre belirlenir, aynı bağlantı ikinci kez çalışmaz, hesabın
      oturumları kapanır.
- [ ] Veritabanı modunda: oturum çerezi `zw_servis` sayfanın koduna
      kapalıdır; girişten 12 saat sonra yeniden giriş istenir; aynı
      adresten 10 yanlış şifreden sonra "Çok fazla deneme yapıldı. 15
      dakika sonra tekrar deneyin." (olmayan kullanıcı adında da; başka
      adresten girilir; K-183).

**Panel › Teknik Servis › Servis Hesapları**

- [ ] Panel menüsünde **Teknik Servis** grubu vardır; içinde **Servis
      Kayıtları**, **Seri Numaraları** (yalnızca demo), **Fatura Kontrol**
      ve **Servis Hesapları** durur
      (Servis Kayıtları Müşteriler ve Servis grubunda değildir). Servis Hesapları'nda örnek
      hesaplar (merkez, ege, ostim) listelenir.
- [ ] **Hesap ekle:** boş formda "Kullanıcı adı, yetkili kişi ve e-posta
      zorunludur."; "Bursa Servis" gibi adda biçim uyarısı; var olan adda
      "Bu kullanıcı adı başka bir hesapta kullanılıyor."; yetkili servis
      seçilmeden ve şifresiz kaydedilmez. Yetkili servis listesinde
      yalnızca türü "Yetkili Servis" olan bayiler vardır.
- [ ] Yeni hesapla teknik servis paneline girilir; listede "Henüz giriş
      yapmadı" yazısı giriş tarihine döner.
- [ ] Hesap düzenlenip "Hesap açık" işareti kaldırılınca durum **Askıda**
      olur; o hesapla girişte "Hesabınız kapalı. Lütfen Zenweld ile
      iletişime geçin." çıkar. Veritabanı modunda açık oturumu da kapanır.
- [ ] Düzenlemede "Yeni şifre" yazılırsa hesap yeni şifreyle girer; boş
      bırakılırsa şifre değişmez.
- [ ] Silinen hesap listeden kalkar ve giriş yapamaz.
- [ ] **Teknisyenler:** servis seçilince o servisin teknisyenleri görünür;
      eklenen teknisyen servis panelinin Genel Bakış'ında çıkar; pasif
      yapılan ya da silinen çıkmaz; aynı ad aynı servise ikinci kez
      eklenmez.
- [ ] Bayiler'de teknik servis hesabı olan bayi silinirken onay metninde
      "Bu servisin 1 teknik servis hesabı ve teknisyenleri de silinir."
      yazar; hesap ve teknisyenleri silinir.
- [ ] Bayi "Yetkili Servis" türünden çıkarılınca hesabının durumu
      "Yetkili servis değil" olur ve hesap giremez.
- [ ] Veritabanı modunda: hesap açma, düzenleme ve silme İşlem Kaydı'na
      düşer; kayıtta şifre ve özeti yoktur.

**Seri numaraları** (IS-KURALLARI › 29; KARARLAR K-132)

- [ ] **Demo modu:** Panel › Teknik Servis › Seri Numaraları salt okunur
      bir listedir: "28 seri numarası · 1 eşleşmeyen" yazar; liste 50'şer
      sayfalanır (örnek veride tek sayfa; sayfalamayı tarayıcı testi
      eklediği kayıtlarla dener). Seri no ekle, Düzenle, Sil,
      Eşleşmeleri yenile ve Dosya yükle düğmeleri yoktur.
- [ ] Durum süzgecinde **Eşleşmeyen** seçilince 1 kayıt kalır: "Ürün
      eşleşmedi" (ZW-2026-900011). Süzgeç ve arama adres çubuğuna yazılır.
- [ ] Her kaydın alıcısı **Bayi** ya da **Son kullanıcı**dır; "Belirsiz"
      diye bir tür ya da süzgeç yoktur. ZW-2026-900009 (fiziki satış, site
      sipariş numarası yok) "Son kullanıcı", ZW-2026-900010 (Bayiler'de
      kayıtlı olmayan bayi) "Bayi · Örnek Ticaret A.Ş." görünür.
- [ ] **Bayiler › Düzenle:** Vergi Kimlik No (VKN) alanına 5 haneli numara
      ya da bir hanesi yanlış numara (ör. 3900000016) yazılınca
      "Vergi kimlik numarası geçersiz: 10 haneli VKN (şahıs firmalarında 11 haneli T.C. kimlik no) olmalı; haneleri kontrol edin." çıkar; sağlaması tutan numara (ör. 3900000015)
      kaydedilir.
- [ ] Seri numarası olan bir bayi ya da ürün silinince seri numaraları
      listede kalır; ürünü silinen kayıt "Ürün eşleşmedi" olur.
- [ ] **Veritabanı modu (canlı):** Panel menüsündeki Teknik Servis grubunda
      Seri Numaraları yoktur; `/yonetim/seri-numaralari` "Sayfa
      bulunamadı" açar. Kayıtlar yalnızca SAP okumasıyla gelir (bkz. 1 ›
      SAP seri numarası okuma); `db:studio`'da `machine_serials` ve
      `sap_sync_runs` (tür `serials`) görünür.
- [ ] Veritabanı modunda bir bayinin VKN'si Bayiler'e sonradan girilince
      bir sonraki `npm run sap:seri` alıcısı o VKN'li bayi olan kayıtları
      o bayiye bağlar ("güncellendi" sayısında görünür).
