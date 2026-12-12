# Kararlar — Ne Karar Verildi ve Neden

Site ve panel için sahibiyle alınmış kararlar ve nedenleri. Amaç: aynı
konular baştan tartışılmasın; yeni bir geliştirme oturumu (Claude dahil)
bu kararları "hata" sanıp "düzeltmeye" kalkmasın.

- Bir karar değişecekse **önce sahibine sorulur**.
- Değişen kararın eski hali kısaca kalır ve "**Değişti → K-xx**" diye
  işaretlenir.
- Kararı verilmiş ama henüz uygulanmamış değişiklik "**Değişecek →
  K-xx**" diye işaretlenir; uygulanana kadar eski karar geçerlidir,
  uygulanınca işaret "Değişti" olur.
- K numaraları değişmez; koddaki ve diğer belgelerdeki notlar bu
  numaralara bakar. Yeni karar sıradaki numarayı alır (bugün son verilen
  numara K-196; yeni karar K-197'den başlar). K-111, K-112, K-113 ve K-129
  kullanılmaz (K-111, K-113 ve K-129 kaldırıldı, K-112 K-47'ye katıldı);
  bu numaralar yeniden verilmez.
- Burada yalnızca karar ve nedeni yazar. Nasıl çalıştığı:
  [WEBSITE-KULLANIM.md](WEBSITE-KULLANIM.md),
  [ADMIN-KULLANIM.md](ADMIN-KULLANIM.md),
  [IS-KURALLARI.md](IS-KURALLARI.md), [VERITABANI.md](VERITABANI.md),
  [SUNUCU.md](SUNUCU.md), [STOK.md](STOK.md).
- Henüz karar verilmemiş konular ve şirketten öğrenilecekler:
  [PLAN.md](PLAN.md) › 2 ve 7.

---

## İçindekiler

1. [Genel](#1-genel) — K-01–K-04, K-83, K-102, K-165, K-185, K-186, K-191, K-195, K-196
2. [Katalog ve ürün](#2-katalog-ve-ürün) — K-05–K-12, K-69, K-71–K-78, K-118, K-161
3. [Ürün seçenekleri](#3-ürün-seçenekleri) — K-13–K-19, K-70, K-126
4. [Satış, ödeme ve teklif](#4-satış-ödeme-ve-teklif) — K-21–K-27, K-64, K-65, K-79, K-80, K-85, K-86, K-97, K-179, K-180, K-182
5. [Stok ve SAP; bayiler ve online satıcılar](#5-stok-ve-sap-bayiler-ve-online-satıcılar) — K-20, K-28–K-33, K-82, K-84, K-93, K-136, K-181
6. [Üyelik ve hesap](#6-üyelik-ve-hesap) — K-34–K-37, K-68, K-94–K-96, K-183, K-184
7. [Garanti ve servis](#7-garanti-ve-servis) — K-38–K-41, K-117, K-119, K-131–K-135, K-139–K-159, K-166, K-167, K-169, K-178, K-190, K-192
8. [İçerik](#8-i̇çerik) — K-42–K-47, K-114, K-115, K-163, K-164, K-125, K-160, K-174, K-187, K-189
9. [Formlar, yasal metinler ve e-posta](#9-formlar-yasal-metinler-ve-e-posta) — K-48–K-51, K-98, K-100, K-104, K-116, K-128, K-130, K-171, K-172
10. [Arama motorları ve adresler](#10-arama-motorları-ve-adresler) — K-52–K-56, K-120, K-121, K-123, K-124, K-188, K-194
11. [Panel](#11-panel) — K-57–K-61, K-99, K-101, K-103, K-105, K-109
12. [Sunucu ve veritabanı](#12-sunucu-ve-veritabanı) — K-81, K-87, K-88, K-90–K-92, K-108, K-122, K-170, K-176, K-193
13. [Çalışma şekli ve belgeler](#13-çalışma-şekli-ve-belgeler) — K-62, K-63, K-66, K-67, K-89, K-106, K-107, K-110, K-127, K-137, K-138, K-162, K-168, K-173, K-175, K-177

---

## 1. Genel

### K-01 · Site ve panel yalnızca Türkçe
- İngilizce tamamen kaldırıldı: adreslerde dil öneki ve dil seçici yok,
  verilerde İngilizce alan yok. Eski `/tr/...` ve `/en/...` adresleri 404
  verir.
- Bilerek kalanlar: ana sayfadaki **"MULTIPROCESS"** ifadesi (sahibinin
  tercihi; K-174, eskiden "HOT SALE") ve arayüz metinlerinin durduğu `packages/i18n` klasörünün adı
  (içinde yalnızca Türkçe metin var).

### K-02 · Sitede "demo" yazısı yok
- Sitede ve panelde sitenin demo olduğunu gösteren hiçbir yazı yoktur.
  Belgelerdeki "Demo notu" işaretleri yalnızca geliştiriciler içindir.
- Ürün tanıtımı anlamındaki "demo" bu kararın dışındadır: fuar
  etkinliklerindeki "Uygulamalı Demo Gösterileri" ve "canlı demolar",
  satış temsilcisi unvanı "Demo ve Satış Sonrası Hizmetler Uzmanı".
  Tarayıcı testleri bu ifadelere izin verir (`tests/e2e/tarama.spec.ts`).

### K-03 · Bayiler sitenin müşterisi değildir
- Bayiler sitede giriş yapmaz, hesap açmaz; Üye Ol sayfası bayileri
  Bayilik Başvurusu'na yönlendirir.
- Ayrı bayi e-ticaret sitesi ve mağaza paneli kaldırıldı. Zenweld ile
  bayiler arasındaki teklif ve siparişler ileride **ayrı bir B2B
  uygulamasında** yapılır.
- Paneldeki Siparişler, Teklifler ve Üyeler yalnızca ana sitenin
  kayıtlarıdır.
- **Neden:** Ana site son müşteriye ve kurumsal alıcıya satar; bayi
  ilişkisi ayrı bir iş akışıdır.

### K-04 · Panel sitenin içinde, ayrı oturumla
- Panel ayrı bir proje değil, sitenin içinde `/yonetim` adresindedir.
- Kendi giriş ekranı ve siteden ayrı oturumu vardır. Sitede panele
  bağlantı yoktur; yönetici hesabı sitede giriş yapamaz.
- **Neden:** Tek proje, tek adres; bakımı kolay.

### K-83 · Her zaman en hızlı ve en uygun yol
- Teknik seçimlerde sitenin hızı önceliklidir. Örnekler:
  - Dış sistemler (SAP, bayi dosyaları) sayfa açılırken sorgulanmaz; veri
    önceden kendi veritabanımıza alınır.
  - Sayfalar sunucuda hazırlanıp önbellekte tutulur; yalnızca değişen
    sayfalar yenilenir.
  - Sık yapılan sorgular için veritabanında dizin bulunur; görseller
    küçültülmüş (webp) gelir.
- **Neden:** Sahibinin isteği: her zaman en uygun ve sitenin hızlı olacağı
  yol seçilsin.

### K-102 · Bugünkü içerik örnektir; görseller ve ürüne bağlı ayarlar sonra
- Sitedeki ürünler ve ayrıntıları, menü düzeni, sayfalar, bütün metinler
  ve tasarım örnektir. Hepsi değişebilir; yeni menü ve sayfa eklenebilir.
  Geliştirme içerikten bağımsız altyapıyla (veritabanı, panel, kurallar)
  sürer.
- Görsellerin hız, arama motorlarında görünürlük ve performans için
  iyileştirilmesi ve nasıl saklanacağı sahibi söyleyince ele alınır.
  Sahibine şu anlarda hatırlatılır: dosya deposu kurulurken, gerçek
  fotoğraflar gelince, canlıya hazırlıkta.
- Ürüne bağlı ayarlar (kategori filtreleri ve değerleri, Ürün Seçici,
  istenirse ürün karşılaştırma) ürünler kesinleşince kurulur. Bugünkü
  filtreler örnektir (K-76); Ürün Seçici en sona kalır (K-69); ürün
  karşılaştırma bugün yoktur.
- **Neden:** Sahibinin kararı; gerçek içerik ve tasarım sonra gelecek.

### K-165 · B2B girişi: giriş sayfasında bağlantı, bugün boş sayfa
- Ana sitenin giriş sayfasında, Teknik Servis Girişi'nin altında "Bayi ya
  da satış temsilcisi misiniz? **B2B Girişi**". Bağlantı `/b2b`'yi açar.
- `/b2b` bugün bembeyaz bir sayfadır: sitenin üst menüsü ve alt bilgisi
  yok; yalnızca "zenweld.com'a geri dön" düğmesi (ana sayfaya). Arama
  motorlarına her zaman kapalıdır; site haritasında yoktur.
- Asıl B2B modülü (kullanıcılar: yönetici, bayi, satış temsilcisi) bütün
  diğer planlar bitince sıfırdan kurulur; girişi bu adreste olur. K-03
  değişmez: bayiler ana sitede giriş yapmaz, B2B ayrı uygulamadır.
- **Neden:** Sahibi B2B'nin yerini şimdiden göstermek istedi; modül en
  sona kaldı.

### K-185 · "Ana sayfa" yazımı (TDK)
- Sitede, panelde ve belgelerde "Anasayfa" değil TDK yazımıyla **"ana
  sayfa"** yazılır: cümlede "ana sayfada", düğme ve menü adlarında "Ana
  Sayfaya Dön", "Ana Sayfa Tanıtım".
- Kod adları, adresler ve dosya adları (ör. `yorum-anasayfa`,
  `anasayfa.spec.ts`) değişmez; ekranda görünmezler.
- **Neden:** Sahibinin kararı (TDK).

### K-186 · Sitenin henüz canlıda olmadığını ima eden metin yok
- Sitede ve panelde bir servisin "kurulunca / bağlanınca" açılacağını,
  sitenin veritabanına "bağlandığında" çalışacağını ya da örnek bir
  sorgu numarasını söyleyen metin yoktur. Kapalı bir özellik durumu
  söylemeden anlatılır: "Görsel yükleme şu an kullanılamıyor; görsel
  adresini girin.", "E-posta gönderilmedi; kaydı Yazışmalar'da.",
  "Burada listelenecek işlem kaydı yok."
- K-02'nin devamıdır. Verinin geçici olduğunu söyleyen uyarılar (yasal
  metinlerin taslak notu, örnek fiyat ve şema uyarıları) ayrı sorulur
  ([PLAN.md](PLAN.md) › 2).
- **Neden:** Sahibinin kararı: ima eden metin olmamalı.

### K-191 · Erişilebilirlik: araç hataları giderildi, genel işler isteğe bağlı
- Lighthouse'un bulduğu erişilebilirlik hataları giderildi (puan 96–97;
  [SEO.md](SEO.md) › 18 › 20).
- Genel işler de yapıldı (sahibinin sonraki isteği): "İçeriğe atla"
  bağlantısı; klavye odağı sitede, panelde ve servis panelinde her yerde
  görünür (kırmızı çerçeve; kendi odak görünüşü olan form alanları ve
  servis panelinin düğmeleri onu korur); telefonda küçük simge düğmelerin dokunma
  alanı görünüşleri değişmeden en az 44 × 44 pikseldir.
- Metin bağlantıları (alt bilgi, kartlar, listeler) ve sık dizilmiş küçük
  işaretler (video noktaları, harita işaretleri) değişmedi: yazının
  boyu ve aradaki boşlukla 24 piksellik zorunlu ölçüyü karşılar; 44
  piksele çıkarmak sayfa düzenini değiştirir (tasarımla düşünülür).
- Renk karşıtlığı sitenin tasarımıyla birlikte ele alınır.
- AB'ye satış başlarsa zorunluluk yeniden değerlendirilir.
- **Neden:** Sahibinin kararı: Türkiye'de özel e-ticaret siteleri için
  genel bir erişilebilirlik zorunluluğu bilinmiyor; canlıya çıkışı
  bekletmesin.

### K-195 · "online" yazımı kalır
- Sitede ve panelde "online" (ör. "online satıcı", "online kayıt")
  olduğu gibi yazılır; "çevrim içi" yapılmaz.
- **Neden:** Sahibinin kararı.

### K-196 · Arayüz metinlerinin yeri; kampanya rozetinde "Bitiş:"
- Sitenin metinleri `packages/i18n/src/tr.ts`'tedir; kuralların hata
  mesajları kuralın yanında (`packages/data/src/`), panelin ve servis
  panelinin metinleri kendi ekranındadır. Metinler tek dosyaya taşınmaz;
  CLAUDE.md'deki kural bu düzene göre yazıldı.
- Paneldeki kampanya rozeti bitişi "Kampanya %X · Bitiş: <tarih saat>"
  diye yazar; tarihe ek getirilmez ("00:30'e kadar" gibi yanlış
  düşüyordu).
- **Neden:** Sahibinin kararı: kural gerçek düzeni anlatsın; metin
  taşımak iş getirir, sahibine bir yararı yok.

---

## 2. Katalog ve ürün

### K-05 · Kategori ağacı
- Kategoriler Zenweld'in onaylı ağacına göredir: 4 bölüm (Ekipmanlar,
  Güvenlik, Aksesuarlar, Dolgu Metalleri), 12 grup, 50 kategori.
  Kategoride ürün olmak zorunda değildir.
- Aksesuarlar'ın ilk grubu **Lazer Aksesuarları**'dır (sonradan eklendi):
  Lazer Kaynak Kafaları, Lazer Temizleme Kafaları, Lazer Tel Sürme
  Üniteleri, Lazer Sarf Malzemeleri, Lazer Yedek Parçaları. Açıklamaları
  sahibinin notlarından yazıldı; henüz ürünleri ve kategori numaraları
  yok.

### K-06 · Dört seviyeli katalog, kartlarla
- Bölüm sayfası (`/ekipmanlar`) grupları, grup sayfası
  (`/ekipmanlar/kaynak-makineleri`) kategorileri **resimli kartlarla**
  gösterir; ürünler yalnızca kategori sayfasında listelenir.
- `?grup=...` biçimindeki adresler kaldırıldı (404).
- Kategori sayfasında aynı gruptaki diğer kategorilerin şeridi yoktur.
- **Neden:**
  - Parametreli adresin SEO değeri düşük; temiz adresli grup sayfaları
    "kaynak makinesi" gibi genel aramaları hedefler.
  - Her alt kategorinin kendi filtreleri var (MMA ile TIG makinesinin
    filtreleri farklı); kardeş kategori şeridi buna uymaz.

### K-07 · Ürün adresi kategoriden bağımsız
- Katalog adresleri menüyü izler (`/bölüm/grup/kategori`); ürün adresi
  `/urun/<ürün>`'dür.
- **Neden:** Kısa ve kalıcıdır; ürünün kategorisi değişse de adresi
  değişmez.

### K-08 · Ürün adında "Zenweld" yok
- Ürün adına "Zenweld" yazılmaz.
- Başka markanın ürününde marka adı adda kalır (ör. "Jasic LS-20000F Lazer
  Temizleme Makinesi").
- Ürünün markası panelde **Marka** alanına yazılır (boşsa Zenweld); arama
  motorlarına giden ürün bilgisinde bu marka kullanılır.
- **Neden:** Sayfa başlığına "| ZENWELD" kendiliğinden eklenir; adda da
  olursa iki kez yazar. Başka markanın ürününü insanlar markasıyla arar.

### K-09 · Kaynak yöntemi etiketleri kaldırıldı
- MIG/TIG/MMA gibi yöntem etiketleri ürün formundan, ürün kartlarından ve
  kategori filtresinden kaldırıldı.
- Bilerek kalan: Ürün Seçici ve arama bu veriyi (`processes`) hâlâ
  kullanır; Ürün Seçici yeniden kurulurken silinir. Bu yüzden panelden
  eklenen ürün Ürün Seçici'de çıkmaz.
- **Neden:** Ürünler menüde zaten bu sınıflara göre ayrılıyor.

### K-10 · Ürünlerde "öne çıkan" işareti yok
- Ürünlerde "öne çıkan" alanı yoktur (panelden ve veriden kaldırıldı).
- Ana sayfadaki indirimli ürünler bölümüne ürünler kampanyaya göre
  kendiliğinden girer.

### K-11 · Ürünlerin kategori içindeki sırası
- Her ürüne panelden **Sıra** numarası verilir; kategori sayfasındaki
  "Önerilen" sıralama bunu kullanır.

### K-12 · Kategori silme ve tanıtım metni
- İçinde ürün olan kategori ve içinde kategori olan grup silinemez.
- Kategori ve grubun uzun tanıtım metni sayfanın **altında** durur.
- **Neden:** Ürünler kategorisiz kalmasın; ürünler üstte görünsün.

### K-69 · Ürün Seçici en sona bırakıldı
- Ürün Seçici'nin soruları, cevapları ve süzme mantığı bütün ürünler
  kesinleştikten sonra, en son kurulur.
- O zamana kadar Ürün Seçici'nin sonuçlarının doğru olması beklenmez;
  ürün eklenirken ya da denenirken sonuçlarına göre ayar yapılmaz.
- Kurulurken:
  - Sorular ve cevapları panelden yönetilir: yeni soru eklenebilir, var
    olan sorular ve cevapları düzenlenebilir.
  - Ürünler panelde cevaplara eşlenir.
  - Test sonunda verilen cevaplara eşlenmiş ürünler gelir.
- **Neden:** Sorular ve eşleştirme ancak bütün ürünler belli olunca doğru
  kurulabilir.
- Ayrıntı: [YAPILACAKLAR.md](YAPILACAKLAR.md) › Ürün Seçici ve arama.

### K-71 · Ürün adı model ve türü içerir; sayfa başlığında kategori yok
- Ekipman ürünlerinin adı "model + ürün türü"dür. Tür, Türkiye'de aranan
  adıyla yazılır:
  - "… TIG Argon Kaynak Makinesi", "… MIG Gazaltı Kaynak Makinesi",
    "… MMA Elektrot Kaynak Makinesi";
  - "… Çok Fonksiyonlu Kaynak Makinesi", "… Plazma Kesim Makinesi";
  - İlk hali "… MMA Elektrod …" ve "… Plazma Kesme …" idi. **Değişti → K-118.**
  - "… Lazer Kaynak / Temizleme / Markalama Makinesi".
- Kartta, ürün sayfasında, sepette ve siparişte aynı ad görünür.
- Ürün sayfasının otomatik başlığı "<Ürün adı> | ZENWELD"dir; kategori
  adı eklenmez.
- Ürün linki kısadır, model adından oluşur (ör. `/urun/ultimate-405-thp`).
- **Neden:**
  - Google başlığın yaklaşık ilk 60 karakterini gösterir; kategori adı
    eklenince başlık kesiliyor ve "Kaynak Makinesi / Makineleri" tekrar
    ediyordu.
  - Ad hem model aramalarını ("405 THP") hem genel aramaları ("tig kaynak
    makinesi", "argon kaynak makinesi") karşılar.
  - Marka Google'da site adı olarak ve başlığın sonunda görünür.

### K-72 · Ürün kodu SAP kodudur; seçenek ve sayfa kodları
- Ürün kodu (SKU), şirketin SAP Business One sistemindeki kalem kodudur.
  Ayrı model kodu kullanılmaz (panelde Model Kodu alanı boş kalır).
- Seçeneğin SAP'ta kendi kodu varsa o kullanılır (ör. Y300 QCW 600 W /
  1000 W). Yoksa SAP kodunun sonuna seçenek eklenir: torç uzunluğu
  `-4M`, ara paket uzunluğu `-AP10M` (ör. `ZW30100000027-3M-AP5M`).
- Seçenekli ürünün sayfa kodu:
  - ürün **tek** SAP kalemiyse (yalnızca torç uzunluğu seçenekli) SAP
    kodu;
  - **birden çok** SAP kalemiyse (soğutmaya ya da güce göre) SAP'ta
    olmayan model kodu `ZW-<MODEL>` (ör. `ZW-ULTIMATE-405-THP`).
- **Neden:**
  - Kodun SAP'takiyle aynı olması eşleştirmeyi kolaylaştırır; e-ticarette
    yaygın yöntem budur.
  - Birden çok SAP kalemini kapsayan sayfanın kodu bir SAP kodu olsaydı,
    bayi dosyasında o kodla gelen stok ürünün bütün seçeneklerinde (ör.
    su soğutmalılarda da) görünürdü.
- Açık konu: üretilen kodların SAP'ta açılıp açılmayacağı
  ([YAPILACAKLAR.md](YAPILACAKLAR.md) › Ürün seçenekleri 3).

### K-73 · Ekipmanlarda temsili fiyat ve örnek içerik
- Gerçek bilgiler gelene kadar:
  - Ekipmanların fiyatı **999.999 ₺ + KDV**'dir (temsili); seçenekler
    arasında fiyat farkı yoktur.
  - MIG makinelerinin ara paket uzunlukları (5 m, 10 m) temsilidir.
  - Açıklama, teknik özellikler, kutu içeriği, öne çıkan özellikler ve
    kullanım kılavuzu bağlantısı örnektir.
  - Kaynak yöntemi ve elektrik bilgisi girilmez (Ürün Seçici en son, K-69).
- Fotoğraf maddesi **Değişti → K-77**: eskiden bütün ürünler ortak bir
  fotoğraf gösteriyordu; artık fotoğraflar sahibinden gelir.
- **Neden:** Sahibinin kararı; gerçek bilgiler sonra gönderilecek.
- Ayrıntı: [YAPILACAKLAR.md](YAPILACAKLAR.md) › Ürün içeriği.

### K-74 · Jasic lazer kaynak ürünleri sonra eklenecek
- Lazer Kaynak'ta şimdilik yalnızca Y300 QCW vardır.
- Sahibinin ilk ürün listesindeki Jasic lazer kaynak makineleri, sahibi
  seçeneklerini ayrıntılı açıklayınca (belki çok sonra) eklenir.
- Lazer Temizleme ve Lazer Markalama'daki Jasic ürünleri girildi.
- Ayrıntı: [YAPILACAKLAR.md](YAPILACAKLAR.md) › Jasic lazer kaynak
  ürünleri.

### K-75 · SAP kodu verilmemiş ürüne geçici kod; ForceMIG serisi Çok Fonksiyonlu'da
- Sahibinin SAP kodunu veremediği ürün geçici kod alır:
  `ZW-GECICI-<MODEL>` (ör. `ZW-GECICI-FORCEARC250`). SAP kodu gelince
  panelden değiştirilir. Gerçek SAP kodlarıyla karışmasın diye rastgele
  sayı yerine bu biçim seçildi.
- ForceMIG serisi (125, 185 MP, 200, 205 DP), sahibinin ikinci listesine
  göre **Çok Fonksiyonlu Kaynak Makineleri**'ndedir (ForceMIG 200 ilk
  listede MIG'deydi, taşındı). Adları K-71'e göre "… Çok Fonksiyonlu
  Kaynak Makinesi"dir.
- Ürünler model adıyla eşleştirildi; listedeki "JASIC alt model kodu"
  sütunu kullanılmaz (sahibine göre yanlışlıkla kalmış).
- Ayrıntı: [YAPILACAKLAR.md](YAPILACAKLAR.md) › Ürün içeriği.

### K-76 · Ekipman alt kategorilerinde filtreler; filtreler kategoriye özel
- Ekipmanların alt kategori sayfalarında filtre vardır. Değişkenler
  sahibinin listesinden (sıra sayfadaki sıradır):

  | Alt kategori | Filtreler |
  |---|---|
  | MMA, Plazma | Model Serisi · Şebeke Voltajı · Amper |
  | TIG | Model Serisi · Şebeke Voltajı · Amper · Çalışma Modu (DC, AC/DC) |
  | MIG, Çok Fonksiyonlu | Model Serisi · Şebeke Voltajı · Amper · Çalışma Modu (Standart, Puls) · Fiziki Yapı (Portatif, Kompakt, Çantalı) |
  | Lazer Kaynak | Model Serisi · Şebeke Voltajı · Fiziki Yapı (Portatif, Kompakt, Çantalı) |
  | Lazer Temizleme | Fiziki Yapı (Portatif, Kompakt) · Lazer Tipi (Fiber, Puls) · Güç (W) |
  | Lazer Markalama | Fiziki Yapı (Masa Tipi, Portatif) · Lazer Tipi (UV, Fiber) · Güç (W) |

- Model Serisi'nin değerleri her kategoride orada bulunan serilerdir
  (Ultimate, Evomig, Force, Multicut, Y300). Şebeke Voltajı, Amper ve Güç
  (W) değerleri ürünler kesinleşince girilir.
- Çok Fonksiyonlu'nun filtreleri MIG'inkiyle aynıdır (sahibinin
  listesinde bu ürünler MIG grubundaydı).
- Yazım: listedeki "Harici Çantalı" ile "Çantalı" aynıdır, "Çantalı"
  yazılır. Yazım Türkçedir: Compact → Kompakt, Std → Standart.
- Y300'ün gücü (600 W / 1000 W) filtrede yoktur; ürünün seçeneği olarak
  kalır.
- Filtreler kategoriye özeldir (Seçenek Tanımları gibi ortak değildir):
  aynı adlı filtrenin değerleri kategoriye göre değişir (Çalışma Modu
  TIG'de DC / AC/DC, MIG'de Standart / Puls). Filtreler ve ürünlerin
  değerleri panelden yönetilir.
- Şimdilik yalnızca Model Serisi ürünlere eşlendi (ürün adının ilk
  kelimesinden). Sahibinin listesinde olmayan beş Force ürünü (ForceArc
  250, 280; ForceMIG 125, 185 MP, 205 DP) de Force sayıldı. Diğer
  filtreler değerler kesinleşince eşlenir.
- Hiçbir ürüne eşlenmemiş filtre sitede seçilebilir ama sonucu daraltmaz
  (sahibinin isteği: "ne seçilirse seçilsin tam sonuç gelsin").
- **Neden:** Sahibinin kararı; MMA, TIG ve lazer makinelerinde müşterinin
  baktığı özellikler farklıdır (bkz. K-06).
- Ayrıntı: [IS-KURALLARI.md](IS-KURALLARI.md) › 19,
  [WEBSITE-KULLANIM.md](WEBSITE-KULLANIM.md) › Katalog,
  [ADMIN-KULLANIM.md](ADMIN-KULLANIM.md) › Kategori formu › Filtreler,
  [YAPILACAKLAR.md](YAPILACAKLAR.md) › Kategori filtreleri.

### K-77 · Ekipman fotoğrafları sahibinden; soğutmaya göre değişir
- Ekipmanlardaki eski fotoğraflar yanlış sayılır; sahibinin gönderdiği
  fotoğraflar kullanılır.
- Fotoğrafı olmayan ürün ve soğutma hali, eksikler tamamlanana kadar
  ürünün alt kategorisinin kart çizimini gösterir. Eksik fotoğraflar
  sahibi bulunca yüklenir.
- Hava ve su soğutma seçeneği olan üründe Hava ya da Su seçilince o halin
  fotoğrafı görünür. Ürün kartında gerçek fotoğraf çizimden önce gelir.
- Fotoğrafın adı ürünün linkidir: `<link>.jpg`; soğutmalı üründe
  `<link>-hava-sogutmali.jpg` ve `<link>-su-sogutmali.jpg`.
- Adında soğutma yazmayan fotoğrafların hangi hale ait olduğu fotoğrafa
  bakılarak belirlendi ve sahibince doğrulandı; `ultimate-320-mtc`
  fotoğrafı Ultimate 320 MTC iPanel'indir.
- Sahibinin isteğiyle silinenler: sitede karşılığı olmayan
  `ultimate-400-cel`, üzerinde "LS-15000F" yazan Jasic LS-20000F
  fotoğrafı ve Force ürünlerinin geçici Jasic TIG200 fotoğrafı.
- ForceArc 200, ForceTIG 200, ForceMIG 200 ve ForceCut 45'in gerçek
  fotoğrafı sahibinden geldi. Force serisinin kalan 5 ürünü (ForceArc 250,
  280; ForceMIG 125, 185 MP, 205 DP), gerçek fotoğrafları gelene kadar
  sahibinin verdiği geçici ortak fotoğrafı (Jasic ARC280 görseli,
  `force-serisi-gecici.webp`) gösterir. ForceArc 400 CEL bu listede
  yoktur; çizim gösterir.
- Ayrıntı: [YAPILACAKLAR.md](YAPILACAKLAR.md) › Ürün fotoğrafları.

### K-78 · Güvenlik, Aksesuarlar ve Dolgu Metalleri'ndeki örnek ürünler silindi
- Bu üç bölümdeki 48 ürünün hepsi örnekti; sahibinin isteğiyle silindi.
  Bölümler, gruplar, kategoriler ve menüler kalır; kategoriler gerçek
  ürünler girilene kadar boştur. Boş sayfalar aramaya açık kalır (K-188).
- Yalnızca bu ürünler için konmuş seçenek tanımları (Hortum Uzunluğu,
  Paket) ve genel ürün fotoğrafı (`zenweld-urun.webp`) da kaldırıldı.
- Örnek sipariş, teklif, stok ve yorumlar ekipmanlara göre yeniden
  kuruldu. Kampanya örneklerinde %25 ve üzeri "Flaş İndirim" örneği
  ForceArc 200 MMA'dır; en az 10 onaylı yorum vardır.

### K-118 · "Elektrot" ve "Plazma Kesim" yazımı, arama verisine göre
- Ürün ve kategori adlarında "Elektrod" yerine **"Elektrot"** yazılır:
  "… MMA Elektrot Kaynak Makinesi", "MMA (Stick) Örtülü Elektrot Kaynak
  Makineleri", "Tungsten Elektrotlar", "Elektrot Pense ve Kitleri",
  "Karbon Kesme Elektrot ve Penseleri". Çekimli haller ("elektrodu",
  "elektrodun") Türkçe kurala göre "d" ile kalır.
- Plazma ürünlerinin adı "… Plazma **Kesim** Makinesi"dir. Aksesuar
  grubunun adı "Plazma Kesim Aksesuarları"dır.
- Ana sayfanın sayfa başlığı ve büyük başlığı "… Plazma Kesme Sistemleri"
  olarak kalır (sahibinin tercihi).
- Ürün, grup ve kategori linkleri değişmedi (ör.
  `plazma-kesme-aksesuarlari`); yönlendirme gerekmez.
- "Kesme" aramaları ürün açıklamasında ve kategorinin tanıtım metninde
  bir kez geçirilerek karşılanır (YAPILACAKLAR.md › Ürün içeriği, madde 7).
- **Neden:**
  - Google Trends'te (Türkiye, Kasım 2026) "elektrot kaynak makinesi"
    "elektrod kaynak makinesi"nden yaklaşık 5 kat çok aranıyor; TDK
    yazımı da "elektrot".
  - Google Ads Anahtar Kelime Planlayıcı'da (Türkiye, Kasım 2025 – Ekim
    2026) "plazma kesim makinesi" ayda 1.000–10.000, "plazma kesme
    makinesi" 100–1.000 kez aranıyor; kategori adı ("Plazma Kesim
    Makineleri") zaten böyleydi.

### K-161 · Ürün menülerinde grup simgeleri
- Ekipmanlar, Güvenlik, Aksesuarlar ve Dolgu Metalleri menülerinde her
  grubun (Kaynak Makineleri, MIG Telleri …) yanında simgesi durur; telefon
  menüsünde de. Kategorilere simge konmaz.
- Simge grubun adresine göre koddadır; panelden eklenen yeni grupta genel
  kutu simgesi görünür.
- Bugünkü simgeler geçicidir (sahibi tam beğenmedi); yeniden tasarlanacak
  (YAPILACAKLAR.md).
- **Neden:** 50 kategoride birbirine çok benzeyen simgeler küçük boyda
  tekrar gibi durur; 12 grup ayırt edilir. Panelden simge seçmek veri
  değişikliği gerektirirdi; sahibi koddaki eşleşmeyi seçti.

---

## 3. Ürün seçenekleri

### K-13 · Seçenekli ürün tek sayfadır
- Aynı ürünün uzunluk, paket gibi farkları ayrı ürün değil, **tek ürün
  sayfasında seçenek** olur (ör. bir torcun 3 m / 4 m / 5 m halleri).
- Bu yapı bütün ürünlere uygulanabilir; belli kategorilere özel değildir.

### K-14 · Seçenek tanımları ortaktır, kategori yalnızca seçer
- Seçenek adları ve değerleri tek yerde (Seçenek Tanımları) durur.
- Kategoriler yalnızca hangi tanımların listeleneceğini işaretler; ürün
  tanıma kimlikle bağlıdır.
- **Neden:** Ürün başka kategoriye taşınınca seçenekleri bozulmaz; bir
  değerin adı tek yerde düzeltilir; WooCommerce, Magento gibi sistemlerin
  kullandığı yapı.

### K-15 · Ürün başına tek seçenek adı — Değişti → K-70
- Eski karar: bir üründe yalnızca bir seçenek adı olurdu (ör. yalnızca
  "Hortum Uzunluğu"); kombinasyon (uzunluk × renk gibi) yoktu.
- Neden değişti: gerçek ürünlerde soğutma, torç uzunluğu ve ara paket
  uzunluğu birlikte seçiliyor; sahibinin kararıyla K-70 geldi.

### K-16 · Kategoride seçenek işareti kaldırma engellenmez
- Bir tanımın kategorideki işareti, o kategoride kullanan ürün olsa da
  kaldırılabilir. Panel kaç üründe kullanıldığını yazar ve onay ister.
- Tanımın **silinmesi** ise engellidir (veri kaybettirir).
- **Neden:** İşaret yalnızca "yeni üründe listelensin mi" demektir; veri
  kaybettirmez. Engellemek, ürün başka kategoriye taşındığında da
  tutarsızlık yaratırdı.

### K-17 · Yorumlar ortak, bayi ve satıcılar seçime göre
- Yorumlar ürüne bağlıdır; seçenek değişince değişmez.
- Stoktaki bayiler ve online satıcılar seçilen seçeneğe göre değişir;
  stok dosyaları ürün koduyla eşleşir.

### K-18 · Ürün ve seçenek kodları tek havuzda benzersiz
- Her seçeneğin kendi ürün kodu zorunludur; ürün ve seçenek kodları
  birbirinden farklı olmalıdır.
- **Neden:** Bayi ve satıcı stok dosyaları ürünü bu kodla bulur; aynı kod
  iki yerde olursa stok yanlış ürüne yazılır.

### K-19 · Sipariş ve teklifte anlık kopya
- Sipariş ve teklif satırı o anki ürün adını, seçenek adını, kodunu
  (siparişte fiyatını da) kopya olarak saklar.
- **Neden:** Ürün sonradan değişse ya da silinse de geçmiş kayıt ve yasal
  belgeler değişmemeli.

### K-70 · Bir üründe birden çok seçenek; her kombinasyon ayrı varyant
- Bir ürün en fazla 3 seçenek kullanır (ör. Soğutma: Hava / Su ve Torç
  Uzunluğu: 4 m / 8 m). Sınırı geliştirici önerdi, sahibi onayladı:
  seçenek sayısı arttıkça kombinasyon ve kod sayısı katlanarak büyür.
- Satılan her kombinasyon (ör. Su Soğutmalı · 8 m) bir varyanttır: kendi
  ürün kodu (zorunlu, K-18), fiyat farkı, fotoğrafı, farklı teknik
  değerleri ve kutu içeriği olur. Satılmayan kombinasyonun varyantı
  yoktur; sitede seçilemez.
- Sayfada her seçenek ayrı satırdır. Bir değer seçilince diğer seçim
  korunur; o kombinasyon yoksa o değeri içeren ilk kombinasyona geçilir.
- Panelde kombinasyonlar işaretlenen değerlerden kendiliğinden oluşur.
- **Neden:** Sahibinin kararı; e-ticaret sistemlerinin (Shopify,
  WooCommerce, Magento) ortak yapısı.
- Veritabanında tutulma biçimi: [VERITABANI.md](VERITABANI.md) › 3 ›
  Seçenekli ürün.

### K-126 · Ürün kartında adet ve hızlı seçim penceresi
- Sitedeki bütün ürün kartlarında adet kutusu (– / +) ve her üründe
  **Sepete Ekle** düğmesi vardır; ürün depoda yoksa yalnızca **STOKTA
  YOK**. Kartta "Seçenekleri Gör" yoktur.
- Seçeneksiz ürün karttaki adetle doğrudan sepete eklenir.
- Seçenekli üründe Sepete Ekle **hızlı seçim penceresini** açar:
  seçenekler (ürün sayfasındaki kurallarla), fiyat, ürün kodu, adet ve
  Sepete Ekle. Eklenince pencere kapanır. Pencerede ürün sayfasına ayrı
  bağlantı yoktur: karttaki fotoğraf ve ad zaten ürün sayfasını açar.
  Fiyatta taksit gösterilmez.
- Eklenince düğme kısa bir süre "Sepete eklendi" yazar, sonra yeniden
  "Sepete Ekle" olur; kartın adedi 1'e döner. "Sepete Git"e dönmez:
  müşteri aynı ürünün başka seçeneğini de kolayca ekleyebilsin.
- **Neden:** Ziyaretçi ürün sayfasına gitmeden seçip sepete ekleyebilsin;
  aynı ürünün farklı seçeneklerinden farklı adetler alınabilsin. Seçenekler
  kartta sürekli açık olsaydı dar kartlarda tasarımı boğardı.

---

## 4. Satış, ödeme ve teklif

### K-21 · Online sipariş yalnızca üyelerden
- Misafir alışverişi yoktur; sipariş için giriş gerekir.
- Bireysel ve kurumsal üye online satın alabilir; Teklif Al da ayrıca
  kalır.

### K-22 · Ödeme yöntemleri ve kargo
- Kart (taksitli) ve havale/EFT.
- Ücretsiz kargo sınırı 5.000 ₺ (panelden değişir).

### K-23 · Taksit ve komisyon banka bazında
- Her banka POS'unun kendi taksitleri ve komisyonu vardır.
- Kart, programı eşleşen bankanın taksitleriyle çekilir; eşleşmeyen kart
  varsayılan POS'tan tek çekim ödenir.
- POS'ların gizli bilgileri yalnızca sunucuda tutulur; gerçek üye işyeri
  numaraları örnek veriye yazılmadı.

### K-24 · Havale süresi günün sonunda dolar
- Son ödeme günü 23:59'a kadar ödeme kabul edilir (sipariş saatine göre
  değil).
- **Neden:** Müşteriye "son ödeme: <gün>" yazıyor; aynı gün akşam ödeyenin
  siparişi iptal olmamalı.

### K-25 · Teklif Al kurumsal müşteriler için
- Teklif Al yalnızca kurumsal müşteriler içindir; vadeli ödeme ve çekle
  ödeme buradan istenir.
- Formun soruları yalnızca firmanın verebileceği bilgileri isteyecek;
  bireysel müşteri formu dolduramaz (sorular düzenlenecek:
  [YAPILACAKLAR.md](YAPILACAKLAR.md) › Teklif Al formu).
- Her iki hesap türünde Hesabım'da Tekliflerim ve Siparişlerim vardır.
- Sağ üstteki kullanıcı menüsünde Tekliflerim **yoktur**.

### K-26 · Ürün sayfasında teklif düğmesi yok
- Ürün sayfasında "Teklif Al" ya da "teklife ekle" düğmesi **yoktur ve
  olmayacaktır** (kesin karar). Ürünler yalnızca Teklif Al sayfasındaki
  ürün listesinden eklenir (K-80).
- Mobil menüde de Teklif Al bağlantısı yoktur (masaüstüyle aynı). Teklif
  Al'a ana sayfadaki bantlardan gelinir.
- Boş teklif listesinde ürün sayfasına yönlendiren yazı yoktur: "Teklif
  listeniz boş. Yukarıdan model seçip listeye ekleyin."

### K-27 · Müşteriye otomatik iade yok
- Sipariş iptalinde para iadesi panelden yapılmaz; banka ya da ödeme
  kuruluşu üzerinden ayrıca yapılır.
- Müşterinin siparişi sitede kendisinin iptal etmesi bu kararın konusu
  değildir (eskiden içindeydi, çıkarıldı). Bugün sitede iptal düğmesi
  yoktur; ileride düşünülecek
  ([YAPILACAKLAR.md](YAPILACAKLAR.md) › Müşterinin siparişi iptal etmesi).

### K-64 · Kayıt numarası hiçbir zaman tekrar verilmez
- Sipariş, teklif ve servis talebi numaraları tekrar etmez; en son kayıt
  silinse de numarası bir sonraki kayda verilmez.
- **Neden:** Müşterinin elindeki e-postada yazan numara başka bir kayda
  verilmesin. (Testler, en son teklif silinince numarasının yeniden
  verildiğini ortaya çıkarmıştı; belge değil kod düzeltildi.)

### K-65 · İade talebi bütün üyelerde, teslimden itibaren 14 gün
- Bireysel ve kurumsal her üye, teslim edilen siparişi için Hesabım ›
  Siparişlerim'den iade (cayma) talebi açar. Süre teslim gününden itibaren
  14 gündür (son gün 23:59'a kadar).
- Panelde Satış grubunda **İade Talepleri** ekranı vardır. Para iadesi
  K-27'ye göre banka ya da ödeme kuruluşu üzerinden ayrıca yapılır.
- İade ve Değişim sayfasının başında, başlığın hemen altında koyu yazıyla
  Siparişlerim'e yönlendiren sabit yazı hep durur; panelden değişmez.
  Altındaki metin panelden yönetilir; hukukçuyla birlikte yazılacak.

### K-79 · Teklif yalnızca Ekipmanlar için
- Teklif yalnızca Ekipmanlar'daki ürünler için istenir. Teklif Al
  listesinde Ekipmanlar'daki **yayındaki ürünlerin hepsi** çıkar;
  Güvenlik, Aksesuarlar ve Dolgu Metalleri'ndeki ürünler çıkmaz.
- Panelde ürün bazında "Teklife açık" işareti yoktur; ürünün teklife
  girip girmediğini bölümü belirler.
- Tarayıcıda saklanan teklif listesindeki bir ürün Ekipmanlar dışına
  taşınırsa listede görünmez ve teklife eklenmez.

### K-80 · Teklif Al'da ürün grup ve türe göre, seçenekler modelden sonra seçilir
- Teklif Al ürün listesi tek bir uzun açılır liste değildir: ürünler
  Ekipmanlar'ın gruplarına (Lazer Makineleri, Kaynak Makineleri) ve
  bunların alt kategorilerine ayrılmış, fotoğraflı listelenir. Bu liste
  ana sayfadaki Ürün Seçici testinden (K-69) ayrıdır.
- Seçenekli üründe kişi önce modeli seçer; seçenekler altında açılır.
  Seçime göre fotoğraf ve ürün kodu ürün sayfasındaki gibi değişir.
- **Neden:** Bütün kombinasyonların yazı olarak alt alta dizildiği liste
  okunmuyordu.
- Ayrıntı: [WEBSITE-KULLANIM.md](WEBSITE-KULLANIM.md) › Teklif Al.

### K-85 · Kupon başka indirimle birleşir, kargoya uygulanmaz
- Kupon, kampanya (indirimli fiyat) gibi başka indirimlerle birlikte
  kullanılabilir; kampanyalı fiyatın üstüne uygulanır.
- Kupon kargo ücretine uygulanmaz.
- Kupon ekranları sitede (sepet) ve panelde (Satış › Kuponlar) vardır.
- Sahibinin onayladığı ayrıntılar:
  - Siparişte tek kupon kullanılır.
  - Yüzdelik kupon uyan ürünlerin toplamına uygulanır. TL kupon siparişte
    bir kez düşülür ve uyan ürünlerin toplamını geçemez. İndirim tam
    liraya yuvarlanırdı; **Değişti → K-180** (kuruşuyla).
  - Kupon belirli ürün ya da kategoriler içinse yalnızca onlara
    uygulanır; sepette uyan ürün yoksa kabul edilmez.
  - En az sepet tutarı bütün sepetin ürün toplamına bakar (kargo ve kupon
    hariç).
  - Ücretsiz kargo sınırı kupon düşüldükten sonraki tutara bakar.
  - Vade farkı kupon düşüldükten sonraki toplamdan hesaplanır.
  - Kupon KDV matrahını düşürür; KDV indirimli tutardan hesaplanır.
  - Kupon, sipariş verilince kullanılmış sayılır (havale dahil). Sipariş
    iptal olursa kullanım geri sayılır; iade (cayma) geri saymaz. İade
    edilen ürün için ödenecek tutar, o ürüne düşen kupon payı çıkarılarak
    bulunur.
  - Kodda büyük/küçük harf fark etmez. Kupon sepette girilir; kişi başı
    sınır ve süre sipariş anında yeniden denetlenir. Teklifte kupon
    yoktur.
- Kurallar ve örnekler: [IS-KURALLARI.md](IS-KURALLARI.md) › Kuponlar.

### K-86 · Kişiye özel kupon
- Kupon belirli kişilere özel olabilir. Örnek: ürün tanıtımına
  gidildiğinde müşteriye "sana özel bu kuponu kullanabilirsin" denir.
- Kişiye özel kupon **e-posta adreslerine** tanımlanır. Kişi o gün henüz
  üye olmasa da e-postası eklenir; aynı e-postayla üye olup giriş yapınca
  kuponu kullanır.
- Başka e-postayla giriş yapan üye kuponu kullanamaz: "Bu kupon
  hesabınıza tanımlı değil…".
- Veritabanı modunda üyenin e-postası doğrulanmış olmalı (K-184).
- Sepette ziyaretçiye uygulanır; e-posta ödeme adımında, giriş yapan
  üyeye göre denetlenir (sipariş yalnızca üyeden, K-21).
- **Neden:** Sahibinin isteği; satış ekibinin yüz yüze verdiği indirim
  yalnızca o kişide kalsın.

### K-97 · Siparişler sunucuda: fiyat değişirse, kart ödemesi, iade, havale süresi
- Veritabanı modunda:
  - **Fiyat değişirse:** Sunucu tutarı yeniden hesaplar. Müşterinin ödeme
    sayfasında gördüğü tutar tutmazsa sipariş alınmaz; "Fiyatlar
    güncellendi" denir ve yeni tutar gösterilir.
  - **Kartlı ödeme:** Gerçek POS bağlanana kadar temsilidir; sipariş
    ödenmiş sayılır ve "Hazırlanıyor" olarak kaydedilir. Canlı adreste
    temsili sağlayıcıyla kart kapalıdır (K-182). Canlıya gerçek
    ödeme bağlanmadan çıkılmaz ([YAPILACAKLAR.md](YAPILACAKLAR.md) ›
    Canlıya giden yol).
  - **İade talebi** sipariş detayında olduğu için siparişlerle birlikte
    sunucudadır.
  - **Süresi dolan havale:** Siparişler okunurken sunucuda iptal edilir ve
    kupon hakkı geri verilir; canlıda bunu ayrıca günlük zamanlanmış bir
    iş yapar.
- **Neden:** Müşteri onaylamadığı bir tutarı ödemesin; ödeme kuruluşu
  henüz seçilmedi; tarayıcıdaki iade formu sunucudaki siparişi bulamazdı.

### K-179 · Üyenin en çok 2 ödenmemiş havale siparişi olur
- Bir üyenin ödemesi beklenen havale / EFT siparişi aynı anda en çok 2
  olur. Üçüncüsü alınmaz; üye önce bunların ödemesini yapar ya da kartla
  öder.
- Kartla sipariş bu sınıra girmez. Ödenen, iptal edilen ve son ödeme günü
  geçen sipariş sayılmaz.
- **Neden:** Sahibinin onayı: ödenmeyen havale siparişleri art arda
  verilerek toplam kullanım sınırı olan bir kupon (K-85) tüketilmesin.

### K-180 · Tutarlar tam liraya yuvarlanmaz
- Ürünün girilen fiyatı (KDV hariç) tam lira da kuruşlu da olabilir ve
  hiç değişmez. Fiyatlar şirketten gelecek fiyat listesiyle güncellenecek.
- Hesaplanan tutarlar kuruşuyla kalır, tam liraya yuvarlanmaz:
  - KDV dahil fiyat;
  - kampanya fiyatı (yüzde indirimin karşılığı);
  - yüzdelik kupon indirimi;
  - vade farkı;
  - panelde tahmini banka komisyonu.
- Para 1 kuruştan küçük taşınamadığı için her hesap kuruşa çekilir
  (2 hane).
  - **Örnek:** KDV hariç 999.999 ₺ + %20 KDV = 1.199.998,80 ₺.
- Sitede ve panelde tam tutar kuruşsuz ("₺1.200"), kuruşlu tutar iki
  haneyle ("₺1.198,80") yazılır.
- **Neden:** Sahibinin kararı: projedeki hesaplar ondalık içeriyorsa
  yuvarlanmasın; siparişteki KDV tam %20 tutsun.

### K-182 · Canlı adreste sağlayıcı temsiliyse kart kapalı
- Canlı adreste (arama motorlarına açık alan adı, bugün zenweld.com) kartla
  ödemenin sağlayıcısı hâlâ "temsili" ise (`ODEME_SAGLAYICI` boş ya da
  `temsili`) kartla ödeme kapalıdır: ödeme sayfasında yalnızca Havale /
  EFT görünür, sunucu kartlı siparişi almaz.
- Ödeme kuruluşu bağlanıp `ODEME_SAGLAYICI`'ya adı yazılınca kart
  kendiliğinden açılır. Demo ve deneme adreslerinde temsili kart açık
  kalır.
- **Neden:** Sahibinin kararı: canlıda bankayla anlaşılıp kartla ödeme
  açılacak; o zamana kadar ayar unutulursa kartlı sipariş para
  çekilmeden "ödendi" sayılmasın (K-97).

---

## 5. Stok ve SAP; bayiler ve online satıcılar

### K-20 · Zenweld'de her ürün her zaman stokta — Değişti → K-82
- Eski karar: Zenweld deposu için stok sınırı yoktu; yayındaki her ürün
  sepete eklenebiliyordu.
- Neden değişti: sahibinin bilgisi; Zenweld deposunda her üründe stok
  olmayabilir, depo stoğu SAP'tan okunur.

### K-28 · Stok panelden dosyayla yüklenir
- Bayiler ve satıcılar stoklarını ürün kodu + adet (+ fiyat, link) olarak
  gönderir; dosya (CSV/XLSX) panelden yüklenir. E-postayla otomatik alma
  şimdilik yok.
- Her dosya o kaynağın **tam listesidir**; dosyada olmayan ürün stoktan
  çıkar.
- Sitede adet değil, yalnızca "stokta olan" bayi ve satıcılar görünür.
- Stok geçerlilik süresi 3 gündür; panelden değişir.
- Satıcının fiyatı ve linki dosyadan gelir; **fiyat sitede gösterilmez.**
- Veritabanı modunda stok satırları `dealer_stock` ve `retailer_stock`
  tablolarındadır.
- **Neden:** Bayiler günlük liste gönderiyor; tam liste kuralı stoktan
  çıkan ürünü de yakalar; süre sınırı bayat veriyi gizler.

### K-29 · Bayi ve online satıcının sitede görünüşü
- Bayiler yalnızca ürün sayfasındaki "Stoktaki Bayileri Gör" haritasında
  görünür; yalnızca stoğu olanlar.
- Online satıcı kartı ürünün satıcının sitesindeki sayfasına gider;
  kartta "STOKTA" yazmaz.
- Stok tablosunda fiyat ve link ayrı sütunlardır; bayiler link göndermez
  (online mağazası olan hariç).

### K-30 · Bir bayinin en fazla bir online mağazası
- Online mağazası olan bayi, Online Satıcılar'daki kaydına bağlanır; bir
  mağaza en fazla bir bayiye bağlıdır.
- Bu bayi tek dosya gönderir; ürünleri hem haritada hem online satıcı
  kartında görünür.

### K-31 · "Ürün Bazında" stok sekmesi kaldı
- Stok Matrisi'ndeki "Ürün Bazında" sekmesi kaldırılmadı.
- **Neden:** "Bu ürün hangi bayide var?" sorusunu tek ekranda cevaplar;
  diğer sekmeden aynı cevap için her bayi tek tek açılmalıdır. Panel ana
  sayfasındaki "stokta olmayan ürünler" listesi de bu sekmeye bağlanır.

### K-32 · Başlıksız stok dosyası uygulanmaz
- Dosyada "Kod" ve "Adet" başlıklı satır bulunamazsa dosya uygulanmaz
  (sütun sırası tahmin edilmez).
- **Neden:** Başlık silinince ürün adındaki sayı adet sanılıp sessizce
  uygulanıyordu.

### K-33 · Bayi türü; "Showroom" etiketi yok
- Bayi türü Yetkili Bayi, Yetkili Servis ya da ikisi birden olabilir;
  panelden girilir.
- "Showroom" etiketi kullanılmaz (Bayilik Başvurusu'ndaki "Showroom var
  mı?" sorusu kalır).

### K-82 · Zenweld depo stoğu SAP'tan; stokta olmayan ürün sepete eklenmez
- Zenweld deposunun stoğu SAP'tan okunur. SAP ekibi ürün başına
  "kullanılabilir stok" görünümü (view) hazırlar; sunucu bunu düzenli
  aralıklarla okuyup kendi veritabanına yazar. Görünüm sayfa açılırken
  sorgulanmaz (K-83).
- Bayi ve online satıcı stokları ayrıca gösterilmeye devam eder.
- Panelde Ürünler listesinde depo stoğu görünür.
- Depoda stoğu olmayan ürünün sayfasında ve ürün kartında **STOKTA YOK**
  yazar; ürün sepete eklenemez. Sepetteki adet de stokla sınırlıdır
  (K-181).
- Görünümün adı ve okuma sıklığı K-84'te. Kolonları ve bağlantı yolu SAP
  ekibinden gelecek ([VERITABANI.md](VERITABANI.md) › Açık sorular).

### K-84 · SAP: stok 15 dakikada bir okunur; site siparişleri SAP'a satış siparişi olarak girilir
- SAP stok görünümünün adı `AVAILABLE_STOCK` olacak (kesinleşmedi;
  farklı çıkarsa değiştirilir). Sunucu görünümü **15 dakikada bir** okur.
- SAP'ta torç ve ara paket uzunluğuna göre ayrı stok kalemi yoktur; bu
  seçenekler makinenin SAP kaleminin stoğunu gösterir
  ([IS-KURALLARI.md](IS-KURALLARI.md) › Zenweld depo stoğu).
- Site siparişleri SAP'a **satış siparişi** olarak kaydedilir (SAP'ın
  sipariş API'siyle, ör. `SALES_ORDER`). SAP belge numarası ve aktarım
  durumu panelde sipariş detayında görünür (K-108). **Ek → K-136:**
  aktarım kalır; açılıp açılmayacağı canlıdan önce kararlaştırılır.
- Açık konu: görünümün kolonları, bağlantı bilgileri ve sipariş API'sinin
  ayrıntıları SAP ekibinden gelecek
  ([YAPILACAKLAR.md](YAPILACAKLAR.md) › Şirketten öğrenilecekler › SAP
  danışmanı).

### K-93 · SAP stok okumasında yarım okuma koruması
- Önceki okumada en az 10 kalem stoktayken yeni okumada stoktaki kalem
  sayısı bunun yarısının altına düşerse okuma uygulanmaz; son stok kalır,
  hata okuma kaydına yazılır.
- Okuma doğruysa elle zorla uygulanır (`npm run sap:stok zorla`).
- **Neden:** Yarım gelen ya da bozuk bir okuma bütün ürünleri bir anda
  STOKTA YOK yapmasın. Bayi dosyalarında aynı durum uyarı verir; otomatik
  işte uyarıyı görecek kimse olmadığı için okuma reddedilir.

### K-136 · SAP'a sipariş aktarımı kalır
- Bugün fiziki ve online satışları SAP'a şirketteki ekip elle giriyor.
- Site siparişlerini SAP'a gönderen aktarım sırası (K-84, K-108) kodda
  **kalır**; SAP'a yazan parça henüz yok, bugün SAP'a hiçbir şey gitmiyor.
- Canlıya çıkmadan kararlaştırılacak: aktarım açılacak mı, ekip elle
  girmeye devam mı edecek. Elle girişte kalınırsa SAP bağlı değilken
  sipariş sıraya girmez ve paneldeki "SAP Aktarımı" kutusu görünmez
  yapılır ([YAPILACAKLAR.md](YAPILACAKLAR.md) › Zenweld depo stoğu (SAP)).
- **Neden:** Sahibinin kararı. Sipariş SAP'a siteden yazılırsa SAP
  belgesinde site sipariş numarası olur ve makinenin seri numarası
  siparişle kendiliğinden eşleşir (K-132).

### K-181 · Sepetteki adet depo stoğuyla sınırlı
- Sepete en çok depoda (SAP) satılabilecek adet kadar eklenir. Fazlası
  istenince adet sınırda kalır ve "Bu ürün için stokta yalnızca N adet
  bulunuyor." yazar (ürün sayfası, ürün kartı, seçenek penceresi, sepet).
- Satılabilecek adet stok miktarının tam kısmıdır; 1 adetten az stok
  stokta sayılmaz.
- Aynı SAP kalemini paylaşan seçenekler stoğu birlikte kullanır.
- Stok sonradan azalırsa fazla satırla ödemeye geçilmez; sunucu da
  siparişi almaz.
- **Neden:** Sahibinin kararı: SAP'ta 1 adet varken 99 adetlik sipariş
  alınmasın (K-82 genişledi).

---

## 6. Üyelik ve hesap

### K-34 · Yeni üye onay beklemez
- Üye olan kişi hemen siteyi kullanır; panelden onay gerekmez.
- "Onay Bekliyor" üyelik durumu yoktur; durumlar Aktif ve Askıda.

### K-35 · Yönetici kendini kilitleyemez
- Yönetici kendi rolünü değiştiremez ve kendini askıya alamaz.
- Son aktif yöneticinin rolü düşürülemez, askıya alınamaz, silinemez.
- **Neden:** Tek yönetici kilitlenirse panele kimse giremez.

### K-36 · Üye silinince adresleri de silinir
- Üyenin kayıtlı adresleri onunla birlikte silinir.
- Siparişleri, teklifleri, servis talepleri ve yorumları geçmiş kayıt
  olarak kalır.

### K-37 · Hesabım kolaylıkları
- Hesabım menüsünde özet sayfasına dönmek için **Genel Bakış** vardır.
- Garantilerim'de yeni garanti kaydı, Adreslerim'de yeni adres eklenir;
  ödeme ekranında kayıtlı adres seçilir ya da yeni adres eklenir.
- Ürün sayfasında favori kalbi **Sepete Ekle düğmesinin yanındadır.**

### K-68 · Üye hesabını kendisi siler; KVKK başvuru formu ileride düşünülecek
- Hesabım › Profil'de **Hesabımı Sil** vardır (seçenek 2a): üye
  şifresiyle onaylayıp hesabını hemen siler (panelden silmeyle aynı
  kural).
- Önerilen diğer yol (seçenek 2b), Hesabım'da "Verilerimle ilgili
  başvuru" formudur (talep e-postayla Zenweld'e gider, işlemi yönetici
  yapar). Bugün yoktur; **ileride düşünülecek**.
- Silinen hesabın diğer kayıtlarındaki kişisel verilerle ilgili açık
  konular: [YAPILACAKLAR.md](YAPILACAKLAR.md) › Hesap silme — açık
  konular (2b için madde 10).

### K-94 · Üyelik: oturum süresi, şifre, giriş mesajı ve deneme sınırı
- Veritabanı modunda (üyelik sunucuda):
  - **Oturum süresi:** Sitede 30 gün; her ziyarette uzar. Panelde
    girişten 8 saat sonra biter; uzamaz.
  - **Şifre:** Yeni şifre en az 8 karakter. Var olan şifreler etkilenmez.
  - **Giriş hata mesajı:** Tek mesaj: "E-posta ya da şifre hatalı."
    ("Hesap bulunamadı" / "şifre hatalı" ayrımı bir e-postanın üye olup
    olmadığını ele veriyordu.)
  - **Yanlış şifre sınırı:** Bir hesaba 15 dakikada 10 yanlış denemeden
    sonra o hesaba 15 dakika giriş yapılamaz: "Çok fazla deneme yapıldı.
    15 dakika sonra tekrar deneyin." (**Değişti → K-183:** sınır hesap +
    ziyaretçinin adresi başına; ayrıca hesap başına üst sınır.)
  - **Panelde adres sınırı (sahibinin kararı):** Aynı adresten (IP) 15
    dakikada 10 başarısız panel girişinden sonra o adresten panele 15
    dakika giriş denenemez (hangi e-postayla olursa olsun; aynı mesaj).
    Başarısız girişler İşlem Kaydı'na yazılmaya devam eder; adres
    kapalıyken gelen denemeler yazılmaz (kayıt dolmasın).
- **Neden:** Güncel güvenlik önerileri; müşteri sık sık giriş yapmak
  zorunda kalmasın, panel ise iş günü sonunda kapansın.

### K-95 · Şifre sıfırlama bağlantısı
- "Şifremi unuttum"da hesap olsa da olmasa da aynı mesaj gösterilir.
- Hesap varsa e-postayla tek kullanımlık bir bağlantı gider; bağlantı
  **1 saat** geçerlidir.
- Aynı hesap için **15 dakikada en fazla bir** bağlantı üretilir; yeni
  bağlantı eskisini geçersiz kılar.
- Yeni şifre belirlenince üyenin bütün oturumları kapanır; üye giriş
  sayfasına gider.
- **Neden:** Bağlantı ele geçse de kısa süre ve tek kullanım zararı
  sınırlar; sık istek e-posta kutusunu doldurmasın.

### K-96 · Favoriler ve adresler üyenin hesabında
- Veritabanı modunda:
  - Giriş yapmış üyenin adresleri ve favorileri hesabında tutulur; her
    cihazda aynı liste görünür.
  - Giriş yapmadan eklenen favoriler tarayıcıda durur. Üye giriş yapınca
    bunlar hesaptaki favorilere eklenir ve tarayıcıdan silinir.
  - Çıkışta favoriler hesapta kalır; sitede kalpler boş görünür.
  - Üye başına en fazla **20 adres** ve **500 favori**.
- **Neden:** Üye favorisini telefonda da bilgisayarda da görsün; sınırlar
  tek bir hesabın sınırsız kayıtla veritabanını şişirmesini önler.

### K-183 · Yanlış şifre sınırı hesap + adres başına; hesap başına üst sınır
- Veritabanı modunda; site üyeliği, panel ve teknik servis paneli girişinde
  (şifre değiştirme ve hesap silmedeki şifre denemesi de):
  - **Hesap + adres:** Bir hesaba aynı adresten (IP) 15 dakikada 10 yanlış
    denemeden sonra o adresten o hesaba 15 dakika giriş yapılamaz. Başka
    adresten giriş sürer.
  - **Hesap başına üst sınır:** Bir hesaba bütün adreslerden toplam 15
    dakikada 50 yanlış denemede hesap herkese (sahibine de) 15 dakika
    kapanır. Arada yapılan başarılı giriş bu toplamı silmez.
  - Mesaj ikisinde de aynı: "Çok fazla deneme yapıldı. 15 dakika sonra
    tekrar deneyin."
  - Olmayan hesap da aynı sayılır: yanıtlar ve kilit hesabın olup
    olmadığını ele vermez.
  - Şifre değişince (değiştirme, sıfırlama, yöneticinin komutu, panelde
    servis hesabının şifresi) hesabın bütün sayaçları ve kilidi silinir.
- **Neden:** Sahibinin kararı: e-postayı bilen biri hesabı (yöneticiyi de)
  tek adresten sürekli kilitli tutamasın; çok sayıda adresten deneyen de
  sınırsız tahmin yapamasın.

### K-184 · E-posta doğrulaması
- Veritabanı modunda:
  - Yeni üye kayıttan hemen sonra giriş yapmış olur ve siteyi kullanır
    (K-34 sürer). E-postasına tek kullanımlık doğrulama bağlantısı gider;
    bağlantı 24 saat geçerlidir, Hesabım'dan 15 dakikada bir yeniden
    istenir.
  - E-posta doğrulanana kadar e-postaya bağlı bilgiler kapalıdır:
    Hesabım › Garantilerim, garanti faturası ve kişiye özel kupon (K-86).
  - Kayıtlı bir e-postayla kayıt denenince mesaj e-postanın kayıtlı
    olduğunu açıkça söylemez ("Bu e-postayla hesap açılamadı…"); hesap
    aktif bir site üyesininse sahibine "bu adresle kayıt denendi" e-postası
    gider (aynı adrese 15 dakikada bir).
  - Şifre sıfırlama bağlantısıyla şifresini yenileyen üye de doğrulanmış
    sayılır. Bu kararın öncesinde açılmış hesaplar doğrulanmış sayılır.
- Demo modunda doğrulama yoktur.
- **Neden:** Sahibinin kararı: başkasının e-postasıyla kaydolan, o kişinin
  garanti kaydını, faturasını ve kişiye özel kuponunu görüp kullanamasın;
  site yine hemen kullanılsın.

---

## 7. Garanti ve servis

### K-38 · Garanti kayıt formu
- Alanlar: Ad Soyad, e-posta, telefon, şehir, posta kodu, adres, ürün
  kategorisi, model, seri numarası, satıcı VKN ve "12 ay ücretsiz garanti
  uzatması istiyorum" (boş gelir).
- **Değişti → K-166:** uzatma kutusu kalktı; +1 yıl yalnızca Force
  serisine, kendiliğinden.
- Satın alma tarihi sorulmaz; garanti kayıt tarihinden başlar.
- **Değişti → K-133:** bayiden alınan makinede fatura zorunlu; kayıt
  fatura tarihinden 30 günden sonra yapılırsa garanti fatura tarihinden
  sayılır. Seri numarası ilk sorulur; model satış kaydından gelir.

### K-39 · Aynı seri numarası iki kez kaydedilemez
- "Bu seri numarası daha önce kaydedilmiş." uyarısıyla kayıt engellenir.

### K-40 · "+12 ay" ve 29 Şubat
- Panelde "+12 ay" mevcut bitiş tarihine 12 ay ekler, kaldırılınca 12 ay
  çıkarır; elle girilmiş tarih korunur.
- Bitiş 29 Şubat ise açıp kapatınca tarih bir gün kayar (1 Mart). Bu
  **bilerek düzeltilmedi.**
- **Değişti → K-192:** gün o ayda yoksa ayın son günü alınır; 29 Şubat
  + 12 ay 28 Şubat olur, kapatınca tarih 28 Şubat'ta kalır.
- **Neden:** Çok nadir (dört yılda bir gün) ve tarih elle
  düzeltilebiliyor; "ay sonuna sabitleme" de kaymayı tamamen gidermiyor,
  ek bir alan gerektiriyor.

### K-41 · Servis talebi formu
- Destek ve Garanti › Servis Talebi.
- Alanlar: makine türü (Kaynak ve Lazer makineleri altındaki
  kategoriler), model, talep nedeni (Kurulum, Bakım, Onarım,
  Kullanım/Bakım Eğitimi), 400 karakterlik şikayet, iletişim bilgileri ve
  zorunlu gizlilik onayı.
- Talepler panelde Servis Talepleri'ne düşer.
- **Ek → K-117:** il 81 illik listeden seçilir; talebin durumları ve
  yetkili servise yönlendirme K-117'de.
- **Ek → K-134:** seri numarası ilk sorulur ve zorunludur; garanti kaydı
  yoksa fatura eklenebilir (K-143). Panel ekranının adı Servis
  Kayıtları.

### K-117 · Servis talebi en yakın yetkili servise yönlendirilir — Değişti → K-134
- **Değişti → K-134** (teknik servis modülü 3. aşama): talep servise
  kendiliğinden atanıyor, servis talebi kendi ekranında görüyor, müşteri
  ara durumları ve servis üstlenince servisin bilgisini görüyor. Yakınlık
  kuralı ve KVKK metni kaldı. Aşağısı eski hali.
- **Form:** İl 81 illik listeden seçilir. KVKK metni, adın, telefonun,
  e-postanın ve adresin talebi üstlenecek yetkili servis noktasıyla
  paylaşılacağını söyler.
- **Müşteriye e-posta:** Talep gelince yalnızca bir e-posta gider:
  "Talebiniz başarıyla oluşturulmuştur. En yakın yetkili servisimiz
  sizinle iletişime geçecektir." Talep numarası ve özeti vardır; servis
  bilgisi yoktur.
- **Durumlar:** Yetkili servis atanması bekleniyor → Yetkili servis
  atandı → Tamamlandı. Panelde ve müşterinin Hesabım › Servis
  Taleplerim'inde aynı yazı görünür. Eski "İşlemde" kayıtları "Yetkili
  servis atandı" oldu.
- **Müşteri servis bilgisini görmez:** Hesabım'da ve e-postada servis
  noktasının adı ve iletişim bilgisi gösterilmez; yetkili servis
  müşteriyle kendisi iletişime geçer.
- **Panel:** Talebin içinde en yakın yetkili servis önerilir: önce aynı
  ilçe, sonra aynı il, yoksa müşterinin il merkezine kuş uçuşu en yakın
  servis. Yönetici listeden başka servis seçebilir. "Yetkili servis
  atandı" servis seçilmeden kaydedilmez.
- **Servise e-posta:** Yönetici servisle panelden yazışır. İki hazır
  metin vardır: önce **talep bildirimi** (talep no, makine, şikayet,
  ilçe/il; müşterinin kişisel bilgisi yok), servis talebi üstlenip durum
  "Yetkili servis atandı" yapılınca **müşteri bilgileri**. Servisin
  yanıtı talebin yazışmalarına düşer (K-116).
- Bayilerin e-posta adresi panelde (Bayiler) girilir; servis
  e-postaları bu adrese yazılır.
- **Neden:** Sahibinin kararı. Kişisel bilgiler yalnızca talebi üstlenen
  servisle paylaşılsın (KVKK); müşteriye servis ataması gibi ara durumlar
  gösterilmesin; yönetici servisle e-posta üzerinden, panelden konuşsun.

### K-119 · Garanti süresi 12 ay — Değişti → K-139
- Zenweld ürünlerinin garanti süresi **12 aydır**. Sık Sorulan Sorular,
  ürün verisi ve paneldeki yeni ürünün başlangıç değeri buna göredir;
  ürün bulunamazsa garanti bitişi de 12 ayla hesaplanır.
- Online kayıtta istenen 12 ay ücretsiz uzatma (K-38) ayrıca eklenir.
- **Neden:** SSS'de "kaynak makineleri 24 ay, aksesuar ve sarf 12 ay"
  yazıyordu, ürün verisi 12 ay diyordu; sahibi süreyi 12 ay olarak
  belirledi.

### K-131 · Teknik servis modülü: ayrı giriş, ayrı panel
- Yetkili servisler ve merkez servis için ayrı bir modül kurulur
  (`/teknik-servis`). Ana sitenin hiçbir sayfasını içermez; kendi
  tasarımı vardır.
- **Giriş:** kullanıcı adı ve şifre; "Şifremi unuttum" ve "Giriş yap".
  E-posta alanı ve "Üye ol" yoktur. Hesapları Zenweld açar.
- **Şifremi unuttum:** sıfırlama linki hesabın kayıtlı e-postasına gider
  (girişte e-posta sorulmaz).
- Ana sitenin `/giris` sayfasında modüle giden bir bağlantı vardır.
- **Kullanıcılar:** yetkili servisler ve merkez servis. Teknisyen ayrı
  hesap değildir; kayıtta seçilen bir isimdir.
- **Oturum:** servis oturumu girişten 12 saat sonra biter, uzamaz.
- Yönetici modülü yönetim panelinden görür ve yönetir: panel menüsünde
  **Teknik Servis** grubu. Servis Talepleri ekranı da bu gruptadır
  (eskiden Müşteriler ve Servis grubundaydı; 3. aşamadan beri adı Servis
  Kayıtları).
- Kapsam, aşamalar ve yapılacaklar:
  [TEKNIK-SERVIS.md](TEKNIK-SERVIS.md) (K-137).
- **Neden:** Sahibinin kararı. Zenweld üretici ve satış sonrası servis
  veren bir şirkettir; servis süreci tek yerden kaydedilsin ve izlensin.

### K-132 · Makine seri numarası SAP satış kayıtlarından okunur
- Seri numarası, Zenweld'den çıkış tarihi ve alıcı SAP'taki satış
  kayıtlarından okunur; geçmiş satışlar dahil. Alıcı bayi ya da doğrudan
  son kullanıcı olabilir.
- Site SAP'a seri numarası yazmaz; fiziki ve online satışları SAP'a
  şirketteki ekip girer.
- Okunan kayıt sitedeki ürünle (ürün kodu) ve bayiyle (VKN) eşleşir; her
  okumada eşleşme yenilenir (siteye sonradan eklenen ürün, Bayiler'e
  sonradan girilen VKN). Site sipariş numarası varsa kayıtta saklanır.
- Alıcının bayi mi son kullanıcı mı olduğu SAP'ta kayıtlıdır ve oradan
  gelir (online ve fiziki satışta aynı); site tahmin etmez, "belirsiz"
  alıcı yoktur.
- Alıcının adı ve VKN'si ile eşleşen bayi de kayıtta tutulur: Fatura
  Kontrol, faturayı kesen firmanın makinenin satıldığı bayi olup
  olmadığına bunlarla bakar.
- Sitede satılan makinenin seri numarası siparişe bağlanır. **Değişti →
  K-144:** sipariş numarası kayıtta saklanır ama siparişte (panel,
  Hesabım) gösterilmez.
- Seri numarası Ekipmanlar bölümündeki ürünler içindir; garanti kaydı da
  bu ürünler için açılır.
- Kayıtlar yalnızca SAP'tan gelir: online ve fiziki satışların hepsi
  SAP'tadır. Panelden dosya (CSV) yüklenmez.
- SAP ekibi SAP'nin veritabanında satış kayıtlarını içeren bir görünüm
  (view) hazırlar; site oradan okur. Görünüm hazır olana kadar okuma işi
  deneme dosyasını okur (depo stoğundaki gibi, K-82).
- Seri numaraları sistemin **arka plan verisidir**: canlıda panelde
  ekranı yoktur; panelden eklenmez, düzenlenmez, silinmez. Demo modunda
  örnekler Teknik Servis › Seri Numaraları'nda salt okunur listelenir.
  Garanti kaydı ve servis bu kayıtları kullanır.
- **Neden:** Sahibinin kararı. Garantili ve garanti dışı ayrımı seri
  numarasıyla yapılır; bayiden alt satıcıya geçiş SAP'ta olmadığı için
  son halka müşterinin faturasından anlaşılır.

### K-133 · Garanti: fatura zorunlu, Fatura Kontrol, 30 günlük kayıt süresi
- Garanti kaydında **fatura zorunludur** (görsel ya da PDF, tarih,
  numara).
- **Fatura Kontrol (FT Kontrol):** seri numarası, fatura ve garanti kaydı
  karşılaştırılır. Kararı merkez servis ve yönetici verir; yetkili servis
  karar vermez (tamirin garantili sayılması onun gelirini etkiler).
- **Garanti başlangıcı:**
  - Kayıt fatura tarihinden sonraki **30 gün içinde** yapılırsa garanti
    kayıt gününden başlar (K-38) ve 12 ay uzatma istenebilir.
  - Daha geç yapılırsa garanti **fatura tarihinden** sayılır; uzatma
    verilmez.
- **Zenweld'in doğrudan sattığı makine:** siteden alınan ya da SAP
  kaydında alıcısı son kullanıcı olan makinede fatura yüklemesi istenmez;
  satış tarihi ve alıcı SAP kaydından (sitede siparişten) bilinir, fatura
  tarihi yerine bu tarih kullanılır. Bayiden ya da alt satıcıdan alınan
  makinede fatura zorunludur (bayinin makineyi ne zaman sattığı SAP'ta
  yoktur).
- **Fatura dosyasını görenler:** yönetici, müşteri (kendi faturasını),
  merkez servis ve **yalnızca üstlendiği talepte** yetkili servis
  (üstlenmenin tanımı K-134'te; sahibinin onayı, kod incelemesi 6.2:
  faturada müşterinin adı, adresi ve vergi bilgisi var, talebi
  üstlenmemiş servis görmemeli). Fatura Kontrol kararını yine yalnızca
  merkez servis ve yönetici verir.
- Garanti süresi 24 aydır; online kayıtta istenirse +12 ay uzatma (K-139).
  **Değişti → K-166:** uzatma istenmez; Force serisine koşullarıyla
  kendiliğinden. 30 gün kuralı aynen kalır.
- **Neden:** Sahibinin kararı. Makineyi 1,5 yıl kullanıp arıza çıkınca
  kaydolan müşteri bedelsiz tamir alamasın; zamanında kaydolan müşteri
  bugünkü hakkını korusun.

### K-134 · Servis talebi akışı: otomatik atama, üstlenme, ücret onayı
- K-117'nin yerini alır; yakınlık kuralı (aynı ilçe, aynı il, en yakın)
  kalır.
- Talep **en yakın yetkili servise kendiliğinden** atanır. Her yetkili
  servis her makineye bakar.
- **Merkez servis de yakınlık sıralamasına girer:** bir servis noktası
  sayılır; merkeze en yakın müşterinin talebi doğrudan merkeze atanır
  (sahibinin kararı). Bunun için merkez servisin adresi ve konumu
  girilir.
- Servis talebi **üstlenir** ya da **reddeder**; müşterinin iletişim
  bilgilerini üstlenince görür.
- **Üstlenme sayılan:** talep o servise atandıktan sonra servis talebi
  kendisi üstlenir, elden kaydı kendisi açar ya da yönetici talebi çalışma
  durumuna (Servis üstlendi, İnceleniyor, İşlemde) alır (servis adına).
  Yöneticinin üstlenilmemiş talebi kapatması (Tamamlandı, İptal) üstlenme
  sayılmaz: işi yapmamış servis müşterinin bilgisini görmez. Talep başka
  servise atanınca üstlenme baştan başlar. Servisin müşteri bilgisini ve
  faturayı, müşterinin servis bilgisini görmesi buna bağlıdır (sahibinin
  onayı, kod incelemesi 6.1). Reddedilen talep sıradaki servise, yoksa
  merkez servise geçer. Yetkili servis çözemediği işi merkez servise
  devreder.
- Müşteri **ara durumları** ve servis üstlendikten sonra **servisin adını,
  adresini ve telefonunu** görür.
- **Ücret onayı:** garanti dışı işte ücreti müşteri sitede onaylar.
  Merkez servis ve yetkili servis de müşteri adına onayı işleyebilir;
  kimin, ne zaman işlediği kaydedilir.
- **Üye olmayan müşteri** durumu talep numarası ve telefonunun son 4
  hanesiyle sorgular; ücret onayını da böyle verir (K-190).
- Yönetici bütün kayıtları görür, talebi başka servise atayabilir.
- **Yöneticinin müdahalesi:** talep üstlenilmeden önce yönetici her duruma
  alabilir. Üstlenildikten sonra işin akışına karışmaz: yalnızca
  **Tamamlandı** ya da **İptal** yapar; servis işi bırakmak isterse talebi
  başka bir servis noktasına atar (sahibinin kararı, kod incelemesi 6.4).
  Bu yüzden müşterinin onayını bekleyen liste yöneticinin elinde başka
  bir duruma geçip kararsız kalmaz; kapanan ya da başka servise geçen
  talepte karar verilmemiş liste "geri çekildi" sayılır.
- Müşteri makineyi yetkili servise ya da merkez servise elden getirirse
  kaydı servis kendi panelinden açar; kayıt o servisin işi olarak başlar.
- Paneldeki iki hazır e-posta ("Servise talep bildirimi", "Servise
  müşteri bilgileri") kalkar; servise yalnızca kişisel bilgi içermeyen
  "yeni talebiniz var" e-postası gider.
- **Uygulama:** atama, üstlenme ve ret, devir, durumlar, müşterinin
  gördüğü, durum sorgusu ve elden kayıt 3. aşamada yapıldı; ücret onayı
  5. aşamada. Ayrıntılar K-143'te.
- **Neden:** Sahibinin kararı. Servis talebi kendi ekranında görsün;
  müşteri makineyi nereye götüreceğini ve ücreti bilsin. Teknolojiye uzak
  müşteriler (ör. yaşlı kullanıcılar) için onayı servis de işleyebilsin.

### K-135 · Servis iş kaydı, maliyet ve hakediş
- Her servis işinde yapılanlar, süre, teknisyen ve değişen parçalar
  kaydedilir. Parça, modelin patlatılmış şemasından seçilerek maliyet
  listesine eklenir.
- **Fiyat listeleri:** yedek parça; işçilik ve kurulum (makine modeline
  göre); yol ücreti. **Ek → K-146:** işçilik şimdilik işlem başına; yol
  ücreti km başına.
- Garantili tamirde yetkili servise **işçilik ödenir**: maliyet listesinde
  müşteriye yansıyan tutar ve servis hakedişi ayrı tutulur. **Ek →
  K-149:** garantili işte kullanılan parçanın bedeli de hakedişe eklenir.
- Zenweld operasyonu model, parça, yetkili servis ve teknisyen bazında
  inceler. **Analizi yalnızca Zenweld görür:** yönetim panelinde, Teknik
  Servis grubunun altında; servis panelinde analiz yoktur.
- **Neden:** Sahibinin kararı (toplantıdaki "Yetkili Servis" panosu).

### K-139 · Garanti süresi 24 ay (2 yıl)
- Zenweld ürünlerinin garanti süresi **24 aydır** (K-119'daki 12 ayın
  yerine). Ürün verisi, Sık Sorulan Sorular, ürün sayfasındaki "24 ay
  garanti" ve paneldeki yeni ürünün başlangıç değeri buna göredir; ürün
  bulunamazsa garanti bitişi de 24 ayla hesaplanır.
- Online kayıtta istenen 12 ay ücretsiz uzatma (K-38) ayrıca eklenir:
  uzatmayla toplam 36 ay (3 yıl). **Değişti → K-166:** +12 ay yalnızca
  Force serisine (Force bayisinin faturası ya da Zenweld'in doğrudan
  satışı), kendiliğinden.
- **Neden:** Sahibinin kararı. Örnek garanti kayıtlarından ikisi 24 aya
  göre yazılmıştı (biri uzatmayla 3 yıl), ürün verisi 12 ay diyordu;
  sahibi süreyi 2 yıl + 1 yıl uzatma olarak belirledi.

### K-140 · Yedek parça listesi, patlatılmış şema ve parça değişim kaydı
- Yedek parçanın kodu, adı, fiyatı ve kullanıldığı modeller tutulur. Bir
  parça birden çok modelde kullanılabilir. Panelde parçadan modellerine,
  modelden parçalarına bakılır.
- Her model için patlatılmış şema (parçalanmış ürün fotoğrafı) yüklenir;
  bir modelin birden çok şeması olabilir. Şemadaki her parçanın numarası
  ve adı vardır.
- Servis iş kaydında şema açıkken fare bir parçanın üzerine gelince
  numarası, adı, kodu ve fiyatı önizlenir; tıklayınca parça seçilip
  maliyet listesine eklenir. Telefonda ve tablette dokununca aynı önizleme
  açılır.
- Yetkili servis ve merkez servis maliyeti oluştururken değiştirilen her
  parça için parça, model, seri numarası ve değişim nedeni kaydedilir.
  Neden hazır listeden seçilir (K-141); ayrıca açıklama yazılabilir.
- Analizde "hangi modelde hangi parça, hangi nedenle, kaç kez değişti"
  raporu çıkar (yalnızca Zenweld; K-135).
- **Neden:** Sahibinin kararı: arızaların model, parça ve neden bazında
  izlenmesi.

### K-141 · Parça değişim nedenleri sabit listedir
- Değişim nedeni hazır listeden seçilir; liste hep aynıdır. Panelden
  neden eklenmez, çıkarılmaz, değiştirilmez; liste yalnızca sahibinin
  kararıyla kodda değişir.
- İlk liste [TEKNIK-SERVIS.md › 6](TEKNIK-SERVIS.md#6-yedek-parça-şema-ve-parça-değişimi)'dadır
  (sahibinin isteğiyle önerildi; sahibi onayladı, K-148).
- **Neden:** Sahibinin kararı: değişim sebepleri hep aynı olabilir; sabit
  liste kayıtları ve raporları karşılaştırılabilir tutar.

### K-142 · Fatura Kontrol: ret garantiyi geçersiz yapar, yeni fatura sorgulamadan yüklenir
- Faturası **reddedilen** garanti kaydının garantisi geçersizdir: garanti
  sorgulamada "Geçersiz" yazar, Garantilerim'de ret nedeni görünür, panelde
  "geçerli" sayılmaz. Karar sonradan değiştirilebilir.
- **Yeni fatura istenen** kaydın sahibi yeni faturayı garanti
  sorgulamadan yükler: seri numarası ve kayıttaki e-posta adresiyle;
  üyelik gerekmez. Yükleyince kayıt yeniden "Kontrol bekliyor" olur.
- Ret ve yeni fatura isteminde karar notu zorunludur; müşteri bu notu
  görür.
- **Neden:** Sahibinin kararı. Yükleme kolay olsun diye üyelik
  istenmedi; seri numarasını ve kayıttaki e-postayı bilen başkasının da
  yükleyebileceği sahibine söylendi (yüklenen fatura yine kontrol edilir).

### K-143 · Talep akışı: merkez İstanbul'da, talepte fatura garanti kaydı açar, 24 saat uyarısı
- **Merkez servisin yeri:** İstanbul merkez (İkitelli OSB, Başakşehir).
  Adresi, ili, ilçesi, telefonu ve konumu panelde (Servis Hesapları ›
  merkez servis hesabı) değiştirilebilir; yakınlık sıralaması bu konuma
  göre yapılır.
- **Talepte fatura:** Makinenin garanti kaydı yoksa müşteri servis talebi
  formunda faturasını ekleyebilir; ekleyince garanti kaydı da açılır ve
  Fatura Kontrol'e düşer. Açık servis talebi olan makinenin fatura
  kontrolü listede en üstte durur.
- **Yanıtsız talep:** Servis 24 saat içinde üstlenmez ya da reddetmezse
  panelde uyarı çıkar; talep kendiliğinden başka servise geçmez,
  yönetici atar.
- **Neden:** Sahibinin kararı. Merkezin gerçek yeri; servise giden
  makinenin garantisi beklemeden kontrol edilsin; atama yöneticinin
  denetiminde kalsın.

### K-144 · Siparişte seri numarası gösterilmez; garanti kaydı seri numarasıyla
- Teknik servis modülünün 2.4 adımından (panelde sipariş detayında ve
  Hesabım › Siparişlerim'de makinenin seri numarası, siparişten tek
  tıkla garanti kaydı) vazgeçildi.
- Sitede makine alan müşteri de garanti kaydını bugünkü gibi garanti
  kaydı formunda seri numarasını yazarak yapar (Zenweld'in doğrudan
  satışında fatura istenmez; K-133).
- SAP kaydında site sipariş numarası varsa seri numarası kaydında
  saklanmaya devam eder (K-132); siparişle eşleştirilip gösterilmez.
  **Ek → K-158:** numara BT'den şart olarak istenir.
- **Neden:** Sahibinin kararı.

### K-145 · Bayilerin e-posta alanı silindi
- Bayiler ekranındaki ve bayi kaydındaki e-posta alanı kaldırıldı
  (veritabanında `dealers.email` kolonu da). K-60'taki "kullanılmayan alan
  silinmez" kuralının bu alan için istisnasıdır.
- Servis talebi e-postaları Teknik Servis › Servis Hesapları'ndaki
  hesapların adreslerine gider (K-134).
- **Neden:** Sahibinin kararı: alan K-134'ten beri kullanılmıyordu.

### K-146 · İşçilik işlem başına, yol ücreti km başına
- **İşçilik ücreti şimdilik işlem başınadır** (ör. "ana kart değişimi" bir
  işlem, bir fiyat). İleride makine modeline ve yapılan işleme göre
  değişebilir; sahibine sorulacak ve ona göre yeniden yapılacak.
- **Yol ücreti km başınadır.** Yalnızca servis müşterinin adresine
  gittiğinde çıkar; müşteri makineyi yetkili servise ya da merkez servise
  kendisi getirirse ya da kargoyla gönderirse çıkmaz.
- Yerinde yapılıp yapılmadığını **servis belirler** (iş kaydında); servis
  talebi formunda müşteriye sorulmaz.
- **Km gidiş-dönüş sayılır.** Km'yi sistem hesaplar: müşterinin adresiyle
  servis noktası (yetkili ya da merkez servis) arasındaki karayolu
  mesafesi, navigasyondaki gibi trafik kurallarına uyan en kısa rota
  (kuş uçuşu değil). Bunun için bir harita/rota servisi bağlanır
  ([SUNUCU.md](SUNUCU.md) › 15).
- **Km ücreti bütün servislerde aynıdır.**
- **Garantili işte yol ücretini Zenweld öder** (müşteriye yansımaz;
  servisin hakedişine girer).
- **Neden:** Sahibinin kararı.

### K-147 · Sembolik yedek parça ve patlak şema; gerçek liste Excel'le panelden
- Sistemi denemek için şimdilik **her makinede aynı tek parça** vardır:
  "Dijital panel", kod YP-0001, **1.000 ₺ (KDV dahil)**. Her makineye aynı
  sembolik patlak şema çizilir: panelden çıkan ok ve "1" numarası.
  (**Değişti → K-176:** örnek veride şema yalnızca ForceMIG 200'de;
  parça yine bütün makinelerde; sahibi onayladı.)
- Servis, üstlendiği talebin **maliyet listesine** parçayı şemadan seçerek
  ekler: fare "1"in üstüne gelince önizleme (numara, ad, kod, fiyat),
  tıklayınca seçim. **Değişim nedeni zorunludur** (K-141).
- Fiyatlar **KDV dahil** tutulur.
- **Gerçek liste:** Sahibi yedek parça listesini, fiyatlarını,
  parçaların kullanıldığı modelleri ve patlak şemaları Excel dosyasıyla
  verecek. Dosya panelden yüklenince değerler **hemen veritabanına**
  yazılır ve sistem onları kullanır; parça koduyla eşleşir (yeni parça
  eklenir, var olan güncellenir). Bilgisayardaki dosyada sonradan yapılan
  değişiklik kendiliğinden gelmez, dosya yeniden yüklenir.
- Sembolik parça ve şema canlıya yüklenmez (`db:yukle`); gerçek liste
  panelden gelir.
- **İleride (sahibinin bilgisi):** her modelin kendi patlak şemaları
  yüklenecek; sahibi her şemadaki parçaların adlarını ve fiyatlarını da
  verecek.
- **Neden:** Sahibinin kararı: kurulan sistem gerçek liste gelmeden
  denenip çalışır görülsün.

### K-148 · Değişim nedenleri onaylandı; garantiye etkisi örnek; ücreti reddedilen parça raporda yok
- Önerilen 12 değişim nedeni kullanılır (K-141).
- Nedenlerin garantiye etkisi (garanti kapsamında / garanti kapsamı
  dışında / garantiyi bozar) **şimdilik örnektir**; garantiyi bozan ve
  garanti kapsamına girmeyen nedenlerin listesini sahibi verecek.
- Müşteri garanti dışı işte ücreti reddederse **değişmeyen parça
  raporda sayılmaz**.
- **Neden:** Sahibinin kararı.

### K-149 · Servisin parça stoğu tutulmaz; garantili işteki parçanın bedeli hakedişe
- Yetkili servisin ve merkez servisin **kendi parça stoğu tutulmaz**;
  sistemde servis deposu yoktur.
- Garantili işte servisin kullandığı parça Zenweld tarafından **yerine
  konmaz** (servise yeni parça gönderilmez); parçanın **bedeli servisin
  hakedişine eklenir**.
- **Neden:** Sahibinin kararı.

### K-150 · Km Google Maps ile hesaplanır; fiyat listeleri panelde
- Yol ücretinin km'si **Google Maps** ile hesaplanır (adres bulma ve
  karayolu rotası; K-146). Google'ın aylık ücretsiz kotası bugünkü
  hacimde yeterli; anahtar yalnızca sunucuda durur. Bağlantı 5. aşamada
  kurulur.
- İşçilik (işlem başına), kurulum (modele göre) ve km ücreti panelde
  **Teknik Servis › Fiyat Listeleri**'nden girilir; tutarlar TL, KDV
  dahil. Zenweld gerçek fiyatları girene kadar örnek değerler durur;
  örnekler canlıya yüklenmez.
- **Neden:** Sahibinin kararı: Türkiye adreslerinde en doğru sonuç ve
  ücretsiz kota.

### K-151 · Patlak şema: görsel panelden, numaralar Excel'le, yerleri panelde
- Her modelin şema görseli panelden **dosya olarak** yüklenir (JPG, PNG
  ya da WebP; PDF önce görsele çevrilir). Bir modelin birden çok şeması
  olabilir.
- Şemadaki numaralar ve bağlı oldukları parça kodları **Excel'le**
  yüklenir (Model, Şema Adı, Numara, Parça Kodu) ya da panelde tek tek
  eklenir.
- Numaranın görseldeki yeri Excel'de olmaz; panelde **görsele tıklayarak**
  işaretlenir.
- **Neden:** Sahibinin kararı (önerilen biçim onaylandı): şemalar görsel
  dosya olarak var, numaraların yerini Excel'de yazmak zor.

### K-152 · Sitede satılan makinenin garanti kaydı siparişteki e-postayla
- Zenweld'in doğrudan sattığı makine sitede satıldıysa (satış kaydında
  site sipariş numarası var), garanti kaydını yapanın e-postası
  **siparişteki e-postayla aynı** olmalıdır; büyük/küçük harf farkı
  gözetilmez.
- Aynı değilse kayıt **alınmaz**; müşteriye siparişteki e-postayla kayıt
  yapması söylenir.
- Aynı kural servis talebi formunda "Faturamı ekle" ile açılan garanti
  kaydında da geçerlidir; kayıt alınamazsa talep de gönderilmez.
- Fiziki satışta (sipariş numarası yok) e-posta karşılaştırılmaz.
- **Ek → K-158:** kontrolün çalışması için site sipariş numarası SAP satış
  kaydında tutulur ve ürün–seri numarası görünümünde gelir (BT'den şart).
- **Neden:** Sahibinin kararı: doğrudan satışta fatura istenmediği için
  seri numarasını bilen başka biri kaydı açabiliyordu.

### K-153 · İş kaydı: garanti kararı servisin, ücret onayı ve ret
- **Garanti kararı** işin tamamı içindir; servis iş kaydında "Garantili"
  ya da "Garanti dışı" seçer.
  - "Garantili" yalnızca makinenin garantisi geçerliyse ve bütün
    parçaların değişim nedeni "garanti kapsamında" ise seçilir. "Garanti
    kapsamı dışında" ya da "garantiyi bozar" nedenli parça varsa seçilemez.
  - Garantili işte müşteriden ücret alınmaz; bütün tutarı Zenweld öder
    (servisin hakedişi). Garanti dışında bütün tutarı müşteri öder.
- **Ücret onayı:** garanti dışı işte müşteri maliyet listesini reddederse
  talep "İnceleniyor"a döner. Servis listeyi değiştirip yeniden onaya
  gönderir ya da işi onarmadan kapatır.
  - Onarmadan kapanan talep **İptal** olur; nedeni kendiliğinden yazılır
    ("Müşteri ücreti reddetti; makine onarılmadan iade edildi"), müşteri
    görür. Analizde diğer iptallerden ayrı sayılır.
  - Reddedilen liste kayıtta kalır; değişmeyen parça raporda sayılmaz
    (K-148).
- Ret halinde müşteriden **inceleme ya da tespit ücreti alınmaz**.
- **Km:** Google Maps anahtarı gelene kadar servis müşteriye olan mesafeyi
  (tek yön) elle yazar; km gidiş-dönüş sayılır. Anahtar gelince
  kendiliğinden hesaplanır, servis gerekirse düzeltir.
- **Neden:** Sahibinin kararı.

### K-154 · Garanti dışı iş müşteri onayı olmadan tamamlanmaz
- Garanti dışı işte servis talebi **Tamamlandı** yapamaz: müşteriye son
  gönderilen liste onaylanmış olmalı. Onaydan sonra liste değiştiyse
  (parça ya da ücret eklendi, silindi) yeniden onaya gönderilir.
- Listesi olan işte tamamlamadan önce garanti kararı verilmiş olmalı.
- Yönetici panelden talebi yine Tamamlandı yapabilir (müdahale; K-134);
  müşteriye giden "tamamlandı" e-postasına tutar yalnızca onaylanan liste
  sonradan değişmediyse yazılır.
- **Değişti → K-167:** liste boşsa garanti dışı iş de onaysız ve ücretsiz
  tamamlanır.
- **Neden:** Sahibinin kararı (önerildi, onaylandı): "tamir onaydan sonra
  yapılır" kararı (K-153) atlanamasın.

### K-155 · Müşteriye servis e-postaları info@zenweld.com'dan
- Servis e-postaları ("talebiniz alındı", "ücret onayınızı bekliyor",
  "talebiniz tamamlandı") şimdilik **info@zenweld.com**'dan gider: Panel ›
  E-posta › Adresler'de "Servis" türünün göndericisi boş bırakılır,
  varsayılan adres kullanılır.
- Müşterinin yanıtı bu adrese gelir; site bu kutuyu okur (bağlantı
  bilgileri BT'den gelecek).
- İleride ayrı bir adres (ör. servis@zenweld.com) seçilirse panelden
  yazılır; yanıtların sitede görünmesi için o kutu da bağlanır.
- **Neden:** Sahibinin kararı (önerildi, onaylandı).

### K-156 · Parça değişim raporunda aynı işte aynı parça bir kez sayılır
- Raporda "kaç kez" **iş sayısıdır**: aynı işte aynı parçadan birden çok
  adet değişse de (ör. 2 kondansatör) o iş için bir kez sayılır.
- **Neden:** Sahibinin kararı.

### K-157 · Panel ana sayfası iki sekme; dönem seçimi Gün, Hafta, Ay, Yıl
- Panel ana sayfasında iki sekme: **Ana site** (e-ticaret ve kurumsal
  site) ve **Teknik Servis** (teknik servis modülünün analizi; 7. aşama).
- Dönem seçimi yalnızca dört seçenek: **Gün, Hafta, Ay, Yıl**; her biri
  "son 1" (son 1 gün, son 1 hafta, son 1 ay, son 1 yıl). Eski seçenekler
  (Bugün, Son 7 / 30 / 90 gün) kalkar.
- **Neden:** Sahibinin kararı: özet ekranları profesyonel bir yönetim
  panosu gibi olsun.

### K-158 · SAP satış kaydında site sipariş numarası tutulur (BT'den istenir)
- Siteden verilen siparişin numarası (SIP-2026-…) SAP'taki satış
  belgesinde bir alanda tutulur; makinenin seri numarasının seçildiği
  belgeye (teslimat ya da fatura) de taşınır.
- Ürün–seri numarası görünümünde (K-132) bu numara bir kolon olarak gelir.
- Alan SAP'ın standart "müşteri referans numarası" alanı ya da eklenecek
  bir kullanıcı tanımlı alan olabilir; hangisi olacağına BT / SAP
  danışmanı karar verir.
- Sipariş SAP'a site tarafından yazılsa da ekip elle girse de numara
  doldurulur.
- Bu bir **şart** olarak BT'den istenir (soru değil).
- **Neden:** Sahibinin kararı: sitede satılan makinede garanti kaydının
  siparişteki e-postayla karşılaştırılması (K-152) yalnızca bu numarayla
  çalışır. Numara gelmezse makine mağaza satışı gibi görünür, e-posta
  karşılaştırılmaz.

### K-159 · Aynı makine için açık talep varken yeni talep açılmaz
- Bir makinenin (seri numarası) tamamlanmamış ve iptal edilmemiş bir servis
  talebi varken aynı makine için yeni talep açılmaz: ne müşteri sitedeki
  formdan ne de servis "elden gelen makine" kaydıyla.
- Seri numarasının yazılışı (büyük/küçük harf, boşluk) önemsizdir.
- Müşteriye talebini Talep Durumu sayfasından ya da Hesabım › Servis
  Taleplerim'den izleyebileceği söylenir; formdaki faturayla garanti kaydı
  da açılmaz.
- Talep tamamlanınca ya da iptal edilince aynı makine için yeni talep
  açılabilir.
- Yönetici de kapanmış (tamamlanmış ya da iptal edilmiş) bir talebi,
  makinenin başka açık talebi varken yeniden açamaz: ne bir noktaya
  atayarak ne de açık bir duruma alarak. Önce diğer talep kapanmalı.
- **Neden:** Sahibinin kararı: aynı makine için iki iş, iki servis ve iki
  maliyet listesi oluşmasın.

### K-166 · +1 yıl garanti yalnızca Force serisine, Force bayisinin faturasıyla ya da Zenweld'in doğrudan satışıyla
- Garanti kaydındaki "12 ay ücretsiz garanti uzatması istiyorum" kutusu
  kalktı; müşteri +1 yıl seçemez.
- **+12 ay kendiliğinden eklenir**, iki koşul birlikte:
  - Makine **Force serisi** (ürünün Model Serisi filtresinde Force;
    ana sayfadaki Force Serisi şeridiyle aynı ölçüt) **ve** ya faturadaki
    satıcı VKN panelde **Force Bayi** işaretli bir bayinin VKN'si ya da
    makine **Zenweld'in doğrudan satışı** (SAP satış kaydında alıcı son
    kullanıcı: sitemizden, merkezden ya da mağazadan satış; sitemizin
    siparişleri de SAP'a gider).
  - Fatura Kontrol'de faturadaki VKN'nin yanında "Satıcı: Force bayisi:
    <ad>" ya da "Force bayisi değil" yazar.
  - Kayıt fatura (doğrudan satışta satış) tarihinden sonraki **30 gün
    içinde**; 30 gün kuralı (K-133) aynen kalır.
- Force serisi olmayan makine Force bayisinden alınsa da almaz; alt
  satıcının ya da Force olmayan bayinin faturasında yoktur.
- Karar kayıtta verilir ve kayda yazılır; bayi sonradan Force işaretini
  kaybetse de eski kayıt değişmez. Faturalı her girişte aynı kural:
  Garanti Kaydı, faturalı Servis Talebi, Fatura Kontrol'de yeni fatura
  (yeni faturaya göre yeniden hesaplanır).
- Paneldeki "+12 ay" düğmesi (K-40) kalır; ana sayfa güven şeridindeki "+12
  ay · Online kayıtla ücretsiz garanti uzatma" olduğu gibi kalır.
- **Neden:** Sahibinin kararı. Herkesin işaretleyebildiği kutu bir ödül
  değildi; "Force bayiden al, +1 yıl kazan" sözü gerçek ve denetlenebilir
  olsun (faturadaki VKN Fatura Kontrol'de görülür).

### K-167 · Maliyet listesi boş iş ücretsiz tamamlanır
- Maliyet listesi (parça ve ücretler) boşsa servis işi, garanti kararı ne
  olursa olsun ("Garanti dışı" seçili olsa da), müşteri onayı istenmeden
  **Tamamlandı** yapabilir; müşteriden ücret alınmaz.
- Örnek: iş yapıldı ama ücret çıkmadı ya da makinede arıza çıkmadı
  (hasarsız ürün).
- Liste doluysa K-154 aynen geçerli.
- "Tamamlandı" yine yalnızca talep üstlenildikten sonra işaretlenir;
  servis talebi üstlenmeden iptal edemez (üstlenir ya da nedenini yazıp
  reddeder).
- **Neden:** Sahibinin kararı: "Garanti dışı" seçilip liste boş kalan iş
  hiçbir yoldan tamamlanamıyordu.

### K-169 · Satıştan kalkan makineler garanti ve servis formlarında seçilir
- Panelde ürüne **"Satıştan kalktı"** işareti vardır (ürün formu › Temel
  Bilgiler, "Yayında" kutusunun yanında).
- Garanti Kaydı, Servis Talebi ve servis panelindeki elden kayıtta model
  listesinde yayındaki makinelerle birlikte yayında olmayan ama "Satıştan
  kalktı" işaretli eski makineler de çıkar. Seri numarası satış
  kayıtlarındaysa model böyle bir üründen de kendiliğinden gelir.
- Hiç yayınlanmamış taslak (işaretsiz, yayında olmayan ürün) bu
  formlarda çıkmaz; adı da ziyaretçinin tarayıcısına gitmez.
- Satıştan kalkan ürün vitrinde, sepette, aramada ve Teklif Al'da
  görünmez; ürün sayfası açılmaz (yayında değil).
- **Neden:** Sahibinin kararı: satıştan kalkmış makinenin de garantisi ve
  servisi sürer; duyurulmamış ürün ise hiç satılmadığı için bu formlarda
  gerekmez.

### K-178 · Seri ve talep numarasında boşluk ve İ/I önemsiz
- Seri numarası ve talep numarası (SRV-…) aranırken ve karşılaştırılırken
  boşluklar atılır, büyük/küçük harf önemsizdir; Türkçe İ ve ı da I
  sayılır: "zw 12" ile "ZW12", "zwİ" ile "ZWI" aynı numaradır.
- Seri numarası bu biçimde (boşluksuz, büyük harf) saklanır.
- Tire ve öteki işaretler korunur: "SRV 2026 0042", "SRV-2026-0042" değildir.
- Geçerli yerler: garanti kaydı ve sorgulama, servis talebi ve durum
  sorgusu, ücret onayı, aynı makinede tek açık talep (K-159), servis
  panelindeki elden kayıt, Fatura Kontrol, SAP seri numaraları.
- **Neden:** Sahibinin kararı: müşteri numarayı etiketten boşluklu ya da
  telefonda Türkçe klavyeyle yazabilir; aynı makine iki ayrı numara gibi
  görünmesin.

### K-190 · Durum sorgusu ve ücret onayı talep numarası ve son 4 haneyle kalır
- Üye olmayan müşteri servis talebinin durumunu görür, garanti dışı işin
  ücret listesini onaylar ya da reddeder: talep numarası ve talepteki
  telefonlardan birinin son 4 hanesiyle (bugünkü gibi).
- Onay ve ret için müşterinin e-postasına tek kullanımlık bağlantı
  gönderilmez (önerilmişti, seçilmedi).
- Bu iki bilgiyi bilen biri (ör. iş yerinden biri) müşteri adına onay
  verebilir; kayıtta "müşteri onayladı" yazar. Yanlış deneme sınırı
  sürer (veritabanı modunda 15 dakikada 10).
- **Neden:** Sahibinin kararı: bugünkü düzen yeterli; müşteri onayı
  e-postasını açmadan da verebilsin.

### K-192 · Ay eklemede gün o ayda yoksa ayın son günü
- Tarihe ay eklenirken ya da çıkarılırken gün hedef ayda yoksa ayın son
  günü alınır (28, 29, 30 ya da 31); sonraki aya taşmaz. Gün o ayda varsa
  değişmez.
- Örnekler: 31.08.2026 + 6 ay = 28.02.2027; 31.01.2028 + 1 ay =
  29.02.2028; 31.03.2026 + 6 ay = 30.09.2026; 29.02.2028 + 12 ay =
  28.02.2029; 15.05.2026 + 6 ay = 15.11.2026.
- Geçerli yerler: garanti bitişi (garanti kaydı, Fatura Kontrol'de yeni
  fatura) ve paneldeki "+12 ay" (K-40).
- "+12 ay" 29 Şubat'ta açılıp kapatılınca tarih 28 Şubat'ta kalır (bir
  gün geri); nadirdir ve tarih elle düzeltilir.
- **Neden:** Sahibinin kararı: garanti bitişi sonraki ayın ilk günlerine
  taşmasın, ayın son gününde bitsin.

---

## 8. İçerik

### K-42 · Yayın kaydedildiği anda başlar
- Haber, blog ve etkinlik "Yayında" işaretliyse kaydedildiği anda
  görünür. İleri tarihli (zamanlanmış) yayın yoktur ve istenmiyor.
- Yayın tarihi yalnızca sıralama ve gösterim içindir.

### K-43 · Haberler blog düzeninde, manşet yok
- Haberler sayfasında manşet yok; bütün haberler aynı boyutta kartlarla.
  Haberdeki "öne çıkan / manşet" alanı kaldırıldı.
- Haber görselleri kırpılmaz (afiş ve grup fotoğraflarındaki yazı ve
  kişiler kesilmesin).

### K-44 · Etkinliklerde "öne çıkan" yok
- Etkinlikteki "Öne çıkan" seçeneği kaldırıldı.
- **Neden:** Sitede hiçbir etkisi yoktu.

### K-45 · Panelden yönetilen içerik
- Sık sorulan sorular, 11 yasal metin, Hakkımızda, satış temsilcileri,
  belge sayfaları (MSDS, Kaynak Rehberi, Parti Sertifikaları), kategori
  ve gruplar panelden yönetilir.
- Ana sayfanın kayan tanıtım alanı panelden yönetilir (Ana Sayfa Tanıtım):
  sayfaların sırası, yazıları, maddeleri, etiketleri, görünümü, görseli,
  düğmeleri ve yayın tarihi.
- Yasal metinlerin adresi ve sırası sabittir.

### K-46 · Kaldırılan içerikler
- "%100 Yerli Üretim" ifadesi her yerden ve "Geri Çağırma" sayfası
  kaldırıldı.

### K-47 · Ana sayfa düzeni
- Sıra: kayan tanıtım alanı (Zenweld, Force Serisi, Jasic Lazer), güven
  şeridi, kategori kartları, Force Serisi ve Jasic Lazer Ürünleri
  şeritleri, Kampanyalı Ürünler (**Değişti → K-174:** yerine Çok
  Fonksiyonlu Kaynak Makineleri), Ürün Seçici bandı, Bayi ve Servis
  haritası, Neden Zenweld?, Müşterilerimiz Ne Diyor?, kurumsal teklif ve
  bayilik kartları, Sık Sorulan Sorular ve Blog. **Ek → K-125:** Bayi ve
  Servis haritasının altında videolar.
- Kategoriye göre ürün listesi yerine kategori sayfalarına giden kartlar
  vardır.
- Güven şeridindeki yazılar sabittir; bayilere, mağaza ayarlarına ya da
  şirket bilgilerine bağlı değildir. Değişmesi için kodda düzenlenir.
- Kurumsal sayfanın başlığı ve metni, Neden Zenweld? metinleri ve güven
  şeridine eklenecek bilgiler sahibinden gelecek.
- Tam sıra: [WEBSITE-KULLANIM.md › Ana sayfa](WEBSITE-KULLANIM.md#3-ana-sayfa).

### K-174 · Ana sayfada Kampanyalı Ürünler yerine Çok Fonksiyonlu Kaynak Makineleri
- Jasic şeridinden sonraki "Hot Sale / Kampanyalı Ürünler" bölümü
  kaldırıldı; yerine Çok Fonksiyonlu Kaynak Makineleri kategorisinin
  yayındaki ürünleri yana kayan şerit olarak gelir.
- Üst yazısı **"Multiprocess"** (sahibinin tercihi; K-01'deki İngilizce
  istisna "Hot Sale"den buna geçti). Başlığı ve açıklaması kategorinin
  kaydındandır; "Tümünü Gör" kategori sayfasına gider.
- Kampanyalı ürünler ana sayfada ayrı listelenmez; kampanya ürün kartında
  ve ürün sayfasında görünmeye devam eder.

### K-187 · Karşılama penceresi yalnızca ana sayfada
- Karşılama penceresi yalnızca ana sayfada çıkar; siteye başka bir
  sayfadan (ürün, ödeme, giriş…) giren ziyaretçi onu görmez. Ana sayfada
  kural aynıdır: oturum başına bir kez, kapatılınca o oturumda yeniden
  çıkmaz.
- Pencerenin kodu yalnızca ana sayfada yüklenir (hız; SEO.md › 18 › 38).
- **Neden:** Sahibinin kararı: ödeme ve giriş gibi sayfalarda pencere
  ziyaretçinin işini kesiyordu.

### K-189 · Force sayfasında "Makinesi"; "Full Dijital" ve "Showroom" kalır
- Force sayfasındaki makine türleri "MIG / TIG / MMA Kaynak Makinesi",
  "Plazma Kesim Makinesi" yazılır (katalogdaki "Makinası" yerine; K-114'ün
  istisnası).
- Firma adlarındaki "Makina" (ör. Bares Makina, Önder Kaynak Makina,
  Ebinç Makina) değişmez; firmanın adıdır.
- "Full Dijital" (Force sayfası) ve Bayilik Başvurusu'ndaki "Showroom"
  olduğu gibi kalır (K-33).
- **Neden:** Sahibinin kararı; "makinesi" yazımı aramada da öne çıkıyor
  (SEO.md › 2).

### K-114 · Force serisinin tanıtım sayfası
- Üst menüde ilk başlık **FORCE**'tur; menüsü yoktur, doğrudan Force
  sayfasını (`/force`) açar. Ana sayfa tanıtım alanındaki "Force Serisini
  İncele" de buraya gelir.
- Sayfada dört makine tanıtılır: ForceMIG 200, ForceTIG 200, ForceArc 200,
  ForceCut 45. Fotoğraflar sahibinden. Türü, sloganı, öne çıkan
  özellikleri, özellik simgeleri ve teknik değerleri sahibinin Force
  kataloğundan (FORCE SERİSİ) alınır (türde "Makinası" yerine "Makinesi";
  K-189; "online" kalır, K-195) ve şimdilik kodda yazılıdır. Bu
  bilgiler yalnızca Force sayfasında kullanılır; ürün kayıtlarındaki teknik
  özellikler değişmez. Panelden yönetim ve yeni fotoğraf/video sonra
  eklenir.
- Açılıştaki kaynak ustası Force kataloğunun kapağındaki çizimdir. Dört
  makinenin fotoğrafı gerçek renklidir; Force sayfasında ve makinenin ürün
  sayfasında aynı fotoğraf kullanılır.
- Kayan şeridin altında garanti vurgusu: "2 yıl garantili" | "Force
  bayiden al, +1 yıl kazan" (aynı yazı tipi ve boyda, arada kalın dik
  çizgi); yanında **Garantini Başlat** (Garanti Kaydı). Bütün ürünler 2
  yıl garantilidir. Yalnızca vurgudur; garanti kuralı değişmez (K-38,
  K-133, K-139): +1 yıl, online kayıtta istenen ücretsiz uzatmadır,
  koşulları Garanti Kaydı'nda yazar. **Değişti → K-166:** söz artık
  kuraldır: +1 yıl Force serisine, Force bayisinin faturasıyla ya da
  Zenweld'in doğrudan satışıyla, 30 gün içinde kayıtta kendiliğinden.
  Altında makine kartlarının başlığı
  "Kompakt gövde. Tam güç." ve açıklaması (açılışta slogan ve düğme
  yoktur; sahibinin isteği).
- Her makine bölümünde ve Teknik Özellikler tablosunda Sepete Ekle'nin
  altında **Bayi Bul**: ürün sayfasındaki "Stoktaki Bayileri Gör"ün
  aynısı; o makineyi stokta tutan bütün aktif bayiler (Force işareti
  aranmaz; Force bayileri ileride haritada ayrı işaretle gösterilecek).
  (Kapanışta Yetkili Bayi Bul düğmesi yine yoktur.)
- Sayfa sade ve hafiftir: makineler ve kaynak ustası kaydırınca yerinden
  oynamaz; kıvılcım, yanıp sönen çizgi, sayaç, sıra numarası ve "Kaydırın"
  yazısı yoktur. Aşağı inildikçe yalnızca yumuşak belirme vardır.
- En altta **Teknik Özellikler** (karşılaştırma değil): yalnızca bu dört
  makine, katalogdaki satır ve değerlerle. Ziyaretçi makineleri işaretler;
  tablo yalnızca seçtiklerini gösterir (açılışta dördü seçili). Her
  kolonun altında fiyat, Sepete Ekle ve favori kalbi; fiyat ve stok ürün
  kayıtlarından gelir.
- Kapanış ("Force'u yakından görün.") teknik özelliklerin üstündedir.
  Yetkili Bayi Bul düğmesi yoktur: başlığın altında Destek ve Garanti, onun
  altında Force bayileri haritası (K-115).

### K-115 · Force bayileri
- Panelde Bayiler'de bir bayi **Force Bayi** olarak işaretlenebilir.
- Force sayfasındaki Türkiye haritasında Force Bayi işaretli ve aktif
  bayiler görünür.
- **Düzeltme:** Burada "işaret sitenin başka hiçbir yerinde etiket ya da
  rozet olarak gösterilmez" yazıyordu; bu sahibinin kararı değildi,
  yanlışlıkla eklenmişti ve kaldırıldı. Bayi haritalarındaki işaret ve
  rozet: K-163.
- Örnek veride bütün bayiler Force Bayi işaretliydi. **Değişti → K-163**
  (29 bayinin 19'u).

### K-163 · Force bayileri bayi haritalarında ayrı işaretle; bayi işareti küçüldü
- Bayi haritalarında (ana sayfa, Yetkili Bayi ve Servis Ağı, ürün
  sayfasının Stoktaki Bayileri Gör'ü, Force sayfasının Bayi Bul'u) Force
  bayisi beyaz halkada "F" harfli iğneyle gösterilir (sahibinin seçtiği A
  seçeneği); diğer bayiler küçük kırmızı iğneyle. Seçilen bayi siyah ve
  biraz büyük.
- İşaretler küçüldü (sahibinin isteği): bayi 20×27, Force bayisi 24×32
  piksel. İğnenin ucu bayinin konumundadır.
- Listede Force bayisinin kartında kırmızı **Force Bayi** rozeti; haritada
  Force bayisi varsa sol altta açıklama kutusu ("Force Bayi" · "Bayi").
- Örnek veride 29 bayinin 19'u Force bayisi (18 il), 10'u normal bayi:
  haritalarda iki işaret de görünsün diye.
- **Neden:** Sahibi Force bayilerinin ana sayfada ve bayi haritalarında
  farklı ve belirgin görünmesini istedi ("yıldız gibi ama basit yıldız
  olmasın"); üç tasarımdan A'yı seçti.

### K-164 · Force yetkilileri: Force bayisinin kartında, panelden
- Her Force bayisinin **Force yetkilileri** olur (çoğunda 1, nadiren 2–3;
  en fazla 5): ad soyad, görevi, telefon, WhatsApp, e-posta, fotoğraf.
  Ad soyad ve telefon zorunlu; fotoğraf isteğe bağlı (yoksa baş harfler).
- Panel › Bayiler'de bayinin formunda, Force Bayi işaretliyken eklenir,
  sıralanır, silinir. Ayrı tablo değil, bayinin kaydında sıralı liste;
  değişiklik işlem kaydına yazılır.
- Sitede Force bayisinin kartında, paneldeki sırayla görünür: Force
  sayfasının bayi haritası ve Bayi Bul'u, ana sayfa haritası, Yetkili Bayi
  ve Servis Ağı, ürün sayfasının Stoktaki Bayileri Gör'ü. Force Bayi
  işareti kaldırılınca yetkililer silinmez ama sitede görünmez.
- K-145 değişmez: bayinin kendi kaydında e-posta alanı yoktur; yetkilinin
  e-postası kişinin kendi iletişim bilgisidir.
- Örnek veride her Force bayisine fotoğrafsız örnek yetkili atandı
  (Ostim'de 2, Kocaeli'nde 3).
- **Neden:** Sahibi Force bayisinde müşterinin doğrudan ulaşacağı kişinin
  adı, görevi ve telefonuyla görünmesini istedi. Kişilerin fotoğrafı ve
  telefonu için KVKK açık rızası alınmalı
  ([YAPILACAKLAR › Hukuk danışmanı / KVKK](YAPILACAKLAR.md#hukuk-danışmanı--kvkk)).

### K-125 · Videolar: tek kütüphane, ürün sayfası ve ana sayfa
- Videolar tek bir kütüphanede durur (panel › Videolar). Her video bir kez
  eklenir: YouTube videosu ya da kendi çektiğimiz video.
- Video bir ürüne bağlanabilir: ürünün adı (ana sayfada yanındaki ürün
  kartı) ürün sayfasını açar,
  Videolar sayfasında ve ana sayfada ürünün kategorisinde durur. Ürünün
  sayfasında yalnızca **"Ürün sayfasında göster"** işaretlenen videolar
  görünür (aynı ürünün videolarından istenenler seçilir); "Ana sayfada
  göster" işaretliler ana sayfaya gelir. Ürün sayfası için ayrıca yükleme
  yoktur. Her video bir ürüne bağlanacaktır.
- **Ana sayfa:** Bayi ve Servis haritasının hemen altında; başlık "Gerçek
  İşler, Gerçek Kaynak" (panelden değişir). Videolar ürünün kategorisine
  göre sekmelerle ayrılır; "Tümü" sekmesi yoktur, açılışta sıradaki ilk
  kategori seçilidir. Kayan şerit sahibinin gönderdiği örnekteki gibidir:
  kartlar aynı genişlikte, ortadaki daha uzun; geçişte bütün şerit kayar.
- **Ana sayfada video ve ürün kartı yapışık:** Ürünü olan her videonun
  hemen yanında ürünün kartı durur (fotoğraf, öne çıkan özellikler, fiyat,
  favorilere ekle, sepete ekle); ikisi birlikte kayar. Videonun altındaki
  ürün satırı kaldırıldı. Fotoğrafa ya da başlığa tıklanınca ürün sayfası
  açılır. Neden: ziyaretçi videodan ayrılmadan ürünü görüp sepete
  ekleyebilsin.
- **Videolar sayfası** (`/videolar`): bütün videolar kategoriye göre
  gruplu; üstte ana sayfadaki gibi kategori sekmeleri, seçilen kategorinin
  videoları altında listelenir. Kategori sayfasına bağlantı seçili
  kategorinin başlık satırında, sağda durur. Kart boyutu olduğu gibi kalır.
  Her videonun altından ürün sayfasına gidilir.
- **Kendi videolarımız:** Panelden orijinali yüklenir (en fazla 1 GB).
  Sunucu web için otomatik hazırlar: 1080p ve 720p sürüm, kapak karesi;
  görüntü kalitesi korunur. Dosyalar dosya deposunda durur.
- Video sayfa açılırken yüklenmez; ziyaretçi **Oynat**'a basınca yüklenip
  oynar. YouTube videoları YouTube'un çerezsiz adresinden açılır.
- **Neden:** Video bir kez yüklenip her yerde kullanılsın; ziyaretçi
  videodan ürüne ve alışverişe yönlensin; kategoriler ziyaretçiyi
  videolarda kaybettirmesin. Oynatıcı sayfayı yavaşlattığı için yalnızca
  istenince yüklenir; çerezsiz oynatıcı tıklanmadan çerez yazmaz.
- Bugüne kadar eklenen 5 video **Y300 QCW Lazer Kaynak Makinesi**'ne
  aittir; ana sayfada görünür, ürünün sayfasında görünmez. Yeni videoların
  ürünleri sahibinden gelecek.

### K-160 · Hakkımızda: sahibinin metni, sabit bölümler
- Sayfanın metni sahibinin gönderdiği Hakkımızda taslağıyla harfi
  harfine aynıdır. Tasarım sitenin kendi tasarımıdır; taslağın üst menüsü
  ve alttaki iletişim bandı kullanılmaz.
- Bölümler ve sırası sabittir: üst bölüm, rakamlar, biz kimiz, ne
  sunuyoruz, yolculuğumuz, çözüm ortaklığı, tesislerimiz, vizyon ve
  misyon, değerlerimiz. Her yazı, liste ve fotoğraf panelden değişir
  (K-45); boş bölüm gösterilmez. (İlk hali: en sonda soru-cevap bölümü
  vardı. **Değişti:** sahibinin kararıyla kalktı; sorular yalnızca SSS'de.)
- Sayfanın sonunda kapanış cümlesi ve iletişim düğmesi yoktur.
- "Ne sunuyoruz" kartları ilgili sayfaya bağlanır. Kişisel koruyucu ekipman
  kartı Güvenlik bölümünde ürün olmasa da `/guvenlik`'e gider; Cobot
  otomasyon kartı (katalogda Cobot kategorisi yok) İletişim'e gider.
- Fotoğraflar sahibinin seçtikleridir; Çözüm ortaklığı bölümü fotoğrafsızdır.
- SEO önerisi uygulandı (SEO.md › 11): sayfa başlığı, Google açıklaması,
  "Ne sunuyoruz"un giriş paragrafı ve "Zenweld hangi ülkenin markası?"
  soru-cevabı. Soru-cevap yalnızca SSS'dedir ve Google'a SSS sayfasından
  soru-cevap olarak gider (K-123). (İlk hali: Hakkımızda'nın sonunda da
  vardı ve Google'a oradan gidiyordu. **Değişti:** sahibinin kararı.)
- **Neden:** Sahibinin kararı. Kurumsal metin bir yerde, eksiksiz dursun;
  sabit bölümler tasarımın panelden bozulmasını önler.

---

## 9. Formlar, yasal metinler ve e-posta

### K-48 · Onay kutuları
- Onay kutuları **boş gelir.**
- Kutu yalnızca gerçekten gereken yerdedir:
  - üye olurken Kullanım Koşulları (zorunlu) ve kampanya e-postası izni
    (isteğe bağlı);
  - ödemede Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi
    (zorunlu);
  - servis talebinde gizlilik onayı (zorunlu);
  - alt bilgideki bülten kaydında pazarlama izni (kayıt için
    işaretlenmeli).
- Kişisel veri alan formlarda KVKK için **bilgilendirme notu** vardır
  ("Kişisel verileriniz KVKK Aydınlatma Metni kapsamında işlenir."); açık
  rıza kutusu yoktur. Bayilik ve Teklif Al'daki rıza kutuları bu yüzden
  kaldırıldı.
- Formlardaki yasal bağlantılar **yeni sekmede** açılır; form kaybolmaz.
- **Neden:** Başka bir hukuki sebep varken açık rıza istemek KVKK
  açısından yanıltıcı sayılabilir. Kesin metin için hukukçuya
  danışılmalı.

### K-49 · Çerez bandı
- İlk ziyarette "Tümünü Kabul Et", "Tümünü Reddet" ve "Tanımlama Bilgisi
  Ayarları" çıkar; seçim tarayıcıda hatırlanır.
- Ayarlar penceresi şimdilik boştur.
- **Neden:** Bugün analiz/reklam çerezi yok, ama eklendiği an zorunlu
  olacak.

### K-50 · Form e-postaları info@zenweld.com'a
- Sitedeki formlar `info@zenweld.com`'a e-posta gönderir. Veritabanı
  modunda tür başına başka alıcı ve gönderici yazılabilir (K-116);
  yazılmayan tür yine bu adresi kullanır.
- **Alt bilgideki bülten kaydı info@'a gitmez** (bülten servisi seçilince
  bağlanacak).

### K-51 · Yasal metinler taslaktır
- 11 yasal metnin bugünkü içeriği taslaktır ve aramaya kapalıdır.
- Canlıdan önce hukuk danışmanı yazmalıdır.

### K-98 · Formlar sunucuda: e-posta formlarının kaydı ve spam koruması
- Veritabanı modunda yalnızca e-postaya giden formlar da (iletişim,
  bayilik başvurusu, ürün destek sorusu) kendi tablolarına
  yazılır; gönderilen her e-posta `email_log`'a kaydedilir (K-81'in
  uygulanışı).
- Spam koruması olarak şimdilik görünmez bot tuzağı yeterlidir. İstek
  sınırı ve bot doğrulaması (Turnstile) canlıya hazırlıkta eklenir;
  canlıdan önce şarttır.
- **Neden:** Tablolar hazırdı; istek sınırı için paylaşılan sayaç ve
  sunucu kararı gerekiyor.

### K-100 · Form kayıtları panelde: yer ve silme
- Sitedeki formlardan gelen kayıtlar için iki ekran vardır:
  - **Bayilik Başvuruları** sol menüde "Bayi ve Satış Ağı" grubunda,
    Bayiler'in yanında;
  - **Mesajlar** (iletişim formu ve ürün destek soruları) "Müşteriler ve
    Servis" grubunda.
- Bu kayıtlar (başvuru, mesaj) panelden silinmez. Silme, KVKK saklama
  süresi kararıyla birlikte ele alınır.
- **Neden:** Bayilik başvurusu Bayiler'in yanında kolay bulunur. Kişisel
  veri içeren kayıtların ne kadar saklanacağı henüz belli değil;
  yanlışlıkla silinmesin.

### K-104 · E-posta alıcıları Mağaza Ayarları'nda ayrı sekme; belgelerde dosya yükleme depoyla
- **E-posta alıcıları:** ~~Mağaza Ayarları › E-posta Alıcıları
  sekmesinde, form türü başına~~ **Değişti → K-116:** alıcılar ve
  gönderici Panel › E-posta › Adresler'de, tür başına yazılır. Alıcısı
  yazılmayan tür varsayılan adrese (`SUPPORT_EMAIL`, yoksa
  info@zenweld.com) gider.
- **Belgeler (MSDS vb.):** Veritabanı modunda dosya deposu ayarlı değilse
  Belgeler ekranında dosya yüklenmez, yalnızca dosyanın adresi girilir
  (K-101 ile aynı mantık). Dosya deposu ayarlıysa dosya yüklenir (K-108).
- **Neden:** Sahibinin kararı. Dosyanın kendisi veritabanına konmaz; depo gelince taşınması
  gerekmesin.


### K-116 · Panel › E-posta: türe göre adresler, metniyle yazışmalar, panelden gönderme ve gelen yanıtlar
- Panelde Müşteriler ve Servis altında **E-posta** bölümü vardır. Sitenin
  her e-posta türünün (Sipariş, İade, Teklif, Servis, Garanti, Yorum,
  Üyelik, İletişim, Ürün Sorusu, Bayilik, Şifre Sıfırlama, Bülten) kendi
  sekmesi; her sekmede **Yazışmalar** ve **Adresler**.
- **Adresler:** Her türün gönderici adresi ve Zenweld'e giden e-postanın
  alıcıları panelde tutulur. Hepsi varsayılan olarak info@zenweld.com'dur;
  ileride bir tür için ayrı adres (ör. servis@zenweld.com) yazılabilir.
  Mağaza Ayarları'ndaki E-posta Alıcıları buraya taşındı.
- **Yazışmalar:** Sitenin gönderdiği bütün e-postalar ve posta kutusundan
  gelen yanıtlar, **metniyle** saklanır ve bağlı kayda (servis talebi,
  sipariş…) bağlanır. Eski E-posta Kaydı buraya dönüştü. Yazışmalar
  panelden silinmez; saklama süresi KVKK kararıyla birlikte belirlenir.
- **Panelden e-posta:** E-posta programına girmeden panelden yazılır ve
  yanıtlanır; türün gönderici adresinden gider. Servis Talepleri ve
  Mesajlar'da da kaydın yazışmaları ve **E-posta gönder** vardır.
- **Gelen e-posta:** Site info@zenweld.com'un (ve ileride yazılacak diğer
  adreslerin) posta kutusunu okur. Yalnızca sitenin e-postasına yanıt olan
  ya da bir kayıt numarası taşıyan e-posta panele alınır; şirketin diğer
  e-postaları posta kutusunda kalır. Okunan e-posta kutuda olduğu gibi
  kalır.
- Posta kutusunun bağlantı bilgileri yalnızca sunucuda ortam değişkenidir;
  panelde, veride ve GitHub'da yer almaz. Posta kutusu okuma
  değiştirilebilir parçadır (K-108): ilk parça IMAP; sağlayıcı BT'den
  öğrenilince gerekirse onun parçası eklenir.
- Şifre sıfırlama e-postası yazışmalara bağlantısız yazılır (kaydı gören
  kimse şifreyi değiştiremesin).
- Demo modunda e-posta gönderilmez; yazılan e-posta "Gönderilmedi" olarak
  tarayıcıda kaydedilir; örnek yazışmalar görünür. Posta kutusu okuma
  yalnızca veritabanı modundadır.
- **Neden:** Sahibinin kararı. Bütün yazışmalar tek yerde ve kayıtla
  birlikte görünsün; e-postalar panelden info@zenweld.com adına yönetilsin.
  Adresler türe göre esnek olsun. K-81'deki "metin saklanmaz" bu yüzden
  değişti.

### K-128 · Yorum fotoğraf ve videoları dosya deposunda
- Müşterinin yorumla gönderdiği fotoğraf ve videoları sunucu, yorumu
  kaydederken dosya deposuna yazar; kayıtta yalnızca adresleri kalır.
- Ayrı, herkese açık bir dosya yükleme adresi açılmaz: dosyalar yorum
  formuyla gelir. Yorum formu canlıdan önce istek sınırına ve bot
  korumasına alınacak ([YAPILACAKLAR.md](YAPILACAKLAR.md) › Formlar —
  güvenlik).
- Video en fazla **10 MB** (sahibinin kararı); fotoğraf 5 MB, bir yorumda
  en fazla 10 dosya ve toplam 30 MB. Tür dosyanın içeriğinden denetlenir.
  Demo modunda video 2 MB kalır (tarayıcının saklama alanı küçük).
- **Neden:** Dosyalar kaydın içinde metin olarak durunca veritabanı şişer;
  canlıda bütün dosyalar aynı depoda dursun. Yeni bir yükleme adresi
  açılsaydı biri depoyu durmadan dosyayla doldurabilirdi.

### K-130 · Mesajlar: panelden yanıt "Yanıtlandı" yapar; üye yanıtı Hesabım'da görür
- Mesaja (iletişim formu, ürün sorusu) panelden e-posta yazılınca mesaj
  kendiliğinden **Yanıtlandı** olur: Mesajlar'daki "E-posta gönder" ya da
  Panel › E-posta'da mesaja bağlı bir e-postaya "Yanıtla". E-posta
  gönderilemediyse durum değişmez. Durum elle de değiştirilebilir.
- Hesabım'da **Mesajlarım**: üyenin giriş yapmışken gönderdiği mesajlar,
  durumu ve Zenweld'in panelden yazdığı yanıtlar. "Yeni" ve "Okundu"
  üyeye "Yanıt bekleniyor" diye görünür.
- Üye iç notu, Zenweld'e giden bildirimi ve yanıtı yazan yöneticinin adını
  görmez. Giriş yapmadan gönderilen mesaj sonradan hesaba bağlanmaz.
- Örnek veride altı mesaj var: ikisi demo bireysel üyenin, biri demo
  kurumsal üyenin, üçü ziyaretçinin. Canlıya yüklenmez (K-91).
- **Neden:** Sahibinin onayı. Yanıtlanan mesaj elle işaretlenmeyi
  beklemesin; üye sorusunun yanıtını e-postada aramadan hesabında
  görsün.

### K-171 · Servis talebi onay e-postasında formdan yazılan metin yok
- Müşteriye giden "Servis talebiniz alındı" e-postasında yalnızca sitenin
  ürettiği bilgiler vardır: talep no, katalogdaki makine, listeden
  seçilen talep konusu ve durumun nasıl sorgulanacağı. Formdan yazılan
  ad, şikayet ve ilçe yoktur; e-posta "Merhaba," ile başlar.
- Aynı adrese saatte en çok 3 onay e-postası gider. Fazlasında talep yine
  açılır; servise ve Zenweld'e giden e-postalar değişmez.
- **Neden:** Sahibinin onayı (kod incelemesi 5.3). Kötü niyetli biri formu
  başkasının e-postasıyla doldurup ad ya da şikayet alanına oltalama
  metni yazınca, bu metin Zenweld'in doğrulanmış adresinden gidiyordu;
  alan adının itibarı ve e-posta hesabı riske giriyordu.

### K-172 · İletişim haritası çerez seçimine göre
- Çerez bandında **Tümünü Kabul Et** diyen ziyaretçi İletişim sayfasında
  ofislerin Google haritasını hemen görür. Bantta o sayfadayken kabul
  ederse harita sayfa yenilenmeden açılır.
- **Tümünü Reddet** diyen ya da henüz seçim yapmamış ziyaretçide harita
  yüklenmez; yerinde **Haritayı göster** düğmesi ve "Harita Google
  Haritalar'dan yüklenir." notu durur. Düğme yalnızca o ofisin haritasını
  o sayfa için açar; çerez seçimini değiştirmez.
- **Yol tarifi al** bağlantısı her durumda durur.
- **Neden:** Sahibinin kararı (kod incelemesi 8.12). Google haritası
  kendi çerezini yazabilir; çerezleri reddeden ziyaretçide izinsiz
  yüklenmesin (YouTube videolarındaki gibi, K-125). Kabul edene de fazladan
  tıklama yaptırılmasın.

---

## 10. Arama motorları ve adresler

### K-52 · Site yalnızca zenweld.com'da aramaya açık
- Site yalnızca `zenweld.com` ve `www.zenweld.com` adreslerinde arama
  motorlarına açıktır. Demo adresi, önizlemeler ve yerel bilgisayar her
  zaman kapalıdır. Ayar gerekmez.
- **Neden:** Bir ayar unutulsa bile demo aramaya düşmesin.

### K-53 · robots.txt gizli sayfaları engellemez
- `robots.txt` yalnızca `/api/` adresini kapatır. Panel, hesap gibi
  sayfalar "noindex" etiketiyle kapalıdır ama taramaları engellenmez.
- **Neden:** Google sayfayı tarayamazsa "noindex" etiketini de göremez ve
  adresi başka yerden bulursa yine dizine alabilir. Panel adresi de böylece
  `robots.txt`'de ilan edilmemiş olur.

### K-54 · Blog site haritasında
- Blog yazıları site haritasına girer.
- **Neden:** SEO için önemli; sonradan unutulmasın.
- Dikkat: örnek blog yazılarının metni yer tutucudur; canlıdan önce
  değiştirilmeli ya da yayından kaldırılmalı.

### K-55 · SEO alanları
- Ürün, kategori, grup, blog, haber ve etkinlikte SEO sekmesi vardır:
  link, sayfa başlığı, açıklama, anahtar kelimeler, Google önizlemesi.
- Sabit sayfalarda (Sayfa SEO ekranı) yalnızca başlık ve açıklama
  değişir; **link değişmez**, anahtar kelime alanı yoktur.
- Linki değişen kaydın eski linki yeni linke yönlenir. **Ek → K-120:**
  veritabanı modunda sunucuda 301 ile.
- **Neden:** Sabit sayfaların adresleri menüye ve sayfalar arası
  bağlantılara bağlı; değişirse bağlantılar kırılır.

### K-56 · Sade adresler
- `/kesfet` öneki kaldırıldı; sayfalar üst seviyededir (`/sss`, `/blog`,
  `/garanti` …).
- Yasal sayfalar `/yasal/...` altındadır.

### K-120 · Eski linkler sunucuda 301 ile yönlenir
- Veritabanı modunda linki değişen ürün, grup, kategori, blog, haber ve
  etkinliğin eski adresi 301 (kalıcı) ile bugünkü adrese gider; eski
  adresteki diğer parametreler korunur.
- Yönlendirmeyi istek kontrolü (`proxy.ts`) yapar; eski adres listesi
  sunucunun belleğinde en çok 30 saniye tutulur, panel kaydı listeyi hemen
  yeniler. Her istekte veritabanına gidilmez.
- Demo modunda yönlendirmeyi bugünkü gibi tarayıcı yapar (sunucu paneldeki
  değişikliği bilmez).
- **Neden:** Google 404 gören eski sonucu siler; 301 görünce yeni adresle
  değiştirir ve sayfanın sırası yeni adrese geçer. Önce sayfanın içinde
  308 denendi; Next önbelleğe aldığı yönlendirmeyi bazen hedef adresi
  olmadan saklıyor, bu yüzden istek kontrolünde yapıldı.

### K-121 · Eski zenweld.com adreslerinin eşleştirmesi
- Ürünlerimiz yeni sitenin Ekipmanlar'ındakilerdir. Eski sitede olup yeni
  sitede olmayan ürünün eski adresi kategorisine yönlenir.
- Eski sitede ayrı sayfa olan haller (su soğutmalı - arabalı gibi) yeni
  sitede aynı ürünün seçeneğidir; eski adresleri aynı ürün sayfasına,
  ilgili seçenekle yönlenir.
- Eski "Ultimate 400 CEL" yeni sitedeki ForceArc 400 CEL'dir. "Ultimate
  405 MV CEL" yeni sitede yoktur.
- Eski sitedeki İzmir tesisinin açılışı ve İstanbul Hırdavat Fuarı 2026
  haberleri yeni siteye eklenir; WIN EURASIA 2026 haberi etkinlik olarak
  eklenir. Eski adresleri onlara gider.
- Yönlendirmeler canlıya çıkışı beklemeden sitede kurulur (yeni sitede bu
  adresler zaten yoktur).
- Liste: `docs/seo/yonlendirme-listesi.csv` (85 adres); ayrıntı
  [SEO.md](SEO.md) › 15.
- **Neden:** Eski adreslerin Google'daki değeri ve ziyaretçisi
  kaybolmasın; ziyaretçi aradığı ürünün yeni sayfasına ya da en yakın
  kategoriye gelsin.

### K-123 · Google'a kargo, iade ve yıldız bilgisi gider
- Ürün sayfası Google'a kargo (Türkiye; ücret Mağaza Ayarları'na göre,
  ürün ücretsiz kargo sınırını geçiyorsa 0) ve iade (14 gün, kargoyla)
  bilgisini gönderir; blog yazıları `BlogPosting` olarak gider.
- Yıldız (ortalama puan) yalnızca onaylı, gerçek müşteri yorumlarından
  gider; canlıya örnek yorum yüklenmez (K-91). Demo modunda gitmez.
- Seçenekli üründe her seçenek kendi kodu, fiyatı, stoğu ve linkiyle
  gider; açıklama kısa açıklama + öne çıkanlar + uzun açıklamadır.
- Kendi videolarımız ve YouTube videoları Google'a video olarak bildirilir
  (başlık, kapak, süre, eklenme tarihi; video site haritası); videoların
  bulunduğu sayfalar (ürün, Videolar) Google'ın video sonuçlarında
  çıkabilsin (K-125).
- Ana sayfada site adı (ZENWELD) gider; şirket bilgisinde ad ZENWELD,
  ticari unvan (Mağaza Ayarları'ndaki) ayrıca gider. Etkinliklerde Zenweld düzenleyen
  olarak gönderilmez (fuarların katılımcısıdır); ülke kodla, görsel
  etkinliğin fotoğrafları, yoksa logosu. (İlk hali: geçici stok fotoğraf
  gitmez. **Değişti:** Unsplash fotoğrafları örnek veriden kaldırıldığı
  için ayrı bir filtre kalmadı; sahibinin onayıyla.)
- Teslim süresi, iade kargo ücreti ve barkod (GTIN) sahibinden
  öğrenilince eklenir.
- **Soru-cevap (`FAQPage`) yalnızca SSS sayfasından gider (sahibinin
  kararı):** SSS'nin bütün soruları; ana sayfadan ve Hakkımızda'dan
  gitmez; her soru sitede tek yerde işaretlidir (Google'ın soru-cevap
  kuralı buydu; Google bu görünümü 7 Mayıs 2026'dan beri hiç
  göstermiyor, veri yine geçerli). Sayfa metni ayrıdır: ana sayfanın SSS bölümünde ve SSS
  sayfasında cevaplar da sayfadadır, ürün sayfasının SSS sekmesinde
  yalnızca sorular. (İlk hali: ana sayfadan ilk 6 soru, Hakkımızda'dan
  kendi sorusu. **Değişti.**)
- **Neden:** Google Alışveriş ve arama sonuçlarında fiyatın yanında kargo,
  iade ve yıldız görünmesi tıklanmayı artırır; uydurma yorumla yıldız
  göstermek Google'ın kurallarına aykırıdır.

### K-124 · Uzun listeler sayfalanır
- Kategori ürün listesi sayfa başına 24, blog, haber ve etkinlik 12 kayıt;
  sınır aşılmazsa tek sayfa. Arama sonuçlarında ürünler 24.
- Sonraki sayfaların adresi `<liste>/sayfa/<n>`; her sayfanın asıl adresi
  kendisi, başlığı " — Sayfa <n>". Site haritasında yalnızca 1. sayfa.
- Sahibi önce `?sayfa=2` biçimini onayladı; yol biçimi (`/sayfa/2`) seçildi
  çünkü sayfalar önceden hazırlanmış kalır (hız) ve her sayfanın başlığı ve
  asıl adresi sunucuda üretilir. Google için ikisi aynıdır. Arama
  sonuçlarında `?sayfa=2` (Google'a kapalı).
- **Neden:** Aksesuar ve tel ürünleri girilince kategoriler uzayacak;
  Google'ın önerisine göre her sayfanın kendi adresi olmalı ve sonraki
  sayfalardaki ürünler bağlantıyla bulunabilmeli.

### K-188 · Ürünsüz kategori, grup ve bölümler aramaya açık kalır
- Henüz ürünü olmayan kategori, grup ve bölüm sayfaları (K-78 sonrası
  Güvenlik, Aksesuarlar ve Dolgu Metalleri'nde) bugünkü gibi arama
  motorlarına açıktır ve site haritasında kalır; `noindex` eklenmez.
- Canlıya çıkmadan önce bu sayfalara gerçek ürünler girilir.
- **Neden:** Sahibinin kararı: sayfalar zaten gerçek ürünlerle dolacak.

### K-194 · Menü bağlantıları sayfanın HTML'inde, telefon menüsünde gizli
- Ürün bölümlerinin "Tümünü Gör", grup ve kategori bağlantıları her
  sayfanın sunucudan gelen HTML'inde durur: telefon menüsü her sayfada
  kapalı ve gizli olarak çizilir (HTML'in `hidden` özniteliği).
- Gizli bağlantılar ekranda görünmez, ekran okuyucu okumaz, Tab'da
  durulmaz; menünün görünüşü ve davranışı değişmez.
- Masaüstü mega menüsü aynı listeyi ikinci kez HTML'e koymaz; yalnızca
  açılınca çizilir. Kodu sayfa açılırken inmez, menüye yönelince iner
  ([SEO.md](SEO.md) › 18 › 39).
- **Neden:** Sahibinin kararı (seçenek A): Google kategori sayfalarını
  yalnızca site haritasından değil, her sayfadaki menüden de bulsun
  ([SEO.md](SEO.md) › 16 › B8.3).

---

## 11. Panel

### K-57 · "Veri Yönetimi" kaldırıldı
- Paneldeki Veri Yönetimi ekranı kaldırıldı; örnek veriler kalır.
- **Neden:** Backend geliştirmesine geçilecekti.

### K-58 · Her silme onay ister
- Panelde her silme işleminden önce onay sorulur.

### K-59 · Zorunlu alanlar gerçekten zorunlu
- Bayi adı ve şehri, online satıcının adı ve site adresi boş
  kaydedilemez.
- Servis talebinde Kaydet'ten sonra "Kaydedildi" yazar.
- Görünüm ekranının açıklaması, ayarların etkilediği bütün metinleri
  sayar.

### K-60 · Kullanılmayan alanlar kalır
- Kategori/grup numarası (`code`), kategori simgesi (`icon`), bayi
  e-postası (K-117'de yetkili servise yazılırken kullanıldı; **Değişti →
  K-145:** sahibinin kararıyla silindi),
  satıcı logo adresi ve teklif satırı notu bugün kullanılmıyor
  ama **silinmez**; ileride kullanılmak üzere veritabanında da durur
  ([VERITABANI.md](VERITABANI.md#19-kullanılmayan-alanlar)).

### K-61 · Ürün → kategori bağı veritabanında kimlikle
- Demo verisinde ürün, servis talebi ve garanti kategoriye; kategori
  gruba **linkle** bağlıdır. Panel bunu doğru yönettiği için sorun yoktur.
- Veritabanında bu bağlar kimlikledir (`category_id`).

### K-99 · Panel veritabanına alan alan geçti; aynı kaydı iki kişi düzenlerse
- Panel veritabanına alan alan geçti; her alanda o alanın ekranları hem
  okur hem yazar. Sıra: Satış; Talepler; Katalog; Bayiler, satıcılar ve
  stok; İçerik ve ayarlar; Üyeler, İşlem Kaydı ve E-posta Kaydı (sonra
  Panel › E-posta'ya dönüştü, K-116); en son panel ana sayfası.
- İki yönetici aynı kaydı aynı anda düzenlerse: kayıt, yönetici ekranı
  açtıktan sonra değişmişse (başka yönetici, müşteri ya da sistem)
  kaydedilmez; "Bu kayıt siz açtıktan sonra değişti; sayfayı yenileyin."
  yazar. Bütün ekranlarda geçerlidir.
- Panelde yapılan her değişiklik ve panele giriş/çıkış, değişiklikle aynı
  işlemde `audit_log`'a yazılır (K-81'in uygulanışı).
- **Neden:** Her alan bitince o ekranlar gerçekten veritabanıyla çalıştı
  ve denenebildi; okuma ve yazma ayrı adımlarda yapılsaydı ekranlar arada
  yarım kalırdı. Son kaydeden öncekinin değişikliğini sessizce silmesin.

### K-101 · Veritabanı modunda görsel, dosya deposu yoksa adresle girilir
- Veritabanı modunda dosya deposu ayarlı değilse panelin görsel
  alanlarına dosya yüklenmez: görsel adresi (tam adres ya da sitedeki
  `/images/…` yolu) girilir; kayıtlı görseller görünmeye devam eder.
- Dosya deposu ayarlıysa görsel depoya yüklenir (K-108).
- Sunucu, yüklenmiş dosya (`data:` adresi) içeren kaydı reddeder.
- Demo modunda yükleme değişmez.
- **Neden:** Yüklenen dosya kaydın içine yazılırsa veritabanı ve site
  sayfaları büyür; dosya deposu gelince bu görseller yeniden taşınmak
  zorunda kalır.

### K-103 · Stok geçmişi, Satış Temsilcileri ve başvurudan bayi açma
- **Stok geçmişi:** Veritabanı modunda bayi ve satıcıların stok
  geçmişinin (dosya yükleme, elle düzeltme, geri alma) bütün kayıtları
  saklanır; demodaki "kaynak başına son 60 kayıt" sınırı yoktur.
  - Geri alma için stokun önceki hali yalnızca son 5 dosya yüklemesinde
    tutulur; ekranda son 30 işlem görünür.
  - Bayi ya da satıcı silinince geçmişi de silinir (silme işlem kaydında
    kalır).
- **Satış Temsilcileri** panelde "Bayi ve Satış Ağı" menüsünde durduğu
  için bayilerle aynı adımda veritabanına geçti.
- **Bayilik başvurusundan bayi açma** şimdi yapılmaz. Başvuru onaylanınca
  neler olacağı sahibiyle birlikte tasarlanacak
  ([YAPILACAKLAR.md](YAPILACAKLAR.md) › Bayilik başvurusundan bayi
  açma).
- **Neden:** Sahibinin kararı. Geçmiş kayıtları küçüktür ve kişisel veri
  içermez; tarayıcı deposundaki sınır veritabanında gerekmez.
  Temsilciler bayi ağıyla aynı menüde yönetilir.

### K-105 · Şirket bilgileri panelden; iade süreci ve şifre sıfırlama e-postası konuşulacak
- Panelden değişir (Mağaza Ayarları):
  - **Şirket ve iletişim bilgileri:** unvan, ofis adresleri, telefonlar,
    e-posta ve sosyal medya bağlantıları (eskiden kodda sabitti);
  - **MERSİS numarası:** sözleşmelerin Satıcı bölümüne yazılır (boşsa
    "[—]");
  - **Kargo takip bağlantısı:** her kargo firmasına takip adresi.
- Yöneticinin kendi şifresini panelden değiştirmesi şimdi yapılmaz
  (YAPILACAKLAR'da).
- İade (cayma) süreci ve şifre sıfırlama e-postasının ayarları şirketle
  konuşulup karar verilecek; o zamana kadar bugünkü düzen değişmez
  (YAPILACAKLAR'da).
- **Neden:** Sahibinin kararı.

### K-109 · Demo modunda panel ekranları gizlenmez; form kayıtları tarayıcıda tutulur
- İşlem Kaydı demo modunda da Ayarlar menüsündedir. Kayıt yalnızca
  veritabanı modunda tutulduğu için demoda tablo boştur ve kaydın
  veritabanına bağlanınca tutulacağını yazar ("demo" kelimesi geçmez;
  K-02). E-posta Kaydı Panel › E-posta'ya dönüştü (K-116); demo modunda
  örnek yazışmaları gösterir.
- İletişim formu, ürün destek sorusu ve bayilik başvurusu demo modunda
  e-postayla birlikte tarayıcıya da kaydedilir; Mesajlar ve Bayilik
  Başvuruları ekranlarında aynı tarayıcıda görünür. Durum ve not çalışır
  (K-100'deki silinmeme kuralı aynen geçerli). Veritabanı modunda bu kayıtlar yalnızca sunucudadır.
- **Neden:** Sahibi yayındaki (demo) sitede bu ekranları göremedi ve
  yapılan işin görünmesini istedi. Demoda boş ya da gizli ekran, ekranın
  hiç yapılmadığı izlenimini veriyor.

---

## 12. Sunucu ve veritabanı

### K-81 · Sunucu veritabanı PostgreSQL; formlar ve panel değişiklikleri de saklanır
- Sunucu veritabanı **PostgreSQL 18**'dir (en uzun destek süresi; BT 18
  veremezse en az 16).
- Sunucuyu (AWS, Google Cloud gibi) BT ekibi sağlar. Geliştirme yerel bir
  PostgreSQL ile yapılır; tabloları kuran betikler depoda durur ve her
  ortamda aynı çalışır.
- Formlar kendi tablolarında saklanır: bayilik başvuruları
  (`dealer_applications`), iletişim ve ürün destek mesajları
  (`support_messages`). Sahibinin isteğiyle kupon (`coupons`, `coupon_targets`,
  `coupon_redemptions`) ve kargo (`carriers`, `shipments`) tabloları da
  eklendi.
- Panelde yapılan her değişiklik kaydedilir: kim, ne zaman, hangi
  kayıtta, eski ve yeni değer. Panele giriş ve çıkışlar da yazılır.
  Kayıtlar 2 yıl saklanır.
- Gönderilen her e-postanın sitenin hangi özelliği (İletişim, Servis
  Talebi…) ve sayfası için gönderildiği kaydedilir. **Değişti → K-116:**
  e-postalar metniyle saklanır; gönderici ve alıcılar türe göre tutulur.
- Kişisel verilerin saklama süresi avukata sorulacak
  ([VERITABANI.md](VERITABANI.md) › Açık sorular).
- Ayrıntı: tablolar ve kolonlar [VERITABANI.md](VERITABANI.md).

### K-87 · Next.js 16'ya geçildi
- Site veriyi veritabanından okumaya başlamadan önce Next.js 16'ya
  geçildi (önce canlı sunucu kararına bağlanmıştı; sahibi öne aldı).
- Derleme Turbopack ile yapılır. Kod denetimi derlemeden önce çalışır
  (16'da derleme bunu kendisi çalıştırmıyor).
- 16'nın getirdiği "efekt içinde setState" kuralı kapalıdır: sepet,
  favoriler, teklif listesi, oturum ve çerez tercihi tarayıcı deposundan
  bilerek sayfa açıldıktan sonra okunur; bu bileşenler yeniden yazılınca
  kural açılır ([YAPILACAKLAR.md](YAPILACAKLAR.md) › Next.js 16).
- **Neden:** Sayfaların önbellek düzeni 16'nın yöntemiyle bir kez
  kurulsun; açık kalan güvenlik uyarıları kapansın.

### K-88 · Veri kaynağı ayrı bir ayarla seçilir; değişiklik en geç bir dakikada görünür
- Sitenin veriyi veritabanından mı yoksa tarayıcıdan mı okuyacağı ayrı
  bir ayarla seçilir: `DATA_SOURCE=database`. Bağlantı adresi
  (`DATABASE_URL`) tanımlı diye kendiliğinden veritabanına geçilmez;
  ayar yoksa site demo modunda çalışır.
- Veritabanı modunda panel bir kaydı değiştirince etkilenen sayfalar o
  anda yenilenir (`refreshSite`; elle `npm run site:yenile`).
- Ayrıca okunan veri ve sayfa 30'ar saniye önbellekte tutulur; böylece
  her değişiklik en geç bir dakikada görünür (yedek).
- **Neden:** Geçiş boyunca demo çalışmaya devam etsin; geliştirici
  bilgisayarında panel ile site birbirinden kopmasın.
- Ayrıntı: [SUNUCU.md](SUNUCU.md) › 6.

### K-90 · Bugünkü veri, yüklenecek veri sayılır; gerçekler zamanla gelir
- Verilerin gerçek olup olmadığına bakılmadan sistemin tamamı kurulur.
- Sitede bugün bulunan katalog, içerik, ayarlar, bayi ağı ve benzeri
  veriler sahibinin şimdilik verdiği veri sayılır; gerçek değerleri
  sahibi zamanla tek tek verir. Sitedeki sabit yazılar
  (`packages/i18n/src/tr.ts`) da değişebilir.
- Bu yüzden veri yükleme komutu bugünkü verinin tamamını yükler; örnek
  satış hareketleri (örnek üye, sipariş, teklif, servis ve garanti
  kayıtları; K-176) yüklenmez. Canlıya ve denemeye ne
  yüklendiği K-91 ve K-122'dedir.

### K-91 · Canlıya ve denemeye ne yüklenir
- Veri yükleme komutu (`npm run db:yukle`) iki hedefle çalışır:
  - **Canlı:** katalog, içerik, mağaza ayarları, bayiler ve satıcılar.
    (İlk hali depo stoğunu da içeriyordu. **Değişti → K-122.**)
  - **Deneme:** bunlara ek olarak örnek yorumlar, kuponlar, depo stoğu ve
    bayi/satıcı stok listeleri (site dolu görünsün, her şey denenebilsin).
  - **Hiçbir yere:** demo hesaplar ve örnek üyeler, adresler, siparişler,
    teklifler, iadeler, servis talepleri, garantiler.
- Komut hiçbir kaydı silmez ve tekrar çalıştırılabilir. (**Değişti →
  K-170:** canlıya bir kez çalışır.)
  - Varsayılan olarak yalnızca eksik kayıtları ekler; paneldeki
    değişikliklere dokunmaz.
  - `guncelle` yazılırsa farklı olan kayıtları bugünkü veriyle değiştirir
    (paneldeki değişiklikler kaybolur).
  - Depo ve bayi stoğunun üzerine hiç yazmaz.
- **Görseller:** Ürün, haber, etkinlik ve ana sayfa görselleri yüklenirken
  dosya deposuna kopyalanır, kayıtlara depo adresi yazılır; depo tanımlı
  değilse komut durur (sahibinin onayıyla, canlıya hazırlık). Logo,
  kategori çizimleri ve Force sayfası görselleri sitenin parçası olarak
  kalır. Neden: canlıda bütün içerik görselleri panelden yüklenenlerle aynı
  yerde, panelden yönetilsin ve uzun süre önbellekte dursun.
- **Neden:**
  - Demo hesapların şifreleri README'de (GitHub'da) yazılı; canlıda panele
    herkes girebilirdi.
  - Örnek satış kayıtları panel rakamlarını bozar, ileride SAP'a gerçek
    sipariş olarak gidebilir; uydurma garanti seri numaraları sorguda
    "kayıtlı" görünür.
  - Örnek yorumlar gerçek müşteri yorumu değildir; canlıda yayınlamak
    yanıltıcıdır. Örnek kuponlar canlıda gerçekten indirim verir. Örnek
    bayi stokları uydurmadır; gerçek listeler bayilerden dosyayla gelir.

### K-122 · Canlıya örnek depo stoğu yüklenmez
- `npm run db:yukle canli` Zenweld depo stoğunu yüklemez; canlıda depo
  stoğu yalnızca SAP okumasından gelir (SAP ekibinin "kullanılabilir stok"
  görünümü, `AVAILABLE_STOCK`: kalem kodu ve miktar; 15 dakikada bir).
- Deneme veritabanına örnek depo stoğu yüklenmeye devam eder.
- **Neden:** SAP bağlanmadan site açılırsa örnek (gerçek olmayan) stok
  adetleri görünmesin; ilk SAP okumasına kadar ürünler "STOKTA YOK"
  görünür.


### K-170 · `db:yukle` canlıya bir kez çalışır
- Canlıya geçişte, tablolar kurulduktan sonra `npm run db:yukle canli`
  boş veritabanına bir kez çalışır. Sonrasında bütün veri panelden
  girilir; komut canlıda yeniden çalıştırılmaz.
- Canlıya geçişte kullanıldıktan sonra komut kaldırılabilir.
- **Neden:** Sahibi canlıdan sonra her şeyi panelden yönetir. Komut
  yeniden çalıştırılırsa panelde silinen ürün kombinasyonları ve filtre
  işaretleri geri gelir, başka kategoriye taşınmış ürün varsa yükleme
  yarıda durur; bu yüzden düzeltilmedi (kod incelemesi).

### K-92 · Canlı site kendi sunucumuzda, kendi alan adımızla
- Canlı site Vercel'de yayınlanmaz; kendi sunucumuzda ve kendi alan
  adımızla çalışır. Bugünkü demo Vercel'de kalır.
- Site sunucuda standart Node.js uygulaması olarak çalışır
  (`npm run build` + `npm run start --workspace apps/zenweld-web`).
  Sunucunun yeri (KVKK) ve kurulumu (HTTPS, yedek, izleme) BT ile
  belirlenir.
- Zamanlanmış işler (ör. SAP stok okuma) sunucunun kendi zamanlayıcısıyla
  çalışır.
- Tek sunucuda Next'in kendi önbelleği yeterlidir; birden fazla sunucu
  çalışırsa önbellek ortak bir yerde (ör. Redis) tutulmalıdır.
- Vercel'e özel parçalar (`vercel.json`, adresin Vercel değişkenlerinden
  bulunması) demo Vercel'den kalkınca kaldırılır.

### K-108 · Dış bağlantılar değiştirilebilir parça olarak kurulur: ödeme, SAP sipariş, dosya deposu
- K-107'nin uygulanışı. Esnek olmayan üç dış bağlantı, şirketten cevap
  beklemeden ve bugünkü davranış bozulmadan değiştirilebilir parçaya
  ayrıldı:
  1. **Kartla ödeme:** Kartın programını bulan ve tahsilatı yapan ödeme
     sağlayıcısı parçası (`packages/db/src/payment.ts`). Bugünkü temsili
     ödeme ilk sağlayıcıdır; kuruluş seçilince onun parçası eklenir ve
     sunucudaki `ODEME_SAGLAYICI` ayarıyla seçilir. Her kartlı siparişte
     sağlayıcının sonucu `payment_transactions`'a yazılır.
  2. **SAP'a sipariş aktarımı:** Ödemesi kesinleşen sipariş aktarım
     sırasına (`sap_order_exports`) girer; zamanlanmış iş gönderir,
     başarısızsa yeniden dener; panelde durum ve hata görünür. SAP'a
     yazan parça bilgiler gelince eklenir; o zamana kadar siparişi
     dosyaya yazan deneme parçası çalışır (`SAP_SIPARIS_DOSYASI`).
  3. **Dosya deposu (fotoğraf ve belgeler):** Sunucuda tek bir dosya
     deposu parçası; ilk hali sunucunun diski (`DOSYA_KLASORU`). BT başka
     bir depo seçerse o eklenir. Depo ayarlıysa veritabanı modunda panelde
     görsel ve belge yüklenir; ayarlı değilse K-101 ve K-104'teki gibi
     adres girilir.
- **Neden:** Sahibinin kararı. Teknik konularda şirketten gelecek
  cevaplar ([YAPILACAKLAR.md](YAPILACAKLAR.md) › Şirketten
  öğrenilecekler) yalnızca bağlantı parçasını değiştirsin, sitenin geri
  kalanını değil.

### K-176 · Örnek veride her kayıt türünün her durumundan bir örnek
- Demo modundaki ve `db:seed`'in kurduğu örnek veride her kayıt türünün
  (sipariş, iade, kupon kullanımı, teklif, garanti, servis talebi,
  yazışma, yorum, üye, teknik servis hesabı ve teknisyen, bayi ve satıcı
  stok listesi) her durumundan **bir** örnek vardır.
- Son 90 güne yayılmış rastgele örnek hareket üreteci kaldırıldı; panel
  ana sayfasının grafikleri bu yüzden seyrektir.
- Örnekler sitenin kendi kurallarıyla kurulur (sepet, kupon, taksit,
  garanti süresi, servis ataması); tarihler kurulum anına göredir.
- **Katalog değişmez:** ürünler gerçek ürünlerdir; sadeleştirme ürünlere,
  kategorilere ve bayilere dokunmaz.
- Stok listesi yalnızca her durumdan birer bayide ve iki online satıcıda
  vardır. Sembolik patlak şema tek makinededir (K-147).
- Panel listelerinin 50'şer sayfalama testleri 50'den fazla kaydı
  kendisi ekler (`tests/liste-hacmi.ts`); bu kayıtlar örnek veriye
  girmez.
- **Neden:** Sahibinin kararı: örnekler çok olunca siteyi ve paneli
  birine anlatmak zorlaşıyordu; bazı örnekler güncel kurallara uymuyordu.


### K-193 · Geçersiz ortam değişkeni yalnızca kendi işini durdurur
- Ortam değişkeninde geçersiz değer siteyi durdurmaz; yalnızca o
  değişkene bağlı iş durur ve nedeni sunucu kaydına bir kez yazılır.
  Sessizce varsayılana dönülmez. Boş değer bugünkü gibi varsayılanı alır.
- Sitenin gizli anahtarları (`REVALIDATE_SECRET`, `CRON_SECRET`) en az
  **32 karakter** olur; daha kısası tanımlı değil sayılır (uç kapalı).
  Kayda anahtarın değeri değil, uzunluğu yazılır.
- `VEKIL_SUNUCU_SAYISI` geçersizse (0–5 arası tam sayı değilse)
  ziyaretçinin adresi bilinmez; `IMAP_PORT` geçersizse o posta kutusu
  okunmaz, neden panelde de görünür.
- Veritabanı süre ayarları (`VERITABANI_BAGLANTI_BEKLEME_SN`,
  `VERITABANI_SORGU_SURESI_SN`, `VERITABANI_ISLEM_BEKLEME_SN`) geçersizse
  site varsayılanla, bir saatten büyükse bir saatle çalışır; neden kayda
  yazılır (sahibinin sonraki kararı).
- **Neden:** Sahibinin kararı: yanlış yazılmış bir ayar (ör. "iki")
  bütün ziyaretçileri tek adres gösterip girişleri kilitlemesin, kısa ve
  tahmin edilebilir bir anahtar (ör. "1") zamanlanmış işleri herkese
  açmasın; site de açık kalsın.

---

## 13. Çalışma şekli ve belgeler

### K-62 · Belgeler
- Siteyi tanımlayan belgeler deponun `docs/` klasöründe, düz Markdown
  olarak tutulur (Obsidian kullanılmaz; standart bağlantılar).
- Demo hesapların giriş bilgileri ve test kartı **yalnızca README'de**
  yazar; başka dosyaya eklenmez.
- STOK.md ayrı kalır (bayilere gönderilecek dosya biçimini de anlatır).
- Her kod değişikliğinde ilgili belge de güncellenir (bkz. `CLAUDE.md`).
- **Neden:** Siteyi devralan kişi ya da yeni bir geliştirme oturumu,
  tasarım dışındaki bütün özellikleri bu dosyalardan kurabilsin.

### K-63 · Çalışma şekli
- Yanıtlar Türkçe; işler madde madde ve onayla ilerler.
- Büyük değişiklikten önce açıklama yapılıp onay alınır; istenmeyen şey
  yapılmaz; silmeden önce söylenir; gereksiz kod bırakılmaz.
- Geliştirme tek dalda yürür (`claude/tender-knuth-9it4y3`).

### K-66 · Otomatik kod biçimlendirici (Prettier) kullanılmaz
- Kod denetimi (ESLint) kuruludur; Prettier kurulmaz.
- **Neden:** İlk kurulumda 189 dosyanın yalnızca yazım düzenini
  değiştirecekti; kodun düzeni zaten tutarlı.

### K-67 · GitHub'da otomatik kontrol (CI) şimdilik yok
- Tip kontrolü, kod denetimi, testler ve derleme her gönderimde GitHub'da
  kendiliğinden çalışmaz; geliştirici elle çalıştırır (CLAUDE.md ›
  Doğrulama).
- İleride kurulabilir.

### K-89 · `next dev`'in yazdığı AGENTS.md depoya girmez
- Next.js 16'nın geliştirme sunucusu (`npm run dev:web`) her çalıştığında
  `apps/zenweld-web/AGENTS.md` dosyasını kendiliğinden yazar (yapay zekâ
  araçlarına Next.js notu). Bu dosya Git'te görmezden gelinir
  (`.gitignore`); depoya eklenmez.
- **Neden:** Projenin çalışma kuralları `CLAUDE.md` ve `docs/`'ta; aracın
  ürettiği dosya her geliştirici bilgisayarında değişiklik olarak
  görünmesin.

### K-106 · Derin ayar gerektiren konular en sonda ayrı ayrı ele alınır
- Fotoğraflar, belgeler, SEO, kargo, iade, SAP ayarları ve stok kontrolü,
  SAP'a sipariş kaydı, API ayarları, banka ve ödeme ayarları ile
  e-postalar, panelin veritabanına geçişinden sonra sahibiyle ayrı ayrı,
  derinlemesine konuşulup düzenlenir.
- O zamana kadar bugünkü düzen kalır; bu konularda kendiliğinden ayar ya
  da tasarım yapılmaz.
- Liste: [PLAN.md](PLAN.md) › 2 › Sonda ayrı ayrı konuşulacaklar.
- **Neden:** Sahibinin kararı; her biri ayrı ayrı derin ayar gerektiren
  konular.

### K-107 · Sonraya kalan konularda o adımda gereken kadarı, genişletilebilir yapılır
- K-106'daki konulardan biri bir adımda gerekirse o adımın ihtiyacı kadarı
  yapılır; ileride gelebilecek bağlantıya (kargo firmasının API'si, SAP,
  ödeme kuruluşu…) açık, genişletilebilir kurulur. Derin ayarlar yine en
  sonda sahibiyle konuşulur (K-106).
- Örnek, kargo takibi: her kargo firmasına takip sayfasının adresi
  girilir (`{takip}` yerine takip numarası); müşteri ve panel sipariş
  detayında bağlantı çıkar. Bağlantı tek yerden üretilir
  (`packages/data/src/shipping.ts`); firma API verirse firma kaydına
  bağlantı türü, sunucuya o firmanın bağlantı parçası eklenir.
- **Neden:** Sahibinin kararı: "kargo firması bana bir API verecekse
  esnek olsun, geliştirilebilir olsun"; diğer konular da aynı şekilde.

### K-110 · Her özellik iki modda da denenir
- Bir özellik hem demo modunda hem veritabanı modunda denenir.
- Yalnızca bir modda görünen ekran, sekme ya da düğme varsa bu sahibine
  söylenir; sessizce gizlenmez.
- Kural CLAUDE.md › Teknik kurallar › Doğrulama'dadır; iki modun
  farkları README › Demo ve veritabanı modu'nda.
- **Neden:** Sahibi, yapıldığı söylenen İşlem Kaydı ve E-posta Kaydı
  ekranlarını yayındaki (demo) sitede göremedi; ekranlar demo modunda
  kendisine söylenmeden gizlenmişti (K-109). Sahibi kuralın CLAUDE.md'ye
  eklenmesini onayladı.

### K-127 · Yönetici özeti yalnızca anahtar kelime analizidir
- Yönetici özeti (CEO için PDF,
  `docs/seo/analiz-…/05-Yonetici-ozeti/`) yalnızca anahtar kelime
  analizini ve kelimelere dayalı aksiyonları (ad ve yazım kararları,
  fırsatlar, satış ve pazarlama önerileri) anlatır. Teknik SEO ve site
  işleri (yönlendirmeler, yapısal veri, hız, garanti gibi kararlar) girmez;
  onların kaydı `docs/SEO.md`'dedir.
- Özet, anahtar kelime analizi tekrarlanınca ya da kelimelere dayalı yeni
  bir karar ya da aksiyon olunca güncellenir.
- **Neden:** Özet müdüre kelime analizini ve alınabilecek aksiyonları
  göstermek için hazırlandı; SEO'nun bütün işleri onu gereksiz uzatır.

### K-137 · Teknik servis modülünün özeti TEKNIK-SERVIS.md'de tutulur
- Modülün kapsamı, kararları, aşamaları ve yapılacaklar listesi
  `docs/TEKNIK-SERVIS.md`'de kısa ve anlaşılır maddelerle durur.
- Modülle ilgili her değişiklikte güncellenir: biten iş işaretlenir; yeni
  iş, karar ve açık konu eklenir.
- Diğer belgeler (site, panel, kurallar, veritabanı, sunucu, kontrol
  listesi) modüldeki değişikliklere göre ayrıca güncellenir; kural
  CLAUDE.md › Belgeleri güncel tutma'dadır.
- **Neden:** Sahibinin kararı. Modül çok aşamalıdır; neyin yapılıp neyin
  kaldığı tek dosyadan görülsün.

### K-138 · Ana dala hiçbir başka dal birleştirilmez
- Sitenin ana adresi GitHub'daki varsayılan daldan (ana dal) yayınlanır;
  sahibi dosyalara GitHub'da, siteye Vercel'de bu daldan bakar.
- Ana dala hiçbir başka dal birleştirilmez: merge, cherry-pick, başka
  daldan ana dala gönderim ya da PR yok. Aynı repoyu kullanıp başka dala
  yazan oturumların işi kendi dalında kalır (ör. sahibinin deneme
  tasarımları: `design-iterations-zenweld-web`).
- Ana dala yalnızca çalışma dalı ana dalın kendisi olan oturum gönderir;
  zorla gönderilmez. Kod değiştiyse ana dalın Vercel yayını kontrol
  edilir.
- Önceden başka daldaki iş ana dala da gönderilirdi; sahibinin kararıyla
  kalktı.
- Kural CLAUDE.md › Git'tedir.
- **Neden:** Sahibinin kararı: başka dallarda deneme yapılıyor ve aynı
  repoda başka dala yazan oturumlar açılabilir; onların işi yanlışlıkla
  ana dala, yani yayındaki siteye karışmasın.

### K-162 · Planlı adımlarda testler ve gönderim toplu — Bitti
- Birden çok planlı adımla ilerlenirken her adımdan sonra yalnızca hızlı
  kontroller yapılır: typecheck, lint, birim testleri ve o adımın
  değiştirdiği sayfanın tarayıcı testleri (veritabanını ilgilendiriyorsa
  aynı sayfanın veritabanı modu testi de). Her adım ayrı commit'tir.
- Tam tur (bütün tarayıcı testleri demo ve veritabanı modunda,
  `test:db`, `build`) ve GitHub'a gönderim (dolayısıyla Vercel yayını)
  planlı adımların sonunda bir kez yapılır. Sahibi isterse ya da iş
  kaybolmasın diye arada da gönderilir.
- CLAUDE.md › Doğrulama ve Yayın'daki "her değişiklikten sonra" kuralının
  yerine bu adımlar için geçerlidir.
- **Neden:** Sahibinin kararı: her adımda aynı uzun testler ve yayın
  vakit kaybettiriyordu.
- **Bitti:** yalnızca o günkü planlı adımlar (Force işleri, B2B,
  kategori kartları, garanti +1 yıl) içindi. Yeniden CLAUDE.md ›
  Doğrulama ve Yayın geçerli: her iş bitince test, commit, gönderim ve
  Vercel kontrolü (sahibinin açıklaması).

### K-168 · Kod değiştiren her iş göndermeden önce code-reviewer ile taranır
- Bu repoda hangi sohbetten ve hangi daldan yapılırsa yapılsın, kodu
  (testler ve betikler dahil) değiştiren her iş commit ve gönderimden önce
  `code-reviewer` becerisiyle (`.claude/skills/code-reviewer`) taranır.
- Beceri araç olarak çalıştırılır; adımlarını elle uygulamak taramanın
  yerine geçmez.
- Değişikliğin farkı incelenir; her bulgu kodla doğrulanır, düzeltilir ve
  testler yeniden çalıştırılır; bulgunun düzeltmesi de yeniden taranır.
  Sonuç (bulgu yoksa "bulgu yok" da) sahibine yazılır.
- Kod incelemesi maddelerinden (eskiden KOD-INCELEME raporu; bugün
  PLAN.md) silinen her maddenin düzeltmesi taranır; sonuç madde madde
  yazılır.
- Yardımcıya (alt ajan) yaptırılan işi de ana oturum tarar; yardımcının
  kendi kontrolü yerine geçmez.
- Yalnızca belgeler (`.md`) değiştiyse tarama gerekmez.
- Kural CLAUDE.md › Teknik kurallar › Kod incelemesi'ndedir.
- **Neden:** Sahibinin kararı: düzeltmeler de yeni hata getirebilir;
  taranmadan gönderilen bir düzeltmede (ziyaretçi IP'si) bir eksik gözden
  kaçmıştı. Sonra bazı düzeltmelerin (2.2, 2.3 ve başkaları) beceri
  çalıştırılmadan, adımları elle uygulanarak ya da hiç taranmadan
  gönderildiği görüldü.

### K-173 · Dizide olmayan öğe denetimi sitede ve paketlerde açık, testlerde kapalı
- TypeScript'in `noUncheckedIndexedAccess` ayarı site ve paketlerde
  açıktır (`tsconfig.base.json`): listede ya da sözlükte olmayabilecek
  öğeye erişen kod derlenmez; ya gerçek bir denetim ya da öğenin var
  olduğunu gösteren bir yazım gerekir.
- Testlerde kapalıdır (`tests/tsconfig.json`).
- **Neden:** Sahibinin kararı (kod incelemesi 0.6): sitede bu hatalar
  gerçek çökme riskidir. Testte öğe yoksa test zaten hata verip kırmızı
  olur; testlerdeki 620 yere işaret eklemek yeni bir hata yakalamaz.

### K-175 · Kalan işler PLAN.md'de tek listede; dört belge birlikte güncellenir
- Canlıya kadar kalan bütün işler `docs/PLAN.md`'de sırasıyla durur;
  her iş orada tek satırdır. Ayrıntısı YAPILACAKLAR.md'de, SEO ve hız
  işlerinin tam kaydı SEO.md'de, teknik servis işleri yalnızca
  TEKNIK-SERVIS.md'dedir.
- Yeni ya da biten her iş aynı commit'te bu belgelere birlikte işlenir;
  biten işin gerekli bilgisi kalıcı belgesine yazılır.
- YAPILACAKLAR.md boşalınca silinir; ona bağlantı veren ve adını anan
  yerler aynı commit'te düzeltilir.
- Belgelerdeki göreli bağlantılar birim testiyle denetlenir
  (`tests/unit/belge-baglantilari.test.ts`).
- Kod incelemesi (K-168) bu eşzamanlılığı da denetler; canlıya çıkmadan
  önce bütün kod bir kez baştan taranır.
- Kural CLAUDE.md › Belgeleri güncel tutma › Kalan işler'dedir.
- **Neden:** Sahibinin kararı: işler bittikçe YAPILACAKLAR.md tamamen
  silinsin. Belgeler zamanla birbirinden kayıyordu: PLAN.md'de eksik
  maddeler ve belgelerde 11 kırık bağlantı bulundu.

### K-177 · Teknik servisle ilgili her şey tek dosyada
- Teknik servis modülünün özeti, kararları, aşamaları, yapılacakları,
  açık konuları ve **bütün durumları** (garanti kaydında, servis
  talebinde ve servis panelinde hangi durumda ne olur) tek dosyada,
  `docs/TEKNIK-SERVIS.md`'de durur; durumlar 11. bölümdedir. Ayrı
  `teknik-servis-durumlar.md` kaldırıldı, içeriği aynen taşındı.
- Modül için yeni belge dosyası açılmaz. Site, panel, kurallar,
  veritabanı ve sunucudaki değişiklikler yine kendi belgelerine yazılır
  (K-137).
- **Neden:** Sahibinin kararı: dosya kalabalığı olmasın; teknik servis
  konuları tek dosya üzerinden yürüsün.
