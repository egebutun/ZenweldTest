# Teknik Servis Modülü — Özet ve Yapılacaklar

Yetkili servislerin ve merkez servisin kullanacağı teknik servis modülünün
özeti: ne kurulacak, hangi kararlar verildi, hangi aşamadayız, ne kaldı.

- Bu dosya modülle ilgili **her değişiklikte** güncellenir: biten iş
  işaretlenir; yeni iş, karar ve açık konu eklenir
  ([CLAUDE.md](../CLAUDE.md) › Belgeleri güncel tutma; KARARLAR K-137).
- Maddeler kısadır. Biten bir özelliğin nasıl çalıştığı ilgili belgeye
  yazılır; hangisine yazıldığı [11](#11-i̇lgili-belgeler)'da.
- Kararların nedeni: [KARARLAR.md](KARARLAR.md) K-131–K-142.

**Durum:** 1. aşama (giriş ve çerçeve) bitti ve sahibi onayladı.
[2. aşamada](#2-seri-numarası-fatura-ve-garanti) 2.1 (seri numarası kaydı)
ve 2.2 (garanti kaydı: seri numarasından model, bayiden alınan makinede
fatura, 30 gün kuralı) bitti. 2.3 (Fatura Kontrol: panelde ve merkez
servisin panelinde kontrol ekranı, uyarılar, karar; müşteride durum ve
yeni fatura) bitti, sahibinin onayını bekliyor. Garanti süresi 24 ay
(K-139). Sahibinin isteğiyle plana yedek parça listesi, şemadan parça
seçme, parça değişim kaydı ve değişim raporu eklendi
([6](#6-yedek-parça-şema-ve-parça-değişimi); K-140, K-141). Sıradaki iş:
adım 2.4 (site siparişinde seri numarası).

---

## İçindekiler

1. [Amaç](#1-amaç)
2. [Kim ne yapar](#2-kim-ne-yapar)
3. [Kararlar](#3-kararlar)
4. [Talep akışı](#4-talep-akışı)
5. [Seri numarası, fatura ve garanti](#5-seri-numarası-fatura-ve-garanti)
6. [Yedek parça, şema ve parça değişimi](#6-yedek-parça-şema-ve-parça-değişimi)
7. [Ekranlar](#7-ekranlar)
8. [Aşamalar ve yapılacaklar](#8-aşamalar-ve-yapılacaklar)
9. [Açık konular](#9-açık-konular)
10. [Bilinen sınırlar](#10-bilinen-sınırlar)
11. [İlgili belgeler](#11-i̇lgili-belgeler)

---

## 1. Amaç

- Zenweld üreticidir ve satış sonrası teknik servis verir. Modül, bir
  makinenin Zenweld'den çıkışından arızasına ve tamirine kadar olan süreci
  tek yerde kaydeder.
- Kaynak: toplantıda çizilen "Servis İşleyişi" ve "Yetkili Servis"
  panoları ve sahibinin açıklamaları.
- Hedefler:
  - Servis, talebi kendi ekranında görür (e-postayla yazışma biter).
  - Tamirin garantili mi garanti dışı mı olduğu seri numarası ve faturayla
    belirlenir.
  - Tamirde yapılan iş, süre, değişen parça (değişim nedeniyle) ve
    maliyet kaydedilir.
  - Garanti dışı işte ücret müşteriye onaylatılır.
  - Zenweld operasyonun tamamını model, parça, servis ve teknisyen bazında
    inceler.

---

## 2. Kim ne yapar

| Kim | Nereden girer | Ne yapar |
|---|---|---|
| **Müşteri (üye)** | Site, Hesabım › Servis Taleplerim | Talep açar, durumu izler, ücreti onaylar |
| **Müşteri (üye değil)** | `/servis-talebi` | Talep açar; talep numarası ve telefonunun son 4 hanesiyle durumu sorgular, ücreti onaylar |
| **Yetkili servis** | `/teknik-servis` | Kendisine atanan talebi üstlenir, iş kaydını tutar, parça ister. Yalnızca kendi kayıtlarını görür |
| **Merkez servis** | `/teknik-servis` | Bütün kayıtları görür, devredilen işi yapar, Fatura Kontrol'ü yapar |
| **Yönetici** | `/yonetim` › Teknik Servis | Her şeyi görür ve yönetir: hesaplar, atama, yedek parça listesi, fiyat listeleri, şemalar, analiz. Seri numaraları SAP'tan gelir; panelde gösterilmez |
| **Teknisyen** | Giriş yapmaz | İş kaydında seçilen bir isimdir |

---

## 3. Kararlar

Nedenleriyle: [KARARLAR.md](KARARLAR.md) › 7.

- **K-131 · Ayrı giriş, ayrı panel**
  - Modülün adresi `/teknik-servis`; ana sitenin sayfalarını içermez,
    kendi tasarımı vardır.
  - Giriş kullanıcı adı ve şifreyledir; "Üye ol" yoktur. Hesapları Zenweld
    açar.
  - Şifremi unuttum: sıfırlama linki hesabın kayıtlı e-postasına gider.
  - `/giris` sayfasında modüle giden bağlantı vardır.
  - Servis oturumu 12 saat sürer.
  - Yönetici modülü panelden görür ve yönetir: panel menüsünde **Teknik
    Servis** grubu; Servis Talepleri ekranı da bu gruptadır.
- **K-132 · Seri numarası SAP'tan okunur**
  - Seri numarası, Zenweld'den çıkış tarihi ve alıcı (bayi ya da doğrudan
    son kullanıcı) SAP satış kayıtlarından okunur; geçmiş satışlar dahil.
  - Kayıtlar yalnızca SAP'tan gelir (online ve fiziki satışların hepsi
    SAP'tadır); panelden dosya yüklenmez. SAP ekibi SAP'nin veritabanında
    satış kayıtlarının görünümünü (view) hazırlar, site oradan okur.
  - Alıcının bayi mi son kullanıcı mı olduğu SAP'ta kayıtlıdır ve oradan
    gelir; site tahmin etmez, "belirsiz" alıcı yoktur.
  - Seri numaraları sistemin arka plan verisidir: canlıda panelde ekranı
    yoktur; panelden eklenmez, düzenlenmez, silinmez. Demoda salt okunur
    liste.
  - Site SAP'a seri numarası yazmaz. Sitede satılan makinenin seri
    numarası siparişe bağlanır.
- **K-133 · Garanti: fatura zorunlu, Fatura Kontrol, 30 gün**
  - Garanti süresi **24 ay**; online kayıtta istenirse +12 ay uzatma
    (toplam 36 ay; K-139).
  - Garanti kaydında fatura zorunludur.
  - Kayıt fatura tarihinden sonraki 30 gün içinde yapılırsa garanti kayıt
    gününden başlar ve +12 ay uzatma hakkı vardır. Daha geç yapılırsa
    fatura tarihinden sayılır, uzatma verilmez.
  - Zenweld'in doğrudan sattığı makinede (site siparişi ya da SAP'ta
    alıcısı son kullanıcı olan satış) fatura yüklemesi istenmez; satış
    tarihi SAP kaydından bilinir.
  - Fatura dosyasını yönetici, müşteri (kendi faturasını), merkez servis
    ve bütün yetkili servisler görür.
- **K-134 · Talep akışı** (K-117'nin yerine)
  - Talep en yakın yetkili servise kendiliğinden atanır; her servis her
    makineye bakar.
  - Merkez servis de yakınlık sıralamasına bir servis noktası olarak
    girer; merkeze en yakın müşterinin talebi doğrudan merkeze atanır.
  - Servis talebi üstlenir ya da reddeder.
  - Müşteri ara durumları ve servisin bilgisini görür.
  - Müşteri makineyi servise elden getirirse kaydı servis kendisi açar.
  - Garanti dışı işte ücreti müşteri sitede onaylar; servis de müşteri
    adına işleyebilir.
  - Üye olmayan müşteri durumu talep numarası ve telefonunun son 4
    hanesiyle sorgular.
- **K-135 · İş kaydı, maliyet ve hakediş**
  - İş kaydında yapılanlar, süre, teknisyen ve değişen parçalar tutulur;
    parça patlatılmış şemadan seçilir.
  - Garantili tamirde yetkili servise işçilik ödenir: müşteriye yansıyan
    tutar ve servis hakedişi ayrı tutulur.
  - Analizi yalnızca Zenweld görür: yönetim panelinde, Teknik Servis
    grubunun altında.
- **K-136 · SAP'a sipariş aktarımı kalır** (K-84)
- **K-137 · Bu dosya tutulur ve her değişiklikte güncellenir**
- **K-138 · Çalışma dalındaki iş ana dala da gönderilir** (GitHub'da ve
  yayındaki sitede görünsün)
- **K-140 · Yedek parça listesi, patlatılmış şema, parça değişim kaydı**
  - Bir parça birden çok modelde kullanılabilir; bir modelin birden çok
    şeması olabilir.
  - İş kaydında şemadaki parçanın önizlemesi; tıklayınca maliyet
    listesine eklenir.
  - Değişen her parça için parça, model, seri numarası ve değişim nedeni
    kaydedilir; analizde modele, parçaya ve nedene göre rapor.
- **K-141 · Değişim nedenleri sabit listedir**: panelden eklenmez,
  çıkarılmaz.
- **K-142 · Fatura Kontrol: ret ve yeni fatura**
  - Faturası reddedilen kaydın garantisi geçersizdir.
  - Yeni fatura istenen kaydın sahibi faturayı garanti sorgulamadan, seri
    numarası ve kayıttaki e-postayla yükler (üyelik gerekmez).

Bir aşama bitene kadar o aşamanın değiştireceği eski karar geçerlidir
(ör. 3. aşamaya kadar K-117).

---

## 4. Talep akışı

Talep iki yoldan açılır:

- **Siteden:** müşteri servis talebi formunu doldurur (aşağıdaki 1–4).
- **Serviste:** müşteri makineyi yetkili servise ya da merkez servise
  elden getirir; kaydı servis kendi panelinden açar. Kayıt o servisin
  üstlendiği iş olarak başlar (atama ve üstlenme adımı yoktur), 5.
  adımdan devam eder.

1. Müşteri servis talebi formunda **seri numarasını** yazar. Garanti kaydı
   yoksa faturasını orada ekleyebilir; eklemezse iş garanti dışı yürür.
2. Talep **en yakın servise** kendiliğinden atanır: önce aynı ilçe, sonra
   aynı il, sonra kuş uçuşu en yakın (bugünkü kural,
   [IS-KURALLARI.md › Servis talebi](IS-KURALLARI.md#9-servis-talebi)).
   Merkez servis de bu sıralamada bir servis noktasıdır (K-134).
3. Servise "yeni talebiniz var" e-postası gider; içinde müşterinin kişisel
   bilgisi olmaz.
4. Servis talebi **üstlenir** ya da **reddeder**.
   - Müşterinin iletişim bilgilerini üstlenince görür.
   - Reddederse talep sıradaki servise, o da yoksa merkez servise geçer.
5. Servis makineyi inceler, iş kaydını tutar.
   - **Garantili:** bedelsiz yapılır.
   - **Garanti dışı:** maliyet listesi çıkar, müşteri onaylar, tamir
     onaydan sonra yapılır.
6. Servis işi çözemezse **merkez servise devreder**.
7. İş bitince kayıt **Tamamlandı** olur.

**Durumlar:** Talep alındı · Servise atandı · Servis üstlendi ·
İnceleniyor · Ücret onayı bekleniyor (yalnızca garanti dışı) · İşlemde ·
Tamamlandı · İptal.

**Ücret onayı**

- Müşteri sitede onaylar ya da reddeder (Hesabım ya da durum sorgulama).
- Servis (yetkili ya da merkez) "müşteri telefonla / yüz yüze onayladı"
  diye işleyebilir. Kimin, ne zaman işlediği kaydedilir; müşteriye bilgi
  e-postası gider.

**Müşterinin gördüğü:** durumlar; servis üstlendikten sonra servisin adı,
adresi ve telefonu; garanti dışı işte maliyet listesi.

**Yöneticinin yapabildiği:** bütün kayıtları görür; talebi başka servise
atar; duruma müdahale eder; müşteriye ve servise elle e-posta yazar.

**Kalkacak:** Paneldeki iki hazır e-posta ("Servise talep bildirimi",
"Servise müşteri bilgileri"). Bilgiler servisin ekranında olacak.

---

## 5. Seri numarası, fatura ve garanti

| Kayıt | Nereden gelir | Ne tutar |
|---|---|---|
| **Seri numarası** | SAP satış kayıtları: SAP veritabanındaki görünüm (hazır olana kadar deneme dosyası) | Seri no, ürün kodu, Zenweld'den çıkış tarihi, alıcı (bayi ya da son kullanıcı), SAP belge no |
| **Fatura** | Müşteri yükler (fotoğraf ya da PDF) | Fatura tarihi, fatura no, satıcı VKN |
| **Garanti kaydı** | Müşteri sitede açar | Seri no, fatura, müşteri bilgileri, kontrol durumu |

**Eşleşme**

- Üç kaydı **seri numarası** bağlar.
- Müşteri seri numarasını yazınca model SAP listesinden kendiliğinden
  gelir.
- SAP kaydındaki ürün kodu sitedeki ürünle, alıcı bayiyse VKN'si
  Bayiler'deki bayiyle eşleşir. Site sipariş numarası (varsa) kayıtta
  saklanır; siparişle eşleşmesi 2.4'te yapılacak.
- Ürünü sitede bulunamayan kayıt "eşleşmeyen" kalır (ör. sitede
  satılmayan eski model); ürün siteye eklenince sonraki okumada
  kendiliğinden eşleşir. Her okumada bütün kayıtların eşleşmesi yenilenir.
- Alıcının türü (bayi ya da son kullanıcı) SAP kaydında yazar; online ve
  fiziki satışta aynıdır. Yanlışsa SAP'ta düzeltilir.
- SAP okuması kayıt silmez: bir kez okunan seri numarası kalır. Kayıtlar
  panelden eklenmez, düzenlenmez, silinmez.

Bu kuralların ayrıntısı (2.1'de yapıldı):
[IS-KURALLARI.md › 29](IS-KURALLARI.md#29-makine-seri-numaraları).

**Garanti kaydı** (2.2'de yapıldı; ayrıntı:
[IS-KURALLARI.md › 10](IS-KURALLARI.md#10-garanti))

- Formda ilk alan seri numarasıdır; satış kayıtlarında varsa model oradan
  gelir, sorulmaz.
- Zenweld'in doğrudan sattığı makine (alıcısı son kullanıcı): fatura
  istenmez, satış tarihi SAP'tan; kayıt **Onaylı**.
- Bayiden alınan ya da listede olmayan makine: fatura no, fatura tarihi,
  satıcı VKN ve fatura dosyası (fotoğraf ya da PDF) zorunlu; kayıt
  **Kontrol bekliyor** (karar 2.3'te Fatura Kontrol'de). Listede olmayan
  seri numarasında model elle seçilir.
- 2.2'den önce yapılmış kayıtlar **Eski kayıt** yazar ve geçerli kalır.

**Garanti başlangıcı**

- Kayıt, fatura tarihinden sonraki **30 gün içinde** yapılırsa garanti
  kayıt gününden başlar; +12 ay uzatma istenebilir.
- Kayıt **daha geç** yapılırsa garanti fatura tarihinden sayılır; uzatma
  verilmez.
- Garanti süresi 24 ay; uzatma +12 ay (K-139).
- Örnek: Fatura 01.11.2026, kayıt 20.11.2026 → garanti 20.11.2026'da
  başlar, 20.11.2028'de biter (uzatmayla 20.11.2029).
- Örnek: Fatura 01.05.2024, kayıt 30.11.2026 (arıza çıkınca) → garanti
  01.05.2026'da bitmiş sayılır; tamir ücretlidir.

**Fatura Kontrol (FT Kontrol)** (2.3'te yapıldı; ayrıntı:
[IS-KURALLARI.md › 10](IS-KURALLARI.md#10-garanti))

- Ekranda bir yanda fatura (PDF ya da fotoğraf), diğer yanda müşterinin
  yazdıkları ve SAP'taki satış kaydı durur.
- Sistemin kendiliğinden işaretledikleri:
  - Seri numarası listede yok ya da model uyuşmuyor (SAP'taki kalem
    sitede eşleşmiyorsa ayrı uyarı).
  - Fatura tarihi makinenin Zenweld'den çıkışından önce.
  - Satıcı VKN, makinenin satıldığı bayininki değil (alt satıcı olabilir;
    yalnızca uyarı).
  - Aynı satıcının aynı fatura numarası başka kayıtta kullanılmış.
- Karar: onay, ret ya da yeni fatura isteme. Kararı **merkez servis ve
  yönetici** verir; yetkili servis karar vermez. Ret ve yeni fatura
  isteminde not zorunlu, müşteri görür. Karar sonradan değiştirilebilir.
- Reddedilen kaydın garantisi geçersizdir (K-142).
- Yeni fatura istenen kaydın sahibi faturayı garanti sorgulamadan, seri
  numarası ve kayıttaki e-postayla yükler; kayıt yeniden "Kontrol
  bekliyor" olur, garanti tarihleri yeni fatura tarihine göre yeniden
  hesaplanır (K-142).
- Fatura dosyasını yönetici, müşteri (kendi faturasını), merkez servis ve
  bütün yetkili servisler görür.
- Arıza talebi gelen makine kontrol sırasının başına geçer (3. aşamada,
  servis talebi seri numarasıyla gelince).
- Zenweld'in doğrudan sattığı makinede (site siparişi ya da SAP'ta alıcısı
  son kullanıcı olan satış) fatura yüklemesi istenmez: satış tarihi ve
  alıcı SAP kaydından bilinir, kontrol kendiliğinden onaylıdır. Bayiden ya
  da alt satıcıdan alınan makinede fatura zorunludur.

---

## 6. Yedek parça, şema ve parça değişimi

Sahibinin kararı: K-140, K-141.

**Yedek parça listesi** (4. aşama)

- Her parçanın kodu, adı, fiyatı ve kullanıldığı modellerin listesi
  tutulur.
- Bir parça birden çok modelde kullanılabilir (ör. aynı fan birkaç
  makinede).
- Modeller sitedeki makine ürünleridir.
- Panelde iki yönden bakılır: parçadan kullanıldığı modellere, modelden
  parçalarına.

**Patlatılmış şema** (4. aşama)

- Her model için patlatılmış şema (parçalanmış ürün fotoğrafı)
  yüklenir. Bir modelin birden çok şeması olabilir (ör. gövde, güç kartı,
  tel sürme ünitesi).
- Şemadaki her parçanın şemadaki numarası ve adı vardır.
- Parçanın şema üzerindeki yeri işaretlenir ve yedek parça listesindeki
  parçaya bağlanır; kodu ve fiyatı oradan gelir.

**Şemadan parça seçme** (5. aşama, servis iş kaydı)

- İş kaydında makinenin modelinin şeması açılır.
- Bilgisayarda: fare bir parçanın üzerine gelince önizleme çıkar:
  numarası, adı, kodu, fiyatı. Tıklayınca parça seçilir ve maliyet
  listesine eklenir.
- Telefonda ve tablette: parçaya dokununca aynı önizleme açılır;
  önizlemedeki **Ekle** düğmesiyle maliyet listesine eklenir.
- Şemada bulunamayan parça koduyla da aranıp eklenebilir.

**Parça değişim kaydı** (5. aşama)

- Yetkili servis ve merkez servis maliyet listesini oluştururken
  değiştirilen her parça için şunlar kaydedilir:
  - hangi parça;
  - hangi model ve seri numarası (iş kaydındaki makineden kendiliğinden
    gelir);
  - değişim nedeni: hazır listeden seçilir (zorunlu);
  - açıklama: servis isterse yazar.
- Garantili ve garanti dışı işte aynıdır.

**Değişim nedenleri** (K-141)

- Liste hep aynıdır: panelden neden eklenmez, çıkarılmaz, adı
  değiştirilmez. Liste yalnızca sahibinin kararıyla, kodda değişir.
- İlk liste (sahibinin isteğiyle önerildi; [9](#9-açık-konular)'da
  sahibinin onayını bekliyor):
  - Üretim ya da malzeme hatası
  - Normal aşınma (kullanım ömrü doldu)
  - Aşırı yüklenme ya da aşırı ısınma
  - Şebeke kaynaklı (yüksek ya da düşük gerilim, jeneratör, yıldırım)
  - Hatalı kullanım ya da yanlış bağlantı
  - Darbe, düşme ya da taşıma hasarı
  - Su, nem ya da paslanma
  - Toz ve kir birikmesi (bakım eksikliği)
  - Yetkisiz müdahale
  - Başka bir parçanın arızasından etkilendi
  - Önleyici değişim (arıza yok)
  - Diğer (açıklama zorunlu)
- Her neden sabit bir kodla saklanır: adı sonradan düzeltilse de eski
  kayıtlar ve raporlar bozulmaz.

**Rapor** (7. aşama)

- Parça değişim kayıtlarından: hangi modelde hangi parça, hangi nedenle,
  kaç kez değişti.
- Yalnızca Zenweld görür (yönetim paneli; K-135).

---

## 7. Ekranlar

Sitede ve yönetim panelinde biten ekranın ayrıntısı kendi belgesine
yazılır. Servis panelinin ekranları burada kısaca anlatılır.

**Servis paneli (`/teknik-servis`)**

Bugün olanlar (1. aşama):

- **Giriş** (`/teknik-servis/giris`): Kullanıcı adı, Şifre, Şifremi
  unuttum, Giriş Yap. E-posta alanı ve "Üye Ol" yoktur.
  - Hatalar: "Kullanıcı adı ya da şifre hatalı." (hesap yoksa da şifre
    yanlışsa da), "Hesabınız kapalı. Lütfen Zenweld ile iletişime geçin.",
    "Çok fazla deneme yapıldı. 15 dakika sonra tekrar deneyin."
  - Girişten sonra istenen panel sayfasına, yoksa Genel Bakış'a gidilir.
- **Şifremi unuttum** (`/teknik-servis/sifremi-unuttum`): kullanıcı adı
  yazılır; bağlantı hesabın kayıtlı e-postasına gider. Hesap olsa da
  olmasa da aynı mesaj çıkar.
- **Yeni şifre** (`/teknik-servis/sifre-sifirla?anahtar=…`): e-postadaki
  bağlantıyla açılır; yeni şifre iki kez yazılır.
- **Çerçeve:** solda menü (Genel Bakış, merkez serviste Fatura Kontrol,
  Hesabım, Çıkış), üstte servisin
  adı, hesap türü, ilçe / il ve yetkili kişi. Sitenin üst menüsü ve alt
  bilgisi yoktur. Telefonda menü düğmeyle açılır.
- **Genel Bakış** (`/teknik-servis`): servis noktası, hesap türü, kullanıcı
  adı, e-posta ve teknisyen listesi. Bilgileri Zenweld günceller; servis
  yalnızca görür.
- **Hesabım** (`/teknik-servis/hesap`): şifre değiştirme (mevcut şifre,
  yeni şifre, tekrar).
- **Fatura Kontrol** (`/teknik-servis/fatura-kontrol`; 2.3): yalnızca
  merkez servis hesabında menüde görünür; yönetim panelindeki Fatura
  Kontrol ekranının aynısı
  ([ADMIN-KULLANIM.md › 28](ADMIN-KULLANIM.md#fatura-kontrol-yonetimfatura-kontrol)).
  Yetkili servis adresi açarsa "Fatura Kontrol yalnızca merkez servis
  içindir." yazar. Karar kayıtta "Merkez servis · <yetkili kişi>" olarak
  görünür.

Sonraki aşamalarda eklenecekler:

- Talepler: bana atananlar, üstlendiklerim, bitenler.
- İş kaydı: teknisyen, tespit, yapılan işlemler, süre, parçalar (şemada
  önizleyip tıklayarak ya da kodla), her değişen parçanın değişim nedeni
  ve açıklaması, maliyet listesi, ücret onayı
  ([6](#6-yedek-parça-şema-ve-parça-değişimi)).
- Yedek parça siparişi.

**Müşteri tarafı (site)**

- `/giris`: teknik servis girişine bağlantı (var: "Yetkili servis misiniz?
  Teknik Servis Girişi").
- Servis talebi formu: seri numarası, gerekirse fatura.
- Garanti kaydı: seri numarasından model, bayiden alınan makinede fatura,
  30 gün kuralı (var:
  [WEBSITE-KULLANIM.md › 17](WEBSITE-KULLANIM.md#17-garanti)).
- Hesabım › Garantilerim: **Faturayı aç**, geç kayıtta garanti
  başlangıcı, fatura kontrol durumu ve Zenweld'in notu (var).
- Garanti sorgulama: fatura kontrol durumu; ret ve yeni fatura isteminde
  Zenweld'in notu; yeni fatura istendiyse yükleme formu (var).
- Hesabım › Servis Taleplerim: yeni durumlar, servis bilgisi, ücret onayı.
- Hesabım › Siparişlerim: makinenin seri numarası, tek tıkla garanti
  kaydı.
- Üye olmayan için durum sorgulama (`/servis-talebi`).

**Yönetim paneli › Teknik Servis**

- Servis Talepleri (var; menüde bu gruba taşındı:
  [ADMIN-KULLANIM.md › 16](ADMIN-KULLANIM.md#16-servis-talepleri)). 3.
  aşamada Servis Kayıtları'na dönüşür.
- Servis Hesapları ve teknisyen isimleri (var:
  [ADMIN-KULLANIM.md › 28](ADMIN-KULLANIM.md#28-teknik-servis)).
- Seri Numaraları: **yalnızca demo modunda**, salt okunur liste (arama,
  süzgeç). Canlıda ekran yoktur; seri numaraları arka planda kullanılır
  (sahibinin kararı, K-132;
  [ADMIN-KULLANIM.md › 28](ADMIN-KULLANIM.md#seri-numaraları-yonetimseri-numaralari-yalnızca-demo-modu)).
  Bayiler ekranına VKN alanı eklendi.
- Garantiler (Talepler grubunda; var): kontrol durumu (Onaylı, Kontrol
  bekliyor, Eski kayıt), dayanak, fatura no ve tarihi, **Faturayı aç**
  ([ADMIN-KULLANIM.md › 17](ADMIN-KULLANIM.md#17-garantiler)).
- Fatura Kontrol (var; 2.3): liste, fatura, müşterinin yazdıkları, SAP
  satış kaydı, uyarılar, karar.
- Yedek Parçalar: kod, ad, fiyat, kullanıldığı modeller; parçadan
  modellerine ve modelden parçalarına bakma.
- Şemalar: modele birden çok patlatılmış şema; şemadaki parçaların
  numarası, adı ve yeri.
- Fiyat Listeleri (işçilik, kurulum, yol ücreti).
- Parça Siparişleri.
- Analiz (parça değişim raporu dahil: model, parça, neden, kaç kez).

---

## 8. Aşamalar ve yapılacaklar

`[ ]` yapılacak, `[x]` bitti. Her aşama iki modda (demo ve veritabanı)
çalışır; testleri ve belgeleri aynı commit'te yazılır. Bir aşama bitince
sahibine gösterilir, onayıyla sonrakine geçilir.

### 1. Giriş ve çerçeve

Bitti; sahibi onayladı.

- [x] Servis hesabı: kullanıcı adı, şifre, e-posta; tür (yetkili servis ya
      da merkez servis); yetkili serviste Bayiler'deki kayda bağlı.
- [x] `/teknik-servis/giris`: kullanıcı adı, şifre, Şifremi unuttum, Giriş
      yap.
- [x] Şifre sıfırlama: link hesabın e-postasına gider (veritabanı modunda;
      e-posta servisi kurulunca gerçekten gider).
- [x] Ana siteden ve panelden ayrı oturum (12 saat); yanlış şifre sınırı.
- [x] Servis panelinin çerçevesi (yeni tasarım): Genel Bakış ve Hesabım
      (şifre değiştirme).
- [x] `/giris` sayfasında bağlantı.
- [x] Panel › Teknik Servis › Servis Hesapları: hesap açma, askıya alma,
      silme, şifre verme, teknisyen isimleri.
- [x] Modül arama motorlarına kapalı.
- [x] Örnek hesaplar: bir merkez servis, iki yetkili servis (giriş
      bilgileri [README](../README.md) › Demo Hesaplar).
- [x] Panel menüsünde Servis Talepleri, Teknik Servis grubuna taşındı.

Bu aşamada sahibine sorulmadan seçilenler (sahibine bildirildi; itiraz
gelmedi, istenirse değişir). Oturum süresini (12 saat) sahibi onayladı
(K-131).

- Servis kendi şifresini panelinden değiştirebilir.
- Teknisyen isimlerini yalnızca yönetici düzenler; servis listeyi görür.
- Bir servise birden çok hesap açılabilir.
- Bayi silinince teknik servis hesabı ve teknisyenleri de silinir; bayi
  "Yetkili Servis" türünden çıkınca hesabı giremez.

### 2. Seri numarası, fatura ve garanti

Dört adımda yapılır; her adım bitince sahibine gösterilir.

**2.1 Seri numarası kaydı** — bitti.

- [x] SAP satış kayıtlarından seri numarası okuma (SAP görünümü hazır
      olana kadar deneme dosyası). Veritabanı modunda zamanlanmış iş ve
      `npm run sap:seri`.
- [x] Panelden dosya yükleme kaldırıldı (sahibinin kararı: kayıtlar
      yalnızca SAP'tan gelir).
- [x] Seri numaraları arka plan verisi (sahibinin kararı): canlıda panelde
      ekran yok; demoda Teknik Servis › Seri Numaraları salt okunur liste
      (arama, süzgeç). Elle ekleme, düzenleme, silme ve "Eşleşmeleri
      yenile" kaldırıldı; eşleşme her SAP okumasında kendiliğinden
      yenilenir.
- [x] Bayilerde VKN alanı (SAP'taki alıcının bayiyle eşleşmesi için).
- [x] Alıcının türü SAP'tan gelir; "Belirsiz" türü ve elle tür belirleme
      kaldırıldı (sahibinin kararı: SAP'ta alıcının bayi mi son kullanıcı
      mı olduğu kayıtlıdır).
- [x] Örnek veri: 65 seri numarası (örnek garanti kayıtlarının makineleri
      dahil; 1'i eşleşmeyen); bayilerde temsili VKN.

Bu adımda sahibine sorulmadan seçilenler (sahibine bildirildi; istenirse
değişir):

- Deneme dosyasının biçimi: `seri;kod;ad;tarih;belge;alici;vkn;siparis;tur`
  (seri, kod ve tür zorunlu). SAP görünümünün gerçek kolonları gelince
  okuyan parça ona göre yazılır.
- Bozuk bir satır varsa okumanın tamamı reddedilir (yarım okuma olmaz).
- Okuma kayıt silmez.
- Alıcı türü yazmayan satır varsa okumanın tamamı reddedilir.
- Zamanlanmış okuma saatte bir (SAP ekibiyle kesinleşir).

**2.2 Garanti kaydı**

- [x] Seri numarasından model; listede olmayan seri numarasında model
      elle seçilir, kayıt "kontrol bekliyor".
- [x] Fatura (dosya, tarih, numara, satıcı VKN); Zenweld'in doğrudan
      sattığı makinede fatura istenmez, kayıt onaylı.
- [x] Yeni garanti başlangıcı kuralı (30 gün; geç kayıtta uzatma yok).
- [x] Faturayı görenler: yönetici (Panel › Garantiler), müşteri (Hesabım ›
      Garantilerim), merkez ve yetkili servisler (veritabanı modunda
      yetkili uç; servis panelindeki ekranı 2.3 ve 3. aşamada).
- [x] 2.2'den önceki kayıtlar "Eski kayıt", geçerli kalır.

Bu adımda sahibine sorulmadan seçilenler (sahibine bildirildi; istenirse
değişir):

- Fatura dosyası: JPG, PNG, WebP ya da PDF; en fazla 10 MB (demo modunda
  2 MB, tarayıcıda saklandığı için). Fotoğraf yüklenmeden küçültülür.
- Fatura tarihi bugünden sonra olamaz; fatura numarası en çok 40
  karakter.
- Aynı fatura numarasının başka kayıtta kullanılması kayıtta
  engellenmez; 2.3'te Fatura Kontrol'de uyarı olarak çıkar.
- Zenweld'e giden "Yeni garanti kaydı" e-postasına fatura eklenmez;
  panelden açılır.
- Garanti kaydı silinince fatura dosyası depoda kalır (silinen belgeler
  gibi; temizlik sonraya).

**2.3 Fatura Kontrol**

- [x] Fatura Kontrol ekranı: yönetim panelinde (Teknik Servis › Fatura
      Kontrol) ve teknik servis panelinde yalnızca merkez serviste.
      Fatura, müşterinin yazdıkları ve SAP satış kaydı yan yana;
      sistemin uyarıları; karar onay, ret ya da yeni fatura isteme.
- [x] Garanti sorgulamada ve Hesabım › Garantilerim'de kontrol durumu ve
      Zenweld'in notu; reddedilen kaydın garantisi geçersiz (K-142).
- [x] Yeni fatura: müşteri garanti sorgulamadan seri numarası ve kayıttaki
      e-postayla yükler (K-142).

Bu adımda sahibine sorulmadan seçilenler (sahibine bildirildi; istenirse
değişir):

- Liste varsayılan olarak "Kontrol bekleyenler"i en eski kayıttan başlayarak
  gösterir; süzgeçler: Yeni fatura beklenenler, Reddedilenler,
  Onaylananlar, Tümü.
- "Aynı fatura" yalnızca aynı satıcı VKN'si ve aynı numarayla sayılır
  (farklı firmaların numaraları çakışabilir).
- Onayda not isteğe bağlı; aynı karar aynı notla yeniden verilirse kayıt
  değişmez.
- Yeni fatura yüklenince garanti başlangıcı ve bitişi yeni fatura
  tarihine göre yeniden hesaplanır (30 gün kuralı, kayıt günü aynı);
  eski fatura dosyası depoda kalır.
- Müşteriye kararla ilgili e-posta gitmez (e-posta servisi kurulunca
  eklenecek; aşağıda yapılacak).
- Fatura ekranda çerçeve içinde açılır; bunun için sitenin güvenlik
  başlığında iki izin açıldı: demo modunda tarayıcının oluşturduğu dosya
  (`blob:`), veritabanı modunda fatura ucunun yalnızca aynı sitenin
  çerçevesinde açılması ([SUNUCU.md](SUNUCU.md)).
- [ ] Müşteriye karar e-postası (ret, yeni fatura isteme; e-posta servisi
      kurulunca).

**2.4 Site siparişinde seri numarası**

- [ ] Panelde sipariş detayında seri numarası; SAP kaydındaki site sipariş
      numarasıyla kendiliğinden eşleşme.
- [ ] Hesabım › Siparişlerim'de seri numarası ve tek tıkla garanti kaydı.

### 3. Talep akışı

- [ ] Servis talebi formunda seri numarası; garanti kaydı yoksa fatura
      ekleme.
- [ ] En yakın servise otomatik atama.
- [ ] Servis panelinde talep listesi; üstlen ya da reddet.
- [ ] Servisin kendisine elden getirilen makine için kaydı kendisinin
      açması (yetkili servis ve merkez servis).
- [ ] Yeni durumlar; her değişikliğin kim tarafından, ne zaman yapıldığı.
- [ ] Merkez servise devir.
- [ ] Panel › Servis Kayıtları: yeniden atama, duruma müdahale.
- [ ] Servise "yeni talebiniz var" e-postası; paneldeki iki hazır
      e-postanın kaldırılması.
- [ ] Hesabım › Servis Taleplerim: yeni durumlar, servis bilgisi.
- [ ] Üye olmayan için durum sorgulama (talep no ve telefonun son 4
      hanesi; yanlış deneme sınırı).

### 4. Fiyat listeleri ve patlatılmış şemalar

- [ ] Yedek parça listesi: kod, ad, fiyat ve kullanıldığı modeller (bir
      parça birden çok modelde); dosyayla yükleme.
- [ ] Panelde parçadan kullanıldığı modellere, modelden parçalarına
      bakma.
- [ ] Patlatılmış şema: modele birden çok şema (parçalanmış ürün
      fotoğrafı) yükleme; şemadaki her parçanın numarası, adı ve şema
      üzerindeki yeri; parçayı yedek parça listesine bağlama.
- [ ] İşçilik fiyat listesi (makine modeline göre): müşteri fiyatı ve
      servis hakedişi.
- [ ] Kurulum fiyat listesi (makine modeline göre) ve yol ücreti.

### 5. İş kaydı ve ücret onayı

- [ ] İş kaydı sayfası: teknisyen, tespit, yapılan işlemler.
- [ ] Süre: adımların süresi kendiliğinden; işçilik süresini teknisyen
      girer.
- [ ] Parça seçimi: şemada fare üzerine gelince (telefonda ve tablette
      dokununca) önizleme: numara, ad, kod, fiyat; tıklayınca (dokunmatikte
      **Ekle**) maliyet listesine ekleme; ya da kodla.
- [ ] Parça değişim kaydı: parça, model, seri numarası, değişim nedeni
      (sabit listeden, zorunlu) ve açıklama.
- [ ] Değişim nedenlerinin sabit listesi (panelden değiştirilmez;
      K-141).
- [ ] Nedene göre garanti: garantiyi bozan nedenler ve garanti kapsamına
      girmeyen nedenler (listeleri sahibi verecek; [9](#9-açık-konular)).
- [ ] Maliyet listesi: parça, işçilik, kurulum, yol; müşteriye yansıyan
      ve servis hakedişi.
- [ ] Ücret onayı: müşteri sitede; servis müşteri adına.
- [ ] Müşteriye bilgi e-postaları (ücret onayı, tamamlandı).

### 6. Yedek parça siparişi

- [ ] Servisin Zenweld'den parça istemesi.
- [ ] Panel › Parça Siparişleri.

### 7. Analiz

- [ ] Model, parça, yetkili servis ve teknisyen bazlı raporlar.
- [ ] Parça değişim raporu: hangi modelde hangi parça, hangi nedenle, kaç
      kez değişti.
- [ ] Süreler (üstlenme, tamir) ve hakediş.

---

## 9. Açık konular

**Sahibinden**

- [ ] Öneri: SAP seri numarası okuması üst üste başarısız olursa (ör. SAP
      görünümüne ulaşılamıyor) panelin ana sayfasında uyarı çıksın mı?
      Canlıda Seri Numaraları ekranı olmadığı için bugün yalnızca sunucu
      kaydında görünür.
- [ ] Önerilen ekler (istenenler seçilecek): makine geçmişi (seri
      numarasının önceki servis kayıtları), arıza türü listesi, fotoğraf
      ekleme, yazdırılabilir servis formu, gecikme uyarısı, memnuniyet
      puanı.
- [ ] İşçilik fiyatı nasıl tutulacak (işlem başına mı, saatlik mi)? Yol
      ücreti nasıl hesaplanacak (km, bölge, sabit)? (4. aşamadan önce)
- [ ] Yedek parça listesi, fiyatları, parçaların hangi modellerde
      kullanıldığı ve patlatılmış şemalar nereden gelecek (SAP, Excel,
      PDF)? (4. aşamadan önce)
- [ ] Değişim nedenlerinin ilk listesi
      ([6](#6-yedek-parça-şema-ve-parça-değişimi)): eklenecek,
      çıkarılacak ya da adı değişecek neden var mı? (5. aşamadan önce)
- [ ] Sahibi verecek (5. aşamadan önce): değişim nedenlerinden hangileri
      **garantiyi bozar** ve hangileri **garanti kapsamına girmez**.
      Garanti Koşulları metni de buna göre gözden geçirilir.
- [ ] Garanti Koşulları metni (`/garanti/kosullar`; panelden
      düzenlenir) "garanti fatura tarihinden itibaren başlar" diyor; 2.2'deki
      kural farklı: fatura tarihinden sonraki 30 gün içindeki kayıtta garanti
      kayıt gününden başlar (K-133). Metin sahibi ve hukuk danışmanıyla
      güncellenecek.
- [ ] Raporda "kaç kez": aynı işte aynı parçadan birden çok adet değişirse
      (ör. 2 kondansatör) adet mi sayılsın, iş mi? (7. aşamadan önce)
- [ ] Parça siparişinde ödeme ve teslimat nasıl olacak? (6. aşamadan önce)
- [x] Merkez servis yakınlık sıralamasına bir servis noktası olarak
      girer (sahibinin kararı, K-134).
- [ ] Merkez servisin adresi, ilçesi ve konumu (yakınlık sıralaması için;
      3. aşamadan önce).
- [ ] Canlıya çıkmadan: yetkili servislerin ve merkez servisin gerçek
      hesapları, e-posta adresleri ve teknisyen isimleri panelden girilir
      (Teknik Servis › Servis Hesapları).
- [ ] Canlıya çıkmadan: bayilerin gerçek VKN'leri Panel › Bayiler'e
      girilir (SAP'taki alıcı bayiyle bu numarayla eşleşir; örnek
      veridekiler temsilidir).
- [x] Garanti süresi: 24 ay + online kayıtta 12 ay uzatma (sahibinin
      kararı, K-139; ürün verisi, SSS ve örnekler değişti).
- [x] Seri numarası kaydında alıcının adı, VKN'si ve bayi bağlantısı
      tutulur (sahibinin kararı, K-132): Fatura Kontrol'deki "faturayı
      kesen firma, makinenin satıldığı bayi mi?" uyarısı bunlarla yapılır.
      2.1'den beri tutuluyor; ek iş gerekmedi.

**SAP danışmanından** (liste:
[YAPILACAKLAR.md](YAPILACAKLAR.md#3-şirketten-öğrenilecekler-kişiye-göre)
› SAP danışmanı › Seri numaraları)

- [ ] Seri numarası SAP'ta hangi belgede seçiliyor; "seri numaralı
      satışlar" görünümü hazırlanabilir mi?
- [ ] Online siparişte site sipariş numarası SAP belgesine yazılıyor mu?
- [ ] Görünümde alıcının türü hangi kolonda, hangi değerlerle gelecek
      (SAP'ta kayıtlı; sahibi doğruladı)? Site "bayi" ve "son kullanıcı"
      değerlerini bekler.

**Hukuk danışmanından**

- [ ] Fatura görselinin ve servis kayıtlarının KVKK metinlerine işlenmesi
      ve saklama süresi.

---

## 10. Bilinen sınırlar

- **Demo modu:** Veriler tarayıcıda durur. Servis başka bilgisayardan
  girince müşterinin açtığı talebi göremez; gerçek akış yalnızca
  veritabanı modunda çalışır
  ([README](../README.md) › Demo ve veritabanı modu).
  - Panelde açılan servis hesabı yalnızca o tarayıcıda giriş yapabilir.
  - Yanlış şifre sınırı, 12 saatlik oturum süresi ve şifre sıfırlama
    e-postası yalnızca veritabanı modunda vardır; demo modunda giriş
    gerçek güvenlik sağlamaz.
- **E-posta:** E-posta servisi kurulmadığı için hiçbir e-posta gitmiyor
  ([SUNUCU.md](SUNUCU.md) › 9); servise bildirim ve şifre sıfırlama da buna
  bağlıdır.
- **SAP:** Bağlı değil; seri numaraları SAP görünümü hazır olana kadar
  okuma işinin okuduğu deneme dosyasından gelir.
  - Seri numaralarını bugün garanti kaydı (model, doğrudan satış) ve
    Fatura Kontrol (SAP satış kaydı, uyarılar) kullanır;
    servis talebi 3. aşamada kullanmaya başlar.
  - **Yalnızca bir modda görünen ekran (K-110):** Seri Numaraları listesi
    yalnızca demo modunda (yayındaki site) var, salt okunurdur; canlıda
    (veritabanı modu) yoktur. Zamanlanmış SAP okuması yalnızca veritabanı
    modunda çalışır.
  - SAP okuması başarısız olursa bugün panelde uyarı çıkmaz; sonuç
    `sap_sync_runs`'ta kalır ([9](#9-açık-konular)'da öneri).
- **Garanti faturası:** Demo modunda fatura kaydın içinde, tarayıcıda
  durur (en fazla 2 MB); yalnızca o tarayıcıda açılır. Veritabanı modunda
  sunucunun dosya deposuna yazılır; depo (`DOSYA_KLASORU`) ayarlı değilse
  faturalı garanti kaydı alınmaz.
  - Merkez servis faturayı Fatura Kontrol'de görür. Yetkili servislerin
    faturayı göreceği ekran 3. aşamada (servis talebi) gelir; yetki
    veritabanı modunda bugün de vardır.
  - Demo modunda Fatura Kontrol kararı ve yeni fatura yalnızca o
    tarayıcıda görünür (müşterinin sorgulaması da aynı tarayıcıda
    yapılmalı); veritabanı modunda her yerde görünür.
- **Yeni fatura yükleme:** Garanti sorgulamadan, seri numarası ve kayıttaki
  e-postayla yapılır (K-142). Canlıdan önce bu uç da istek sınırına
  alınmalı ([SUNUCU.md](SUNUCU.md) › 9).
- **Alt satıcı zinciri:** Bayiden alt satıcıya geçiş SAP'ta yoktur; son
  halka müşterinin faturasından (satıcı VKN) anlaşılır.

---

## 11. İlgili belgeler

Modülün bir parçası bitince ayrıntısı şu belgelere yazılır:

| Konu | Belge |
|---|---|
| Sitede değişen sayfalar (giriş, servis talebi, garanti, Hesabım) | [WEBSITE-KULLANIM.md](WEBSITE-KULLANIM.md) |
| Paneldeki Teknik Servis ekranları | [ADMIN-KULLANIM.md](ADMIN-KULLANIM.md) |
| Kurallar (hesap ve oturum [28](IS-KURALLARI.md#28-teknik-servis-hesapları)'de, seri numaraları [29](IS-KURALLARI.md#29-makine-seri-numaraları)'da; garanti başlangıcı, atama, durumlar, onay sonraki aşamalarda) | [IS-KURALLARI.md](IS-KURALLARI.md) |
| Tablolar ve alanlar | [VERITABANI.md](VERITABANI.md) |
| SAP'tan seri numarası okuma ([11](SUNUCU.md#sap-seri-numarası-okuma)), ortam değişkenleri | [SUNUCU.md](SUNUCU.md) |
| Kararlar ve nedenleri | [KARARLAR.md](KARARLAR.md) K-131–K-138 |
| Nasıl denenir | [KABUL-KONTROL-LISTESI.md](KABUL-KONTROL-LISTESI.md) |
| Şirketten öğrenilecekler | [YAPILACAKLAR.md](YAPILACAKLAR.md) |
| Servis panelinin ekranları | Bu dosya › [7](#7-ekranlar) (ayrıntı aşama bittikçe eklenir) |
