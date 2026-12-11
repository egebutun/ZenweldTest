# Yönetim Paneli Kullanımı — Panelin Özellikleri

Bu dosya yönetim panelindeki (`/yonetim`) her ekranı tarif eder: ekranda ne
olduğu, hangi alanların zorunlu olduğu, hangi mesajların çıktığı, kaydedince
sitede ne değiştiği. Tasarım (renk, yerleşim) anlatılmaz.

İlgili dosyalar:

- Bu içeriklerin sitede nasıl göründüğü: [WEBSITE-KULLANIM.md](WEBSITE-KULLANIM.md)
- Fiyat, KDV, kampanya, taksit, sipariş ve garanti kurallarının ayrıntısı:
  [IS-KURALLARI.md](IS-KURALLARI.md)
- Kayıtların alanları ve tablolar: [VERITABANI.md](VERITABANI.md)
- Bayi ve online satıcı stoklarının ayrıntısı: [STOK.md](STOK.md)
- Sunucu, ödeme, e-posta ve harita servisleri: [SUNUCU.md](SUNUCU.md)

Ekranlar iki modda büyük ölçüde aynıdır. Yalnızca veritabanı modunda
olanlar: sipariş detayındaki SAP Aktarımı kutusu, E-posta'daki posta kutusu
satırı ve **Şimdi oku**, İşlem Kaydı'nın dolu tablosu, Videolar'da **Kendi
videomuz** ve **Yeniden hazırla**, Stok'ta dosya önizlemesi açıkken stok
değiştiyse dosyanın uygulanmaması. Veritabanı modunda
dosya deposu ayarlı değilse **Dosya Yükle** yerine adres alanı çıkar.
**Demo notu** ile
işaretli yerler yalnızca demo modunun sınırıdır (verinin tarayıcıda durması
gibi); "Veritabanı modunda" diye başlayan maddeler sunucunun ek olarak ne
yaptığını söyler. İki modun farkları: [README](../README.md) › Demo ve
veritabanı modu.

Panelin giriş bilgileri yalnızca [README](../README.md)'de yazar.

---

## İçindekiler

1. [Giriş ve panel çerçevesi](#1-giriş-ve-panel-çerçevesi)
2. [Ortak davranışlar](#2-ortak-davranışlar)
3. [Panel (ana sayfa)](#3-panel-ana-sayfa)
4. [Siparişler](#4-siparişler)
5. [Teklifler](#5-teklifler)
6. [Mağaza Ayarları](#6-mağaza-ayarları)
7. [Ürünler](#7-ürünler)
8. [Kategoriler ve gruplar](#8-kategoriler-ve-gruplar)
9. [Seçenek Tanımları](#9-seçenek-tanımları)
10. [Stok Matrisi](#10-stok-matrisi)
11. [Yorumlar](#11-yorumlar)
12. [Bayiler](#12-bayiler)
13. [Online Satıcılar](#13-online-satıcılar)
14. [Satış Temsilcileri](#14-satış-temsilcileri)
15. [Üyeler](#15-üyeler)
16. [Servis Kayıtları](#16-servis-kayıtları)
17. [Garantiler](#17-garantiler)
18. [Haberler, Etkinlikler, Blog](#18-haberler-etkinlikler-blog)
19. [Hakkımızda](#19-hakkımızda)
20. [Sık Sorulan Sorular](#20-sık-sorulan-sorular)
21. [Belgeler](#21-belgeler)
22. [Yasal Metinler](#22-yasal-metinler)
23. [Sayfa SEO](#23-sayfa-seo)
24. [Görünüm](#24-görünüm) (Ana Sayfa Tanıtım, Videolar ve İşlem Kaydı dahil)
25. [Siteden panele gelenler](#25-siteden-panele-gelenler) (Bayilik Başvuruları, Mesajlar, E-posta dahil)
26. [Bütün panel adresleri](#26-bütün-panel-adresleri)
27. [Bilinen durumlar](#27-bilinen-durumlar)
28. [Teknik Servis](#28-teknik-servis) (Seri Numaraları — yalnızca demo modu, Fatura Kontrol, Servis Hesapları)

---

## 1. Giriş ve panel çerçevesi

**Yeri:**

- Panel sitenin içinde, kendi bölümünde çalışır: `zenweld.com/yonetim`.
- Sitenin üst menüsü ve alt bilgisi panelde yoktur.
- Sitede panele giden hiçbir bağlantı yoktur.
- Panel yalnızca Türkçedir.
- Panel sayfaları arama motorlarına her zaman kapalıdır (sayfa etiketi ve
  sunucu başlığı ile).
- Tarayıcı sekmesinde bütün panel sayfalarında "Zenweld Yönetim Paneli"
  yazar.

**Oturum:**

- Panelin kendi giriş ekranı ve kendi oturumu vardır; sitedeki üye
  oturumundan ayrıdır.
- Panele yalnızca **Yönetici** rolündeki hesaplar girebilir. Sitenin "Giriş
  Yap" sayfası yönetici hesabını kabul etmez.
- Panelden çıkış yapmak sitedeki oturumu etkilemez; tersi de geçerlidir.
- Girişsiz açılan her panel sayfası `/yonetim/giris?next=<sayfa>` adresine
  gider. Giriş yapılınca istenen sayfa açılır; yalnızca `/yonetim` ile
  başlayan adreslere dönülür.
- Zaten giriş yapılmışsa giriş ekranı doğrudan panele geçer.
- Yöneticinin hesabı askıya alınırsa açık oturumu hemen kapanır.
- **Veritabanı modunda** (`DATA_SOURCE=database`):
  - Giriş sunucuda yapılır. Oturum yalnızca sunucunun okuyabildiği bir
    çerezde durur ve girişten **8 saat** sonra biter; uzamaz (KARARLAR
    K-94).
  - Geçerli yönetici oturumu yoksa panel sayfaları sunucuda gönderilmez;
    giriş ekranına yönlendirilir. Oturum panel açıkken biterse (8 saat
    doldu, hesap askıya alındı) menüden geçilen ekran da kaydedilen işlem
    de giriş ekranına götürür; girişten sonra aynı ekrana dönülür (kod
    incelemesi 7.2).
  - Bir hesaba aynı adresten (IP) 15 dakikada 10 yanlış şifre girilirse o
    adresten o hesaba 15 dakika giriş yapılamaz: "Çok fazla deneme yapıldı.
    15 dakika sonra tekrar deneyin." Başka adresten giriş sürer. Bütün
    adreslerden toplam 50 yanlışta hesaba herkese 15 dakika giriş yapılamaz
    (KARARLAR K-183). Sitede yönetici e-postasıyla yapılan denemeler panel
    girişini kilitlemez.
  - Aynı adresten (IP) 15 dakikada 10 başarısız giriş olursa o adresten
    15 dakika giriş denenemez (farklı e-postalarla denense de; doğru
    şifreyle de): aynı mesaj (KARARLAR K-94).
  - İlk yönetici hesabı `npm run yonetici:olustur` ile açılır (README).
  - Panelin bütün ekranları veritabanından okur ve yazar (alan alan geçti;
    KARARLAR K-99):
    - **Satış:** Siparişler, İade Talepleri, Kuponlar
      ([Veritabanı modunda Satış ekranları](#veritabanı-modunda-satış-ekranları)).
    - **Talepler:** Teklifler, Servis Kayıtları, Garantiler, Yorumlar ile
      Bayilik Başvuruları ve Mesajlar
      ([Veritabanı modunda Talepler ekranları](#veritabanı-modunda-talepler-ekranları)).
    - **Satış › Mağaza Ayarları**
      ([Veritabanı modunda Mağaza Ayarları](#veritabanı-modunda-mağaza-ayarları)).
    - **Ürünler:** Seçenek Tanımları, Kategoriler ve gruplar, Ürünler
      ([Veritabanı modunda Katalog ekranları](#veritabanı-modunda-katalog-ekranları)),
      Stok Matrisi ([Veritabanı modunda Stok Matrisi](#veritabanı-modunda-stok-matrisi)).
    - **Bayi ve Satış Ağı:** Bayiler, Online Satıcılar, Satış Temsilcileri
      ([Veritabanı modunda Bayiler, Online Satıcılar ve Satış Temsilcileri](#veritabanı-modunda-bayiler-online-satıcılar-ve-satış-temsilcileri)).
    - **Müşteriler ve Servis:** Üyeler
      ([Veritabanı modunda Üyeler](#veritabanı-modunda-üyeler)) ve
      **E-posta** ([25](#e-posta-yonetime-posta)).
    - **Teknik Servis:** Fatura Kontrol ve Servis Hesapları
      ([28](#28-teknik-servis)). Seri
      Numaraları bu modda yoktur (yalnızca demo modunda, salt okunur;
      K-132).
    - **İçerik:** Ana Sayfa Tanıtım ([24](#ana-sayfa-tanıtım)), Videolar
      ([24](#videolar)), Haberler,
      Etkinlikler, Blog, Hakkımızda, Sık Sorulan Sorular, Belgeler, Yasal
      Metinler, Sayfa SEO
      ([Veritabanı modunda içerik ekranları](#veritabanı-modunda-içerik-ekranları)).
    - **Ayarlar:** Görünüm
      ([Veritabanı modunda içerik ekranları](#veritabanı-modunda-içerik-ekranları))
      ve **İşlem Kaydı** ([24](#i̇şlem-kaydı-veritabanı-modu)).
    - **Panel ana sayfası** (Ana site ve Teknik Servis özetleri;
      [3](#3-panel-ana-sayfa)).
  - Panele her giriş ve çıkış işlem kaydına (`audit_log`) yazılır;
    başarısız giriş de (yazılan e-posta, ziyaretçinin adresi ve sonuç).

**Giriş ekranı:**

- Alanlar: E-posta, Şifre. Düğme: **Giriş Yap**.
- Altta "Bu sayfa yalnızca Zenweld çalışanları içindir." yazar.
- Hata mesajları sitedeki girişle aynıdır:
  - "E-posta ya da şifre hatalı." (hesap yoksa, yönetici değilse ya da şifre
    yanlışsa aynı mesaj; KARARLAR K-94)
  - "Hesabınız askıya alınmış. Lütfen bizimle iletişime geçin."

**Üst çubuk:**

- Logo ve "Yönetim Paneli".
- **Siteyi aç** (yeni sekmede).
- Giriş yapan yöneticinin adı.
- **Çıkış** (giriş ekranına döner).

**Sol menü:**

- En üstte **Panel** (ana sayfa).
- Altında gruplar vardır. Grup başlığına tıklayınca sayfaları açılır; açık
  olan sayfanın grubu kendiliğinden açık gelir.
- Telefonda ve tablette menü kapalı gelir; sayfanın üstünde tek bir
  **Menü** düğmesi vardır, yanında açık sayfanın adı yazar. Düğmeye
  dokununca menü açılır, bir sayfa seçilince kapanır. Dizüstü ve
  masaüstünde menü solda hep açıktır.

| Grup | Sayfalar |
|---|---|
| Satış | Siparişler · Teklifler · İade Talepleri · Kuponlar · Mağaza Ayarları |
| Ürünler | Ürünler · Kategoriler · Seçenek Tanımları · Stok Matrisi · Yorumlar |
| Bayi ve Satış Ağı | Bayiler · Bayilik Başvuruları · Online Satıcılar · Satış Temsilcileri |
| Müşteriler ve Servis | Üyeler · Garantiler · Mesajlar · E-posta |
| Teknik Servis | Servis Kayıtları · Seri Numaraları (yalnızca demo modunda) · Fatura Kontrol · Yedek Parça ve Şemalar · Fiyat Listeleri · Servis Hesapları (modülün diğer ekranları aşama aşama eklenir; [28](#28-teknik-servis)) |
| İçerik | Ana Sayfa Tanıtım · Videolar · Haberler · Etkinlikler · Blog · Hakkımızda · Sık Sorulan Sorular · Belgeler · Yasal Metinler · Sayfa SEO |
| Ayarlar | Görünüm · İşlem Kaydı (yalnızca veritabanı modunda kayıt tutar) |

**Bulunamayan panel sayfası:** "Sayfa bulunamadı" ve **Panele dön**
düğmesi.

**Hata veren panel ekranı:** Bir ekran açılırken beklenmeyen bir hata olursa
boş ekran yerine "Bir sorun oluştu" yazar; sol menü yerinde kalır, başka
ekrana geçilebilir. **Tekrar dene** ekranı yeniden açmayı dener, **Panele
dön** panelin ana ekranına götürür.

**Demo notu:**

- Demo modunda yetki kontrolü yalnızca tarayıcıda yapılır; gerçek güvenlik
  değildir. Veritabanı modunda giriş ve bütün işlemler sunucuda yönetici
  oturumuyla denetlenir (yukarıda).
- Demo modunda panelde yapılan her değişiklik tarayıcının yerel deposuna
  yazılır. Başlangıç verisi `packages/data` içindeki örnek verilerdir.

---

## 2. Ortak davranışlar

**Form etiketleri:** Alanların etiketi alana bağlıdır; etikete tıklayınca
alan seçilir, ekran okuyucu alanı etiketiyle okur.

**Klavye ve ekran okuyucu:**

- Tab ile gelinen bağlantı, düğme ve alanın çevresinde kırmızı çerçeve
  olur (sitede de aynı; KARARLAR K-191). Kendi odak görünüşü olan yerler
  onu korur: ortak form alanlarında kenarlık kızarır, grafiklerde çubuk ya
  da dilim vurgulanır.
- Açılır satırlar (Mesajlar, Bayilik Başvuruları, Servis Kayıtları, İade
  Talepleri, E-posta, Stok › Ürün bazında) satırın sonundaki ok
  düğmesiyle klavyeden de açılır (Tab, sonra Enter ya da boşluk); ekran
  okuyucu açık ya da kapalı olduğunu söyler. Satıra fareyle tıklamak aynı
  işi yapar.
- **Dosya yükle** / **Dosya Yükle** (görsel alanları, ürün görselleri,
  galeri, şema görseli) Tab ile seçilir; Enter dosya penceresini açar.
- Yalnızca simgesi olan düğmelerin adı vardır (ör. "2. görseli sil",
  "1. görseli bir öne al", "3. özelliği sil").
- Kırmızı hata kutusu ekran okuyucuya hemen okunur; diğer kutular
  sırası gelince okunur.
- Pencereler (ör. **Yeni Bayi**) açılınca odak pencereye gelir, Tab
  pencerenin içinde döner, **Esc** kapatır ve odak pencereyi açan düğmeye
  döner; pencerenin başlığı adıdır. İç içe pencerede Esc yalnızca üsttekini
  kapatır.
- Başka sayfaya götüren düğmeler (ör. **Yeni Ürün**, **Yeni Haber**,
  **Grup Ekle**) bağlantıdır; Tab bir kez durur.

**Kaydetme:**

- Formlu ekranlarda (ürün, kategori, grup, haber, etkinlik, blog, yasal
  metin) altta **Kaydet** ve **Vazgeç** vardır. Vazgeç bir önceki sayfaya
  döner.
  - Yeni kayıtta düğme "…Oluştur" adını taşır (ör. **Ürünü Oluştur**).
    Kayıttan sonra düzenleme sayfası açılır.
  - Düzenlemede düğme **Değişiklikleri Kaydet**'tir. Kayıttan sonra yeşil
    "… kaydedildi." mesajı kısa süre görünür.
- Hata olursa formun üstünde kırmızı mesaj çıkar ve form hatanın olduğu
  sekmeye geçer. Kaydet altta olsa da ekran hataya kayar (aynı hata yeniden
  çıkınca da); Görünüm ve Hakkımızda'da da aynı.
- Pencereli ekranlarda (bayi, satıcı, temsilci, SSS, seçenek tanımı, belge)
  pencere **Kaydet** ile kapanır, **Vazgeç** ile değişiklik atılır. Mağaza
  Ayarları'ndaki POS ve oran pencereleri **Uygula** ile kapanır; değişiklik
  sayfanın üstündeki Kaydet ile saklanır.
- Listedeki küçük işlemler (yayına al/kaldır, sıra okları, durum seçimi,
  rol seçimi) anında kaydedilir.

**Depo dolu uyarısı (Demo notu):**

- Tarayıcı deposuna yazılamazsa sayfanın üstünde kırmızı bant çıkar:
  "Kaydedilemedi: tarayıcı deposu dolu, son değişiklik uygulanmadı. Büyük
  görselleri ya da kullanılmayan kayıtları silip tekrar deneyin." Bant
  **Kapat** ile kapatılır.
- Bu durumda formlar "kaydedildi" mesajı göstermez; listedeki ve
  ekranlardaki işlemler (yayına al, sıra, sil, stok düzeltmesi, stok
  süresi, sipariş işlemleri) "İşlem yapılamadı. Bağlantınızı kontrol edip
  tekrar deneyin." der.
- Demo modunda sipariş işlemleri sunucudaki kuralla aynıdır: siparişin
  şimdiki durumunda yapılamayan işlem (ör. başka sekmede teslim edilmiş
  siparişi kargoya verme) "Bu işlem siparişin şimdiki durumunda yapılamaz;
  sayfayı yenileyin." der, sipariş değişmez.

**Silme:**

- Her silmeden önce onay sorulur. Mesaj çoğunlukla ""<ad>" silinsin mi? Bu
  işlem geri alınamaz." biçimindedir.

**Yayında olmayan kayıt:**

- Listede soluk görünür; sitede görünmez (adresi açılırsa 404).

**Uzun listeler** (Siparişler, İade Talepleri, Teklifler, Servis Kayıtları,
Garantiler, Yorumlar, Üyeler, Bayilik Başvuruları ve Mesajlar; kurallar
[IS-KURALLARI.md › 24](IS-KURALLARI.md#24-panel-listeleri-sayfalama-ve-arama)):

- Sayfa başına 50 kayıt. Tablonun altında "1–50 / 133", **← Önceki**,
  "Sayfa 1 / 3" ve **Sonraki →**; tek sayfada yalnızca kayıt aralığı yazar.
- Seçilen durum, arama ve sayfa adreste durur: geri tuşu önceki hale döner,
  adres paylaşılınca aynı liste açılır. Durum ya da arama değişince 1.
  sayfaya dönülür.
- Arama yazmayı bırakınca (yaklaşık 0,3 saniye) yapılır; arama kutusundan
  çıkınca (ör. listeden bir kayda tıklanınca) hemen yapılır, tıklanan kayıt
  açılır. I, İ, ı ve i aynı harf sayılır.
- Veritabanı modunda sunucu yalnızca o sayfanın kayıtlarını gönderir; yeni
  sayfa gelene kadar tablo soluk görünür.
- **CSV İndir** (Teklifler, Garantiler, Üyeler) seçili süzgece uyan kayıtların
  tamamını indirir, yalnızca görünen sayfayı değil. Veritabanı modunda
  satırlar sunucudan alınır; alınamazsa "CSV hazırlanamadı. Sayfayı
  yenileyip tekrar deneyin." yazar.

**Görsel yükleme (tüm panel):**

- Görsel iki yolla eklenir: adres (URL) yazarak ya da dosya yükleyerek.
- Yüklenen dosya tarayıcıda otomatik küçültülür ve gerekirse WebP'ye
  çevrilir.
  - 300 KB'tan küçük dosyaya dokunulmaz.
  - En küçük halinde bile 1,5 MB'a sığmazsa reddedilir: "<dosya>
    küçültüldükten sonra bile çok büyük. Lütfen daha düşük çözünürlüklü bir
    görsel seçin veya URL girin."
  - Okunamayan dosya: "<dosya> okunamadı. Farklı bir dosya deneyin."
- Logo alanlarında görselin çevresindeki boş beyaz kenar kırpılır.
- Görsel (ya da video) yüklenirken **Kaydet** kapalıdır; bu sırada
  yazılan başlık, telefon ya da işaretlenen kutu görsel gelince korunur
  (Videolar, Satış Temsilcileri, Bayiler › Force yetkilileri, Hakkımızda;
  kod incelemesi 7.5).
- Tek görsel alanlarında (temsilci fotoğrafı, Hakkımızda görselleri)
  yüklenen dosyanın adresi "(yüklenen dosya)" diye görünür ve elle
  değiştirilemez; **Kaldır** ya da yeni dosya ile değişir.
- **Demo notu:** Demo modunda yüklenen görsel kaydın içine (`data:` adresi
  olarak) yazılır.
- Veritabanı modunda görsel küçültüldükten sonra sunucunun dosya deposuna
  yüklenir ve alana sitedeki adresi (`/dosya/gorsel/…`) gelir (KARARLAR
  K-108; kurallar [IS-KURALLARI.md › 23](IS-KURALLARI.md#23-yüklenen-dosyalar)).
  Yüklenemezse nedeni yazar (ör. "Bu dosya türü yüklenemez. Yüklenebilenler:
  JPG, PNG, WebP, GIF ya da AVIF."; SVG yüklenmez). Dosya deposu ayarlı
  değilse dosya yüklenmez, adres girilir (bkz.
  [Veritabanı modunda Katalog ekranları](#veritabanı-modunda-katalog-ekranları);
  K-101).

**Biçimli metin alanları:**

- Haber, etkinlik, blog, Hakkımızda, yasal metin ve kategori/grup tanıtım
  metinlerinde şu biçimler kullanılabilir:
  - Boş satır yeni paragraf başlatır.
  - Satır başında `## ` ara başlık yapar.
  - Satır başında `- ` madde yapar.
  - `**kelime**` kalın görünür.
  - `## ` ara başlık sayfada H2 olarak basılır; H3 ve bağlantı (link) bu
    alanlarda yazılamaz (`packages/ui/src/components/RichText.tsx`).
- Ürünün **Detaylı Açıklama**'sı biçimli metin değildir; bkz.
  [Açıklamalar](#açıklamalar).
- Bu metinlerin punto ve renkleri [Görünüm](#24-görünüm) ekranından
  ayarlanır.

**SEO sekmesi** (ürün, kategori, grup, haber, etkinlik, blog):

- **Link:**
  - Adresin sabit kısmı solda yazar (ör. `/urun/`), yalnızca son kısım
    yazılır.
  - "Linkte Türkçe karakter ve boşluk kullanılmaz; yazdığınız metin
    otomatik düzeltilir." (ğ→g, ş→s, boşluk→tire).
  - Yeni kayıtta link addan/başlıktan kendiliğinden oluşur. Boş bırakılırsa
    kayıtta addan üretilir.
  - Adda hiç Latin harf ya da rakam yoksa kayıt yapılmaz: "Link
    oluşturulamadı: adda Latin harf ya da rakam yok. SEO sekmesinde Latin
    harf ve rakamlarla bir link yazın."
  - Aynı türde başka bir kayıt aynı linki kullanıyorsa kayıt yapılmaz
    (mesajlar ilgili ekranda).
- **Link değişince:**
  - Uyarı: "Kaydedince eski link <eski> yeni linke yönlendirilir;
    paylaşılmış bağlantılar ve Google'daki eski sonuç çalışmaya devam eder."
  - Kayıttan sonra "Yeni linke yönlenen eski linkler" listesi görünür.
  - Yeni link başka bir kaydın eski linkiyse o eski yönlendirme kalkar.
  - Veritabanı modunda eski adres sunucuda **301 (kalıcı)** ile kaydın
    bugünkü adresine gider; adresteki diğer parametreler korunur ve
    yönlendirme kayıtla hemen başlar (KARARLAR K-120). Demo modunda
    yönlendirmeyi tarayıcı yapar.
- **Sayfa Başlığı:** Boş bırakılırsa otomatik başlık kullanılır (kutuda
  gri yazar). Sayaç 60 karakterdir.
- **Açıklama:** Boş bırakılırsa kaydın kısa açıklaması/özeti kullanılır.
  Sayaç 160 karakterdir.
- Sınır aşılınca sayaç kırmızı olur: "— Google bu uzunlukta kesebilir".
  Kayıt engellenmez.
- **Anahtar Kelimeler:** Virgülle ayrılır; aynı kelime iki kez yazılırsa
  bir kez saklanır. "Site içi aramada bu kelimelerle de bulunur ve sayfanın
  keywords etiketine yazılır."
- **Google Önizlemesi:** Arama sonucundaki görünüm (`zenweld.com › urun ›
  link`, başlık, açıklama). Açıklama yoksa "Açıklama girilmedi."

**Arama kutuları:** Türkçe büyük/küçük harfe duyarsızdır ("İ" ve "ı"
doğru eşleşir).

**Müşteriye bildirim:** Panelde yapılan hiçbir değişiklik müşteriye
e-posta göndermez. Müşteri sipariş, teklif ve garanti durumunu sitedeki
Hesabım sayfasında görür.

---

## 3. Panel (ana sayfa)

Adres: `/yonetim`. Başlık: "Panel — Ana sitenin ve teknik servisin
özetleri." İki sekme var (K-157): **Ana site** (e-ticaret ve kurumsal
site) ve **Teknik Servis** (teknik servis modülünün analizi). Hesap
kuralları: [IS-KURALLARI › 33](IS-KURALLARI.md#33-panel-ana-sayfası-özetler).

**Sekmeler:**

- Varsayılan Ana site. Teknik Servis seçilince adres
  `/yonetim?sekme=teknik-servis` olur; bu adres doğrudan açılabilir,
  yenileyince sekme kalır.
- Sekmeler arasında klavyede sağ/sol okla da geçilir.

**Dönem seçimi** (iki sekmede ortak):

- Seçenekler: **Gün / Hafta / Ay** (varsayılan) **/ Yıl**; hepsi "son 1".
  Üzerine gelince açıklaması görünür ("Son 1 gün (24 saat)" …).
- Seçim tarayıcıda hatırlanır ve sekmedeki her şeyi sınırlar ("şu an"
  yazanlar hariç).
- Kırılım: Gün saatlik, Hafta ve Ay günlük, Yıl aylık.
- Seçimin altında dönemin tarihleri ve karşılaştırılan önceki dönem yazar:
  "Son 1 ay: 2 Kas – 1 Ara 2026. Değişimler önceki dönemle, aynı ana kadar
  karşılaştırılır (3 Eki – 1 Kas 2026)."

**Özet şeridi** (iki sekmede de en üstte):

- Her kutuda değer, önceki döneme göre değişim (ok ve yüzde ya da puan,
  yanında önceki değer) ve dönemin küçük çizgisi.
- Etiketin üzerine gelince hesabın açıklaması görünür.
- "Şu an" yazan kutular dönemden bağımsızdır; değişim yazmaz.
- Bazı kutular ilgili ekrana gider (ör. Sipariş → Siparişler).
- Geniş ekranda tek satır (Ana site 6, Teknik Servis 4 sütun), telefonda
  iki sütun.

### Ana site sekmesi

1. **Özet şeridi:** Ciro, Sipariş, Ortalama sepet, İade oranı, Yeni üye,
   Teklif kazanma oranı.
2. **Ciro:** zamana göre sütunlar (bu dönem) ve gri çizgi (önceki dönem);
   ipucunda sipariş sayısı; **Tablo olarak göster** ile bütün değerler.
3. **İşlem bekleyenler** (şu an): ödeme bekleyen sipariş, hazırlanacak
   sipariş, yeni teklif talebi, iade talebi, onay bekleyen yorum, yeni
   mesaj, yeni bayilik başvurusu, online stoğu olmayan ürün.
   - Her satır ilgili ekranı açar; Siparişler ve Teklifler durum süzgeci
     seçili gelir, Yorumlar "Onay bekleyenler"le, stok satırı Stok
     Matrisi › Ürün Bazında'yla açılır.
   - Sayısı olan satırın yanında turuncu nokta vardır.
   - **Online stoğu olmayan ürünler** açılınca ilk 12 ürün listelenir;
     ürüne tıklanınca Stok Matrisi › Ürün Bazında o ürün açık ve en üstte
     gelir.
4. **En çok satan ürünler:** ilk 8; **Ciro / Adet** düğmesiyle sıralama
   değişir.
5. **Ürün grubuna göre ciro:** tutar ve pay.
6. **Ödeme yöntemi:** Kart, tek çekim / Kart, taksitli / Havale-EFT;
   sipariş sayısı ve tutarı; taksit sayılarının dağılımı.
7. **Kupon kullanımı:** kuponlu sipariş, payı, toplam indirim, en çok
   kullanılan kodlar; **Kuponlar** bağlantısı.
8. **Teklif hunisi:** gelen talep → incelenen → teklif verilen →
   kazanılan; kazanma oranı ve yanıt bekleyen teklif.
9. **Yeni üyeler:** bireysel ve kurumsal sütunlar; tablo görünümü.
10. **Müşteriler:** toplam üye, sipariş veren, tekrar alan oranı (hesabını
    silmiş üyenin siparişleri sayılmaz); illere
    göre sipariş (ilk 8); **Üyeler** bağlantısı.
11. **Son siparişler** (son 6: kod, müşteri, durum, tutar; kod sipariş
    detayını açar) ve **Son teklif talepleri** (son 6: kod, firma ya da
    kişi, durum, tarih). Başlığın yanındaki **Tümü (N)** listeyi açar.
    Boşsa "Henüz sipariş yok." / "Henüz teklif yok."
12. **Katalog ve içerik:** Aktif ürün, Online satıcı, Etkinlik ("N
    yaklaşan" ya da "yaklaşan yok"), Yayındaki haber; her biri ilgili
    ekrana gider.

### Teknik Servis sekmesi

Teknik servis modülünün analizi (7. aşama; K-135). Yalnızca yönetim
panelinde; servis panelinde yoktur.

1. **Özet şeridi:** Gelen talep, Açık iş (şu an), 24 saattir yanıtsız (şu
   an; varsa uyarı işareti), Ortalama üstlenme süresi, Ortalama tamir
   süresi, Garantili iş oranı, Zenweld hakediş, Müşteriden alınacak.
   Süreler "45 dk", "4 sa 40 dk", "3,7 gün" biçiminde yazar.
2. **Gelen ve tamamlanan talepler:** iki çizgi; tablo görünümü; altında
   dönemde kapanan işler: Tamamlandı, Onarılmadan kapandı, İptal.
3. **Açık işler** (şu an): durumlara göre; yanıtsız talep varsa altında
   uyarı; **Servis Kayıtları** bağlantısı.
4. **Servis noktaları** tablosu: atanan, üstlenme oranı (ret sayısıyla),
   ortalama yanıt, tamamlanan, ortalama tamir, açık (yanıtsızla), hakediş.
   Dar ekranda yanıt ve tamir süresi sütunları gizlenir; tablo yana
   kayar.
5. **Parça değişimleri:** model, parça (kod ve ad), neden, garantiye etkisi
   (Garanti kapsamında / Garanti kapsamı dışında / Garantiyi bozar), iş
   sayısı. İlk 10 satır; fazlası **Tümünü göster** ile açılır. **Yedek
   Parçalar** bağlantısı. Yanında **En çok değişen parçalar** ve
   **Değişim nedenleri**.
6. **Teknisyenler:** teknisyen ve servis noktası, iş, toplam işçilik, iş
   başına (ilk 8, fazlası **Tümünü göster**).
7. **Modele göre arıza:** model, onarım, tüm talepler, satılan, 100
   makinede ("—": seri numarası kaydı yok).
8. **Ücret onayı:** onaylanan / reddedilen / bekleyen oranı; gönderilen
   liste, ortalama karar süresi, onaylanan tutar, onarılmadan kapanan.
9. **Garanti kayıtları:** yeni kayıt, Fatura Kontrol bekleyen, onaylanan,
   reddedilen, (varsa) müşteriden yeni fatura beklenen; dönemin yeni
   kayıt sütunları; **Fatura Kontrol** bağlantısı.
10. **Talep nedenleri ve iller.**

- Kayıt yoksa kartta "Bu dönemde kayıt yok." ya da kartın kendi boş yazısı
  ("Açık iş yok.", "Bu dönemde tamamlanan işlerde parça değişmedi." …)
  görünür.

**Ortak:**

- Grafiklerin üzerine gelince (ya da klavyeyle odaklanınca) ayrıntı
  kutusu açılır.
- Panel açılınca ödeme süresi dolan havale siparişleri iptal edilir (iki
  modda da); canlıda bunu ayrıca günlük zamanlanmış bir iş yapacak.
- Örnek veride her kayıt türünün her durumundan bir örnek vardır
  (KARARLAR K-176); grafikler bu yüzden seyrektir. Örnek sipariş, iade,
  garanti ve servis kayıtları (iş kaydı, parça, ücretler, ücret onayı
  dahil) `packages/data/src/seed/sample-records.seed.ts` dosyasından
  gelir. Bunlar yalnızca demo modunda ve `db:seed` ile kurulan bilgisayar
  veritabanında vardır; canlıya ve deneme veritabanına hiç yüklenmez
  (KARARLAR K-91).

**Veritabanı modunda:** Açık sekmenin kutuları, grafikleri ve listeleri her
açılışta sunucuda, demo modundakiyle aynı kurallarla hesaplanır;
tarayıcıya yalnızca ekranda görünen sonuç gelir (siparişlerin, üyelerin,
servis taleplerinin kendileri gelmez). Ana site hesabından önce ödeme
süresi dolan havale siparişleri sunucuda iptal edilir. Dönem ya da sekme
değişince sunucu yeniden hesaplar; sonuç gelene kadar pano soluk görünür.
Sitede verilen yeni sipariş, teklif ya da açılan üyelik sayfa yenilenince
sayılara eklenir. Dönem seçimi yine bu tarayıcıda hatırlanır. İki modda da
aynı ekran ve sekmeler vardır (K-110).

---

## 4. Siparişler

Üyelerin sitede verdiği online siparişler. Siparişin kuralları (durumlar,
kod, havale süresi) için bkz. [IS-KURALLARI.md](IS-KURALLARI.md).

### Liste

Adres: `/yonetim/siparisler`. Açıklama: "Üyelerin sitede verdiği online
siparişler. Havale ödemesini onaylamak, kargo takip numarası girmek için
siparişi açın."

- **Sekmeler** (sayılı): Tümü / Ödeme Bekleniyor / Hazırlanıyor / Kargoda /
  Teslim Edildi / İptal. Sayılar aramadan bağımsızdır.
- **Arama:** Sipariş no, müşteri adı, e-posta, fatura firma adı.
- En yeni sipariş üstte; sayfa başına 50 (bkz. [Uzun listeler](#2-ortak-davranışlar)).
- **Tablo:** Kod, tarih, müşteri, ürünler (adet × ad), tutar, ödeme ("Kart",
  "Kart · N taksit" ya da "Havale/EFT"), durum rozeti.
- Satıra tıklayınca sipariş detayı açılır.
- Boşsa "Henüz sipariş yok." / "Bu filtreye uyan sipariş yok."
- Panelde sipariş oluşturulmaz ve silinmez.

### Sipariş detayı

Adres: `/yonetim/siparisler/<id>`. Başlıkta sipariş kodu, tarih-saat ve
müşteri adı; **← Tüm siparişler** bağlantısı. Bulunamazsa "Sipariş
bulunamadı."

**İşlem kartı** (siparişin durumuna göre):

| Durum | Ekranda | Düğme | Sonuç |
|---|---|---|---|
| Ödeme Bekleniyor | "Havale/EFT bekleniyor. Son ödeme tarihi: <tarih>. Açıklamada <kod> yazan ödeme hesaba geçince onaylayın." | **Ödeme Alındı** | Hazırlanıyor |
| Hazırlanıyor | "Sipariş kargoya verildiğinde firmayı ve takip numarasını girin; müşteri hesabında görür." Kargo firması + Takip numarası | **Kargoya Ver** | Kargoda |
| Kargoda | "Takip numarasında hata varsa düzeltip kaydedebilirsiniz." Kargo firması + Takip numarası | **Kaydet** ve **Teslim Edildi** | Kaydet: bilgi düzelir; Teslim Edildi: Teslim Edildi |
| Teslim Edildi / İptal | "Bu sipariş teslim edildi/iptal edildi; başka işlem yok." | — | — |

- **Ödeme Alındı:** Havale süresi son ödeme **gününün sonunda** (23:59) dolar.
  Süre dolmuşsa sipariş onaylanmaz; "Ödeme süresi doldu" notuyla iptal edilir.
- **Kupon:** İptal edilen siparişte (süresi dolan havale dahil) kuponun
  kullanımı geri sayılır; müşteri kuponu yeniden kullanabilir.
- **Kargo firması** listesi [Mağaza Ayarları](#6-mağaza-ayarları)'ndan
  gelir. Sonradan listeden çıkarılmış ama siparişte kayıtlı firma "<firma>
  (listede yok)" diye görünür.
- **Takip bağlantısı:** Siparişin kargo firmasına Mağaza Ayarları'nda takip
  adresi girildiyse İşlem kutusunun üstünde "<firma> takip sayfasını aç ↗"
  bağlantısı çıkar (yeni sekmede; KARARLAR K-105). Takip adresi yoksa ya
  da firma listeden çıkarıldıysa bağlantı yoktur.
- Kargo firması ve takip numarası zorunludur: "Kargo firması ve takip
  numarası zorunludur."
- Takip numarası düzeltilince ilk kargoya verilme tarihi değişmez.
- **Siparişi İptal Et:** Teslim edilmemiş ve iptal edilmemiş her siparişte
  vardır.
  - "İptal nedeni (müşteri görür)" alanı açılır; boş bırakılabilir.
  - Ödemesi alınmış siparişte uyarı: "Ödeme alınmış bir sipariş. İadeyi
    ödeme kuruluşu / banka üzerinden ayrıca yapmanız gerekir."
  - **İptal Et** / **Vazgeç**.

**Ürünler:**

- Ürün adı; altında ürün kodu ve seçenek ("ZW30100000024-5M · Torç
  Uzunluğu: 5 m").
- Adet, Birim (KDV dahil), Tutar. Kuponlu siparişte tutarın altında
  "Kupon payı −<tutar>" (kuruşuyla): kupon indiriminin o satıra düşen payı. İade edilen
  ürün için müşteriye ödenecek tutar bu pay düşülerek bulunur.
- Ara toplam, Kupon (<KOD>, tıklayınca kupon açılır; varsa), İçindeki KDV
  (kupondan sonraki tutarın KDV'si), Kargo (0 ise "Ücretsiz"), Vade farkı
  (varsa), **Toplam**.
- Bütün bilgiler sipariş anındaki kopyadır; ürün sonradan değişse ya da
  silinse de sipariş değişmez.

**Adresler:**

- **Teslimat Adresi:** Ad soyad, telefon, adres, ilçe / il.
- **Fatura Bilgileri:** Kurumsalda firma, vergi dairesi ve VKN; bireyselde
  ad soyad ve TC kimlik no; altında fatura adresi.

**Sağ sütun:**

- **Durum:** Rozet ve geçmiş (her adımın durumu, tarih-saati, varsa notu).
- **Müşteri:** Ad, e-posta, telefon, **Üyeler sayfası →**.
- **Ödeme:**
  - Yöntem: "Kredi / banka kartı" ya da "Havale / EFT".
  - Kartta: Kart (marka •••• son 4 hane), Program, POS, Taksit ("Tek çekim"
    ya da "N taksit").
  - Kartta **Banka komisyonu (tahmini):** Sipariş anındaki firma taksit oranı
    × toplam. **Net tahsilat (tahmini):** toplam − komisyon. Kesin tutar
    banka ekstresindedir.
  - Havalede Son ödeme tarihi.
  - Ödendi (tarih-saat ya da —), Sözleşme onayı (tarih-saat).
- **Müşteri Notu:** Müşteri ödeme sayfasında not yazdıysa.
- **İç Not:** "Yalnızca panelde görünür"; **Notu Kaydet** → "Kaydedildi".

**Not (iki modda da):** Ödeme kuruluşu bağlanana kadar kartla ödeme
temsilidir; para çekilmez (KARARLAR K-97).

### İade Talepleri (`/yonetim/iade-talepleri`)

Üyelerin (bireysel ve kurumsal) Hesabım › Siparişlerim'den açtığı iade (cayma) talepleri
(kurallar: [IS-KURALLARI.md](IS-KURALLARI.md#7-sipariş-durumları)).

- **Başlık altı:** "<n> talep · <n> yeni".
- **Tablo:** Talep (numara, tarih), Sipariş (numara; tıklayınca sipariş
  detayı açılır), Müşteri (ad, e-posta), Ürünler (toplam adet), Neden,
  Durum. En yeni talep üstte; sayfa başına 50. Boşsa "Henüz iade talebi yok."
- **Satıra tıklayınca:** İade edilecek ürünler (adet × ad — seçenek, kod),
  müşterinin açıklaması, e-posta ve telefon.
  - Uyarı: "Para iadesi panelden yapılmaz. Onaylanan talepte iadeyi banka ya
    da ödeme kuruluşu üzerinden ayrıca yapın."
  - Durum (Yeni, İnceleniyor, Onaylandı, Reddedildi) ve iç not; **Kaydet** →
    "Kaydedildi". Müşteri durumu sipariş detayında görür.
  - Reddedilmiş talep, siparişin diğer talepleriyle birlikte sipariş
    adedini aşıyorsa yeniden açılmaz: "Bu talep yeniden açılamaz: siparişin
    diğer iade talepleriyle birlikte iade adedi sipariş adedini aşıyor."
- Talep silinmez.

### Kuponlar (`/yonetim/kuponlar`)

Müşterinin sepette yazdığı indirim kodları (kurallar:
[IS-KURALLARI.md](IS-KURALLARI.md#21-kuponlar), KARARLAR K-85).

**Liste:**

- Başlıkta "<n> kupon listeleniyor" ve **Yeni Kupon**.
- **Arama** (kod ya da ad) ve **durum süzgeci**: Tüm durumlar / Geçerli /
  Planlandı / Süresi doldu / Sınır doldu / Pasif.
- **Tablo:** Kupon (kod ve ad), İndirim ("%5" ya da "25.000 ₺"; altında
  "Bütün ürünler", "<n> kategori", "<n> ürün", "en az <tutar>",
  "kişiye özel (<n> e-posta)"),
  Geçerlilik ("Süresiz" ya da "<başlangıç> → <bitiş>"), Kullanım (geçerli
  kullanım / toplam sınır; altında "kişi başı <n>"), Durum rozeti.
  En yeni kupon üstte. Boşsa "Kayıt bulunamadı."
- **Durum:**
  - Pasif: kupon pasife alınmış.
  - Süresi doldu: bitiş geçmiş.
  - Planlandı: başlangıç gelmemiş.
  - Sınır doldu: toplam kullanım sınırına ulaşılmış.
  - Geçerli: diğer durumların hiçbiri değil.
- **İşlemler:** Aktif yap / Pasife al (göz simgesi), Düzenle, Sil.
  - Hiç kullanılmamış kupon "<KOD> kuponu silinsin mi? Bu işlem geri
    alınamaz." onayıyla silinir.
  - Siparişte kullanılmış kupon silinemez (simge soluk; "Siparişlerde
    kullanılan kupon silinemez; pasife alabilirsiniz.").

**Yeni kupon ve düzenleme** (`/yonetim/kuponlar/yeni`,
`/yonetim/kuponlar/<id>`; düzenlemede başlıkta kod, durum ve kullanım
sayısı, **← Tüm kuponlar**):

- **Temel Bilgiler:**
  - Kupon Kodu (zorunlu): 3–30 karakter; harf (Türkçe karakter olmadan),
    rakam ve tire. Yazarken büyük harfe çevrilir; müşteri küçük harfle de
    yazabilir.
  - Ad / Not: yalnızca panelde görünür.
  - İndirim Türü: Yüzde (%) ya da Sabit tutar (₺, KDV dahil).
  - İndirim Oranı (%) ya da İndirim Tutarı (₺) (zorunlu, tam sayı).
  - En Az Sepet Tutarı (₺): ürünlerin KDV dahil toplamı; boşsa sınır yok.
  - Başlangıç ve Bitiş (tarih-saat, Türkiye saatiyle): boşsa hemen geçerli / süresiz.
  - Toplam Kullanım Sınırı ve Kişi Başı Kullanım Sınırı: boşsa sınırsız.
  - Aktif (pasif kupon sepette kabul edilmez).
- **Kapsam:** Bütün ürünler ya da Yalnızca seçilen ürün ve kategoriler.
  - Seçimde arama kutusu, Kategoriler ("Grup › Kategori") ve Ürünler (ad ve
    kod) listeleri vardır; seçilenler üstte etiket olarak görünür, × ile
    çıkarılır.
  - Kategori seçilince kategorideki bütün ürünler (sonradan eklenenler
    dahil) kupona girer.
  - Silinen ürün ya da kategori kupondan da çıkar.
- **Kimler Kullanabilir** (sekmede kişiye özel kuponun e-posta sayısı):
  Herkes ya da Yalnızca belirli kişiler (kişiye özel, KARARLAR K-86).
  - Kişiye özelde e-posta yazılıp **Ekle**'ye (ya da Enter'a) basılır;
    yazarken üyelerin e-postaları önerilir. Geçersiz adreste "Geçerli bir
    e-posta adresi yazın."
  - Listede her e-postanın yanında üyeyse adı ("<Ad Soyad> · üye"), değilse
    "henüz üye değil" yazar; × ile çıkarılır.
  - Kuponu yalnızca bu e-postalarla giriş yapan üyeler kullanır; kişi henüz
    üye değilse aynı e-postayla üye olunca kullanır. Kod kişiye satış
    ekibince iletilir (site e-posta göndermez).
- **Kullanımlar** (yalnızca düzenlemede): Sipariş (tıklayınca sipariş
  detayı), Üye, İndirim, Tarih, Durum ("Kullanıldı" ya da "İptal edildi ·
  sayılmıyor"). Boşsa "Bu kupon henüz kullanılmadı."
- **Kuponu Oluştur** / **Değişiklikleri Kaydet** → "Kupon kaydedildi."
  Yeni kupon kaydedilince düzenleme sayfası açılır.
- **Hata mesajları:**
  - "Kupon kodu 3–30 karakter olmalıdır; yalnızca Türkçe karakter içermeyen
    harf, rakam ve tire kullanılabilir."
  - "İndirim oranı %1 ile %100 arasında tam sayı olmalıdır." / "İndirim
    tutarı en az 1 ₺ ve tam sayı olmalıdır."
  - "En az sepet tutarı 0 ya da daha büyük olmalıdır."
  - "Bitiş, başlangıçtan sonra olmalıdır."
  - "Kullanım sınırları en az 1 ve tam sayı olmalıdır (sınırsız için boş
    bırakın)."
  - "Kupon belirli ürünler içinse en az bir ürün ya da kategori
    seçilmelidir." (Kapsam sekmesi açılır)
  - "Kişiye özel kupon için en az bir e-posta adresi eklenmelidir." /
    "Geçersiz e-posta adresi: <adres>" (Kimler Kullanabilir sekmesi açılır)
  - ""<KOD>" kodu başka bir kuponda kullanılıyor."

### Veritabanı modunda Satış ekranları

Veritabanı modunda (`DATA_SOURCE=database`) Siparişler, İade Talepleri ve
Kuponlar ekranları veritabanıyla çalışır (KARARLAR K-99). Ekranlar ve
kurallar demo moduyla aynıdır; farklar:

- Ekran her açılışta ve her kayıttan sonra veriyi sunucudan okur: sitede
  verilen siparişler ve açılan iade talepleri, müşterinin kullandığı
  kuponlar burada görünür. Siparişler ve İade Talepleri'nde yalnızca
  açılan sayfanın kayıtları okunur; arama ve durum süzgeci sunucuda
  yapılır. Siparişler açılırken ödeme süresi dolan havale
  siparişleri iptal edilir ve kupon hakları geri verilir.
- Ödeme Alındı, Kargoya Ver, takip numarası düzeltme, Teslim Edildi,
  iptal, iç not, iade talebinin durumu ve notu, kupon oluşturma,
  düzenleme, aktif/pasif ve silme sunucuya yazılır. İstek sürerken düğme
  kapanır.
- **Aynı kaydı iki kişi düzenlerse:** Kayıt, ekran açıldıktan sonra
  değişmişse (başka yönetici, müşteri ya da sistem değiştirdiyse)
  kaydedilmez: "Bu kayıt siz açtıktan sonra değişti; sayfayı yenileyin."
  Sayfa yenilenince güncel hali gelir. Yöneticinin kendi kaydı uyarı vermez
  (ör. siparişi kargoya verip hemen ardından iç not kaydetmek).
- **SAP Aktarımı kutusu** (sipariş detayında, sağ sütunda Ödeme'nin
  altında; KARARLAR K-108): Ödemesi kesinleşen sipariş SAP'a aktarım
  sırasına girer (kartla verilen sipariş hemen, havale siparişi **Ödeme
  Alındı** denince); zamanlanmış iş birkaç dakikada bir gönderir. Ödeme
  bekleyen siparişte ve bu özellikten önce ödenmiş siparişlerde kutu
  yoktur.
  - **Durum:** "Sırada", "Aktarıldı", "Aktarılamadı" ya da "Aktarılmadı".
  - Aktarıldıysa **SAP belge no** ve **Aktarıldığı an**. SAP bağlanana
    kadar sipariş deneme dosyasına yazılır; belge no "DENEME-<sipariş
    no>" olur.
  - Sıradaysa **Sıradaki deneme** anı; denendiyse **Deneme** sayısı ve son
    hata (kırmızı). Gönderilemeyen sipariş 5, 10, 20, 40… dakika arayla
    (en fazla 6 saat) yeniden denenir; 8 denemede de olmazsa ya da SAP
    hatanın geçici olmadığını söylerse "Aktarılamadı" olur.
  - "Aktarılamadı" siparişte **Yeniden sıraya al** düğmesi: sorun
    giderildikten sonra (ör. SAP'ta cari açıldı) basılır; sipariş bir
    sonraki çalışmada hemen gönderilir, deneme sayısı sıfırdan başlar.
    Değişiklik kaydına yazılır. Başka yönetici önce bastıysa: "Bu
    siparişin SAP aktarımı başarısız durumda değil; sayfayı yenileyin."
  - Gönderilmeden iptal edilen sipariş aktarılmaz: "Aktarılmadı" ve
    "Sipariş gönderilmeden iptal edildi; aktarılmadı." SAP'a aktarılmış
    siparişin iptali SAP'ta ayrıca yapılır.
- Diğer hata mesajları:
  - "Panel oturumunuz kapanmış. Lütfen yeniden giriş yapın." (oturum
    bitmiş; işlem yapılmaz)
  - "Bu işlem siparişin şimdiki durumunda yapılamaz; sayfayı yenileyin."
  - "Kargo firması listede yok. Mağaza ayarlarındaki firmalardan birini
    seçin."
  - "Seçilen ürün ya da kategorilerden bazıları artık yok; sayfayı
    yenileyip yeniden seçin." (kupon; Kapsam sekmesi açılır)
  - "İşlem yapılamadı. Bağlantınızı kontrol edip tekrar deneyin."
- Her değişiklik işlem kaydına (`audit_log`) yazılır: kim, ne zaman, hangi
  kayıt, hangi alan eskiden neydi, yeni ne oldu. Sipariş geçmişindeki her
  adımda işlemi yapan yönetici de saklanır. Kayıt Ayarlar › İşlem
  Kaydı'nda görünür ([24](#24-görünüm) › İşlem Kaydı).
- Kupon formunun kapsam seçimindeki ürün ve kategoriler sitenin
  katalogundan, kişiye özel kuponun e-posta önerileri veritabanındaki
  üyelerden gelir.

---

## 5. Teklifler

Adres: `/yonetim/teklifler`. Açıklama: "<N> teklif talebi".

Sitedeki Teklif Al formundan gelen talepler. Panelde fiyat girilmez; teklif
satış ekibi tarafından hazırlanıp e-postayla gönderilir. Bayilerin teklifleri
burada değildir (ileride ayrı B2B uygulamasında).

- **Durum süzgeci:** Tüm durumlar / Yeni / İnceleniyor / Teklif Gönderildi /
  Kazanıldı / Kapandı. Açıklamadaki sayı süzgece uyan tekliflerdir.
- En yeni teklif önce; sayfa başına 50 (bkz. [Uzun listeler](#2-ortak-davranışlar)).
- **CSV İndir** (`zenweld-teklifler.csv`; süzgece uyan tekliflerin tamamı): kod, firma (yoksa yetkili),
  yetkili, e-posta, telefon, şehir, ödeme tercihi, vade, ürünler ("2x Ad
  (seçenek) | …"), durum, tarih.
- **Satır:** Kod, durum rozeti, ödeme tercihi rozeti (Vadeli / Çek /
  Havale/EFT / Görüşülecek), firma ya da yetkili, tarih-saat. Tıklayınca
  açılır; aynı anda tek satır açık kalır.

**Açık satır:**

- **Firma Bilgileri:** Yetkili, E-posta, Telefon, Vergi No (yoksa —), Şehir,
  Vade (vadeli ise "N gün").
- **Ürünler:** "adet × ad — seçenek (kod)". Teklif anındaki kopyadır.
- **Müşteri Notu** (varsa).
- **Durum:** Seçilince hemen kaydedilir. Müşteri durumu Hesabım ›
  Tekliflerim'de görür.
- **Atanan Satış Temsilcisi:** Serbest metin ("Örn. Satış – Mehmet B.");
  alandan çıkınca kaydedilir.
- **İç Not:** Alandan çıkınca kaydedilir.
- **E-posta Gönder:** E-posta programını açar; konu "Zenweld Teklif <kod>".
- **Sil:** "<kod> silinsin mi?". Silinen teklifin numarası yeniden
  kullanılmaz.

Veritabanı modunda bu ekran veritabanıyla çalışır: [Veritabanı modunda Talepler ekranları](#veritabanı-modunda-talepler-ekranları).

---

## 6. Mağaza Ayarları

Adres: `/yonetim/magaza`. Açıklama: "Online satışta kargo ücreti, taksit
seçenekleri, havale/EFT hesapları ve şirketin iletişim bilgileri."

İki sekme: **Kargo ve Ödeme** ve **Şirket ve İletişim** (K-105). Sekme
değişince kaydedilmemiş değişiklik kaybolmaz. E-postaların gönderici ve alıcı
adresleri Müşteriler ve Servis › **E-posta** › Adresler'dedir
([25](#e-posta-yonetime-posta); K-116).

**Kaydetme:**

- Her sekme kendi **Kaydet** düğmesiyle (sekmenin üstünde) saklanır.
- "Kaydedilmemiş değişiklikler var. Saklamak için Kaydet'e basın." /
  "Mağaza ayarları kaydedildi." / "Şirket ve iletişim bilgileri
  kaydedildi."
- Ayarlar başka bir sekmede kaydedilirse ekran yenilenir; bu ekranda
  kaydedilmemiş değişiklik varsa korunur.
- Kaydederken metinler kırpılır, IBAN büyük harfe çevrilir; aynı kargo
  firması iki kez yazıldıysa (büyük/küçük harf fark etmez) bir kez alınır.
  Ekran kaydedilen hale geçer.

### Kargo ve Ödeme

**Kargo:**

- **Ücretsiz kargo sınırı (₺, KDV dahil):** Sepet bu tutar ve üzerindeyse
  kargo ücretsiz. Örnek değer 5.000 ₺.
- **Kargo ücreti (₺, KDV dahil):** Sınırın altındaki siparişlerde. Örnek değer
  250 ₺.
- Bu iki değer arama motorlarına giden ürün bilgisindeki kargo ücretinde de
  kullanılır (ürünün KDV dahil fiyatı sınırı geçiyorsa 0;
  [IS-KURALLARI.md](IS-KURALLARI.md) › 13).

**Kargo Firmaları** (ayrı kutu):

- Açıklama: "Sipariş kargoya verilirken firma bu listeden seçilir. Takip
  adresinde {takip} yerine takip numarası yazılır (ör.
  https://kargo.example/sorgula?no={takip}); müşteri sipariş detayında
  "Kargoyu takip et" bağlantısını görür. Adres boşsa bağlantı gösterilmez;
  adresi kargo firmasından öğrenin."
- Her satır: **Firma** (ad), **Takip adresi**, yukarı/aşağı okları, sil.
  **Firma Ekle** boş satır ekler. Sıra, sipariş kargoya verilirken
  listedeki sıradır.
- Adı boş satır kaydedilmez. En az bir firma zorunlu: "En az bir kargo
  firması girin."
- Takip adresi boş bırakılabilir; doluysa `https://` ile başlamalı,
  `{takip}` içermeli ve boşluk içermemeli: "<firma>: takip adresi https://
  ile başlamalı, {takip} içermeli ve boşluk içermemeli."
- Örnek veride takip adresleri boştur; her firmanın takip sayfasının adresi
  firmadan öğrenilip girilir. Kargo firmasının API'si (etiket, durum,
  teslim bilgisi) ileride bağlanabilir ([YAPILACAKLAR.md](YAPILACAKLAR.md)
  › Online satış 8).

**Kartla Taksit:**

- Açıklama: "Her bankanın kendi taksit seçenekleri ve komisyonu vardır.
  Ödeme sayfasında kart, programı eşleşen bankanın taksitleriyle çekilir;
  eşleşmeyen kartlar varsayılan POS'tan tek çekim ödenir."
- **Taksit için en düşük sipariş tutarı (₺).** Örnek değer 1.000 ₺.
- Eşleşme için listede **ilk aktif** POS kullanılır; varsayılan POS örnek
  veride iyzico'dur.
- **POS tablosu:**
  - Sütunlar: Düzenle · Aktif (kutu) · Banka (kısa etiket) · Banka adı ·
    Mağaza no · POS adı · Firma taksit oranları (**Göster**) · Taksit
    oranları (**Göster**).
  - Banka adının altında "Program: <program>" ya da "Kart programı yok".
  - Varsayılan POS'ta "Varsayılan · diğer kartlar tek çekim".
  - Aynı programda listede daha üstte aktif bir POS varsa: "Kullanılmıyor:
    aynı programda üstte aktif POS var".
  - Pasif POS soluk görünür.
- Aktif varsayılan POS yoksa uyarı: "Aktif varsayılan POS yok: kart programı
  eşleşmeyen kartlarla ödeme alınamaz. Bir POS'u düzenleyip "Diğer kartlar
  için varsayılan" işaretleyin."
- **POS Ekle / POS'u Düzenle penceresi:**
  - **Banka (etiket)** (zorunlu): "Listede logo yerine görünen kısa ad".
  - **Banka adı** (zorunlu).
  - **Kart programı:** "Yok (yalnızca tek çekim)", Bonus, World, Maximum,
    Axess, CardFinans, Paraf, Advantage, BankkartCombo. "Bu programdaki
    kartlar bu POS'un taksitleriyle çekilir".
  - **Mağaza no:** "Bankanın verdiği üye işyeri numarası".
  - **POS adı.**
  - **Aktif.**
  - **"Diğer kartlar için varsayılan: kart programı eşleşmeyen kartlar bu
    POS'tan tek çekim ödenir".** Varsayılan tektir; işaretlenince diğer
    POS'lardan kalkar.
  - Düğmeler: **Uygula**, **Vazgeç**, **Sil** (onaylı).
  - Hata: "Banka etiketi ve banka adı zorunludur."
  - "Değişiklikler sayfanın üstündeki Kaydet ile saklanır."
- **Taksit Oranları penceresi** (müşteriye sunulan):
  - Satırlar: 2, 3, 6, 9, 12 taksit. Her satırda **Sunulsun** ve **Vade
    farkı (%)**.
  - "Vade farkı %0 ise müşteri peşin fiyatına taksit yapar, banka
    komisyonunu Zenweld öder."
  - POS'un kart programı yoksa: "Bu POS'un kart programı yok; yalnızca tek
    çekim yapılır, taksitler kullanılmaz."
- **Firma Taksit Oranları penceresi** (bankanın komisyonu):
  - Satırlar: Tek çekim, 2, 3, 6, 9, 12 taksit; **Komisyon (%)**.
  - "Bankanın bu POS'tan yapılan çekimlerde Zenweld'den kestiği komisyon.
    Müşteriye gösterilmez; panelde sipariş detayında tahmini komisyon ve net
    tahsilat olarak görünür."
  - Boş bırakılan satır kaydedilmez.
- Oranlarda virgül kullanılabilir. Hata: "Oranlar 0 veya daha büyük bir
  sayı olmalı."
- POS'un API anahtarı ve şifresi panelde **yoktur**; yalnızca sunucuda
  saklanır (bkz. [SUNUCU.md](SUNUCU.md) › 2).

**Havale / EFT:**

- "Bu hesaplar ödeme sayfasında ve müşterinin sipariş detayında gösterilir."
- **Ödeme süresi (gün):** En az 1, tam gün; örnek değer 3. "Dolunca sipariş
  iptal edilir." Süre son günün 23:59'unda dolar.
- **Hesaplar:** Banka, Alıcı, IBAN (büyük harfe çevrilir), sil.
- **Hesap Ekle:** Alıcı adı ilk hesaptan kopyalanır.
- Hata: "Her banka hesabında banka adı ve IBAN zorunludur."

**Önemli:** Kargo ücreti, banka POS'ları (mağaza no, oranlar) ve IBAN'lar
örnek veridir; canlıya çıkmadan gerçek değerler girilmelidir.

### Şirket ve İletişim

Şirketin unvanı, MERSİS numarası ve iletişim bilgileri (KARARLAR K-105).
Sitede alt bilgide, İletişim sayfasında, sözleşmelerdeki (Ön
Bilgilendirme Formu, Mesafeli Satış Sözleşmesi) Satıcı bölümünde ve arama
motorlarına verilen kuruluş bilgisinde kullanılır.

- **Şirket** kutusu:
  - **Ticari unvan** (zorunlu).
  - **MERSİS no:** "16 rakam. Boş bırakılırsa sözleşmelerde [—] yazar."
    Boşluklar kaydederken atılır. Örnek veride boştur.
  - **Telefon** (zorunlu): "Alt bilgide ve sözleşmelerde".
  - **E-posta** (zorunlu, geçerli adres): "Sitede görünen adres". Küçük
    harfe çevrilir.
  - "Sitenin gönderdiği e-postaların gönderici ve alıcı adresleri
    Müşteriler ve Servis › E-posta › Adresler'dedir."
- **Sosyal Medya** kutusu: Instagram, YouTube, LinkedIn, TikTok adresleri.
  "Alt bilgide simge olarak görünür. Boş bırakılan gösterilmez." Doluysa
  `https://` ile başlamalı. Adresler arama motorlarına verilen kuruluş
  bilgisine de (`sameAs`) girer (KARARLAR K-123).
- **Ofisler** kutusu: "İletişim sayfasında harita ve yol tarifiyle görünür.
  İlk ofis merkezdir: adresi alt bilgide ve sözleşmelerde yazar."
  - Her ofiste **Şehir** (ilkinde "Şehir (merkez)"), **Adres** ("Her
    satıra bir satır"), **Telefonlar** ("Her satıra bir numara"),
    yukarı/aşağı okları ve sil. **Ofis Ekle**.
  - İletişim sayfasında merkezin kartında ticari unvan, diğerlerinde
    "Zenweld <şehir>" yazar.
- Hatalar:
  - "Ticari unvan zorunludur." / "Telefon zorunludur." / "Geçerli bir
    e-posta adresi girin."
  - "MERSİS numarası 16 rakamdan oluşur (boş bırakılabilir)."
  - "En az bir ofis girin; her ofiste şehir ve adres zorunludur."
  - "Sosyal medya adresleri https:// ile başlamalı (boş bırakılabilir)."
- Boş adres ve telefon satırları kaydedilmez. Ekran kaydedilen hale geçer.

### Veritabanı modunda Mağaza Ayarları

Veritabanı modunda iki sekme de veritabanıyla çalışır (KARARLAR K-99,
K-105). Her açılışta ve her kayıttan sonra sunucudan okunur; her
değişiklik işlem kaydına yazılır. Farklar:

- **Kargo ve Ödeme** tek kayıt gibi kaydedilir: ekran açıldıktan sonra
  başka bir yönetici kaydettiyse kaydedilmez ("Bu kayıt siz açtıktan sonra
  değişti; sayfayı yenileyin."). Kayıt sitede (sepet, ödeme) hemen
  geçerli olur.
- Kurallar sunucuda da denetlenir; ek olarak birden fazla varsayılan POS
  kaydedilmez: "Yalnızca bir POS varsayılan olabilir."
- Listeden çıkarılan POS ve kargo firması silinir; eski siparişler POS'un
  ve kargo firmasının adını kendi kopyalarında tutar. Listede kalan kargo
  firmasının kimliği korunur (gönderiler ona bağlı kalır); takip adresi
  ekrandaki gibi kaydedilir.
- **Şirket ve İletişim** tek kayıttır: ekran açıldıktan sonra başka bir
  yönetici kaydettiyse kaydedilmez. Kayıt sitede (alt bilgi, İletişim,
  sözleşmeler) hemen görünür. Kayıt hiç yapılmadıysa başlangıç değerleri
  gösterilir.

---

## 7. Ürünler

### Liste

Adres: `/yonetim/urunler`. Açıklama: "<N> ürün listeleniyor".

- **Yeni Ürün** düğmesi.
- **Arama:** "Ürün adı veya SKU ara…".
- **Bölüm süzgeci:** Tüm bölümler / Ekipmanlar / Güvenlik / Aksesuarlar /
  Dolgu Metalleri.
- **Sıralama:** Sitedeki gibi; menüdeki kategori sırası, kategori içinde
  Sıra numarası.
- Tablonun üstünde: "Depo stoğu SAP'tan okunur, panelden değiştirilmez ·
  son okuma: <tarih saat>."
- **Tablo:**
  - Ürün: kapak görseli, ad, ürün kodu.
  - Kategori, Sıra (yoksa —).
  - Fiyat: KDV dahil normal fiyat; kampanya geçerliyse kampanya fiyatı ve
    üstü çizili normal fiyat. Altta "<KDV hariç> + KDV".
  - Depo Stoğu: Zenweld deposundaki kullanılabilir stok ("<N> adet";
    seçenekli üründe bütün seçeneklerin toplamı, aynı SAP kalemini paylaşan
    seçenekler bir kez sayılır). Seçenekli üründe bazı SAP kalemleri
    stoksuzsa altında "<x>/<y> SAP kalemi stoksuz" yazar. Hiç yoksa
    "Stokta yok" rozeti. Stok SAP'tan gelir, panelden değiştirilemez
    ([IS-KURALLARI.md › Zenweld depo stoğu](IS-KURALLARI.md#20-zenweld-depo-stoğu)).
  - Durum: kampanya rozeti, yayında değilse "Yayında değil".
  - İşlem: göz (**Yayından kaldır** / **Yayına al**, anında), kalem
    (**Düzenle**), çöp (**Sil**).
- **Kampanya rozeti:**
  - "Planlandı %X · <tarih> başlar"
  - "Kampanya %X · <tarih>'e kadar" ya da "Kampanya %X · süresiz"
    (%25 ve üzeri "Flaş Kampanya")
  - "Kampanya bitti (%X)"
- **Sil:** ""<ad>" silinsin mi? Bu işlem geri alınamaz."
  - Ürünün bayi ve satıcı stok satırları ile kod eşleştirmeleri de silinir.
  - Ürünün linki boşa çıkar; başka bir ürün bu linki alabilir.
  - Belgelerdeki ürün bağlantısı kalkar; belge kalır.
  - Sipariş ve teklifler kendi kopyalarını korur.

### Ürün formu

- **Yeni:** `/yonetim/urunler/yeni`. "Kataloğa yeni bir ürün ekleyin.
  Kaydettikten sonra stok matrisinden satıcı stoklarını
  işaretleyebilirsiniz."
- **Düzenleme:** `/yonetim/urunler/<id>`. Başlıkta ad, "SKU: <kod>" ve
  **Ürün sayfasını gör ↗**. Bulunamazsa "Ürün bulunamadı."
- **Sekmeler** (sayı rozetli): Temel Bilgiler · Açıklamalar · Görseller ·
  Teknik Özellikler · Kutu İçeriği · Seçenekler · Filtreler · SEO.
- **Yeni ürünün başlangıç değerleri:** Bölüm Ekipmanlar, bölümün ilk
  kategorisi, KDV %20, garanti 24 ay (KARARLAR K-139); Yayında işaretli.
- Kayıt: "Ürün kaydedildi."
- **Yeni ürün ve stok:** Yeni ürün hiçbir bayide ve online satıcıda stokta
  görünmez. Haritada ve online satıcılarda çıkması için bayi/satıcı stok
  dosyalarında yer alması gerekir ([Stok Matrisi](#10-stok-matrisi)). Sitede
  satılabilmesi için ürünün (seçenekli üründe seçilen seçeneğin) SAP
  kaleminde Zenweld depo stoğu olmalıdır. Depo stoğu yoksa ürün sayfasında
  STOKTA YOK yazar ve ürün sepete eklenmez; Teklif Al'a eklenebilir
  ([IS-KURALLARI.md](IS-KURALLARI.md) › 20).

#### Temel Bilgiler

- **Ürün Adı** (zorunlu): "Ürün adı zorunludur." Yeni üründe link addan
  oluşur. Ada "Zenweld" yazılmaz; sayfa başlığına "| ZENWELD"
  kendiliğinden eklenir. Başka markanın ürününde marka adda kalır (ör.
  "Jasic …"). Ad model ve türü içerir (KARARLAR K-71).
- **Ürün Kodu (SKU)** (zorunlu).
- **Model Kodu.**
- **Marka:** Kutuda "Zenweld" ipucu; altında "Boşsa Zenweld; arama
  motorlarına bu marka gider". Başka markanın ürününde (ör. Jasic) yazılır.
- **Garanti (ay):** 0 ya da daha büyük tam sayı; boş bırakılamaz ("Garanti
  süresini (ay) yazın (ör. 24).", "Garanti (ay) 0 ya da daha büyük tam
  sayı olmalı (ör. 24).").
- **Bölüm:** Değişince bölümün ilk kategorisi seçilir.
- **Kategori:** Yalnızca seçili bölümün kategorileri.
- **Sıra:** "Kategori sayfasında kaçıncı görünür (1 en başta). Boşsa
  kategorinin sonuna eklenir."
  - Küçük numara önce gelir; aynı numaralı ürünler ada göre dizilir.
  - Kategori sayfasındaki "Önerilen" sıralama, panel listesinin sırası ve
    kategori kartında görsel yoksa kullanılan ürün buna göre belirlenir.
- **Normal fiyat (KDV hariç, ₺)** (zorunlu): "İndirimsiz fiyat". Kuruşlu
  tutar yazılabilir. Boş kutu 0 sayılmaz: "Normal fiyatı (KDV hariç, ₺)
  yazın."; eksi tutar: "Normal fiyat (KDV hariç) 0 ya da daha büyük bir
  tutar olmalı."
- **KDV (%):** 0–100 ("KDV oranını (%) yazın (ör. 20).", "KDV (%) 0 ile
  100 arasında olmalı."). Sayı alanlarının denetimi iki modda aynı;
  uyarı hangi alanda sorun olduğunu söyler (kod incelemesi 7.7, 4.12).
- **KDV dahil:** Hesaplanır, değiştirilemez; kuruşuyla yazılır (ör.
  "₺1.198,80"; K-180).
- **Kampanya:**
  - "Bu ürüne kampanya / indirim uygula" işaretlenince alanlar açılır
    (başlangıç %10).
  - **İndirim oranı (%)** (zorunlu): "%1–%90. %25 ve üzeri "Flaş İndirim"
    olarak gösterilir."
  - **Başlangıç:** "Boş bırakılırsa hemen başlar". Başlangıç ve bitiş
    Türkiye saatiyle girilir (bilgisayarın saat dilimi önemsiz).
  - **Bitiş:** "Boş bırakılırsa süresiz".
  - Canlı önizleme: Normal fiyat (üstü çizili), Kampanya fiyatı (KDV dahil)
    ve kampanya rozeti.
  - Seçenekli üründe: "Seçenekli ürün: aynı indirim oranı bütün
    kombinasyonlara (ör. 3 m / 5 m) uygulanır."
  - Hatalar: "İndirim oranı %1 ile %90 arasında tam sayı olmalıdır." /
    "Kampanya bitişi, başlangıçtan sonra olmalıdır."
- **Yayında (aktif)**. Teklif Al listesine
  Ekipmanlar'daki yayındaki ürünlerin hepsi kendiliğinden girer; ayrı bir
  işaret yoktur (KARARLAR K-79).
- **Satıştan kalktı.** Altında: "Yayında olmayan ürün "Satıştan kalktı"
  işaretliyse garanti kaydında, servis talebinde ve servis panelindeki
  elden kayıtta yine seçilebilir. Hiç satılmamış taslak işaretlenmez."
  Yayından kaldırılan eski makine için işaretlenir; vitrinde, sepette ve
  aramada yine görünmez (KARARLAR K-169).
- **Kullanım Kılavuzu (PDF bağlantısı).** `https://` ile başlayan adres,
  sitenin kendi sayfası (`/` ile başlar) ya da `#` (örnek ürünlerin yer
  tutucusu; KARARLAR K-73). Başka yazımda (ör. `www.…`) kayıt olmaz: "Kullanım
  kılavuzu bağlantısı https:// ya da / ile başlamalı (boş bırakılabilir)."

#### Açıklamalar

- **Kısa Açıklama**, **Detaylı Açıklama.**
- Detaylı Açıklama sitede düz metin olarak, tek paragrafta görünür; biçimli
  metin işaretleri (`##`, `- `, `**`, boş satır) burada çalışmaz. Ayrıca
  ürün sayfasında Açıklama sekmesi açılmadan sayfanın HTML'inde bulunmaz.
  Düzeltilmesi [YAPILACAKLAR.md](YAPILACAKLAR.md) › SEO › A2'de.
- **Öne Çıkan Özellikler:**
  - **Ekle** ile satır eklenir; oklarla sıralanır, çöple silinir.
  - Boş bırakılan satır kaydedilmez (Teknik Özellikler ve Kutu İçeriği'nde
    de; teknik özellikte adı ya da değeri olan satır kalır).
  - "İlk 3 tanesi menüdeki ürün kartında madde madde görünür." İlk 3 satır
    kırmızı numaralıdır ("Menüde görünür"); diğerleri gri ("Yalnızca ürün
    sayfasında").
  - Boşsa: "Henüz özellik eklenmedi. Özellik yoksa menüdeki kartta kısa
    açıklama gösterilir."

#### Görseller

- "Görsel URL'si girebilir veya dosya yükleyebilirsiniz. Yüklenen dosyalar
  otomatik olarak küçültülüp WebP'ye çevrilir; boyutla uğraşmanıza gerek
  yok. İlk görsel kapak görselidir."
- **URL Ekle**; **Dosya Yükle** (birden çok dosya seçilebilir; seçilen
  sırayla eklenir).
- İlk görselde "Kapak" rozeti. Tutamaç görseli bir öne alır; çöp siler.
- Görselin alt metni ürün adıdır.
- Boşsa: "Henüz görsel eklenmedi. Görsel yoksa Zenweld logolu yer tutucu
  görsel gösterilir."

#### Teknik Özellikler ve Kutu İçeriği

- **Teknik Özellikler:** **Satır Ekle** ile Özellik + Değer satırı; çöp
  siler.
- **Kutu İçeriği:** **Madde Ekle** ile metin satırı; çöp siler.

#### Seçenekler

Bir ürün tek sayfada seçenekleriyle satılabilir (ör. Soğutma: Hava / Su ve
Torç Uzunluğu: 4 m / 8 m). Satılan her kombinasyonun (ör. Su Soğutmalı · 8 m)
kendi ürün kodu ve fiyatı olur. Kurallar:

- Bir üründe en fazla 3 seçenek olur.
- Seçenekler ortak [Seçenek Tanımları](#9-seçenek-tanımları)'ndan gelir;
  ürünün kategorisinde işaretli olanlar listelenir.
- Satılmayan kombinasyonun kaydı (varyantı) olmaz; sitede seçilemez.

**Seçeneği olmayan ürün:**

- "Ürün tek sayfada seçenekleriyle satılır (ör. Soğutma: Hava / Su, Torç
  Uzunluğu: 4 m / 8 m); satılan her kombinasyonun kendi ürün kodu ve fiyatı
  olur."
- **Seçenek** listesi ("Torç Uzunluğu (3 m, 4 m, 5 m, 8 m)") ve **Seçenek
  Ekle**.
- Kategoride işaretli seçenek yoksa: ""<Kategori>" kategorisinde işaretli
  seçenek yok. Seçenekler kategorinin Seçenekler sekmesinden işaretlenir:
  Kategoriyi aç".
- Kategori seçilmemişse: "Önce Temel Bilgiler sekmesinden kategori seçin."

**Seçenekli ürün:**

- Üstte açıklama ("Her seçenekte bu üründe satılan değerleri işaretleyin;
  kombinasyonlar kendiliğinden oluşur …") ve **Tüm Seçenekleri Kaldır**.
  Kombinasyon varsa onay sorulur: "Seçenekler ve tüm kombinasyonlar bu
  üründen kaldırılsın mı?"
- Seçenek tanımlarından biri silinmişse: "Bu ürünün seçenek tanımlarından
  biri bulunamadı (silinmiş olabilir)." ve **Seçenekleri Kaldır**.
- **Her seçenek bir kutudur** ("1. Soğutma", "2. Torç Uzunluğu"; numara
  sitedeki sıradır):
  - Tanımın bütün değerleri düğme olarak çıkar; bu üründe satılanlar
    işaretlenir. Değer işaretlenince yeni kombinasyonlar eklenir; işaret
    kaldırılınca o değeri içeren kombinasyonlar kalkar (kodu girilmiş
    kombinasyon varsa onay sorulur: "Bu değeri içeren kombinasyonlar ve
    kodları kaldırılsın mı?").
  - Yukarı ok seçeneği sitede bir üste taşır (kombinasyonlar ve kodlar
    değişmez).
  - Çöp seçeneği kaldırır. Kombinasyon varsa onay sorulur: "Seçenek
    kaldırılsın mı? Kombinasyonlar birleşir; her birleşenden ilkinin
    bilgileri kalır." Tek seçenek kaldıysa **Tüm Seçenekleri Kaldır** gibi
    davranır.
- **Seçenek ekle** (en fazla 3): Kategoride işaretli, üründe olmayan
  tanımlar listelenir. Yoksa: "Kategoride işaretli başka seçenek yok."
  Yeni seçenekte değer işaretlenene kadar "<Seçenek> için en az bir değer
  işaretleyin; kombinasyonlar ondan sonra oluşur." yazar. İlk değer
  işaretlenince var olan kombinasyonlar bu değerle devam eder (kodları
  korunur); sonraki değerlerin kombinasyonları boş kodla eklenir.
- "Listede olmayan bir değer gerekiyorsa Seçenek Tanımları ekranında ilgili
  tanıma ekleyin."

**Kombinasyonlar (N):**

- Her kombinasyon bir karttır (ör. "Hava Soğutmalı · 4 m"); sıra, seçenek
  ve değer sırasına göredir.
- Kartın çöpü kombinasyonu "satılmıyor" yapar (kodu girilmişse onay
  sorulur). Çıkarılanlar altta **Satılmayan kombinasyonlar:** diye düğme
  olarak durur; tıklayınca geri eklenir.
- Hiç kombinasyon kalmazsa: "Satılan kombinasyon yok. Aşağıdan geri ekleyin
  ya da değer işaretleyin."

**Her kombinasyonun kartı:**

- **Ürün kodu (SKU)** (zorunlu). Kutuda "ör. <ana kod>-…" ipucu.
- **Fiyat farkı (KDV hariç, ₺):** "Ana fiyata eklenir; eksi olabilir".
  Eksiyle başlanabilir; `1.250` ve `1.250,50` gibi yazımlar okunur, boş ya
  da okunamayan değer 0 sayılır.
- **Normal fiyat:** Hesaplanır ("<KDV hariç> + KDV · <KDV dahil>").
- Bir zamanlar ayrı ürün olup bu kombinasyona dönüştürülen kayıtta: "Eski
  ürün linki /urun/<link> bu kombinasyonla açılır." Kombinasyon üründen
  kaldırılırsa bu yönlendirme de kalkar.
- **"Bu kombinasyonda farklı olanlar (isteğe bağlı)"** (doluysa açık gelir):
  - **Fotoğraf:** "Ürünün fotoğrafı" ya da ürünün görsellerinden biri.
    Üründe görsel yoksa: "Önce Görseller sekmesinden ürüne fotoğraf
    ekleyin." Seçilen fotoğraf sonradan üründen silinirse seçim de kalkar.
  - **Teknik özellik farkları:** "Yalnızca bu kombinasyonda farklı olan
    satırlar (ör. Ağırlık); aynı adlı satırın yerine geçer. "<Seçenek>:
    <değer>" satırı kendiliğinden eklenir." **Satır Ekle**.
  - **Kutu içeriği:** "Ürünün kutu içeriği kullanılıyor." ve **Bu
    kombinasyon için ayrı liste** (ürünün listesini kopyalar). Ayrı listede
    **Madde Ekle** ve **Ürünün listesine dön**.
- Boş satır ve maddeler kayıtta atılır.

**Kodların kuralı** (ürün kodu ve kombinasyon kodları tek havuzdadır; bayi
ve satıcı stok dosyaları bu kodlarla eşleşir):

- Kodlar karşılaştırılırken boşluklar atılır, büyük harfe çevrilir.
- Ürün kodu başka bir ürünün ya da başka bir ürünün kombinasyonunun koduyla
  aynı olamaz:
  - "Ürün kodu (<kod>) "<ad>" ürününde kullanılıyor."
  - "Ürün kodu (<kod>) "<ad>" ürününün bir kombinasyonunda kullanılıyor."
- Kombinasyon kodu:
  - Boş olamaz: ""<kombinasyon>" kombinasyonunun ürün kodu zorunludur."
  - Ürünün kendi koduyla aynı olamaz: ""<kombinasyon>" kombinasyonunun kodu
    (<kod>) ürünün kendi koduyla aynı olamaz."
  - Aynı ürünün başka kombinasyonuyla aynı olamaz: "… "<diğer>"
    kombinasyonunda da var."
  - Başka ürün ya da kombinasyon koduyla aynı olamaz (yukarıdaki mesajlar).
- Kombinasyonun fiyatı eksiye düşemez: ""<kombinasyon>" kombinasyonunun
  fiyatı eksiye düşüyor."
- Değeri işaretlenmemiş seçenek varken: ""<Seçenek>" seçeneği için en az bir
  değer işaretleyin."
- Hata olunca form Seçenekler sekmesine geçer.

**Kaydedince:**

- Üründen kaldırılan kombinasyonların bayi/satıcı stok satırları ve kod
  eşleştirmeleri silinir.
- Seçenek eklendiyse ya da kaldırıldıysa ürünün bütün kombinasyonlu stok
  satırları silinir (kombinasyonların kimliği yeniden oluşur). Seçeneklerin
  yalnızca sırası değiştiyse stok kalır.

**Ayrı bir ürünü seçeneğe dönüştürmek** (ör. "X Torcu 4 m" diye ayrı girilmiş
bir ürünü "X Torcu"nun 4 m seçeneği yapmak):

1. Ayrı ürün silinir; kodu boşa çıkar.
2. Ana ürüne değer eklenir ve o kod seçeneğe yazılır.
3. Silinen ürünün eski linkinin seçeneğe yönlenmesi bugün panelden
   kurulamaz (bkz. [Bilinen durumlar](#27-bilinen-durumlar)). Bugün elle
   yapılırsa eski ürünün linki 404 verir, yorumları görünmez olur, bayi ve
   satıcı stokları bir sonraki stok dosyasına kadar boş kalır.

Seçenekli ürünün sitede nasıl göründüğü (fiyat, kod ve fotoğrafın seçime göre
değişmesi, `?secenek=` adresi, sepet ve teklif davranışı, seçime göre bayi ve
online satıcılar, ortak yorumlar):
[WEBSITE-KULLANIM.md › Ürün sayfası](WEBSITE-KULLANIM.md#6-ürün-sayfası).

#### Filtreler

Ürünün, kategorisinin filtrelerindeki değerleri (ör. Model Serisi: Evomig).
Filtreler ve değerleri kategorinin Filtreler sekmesinde tanımlanır
([Kategori formu](#kategori-formu)); kategorinin bütün ürünleri orada tek
tabloda da işaretlenebilir.

- Açıklama: "Kategori sayfasındaki filtrelerde bu ürünün değerleri; bir
  filtrede birden çok değer işaretlenebilir. Seçenekli üründe değerler
  ürünün tamamı içindir. Filtreler ve değerleri <kategori> kategorisinin
  Filtreler sekmesinde düzenlenir." Kategori adı kategori formuna gider.
- Her filtre bir başlık ve altında değer düğmeleridir; tıklanınca işaretlenir
  ya da işaret kalkar. Bir filtrede birden çok değer işaretlenebilir.
- Değeri olmayan filtrede: "Değer yok; kategorinin Filtreler sekmesinden
  eklenir."
- Kategoride filtre yoksa: "Bu ürünün kategorisinde filtre yok. Filtreler
  kategorinin Filtreler sekmesinde tanımlanır (<kategori>)."
- Sekme rozeti değeri işaretli filtre sayısıdır.
- Temel Bilgiler'de kategori değiştirilirse sekme yeni kategorinin
  filtrelerini gösterir; kaydedince eski kategorinin değerleri silinir.

#### SEO

- [Ortak SEO sekmesi](#2-ortak-davranışlar); link `/urun/<link>`.
- Başka ürün aynı linki kullanıyorsa: ""<link>" adresi "<ad>" ürününde
  kullanılıyor."
- Sayfa Başlığı boşsa "Ürün adı | ZENWELD" kullanılır (kategori eklenmez).
- Açıklama boşsa ürünün kısa açıklaması kullanılır.
- Anahtar kelimeler site içi aramada işe yarar; Google bu etiketi sıralamada
  kullanmaz. Görünürlüğü asıl belirleyen başlık, açıklama ve sayfa içeriğidir.

---

## 8. Kategoriler ve gruplar

Katalog dört sabit bölümden oluşur: Ekipmanlar, Güvenlik, Aksesuarlar,
Dolgu Metalleri. Her bölümde gruplar (menüde sol kolon), her grupta
kategoriler vardır. Ürün bir kategoriye bağlıdır.

### Liste

Adres: `/yonetim/kategoriler`. Açıklama: "Ürün bölümlerinin grupları ve
kategorileri, menüdeki sırayla. Oklar menüdeki ve kartlardaki sırayı
değiştirir."

- Her bölüm ayrı kutudadır ve **Grup Ekle** düğmesi vardır (bölüm seçili
  gelir).
- **Tablo:**
  - Sıra: yukarı/aşağı okları (anında kaydedilir; menüde ve kartlarda sıra
    değişir).
  - Ad: grup satırı; altında girintili kategori satırları.
  - Link: `/bolum/grup` ya da `/bolum/grup/kategori`.
  - İçerik: "N kategori" ya da "N ürün".
  - Düzenle, Sil.
- Her grubun altında **+ Kategori Ekle** (grup seçili gelir).
- Bölümde grup yoksa: "Bu bölümde henüz grup yok."
- **Silme:**
  - Ürünü olan kategori silinemez; çöp pasiftir ve ipucunda "Ürünü olan
    kategori silinemez; önce ürünleri başka kategoriye taşıyın." yazar.
  - Kategorisi olan grup silinemez: "İçinde kategori olan grup silinemez;
    önce kategorileri taşıyın."
  - Onay: ""<ad>" silinsin mi? Bu işlem geri alınamaz."
- Bir ürünün kategorisi ürün formunun Temel Bilgiler sekmesinden değişir.

### Kategori formu

- **Yeni:** `/yonetim/kategoriler/yeni?grup=<grup>`. "Kategori, seçtiğiniz
  grubun altında menüye ve grup sayfasına eklenir." Yeni kategori grubunun
  sonuna eklenir.
- **Düzenleme:** `/yonetim/kategoriler/<id>`. Başlıkta ad, link ve
  **Sayfayı gör ↗**. Bulunamazsa "Kategori bulunamadı."
- **Sekmeler:** Temel Bilgiler · Tanıtım Metni · Seçenekler · Filtreler · SEO.
- Kayıt: "Kategori kaydedildi."

**Temel Bilgiler:**

- **Kategori Adı** (zorunlu): "Kategori adı zorunludur."
- **Grup:** Bölümlere göre gruplanmış liste. "Bir grup seçin." Düzenlemede:
  "Grup değişirse kategorinin linki de değişir; eski link yeni linke
  yönlenir."
- **Kısa Açıklama:** "Sayfanın başlığının altında ve grup sayfasındaki
  kartta görünür."
- **Kart Görseli:** **URL Kullan**, **Dosya Yükle**, **Görseli kaldır**.
  "Görsel yoksa kategorideki ilk ürünün fotoğrafı kullanılır."

**Tanıtım Metni:** "Tanıtım metni sayfanın altında "… Hakkında" başlığıyla
görünür; boş bırakılırsa gösterilmez." Biçimli metindir: `## ` ara
başlık sayfada H2 olarak basılır; H3 ve bağlantı yazılamaz
([Biçimli metin alanları](#2-ortak-davranışlar)).

**Seçenekler:**

- "Bu kategorideki ürünlere seçenek eklenirken (ör. 3 m / 5 m) işaretli
  seçenekler listelenir. Seçeneklerin adı ve değerleri Seçenek Tanımları
  ekranında düzenlenir; aynı seçenek birden çok kategoride kullanılabilir."
- Her tanım bir işaret kutusudur: ad, değerleri ("3 m · 4 m · 5 m"), bu
  kategoride kullanılıyorsa "Bu kategoride N üründe kullanılıyor".
- Kullanılan tanımın işareti kaldırılırken onay sorulur: ""<ad>" bu
  kategoride N üründe kullanılıyor. Bu ürünlerin seçenekleri değişmez;
  yalnızca bu kategoride yeni bir ürüne seçenek eklerken listelenmez. İşaret
  kaldırılsın mı?"
- **Yeni Seçenek Tanımı:** Seçenek tanımı penceresini açar. Tanım hemen
  kaydedilir ve işaretli gelir; kategorinin kendisi formun Kaydet'i ile
  kaydedilir. Penceredeki Kaydet, Vazgeç, X ve Enter kategoriyi kaydetmez
  (kod incelemesi 7.1).
- Tanım yoksa: "Henüz seçenek tanımı yok."
- Form açıkken başka yerden silinen tanımlar kayda yazılmaz.

**Filtreler:**

Kategori sayfasındaki filtreler ve kategorinin ürünlerindeki değerleri
(KARARLAR K-76). Filtreler kategoriye özeldir: aynı adlı filtrenin değerleri
kategoriye göre değişebilir. Sekme rozeti filtre sayısıdır. Bütün
değişiklikler formun **Değişiklikleri Kaydet** düğmesiyle yazılır.

- Açıklama: "Kategori sayfasında soldaki filtreler (telefonda Filtreler
  penceresi), bu sırayla. Değeri olmayan filtre sitede görünmez. Hiçbir
  ürüne eşlenmemiş filtre sitede seçilebilir ama sonucu daraltmaz."
- **Her filtre bir kutudur:**
  - Sıra numarası, düzeltilebilen **filtre adı**; yanında "Değer yok; sitede
    görünmez" ya da "N/M üründe işaretli".
  - Yukarı / aşağı oklarıyla sıralanır; sitede bu sırayla görünür.
  - Çöp kutusuyla silinir. Onay: ""<ad>" filtresi silinsin mi?" Ürünlerde
    değeri işaretliyse: "N üründe değeri işaretli; kaydedince bu ürünlerden
    de kalkar."
  - **Değerler:** Seçenek tanımlarındaki gibi sıralı liste ("Yeni değer, ör.
    380 V"; **Ekle** ya da Enter; oklarla sıralama; ad yerinde düzeltilir;
    aynısı varsa ""<değer>" zaten var."). X ile silinir; ürünlerde
    işaretliyse onay: ""<değer>" N üründe işaretli; kaydedince bu ürünlerden
    de kalkar. Silinsin mi?"
  - Filtrenin ve değerin değişmeyen bir kimliği vardır (ilk addan üretilir);
    ad düzeltilince ürünlerdeki değerler ve sayfa adresleri kopmaz.
- **Yeni filtre:** "Yeni filtre adı, ör. Amper" kutusu ve **Filtre Ekle**
  (ya da Enter). Aynı ad varsa: ""<ad>" adında bir filtre zaten var."
- Filtre yoksa: "Bu kategoride filtre yok; kategori sayfasında yalnızca
  sıralama görünür."
- **Ürünlerin Değerleri (N)** tablosu:
  - "Her ürüne filtre değerlerini işaretleyin; bir filtrede birden çok değer
    işaretlenebilir. Boş hücre: değer girilmemiş. Tek ürünün değerleri ürünün
    Filtreler sekmesinden de değiştirilebilir."
  - Satırlarda kategorinin bütün ürünleri (yayında olmayanlar dahil, Sıra
    numarasına göre): ad (ürün formuna gider) ve ürün kodu. Sütunlarda
    değeri olan filtreler; başlıkta "(işaretli ürün/toplam)". Hücrede
    değerlerin işaret kutuları.
  - Değeri girilmemiş hücre açık sarıdır.
  - Ürün yoksa: "Bu kategoride henüz ürün yok." Değeri olan filtre yoksa:
    "Değeri olan filtre yok."
- Kayıt hataları (form Filtreler sekmesine geçer): "Adı boş bir filtre
  var.", ""<ad>" filtresi iki kez yazılmış.", ""<ad>" filtresinde boş değer
  var.", ""<ad>" filtresinde "<değer>" iki kez yazılmış."
- Ad karşılaştırmaları Türkçe büyük/küçük harfe duyarsızdır.

**SEO:**

- [Ortak SEO sekmesi](#2-ortak-davranışlar); link `/bolum/grup/<link>`.
- Kategori linki sitede tekildir: ""<link>" linki "<ad>" kategorisinde
  kullanılıyor."
- Açıklama boşsa kategorinin kısa açıklaması kullanılır.

**Kaydedince:**

- Link ya da grup değiştiyse eski adres yeni adrese yönlenir.
- Kategorinin bütün ürünleri yeni kategori linkine ve bölümüne taşınır;
  ürünler kategoriye bağlı kalır. Ürün adresleri (`/urun/…`) değişmez.
- Kategori silinse ya da ürün başka kategoriye taşınsa da seçenek tanımları
  ve ürünlerin seçenekleri bozulmaz.
- Tablodaki işaretler ürünlere yazılır. Silinen filtre ve değer kategorinin
  ürünlerinden de kalkar.

### Grup formu

- **Yeni:** `/yonetim/kategoriler/grup/yeni?bolum=<bölüm>`. "Grup, menüde
  bölümün altında sol kolona ve bölüm sayfasına eklenir." Yeni grup bölümün
  sonuna eklenir.
- **Düzenleme:** `/yonetim/kategoriler/grup/<id>`. Bulunamazsa "Grup
  bulunamadı."
- **Sekmeler:** Temel Bilgiler · Tanıtım Metni · SEO.
- Kayıt: "Grup kaydedildi."

**Temel Bilgiler:**

- **Grup Adı** (zorunlu): "Grup adı zorunludur."
- **Bölüm:** Yalnızca yeni grupta seçilir; "Kayıtlı grubun bölümü
  değiştirilemez."
- **Kısa Açıklama:** "Grup sayfasının başlığının altında görünür. Boş
  bırakılırsa kategori adlarından oluşturulur (gri yazı)."
- **Kart Görseli:** "Görsel yoksa gruptaki ilk ürünün fotoğrafı kullanılır."

**Tanıtım Metni:** Kategoriyle aynı; ayrıca "Grup sayfasında kategori
kartlarının altında durur."

**SEO:**

- Link `/bolum/<link>`. Grup linki yalnızca kendi bölümünde tekildir:
  ""<link>" linki bu bölümde "<ad>" grubunda kullanılıyor."
- Link değişince ek not: "Gruptaki kategorilerin linkleri de değişir;
  onların eski linkleri de yeni linklere yönlenir."

---

## 9. Seçenek Tanımları

Adres: `/yonetim/secenekler`. Açıklama: "Ürün seçeneklerinin adı ve
değerleri. Hangi kategoride listeleneceği kategorinin Seçenekler sekmesinden
seçilir."

Tanımlar ortaktır: aynı tanım (ör. "Torç Uzunluğu: 3 m, 4 m, 5 m, 8 m") birden
çok kategoride kullanılabilir. Bir değerin adı düzeltilince her yerde
değişir.

- **Yeni Seçenek** düğmesi.
- **Tablo:** Seçenek, Değerler ("3 m · 4 m"), Kategoriler (bağlantılı; yoksa
  —), Ürün (kullanan ürün sayısı; yoksa —), Düzenle, Sil.
- Boşsa: "Henüz seçenek tanımı yok."
- **Sil:**
  - Bir üründe kullanılıyorsa silinmez: ""<ad>" N üründe kullanılıyor; önce
    ürünlerin Seçenekler sekmesinden kaldırın."
  - Kullanılmıyorsa onay: ""<ad>" silinsin mi? N kategoriden de
    kaldırılır." Kategorilerdeki işaret de kalkar.

**Yeni Seçenek / Seçeneği Düzenle penceresi:**

- **Seçenek Adı** (zorunlu): "ör. Soğutma, Torç Uzunluğu".
- **Değerler:**
  - Sıralı listedir; oklarla sıralanır. Sitede de bu sırayla görünür.
  - Değerin adı yerinde düzeltilebilir.
  - X ile silinir. Bir üründe kullanılan değer silinmez: ""<değer>" N
    üründe kullanılıyor; önce ürünün Seçenekler sekmesinden kaldırın."
  - Yeni değer kutuya yazılıp **Ekle** ya da Enter ile eklenir ("Yeni değer,
    ör. 10 m"). Aynısı varsa: ""<değer>" zaten var."
  - Her değerin değişmeyen bir kimliği vardır (ilk addan üretilir). Ad
    düzeltilince ürün, stok ve `?secenek=` bağlantıları kopmaz.
- **Kaydet** tanımı hemen kaydeder. Hatalar:
  - "Seçenek adı zorunludur."
  - ""<ad>" adında bir seçenek zaten var."
  - "En az bir değer ekleyin."
  - "Boş değer var."
  - ""<değer>" iki kez yazılmış."
  - "Kaydedilemedi: tarayıcı deposu dolu."
- Ad ve değer karşılaştırmaları Türkçe büyük/küçük harfe duyarsızdır.

### Veritabanı modunda Katalog ekranları

Veritabanı modunda Seçenek Tanımları, Kategoriler ve gruplar (liste,
kategori formu, grup formu) ve Ürünler (liste, ürün formu) veritabanıyla
çalışır (KARARLAR K-99, K-101). Stok Matrisi de veritabanıyla çalışır:
[Veritabanı modunda Stok Matrisi](#veritabanı-modunda-stok-matrisi). Kurallar
[Veritabanı modunda Satış ekranları](#veritabanı-modunda-satış-ekranları)
ile aynıdır: her açılışta ve her kayıttan sonra sunucudan okunur; aynı
kaydı iki kişi düzenlerse sonraki kaydedilmez ("Bu kayıt siz açtıktan
sonra değişti; sayfayı yenileyin."); her değişiklik işlem kaydına yazılır.
Ekranlar ve kurallar demo moduyla aynıdır; farklar:

- Kaydedilen, silinen, yayından kaldırılan ya da sırası değişen seçenek,
  kategori, grup ve ürün sitede (menü, bölüm, grup ve kategori sayfaları,
  ürün sayfası, site haritası) hemen değişir. Linki değişen ürün, kategori
  ya da grubun eski adresi yeni adrese yönlenir (sunucuda 301; K-120).
- **Görsel yükleme:** Ürünün Görseller sekmesinde ve Kart Görseli
  alanında **Dosya Yükle** seçilen görseli sunucunun dosya deposuna
  yükler (K-108). Dosya deposu ayarlı değilse **Dosya Yükle** yoktur;
  "Görsel yükleme şu an kullanılamıyor; görsel adresini girin." yazar ve
  görsel adresi girilir (K-101). Kayıtlı görseller
  görünmeye devam eder. Tarayıcıda tutulan dosya (`data:`) içeren kayıt
  aynı mesajla reddedilir.
- **Ürünler:**
  - Ürün kodu, kombinasyon kodları ve link sunucuda da denetlenir; iki
    yönetici aynı anda aynı kodu ya da linki girse de iki ürüne verilmez.
    Ürünün kodu ile kombinasyonun kodu tek kayıtta yer değiştirebilir.
  - Listedeki göz (**Yayından kaldır** / **Yayına al**) ve **Sil** sunucuya
    yazılır; istek sürerken düğmeler kapanır.
  - Değişiklik yapmadan **Değişiklikleri Kaydet**'e basılırsa hiçbir şey
    yazılmaz.
  - Ürünün kategorisi bu arada silinmişse: "Seçilen kategori artık yok;
    sayfayı yenileyip yeniden seçin."
  - Silinen ürünün seçenekleri, kombinasyonları, filtre değerleri, bayi ve
    satıcı stok satırları, kod eşleştirmeleri, favorilerdeki ve kuponlardaki
    yeri, eski linkleri, patlak şemaları ve kurulum fiyatı da silinir;
    belgelerdeki, videodaki ve seri numarasındaki bağlantısı boşalır, yedek
    parçanın model listesinden çıkar (parça kalır; iki modda aynı). Sipariş,
    teklif, yorum, servis ve garanti kayıtlarındaki ad ve kod kopyası kalır.
  - Yeni ürün oluşturulunca düzenleme sayfası açılır.
- **Filtreler sekmesindeki eşleme tablosu:** Tabloda değiştirilen bir ürün,
  form açıldıktan sonra başka yerde değişmişse kategori kaydedilmez ("Bu
  kayıt siz açtıktan sonra değişti; sayfayı yenileyin."). Silinen filtre ya
  da değer ürünlerden kalkınca o ürünler de değişmiş sayılır.
- Seçenek tanımı silinince onu listeleyen kategoriler de değişmiş sayılır;
  açık kategori formu silinen tanımı geri yazamaz.
- Kategorinin Seçenekler sekmesinde işaretli bir tanım bu arada silinmişse:
  "Seçilen seçeneklerden bazıları artık yok; sayfayı yenileyip yeniden
  seçin." (Seçenekler sekmesi açılır).
- Sıra okları kaydın içeriğini değiştirmez; açık bir form sıra değişti diye
  eskimez. İstek sürerken oklar, Sil ve Kaydet düğmeleri kapanır.
- Link tekilliği, silme engelleri (ürünü olan kategori, kategorisi olan
  grup, üründe kullanılan tanım ya da değer) ve formdaki diğer kurallar
  sunucuda da denetlenir; mesajlar aynıdır.
- Eşleme tablosundan değişen her ürün için işlem kaydına ayrı bir satır
  (ürünün filtre değerleri) yazılır.
- "Kaydedilemedi: tarayıcı deposu dolu." veritabanı modunda çıkmaz.

---

## 10. Stok Matrisi

Adres: `/yonetim/stok`. Açıklama: "Bayilerin ve online satıcıların
gönderdiği stok listeleri. Dosyayı ilgili bayinin/satıcının sayfasından
yükleyin."

Bayiler ve online satıcılar ürün kodu + adet listesi gönderir; liste buradan
yüklenir. Ürün sayfasındaki "Stoktaki bayiler" ve "online satıcılar" bu
verilerden gelir. Zenweld'in kendi deposu burada yoktur; onun stoğu SAP'tan
gelir (KARARLAR K-82). Sitede adet ve fiyat gösterilmez; yalnızca stoğu olan
bayiler ve online satıcılar listelenir. Seçenekli üründe seçilen seçeneğe göre
listelenir. Dosya biçimi ve kurallar: [STOK.md](STOK.md).

**Kaynaklar:**

- Aktif bayiler. Bir online mağazaya bağlı bayi, o mağazanın linkleriyle
  birlikte tek kaynaktır.
- Aktif online satıcılar. Bir bayiye bağlı olan mağaza ayrıca listelenmez.

İki sekme vardır: **Bayi ve Satıcılar** ve **Ürün Bazında**.

### Bayi ve Satıcılar

- **Stok geçerlilik süresi:**
  - "Son N gün içinde güncellenen stoklar sitede gösterilir. Bir bayi ya da
    satıcı bu süre içinde yeni dosya göndermezse ürünleri sitede "stokta"
    görünmez ve burada uyarı çıkar. 0 yazılırsa süre sınırı olmaz."
  - 0–365 arası tam sayı; başlangıç değeri 3 gün.
  - Kendi **Kaydet** düğmesi vardır → "Kaydedildi".
- **Süzgeç:** Tümü / Bayiler / Online satıcılar. **Arama:** "Bayi/satıcı
  veya şehir ara…".
- Eski stoklu kaynak varsa rozet: "N kaynağın stoğu X günden eski".
- **Tablo** (güncellenmemiş kaynaklar üstte ve sarı):
  - Bayi / Satıcı (şehirle; kaynak sayfasına gider).
  - Tür: Bayi / Online satıcı; ek rozetler "Online mağaza", "Kendi
    mağazamız".
  - Stoktaki ürün: "stokta olan / toplam satır".
  - Son güncelleme: tarih-saat ve "N saat önce" (yoksa —).
  - Durum: "Stok yüklenmedi" / "Sitede görünüyor" / "N gündür güncellenmedi ·
    sitede gizli".
  - **Stok listesi >**.
- Boşsa: "Kayıt bulunamadı."
- Yaş metinleri: hiç yüklenmedi, az önce, N dakika önce, N saat önce, N gün
  önce.

### Kaynak sayfası

Adres: `/yonetim/stok?kaynak=dealer:<id>` ya da `?kaynak=retailer:<id>`.
Kaynak yoksa "Bayi/satıcı bulunamadı."

- **← Tüm bayi ve satıcılar.**
- Başlık: kaynağın adı; altında "Bayi · <şehir> · Online mağaza: <ad>".
- **Şablon İndir:** `<ad>-stok-sablonu.csv`. Yayındaki bütün ürünler ve
  seçenekleri, bu kaynağın bugünkü adetleriyle; bayiye gönderilip
  doldurtulabilir.
  - Seçenekli üründe her seçenek kendi koduyla ayrı satırdır (ör. Ultimate
    250 MTC 3 m / 4 m / 5 m).
  - Dosyadaki seçenek kodu stoğu o seçeneğe yazar; ürünün ana kodu bütün
    seçenekler için geçerli sayılır.
- **Dosya Yükle (CSV / XLSX):** `.csv`, `.xlsx`, `.txt`. Dosya okunamazsa
  hata metni ya da "Dosya okunamadı." Okunursa önizleme penceresi açılır.
- **Özet:** Stoktaki ürün (N / M satır), Son güncelleme, durum rozeti.
  Linkli kaynakta "N stoktaki ürünün linki yok · online satıcı kartında
  görünmez".
- **Dosya biçimi açıklaması:**
  - İlk satırda başlıklar: **SKU** (ya da Ürün Kodu / Stok Kodu), **Adet**,
    **Fiyat**. Online satıcıda ve online mağazalı bayide ayrıca **Link**
    (ürünün satıcının sitesindeki sayfası; linki olmayan ürün online satıcı
    kartında görünmez).
  - "Fiyat sitede gösterilmez. Her dosya bu kaynağın tam listesi sayılır:
    dosyada olmayan ürün stoktan çıkar."
  - Online mağazalı bayide: "Bu bayinin online mağazası da aynı dosyadan
    beslenir: stoktaki ürünler haritada, linkli olanlar ayrıca online satıcı
    kartında görünür."
  - "Şablonu indirip doldurtabilirsiniz; Excel'de .xlsx ya da .csv olarak
    kaydedilebilir."
- **Stok listesi:**
  - Arama: "Ürün veya kod ara…"; **Yalnızca stoktakiler**.
  - Sütunlar: Kod, Ürün ("Ad (Seçenek: değer)"; silinmiş üründe "Silinmiş
    ürün"), Adet, Fiyat (₺), Ürün linki (linkli kaynakta), Güncelleme, sil.
  - Adet, fiyat ve link yerinde düzeltilir; alandan çıkınca ya da Enter ile
    kaydedilir.
  - Bir satırın kayıtları sırayla gider: önceki kaydın yanıtı gelmeden
    yapılan düzeltme beklenir, sonra gönderilir. Kaydedip ekran yenilenmeden
    eski değere dönmek de kaydedilir; geç gelen yenileme kutudaki son
    değeri ezmez ve kendi kaydı "değişti" uyarısı vermez.
  - Başka sekmede ya da dosya yüklemesiyle değişen değer, imlecin olmadığı
    ve değiştirilmemiş kutulara yazılır; o satırın kaydı sürerken beklenir.
  - Kayıt reddedilirse (ör. satır başka sekmede değişti) uyarı çıkar,
    kayıtlı değer geri gelir ve sırada bekleyen düzeltmeler gönderilmez.
  - Geçersiz değer (boş ya da eksi adet, kesirli adet, eksi fiyat, `http`
    ile başlamayan link) kaydedilmez, eski değer geri gelir.
  - Fiyat dosyadaki gibi okunur (`1.250` bin iki yüz elli, `1.250,50`).
    Okunamayan fiyatta "Fiyat okunamadı (ör. 1.250 ya da 1.250,50 yazın);
    önceki değer geri geldi.", 1.000.000'u aşan ya da kesirli adette "Adet
    0 ile 1.000.000 arasında tam sayı olmalı; önceki değer geri geldi."
    uyarısı çıkar.
  - Sil: "<ürün> bu listeden çıkarılsın mı?"
  - Boşsa: "Henüz stok yüklenmedi. Dosya yükleyin ya da aşağıdan satır
    ekleyin." / "Aramaya uyan satır yok."
- **Satır ekle:** Ürün listesi (yayındaki ürünler A–Z; "Kod — Ad (tüm
  seçenekler)" ve her seçenek için "Kod — Ad (değer)"), Adet, **Ekle**.
- **Geçmiş** (son 30 işlem):
  - Rozet: Dosya / Elle / Geri alma; tarih-saat; dosya adı ya da not.
  - Dosya ve geri almada "+N giren · N değişen · −N çıkan" ve varsa "N satır
    uygulanmadı".
  - İşlemi yapan yöneticinin adı. Geri alınmış yüklemede "Geri alındı ·
    <tarih>".
  - Son dosya yüklemesinde **Bu yüklemeyi geri al**: ""<dosya>" yüklemesi
    geri alınsın mı? Stok bu yüklemeden önceki haline döner." → "Yükleme
    geri alındı; stok önceki haline döndü."
  - Yüklemeden sonra silinen ürünün (ya da kaldırılan kombinasyonun) satırı
    geri yazılmaz; geçmişteki geri alma notunda "silinmiş N ürün satırı
    atlandı" yazar ve özetteki "uygulanmadı" sayısına girer (veritabanı
    modu).
  - Boşsa: "Henüz işlem yok."
- Dosya uygulanınca: "Stok güncellendi: N ürün işlendi · N stoğa girdi · N
  değişti · N stoktan çıktı · N satır uygulanmadı."

### Dosya önizleme penceresi

Başlık: "Stok dosyası: <dosya>".

- "<Kaynak> stoğu bu dosyadaki listeyle değiştirilecek. Dosyada olmayan
  ürünler stoktan çıkar."
- **Okunan sütunlar:** "Başlık satırı N. Okunan sütunlar: Kod = A, Adet = B,
  Fiyat = C, Link = D". Eksikse "fiyat sütunu bulunamadı" / "link sütunu
  bulunamadı". Başlık yoksa "Başlık satırı bulunamadı."
- **Sayılar:** Dosyadaki satır, Eşleşen ürün, Tanınmayan kod, Hatalı satır;
  Stoğa girecek, Değişecek, Stoktan çıkacak, Değişmeyen.
- **Uygulanamayan dosya:**
  - Başlık yoksa: "Dosyada başlık satırı bulunamadı; uygulanamaz. İlk
    satırlardan birinde "Kod" (veya SKU) ve "Adet" başlıkları olmalı. Şablon
    İndir ile alınan dosyadaki başlık satırını silmeyin."
  - Eşleşen ürün yoksa: "Dosyada eşleşen ürün yok; uygulanamaz. Sütun
    başlıklarını ve kodları kontrol edin."
- **Yarım dosya koruması:** Dosya öncekinden çok daha kısaysa: "Bu dosya
  öncekinden çok daha kısa: önceki listede N stoklu ürün vardı, bu dosyada M
  ürün var. Yarım gönderilmiş olabilir; uygularsanız K ürün stoktan çıkar."
  **"Dosyanın tam liste olduğunu kontrol ettim"** işaretlenmeden uygulanmaz.
- **Uyarılar:**
  - Linksiz stok: "Stoktaki N ürünün linki yok; bu ürünler online satıcı
    kartında görünmez (haritada görünür)."
  - Aynı ürün birden çok satırda: "N ürün dosyada birden fazla kez geçiyor;
    her biri için son satır kullanıldı (satır …)."
  - Satır uyarıları: "Satır N (<kod>): <uyarı>".
- **Sekmeler:**
  - **Değişiklikler:** Durum (Stoğa giriyor / Değişiyor / Adet 0 / Dosyada
    yok), Ürün ve kod, Önce, Sonra, Fiyat (değiştiyse eskisi üstü çizili).
    Değişiklik yoksa "Mevcut stokta değişiklik yok."
  - **Tanınmayan kodlar:** Satır, Dosyadaki kod, Adet, "Hangi ürün? (bir kez
    eşleştirilir, sonraki dosyalarda tanınır)" listesi ve **Eşleştir**.
    Eşleştirme hemen kaydedilir; dosya yeniden eşleşir. Hepsi tanındıysa
    "Tüm kodlar tanındı."
  - **Hatalı satırlar:** Satır, Kod, Sorun. Yoksa "Hatalı satır yok."
- "Tanınmayan ve hatalı satırlar uygulanmaz; bu ürünler stoğa girmez.
  Dosyayı düzelttirip yeniden yükleyebilir ya da kodları yukarıdan
  eşleştirebilirsiniz."
- **Stoğu Güncelle** / **Vazgeç**. Depo doluysa: "Stok güncellenemedi:
  tarayıcı deposu dolu. Değişiklik uygulanmadı." (demo modu; veritabanı
  modundaki hatalar [aşağıda](#veritabanı-modunda-stok-matrisi)).

### Ürün Bazında

Adres: `/yonetim/stok?sekme=urun`. Yalnızca görüntülemedir; düzeltme kaynağın
sayfasından yapılır.

- **Arama:** "Ürün adı veya SKU ara…".
- Açıklama: "“Sitede” sayıları: adedi 0'dan büyük ve son N gün içinde
  güncellenmiş kaynaklar. Online satıcı kartı için ürün linki de olmalı;
  online mağazası olan bayiler bu sayıya bayinin dosyasından girer."
- **Tablo:** Ürün (kapak, ad, kod), Sitede: bayi, Sitede: online satıcı (0
  ise sarı).
- Satıra tıklayınca kaynaklar açılır: kaynak adı (kaynak sayfasına gider) ·
  tür (+ online mağaza), seçenek, adet, yaş, durum:
  - Sitede
  - Link yok · gizli
  - Eski · gizli
  - Stokta yok
- Ürün hiçbir listede yoksa: "Hiçbir bayi ya da satıcının listesinde yok."
- `?sekme=urun&urun=<id>` ile açılınca o ürün en üstte, açık ve sarı
  vurgulu gelir.

### Veritabanı modunda Stok Matrisi

Veritabanı modunda Stok Matrisi veritabanıyla çalışır (KARARLAR K-99,
K-103). Kurallar
[Veritabanı modunda Satış ekranları](#veritabanı-modunda-satış-ekranları)
ile aynıdır: her açılışta ve her kayıttan sonra sunucudan okunur; aynı
satırı iki kişi düzenlerse sonraki kaydedilmez ("Bu kayıt siz açtıktan
sonra değişti; sayfayı yenileyin."; kutudaki değer kayıtlı haline döner);
her değişiklik işlem kaydına yazılır. Farklar:

- Her görünüm yalnızca gereken stoğu okur:
  - **Bayi ve Satıcılar:** kaynak başına özet sayılar (satır, stoktaki
    ürün, son güncelleme).
  - **Kaynak sayfası:** yalnızca o kaynağın satırları, geçmişi ve kod
    eşleştirmeleri.
  - **Ürün Bazında:** aktif bayi ve satıcıların adedi 0'dan büyük
    satırları. Bu görünümde adedi 0 olan satırlar ("Stokta yok")
    listelenmez; satırın kendisi kaynağın sayfasında görünür.
- Adet, fiyat ve link düzeltme, **Satır ekle** ve satır silme sunucuya
  yazılır; geçmişe "Elle" kaydı düşer, işlemi yapan yönetici oturumdan
  alınır. Ürün sayfalarındaki stoktaki bayiler ve online satıcı kartları
  hemen değişir. Bir alan kaydedilirken diğer alana yazılan değer geri
  dönmez: yanıt gelince yalnızca o an yazılmayan kutular yenilenir (7.4).
- **Satır ekle** ile listede zaten olan ürün seçilirse o satır düzeltilir.
- **Stok geçerlilik süresi** sunucuya yazılır; sitede hemen geçerli olur.
- **Dosya Yükle:** Dosyayı tarayıcı okur ve önizleme penceresi demo
  moduyla aynıdır. **Stoğu Güncelle** okunan tabloyu sunucuya gönderir;
  sunucu kodları veritabanındaki ürünler ve kod eşleştirmeleriyle yeniden
  eşleştirip uygular. Geçmişe "Dosya" kaydı yöneticinin adıyla düşer;
  ürün sayfalarındaki stoktaki bayiler ve online satıcı kartları hemen
  değişir. Dosyanın kendisi saklanmaz (dosya deposunda saklanması sonraya;
[YAPILACAKLAR.md](YAPILACAKLAR.md) › Bayi ve satıcı stokları). Pencere
  açıkken:
  - Kaynağın stoğu bu arada değiştiyse (başka yönetici dosya yükledi,
    satır düzeltti ya da geri aldı) uygulanmaz: "Bu kayıt siz açtıktan
    sonra değişti; sayfayı yenileyin."
  - Başlık yoksa, eşleşen ürün yoksa ya da dosya çok kısaysa ve "Dosyanın
    tam liste olduğunu kontrol ettim" işaretli değilse sunucu da uygulamaz
    (yukarıdaki metinlerle).
  - 20.000 satırdan uzun dosya: "Dosya çok uzun: en fazla 20.000 satır
    uygulanabilir."
- **Eşleştir** (Tanınmayan kodlar) sunucuya yazılır; dosya yeniden eşleşir.
- **Bu yüklemeyi geri al:** Sunucuda yapılır; geçmişe "Geri alma" kaydı
  düşer. Bu arada kaynağa başka işlem yapıldıysa geri alınmaz ("Bu kayıt
  siz açtıktan sonra değişti; sayfayı yenileyin."). Önceki hal yalnızca
  son 5 dosya yüklemesinde saklanır; geçmişin bütün kayıtları kalır,
  ekranda son 30'u görünür (KARARLAR K-103).

---

## 11. Yorumlar

Adres: `/yonetim/yorumlar`. Açıklama: "<N> yorum · <N> onay bekliyor ·
ana sayfada X/10".

Sitede ürün sayfasından yazılan değerlendirmeler. Yeni yorum onaylanmadan
sitede görünmez. Seçenekli üründe yorumlar ürün bazındadır; bütün seçenekler
aynı yorumları paylaşır.

- **Arama:** "Yorum veya kişi ara…" (yazar adı ve metin).
- **Onay bekleyenler** düğmesi listeyi süzer (adreste `?bekleyen=1`).
  Açıklamadaki ilk sayı süzgece uyan yorumlardır.
- En yeni yorum önce gelir; sayfa başına 50 (bkz. [Uzun listeler](#2-ortak-davranışlar)).
- **Kart** (onay bekleyen sarı):
  - Yıldızlar, yazar, ürün adı, tarih.
  - Rozetler: Onay bekliyor / Ana sayfada / Doğrulanmış alıcı.
  - Başlık, metin, eklenmiş fotoğraf ve videolar (video oynatılabilir).
- **Düğmeler:**
  - **Onayla** ↔ **Yayından kaldır.** Yayından kaldırılan yorum ana sayfadan
    da çıkar.
  - **Ana sayfada göster** ↔ **Ana sayfadan çıkar.** Yalnızca onaylı yorumda
    çalışır. En fazla 10 yorum ana sayfada olur; doluysa: "Ana sayfada en
    fazla 10 yorum gösterilebilir. Önce birini çıkarın." Sınıra yalnızca
    onaylı ve ürünü yayında olan yorumlar sayılır.
  - **Sil:** Onay sorar: "<yazar> adlı kişinin yorumu silinsin mi? Bu işlem
    geri alınamaz."
- Boşsa: "Yorum bulunamadı."
- Panelde yorum yazılmaz ve metni düzenlenmez.

Veritabanı modunda bu ekran veritabanıyla çalışır: [Veritabanı modunda Talepler ekranları](#veritabanı-modunda-talepler-ekranları).

---

## 12. Bayiler

Adres: `/yonetim/bayiler`. Açıklama: "Yetkili Bayi ve Servis Ağı haritasında
ve ürün sayfasındaki “Stoktaki Bayileri Gör” penceresinde görünen satış ve
servis noktaları."

Bayiler sitenin müşterisi değildir; sitede bayi girişi yoktur (bkz.
[KARARLAR.md](KARARLAR.md)).

- **Yeni Bayi** düğmesi.
- **Şehir süzgeci:** "Tüm şehirler (N)" ve kayıtlı şehirler (A–Z).
- **Tablo:** Bayi (ad ve adres), Şehir / İlçe, Telefon, Rozetler (Yetkili
  Bayi / Yetkili Servis; bağlı mağaza varsa "Online mağaza"; Force Bayi
  işaretliyse kırmızı "Force" ve yetkilisi varsa yanında "N yetkili"),
  **Düzenle**, Sil.
- Pasif bayi soluk görünür; sitede görünmez.
- **Sil:** "<ad> silinsin mi?" Bayinin stok satırları, stok yükleme geçmişi
  ve kod eşleştirmeleri de silinir. Bayiye satılmış makinelerin seri
  numaraları kalır; yalnızca bayi bağı boşalır.
  - Bayinin teknik servis hesabı varsa onay metnine "Bu servisin <N> teknik
    servis hesabı ve teknisyenleri de silinir." eklenir; hesaplar ve
    teknisyenler bayiyle birlikte silinir ([28](#28-teknik-servis)).
  - Bayi "Yetkili Servis" türünden çıkarılırsa teknik servis hesabı
    silinmez ama giriş yapamaz; Servis Hesapları'nda "Yetkili servis değil"
    yazar.

**Yeni Bayi / Bayiyi Düzenle penceresi:**

- **Bayi Adı** (zorunlu), **Şehir** (zorunlu), **İlçe**, **Adres**. Ad ve
  şehrin başındaki/sonundaki boşluklar atılır.
- **Telefon**, **WhatsApp.**
- **Vergi Kimlik No (VKN):** "Sitede gösterilmez. Seri numarası
  kayıtlarındaki alıcı bu numarayla bayiyle eşleşir. 10 hane (şahıs
  firmasında 11)." İsteğe bağlı; sağlaması tutmayan numara (10 haneli VKN
  ya da şahıs firmasında 11 haneli T.C. kimlik no; IS-KURALLARI › 10 ›
  VKN sağlaması) kaydedilmez. SAP'tan okunan seri numarası kayıtları bayiye bu numarayla
  bağlanır ([IS-KURALLARI.md › 29](IS-KURALLARI.md#29-makine-seri-numaraları),
  KARARLAR K-132).
- **Enlem (lat)** ("Google Maps'ten kopyalayabilirsiniz") ve **Boylam
  (lng).** Google Maps'te konuma sağ tıklayınca koordinat kopyalanır. Yeni
  kayıtta 39.1 / 35.6 (Türkiye'nin ortası) gelir. Kutulardan birine
  "41.0082, 28.9784" gibi iki sayı yapıştırılınca enlem ve boylam ayrı
  ayrı dolar. Boş ya da sınır dışı konum kaydedilmez: "Enlemi (lat) yazın
  (ör. 41.0082).", "Enlem (lat) -90 ile 90 arasında olmalı.", "Boylam
  (lng) -180 ile 180 arasında olmalı." (7.7).
- **Çalışma Saatleri:** Yeni kayıtta "Hafta içi 09:00 – 18:00".
- **Bağlı olduğu online mağaza:**
  - "Yok" ya da online satıcılardan biri.
  - Başka bayiye bağlı mağaza seçilemez; yanında "— bağlı: <bayi>" yazar.
  - "Seçilirse bayinin stok dosyasındaki ürün linkleri de okunur; ürünler
    haritada ve bu mağazanın online satıcı kartında görünür. Bir mağaza
    yalnızca bir bayiye bağlanabilir."
  - Bayinin online mağazası varsa önce mağaza
    [Online Satıcılar](#13-online-satıcılar)'a eklenir, sonra burada seçilir.
- **Bayi Türü** (zorunlu): Yetkili Bayi / Yetkili Servis / Yetkili Bayi +
  Yetkili Servis. Sitede haritada ve servis ağı sayfasında rozet olarak
  görünür.
- **Force Bayi:** İşaretli ve aktif bayi
  [Force sayfasının](WEBSITE-KULLANIM.md#force-serisi-force) en altındaki
  Force Bayileri haritasında çıkar (KARARLAR K-115); bayi haritalarında
  (ana sayfa, Yetkili Bayi ve Servis Ağı, Stoktaki Bayileri Gör, Bayi Bul)
  "F" harfli işaretle ve listede **Force Bayi** rozetiyle görünür
  (K-163). Yeni kayıtta işaretsiz gelir; örnek veride 29 bayinin 19'u
  işaretlidir. Açıklaması: "Force sayfasındaki Türkiye haritasında
  görünür; bayi haritalarında “F” harfli işaretle ve listede Force Bayi
  rozetiyle gösterilir."
- **Force yetkilileri** (yalnızca Force Bayi işaretliyken; KARARLAR
  K-164): "Sitede bu bayinin kartında, bu sırayla görünür (Force sayfası,
  ana sayfa ve Bayi ve Servis Ağı haritaları). En fazla 5 kişi."
  - Her yetkili: **Ad Soyad** (zorunlu), **Görevi** (ör. "Force Satış
    Sorumlusu"), **Telefon** (zorunlu), **WhatsApp**, **E-posta**,
    **Fotoğraf (isteğe bağlı)** ("Yoksa ad soyadın baş harfleri
    gösterilir"; yuvarlak). Fotoğraf yükleme diğer görsellerle aynı
    ([23](IS-KURALLARI.md#23-yüklenen-dosyalar)).
  - Sağ üstte **yukarı taşı** / **aşağı taşı** / **sil** düğmeleri; altta
    **Yetkili Ekle** (5 kişide kapanır).
  - Force Bayi işareti kaldırılınca yetkililer silinmez, sitede görünmez;
    işaret yeniden konunca geri gelir.
  - Örnek veride her Force bayisinde fotoğrafsız örnek yetkili var
    (Ostim'de 2, Kocaeli'nde 3).
- **Aktif.**
- Hatalar:
  - "Bayi adı ve şehir zorunludur."
  - "Bayi türünü seçin: Yetkili Bayi, Yetkili Servis ya da ikisi."
  - "Bu online mağaza başka bir bayiye bağlı. Bir online mağaza yalnızca bir
    bayiye bağlanabilir."
  - "Vergi kimlik numarası geçersiz: 10 haneli VKN (şahıs firmalarında 11 haneli T.C. kimlik no) olmalı; haneleri kontrol edin."
  - Force yetkilileri: "N. Force yetkilisi: ad soyad ve telefon
    zorunludur.", "N. Force yetkilisi: telefon numarası eksik görünüyor
    (ör. +90 532 000 00 00).", "N. Force yetkilisi: e-posta adresi geçersiz
    görünüyor.", "Bir bayide en fazla 5 Force yetkilisi olabilir."

---

## 13. Online Satıcılar

Adres: `/yonetim/saticilar`. Açıklama: "Ürün sayfalarındaki “Ayrıca online
alışveriş olarak şurada da mevcuttur” bölümünde çıkacak siteler."

- **Yeni Satıcı** düğmesi.
- **Kart:**
  - Logo metni; Zenweld'in kendi mağazasıysa kırmızı "Kendi mağazamız"
    rozeti.
  - Ad, site adresi (yeni sekmede açılır).
  - "N ürün sayfasında": şu an sitede kartı görünen ürün sayısı.
  - Şehir; pasifse "Pasif".
  - Bir bayinin online mağazasıysa: "Bayi: <bayi> · stok bayinin dosyasından
    gelir" (bayinin stok sayfasına gider).
  - **Düzenle**, Sil.
- **Sil:** "<ad> ve tüm stok kayıtları silinsin mi?" Stok satırları, geçmiş
  ve kod eşleştirmeleri silinir; bağlı bayinin bağlantısı kalkar.

**Yeni Satıcı / Satıcıyı Düzenle penceresi:**

- **Satıcı Adı** (zorunlu).
- **Logo Metni:** "Ürün sayfasındaki kutuda görünecek kısa yazı". Boşsa
  adın büyük harfli hali kullanılır.
- **Site Adresi** (zorunlu): "https://…". Satıcının ana sayfasıdır; ürün
  sayfasındaki kart ise stok dosyasındaki ürün linkine gider.
- **Şehir.**
- **"Zenweld'in kendi online mağazası (ürün sayfasında kırmızı rozetle en
  başta)".**
- **Aktif:** Kapatılırsa hiçbir ürün sayfasında görünmez.
- Ad ve site adresi boşsa: "Satıcı adı ve site adresi zorunludur." Başındaki
  ve sonundaki boşluklar atılır.

---

## 14. Satış Temsilcileri

Adres: `/yonetim/satis-temsilcileri`. Açıklama: "<N> temsilci · <N> sitede
görünüyor".

Sitedeki Keşfet › Satış Temsilcilerimiz sayfasının listesi. Sitedeki bölge
düğmeleri listedeki "Bölge / Görev" değerlerinden kendiliğinden oluşur.

- **Sayfayı gör** (yeni sekme), **Temsilci ekle.**
- **Tablo:**
  - Sıra: yukarı/aşağı okları; numaralar 1, 2, 3… diye yenilenir.
  - Ad Soyad, Bölge / Görev, İletişim (telefon, e-posta).
  - Durum: "Sitede" / "Gizli" rozeti; tıklayınca değişir. Gizli temsilci
    silinmez, sitede görünmez.
  - Düzenle, Sil ("<ad> listeden silinsin mi?").
- Boşsa: "Henüz temsilci yok."

**Yeni Temsilci / Temsilciyi Düzenle penceresi:**

- **Ad Soyad** (zorunlu).
- **Bölge / Görev** (zorunlu): "ör. Ege Bölgesi".
- **Telefon** (zorunlu): "WhatsApp bu numaraya açılır"; örnek "+90 532 000
  00 00". Sitede hem **Ara** hem **WhatsApp** düğmesi bu numaraya bağlanır.
- **E-posta** (zorunlu).
- **Fotoğraf (isteğe bağlı):** "Yoksa ad soyadın baş harfleri gösterilir".
- **Sitede göster.**
- Yeni temsilci listenin sonuna eklenir.
- Hatalar:
  - "Ad soyad, bölge / görev, telefon ve e-posta zorunludur."
  - "E-posta adresi geçersiz görünüyor."
  - "Telefon numarası eksik görünüyor (ör. +90 532 000 00 00)." (en az 10
    rakam)

### Veritabanı modunda Bayiler, Online Satıcılar ve Satış Temsilcileri

Veritabanı modunda bu üç ekran veritabanıyla çalışır (KARARLAR K-99,
K-103). Kurallar
[Veritabanı modunda Satış ekranları](#veritabanı-modunda-satış-ekranları)
ile aynıdır: her açılışta ve her kayıttan sonra sunucudan okunur; aynı
kaydı iki kişi düzenlerse sonraki kaydedilmez ("Bu kayıt siz açtıktan
sonra değişti; sayfayı yenileyin."); her değişiklik işlem kaydına yazılır.
Ekranlar ve kurallar demo moduyla aynıdır; farklar:

- Kaydedilen ya da silinen bayi ve satıcı sitede (Yetkili Bayi ve Servis
  Ağı haritası, Force sayfasındaki Force Bayileri haritası, ürün sayfasındaki
  "Stoktaki Bayileri Gör" ve online satıcı kartları) hemen değişir; temsilci Satış Temsilcilerimiz sayfasında hemen
  değişir.
- Bir online mağazanın tek bayiye bağlanması sunucuda da denetlenir; iki
  yönetici aynı anda aynı mağazayı iki bayiye bağlayamaz. Seçilen mağaza bu
  arada silinmişse: "Seçilen online mağaza artık yok; sayfayı yenileyip
  yeniden seçin."
- Satıcı silinince bağlı bayinin mağaza bağlantısı kalkar ve bayi değişmiş
  sayılır (açık bayi formu silinen mağazayı geri yazamaz).
- Silinen bayinin bayilik başvurusundaki bağlantısı boşalır; başvuru kalır.
- Online Satıcılar ekranındaki "N ürün sayfasında" sayısı için yalnızca
  sitede görünebilecek stok satırları okunur (adedi olan, linkli).
- **Temsilci fotoğrafı:** **Dosya yükle** fotoğrafı sunucunun dosya
  deposuna yükler (K-108). Dosya deposu ayarlı değilse **Dosya yükle**
  yoktur; "Görsel yükleme şu an kullanılamıyor; görsel adresini girin."
  yazar (KARARLAR K-101).
- Temsilci sıra okları kaydın içeriğini değiştirmez; açık bir form sıra
  değişti diye eskimez. İstek sürerken düğmeler kapanır.
- Değişiklik yapmadan kaydedilen form hiçbir şey yazmaz.
- Bayilik başvurusundan bayi açma henüz yoktur; sahibiyle birlikte
  tasarlanacak (K-103).

---

## 15. Üyeler

Adres: `/yonetim/uyeler`. Açıklama: "<N> üye listeleniyor" (süzgece uyan
hesaplar).

Yalnızca ana sitenin üyeleri (bireysel, kurumsal) ve yönetici hesapları
listelenir. Bayiler ana sitenin üyesi değildir.

- **CSV İndir** (`zenweld-uyeler.csv`; süzgece uyan hesapların tamamı): ad,
  soyad, e-posta, rol, durum, firma, vergi no, telefon, şehir, kayıt tarihi.
- **Arama:** "İsim, e-posta veya firma ara…" (adreste `?ara=`).
- **Rol süzgeci:** Tüm roller / Bireysel / Kurumsal / Yönetici (adreste
  `?rol=`).
- **Durum süzgeci:** Tüm durumlar / Aktif / Askıda (adreste `?durum=`).
- En yeni hesap önce (aynı anda açılanlar e-postaya göre); sayfa başına 50
  (bkz. [Uzun listeler](#2-ortak-davranışlar)).
- **Tablo:**
  - Üye: ad soyad, e-posta, telefon. Veritabanı modunda e-postasını henüz
    doğrulamamış üyede e-postanın altında "E-posta doğrulanmadı" yazar
    (KARARLAR K-184; doğrulanana kadar Garantilerim ve kişiye özel kupon
    kapalı). Panelden doğrulanmış sayılamaz.
  - Firma / Vergi No (yoksa —).
  - **Rol:** Liste; seçilince onay sorulur, onaylanınca kaydedilir;
    Yönetici yapılırken ayrıca "DİKKAT: Yönetici, yönetim panelinin
    tamamına (siparişler, üyeler, ayarlar) erişir ve değişiklik yapar.
    Yalnızca Zenweld çalışanına verin." uyarısı çıkar; vazgeçilirse rol değişmez (7.8).
    Kendi satırında kilitlidir:
    "Kendi rolünüzü değiştiremezsiniz."
  - **Durum:** Rozet (Aktif / Askıda). Aktif üyede **Askıya al** (kendi
    satırında yok), askıdaki üyede **Aktifleştir**.
  - Kayıt tarihi.
  - Sil: Yönetici satırında pasiftir. Onay: "<e-posta> silinsin mi?" Üyenin
    kayıtlı adresleri de silinir; siparişleri, teklifleri, servis talepleri,
    iade talepleri ve yorumları kalır. Üye kendi hesabını sitede Hesabım › Profil'den de
    silebilir; sonuç aynıdır ve üye listeden kalkar.

**Kurallar:**

- Son aktif yöneticinin rolü düşürülemez, askıya alınamaz ve silinemez
  (panele kimse giremez hale gelmesin diye).
- Askıya alınan üye sitede giriş yapamaz; açık oturumu hemen kapanır.
- Rol **Yönetici** yapılan hesap panele girebilir, sitede giriş yapamaz.
  Yöneticilikten çıkarılan hesap panele giremez, sitede giriş yapabilir.
- Bireysel ve kurumsal üye sitede aynı işlemleri yapabilir; kurumsal üyede
  kayıtta firma bilgisi istenir.
- Sitede kayıt olan üye **Aktif** başlar ve siteyi hemen kullanabilir;
  panelden onay gerekmez (karar, bkz. [KARARLAR.md](KARARLAR.md)). Üyelikte
  "onay bekliyor" durumu yoktur.
- Panelde üye eklenmez; ad, e-posta ve şifre değiştirilmez. Veritabanı
  modunda yönetici hesabı sunucuda `npm run yonetici:olustur` ile açılır
  (README).

### Veritabanı modunda Üyeler

Veritabanı modunda (`DATA_SOURCE=database`) Üyeler ekranı veritabanındaki
hesapları (yöneticiler dahil) gösterir; ekran her açılışta ve her kayıttan
sonra sunucudan okunur, yalnızca açılan sayfanın hesapları gelir (arama ve
süzgeç sunucuda yapılır), şifre özeti tarayıcıya ve CSV'ye gönderilmez
(KARARLAR K-99). Ekran ve kurallar demo moduyla aynıdır; farklar:

- Rol, **Askıya al** / **Aktifleştir** ve **Sil** sunucuya yazılır ve
  işlem kaydına (`audit_log`) düşer: rol ve durum değişikliğinde eski ve
  yeni değer, silmede üyenin son hali (şifre özeti yazılmaz). İstek
  sürerken düğmeler kapanır.
- Kurallar sunucuda da denetlenir; hata listenin üstünde görünür:
  - "Kendi rolünüzü değiştiremez, kendinizi askıya alamazsınız."
  - "Son aktif yöneticinin rolü değiştirilemez, askıya alınamaz." İki
    yönetici aynı anda birbirini askıya almaya çalışırsa ikincisi bu
    mesajı alır.
  - "Yönetici hesabı silinemez; önce rolünü değiştirin."
  - Ekran açıldıktan sonra üye değiştiyse (başka yönetici ya da üyenin
    kendisi profilini güncelledi): "Bu kayıt siz açtıktan sonra değişti;
    sayfayı yenileyin."
- Rol ya da durum değişince üyenin açık oturumu bir sonraki isteğinde
  geçersiz olur (askıdaki üye sitede, yöneticilikten çıkan hesap panelde
  çıkış yapmış olur).
- Silinen üyenin adresleri, oturumları ve favorileri silinir; siparişleri,
  teklifleri, servis talepleri, iade talepleri, garantileri ve yorumları
  kalır, üyeyle bağı boşalır (K-36).

---

## 16. Servis Kayıtları

Adres: `/yonetim/servis-talepleri`. Menüde **Teknik Servis** grubunda
**Servis Kayıtları** (eski adı Servis Talepleri; KARARLAR K-131, K-134).
Açıklama: "<N> kayıt · <N> atanmamış · <N> yanıtsız (24 saat)".

Sitedeki Servis Talebi formundan gelen talepler ve servislerin elden gelen
makine için açtığı kayıtlar. Talep `SRV-<yıl>-<4 hane>` koduyla gelir ve
en yakın servis noktasına kendiliğinden atanır; servis kendi panelinden
üstlenir ya da reddeder. En yeni kayıt önce; sayfa başına 50 (bkz. [Uzun
listeler](#2-ortak-davranışlar)). Kurallar:
[IS-KURALLARI.md › Servis talebi](IS-KURALLARI.md#9-servis-talebi)
(KARARLAR K-134, K-143). Modülün planı: [TEKNIK-SERVIS.md](TEKNIK-SERVIS.md).

- **Uyarı** (varsa, listenin üstünde): "Servis noktası atanmamış <N> talep
  var." ve "<N> talep 24 saattir servisin yanıtını bekliyor; gerekirse
  başka servise atayın." Talep kendiliğinden başka servise geçmez.
- **Tablo:**
  - Talep: kod ve tarih-saat; servisin açtığı kayıtta "Serviste açıldı".
  - Firma / Şahıs: ad; altında ilçe / il.
  - Makine: model adı; altında seri numarası.
  - Neden: Kurulum, Bakım, Onarım, Kullanım/Bakım Eğitimi (birden çok
    olabilir).
  - Durum / Servis: Talep alındı, Servise atandı, Servis üstlendi,
    İnceleniyor, Ücret onayı bekleniyor, İşlemde, Tamamlandı, İptal;
    altında servis noktasının adı;
    24 saattir yanıtsızsa "24 saattir yanıtsız".
- Satıra tıklayınca açılır:
  - **Müşteri şikayeti**; Seri numarası, **Garanti** (Garantili, Garanti:
    fatura kontrolde, süresi dolmuş, geçersiz ya da kaydı yok), Adres,
    E-posta, Telefon, Yetkili kişi, Yetkili GSM.
  - **Değişiklik kaydı:** her satırda tarih-saat, kim (Müşteri, Sistem,
    "Yönetici · <ad>", "<servis noktası> · <yetkili kişi>"), ne yaptı
    (oluşturdu, atandı, üstlendi, reddetti, durum, devretti, iptal),
    nokta ve not.
  - **Maliyet listesi** (salt okunur; K-140): servisin değiştirdiği
    parçalar (parça ve kodu, ekleyen ve an, değişim nedeni ve garantiye
    etkisi, açıklama, adet, birim fiyat, tutar) ve "Toplam (KDV dahil)".
    Boşsa "Maliyet listesinde parça yok." Listeyi talebi üstlenen servis
    oluşturur ([IS-KURALLARI.md › 30](IS-KURALLARI.md#30-yedek-parça-ve-maliyet-listesi)).
    Altında işçilik, kurulum ve yol satırları (ücret, adet / km, müşteri
    tutarı, servis hakedişi, ekleyen ve an; boşsa "İşçilik, kurulum ya da
    yol ücreti yok.") ve özet: parçalar, ücretlerin müşteri fiyatı ve
    hakedişi; garanti kararı verildiyse "Müşteriden alınacak (KDV dahil)"
    ve "Zenweld'in servise ödeyeceği (hakediş)", verilmediyse "Garanti
    kararı verilmedi; …" ([IS-KURALLARI.md › 32](IS-KURALLARI.md#32-i̇ş-kaydı-ve-tutarlar)).
  - **Ücret onayı** (salt okunur; 5.2, K-153): müşteriye onaya gönderilen
    listeler, eskiden yeniye: "<n>. liste · <an> · <gönderen>", karar
    (Onay bekliyor / Onaylandı / Reddedildi / Geri çekildi: karar
    verilmeden talep onay beklemekten çıktı), satırlar (Parça, İşçilik,
    Kurulum, Yol: ad × adet, müşteri tutarı), toplam ve kararı kimin, ne
    zaman, nasıl verdiği (Müşteri sitede / Müşteri adına: telefonla | yüz
    yüze). Boşsa "Müşteriye onaya gönderilmiş liste yok." Değişiklik
    kaydında "Ücreti onaya gönderdi", "Ücret onaylandı", "Ücret
    reddedildi", "Onarmadan kapattı".
  - **İş kaydı** (salt okunur; K-153): teknisyen, tespit, işçilik süresi,
    garanti kararı (Garantili / Garanti dışı / Verilmedi) ve adımların
    süresi (talepten üstlenmeye, üstlenmeden bitişe, toplam). İş kaydını
    talebi üstlenen servis tutar.
  - **Servis noktası:** "Şu anda: <nokta> · <durum>"; nokta yayından
    kalkmış bayi ya da aktif hesabı olmayan merkezse "<nokta> (yeni talep
    almıyor)" yazar: süren iş onda kalır, yeni talep atanmaz. Liste
    yakından uzağa yeni talep alabilen noktalar (yetkili servisler ve
    Zenweld Merkez Servis):
    "<ad> — <ilçe> / <il> (aynı ilçe | aynı il | yaklaşık <N> km)";
    seçilenin telefonu altında. **Bu noktaya ata** talebi o noktada
    "Servise atandı" yapar (daha önce reddetmiş olsa da); "<nokta>
    noktasına atandı." Atanan servise "yeni talebiniz var" e-postası gider
    (demo modunda yazışmalara "Gönderilmedi" olarak düşer).
  - **Duruma müdahale:** durum listesi, "Neden (kayıtta görünür)" ve
    **Durumu değiştir** (aynı durum seçiliyken kapalı). **Talep
    üstlenildiyse** (servis üstlendi ya da yönetici çalışma durumuna
    aldı) listede yalnızca Tamamlandı ve İptal vardır ve altında "Talep
    servis tarafından üstlenildi: yönetici yalnızca Tamamlandı ya da İptal
    yapabilir; servis talebi bırakmak isterse talebi başka bir servis
    noktasına atayın." yazar; **Bu noktaya ata** açık kalır (K-134).
    Üstlenilmemiş talepte bütün durumlar seçilebilir. Servisi olmayan
    talep Servise atandı, Servis üstlendi, İnceleniyor ya da İşlemde
    yapılamaz: "Önce talebi bir servis noktasına atayın." Talep alındı
    atamayı kaldırır. "Ücret onayı bekleniyor" listede yoktur (yalnızca
    servisin onaya göndermesiyle olur); yönetici garanti dışı işi onaysız
    da Tamamlandı yapabilir (müdahale; K-154). Talebi Servis üstlendi,
    İnceleniyor ya da İşlemde yapmak servis adına üstlenme sayılır: servis
    müşterinin bilgisini ve faturayı görür, müşteri de servisi görür.
    Üstlenilmemiş talebi kapatmak (Tamamlandı, İptal) üstlenme sayılmaz:
    servis müşterinin bilgisini ve faturayı görmez, müşteri de servisi
    görmez (K-134).
  - **Kapanmış talebi yeniden açma:** tamamlanmış ya da iptal edilmiş
    talep, makinenin (aynı seri numarası) başka açık talebi varken **Bu
    noktaya ata** ile ya da açık bir duruma alınarak yeniden açılamaz:
    "Bu makinenin açık bir servis talebi daha var (<talep no>); bu talep
    yeniden açılamaz. Önce o talep tamamlanmalı ya da iptal edilmeli."
    (K-159). Tamamlandı ile İptal arasında geçiş serbesttir.
  - **İç not** ("İç not (yalnızca panelde görünür)") ve **İç notu
    kaydet**. Servisler ve müşteri iç notu görmez.
  - İşlemden sonra sonucu yazar ("İç not kaydedildi.", "Durum: <durum>.").
  - **Yazışmalar (<n>):** talebin e-postaları (Zenweld'e bildirim,
    müşteriye "talebiniz alındı", "ücret onayınızı bekliyor" ve "talebiniz
    tamamlandı", servise "yeni talebiniz var", panelden
    yazılanlar, posta kutusundan gelen yanıtlar). **E-posta gönder:**
    alıcı talebin e-postası, konu "Servis talebiniz <kod> hakkında"
    ([25 › E-posta](#e-posta-yonetime-posta)). Eski iki hazır e-posta
    ("Servise talep bildirimi", "Servise müşteri bilgileri") kaldırıldı
    (K-134).
- Boşsa: "Henüz servis kaydı yok."
- Kayıt silinmez. Müşteri talebini Hesabım › Servis Taleplerim'de ya da
  durum sorgusunda görür; servis bilgisini servis üstlenince görür, iç
  notu ve değişiklik kaydını görmez.

Veritabanı modunda bu ekran veritabanıyla çalışır: [Veritabanı modunda Talepler ekranları](#veritabanı-modunda-talepler-ekranları).

---

## 17. Garantiler

Adres: `/yonetim/garantiler`. Açıklama: "<N> garanti kaydı · <N> geçerli".

Sitedeki Garanti Kaydı formundan gelen kayıtlar (ad soyad, e-posta, telefon,
şehir, posta kodu, adres, ürün, seri numarası; bayiden alınan makinede
fatura no, fatura tarihi, satıcı VKN ve fatura dosyası). Müşteri +12 ay
isteyemez: Force serisi Force bayisinin faturasıyla ya da Zenweld'in
doğrudan satışıyla alınıp 30 gün içinde kaydedilirse "+12 ay" kendiliğinden
işaretli gelir (KARARLAR K-166). Buradaki değişiklik müşterinin Hesabım › Garantilerim sayfasına ve
sitedeki garanti sorgulamaya anında yansır (aynı veri). Kurallar:
[IS-KURALLARI.md › 10](IS-KURALLARI.md#10-garanti).

- **Kontrol durumu** (KARARLAR K-133, K-142): Zenweld'in doğrudan sattığı
  makine **Onaylı** (fatura gerekmez); faturalı kayıt Fatura Kontrol'ün
  kararına göre **Kontrol bekliyor**, **Onaylı**, **Yeni fatura
  bekleniyor** ya da **Reddedildi** ([28](#fatura-kontrol-yonetimfatura-kontrol));
  faturalı kayıttan önce açılmış kayıtlar **Eski kayıt**. Reddedilen
  kaydın garantisi geçersizdir: bitiş sütununda "Geçersiz", "Garantisi
  devam eden" süzgecinde ve başlıktaki geçerli sayısında yer almaz.
- Garanti, fatura tarihinden sonraki 30 gün içinde kayıtta **kayıt
  gününden**, daha geç kayıtta **fatura tarihinden** başlar: başlangıç +
  ürünün garanti süresi + (istendiyse ve 30 gün içindeyse) 12 ay.
- Bitiş günü dahil garanti geçerlidir (site sorgulamasıyla aynı).

- **CSV indir** (`garanti-kayitlari.csv`; süzgece uyan kayıtların tamamı): seri no, ürün, sahibi, e-posta,
  telefon, şehir, posta kodu, adres, satıcı VKN, kontrol (Onaylı / Kontrol
  bekliyor / Eski kayıt), dayanak (doğrudan satış / fatura), fatura no,
  fatura tarihi, başlangıç, bitiş, uzatılmış (evet/hayır), kayıt tarihi.
- **Arama:** "Seri no, isim veya e-posta ara…".
- **Süzgeç:** Tüm kayıtlar / Garantisi devam eden / Süresi dolan / Uzatılmış
  garanti. "Bugün" Türkiye günüdür.
- En yeni kayıt önce; sayfa başına 50 (bkz. [Uzun listeler](#2-ortak-davranışlar)).
- **Tablo:**
  - Ürün / Seri No.
  - Sahibi: ad, e-posta, telefon; "Üye" ya da "Üye değil" (e-posta bir
    üyede kayıtlı mı; yönetici hesapları üye sayılmaz).
  - Adres: adres, posta kodu, şehir.
  - **Dayanak / Kayıt:** kontrol durumu (Onaylı, Kontrol bekliyor, Eski
    kayıt); doğrudan satışta "Doğrudan satış (fatura gerekmez)", faturalı
    kayıtta "Fatura <no> · <tarih>"; satıcı VKN; faturalı kayıtta
    **Faturayı aç** (fatura yeni sekmede açılır); karar notu varsa "Not:
    <not>"; "Kayıt: <tarih>"; garanti kayıt gününden başlamıyorsa
    "Başlangıç: <tarih>".
  - **Garanti Bitişi:** Tarih kutusu; yazarken kaydedilmez, alandan
    çıkınca ya da Enter'a basınca (tarih geçerli ve değişmişse) bir kez
    kaydedilir; kayıt yapılamazsa eski tarihe döner (7.3). Altında
    "Geçerli", "Süresi doldu" (bitiş bugünden önceyse) ya da "Geçersiz"
    (faturası reddedilmiş).
  - **Uzatılmış:** "+12 ay" kutusu. İşaretlenince bitiş tarihine 12 ay
    eklenir, kaldırılınca 12 ay çıkarılır; elle girilmiş tarih bu şekilde
    korunur. Kayıtta Force serisinin +1 yılı hak edildiyse işaretli gelir;
    yönetici istisnai durumda elle verebilir ya da kaldırabilir (K-40,
    K-166). Müşteri yeni fatura gönderirse +12 ay yeni faturaya göre
    yeniden hesaplanır.
  - Sil: "<seri no> seri numaralı kayıt silinsin mi?"
- Boşsa: "Henüz garanti kaydı yok." / "Aramanıza uygun kayıt yok."
- Ekranın altında bu kuralları hatırlatan bir not vardır (Force serisinde
  "+12 ay" kendiliğinden işaretli gelir; müşteri bunu seçemez).
- "+12 ay" eklenirken gün o ayda yoksa ayın son günü alınır: 29 Şubat 2028
  + 12 ay = 28 Şubat 2029; işaret kaldırılınca 28 Şubat 2028 olur (bkz.
  [KARARLAR.md](KARARLAR.md) K-40, K-192).

Veritabanı modunda bu ekran veritabanıyla çalışır: [Veritabanı modunda Talepler ekranları](#veritabanı-modunda-talepler-ekranları).

---

## 18. Haberler, Etkinlikler, Blog

Üçü aynı form çerçevesini ve [ortak SEO sekmesini](#2-ortak-davranışlar)
kullanır.

### Listeler

| | Haberler | Etkinlikler | Blog |
|---|---|---|---|
| Adres | `/yonetim/haberler` | `/yonetim/etkinlikler` | `/yonetim/blog` |
| Açıklama | "<N> haber listeleniyor" | "<N> etkinlik listeleniyor" | "<N> yazı listeleniyor" |
| Yeni düğmesi | Yeni Haber | Yeni Etkinlik | Yeni Yazı |
| Arama | "Haber başlığı veya özet ara…" | "Etkinlik adı, şehir veya ülke ara…" | "Yazı başlığı, kategori veya özet ara…" |
| Süzgeç | — | Tüm etkinlikler / Yaklaşan / Geçmiş | — |
| Sıralama | Yayın tarihi, yeniden eskiye | Başlangıç tarihi, yeniden eskiye | Yayın tarihi, yeniden eskiye |
| Sütunlar | Haber (kapak, başlık, /link), Yayın Tarihi, Durum | Etkinlik (logo, ad, /link), Tarih (başlangıç ve bitiş), Konum (şehir, ülke), Durum | Yazı (kapak, başlık, /link), Kategori, Yayın Tarihi, Durum |

- **Durum rozetleri:** Yayında / Yayında değil. Etkinlikte ayrıca Yaklaşan
  (bitişi bugün ya da sonra) / Geçmiş.
- **İşlem:** göz (**Yayından kaldır** / **Yayına al**), **Düzenle**, **Sil**
  (""<başlık>" silinsin mi? Bu işlem geri alınamaz."). İstek sürerken göz
  ve **Sil** düğmeleri kapanır.
- Boşsa: "Kayıt bulunamadı."
- **Yayına giriş:** "Yayında" işaretli kayıt kaydedildiği anda sitede
  görünür. Yayın tarihi yalnızca sıralama ve gösterim içindir; ileri bir
  tarih seçilse de kayıt beklemeden yayına girer. Zamanlanmış yayın yoktur
  (karar, bkz. [KARARLAR.md](KARARLAR.md)).

### Haber formu

- **Yeni:** "Duyuru, basın açıklaması veya kurumsal haber ekleyin."
- **Düzenleme:** Başlık, yayın tarihi ve **Haber sayfasını gör ↗**.
  Bulunamazsa "Haber bulunamadı."
- **Temel Bilgiler:** **Haber Başlığı** (zorunlu), **Yayın Tarihi**
  (tarih-saat; yeni kayıtta şimdi), **Yayında (aktif)**.
- **İçerik:** **Özet** ve **Haber Metni**. "Özet haber kartında, metin haber
  sayfasında görünür." Biçimli metindir.
- **Görseller:**
  - Kapak görseli: **URL Kullan**, **Dosya Yükle**, **Görseli kaldır**.
  - **Fotoğraf Galerisi:** "Kapak görselinin yanı sıra habere istediğiniz
    kadar fotoğraf ekleyebilirsiniz. Bunlar haber sayfasının altında
    görünür." **URL Ekle**, **Dosya Yükle** (çoklu), sil. Boşsa "Henüz
    fotoğraf eklenmedi."
- **SEO:** Link `/haberler/<link>`; açıklama boşsa haberin özeti.
- Kayıt: **Haberi Oluştur** / "Haber kaydedildi."
- Hatalar: "Haber başlığı zorunludur." / ""<link>" adresi "<başlık>"
  haberinde kullanılıyor."

### Etkinlik formu

- **Yeni:** "Fuar, sponsorluk veya etkinlik ekleyin. Bitiş tarihi bugünden
  ileride olan etkinlikler sitede 'Yaklaşan' filtresinde görünür."
- **Düzenleme:** "<başlangıç> — <bitiş>" ve **Etkinlik sayfasını gör ↗**.
  Bulunamazsa "Etkinlik bulunamadı."
- **Temel Bilgiler:**
  - **Etkinlik Adı** (zorunlu).
  - **Başlangıç Tarihi** ve **Bitiş Tarihi** (zorunlu; yeni kayıtta ikisi de
    bugün). Bitiş başlangıçtan önce seçilemez; başlangıç ileri alınınca
    bitiş de gerekirse ileri gelir.
  - **Mekan:** "Örn. İstanbul Fuar Merkezi".
  - **Şehir.**
  - **Ülke:** "Etkinlik sayfasındaki filtre bu alanı kullanır". Öneri
    listesi: Türkiye (varsayılan), Birleşik Arap Emirlikleri, Suudi
    Arabistan, Almanya, İtalya, Fransa, Rusya, Mısır, Irak, Azerbaycan;
    listede olmayan ülke de yazılabilir.
  - **Etkinlik Web Sitesi.** `https://` ile başlamalı ya da boş kalmalı;
    yoksa "Etkinlik web sitesi https:// ile başlamalı (boş bırakılabilir)."
  - **Yayında (aktif).**
- **Açıklamalar:** **Kısa Açıklama** (etkinlik kartında) ve **Detaylı
  Açıklama** (etkinlik sayfasında). Biçimli metindir.
- **Logo & Fotoğraflar:**
  - "Logo ve fotoğraflar için URL girebilir veya dosya
    yükleyebilirsiniz. Yüklenen dosyalar otomatik olarak küçültülüp
    WebP'ye çevrilir; boyutla uğraşmanıza gerek yok."
  - **Etkinlik Logosu:** Yüklenen logonun çevresindeki boş beyaz kenar
    kırpılır; **Logoyu kaldır**.
  - **Fotoğraf Galerisi.**
- **SEO:** Link `/etkinlikler/<link>`; açıklama boşsa kısa açıklama.
- Kayıt: **Etkinliği Oluştur** / "Etkinlik kaydedildi."
- Hatalar: "Etkinlik adı zorunludur." / "Bitiş tarihi başlangıç tarihinden
  önce olamaz." / ""<link>" adresi "<ad>" etkinliğinde kullanılıyor."

### Blog yazısı formu

- **Yeni:** "Kaydedilen yazı sitede yayınlanır."
- **Düzenleme:** "<kategori> · <tarih>" ve **Yazı sayfasını gör ↗**.
  Bulunamazsa "Yazı bulunamadı."
- **Temel Bilgiler:**
  - **Yazı Başlığı** (zorunlu).
  - **Kategori:** "Örn. Teknik Rehber, İpuçları, Bakım". Mevcut kategoriler
    öneri olarak çıkar; yeni kategori yazılabilir. Blog kategorisi ayrı bir
    liste değildir, yazının üzerindeki metindir; sitedeki kategori süzgeci
    bu metinlerden oluşur.
  - **Yazar:** Boşsa "Zenweld".
  - **Yayın Tarihi**, **Yayında (sitede görünür).**
- **İçerik:** **Özet** (yazı kartında) ve **Yazı Metni** (yazı sayfasında).
- **Kapak Görseli.**
- **SEO:** Link `/blog/<link>`; açıklama boşsa yazının özeti.
- Kayıt: **Yazıyı Oluştur** / "Yazı kaydedildi."
- Hatalar: "Yazı başlığı zorunludur." / ""<link>" adresi "<başlık>"
  yazısında kullanılıyor."

---

## 19. Hakkımızda

Adres: `/yonetim/hakkimizda`. Açıklama: "Son kayıt: <tarih-saat>".

Sitedeki `/hakkimizda` sayfasının bütün içeriği (KARARLAR K-45, K-160).
Bölümler sabit sırada on kart olarak gelir: "Bölümler sitede bu sırayla
görünür; sıraları değişmez. Boş bırakılan bölüm sitede gösterilmez."

- **Sayfayı gör**; **Kaydet** üstte ve altta (değişiklik yoksa pasif).
- "Kaydedilmemiş değişiklikler var." / "Kaydedildi. Hakkımızda sayfası
  güncellendi."
- **Hatalar:** "Sayfa başlığı zorunludur."; düğme ya da kart adresi
  sitenin içinde değilse "Bağlantı adresi sitenin içinde olmalı ve “/” ile
  başlamalı (ör. /ekipmanlar)."
- **Ortak alanlar:**
  - **Etiket:** Başlığın üstündeki küçük yazı; sitede büyük harfle
    görünür.
  - **Görselin açıklaması:** "Fotoğrafta ne olduğunu kısaca yazın; Google
    ve ekran okuyucular bu yazıyı okur."
  - **Adres** alanları: "Sitenin içindeki bir adres, “/” ile başlar (ör.
    /ekipmanlar)."
- **Listeler** (rakamlar, kartlar, yıllar, maddeler, tesisler,
  fotoğraflar, değerler, sorular):
  - Başlığın yanında "(adet / en fazla)" ve **… ekle** (sınır dolunca
    pasif).
  - Her öğede yukarı/aşağı okları ve sil (onay sorulmaz; Kaydet'e kadar
    sitede değişmez).
  - Boşsa: "Liste boş; sitede bu kısım gösterilmez."
- **Kartlar:**
  1. **Üst bölüm:** Etiket, **Başlık** (zorunlu; sayfanın ana başlığı),
     Metin, birinci ve ikinci düğmenin yazısı ve adresi, Görsel ve
     açıklaması.
  2. **Rakamlar:** Değer ("25+"), Açıklama; en fazla 8. Değeri boş satır
     kaydedilmez.
  3. **Biz kimiz:** Etiket, Başlık, Metin (boş satır yeni paragraf;
     `**kalın**`), Görsel ve açıklaması; **Vurgu kutusu** (etiket, başlık,
     metin).
  4. **Ne sunuyoruz:** Etiket, Başlık, Giriş metni, Geniş görsel ve
     açıklaması; **Kartlar** (başlık, metin, bağlantı adresi; en fazla 12).
  5. **Yolculuğumuz:** Etiket, Başlık; **Yıllar** (yıl, metin; en fazla 20).
  6. **Çözüm ortaklığı:** Etiket, Başlık, Giriş metni; **Maddeler**
     (başlık, metin; en fazla 8).
  7. **Tesislerimiz:** Etiket, Başlık, Görsel ve açıklaması; **Tesisler**
     (etiket, başlık, metin, adres; en fazla 4); **Açıklamalı fotoğraflar**
     (fotoğraf, açıklama; en fazla 6; fotoğrafı seçilmeyen kaydedilmez).
  8. **Vizyon ve misyon:** her biri için etiket ve metin.
  9. **Değerlerimiz:** Etiket, Başlık; **Değerler** (başlık, metin; en
     fazla 8).
- Soru-cevap kartı yoktur: sorular Panel › SSS'den yönetilir (KARARLAR
  K-160).

---

## 20. Sık Sorulan Sorular

Adres: `/yonetim/sss`. Açıklama: "SSS sayfasında, ürün sayfalarındaki SSS
sekmesinde ve ana sayfada (ilk 6 soru) bu sırayla görünür." Google'a
giden soru-cevap bilgisine bütün sorular girer; yalnızca SSS sayfasından
gider (KARARLAR K-123).

- **Yeni Soru** düğmesi.
- **Tablo:** Sıra (yukarı/aşağı okları, anında), Soru (altında cevabın
  başı), Konu rozeti, Düzenle, Sil ("Bu soru silinsin mi?").
- Boşsa: "Henüz soru yok."
- **Pencere:** **Konu** (Genel / Sipariş & Teklif / Garanti / Teknik),
  **Soru** (zorunlu), **Cevap** (zorunlu). Hata: "Soru ve cevap
  zorunludur." Yeni soru listenin sonuna eklenir.

### Veritabanı modunda içerik ekranları

Veritabanı modunda Haberler, Etkinlikler, Blog, Hakkımızda, Sık Sorulan
Sorular, Belgeler, Yasal Metinler, Sayfa SEO ve Görünüm veritabanıyla
çalışır (KARARLAR K-99). Kurallar
[Veritabanı modunda Satış ekranları](#veritabanı-modunda-satış-ekranları)
ile aynıdır: her açılışta ve her kayıttan sonra sunucudan okunur; aynı
kaydı iki kişi düzenlerse sonraki kaydedilmez ("Bu kayıt siz açtıktan
sonra değişti; sayfayı yenileyin."); her değişiklik işlem kaydına yazılır.
Kayıt sitede (ana sayfa dahil) hemen görünür. Farklar:

- **Görsel yükleme** (KARARLAR K-108): Haber, etkinlik ve blog
  formlarının görsel sekmesinde, galeride ve Hakkımızda'nın görsel
  alanlarında **Dosya Yükle** görseli sunucunun dosya deposuna yükler;
  galeride birden çok görsel seçilme sırasıyla eklenir. Dosya deposu
  ayarlı değilse **Dosya Yükle** yoktur; yerine "Görsel yükleme şu an
  kullanılamıyor…" notu çıkar, görsel adresi (`/images/…` ya
  da tam adres) girilir (K-101). Kayıtlı görseller görünmeye devam eder.
  Tarayıcıda tutulan dosya içeren kayıt sunucuda kaydedilmez.
- **Link:** Haber, etkinlik ya da yazının linki değişince eski adres yeni
  adrese yönlenir (sunucuda 301; K-120); aynı link iki kayda verilmez (iki yönetici aynı anda
  kaydetse de). Silinen kaydın eski adres yönlendirmeleri de silinir.
- Listeden **Yayına al / Yayından kaldır** ve **Sil** de sunucuya yazılır;
  sorun olursa listenin üstünde hata gösterilir.
- **Sık Sorulan Sorular:** Sıra okları kaydı eskitmez (sıra değişince açık
  pencere yine kaydedilir).
- **Hakkımızda** tek kayıttır: ekran açıldıktan sonra başka bir yönetici
  kaydettiyse kaydedilmez.
- **Belgeler — dosya yükleme** (KARARLAR K-108): Belge Ekle / Belgeyi
  Düzenle penceresinde **Dosya** seçilir (PDF, Word, Excel, JPG, PNG veya
  ZIP · en fazla 25 MB); **Kaydet** önce dosyayı sunucunun dosya deposuna
  yükler, sonra belgeyi kaydeder. Dosya adı (sadeleşmiş), türü ve boyutu
  yüklenen dosyadan alınır; listede ve sitede boyut görünür. Sitede
  **Görüntüle** dosyayı `/dosya/belge/…` adresinde açar (PDF ve görsel
  tarayıcıda açılır, Word, Excel ve ZIP iner). Hatalar: "Dosya seçin.",
  "Bu dosya türü yüklenemez. Yüklenebilenler: PDF, Word, Excel, JPG, PNG ya
  da ZIP." (içeriği türüne uymayan dosya da), "Dosya çok büyük; en fazla
  25 MB.", "Yüklenen dosya bulunamadı; dosyayı yeniden seçin."
  Veritabanı modunda **Sil** yalnızca kaydı siler (""<başlık>" silinsin
  mi?"); depoya yüklenen dosya depoda kalır.
- **Belgeler — dosya deposu ayarlı değilse** (K-104): pencerede dosya
  seçme yoktur; yerine **Dosya adresi** alanı ve "Dosya yükleme şu an
  kullanılamıyor; dosyanın adresini girin." notu çıkar.
  - Adres yeni belgede zorunludur; `https://` (ya da sitedeki bir yol için
    `/`) ile başlamalı ve boşluk içermemelidir: "Dosyanın adresini girin." /
    "Dosya adresi https:// ile başlamalı ve boşluk içermemeli."
  - Düzenlemede adres boş bırakılırsa mevcut dosya kalır ("Mevcut: <dosya
    adı>").
  - Başlık elle yazılmadıkça adresteki dosya adıyla (uzantısız) dolar.
  - Dosya adı ve türü adresin son parçasından alınır (`…/MSDS-ER70S-6.pdf`
    → "MSDS-ER70S-6.pdf", PDF). Boyut bilinmediği için listede ve sitede
    gösterilmez. Uzantısı olmayan adreste dosya adı başlık olur, sitede
    türü "DOSYA" yazar.
  - **Görüntüle** (panelde ve sitede) belgeyi o adreste yeni sekmede açar.
  - Sıra okları kaydı eskitmez; yalnızca belgenin kendi sayfasındaki sırayı
    değiştirir.
  - Sayfa metni (başlık ve açıklama) sayfa başına tek kayıttır.
- **Yasal Metinler:** Metin ekran açıldıktan sonra başka bir yönetici
  tarafından kaydedildiyse kaydedilmez.
- **Sayfa SEO:** Sayfa başına tek kayıttır. **Varsayılana dön** ile iki alan
  boş kaydedilirse kayıt silinir; sayfa varsayılan metne döner. Kayıt
  sürerken Düzenle düğmeleri kapalıdır.
- **Görünüm** tek kayıttır: ekran açıldıktan sonra başka bir yönetici
  kaydettiyse kaydedilmez. Renkler #RRGGBB biçiminde, puntolar tablodaki
  aralıkta olmalıdır (demo modunda da aynı denetim yapılır; [24](#24-görünüm)).

---

## 21. Belgeler

Adres: `/yonetim/belgeler`. Açıklama: "Keşfet › Diğer menüsündeki belge
sayfaları. Yüklenen belgeler sitede bu listedeki sırayla görünür."

- **Sekmeler** (belge sayılı): **MSDS** (`/msds`), **Ultimate Kaynak
  Rehberi** (`/kaynak-rehberi`), **Parti Sertifikaları**
  (`/parti-sertifikalari`).
- **Belge Ekle** açık sekmeye belge ekler.
- **Sayfa metni:** Sitedeki sayfanın **Başlık** (zorunlu) ve **Açıklama**
  alanları; kendi **Kaydet** düğmesi (değişiklik yoksa pasif) →
  "Kaydedildi"; **Sayfayı aç**.
- **Tablo:**
  - Sıra: yukarı/aşağı okları.
  - Belge: başlık; altında dosya adı ve boyutu.
  - Ürün: "Ad · Kod" ya da —.
  - Parti No (yalnızca Parti Sertifikaları'nda).
  - Durum: Yayında / Yayında değil; tıklayınca değişir.
  - **Görüntüle** (yeni sekmede açar), **Düzenle**, **Sil** (""<başlık>"
    silinsin mi? Dosya da silinir."; veritabanı modunda yalnızca
    ""<başlık>" silinsin mi?").
- Boşsa: "Bu sayfada henüz belge yok. “Belge Ekle” ile ekleyin."

**Belge Ekle / Belgeyi Düzenle penceresi:**

- **Dosya** (yeni belgede zorunlu): "PDF, Word, Excel, JPG, PNG veya ZIP · en
  fazla 25 MB". Düzenlemede "seçmezseniz mevcut dosya kalır". Seçilen ya da
  mevcut dosyanın adı ve boyutu görünür.
- **Başlık** (zorunlu): Elle yazılmadıkça seçilen dosyanın adıyla
  (uzantısız) dolar.
- **Ürün:** "İsteğe bağlı. Ziyaretçi ürün adı veya koduyla arayabilir."
  Liste ürün adına göre sıralıdır ("ad · kod"); veritabanı modunda
  veritabanındaki ürünlerdir (panelden eklenen ürün de listede).
- **Parti / Lot No** (yalnızca Parti Sertifikaları): "İsteğe bağlı.
  Ziyaretçi parti numarasıyla arayabilir."
- **Yayında (sitede görünür).**
- Kaydederken düğmede "Yükleniyor…" yazar.
- Düzenlemede yeni dosya seçilirse eskisinin yerine geçer.
- Sitede ziyaretçi belge adı, ürün adı, ürün kodu ve parti numarasıyla
  arayabilir. PDF'ler **Görüntüle** ile yeni sekmede açılır, diğer dosyalar
  **İndir** ile iner.
- Kabul edilen uzantılar: pdf, doc, docx, xls, xlsx, jpg, jpeg, png, zip.
- Hatalar:
  - "Başlık zorunludur." / "Dosya seçin."
  - "Bu dosya türü yüklenemez (.<uzantı>). Kabul edilenler: PDF, Word,
    Excel, JPG, PNG, ZIP."
  - "Dosya 25 MB'tan büyük (N MB)."
  - "Dosya kaydedilemedi: tarayıcının dosya deposu dolu ya da kapalı (gizli
    pencere)."
  - "Belge kaydedilemedi: tarayıcı deposu dolu. Değişiklik uygulanmadı."

**Demo notu:** Dosyanın kendisi tarayıcının dosya deposunda (IndexedDB),
kaydı tarayıcının yerel deposunda durur. Başka bir tarayıcıda dosya bulunmaz: "<dosya> bu
tarayıcıda bulunamadı; dosyayı yeniden yükleyin." Veritabanı modunda dosya
deposu ayarlıysa dosya sunucuya yüklenir, değilse adresi girilir:
[Veritabanı modunda içerik ekranları](#veritabanı-modunda-içerik-ekranları).

---

## 22. Yasal Metinler

Adres: `/yonetim/yasal-metinler`. Açıklama: "Alt bilgideki Politikalar &
Yasal sayfaları. Başlık ve metni düzenlemek için satıra tıklayın."

Sayfalar sabittir; eklenmez, silinmez, adresi ve sırası değişmez. Sıra alt
bilgideki sıradır:

| Sayfa | Adres |
|---|---|
| Kullanım Koşulları | `/yasal/kullanim-kosullari` |
| Garanti Koşulları | `/garanti/kosullar` |
| Gizlilik Politikası | `/yasal/gizlilik` |
| Çerez Politikası | `/yasal/cerez-politikasi` |
| KVKK Aydınlatma Metni | `/yasal/kvkk` |
| Kişisel Verilerin İşlenmesi Politikası | `/yasal/kisisel-verilerin-islenmesi-politikasi` |
| Kişisel Veri Saklama ve İmha Politikası | `/yasal/kisisel-veri-saklama-ve-imha-politikasi` |
| Fiziksel Güvenlik Süreçlerine Yönelik Aydınlatma Metni | `/yasal/fiziksel-guvenlik-aydinlatma-metni` |
| İade ve Değişim | `/yasal/iade` |
| Ön Bilgilendirme Formu | `/yasal/on-bilgilendirme-formu` |
| Mesafeli Satış Sözleşmesi | `/yasal/mesafeli-satis-sozlesmesi` |

(Sayfa adları panelde değiştirilebilir; tablodakiler başlangıç adlarıdır.)

**Önemli:** Metinlerin tamamı taslaktır; canlıya çıkmadan hukuk danışmanının
metinleriyle değiştirilmelidir.

İade ve Değişim sayfasının başındaki "İade veya Değişim Talebi işlemleriniz
için SİPARİŞLERİM menüsündeki…" yazısı sabittir; panelde görünmez ve
değiştirilemez. Panelde düzenlenen metin bu yazının altında görünür.

- **Liste:** Başlık (düzenlemeye gider), Adres (sitede yeni sekmede açılır),
  Son güncelleme, Düzenle.
- **Düzenleme:** `/yonetim/yasal-metinler/<id>`. "Yasal metin" ve **Sayfayı
  gör ↗**. Bulunamazsa "Metin bulunamadı."
  - **Metin** sekmesi (ilk açılan):
    - Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi'nde: "Satıcı, alıcı
      ve ürün tabloları siparişten otomatik doldurulur; bu metin tabloların
      altında görünür."
    - Diğerlerinde: "Metin sayfada başlığın altında görünür."
    - Biçimli metindir.
  - **Başlık** sekmesi: "Başlık sayfada ve alt bilgideki Politikalar & Yasal
    listesinde görünür. Sayfanın adresi değişmez."
  - **Değişiklikleri Kaydet** → "Metin kaydedildi."
  - Hatalar: "Başlık zorunludur." (Başlık sekmesine geçer) / "Metin
    zorunludur."

---

## 23. Sayfa SEO

Adres: `/yonetim/sayfa-seo`. Açıklama: "Sabit sayfaların Google'da ve
tarayıcı sekmesinde görünen başlığı ve açıklaması. Boş bırakılan alanda
varsayılan metin kullanılır. Bu sayfaların linkleri menüye bağlı olduğu için
değiştirilmez."

Listedeki sayfalar aramaya açık sabit sayfalardır; site haritasındaki sabit
sayfalarla aynı listedir.

| Grup | Sayfalar |
|---|---|
| Ana sayfa ve ürün bölümleri | Ana Sayfa, Force Serisi, Ekipmanlar, Güvenlik, Aksesuarlar, Dolgu Metalleri, Teklif Al |
| Keşfet | Hakkımızda, Satış Temsilcilerimiz, Bayilik Başvurusu, Haberler, Etkinlikler, Blog, Videolar, Ürün Seçici, Ultimate Kaynak Rehberi, MSDS, Parti Sertifikaları |
| Destek ve Garanti | Destek ve Garanti, İletişim, Sık Sorulan Sorular, Yetkili Bayi ve Servis Ağı, Servis Talebi, Garanti, Garanti Kaydı, Garanti Sorgulama |

- Giriş Yap, Üye Ol, Şifremi Unuttum, Yeni Şifre, Çıkış, Sepet, Ödeme,
  Arama, Hesabım ve yasal metinler aramaya kapalıdır; listede yoktur.
- Ürün, kategori, grup, haber, etkinlik ve blog sayfalarının SEO'su kendi
  formlarındadır.
- **Tablo:** Sayfa (ad ve yol), Sayfa Başlığı (altında "N/60"; aşınca
  kırmızı), Açıklama, Durum (Değiştirildi / Varsayılan), Düzenle.

**"Sayfa SEO: <ad>" penceresi:**

- **Sayfa Linki:** Kilitli. "Link sabittir; menüye ve sayfalar arasındaki
  bağlantılara bağlı."
- **Sayfa Başlığı:** Sayaç; "Boş bırakılırsa: <varsayılan başlık>".
- **Açıklama:** Sayaç; "Boş bırakılırsa varsayılan açıklama kullanılır (gri
  yazı)."
- **Google Önizlemesi.**
- **Kaydet**, **Vazgeç**, **Varsayılana dön** (alanları boşaltır; Kaydet ile
  uygulanır).

---

## 24. Görünüm

Adres: `/yonetim/gorunum`. Açıklama: "Haber, etkinlik ve blog yazılarındaki,
Hakkımızda sayfasındaki, yasal metinlerdeki ve kategori tanıtım metinlerindeki
yazıların punto ve renklerini buradan ayarlayın."

- Bilgi: "Bu ayarlar haber, etkinlik ve blog yazılarındaki, Hakkımızda
  sayfasındaki, yasal metinlerdeki (sipariş sözleşmeleri dahil) ve
  kategori/grup tanıtım metinlerindeki ara başlık, madde ve kalın vurguları
  etkiler. Sayfa başlıkları, menüler ve ürün sayfaları marka tasarımına bağlı
  olduğu için buradan değişmez."
- Yani ayarlar bütün biçimli metinlere uygulanır; sipariş sözleşmeleri Ön
  Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi'dir.

**Ayarlar:**

| Bölüm | Ayar | Aralık | Başlangıç |
|---|---|---|---|
| Ara Başlık | Punto | 14–32 px | 18 |
| Ara Başlık | Renk | renk seçici veya kod | #141619 |
| Ara Başlık | BÜYÜK HARF göster | açık/kapalı | açık |
| Vurgu Rengi | Çizgi ve madde noktası | renk | #b82429 |
| Vurgu Rengi | Başlık altı çizgi genişliği | 0–160 px, 4'er | 40 ("0 yaparsanız çizgi gizlenir.") |
| Metin | Giriş paragrafı puntosu | 14–26 px | 18 |
| Metin | Gövde puntosu | 12–22 px | 15 |
| Metin | Gövde rengi | renk | #3d4348 |
| Metin | Kalın vurgu rengi | renk | #141619 |

- **Canlı önizleme:** Kaydedilmemiş ayarlarla örnek metni gösterir.
- **Ayarları Kaydet** → "Görünüm ayarları kaydedildi."
- Hatalar (kaydedilmez):
  - "<Ara başlık rengi | Vurgu rengi | Gövde rengi | Kalın vurgu rengi>
    #RRGGBB biçiminde olmalı (örnek: #141619)." (renk kod kutusuna elle
    yanlış yazıldıysa)
  - "Punto ve genişlik değerleri <en az>–<en çok> arasında olmalı."
- **Varsayılana Dön:** Ayarları başlangıç değerlerine çeker; Ayarları Kaydet
  ile uygulanır.
- Ayarlar başka bir sekmede kaydedilirse ekran yenilenir; kaydedilmemiş
  değişiklik varsa korunur.

### Ana Sayfa Tanıtım

Adres: `/yonetim/tanitim` (menüde İçerik grubunun başında). Ana sayfanın en
üstündeki kayan sayfalar (KARARLAR K-45; sitede görünüşü:
[WEBSITE-KULLANIM.md › Ana sayfa](WEBSITE-KULLANIM.md#3-ana-sayfa); kurallar:
[IS-KURALLARI.md › 25](IS-KURALLARI.md#25-ana-sayfa-tanıtım-alanı)).
Açıklama: "Ana sayfanın en üstündeki kayan sayfalar. Sayfaların sırası,
yazıları, görselleri ve düğmeleri buradan değişir; kaydedince sitede hemen
görünür."

- Değişiklikler önce ekranda (taslakta) durur; **Değişiklikleri Kaydet** ile
  sitede geçerli olur → "Tanıtım alanı kaydedildi." **Varsayılana Dön**
  başlangıçtaki üç sayfayı (Zenweld, Force Serisi, Jasic Lazer) taslağa
  getirir; kaydedilince uygulanır.
- **Sayfalar** (solda): her satırda küçük görsel, sıra numarası, sekme adı,
  görünüm ve durum: **Yayında**, **Kapalı** ya da **Tarih dışı** (yayında ama
  yayın tarihi bugünü kapsamıyor). Satıra tıklayınca sayfa sağda açılır.
  - Sıra sürükleyerek ya da satırdaki ↑ / ↓ oklarıyla değişir.
  - **Yeni sayfa ekle:** boş bir sayfa (Ürün · koyu atölye görünümünde,
    yayında) ekler. En az 1, en fazla 5 sayfa.
- **Genel:** "Her sayfanın ekranda kalma süresi" 4–12 saniye (başlangıç 7).
- **Sayfanın düzenlenmesi** (sağda): üstte **Yayında** kutusu ve **Sayfayı
  sil** (tek sayfa kaldıysa silinemez).
  - **Yazılar:** Sekme adı* (en fazla 24 karakter; alttaki sekmede yazar,
    telefonda başlığın üstünde görünür), Başlık* (70), Metin (240).
  - **Maddeler** (isteğe bağlı, en fazla 3, her biri 40 karakter): başında
    onay işaretiyle yan yana gösterilir (Zenweld sayfasındaki gibi).
  - **Etiketler** (isteğe bağlı, en fazla 4, her biri 30 karakter): kutucuk
    şeklinde gösterilir (Jasic Lazer sayfasındaki Lazer Kaynak, Lazer
    Temizleme, Lazer Markalama gibi); telefonda gösterilmez.
  - **Düğmeler:** 1. düğme (kırmızı) yazısı* ve bağlantısı*; 2. düğme
    (çerçeveli) yazısı ve bağlantısı, boşsa gösterilmez. Bağlantı site içi
    adres (`/teklif-al`) ya da `https://…` olur.
  - **Görünüm:** Fotoğraf arka planlı (tam ekran fotoğraf, solda yazı) ·
    Ürün · koyu atölye (koyu çelik zemin, sağda ürün) · Ürün · teknik çizim
    (çizim ızgarası ve lazer çizgisi, sağda ürün).
  - **Görsel:** fotoğraf arka planlı görünümde arka plan fotoğrafı, ürün
    görünümlerinde arka planı saydam ürün fotoğrafı (PNG ya da WebP); adres
    yazılır ya da dosya yüklenir (diğer görsel alanları gibi; veritabanı
    modunda dosya deposu ayarlı değilse yalnızca adres). Ürün görünümlerinde
    ayrıca **Arka plandaki büyük yazı** (en fazla 10 harf, büyük harfe
    çevrilir; boşsa gösterilmez).
  - **Yayın tarihi** (isteğe bağlı): Başlangıç ve Bitiş; aralık dışında
    sayfa sitede kendiliğinden gizlenir (Türkiye günü, başlangıç 00:00 –
    bitiş 23:59).
- **Önizleme** (altta): tanıtım alanı sitedeki haliyle, kaydedilmemiş
  değişikliklerle; **Masaüstü** ya da **Telefon** genişliğinde. Seçili sayfa
  açık gelir, kendiliğinden dönmez; kapalı sayfalar da önizlemede görünür.
- Hatalar (kaydedilmez; hatalı sayfa seçilir):
  - "<n>. sayfa (<sekme adı>): sekme adı yazılmalı." / "… başlık
    yazılmalı." / "… görsel seçilmeli." / "… 1. düğmenin yazısı ve
    bağlantısı yazılmalı." / "… 2. düğmenin yazısı ve bağlantısı birlikte
    yazılmalı (ya da ikisi de boş kalmalı)." / "… "<adres>" bağlantısı / ile
    (site içi) ya da https:// ile başlamalı." / "… bitiş tarihi
    başlangıçtan önce olamaz."
  - "En az bir sayfa yayında olmalı."
- Veritabanı modunda kayıt sunucuya yazılır, İşlem Kaydı'na "Ana Sayfa
  Tanıtım" olarak girer ve ana sayfa hemen yenilenir; ekran açıldıktan sonra
  başka bir yönetici kaydettiyse kayıt reddedilir ("Bu kayıt siz açtıktan
  sonra değişti; sayfayı yenileyin."). Demo modunda tarayıcıya yazılır.

### Videolar

Adres: `/yonetim/videolar` (menüde İçerik grubunda, Ana Sayfa Tanıtım'ın
altında). Video kütüphanesi (KARARLAR K-125; sitede görünüşü:
[WEBSITE-KULLANIM.md › Ana sayfa](WEBSITE-KULLANIM.md#3-ana-sayfa) 9, ürün
sayfasının galerisi ve Videolar sayfası (`/videolar`); kurallar:
[IS-KURALLARI.md › 27](IS-KURALLARI.md#27-videolar)). Her video bir kez
eklenir ve Videolar sayfasında (ürünün kategorisinin altında) görünür;
"Ürün sayfasında göster" işaretliyse seçilen ürünün sayfasında,
"Ana sayfada göster" işaretliyse ana sayfada da (kategori sekmesinde)
görünür. Açıklama: "Video kütüphanesi. Her video bir kez eklenir ve
Videolar sayfasında görünür; işaretlerine göre seçilen ürünün sayfasında ve
ana sayfada da çıkar. Sitede bu sırayla görünür."

- **Ana sayfa bölüm başlığı** (zorunlu, en fazla 60 karakter; örnek veride
  "Gerçek İşler, Gerçek Kaynak") ve yanında **Başlığı Kaydet**: "Bölüm
  başlığı kaydedildi." / "Bölüm başlığı yazılmalı."
- **Liste** (sitedeki sırayla): Sıra (**yukarı taşı** / **aşağı taşı**),
  Video (dik küçük kapak, başlık ya da yoksa ürünün adı; altında "YouTube ·
  <video kimliği>" ya da "Kendi videomuz · <süre> · <genişlik×yükseklik>"),
  Ürün, Durum ("Yayında" / "Kapalı", "Ana sayfada", "Ürün sayfasında";
  kendi videomuzda
  "Hazırlanıyor…" ya da "Hazırlanamadı"), **Yeniden hazırla** (yalnızca
  hazırlanmamış kendi videomuzda), **Düzenle** ve **Sil** ("Bu video
  silinsin mi?"). Hazırlanan video varken liste 5 saniyede bir kendiliğinden
  yenilenir. Liste boşsa "Henüz video yok;
  ana sayfada video bölümü görünmez."
- **Yeni Video** / **Düzenle** penceresi:
  - **Kaynak** (yalnızca yeni videoda): **YouTube videosu** ya da **Kendi
    videomuz (dosya yükle)**. Kendi videomuz yalnızca veritabanı modunda,
    dosya deposu ve sunucuda ffmpeg varken seçilir; değilse seçenek
    kapalıdır ve altında "Kendi videolarımız şu an yüklenemiyor; YouTube
    videosu ekleyin." yazar (üç durumda da aynı; K-186).
  - **Video dosyası** (kendi videomuz; yeni videoda zorunlu): MP4, MOV,
    M4V, WebM ya da MKV, en fazla 1 GB; orijinal dosya yüklenir. Dosya
    seçilince hemen yüklenir: ilerleme çubuğu ve "Yükleniyor… %<n>
    (<boyut>)", bitince "Yüklendi: <ad> (<boyut>). Kaydedince hazırlanır."
    Yükleme bitmeden **Kaydet** basılamaz. Düzenlemede yeni dosya
    seçilmezse video aynı kalır ("Şu anki video: …"); seçilirse yeniden
    hazırlanır.
  - **YouTube linki** (YouTube videosunda zorunlu): Shorts ya da normal video linki
    (`youtube.com/shorts/…`, `youtube.com/watch?v=…`, `youtu.be/…`).
    Kaydedince linkten video kimliği alınır; ekran linki Shorts biçiminde
    gösterir.
  - **Başlık** (isteğe bağlı, en fazla 100 karakter): Boşsa ürünün adı
    kullanılır; Google'a da bu başlık gider.
  - **Ürün:** Listeden seçilir ("— Ürün yok —" seçilebilir); yayında
    olmayan ürünün yanında "(yayında değil)" yazar. Ana sayfada videonun
    yanında ürünün kartı (fotoğraf, fiyat, favori, sepete ekle) yapışık
    durur; Videolar sayfasında videonun altında ürünün adı görünür; ikisi
    de ürün sayfasını açar. Videolar sayfasında ve ana sayfada video bu
    ürünün kategorisinde durur. Ürün yayında değilse görünmez.
  - **Kapak görseli** (isteğe bağlı): URL ya da dosya yükleme (dosya
    deposu ayarlı değilse yalnızca URL); solda önizleme. Boşsa YouTube'un
    en yüksek çözünürlüklü kapak resmi (keskinliği videonun YouTube'a
    yüklendiği çözünürlüğe bağlı) ya da kendi videomuzun 1. saniyesinden
    alınan kare kullanılır. En keskin sonuç için dik (9:16), en az
    1080×1920 görsel önerilir.
  - **Ürün sayfasında göster:** İşaretlenirse video seçilen ürünün
    sayfasında, fotoğrafların yanında görünür; aynı ürünün birden çok
    videosundan yalnızca istenenler işaretlenir. Ürün seçilmeden
    işaretlenemez; ürün kaldırılınca işaret de kalkar. Yeni videoda
    işaretsiz.
  - **Ana sayfada göster** ve **Yayında** (ikisi de yeni videoda işaretli).
  - **Kaydet** / **Vazgeç**.
- Hatalar (kaydedilmez): "YouTube linki okunamadı. Videonun adresini (ör.
  https://www.youtube.com/shorts/…) yapıştırın." / "Bu YouTube videosu
  kütüphanede zaten var." / "Video dosyası seçilmeli." / "Dosya çok büyük;
  en fazla 1 GB." / "Bu dosya türü yüklenemez. Yüklenebilenler: MP4, MOV,
  M4V, WebM ya da MKV."
- **Kendi videomuzun hazırlanması:** Kaydedince sunucu videoyu web için
  hazırlar (1080p ve 720p sürüm, kapak karesi; görüntü kalitesi korunur,
  iPhone HDR renkleri dönüştürülür); süresi videonun uzunluğuna göre
  birkaç saniyeden birkaç dakikaya kadar. Hazırlanırken video sitede
  görünmez; hazırlanınca sitede hemen görünür (sunucuda yenileme anahtarı
  tanımlı değilse en geç bir dakikada). Hazırlanınca orijinal dosya silinir. "Hazırlanamadı" olursa
  **Yeniden hazırla**; orijinal yoksa "Videonun orijinal dosyası
  bulunamadı; dosyayı yeniden yükleyin." (Kurallar:
  [IS-KURALLARI.md › 27](IS-KURALLARI.md#27-videolar).)
- Veritabanı modunda video kaydı İşlem Kaydı'na "Video" (başlık ya da
  video kimliğiyle), bölüm başlığı "Ana sayfa video bölümü" olarak girer ve
  ana sayfa hemen yenilenir; ekran açıldıktan sonra başka bir yönetici
  kaydettiyse kayıt reddedilir ("Bu kayıt siz açtıktan sonra değişti;
  sayfayı yenileyin."). Demo modunda tarayıcıya yazılır.

### İşlem Kaydı (veritabanı modu)

Adres: `/yonetim/islem-kaydi` (Ayarlar › **İşlem Kaydı**). Açıklama:
"Panelde yapılan her değişiklik ve panele giriş/çıkış; en yeni önce."
Panele başarısız giriş denemeleri de yazılır: Yönetici "Bilinmiyor"
(altında denemenin IP adresi), İşlem "Başarısız giriş", Kayıt "Panel
girişi" ve yazılan e-posta; "1 alan" açılınca sonuç (E-posta ya da şifre
hatalı / Çok fazla yanlış deneme: giriş kilitli / Hesap askıda). Adresi
kapatan denemenin sonucuna "· bu adresten giriş 15 dakika kapatıldı"
eklenir; adres kapalıyken gelen denemeler yazılmaz.
(KARARLAR K-81, K-99) Kayıt yalnızca veritabanı modunda tutulur; demo
modunda ekran açılır ama tablo boştur ve "Burada listelenecek işlem kaydı
yok." yazar.

- **Süzgeçler** (**Süz** ile uygulanır; adres çubuğunda kalır, sayfa
  yenilenince ya da adres paylaşılınca aynı liste gelir):
  - Kayıt türü: Tüm kayıtlar ya da kayıtta geçen türler (Sipariş, Ürün,
    Kupon, Üye / yönetici, Yüklenen dosya…).
  - Yönetici: Tüm yöneticiler ya da kayıtta geçen yöneticiler.
  - İşlem: Ekledi, Değiştirdi, Sildi, Giriş yaptı, Çıkış yaptı, Başarısız
    giriş.
  - Başlangıç ve bitiş tarihi (Türkiye günü; iki gün de dahil).
  - Arama: "Kayıt, no ya da yönetici ara…" (kaydın adı, numarası ya da
    yöneticinin adı içinde geçen metin).
- **Tablo:** Zaman; Yönetici (altında IP adresi); İşlem; Kayıt (türü ve
  adı; kayıt silinmediyse paneldeki sayfasına bağlantı); Değişiklik.
  Ayar kayıtlarının bağlantısı ayarın yapıldığı ekranı açar: Görünüm →
  Görünüm, Stok ayarı → Stok, Ana Sayfa Tanıtım → Ana Sayfa Tanıtım,
  Ana sayfa video bölümü → Videolar; Mağaza Ayarları ile Şirket ve İletişim
  → Mağaza Ayarları.
- **Değişiklik:** "<N> alan" açılınca alanlar görünür: değiştirmede
  "eski → yeni", eklemede ve silmede kaydın hali. Uzun değerler kırpılır.
  Giriş ve çıkışta değişiklik yoktur (—).
- Sayfa başına 50 kayıt. Daha eski kayıt varsa **Daha eski kayıtlar →**;
  geri dönmek için **← En yeni kayıtlar**. Kayıt yoksa: "Kayıt yok."
- Kayıtlar değiştirilemez ve elle silinemez. 2 yıldan eski kayıtlar
  silinmek üzere ayrılmıştır (`purge_audit_log()`); bu işin her gün
  çalışması için zamanlayıcı henüz kurulmadı ([SUNUCU.md](SUNUCU.md) › 3).

---

## 25. Siteden panele gelenler

| Sitedeki form | Panelde | Başlangıç durumu |
|---|---|---|
| Ödeme (sipariş) | Siparişler | Kartta Hazırlanıyor, havalede Ödeme Bekleniyor |
| Teklif Al | Teklifler | Yeni |
| Servis Talebi | Servis Kayıtları | En yakın servis noktasında Servise atandı (nokta yoksa Talep alındı) |
| Garanti Kaydı | Garantiler | — |
| Ürün değerlendirmesi | Yorumlar | Onay bekliyor |
| Üye Ol | Üyeler | Aktif |
| İletişim | Mesajlar | Yeni |
| Bayilik Başvurusu | Bayilik Başvuruları | Yeni |
| Ürün sayfası destek sorusu | Mesajlar | Yeni |
| Bülten kaydı | — (hiçbir yere gitmez) | — |
| Şifremi Unuttum | — (hiçbir yere gitmez) | — |

- Bu formların hepsi ayrıca Zenweld'e e-posta gönderir (bülten ve şifre
  hariç); alıcı ve gönderici türün E-posta › Adresler'deki adresleridir,
  yazılmamışsa `info@zenweld.com`. **Bugün:** E-posta servisi (Resend) kurulu
  olmadığı için hiçbir e-posta gitmez ([SUNUCU.md](SUNUCU.md) › 9).
  - E-postada **Yanıtla** denince yanıt doğrudan formu dolduran kişiye gider.
  - Sipariş e-postasına T.C. kimlik no ve kart bilgisi yazılmaz.
  - İletişim, bayilik ve ürün destek formları e-posta gönderilemezse
    ziyaretçiye hata gösterir ve tekrar denenebilir. Demo modunda form
    ulaşınca kayıt tarayıcıya da yazılır; Bayilik Başvuruları ve Mesajlar
    ekranlarında **aynı tarayıcıda** görünür, durum ve not orada da çalışır
    (KARARLAR K-109).
    Veritabanı modunda bu formlar sunucuda kaydedilir; e-posta gitmese de
    form ulaşmış sayılır.
  - Her formda botlar için görünmez bir tuzak alanı vardır; onu dolduran
    gönderim e-posta olarak gelmez.
  - E-posta için sunucuda e-posta servisinin anahtarı tanımlı olmalıdır
    ([SUNUCU.md](SUNUCU.md) › 2). Demo adresinde anahtar yoksa formlar başarılı görünür ama
    e-posta gitmez.
  - Ayrıntı: [SUNUCU.md](SUNUCU.md) › 9.
- Panelden müşteriye e-posta E-posta bölümünden, Servis Kayıtları ve
  Mesajlar'daki **E-posta gönder**'den yazılır
  ([E-posta](#e-posta-yonetime-posta)).

### Bayilik Başvuruları (`/yonetim/bayilik-basvurulari`)

Menüde Bayi ve Satış Ağı grubundadır (KARARLAR K-100). Sitedeki "Bayimiz
Olun" formundan gelen başvurular. Başlık altı: "<n> başvuru · <n> yeni".
Örnek veride her durumdan bir başvuru vardır (Yeni, İnceleniyor,
Onaylandı, Reddedildi; K-176); en yeninin bildirim e-postası E-posta ›
Bayilik'te görünür.

- **Tablo:** Firma (ad, tarih-saat), Yetkili (ad, e-posta), Şehir, Durum.
  En yeni başvuru üstte; sayfa başına 50 (bkz.
  [Uzun listeler](#2-ortak-davranışlar)). Boşsa "Henüz bayilik başvurusu
  yok."
- **Satıra tıklayınca:** Vergi dairesi / no, Faaliyet alanı, Sektördeki yıl,
  Çalıştığı markalar, Showroom var mı, Servis kabiliyeti, E-posta, Telefon
  ve Not.
  - Uyarı: "Başvuru onaylanınca bayi kaydını Bayiler ekranından açın."
  - **Durum** (Yeni, İnceleniyor, Onaylandı, Reddedildi) ve iç not;
    **Kaydet** → "Kaydedildi". **E-posta gönder** e-posta programını açar
    (konu "Zenweld bayilik başvurunuz — <firma>").
- Başvuru silinmez (KARARLAR K-100).

### Mesajlar (`/yonetim/mesajlar`)

Menüde Müşteriler ve Servis grubundadır. Sitedeki iletişim formundan ve
ürün sayfasındaki destek sohbetinden gelen sorular. Başlık altı: "<n> mesaj
· <n> yeni".

- **Süzgeç:** Bütün mesajlar / İletişim formu / Ürün sorusu (adreste
  `?tur=`). Başlık altındaki sayılar bütün mesajlardır.
- **Tablo:** Kimden (ad ya da e-posta, tarih-saat), Tür, Konu / Ürün
  (iletişim formunda konu; ürün sorusunda ürün adı ve kodu), Durum. En yeni
  mesaj üstte; sayfa başına 50 (bkz. [Uzun listeler](#2-ortak-davranışlar)).
  Boşsa "Henüz mesaj yok." / "Bu türde mesaj yok."
- **Satıra tıklayınca:** Mesajın tamamı, E-posta, Telefon, Sayfa (formun
  gönderildiği sayfa; tıklayınca yeni sekmede açılır). Sayfa yalnızca
  sitenin kendi sayfasıysa bağlantıdır; değilse (eski kayıtta başka bir
  site) adres "(sitenin sayfası değil)" notuyla yazı olarak görünür (7.6).
  - **Durum** (Yeni, Okundu, Yanıtlandı) ve iç not; **Kaydet** →
    "Kaydedildi".
  - **Yazışmalar (<n>):** mesajın e-postaları ve **E-posta gönder**: alıcı
    mesajın e-postası, konu "Zenweld — <konu>" (ürün sorusunda "Zenweld —
    <ürün>"); e-posta türün (İletişim ya da Ürün Sorusu) göndericisinden
    gider ([E-posta](#e-posta-yonetime-posta)).
  - E-posta gönderilince (demo modunda "Gönderilmedi" olarak kaydedilince)
    mesaj kendiliğinden **Yanıtlandı** olur; gönderilemediyse durum
    değişmez. Veritabanı modunda bu değişiklik de işlem kaydına yazılır
    (KARARLAR K-130).
  - Mesajı üye giriş yapmışken gönderdiyse yazılan yanıt üyenin Hesabım ›
    Mesajlarım sayfasında görünür; iç not ve yanıtı yazan yöneticinin adı
    görünmez.
- Örnek veride altı mesaj var (ikisi demo bireysel üyenin, biri demo
  kurumsal üyenin; üçü yanıtlanmış).
- Mesaj silinmez (KARARLAR K-100).

### E-posta (`/yonetim/e-posta`)

Menüde Müşteriler ve Servis grubundadır (KARARLAR K-116). Sitenin
gönderdiği ve panele aldığı bütün e-postalar burada; e-posta programına
girmeden yazılır ve yanıtlanır. Açıklama: "Sitenin gönderdiği ve panele
aldığı e-postalar. Her e-posta türünün kendi yazışmaları ve adresleri
vardır."

- **Tür sekmeleri:** Sipariş · İade · Teklif · Servis · Garanti · Yorum ·
  Üyelik · İletişim · Ürün Sorusu · Bayilik · Şifre Sıfırlama · Bülten
  (adreste `?tur=`). Sekmenin altında sitenin bu türde bugün gönderdiği
  e-posta yazar (ör. Servis: "Servis talebi formu gönderilince talep
  bilgileri Zenweld'e, talebin alındığı müşteriye gider; yetkili servise
  panelden yazılır."; Üyelik: "Yeni üyelikte üyenin bilgileri Zenweld'e,
  üyeye e-posta doğrulama bağlantısı gider; kayıtlı bir e-postayla kayıt
  denenince hesabın sahibine bilgi gider."; Bülten: "Site bugün bülten e-postası
  göndermez. Kampanya e-postası için İYS kaydı ve abonelikten çıkma
  bağlantısı gerekir.") ve türün adresleri: "Gönderen: <adres> · Zenweld'e
  giden e-postanın alıcıları: <adresler>" (yalnızca müşteriye giden türlerde
  alıcı yazmaz).
- Her türde iki alt sekme: **Yazışmalar** ve **Adresler**
  (`?sekme=adresler`).

**Yazışmalar:**

- **Yeni e-posta:** Gönderen (türün göndericisi; değiştirilmez), **Kime**
  ("Birden fazla adres virgülle ayrılır."), **Konu**, **Metin**;
  **Gönder** / **Vazgeç**. Hatalar: "Alıcı adresi yazın." / "Konu yazın." /
  "E-postanın metnini yazın." / ""<adres>" geçerli bir e-posta adresi
  değil." / "En fazla 10 adres yazılabilir."
- Gönderince sonuç yazar: "E-posta gönderildi." / "E-posta gönderilemedi:
  <neden>. Kaydı Yazışmalar'da." / "E-posta servisi bu sitede ayarlı
  olmadığı için e-posta gönderilmedi; kaydı Yazışmalar'da." E-posta
  her durumda metniyle yazışmalara girer.
- Veritabanı modunda e-posta servise verildikten sonra kaydı (yazışmalar,
  işlem kaydı, mesajın durumu) yazılamazsa hata gösterilmez; "E-posta
  gönderildi. Kaydı tamamlanamadı (Yazışmalar ya da işlem kaydı). Aynı
  e-postayı yeniden göndermeyin." yazar (gidemediyse "E-posta
  gönderilemedi." / "E-posta gönderilmedi." ve aynı uyarı). Hata sunucu
  kaydına yazılır.
- **Süzgeçler:** Giden ve gelen / Giden / Gelen; Durum (Gönderildi,
  Gönderilemedi, Gönderilmedi, Geldi); başlangıç ve bitiş tarihi; arama
  ("Adres, konu, kayıt no ya da metin ara…"); **Süz**.
- **Tablo:** Zaman (altında **Giden** ya da **Gelen**; gönderen kayıttaki
  adres değilse **Gönderen farklı**); Kimden → Kime (varsa
  "Yanıt: <formu dolduranın adresi>"); Konu (altında bağlı kayıt, ör.
  "Servis talebi: <kimlik>", ekranına bağlantıyla); Durum. En yeni üstte;
  boşsa "Henüz e-posta yok."
- **Satıra tıklayınca:** gönderen kayıttaki adres değilse en üstte uyarı:
  "Gönderen kayıttaki adres değil: bu e-posta yalnızca konusundaki ya da
  metnindeki kayıt numarasıyla eşleşti. Bir değişiklik istiyorsa (adres,
  ödeme) önce kayıttaki e-posta ya da telefonla doğrulayın."; e-postanın
  metni; gelen e-postanın ekleri
  ("Ekler (posta kutusunda): <dosya adları>"; dosyalar posta kutusunda
  kalır); gelen e-postanın metni 100.000 karakterden uzunsa kesilir ve
  sonunda "[… e-postanın devamı çok uzun olduğu için alınmadı]" yazar;
  gönderilemediyse nedeni; "Panelden gönderen: <yönetici>";
  formun sayfası; **Yanıtla**. Metni saklanmadan önce gönderilmiş
  e-postada: "Bu e-postanın metni saklanmamış (metinler saklanmaya
  başlamadan önce gönderildi)."
- **Yanıtla:** Kime gelen e-postada gönderen, sitenin bildiriminde formu
  dolduran (Yanıt adresi); konu "Re: <konu>" (zaten yanıtsa aynı); metnin
  altında önceki e-posta "> " ile alıntılanır. Yanıt aynı kayda bağlanır;
  kayıt bir mesajsa mesaj "Yanıtlandı" olur (KARARLAR K-130).
- **Durumlar:** Gönderildi (e-posta servisi aldı), Gönderilemedi (servis
  hata verdi ya da ulaşılamadı), Gönderilmedi (e-posta servisi ayarlı değil
  ya da form bot tuzağına takıldı), Geldi (posta kutusundan alındı).
- **Posta kutusu (veritabanı modu):** "Posta kutusu <adres>: son okuma
  <tarih-saat>" (okunamadıysa "okunamadı: <neden>") ve **Şimdi oku** →
  "Posta kutusu okundu: <n> yeni e-posta panele alındı." Posta kutusu
  bağlı değilse: "Gelen yanıtlar şu an panele alınmıyor." (**Şimdi oku**:
  "Posta kutusu şu an okunamıyor."; bağlantı bilgileri: [SUNUCU.md](SUNUCU.md)
  › 9).
- Sayfa başına 50 e-posta (veritabanı modu); **Daha eski e-postalar →** /
  **← En yeni e-postalar**.

**Panele gelen e-postalar** (veritabanı modu): site posta kutusunu
zamanlanmış işle (5 dakikada bir) ya da **Şimdi oku** ile okur. Yalnızca şu
e-postalar alınır; gerisi posta kutusunda kalır:

1. Sitenin gönderdiği bir e-postaya yanıt (yanıt başlığı o e-postayı
   gösteriyor);
2. sitenin son 180 günde e-posta yazdığı kişiden, aynı konuyla ("Re:",
   "YNT:", "Fwd:" gibi ekler atılınca) gelen e-posta;
3. konusunda ya da metninde var olan bir kayıt numarası (SIP-, IAD-, TKL-,
   SRV-) geçen e-posta: o kaydın türüne ve kaydına bağlanır.

Sitenin kendi adreslerinden gelen e-posta (ör. info@'ya giden bildirimin
kopyası) alınmaz; aynı e-posta iki kez alınmaz. Okunan e-posta posta
kutusunda okunmamış kalır.

**Adresler:**

- "Boş bırakılan adres yerine varsayılan adres kullanılır. Gönderici adresin
  alan adı (zenweld.com) e-posta servisinde doğrulanmış olmalıdır."
- **Gönderici** ("Bu türdeki e-postalar bu adresten gider. Boşsa:
  <varsayılan>") ve Zenweld'e giden türlerde **Alıcılar** ("Sitenin Zenweld'e
  gönderdiği e-posta bu adreslere gider. Birden fazla adres virgülle
  ayrılır (en fazla 10). Boşsa: <varsayılan>"). Varsayılan adresler
  sunucudadır (`SUPPORT_FROM`, `SUPPORT_EMAIL`; yoksa info@zenweld.com);
  kutularda soluk görünür. **Kaydet** → "Kaydedildi".
- Adresler virgül, noktalı virgül, boşluk ya da satır sonuyla ayrılabilir;
  küçük harfe çevrilir, aynı adres bir kez alınır. Hatalar: "Gönderici:
  "<adres>" geçerli bir e-posta adresi değil." / "Alıcılar: …".
- Veritabanı modunda kayıt hemen geçerli olur, işlem kaydına yazılır;
  ekran açıldıktan sonra başka bir yönetici kaydettiyse kaydedilmez ("Bu
  kayıt siz açtıktan sonra değişti; sayfayı yenileyin.").

**Demo modunda:** Yazışmalar ve adresler bu tarayıcıda saklanır; örnek
yazışmalar görünür. E-posta gönderilmez: yazılan e-posta "Gönderilmedi"
olarak kaydedilir. Posta kutusu satırı ve **Şimdi oku** yalnızca veritabanı
modunda vardır.

**Veritabanı modunda:** Sitenin gönderdiği ve panelden yazılan her e-posta
metniyle kaydedilir (`email_log`; K-116); panelden yazılan e-posta işlem
kaydına da yazılır.

### Veritabanı modunda Talepler ekranları

Veritabanı modunda Teklifler, Servis Kayıtları, Garantiler, Yorumlar,
Bayilik Başvuruları ve Mesajlar veritabanıyla çalışır
(KARARLAR K-99, K-100). Kurallar
[Veritabanı modunda Satış ekranları](#veritabanı-modunda-satış-ekranları)
ile aynıdır: her açılışta ve her kayıttan sonra sunucudan okunur (listelerde
yalnızca açılan sayfa; arama ve süzgeç sunucuda yapılır); aynı kaydı iki
kişi düzenlerse sonraki kaydedilmez ("Bu kayıt siz açtıktan sonra değişti;
sayfayı yenileyin."); her değişiklik işlem kaydına yazılır.

- Yöneticinin kendi kaydı uyarı vermez: örneğin teklifin durumu seçilip
  hemen ardından iç not yazılırsa ikisi de kaydedilir.
- **Yorumlar:** Onaylanan, yayından kaldırılan, ana sayfaya alınan ya da
  silinen yorum sitede (ürün sayfası ve ana sayfa şeridi) hemen değişir.
  Ana sayfa sınırı (10) aynı anda işaretleyen iki yönetici için de geçerlidir.
- **Garantiler:** "+12 ay" kayıttaki güncel bitiş tarihine 12 ay ekler ya da
  çıkarır. Geçersiz tarihte: "Geçerli bir tarih girin."
- Kayıt başka bir sekmede silinmişse: "Kayıt bulunamadı; sayfayı yenileyin."
- Garantiler ekranındaki "Üye" rozeti veritabanındaki üyelerden gelir;
  ürün ve kategori adları sitenin katalogundan.
- **Servis Kayıtları:** atama, durum ve iç not sunucuda kaydedilir;
  değişiklik kaydına ve işlem kaydına "Yönetici · <ad>" olarak yazılır.
  Atanan servise "yeni talebiniz var" e-postası sunucudan gider. Servis
  noktaları ve sayfadaki makinelerin garanti kayıtları sunucudan okunur.

---

## 26. Bütün panel adresleri

| Adres | Ekran |
|---|---|
| `/yonetim/giris` | Giriş |
| `/yonetim` | Panel (ana sayfa) |
| `/yonetim/siparisler` | Siparişler |
| `/yonetim/siparisler/<id>` | Sipariş detayı |
| `/yonetim/teklifler` | Teklifler |
| `/yonetim/iade-talepleri` | İade Talepleri |
| `/yonetim/kuponlar` | Kuponlar |
| `/yonetim/kuponlar/yeni` | Yeni kupon |
| `/yonetim/kuponlar/<id>` | Kupon düzenleme ve kullanımları |
| `/yonetim/magaza` | Mağaza Ayarları |
| `/yonetim/urunler` | Ürünler |
| `/yonetim/urunler/yeni` | Yeni ürün |
| `/yonetim/urunler/<id>` | Ürün düzenleme |
| `/yonetim/kategoriler` | Kategoriler |
| `/yonetim/kategoriler/yeni?grup=<id>` | Yeni kategori |
| `/yonetim/kategoriler/<id>` | Kategori düzenleme |
| `/yonetim/kategoriler/grup/yeni?bolum=<bölüm>` | Yeni grup |
| `/yonetim/kategoriler/grup/<id>` | Grup düzenleme |
| `/yonetim/secenekler` | Seçenek Tanımları |
| `/yonetim/stok` | Stok Matrisi › Bayi ve Satıcılar |
| `/yonetim/stok?sekme=urun[&urun=<id>]` | Stok Matrisi › Ürün Bazında |
| `/yonetim/stok?kaynak=dealer:<id>` / `retailer:<id>` | Kaynağın stok sayfası |
| `/yonetim/yorumlar` | Yorumlar |
| `/yonetim/bayiler` | Bayiler |
| `/yonetim/bayilik-basvurulari` | Bayilik Başvuruları |
| `/yonetim/saticilar` | Online Satıcılar |
| `/yonetim/satis-temsilcileri` | Satış Temsilcileri |
| `/yonetim/uyeler` | Üyeler |
| `/yonetim/servis-talepleri` | Servis Kayıtları |
| `/yonetim/yedek-parcalar` | Yedek Parça ve Şemalar |
| `/yonetim/fiyat-listeleri` | Fiyat Listeleri |
| `/yonetim/garantiler` | Garantiler |
| `/yonetim/seri-numaralari?ara=…&durum=…&sayfa=…` | Teknik Servis › Seri Numaraları (yalnızca demo modu; canlıda "Sayfa bulunamadı") |
| `/yonetim/fatura-kontrol` | Teknik Servis › Fatura Kontrol |
| `/yonetim/servis-hesaplari` | Teknik Servis › Servis Hesapları |
| `/yonetim/mesajlar` | Mesajlar |
| `/yonetim/e-posta?tur=<tür>[&sekme=adresler]` | E-posta (Yazışmalar / Adresler) |
| `/yonetim/haberler`, `/yeni`, `/<id>` | Haberler |
| `/yonetim/etkinlikler`, `/yeni`, `/<id>` | Etkinlikler |
| `/yonetim/blog`, `/yeni`, `/<id>` | Blog |
| `/yonetim/hakkimizda` | Hakkımızda |
| `/yonetim/sss` | Sık Sorulan Sorular |
| `/yonetim/belgeler` | Belgeler |
| `/yonetim/yasal-metinler` | Yasal Metinler |
| `/yonetim/yasal-metinler/<id>` | Yasal metin düzenleme |
| `/yonetim/sayfa-seo` | Sayfa SEO |
| `/yonetim/gorunum` | Görünüm |
| `/yonetim/tanitim` | Ana Sayfa Tanıtım |
| `/yonetim/videolar` | Videolar |
| `/yonetim/islem-kaydi` | İşlem Kaydı (veritabanı modu) |

---

## 27. Bilinen durumlar

Bugünkü panelde bilinen, karar bekleyen ya da sonraya bırakılmış durumlar:

- **Ürün formunda olmayan alan — kaynak yöntemi (MIG, TIG, MMA…):** Ürün
  Seçici ve aramadaki yöntem eşleşmesi bu alana bakar; panelden eklenen ürün
  Ürün Seçici'de çıkmaz (bkz.
  [WEBSITE-KULLANIM.md › Bilinen durumlar](WEBSITE-KULLANIM.md#25-bilinen-durumlar)).
- **Ayrı ürünü seçeneğe dönüştürme:** Eski ayrı ürünün linkini bir seçeneğe
  yönlendirme bugün yalnızca örnek veride var; panelde bunu yapan bir
  işlem yok ([YAPILACAKLAR.md](YAPILACAKLAR.md)).
- **Müşteriye bildirim:** Sipariş, teklif, servis ve garanti durumları
  değişince müşteriye e-posta gitmiyor.
- **Ürün açıklaması biçimsiz:** Detaylı Açıklama sitede düz metin, tek
  paragraf basılıyor; `##`, `- `, `**` ve boş satır çalışmıyor. Açıklama
  sekmesi açılmadan sayfanın HTML'inde de bulunmuyor. Düzeltilmesi
  [YAPILACAKLAR.md](YAPILACAKLAR.md) › SEO › A2'de.
- **Havale süresi:** Süresi dolan havale siparişleri iki modda da sipariş
  ekranları açılınca iptal ediliyor; günlük zamanlanmış iş henüz yok
  ([YAPILACAKLAR.md](YAPILACAKLAR.md) › Online satış 7).
- **Demo sınırları:** Yetki kontrolü tarayıcıda; bütün veri tarayıcının
  yerel deposunda (yüklenen görseller kaydın içinde `data:` adresi olarak,
  belgeler tarayıcının dosya deposunda, IndexedDB). Ayrıntı:
  [1 › Demo notu](#1-giriş-ve-panel-çerçevesi) ve README › Demo ve
  veritabanı modu.

---

## 28. Teknik Servis

Teknik servis modülünün paneldeki bölümü (KARARLAR K-131). Modülün özeti,
aşamaları ve kalan işler: [TEKNIK-SERVIS.md](TEKNIK-SERVIS.md). Menüdeki
Teknik Servis grubunda bugün **Servis Kayıtları**
([16](#16-servis-kayıtları)), **Fatura Kontrol**, **Yedek Parça ve
Şemalar**, **Fiyat Listeleri** ve **Servis Hesapları** vardır; demo modunda ayrıca salt okunur
**Seri Numaraları** listesi durur.
Yedek parçalar ve patlatılmış şemalar, fiyat listeleri, parça siparişleri
ve analiz (parça değişim raporu dahil) sonraki aşamalarda eklenir; değişim
nedenleri sabit listedir, panelden düzenlenmez (K-140, K-141). Analizi yalnızca Zenweld görür ve bu grubun altında olacaktır
(K-135).

### Seri Numaraları (`/yonetim/seri-numaralari`; yalnızca demo modu)

**Canlıda (veritabanı modunda) bu ekran yoktur:** menüde görünmez, adres
"Sayfa bulunamadı" açar. SAP'tan okunan seri numaraları sistemin arka plan
verisidir; garanti kaydı ve servis kullanır (sahibinin kararı, KARARLAR
K-132). Demo modunda örnek kayıtlar burada **salt okunur** listelenir.
Kurallar:
[IS-KURALLARI.md › Makine seri numaraları](IS-KURALLARI.md#29-makine-seri-numaraları).

Açıklama: "<N> seri numarası · <N> eşleşmeyen".

- Üstteki not: "Kayıtlar SAP satış kayıtlarından okunur; bu ekrandan
  değiştirilmez. Garanti kaydı ve servis bu listeyi kullanır. Ürünü sitede
  bulunamayan kayıt “Eşleşmeyen” listesinde durur."
- Ekleme, düzenleme, silme, dosya yükleme ve eşleştirme düğmesi yoktur.
- **Arama:** "Seri no, ürün kodu, alıcı veya VKN ara…" (seri numarası,
  kalem kodu ve adı, alıcının adı ve vergi numarası, belge numarası).
- **Durum süzgeci:** Tüm kayıtlar / Eşleşmeyen (ürünü sitede bulunamayan)
  / Bayiye satılan / Son kullanıcıya satılan. Arama, durum ve sayfa adres
  çubuğunda durur; sayfa başına 50 kayıt, yeniden eskiye
  ([2](#2-ortak-davranışlar)).
- **Tablo:**
  - Seri No.
  - Ürün: sitedeki ürünün adı, altında SAP kalem kodu. Ürün bulunamadıysa
    **Ürün eşleşmedi** ve SAP'taki kalem adı.
  - Çıkış: Zenweld'den çıkış tarihi.
  - Alıcı: tür (**Bayi** ya da **Son kullanıcı**) ve ad (bayi Bayiler'de
    kayıtlıysa oradaki adı, değilse SAP'taki adı); altında VKN ve site
    sipariş numarası.
  - Belge: SAP belge numarası.
- Boşsa: "Henüz seri numarası yok." Arama sonuç vermezse: "Aramanıza uygun
  kayıt yok."
- Örnek veride 65 seri numarası vardır (1'i eşleşmeyen).

### Fatura Kontrol (`/yonetim/fatura-kontrol`)

Faturayla yapılmış garanti kayıtlarının kontrolü (adım 2.3; KARARLAR
K-133, K-142). Teknik servis panelinde merkez servis de aynı ekranı
kullanır (`/teknik-servis/fatura-kontrol`). Kurallar:
[IS-KURALLARI.md › 10](IS-KURALLARI.md#10-garanti).

- **Süzgeç düğmeleri** (sayılarıyla): Kontrol bekleyenler (varsayılan, en
  eski kayıt önce; açık servis talebi olan makine en üstte ve "Servis
  talebi var" yazar, K-143), Yeni fatura beklenenler, Reddedilenler,
  Onaylananlar, Tümü (son karar önce). Zenweld'in doğrudan satışı ve eski kayıtlar
  listede yoktur.
- **Tablo:** Ürün / Seri No; Müşteri (ad, kayıt tarihi); Fatura (no ·
  tarih, satıcı VKN); Uyarı (sayısı ya da "Yok"); Durum; **İncele**.
- Boşsa: "Kontrol bekleyen fatura yok." / "Bu süzgece uyan kayıt yok."
- **İncele** kaydı listenin üstünde açar (**Kapat** ile kapanır):
  - Solda fatura (PDF ya da fotoğraf) çerçevede; altında **Faturayı yeni
    sekmede aç**.
  - Sağda **Müşterinin yazdıkları** (ad soyad, e-posta, telefon, adres,
    model, fatura no ve tarihi, satıcı VKN, **Satıcı**: VKN bir Force
    bayisininse "Force bayisi: <ad>", değilse "Force bayisi değil"
    (KARARLAR K-166), kayıt, garanti başlangıcı–bitişi; +12 ay varsa
    "(+12 ay)"), **SAP satış kaydı** (model, Zenweld'den çıkış,
    alıcı ve türü, alıcı VKN, SAP belge no, varsa site siparişi; kayıt
    yoksa "Bu seri numarası satış kayıtlarında yok.") ve **Sistemin
    uyarıları**.
  - **Karar:** son karar varsa "Son karar: <durum> · <kim> · <ne zaman> —
    “<not>”". Not kutusu (ret nedeni ya da müşteriden istenen; müşteri
    görür; en fazla 500 karakter) ve **Onayla**, **Yeni fatura iste**,
    **Reddet**. Ret ve yeni fatura isteminde not yoksa hata verir.
    Kaydedilince "Karar kaydedildi: <durum>." yazar.
- Veritabanı modunda veri her açılışta ve her karardan sonra sunucudan
  okunur; karar işlem kaydına yazılır, ekran açıldıktan sonra kayıt
  değiştiyse kaydedilmez ("sayfayı yenileyin").

### Yedek Parça ve Şemalar (`/yonetim/yedek-parcalar`)

Yedek parça listesi ve modellerin patlak şemaları (KARARLAR K-140, K-147,
K-151). Bugün sembolik örnekle doludur. Yedek parça listesi ve şema
numaraları Excel dosyasıyla yüklenir; şema görseli ve numaraların yeri
**Modele göre** bölümünde girilir. Parçalar tek tek düzenlenmez.
Kurallar:
[IS-KURALLARI.md › 30](IS-KURALLARI.md#30-yedek-parça-ve-maliyet-listesi).

Açıklama: "<N> parça · <N> patlak şema".

- Üstteki not: "Bugünkü parça ve şema sistemi denemek için sembolik
  örnektir. Gerçek yedek parça listesi, fiyatlar, modeller ve şema
  numaraları aşağıdan Excel dosyasıyla yüklenir; şemaların görselleri ve
  numaraların yerleri “Modele göre” bölümünden girilir. Yüklenince
  değerler hemen veritabanına yazılır."
- **Excel'le yükle:** sütunların açıklaması, **Şablonu indir (CSV)**
  (başlık ve ilk parçadan örnek satır) ve dosya seçme. Dosya seçilince
  önizleme: "<dosya>: <N> yeni parça, <N> güncellenecek, <N> değişmeyecek,
  <N> hatalı satır". Hatalı satırlar "<N>. satır: <sorun>" diye listelenir
  (en çok 20) ve "Hataları düzeltip dosyayı yeniden seçin; hatalı dosya
  yüklenmez." yazar. Hata yoksa **Yükle**; sonra "Yüklendi: <N> yeni
  parça, <N> güncellendi, <N> değişmedi." Kurallar: [IS-KURALLARI.md ›
  30](IS-KURALLARI.md#30-yedek-parça-ve-maliyet-listesi). Veritabanı
  modunda yükleme işlem kaydına "Excel yüklemesi" olarak yazılır.
- **Şema numaralarını Excel'le yükle:** sütunların açıklaması (Model,
  Şema Adı, Numara, Parça Kodu), **Şablonu indir (CSV)** (başlık ve bir
  şemadan örnek satır; dosya adı `sema-numaralari-sablonu.csv`) ve dosya
  seçme. Önizleme: "<dosya>: <N> yeni şema, <N> numara eklenecek, <N>
  numaranın parçası değişecek, <N> değişmeyecek, <N> hatalı satır" ve
  "Açılacak şemalar: <model> · <şema>, …". Hatalı satırlar parça
  yüklemesindeki gibi listelenir; hatalı dosya yüklenmez. **Yükle**
  sonrası: "Yüklendi: <N> yeni şema, <N> numara eklendi, <N> numaranın
  parçası değişti, <N> değişmedi. Görselleri ve numaraların yerlerini
  aşağıda “Modele göre” bölümünden işaretleyin." Veritabanı modunda
  işlem kaydına "Excel yüklemesi" (şemalar) olarak yazılır.
- **Parçalar** tablosu: Kod, Ad, Fiyat (KDV dahil), Kullanıldığı modeller
  ("<N> model"; tıklayınca modellerin adları açılır). Boşsa "Henüz yedek
  parça yok."
- **Modele göre:** model seçilir (Ekipmanlar'daki makineler ve parçası ya
  da şeması olan ürünler); o modelin patlak şemaları ve parçaları
  görünür. Şeması yoksa "Bu modelin patlak şeması yok.", parçası yoksa
  "Bu modelde kayıtlı parça yok."
  - **Şema ekle:** "Yeni şemanın adı" (örn. Gövde, Ön panel) ve **Şema
    ekle** → "“<ad>” şeması eklendi; görselini yükleyin."
  - Her şemanın kutusunda adı ve "<N> numara · <N> yeri işaretli" (görseli
    yoksa "· görsel yüklenmedi (servis bu şemayı görmez)"); **Görsel
    yükle** / **Görseli değiştir** (dosya seçilir; "Şemanın görseli
    kaydedildi."), **Adını değiştir** (Kaydet / Vazgeç), **Şemayı sil**
    ("“<ad>” şeması numaralarıyla birlikte silinsin mi?"). Veritabanı
    modunda dosya deposu ayarlı değilse görsel düğmesi yerine
    yüklemenin kapalı olduğu yazar.
  - Görsel yoksa yerinde "Görsel yüklenmedi" yazar. Görselde fare bir
    numaranın üzerine gelince önizleme çıkar: numara, ad, kod, fiyat.
  - Numaralar tablosu: Numara, Parça (kod ve ad; parça modelin listesinde
    değilse "Parça bu modelin parça listesinde yok."), Yeri ("İşaretli" /
    "İşaretlenmedi"), **Yerini işaretle** / **Yerini değiştir** (yalnızca
    görsel varken), **Sil** ("<N> numarası şemadan silinsin mi?"). Boşsa
    "Şemada numara yok."
  - **Yerini işaretle:** görselin çerçevesi kırmızı olur ve "<N>
    numarasının yerini işaretlemek için görselde parçanın üzerine
    tıklayın." yazar (**Vazgeç**). Görsele tıklanınca yer kaydedilir:
    "<N> numarasının yeri kaydedildi."
  - **Numara ekle:** Numara (boşsa sıradaki numara) ve Parça (modelin
    parçaları). Görsel varsa eklenen numaranın yerini işaretleme hemen
    başlar: "<N> numarası eklendi; yerini görsele tıklayarak işaretleyin."
  - Her değişiklik hemen kaydedilir; veritabanı modunda işlem kaydına
    yazılır (eklenen, silinen, parçası ya da yeri değişen numaralar) ve
    ekran açıldıktan sonra başkası şemayı değiştirdiyse kaydedilmez.
- Örnek veride 1 parça ("Dijital panel", YP-0001, 1.000 ₺) bütün
  makinelerde; sembolik şema ("1") yalnızca ForceMIG 200'de vardır
  (K-176).
- Veritabanı modunda parçalar, modelleri ve şemalar her açılışta
  veritabanından okunur; şema görseli dosya deposuna yazılır.

### Fiyat Listeleri (`/yonetim/fiyat-listeleri`)

Teknik servisin ücretleri (KARARLAR K-146, K-150). Açıklama: "İşçilik,
kurulum ve yol ücreti · tutarlar TL, KDV dahil". Kurallar:
[IS-KURALLARI.md › 31](IS-KURALLARI.md#31-servis-fiyat-listeleri).

- Üstteki not: "Bugünkü fiyatlar sistemi denemek için örnektir;
  Zenweld'in fiyatlarıyla değiştirin. Fiyatlar servisin iş kaydında ve
  hakedişinde kullanılacak."
- **İşçilik (işlem başına):** tablo İşlem, Müşteri fiyatı, Servis
  hakedişi, Durum (Aktif / Pasif), **Düzenle**, **Sil** ("“<ad>” işlemi
  fiyat listesinden silinsin mi?"). **İşlem ekle** penceresi: İşlem adı,
  Müşteri fiyatı (₺), Servis hakedişi (₺), "Aktif (yeni işte
  seçilebilir)". Hatalar: "İşlemin adını yazın.", "Bu adla bir işlem
  var.", "Fiyatlar 0 ya da daha büyük bir tutar olmalı (en çok iki kuruş
  hanesi)." Boşsa "Henüz işlem yok."
- **Kurulum (modele göre):** Ekipmanlar'daki her makinenin satırında
  müşteri fiyatı ve servis hakedişi kutuları ve **Kaydet** (yalnızca
  değişen satırda açık). Fiyatı girilmemiş modelde "—" yazar. Kaydedilince
  "<model> kurulum fiyatı kaydedildi."
- **Yol ücreti:** "Km ücreti (₺/km)" ("Km gidiş-dönüş sayılır; bütün
  servislerde aynıdır.") ve **Kaydet**; altında: yalnızca servis müşterinin
  adresine gidince çıkar, müşteri makineyi getirirse çıkmaz, garantili işte
  Zenweld öder, km'yi sistem Google Haritalar ile hesaplayacak.
- Tutarlar Türkçe yazımla girilir ("1.250,50"); ekranda "₺1.250,50".
- Veritabanı modunda her açılışta ve her kayıttan sonra veritabanından
  okunur; ekran açıldıktan sonra değişen kayıt kaydedilmez ("Bu kayıt siz
  açtıktan sonra değişti; sayfayı yenileyin."); her değişiklik işlem
  kaydına yazılır.

### Servis Hesapları (`/yonetim/servis-hesaplari`)

Açıklama: "<N> hesap · <N> giriş yapabiliyor".

Teknik servis paneline (`/teknik-servis`) girecek hesaplar ve servislerin
teknisyen isimleri. Hesabı yalnızca yönetici açar; servisler kendileri üye
olamaz. Kurallar:
[IS-KURALLARI.md › Teknik servis hesapları](IS-KURALLARI.md#28-teknik-servis-hesapları).

- **Giriş sayfasını gör:** `/teknik-servis/giris` (yeni sekme).
- **Hesap ekle** düğmesi.
- **Tablo** (önce merkez servis, sonra yetkili servisler; kullanıcı adına
  göre):
  - Kullanıcı adı.
  - Servis: servis noktasının adı (merkez serviste "Zenweld Merkez
    Servis", yetkili serviste bayinin adı); altında hesap türü ve ilçe /
    il.
  - Yetkili kişi; altında e-posta.
  - Son giriş: tarih-saat ya da "Henüz giriş yapmadı".
  - Durum: **Aktif**, **Askıda** ya da **Yetkili servis değil** (bağlı
    bayi Bayiler'de artık "Yetkili Servis" türünde değil; hesap giremez).
  - Düzenle, Sil.
- Giriş yapamayan hesabın satırı soluk görünür.
- **Sil:** "<kullanıcı adı> hesabı silinsin mi? Bu hesapla artık giriş
  yapılamaz."
- Boşsa: "Henüz servis hesabı yok."

**Yeni Servis Hesabı / Hesabı Düzenle penceresi:**

- **Hesap türü** (zorunlu): Yetkili Servis / Merkez Servis.
- **Servis noktası** (yalnızca Merkez Servis türünde; 3. aşama, KARARLAR
  K-143): Adres, İl, İlçe, Telefon, Enlem ("ör. 41.0703"), Boylam ("ör.
  28.7966"). Not: "Talepler en yakın servis noktasına atanır; merkez servis
  de bu sıralamadadır. Konum (enlem ve boylam) girilmezse merkeze uzaklık
  bilinmez: merkez yalnızca aynı ildeki taleplerde ya da başka nokta
  kalmazsa atanır." Enlem ve boylam birlikte girilir (virgül de yazılabilir);
  yalnızca biri ya da sayı olmayan değer kaydedilmez: "Konum enlem ve
  boylamla birlikte girilmeli (ör. 41.0703 ve 28.7966)." Merkez servisin
  yeri ilk aktif merkez servis hesabından okunur; örnek veride İstanbul /
  Başakşehir (İkitelli O.S.B.). Müşteri servis üstlenince bu adresi ve
  telefonu görür.
- **Yetkili servis** (yalnızca Yetkili Servis türünde, zorunlu): Bayiler'de
  türü "Yetkili Servis" olan kayıtlar ("<ad> — <ilçe> / <il>"), ada göre.
- **Kullanıcı adı** (zorunlu): 3–32 karakter; küçük harf, rakam, nokta,
  tire, alt çizgi. Büyük harf yazılırsa küçültülür.
- **Yetkili kişi** (zorunlu): hesabı kullanan kişi.
- **E-posta** (zorunlu): "Şifre sıfırlama bağlantısı bu adrese gider;
  girişte sorulmaz". Küçük harfle saklanır.
- **Şifre:** yeni hesapta zorunlu, en az 8 karakter. Düzenlemede alanın adı
  "Yeni şifre"dir; boş bırakılırsa şifre değişmez. Şifre ekrana geri
  gelmez. Servis ilk girişten sonra kendi şifresini belirleyebilir.
- **Hesap açık (giriş yapabilir):** işaret kaldırılırsa hesap **Askıda**
  olur.
- Hatalar:
  - "Kullanıcı adı, yetkili kişi ve e-posta zorunludur."
  - "Kullanıcı adı 3–32 karakter olmalı; yalnızca küçük harf (a–z), rakam,
    nokta, tire ve alt çizgi içerebilir."
  - "Bu kullanıcı adı başka bir hesapta kullanılıyor."
  - "E-posta adresi geçersiz görünüyor."
  - "Yetkili servis hesabı için Bayiler'deki yetkili servisi seçin."
  - "Seçilen kayıt bir yetkili servis değil (Bayiler'de “Yetkili Servis”
    türü)."
  - "Yeni hesap için şifre belirleyin."
  - "Şifre en az 8 karakter olmalıdır."

**Teknisyenler** (aynı ekranın altında):

- "Teknisyen giriş yapmaz; servis iş kaydında seçilen bir isimdir. Pasif
  teknisyen yeni kayıtta seçilemez."
- **Servis** listesi: "Zenweld Merkez Servis" ve yetkili servisler. Seçilen
  servisin teknisyenleri ada göre listelenir.
- **Teknisyen ekle:** Ad Soyad (zorunlu) ve "Aktif (yeni kayıtta
  seçilebilir)".
- Satırda: ad, **Aktif / Pasif** (tıklayınca değişir), Düzenle, Sil
  ("<ad> teknisyen listesinden silinsin mi?").
- Hatalar: "Teknisyenin adını yazın.", "Bu serviste aynı adla bir teknisyen
  var." (büyük/küçük harf farkı gözetilmez; aynı ad başka serviste
  olabilir).
- Boşsa: "Bu serviste teknisyen yok."
- Teknisyenleri bugün yalnızca yönetici düzenler; servis kendi panelinde
  listeyi görür.

**Veritabanı modunda:**

- Ekran veritabanından okur ve yazar (`/api/yonetim/teknik-servis`);
  kurallar sunucuda yeniden denetlenir, her değişiklik İşlem Kaydı'na
  düşer.
- Şifre sunucuda özetlenir; ekrana, tarayıcıya ve işlem kaydına gitmez
  (işlem kaydında yalnızca "şifre değiştirildi" yazar).
- Panelden şifre değiştirilince hesabın açık oturumları kapanır, yanlış
  şifre kilidi kalkar. Askıya alınan ya da silinen hesabın açık oturumu bir
  sonraki istekte geçersiz olur.
- Aynı kaydı iki yönetici düzenlerse sonra kaydeden uyarı alır ("Bu kayıt
  siz açtıktan sonra değişti; sayfayı yenileyin.").

**Demo notu:** Demo modunda hesaplar tarayıcıda durur; panelde açılan hesap
yalnızca o tarayıcıda giriş yapabilir. Şifre basit bir özetle saklanır;
gerçek güvenlik değildir.
