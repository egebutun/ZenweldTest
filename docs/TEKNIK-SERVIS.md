# Teknik Servis Modülü — Özet, Durumlar ve Yapılacaklar

Yetkili servislerin ve merkez servisin kullanacağı teknik servis modülünün
özeti: ne kurulacak, hangi kararlar verildi, hangi aşamadayız, ne kaldı.

- Bu dosya modülle ilgili **her değişiklikte** güncellenir: biten iş
  işaretlenir; yeni iş, karar ve açık konu eklenir
  ([CLAUDE.md](../CLAUDE.md) › Belgeleri güncel tutma; KARARLAR K-137,
  K-177).
- Maddeler kısadır. Biten bir özelliğin nasıl çalıştığı ilgili belgeye
  yazılır; hangisine yazıldığı [12](#12-i̇lgili-belgeler)'de.
- Kararların nedeni: [KARARLAR.md](KARARLAR.md) K-131–K-159, K-166, K-167, K-169, K-171, K-190.
- Bütün durumlar (garanti kaydı, servis talebi, servis paneli; kodla aynı,
  güncel): [11. Durumlar](#11-durumlar). Teknik servisle ilgili her şey
  bu tek dosyadadır.

**Durum** (aşamaların ayrıntısı: [8](#8-aşamalar-ve-yapılacaklar)):

| Aşama | Durum |
|---|---|
| 1. Giriş ve çerçeve | Bitti, sahibi onayladı. |
| 2. Seri numarası, fatura ve garanti | 2.1 seri numarası kaydı, 2.2 garanti kaydı, 2.3 Fatura Kontrol bitti; 2.4'ten (siparişte seri numarası) vazgeçildi (K-144). 2.3 sahibinin onayını bekliyor. |
| 3. Talep akışı | Bitti (atama, üstlen / reddet, durum, merkeze devir, elden kayıt, müşteride durum, durum sorgulama); sahibinin onayını bekliyor. |
| 4. Fiyat listeleri ve patlak şemalar | Bitti, sembolik örnekle (K-147, K-148, K-150, K-151; örnek şema tek makinede, sahibi onayladı, K-176); her modelin patlak şemaları, şemalardaki parçaların adları ve fiyatları sahibinden gelecek; sahibinin onayını bekliyor. |
| 5. İş kaydı ve ücret onayı | 5.1 iş kaydı ve tutarlar, 5.2 ücret onayı, 5.3'ün e-postaları bitti (K-153–K-155); Google Maps km'si sunucu gelince. Sahibinin onayını bekliyor. |
| 6. Parça siparişi | Sırada en son (sahibinin isteğiyle sıra değişti). |
| 7. Analiz | Bitti (panel ana sayfasında Teknik Servis sekmesi; K-156, K-157); sahibinin onayını bekliyor. |

Aşamalar dışında eklenenler: siparişteki e-posta kontrolü (K-152), aynı
makine için açık talep varken yeni talep açılmaması (K-159), garantide +1
yılın yalnızca Force serisine verilmesi ve Fatura Kontrol'deki "Satıcı"
satırı (K-166), maliyet listesi boş işin ücretsiz tamamlanması (K-167),
satıştan kalkan makinelerin garanti ve servis formlarında seçilmesi (K-169),
müşteriye giden onay e-postasında formdan yazılan metnin olmaması ve aynı
adrese saatte en çok 3 onay (K-171).
Kod incelemesi düzeltmeleri (6.1–6.8): müşteri bilgisi, garanti faturası
ve servisin müşteriye görünmesi duruma değil üstlenmeye bağlı (K-133,
K-134); merkez servis hesabı yokken devir yok; üstlenilmiş talepte
yönetici yalnızca Tamamlandı, İptal ya da başka servise atama yapar,
karar verilmemiş liste "geri çekildi" olur (K-134); servis formundan
açılan garanti kaydının bildirimi; yayından kalkan bayinin süren işinde
adı görünür; merkez adresi ilk açılan hesaptan; demo modunda atama
e-postası yazışmalarda.
Ek notlar (5. grup): servisin elden kaydı işlem kaydına (kim, hangi IP)
yazılır; müşteri adına karar, nasıl bildirildiği seçilmeden işlenemez;
servis noktası kuralı tek yerde (`accountPoint`); talep koduyla arama tek
yardımcıda (`normalizeRequestCode`). Seri ve talep numarasında boşluk ve
İ/I önemsiz (K-178). 13–15 kararınızı bekliyor.
Garanti süresi 24 ay (K-139).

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
11. [Durumlar](#11-durumlar)
12. [İlgili belgeler](#12-i̇lgili-belgeler)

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
    Servis** grubu; Servis Kayıtları (eski Servis Talepleri) ekranı da bu
    gruptadır.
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
  - Site SAP'a seri numarası yazmaz. SAP kaydında site sipariş numarası
    varsa saklanır; siparişte gösterilmez (K-144).
- **K-133 · Garanti: fatura zorunlu, Fatura Kontrol, 30 gün**
  - Garanti süresi **24 ay**; online kayıtta istenirse +12 ay uzatma
    (toplam 36 ay; K-139). **Değişti → K-166:** uzatma istenmez; +12 ay
    yalnızca Force serisine, kendiliğinden (aşağıda K-166).
  - Garanti kaydında fatura zorunludur.
  - Kayıt fatura tarihinden sonraki 30 gün içinde yapılırsa garanti kayıt
    gününden başlar. Daha geç yapılırsa fatura tarihinden sayılır.
- **K-166 · +1 yıl yalnızca Force serisine**
  - Garanti kaydındaki "12 ay ücretsiz garanti uzatması istiyorum" kutusu
    kalktı; müşteri seçmez.
  - +12 ay kendiliğinden: makine Force serisi ve faturadaki satıcı VKN
    bir Force bayisinin (Panel › Bayiler'de Force Bayi işaretli) ya da
    Zenweld'in doğrudan satışı (SAP satış kaydında alıcı son kullanıcı:
    sitemizden, merkezden ya da mağazadan satış); kayıt 30 gün içinde.
  - Fatura Kontrol'de (yönetim ve merkez servis) "Satıcı: Force bayisi:
    <ad>" ya da "Force bayisi değil" satırı.
  - Faturalı servis talebinde ve Fatura Kontrol'ün yeni faturasında aynı
    kural; panelde "+12 ay" (K-40) elle de verilebilir.
  - Zenweld'in doğrudan sattığı makinede (site siparişi ya da SAP'ta
    alıcısı son kullanıcı olan satış) fatura yüklemesi istenmez; satış
    tarihi SAP kaydından bilinir.
  - Fatura dosyasını yönetici, müşteri (kendi faturasını), merkez servis
    ve yalnızca üstlendiği talepte yetkili servis görür.
- **K-134 · Talep akışı** (K-117'nin yerine)
  - Talep en yakın yetkili servise kendiliğinden atanır; her servis her
    makineye bakar.
  - Merkez servis de yakınlık sıralamasına bir servis noktası olarak
    girer; merkeze en yakın müşterinin talebi doğrudan merkeze atanır.
  - Servis talebi üstlenir ya da reddeder. Yönetici talebi çalışma
    durumuna (Servis üstlendi, İnceleniyor, İşlemde) alırsa servis adına
    üstlenme sayılır; üstlenilmemiş talebi kapatırsa sayılmaz. Servisin
    müşteri bilgisini ve faturayı, müşterinin servisi görmesi buna bağlı.
  - Talep üstlenildikten sonra yönetici işin akışına karışmaz: yalnızca
    Tamamlandı ya da İptal yapar; servis işi bırakmak isterse talebi başka
    servise atar.
  - Müşteri ara durumları ve servisin bilgisini görür.
  - Müşteri makineyi servise elden getirirse kaydı servis kendisi açar.
  - Garanti dışı işte ücreti müşteri sitede onaylar; servis de müşteri
    adına işleyebilir.
  - Üye olmayan müşteri durumu talep numarası ve telefonunun son 4
    hanesiyle sorgular.
- **K-190 · Durum sorgusu ve ücret onayı bugünkü gibi:** üye olmayan
  müşteri ücret listesini de talep numarası ve son 4 haneyle onaylar ya da
  reddeder; e-postaya tek kullanımlık bağlantı gönderilmez.
- **K-135 · İş kaydı, maliyet ve hakediş**
  - İş kaydında yapılanlar, süre, teknisyen ve değişen parçalar tutulur;
    parça patlatılmış şemadan seçilir.
  - Garantili tamirde yetkili servise işçilik ödenir: müşteriye yansıyan
    tutar ve servis hakedişi ayrı tutulur.
  - Analizi yalnızca Zenweld görür: yönetim panelinde, Teknik Servis
    grubunun altında.
  - **Ek → K-149:** garantili işte kullanılan parça yerine konmaz;
    bedeli servisin hakedişine eklenir.
- **K-136 · SAP'a sipariş aktarımı kalır** (K-84)
- **K-137 · Bu dosya tutulur ve her değişiklikte güncellenir**
- **K-138 · Ana dala hiçbir başka dal birleştirilmez** (başka dala yazan
  oturumun işi kendi dalında kalır)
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
- **K-143 · Talep akışının ayrıntıları**
  - Merkez servis İstanbul'da (İkitelli OSB, Başakşehir); adresi ve
    konumu panelden değişir.
  - Garanti kaydı olmayan makinede talepteki fatura garanti kaydını da
    açar; açık talebi olan makinenin fatura kontrolü listede önce.
  - 24 saat yanıtsız talep panelde uyarı olur; kendiliğinden başka
    servise geçmez.
- **K-147 · Sembolik yedek parça ve şema; gerçek liste Excel'le**
  - Şimdilik her makinede aynı "Dijital panel" (YP-0001, 1.000 ₺, KDV
    dahil); sembolik patlak şema ("1") örnek veride yalnızca ForceMIG
    200'de (K-176).
  - Gerçek liste, fiyatlar, modeller ve şemalar sahibinin Excel
    dosyasıyla panelden yüklenir; yüklenince hemen veritabanına yazılır
    (parça koduyla eşleşir).
- **K-148 · Değişim nedenleri onaylandı**; garantiye etkisi şimdilik
  örnek (sahibi verecek); ücreti reddedilen, değişmeyen parça raporda
  sayılmaz.
- **K-149 · Servisin parça stoğu tutulmaz**; garantili işte kullanılan
  parça yerine konmaz, bedeli hakedişe eklenir.
- **K-150 · Km Google Maps ile; fiyat listeleri panelde** (TL, KDV dahil;
  örnek değerler canlıya yüklenmez).
- **K-155 · Servis e-postaları info@zenweld.com'dan** (Panel › E-posta ›
  Adresler › Servis boş; ileride değişirse panelden yazılır).
- **K-156 · Parça raporunda aynı işte aynı parça bir kez sayılır** (kaç
  kez = iş sayısı).
- **K-157 · Panel ana sayfası iki sekme** (Ana site, Teknik Servis);
  dönem: Gün, Hafta, Ay, Yıl (son 1).
- **K-158 · SAP satış kaydında site sipariş numarası (BT'den şart):**
  siteden verilen siparişin numarası satış belgesinde tutulur, seri
  numarasının seçildiği belgeye taşınır ve ürün–seri numarası görünümünde
  kolon olarak gelir. K-152'deki e-posta kontrolü buna bağlıdır.
- **K-159 · Aynı makine için tek açık talep:** makinenin tamamlanmamış ve
  iptal edilmemiş talebi varken yeni talep açılmaz (site formu ve servisin
  elden kaydı); yönetici de kapanmış talebi yeniden açamaz. Talep kapanınca
  açılır.
- **K-154 · Garanti dışı iş onaysız tamamlanmaz:** son liste onaylanmış
  ve onaydan sonra değişmemiş olmalı; listesi olan işte garanti kararı
  verilmiş olmalı. Yönetici panelden yine müdahale edebilir.
  **Değişti → K-167:** liste boşsa onaysız tamamlanır.
- **K-167 · Maliyet listesi boş iş ücretsiz tamamlanır:** garanti kararı
  ne olursa olsun ("Garanti dışı" seçili de olsa) onay istenmez, ücret
  alınmaz (ör. ücret çıkmadı ya da makinede arıza çıkmadı). "Tamamlandı"
  yine yalnızca talep üstlenildikten sonra.
- **K-169 · Satıştan kalkan makineler formlarda:** panelde ürünün
  "Satıştan kalktı" işareti; garanti kaydı, servis talebi ve elden kayıtta
  model listesinde yayındakilerle birlikte bu eski makineler de çıkar,
  hiç yayınlanmamış taslak çıkmaz.
- **K-171 · Onay e-postasında formdan yazılan metin yok:** müşteriye
  giden "Servis talebiniz alındı" e-postasında talep no, makine ve talep
  konusu vardır; ad, şikayet ve ilçe yoktur. Aynı adrese saatte en çok 3
  onay e-postası gider; fazlasında talep yine açılır.
- **K-153 · İş kaydı ve ücret onayı**
  - Garanti kararı işin tamamı için, servis seçer; "Garantili" yalnızca
    garantisi geçerli makinede ve bütün parça nedenleri garanti
    kapsamındaysa. Garantili işte bütün tutarı Zenweld, garanti dışında
    müşteri öder.
  - Müşteri ücreti reddederse talep "İnceleniyor"a döner; servis listeyi
    değiştirir ya da işi onarmadan kapatır (İptal, nedeni kendiliğinden
    yazılır). Tespit ücreti alınmaz.
  - Google Maps anahtarı gelene kadar km'yi servis yazar.
- **K-152 · Sitede satılan makinede garanti kaydı siparişteki e-postayla:**
  e-posta siparişteki e-postayla aynı değilse kayıt alınmaz (garanti
  formu ve servis talebi formu; talep de gönderilmez). Fiziki satışta
  karşılaştırılmaz.
- **K-151 · Patlak şema yükleme:** görsel panelden dosyayla (JPG, PNG,
  WebP; PDF önce görsele çevrilir); numaralar ve parça kodları Excel'le
  (Model, Şema Adı, Numara, Parça Kodu) ya da panelde; numaranın yeri
  panelde görsele tıklanarak işaretlenir.
- **K-144 · Siparişte seri numarası gösterilmez:** 2.4'ten vazgeçildi;
  sitede makine alan müşteri de garanti kaydını seri numarasını yazarak
  yapar.
- **K-145 · Bayilerin e-posta alanı silindi** (servis e-postaları servis
  hesaplarının adresine gider).
- **K-146 · Ücretler**
  - İşçilik şimdilik **işlem başına**; ileride model ve işleme göre
    değişebilir (sorulacak, ona göre yeniden yapılacak).
  - Yol ücreti **km başına**, km **gidiş-dönüş**; yalnızca servis
    müşterinin adresine gidince çıkar (müşteri makineyi getirir ya da
    kargoyla gönderirse çıkmaz). Yerinde yapıldığını servis iş kaydında
    belirler; formda sorulmaz.
  - Km ücreti bütün servislerde aynı; garantili işte yol ücretini Zenweld
    öder.
  - Km'yi sistem hesaplar: müşterinin adresi ile servis noktası arasındaki
    karayolu mesafesi, kurallara uyan en kısa rota (harita/rota servisi).

Bir aşama bitene kadar o aşamanın değiştireceği eski karar geçerlidir
(ör. K-117 3. aşamaya kadar geçerliydi; şimdi K-134).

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
   aynı il, sonra müşterinin il merkezine kuş uçuşu en yakın (bugünkü kural,
   [IS-KURALLARI.md › Servis talebi](IS-KURALLARI.md#9-servis-talebi)).
   Merkez servis de bu sıralamada bir servis noktasıdır (K-134).
3. Servise "yeni talebiniz var" e-postası gider; içinde müşterinin kişisel
   bilgisi olmaz.
4. Servis talebi **üstlenir** ya da **reddeder** (nedeniyle).
   - Müşterinin iletişim bilgilerini üstlenince görür.
   - Reddederse talep sırada reddetmemiş sonraki noktaya (merkez dahil)
     geçer; kalmazsa "Talep alındı" olur, yönetici atar.
   - 24 saatte yanıt vermezse panelde uyarı çıkar; talep kendiliğinden
     geçmez (K-143).
5. Servis makineyi inceler, iş kaydını tutar.
   - **Garantili:** bedelsiz yapılır.
   - **Garanti dışı:** maliyet listesi çıkar, müşteri onaylar, tamir
     onaydan sonra yapılır.
   - Maliyet listesi boşsa (ücret çıkmadı ya da arıza çıkmadı) iş onaysız
     ve ücretsiz tamamlanır (K-167).
6. Servis işi çözemezse **merkez servise devreder**.
7. İş bitince kayıt **Tamamlandı** olur.

**Durumlar:** Talep alındı · Servise atandı · Servis üstlendi ·
İnceleniyor · Ücret onayı bekleniyor (yalnızca garanti dışı; 5.2) ·
İşlemde · Tamamlandı · İptal.

**Ücret onayı**

- Müşteri sitede onaylar ya da reddeder (Hesabım ya da durum sorgulama).
- Servis (yetkili ya da merkez) "müşteri telefonla / yüz yüze onayladı"
  diye işleyebilir. Kimin, ne zaman ve nasıl işlediği kaydedilir;
  müşteriye ayrıca e-posta gitmez.
- Ret (K-153): talep "İnceleniyor"a döner; servis listeyi değiştirip
  yeniden gönderir ya da işi onarmadan kapatır. Kapanan talep **İptal**
  olur, nedeni kendiliğinden yazılır ("Müşteri ücreti reddetti; makine
  onarılmadan iade edildi"); müşteri görür. Tespit ücreti alınmaz.

**Müşterinin gördüğü:** durumlar; servis üstlendikten sonra servisin adı,
adresi ve telefonu (talep iptal olunca görünmez); garanti dışı işte onaya
gönderilen liste ve tutarlar (garantili işin listesi görünmez); onarmadan
kapanan işin nedeni. E-postalar: talep alındı, ücret onayınızı bekliyor,
tamamlandı.

**Yöneticinin yapabildiği:** bütün kayıtları görür; talebi başka servise
atar; duruma müdahale eder; müşteriye ve servise elle e-posta yazar.

**Kalktı (3. aşama):** Paneldeki iki hazır e-posta ("Servise talep
bildirimi", "Servise müşteri bilgileri"). Bilgiler servisin ekranında.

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
  saklanır; siparişle eşleştirilip gösterilmez (2.4'ten vazgeçildi,
  K-144).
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
  istenmez, satış tarihi SAP'tan; kayıt **Onaylı**. Sitede satıldıysa
  kaydı yapanın e-postası siparişteki e-postayla aynı olmalı; değilse
  kayıt alınmaz (K-152).
- Bayiden alınan ya da listede olmayan makine: fatura no, fatura tarihi,
  satıcı VKN ve fatura dosyası (fotoğraf ya da PDF) zorunlu; kayıt
  **Kontrol bekliyor** (karar 2.3'te Fatura Kontrol'de). Listede olmayan
  seri numarasında model elle seçilir.
- 2.2'den önce yapılmış kayıtlar **Eski kayıt** yazar ve geçerli kalır.

**Garanti başlangıcı**

- Kayıt, fatura tarihinden (doğrudan satışta SAP satış tarihinden; tarih
  yoksa kayıt günü esas) sonraki **30 gün içinde** yapılırsa garanti
  kayıt gününden başlar.
- Kayıt **daha geç** yapılırsa garanti fatura tarihinden sayılır; +1 yıl
  verilmez.
- Garanti süresi 24 ay (K-139). Force serisi Force bayisinin faturasıyla
  ya da Zenweld'in doğrudan satışıyla alınıp 30 gün içinde kaydedilirse
  +12 ay kendiliğinden (K-166).
- Örnek: Fatura 01.11.2026, kayıt 20.11.2026 → garanti 20.11.2026'da
  başlar, 20.11.2028'de biter (Force serisi, Force bayisinin faturası:
  20.11.2029).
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
- Satıcı VKN'nin altında "Satıcı: Force bayisi: <ad>" ya da "Force bayisi
  değil" (K-166).
- Karar: onay, ret ya da yeni fatura isteme. Kararı **merkez servis ve
  yönetici** verir; yetkili servis karar vermez. Ret ve yeni fatura
  isteminde not zorunlu, müşteri görür. Karar sonradan değiştirilebilir.
- Reddedilen kaydın garantisi geçersizdir (K-142).
- Yeni fatura istenen kaydın sahibi faturayı garanti sorgulamadan, seri
  numarası ve kayıttaki e-postayla yükler; kayıt yeniden "Kontrol
  bekliyor" olur, garanti tarihleri ve +1 yıl yeni faturaya göre yeniden
  hesaplanır (K-142, K-166).
- Fatura dosyasını yönetici, müşteri (kendi faturasını), merkez servis ve
  yalnızca üstlendiği talepte yetkili servis görür (K-133).
- Arıza talebi gelen makine kontrol sırasının başına geçer (3. aşamada,
  servis talebi seri numarasıyla gelince).
- Zenweld'in doğrudan sattığı makinede (SAP satış kaydında alıcı son
  kullanıcı: sitemizden, merkezden ya da mağazadan satış) fatura yüklemesi
  istenmez: satış tarihi ve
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
- Şemadaki her numara yedek parça listesindeki bir parçaya bağlıdır;
  adı, kodu ve fiyatı oradan gelir. Parça o modelin parça listesinde
  olmalı.
- Nasıl yüklenir (K-151): görsel panelden dosyayla; numaralar Excel'le
  (Model, Şema Adı, Numara, Parça Kodu) ya da panelde tek tek; numaranın
  yeri panelde görsele tıklanarak.
- Yeri işaretlenmemiş numara şemada görünmez; görseli yüklenmemiş şema
  servise gösterilmez.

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
- Liste (sahibinin isteğiyle önerildi; sahibi onayladı, K-148). Yanında
  garantiye etkisi: **şimdilik örnek**, sahibinin listesi gelince değişir:
  - Üretim ya da malzeme hatası — garanti kapsamında
  - Normal aşınma (kullanım ömrü doldu) — garanti kapsamı dışında
  - Aşırı yüklenme ya da aşırı ısınma — garanti kapsamı dışında
  - Şebeke kaynaklı (yüksek ya da düşük gerilim, jeneratör, yıldırım) —
    garanti kapsamı dışında
  - Hatalı kullanım ya da yanlış bağlantı — garanti kapsamı dışında
  - Darbe, düşme ya da taşıma hasarı — garanti kapsamı dışında
  - Su, nem ya da paslanma — garanti kapsamı dışında
  - Toz ve kir birikmesi (bakım eksikliği) — garanti kapsamı dışında
  - Yetkisiz müdahale — **garantiyi bozar**
  - Başka bir parçanın arızasından etkilendi — garanti kapsamında
  - Önleyici değişim (arıza yok) — garanti kapsamında
  - Diğer (açıklama zorunlu) — garanti kapsamında
- Her neden sabit bir kodla saklanır: adı sonradan düzeltilse de eski
  kayıtlar ve raporlar bozulmaz.

**Rapor** (7. aşama; var)

- Parça değişim kayıtlarından: hangi modelde hangi parça, hangi nedenle,
  kaç kez değişti. Panel ana sayfası › Teknik Servis › Parça değişimleri.
- Yalnızca dönemde tamamlanan işler sayılır: müşteri garanti dışı işte
  ücreti reddederse değişmeyen parça sayılmaz (K-148); iptal ve bitmemiş
  işler de sayılmaz.
- "Kaç kez" iş sayısıdır: aynı işte aynı parçadan iki adet de değişse bir
  kez (K-156).
- Yalnızca Zenweld görür (yönetim paneli; K-135).

---

## 7. Ekranlar

Sitede ve yönetim panelinde biten ekranın ayrıntısı kendi belgesine
yazılır. Servis panelinin ekranları burada kısaca anlatılır.

**Servis paneli (`/teknik-servis`)**

Bugün olanlar (1., 2.3 ve 3. aşama):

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
- **Çerçeve:** solda menü (Genel Bakış, Talepler, merkez serviste Fatura
  Kontrol, Hesabım, Çıkış), üstte servisin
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
- **Talepler** (`/teknik-servis/talepler`; 3. aşama): sekmeler **Yeni
  (bana atanan)**, **Üstlendiklerim**, **Bitenler**; merkez serviste
  ayrıca **Tümü** (bütün talepler). Satırda talep no, makine ve seri
  numarası, ilçe / il, durum, tarih; 24 saattir yanıtsız talepte "24
  saattir yanıt bekliyor". Üstte **Elden gelen makine için kayıt aç**.
- **Talep** (`/teknik-servis/talepler/<kimlik>`): makine ve arıza (seri
  numarası, garanti durumu, neden, şikayet, konum; garanti faturası varsa
  ve talebi üstlendiyseniz **Faturayı aç**, merkez serviste her talepte;
  K-133), müşteri (yalnızca talep üstlenilince: sizin üstlenmeniz ya da
  yöneticinin talebi çalışma durumuna alması; öncesinde "Müşterinin
  iletişim bilgileri talebi üstlenince görünür."), işlem ve değişiklik
  kaydı.
  - Servise atandı'da: **Üstlen**, **Reddet** (not zorunlu).
  - Üstlendikten sonra: İnceleniyor, İşlemde, Tamamlandı; **Merkez servise
    devret** (yetkili serviste; aktif merkez servis hesabı varsa; not
    zorunlu); **İptal et** (not zorunlu).
  - Başka noktanın talebi (merkez serviste Tümü'nden): yalnızca görür;
    müşteri bilgisi görünmez.
- **Maliyet listesi** (talebin sayfasında; K-140, K-147): değiştirilen
  parçalar (parça, değişim nedeni ve garantiye etkisi, açıklama, adet,
  birim fiyat, tutar) ve toplam (KDV dahil). Talebi üstlenen servis,
  iş bitene kadar **Şemadan parça ekle** ile makinenin patlak şemasını
  açar (yalnızca görseli yüklenmiş şemalar; yeri işaretlenmemiş numara
  görünmez): numaranın üzerine gelince önizleme, tıklayınca seçim; ya da
  modelin parça listesinden seçer; adet, değişim nedeni (zorunlu) ve
  açıklama yazıp **Maliyet listesine ekle**. Satır **Sil** ile kalkar.
  Başka noktanın ya da bitmiş talebin listesi yalnızca görünür.
- **İş kaydı** (5.1; K-153): teknisyen (noktanın listesinden), tespit,
  işçilik süresi (saat, dakika), garanti kararı (Garantili / Garanti
  dışı; seçilemeyen "Garantili"nin nedeni altında yazar), adımların süresi
  ve **İş kaydını kaydet**. Maliyet listesinde parçaların altında
  **İşçilik, kurulum ve yol**: işlem ve adet → **İşçilik ekle**; **Kurulum
  ücreti ekle**; müşteriye mesafe (tek yön, km) → **Yol ücreti ekle**.
  Altta özet: parçalar, ücretlerin müşteri fiyatı ve hakedişi; garanti
  kararına göre müşteriden alınacak ve Zenweld'in servise ödeyeceği.
- **Ücret onayı** (5.2; K-153): garanti dışı işte İşlem kutusunda
  **Müşteriye onaya gönder**; onay beklerken liste kilitli, **Müşteri adına
  işle** (Nasıl bildirdi: Telefonla / Yüz yüze; seçilince açılan
  **Müşteri onayladı** / **Müşteri reddetti**); ret sonrası **Onarmadan kapat**. "Ücret onayı"
  kutusunda gönderilen bütün listeler ve kararları. Talepler listesinde
  onay bekleyen iş "Üstlendiklerim"dedir.
- **Elden gelen makine** (`/teknik-servis/talepler/yeni`): seri numarası
  (satış kaydındaysa model kendiliğinden), makine türü ve model
  (yayındakiler ve satıştan kalkmış eski makineler; K-169), neden,
  şikayet, müşterinin bilgileri. **Kaydı aç** talebi servisin üstlendiği
  iş olarak açar. Makinenin açık talebi varsa kayıt açılmaz (K-159).

Sonraki aşamalarda eklenecekler:

- İş kaydı: teknisyen, tespit, yapılan işlemler, süre, parçalar (şemada
  önizleyip tıklayarak ya da kodla), her değişen parçanın değişim nedeni
  ve açıklaması, maliyet listesi, ücret onayı
  ([6](#6-yedek-parça-şema-ve-parça-değişimi)).
- Yedek parça siparişi.

**Müşteri tarafı (site)**

- `/giris`: teknik servis girişine bağlantı (var: "Yetkili servis misiniz?
  Teknik Servis Girişi").
- Servis talebi formu: seri numarası, garanti durumu, garanti kaydı yoksa
  fatura (var:
  [WEBSITE-KULLANIM.md › Servis talebi](WEBSITE-KULLANIM.md)).
- Garanti kaydı: seri numarasından model, bayiden alınan makinede fatura,
  30 gün kuralı (var:
  [WEBSITE-KULLANIM.md › 17](WEBSITE-KULLANIM.md#17-garanti)).
- Hesabım › Garantilerim: **Faturayı aç**, geç kayıtta garanti
  başlangıcı, fatura kontrol durumu ve Zenweld'in notu (var).
- Garanti sorgulama: fatura kontrol durumu; ret ve yeni fatura isteminde
  Zenweld'in notu; yeni fatura istendiyse yükleme formu (var).
- Hesabım › Servis Taleplerim: yeni durumlar, seri numarası, servis
  bilgisi (servis üstlenince), durum geçmişi (var); ücret onayı (5. aşama).
- Üye olmayan için durum sorgulama (`/servis-talebi/durum`; var).

**Yönetim paneli › Teknik Servis**

- Servis Kayıtları (eski Servis Talepleri; var:
  [ADMIN-KULLANIM.md › 16](ADMIN-KULLANIM.md#16-servis-kayıtları)):
  atanmamış ve 24 saattir yanıtsız talep uyarısı, başka noktaya atama,
  duruma müdahale, iç not, değişiklik kaydı.
- Fiyat Listeleri (var; K-150): işçilik işlemleri (ekle, düzenle, sil;
  müşteri fiyatı, servis hakedişi, aktif), kurulum fiyatı (modele göre),
  km ücreti. Örnek değerlerle.
- Servis Hesapları ve teknisyen isimleri (var:
  [ADMIN-KULLANIM.md › 28](ADMIN-KULLANIM.md#28-teknik-servis)); merkez
  servis hesabında adres, il, ilçe, telefon ve konum (3. aşama).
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
- Yedek Parça ve Şemalar (var; sembolik örnekle; K-147, K-151): parçalar
  (kod, ad, KDV dahil fiyat, kullanıldığı modeller) Excel'le yüklenir;
  şema numaraları Excel'le yüklenir; modele göre şema ekleme, görsel
  yükleme, numara ekleme ve silme, numaranın yerini görsele tıklayarak
  işaretleme, şemanın adını değiştirme ve silme.
- Servis Kayıtları'nda talebin iş kaydı, maliyet listesi (parçalar,
  ücretler, özet) ve ücret onayı geçmişi salt okunur (var).
- Parça Siparişleri.
- Analiz (var; 7. aşama): panel ana sayfasında **Teknik Servis** sekmesi
  (K-157); ayrıntısı [ADMIN-KULLANIM › 3](ADMIN-KULLANIM.md#3-panel-ana-sayfa),
  hesap kuralları [IS-KURALLARI › 33](IS-KURALLARI.md#33-panel-ana-sayfası-özetler).

---

## 8. Aşamalar ve yapılacaklar

`[ ]` yapılacak, `[x]` bitti. Her aşama iki modda (demo ve veritabanı)
çalışır; testleri ve belgeleri aynı commit'te yazılır. Bir aşama bitince
sahibine gösterilir, onayıyla sonrakine geçilir.

**Sıra (sahibinin isteği):** 4 → 5 → **7 (Analiz) → 6 (Yedek parça
siparişi)**. Analiz, parça siparişinden önce yapılır; numaralar
değişmedi.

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

Dört adım planlandı; 2.4'ten vazgeçildi (K-144). Her adım bitince sahibine gösterilir.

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
- [x] Örnek veri: seri numaraları (örnek garanti kayıtlarının ve servis
      taleplerinin makineleri, kaydı yapılmamış 10 makine, 1'i
      eşleşmeyen); bayilerde temsili VKN.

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
- [x] Sitede satılan makinede e-posta siparişteki e-postayla aynı olmalı;
      değilse kayıt alınmaz. Servis talebi formundaki "Faturamı ekle"de
      de aynı (K-152; 4. aşamadan sonra eklendi). Örnek veride
      `ZW-2026-900007` kurumsal üyenin, `ZW-2026-900008` bireysel üyenin
      siparişine bağlı.
- [x] Yeni garanti başlangıcı kuralı (30 gün; geç kayıtta uzatma yok).
- [x] +1 yıl yalnızca Force serisine (K-166): müşterinin uzatma kutusu
      kalktı; Force bayisinin faturası (VKN) ya da Zenweld'in doğrudan
      satışı, 30 gün içinde kayıtta kendiliğinden; faturalı servis
      talebinde ve Fatura Kontrol'ün yeni faturasında da aynı.
- [x] Fatura Kontrol'de "Satıcı" satırı (sahibinin isteği): faturadaki VKN
      bir Force bayisininse "Force bayisi: <ad>", değilse "Force bayisi
      değil" (yönetim paneli ve merkez servis; iki modda).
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

**2.4 Site siparişinde seri numarası** — vazgeçildi (sahibinin kararı,
K-144). Panelde sipariş detayında ve Hesabım › Siparişlerim'de seri
numarası, siparişten tek tıkla garanti kaydı yapılmayacak; müşteri
garanti kaydını seri numarasını yazarak yapar.

### 3. Talep akışı

Bitti; sahibinin onayını bekliyor.

- [x] Servis talebi formunda seri numarası (zorunlu; satış kaydından
      model), garanti durumu; garanti kaydı yoksa fatura ekleme (garanti
      kaydı da açılır; K-143).
- [x] En yakın servis noktasına otomatik atama (merkez servis dahil).
- [x] Servis panelinde talep listesi; üstlen ya da reddet (ret sıradaki
      noktaya geçer).
- [x] Servisin kendisine elden getirilen makine için kaydı kendisinin
      açması (yetkili servis ve merkez servis).
- [x] Yeni durumlar; her değişikliğin kim tarafından, ne zaman yapıldığı
      (değişiklik kaydı).
- [x] Merkez servise devir.
- [x] Panel › Servis Kayıtları: yeniden atama, duruma müdahale, 24 saat
      uyarısı (K-143).
- [x] Servise "yeni talebiniz var" e-postası; paneldeki iki hazır
      e-postanın kaldırılması.
- [x] Hesabım › Servis Taleplerim: yeni durumlar, servis bilgisi.
- [x] Üye olmayan için durum sorgulama (talep no ve telefonun son 4
      hanesi; yanlış deneme sınırı).
- [x] Merkez servisin adresi ve konumu (İstanbul, İkitelli OSB; panelden
      değişir; K-143).
- [x] Fatura Kontrol'de açık servis talebi olan makine önce (K-143).
- [x] Aynı makine için açık talep varken yeni talep açılmaz (site formu ve
      servisin elden kaydı); yönetici de kapanmış talebi yeniden açamaz
      (K-159; 7. aşamadan sonra eklendi).

Bu aşamada sahibine sorulmadan seçilenler (sahibine bildirildi; istenirse
değişir):

- Servis talebi formunda seri numarası **zorunlu**; satış kaydında
  olmayan seri numarası da kabul edilir (model elle seçilir).
- Talepte açılan garanti kaydında +12 ay uzatma istenmez (uzatma garanti
  kaydı formundan istenir). **Değişti → K-166:** kimse istemez; Force
  serisinin +1 yılı talepte açılan kayıtta da kendiliğinden hesaplanır.
- Reddedilen talep sırada reddetmemiş sonraki noktaya geçer; merkez de
  sırada yakınlığına göre yer alır. Bütün noktalar reddederse "Talep
  alındı" olur, yönetici atar.
- Yönetici bir noktayı daha önce reddetmiş olsa da ona atayabilir.
- Merkez servis bütün talepleri görür (Tümü), ama yalnızca kendi
  talebinde işlem yapar ve müşteri bilgisini görür.
- Servisin notları (ret, iptal, devir) en fazla 500 karakter; müşteri
  notları görmez, yalnızca durum geçmişini görür.
- Durum sorgusu talepteki iki telefondan (Telefon, Yetkili Kişi GSM)
  birinin son 4 hanesiyle olur; aynı adresten ya da aynı talebe 15
  dakikada 10 yanlış denemeden sonra 15 dakika kapanır.
- "Yeni talebiniz var" e-postası noktanın bütün aktif servis
  hesaplarının adresine gider.
- Panelde ekranın adresi değişmedi (`/yonetim/servis-talepleri`); adı
  Servis Kayıtları oldu.
- Bayiler'deki e-posta alanı artık kullanılmıyordu; sonradan sahibinin
  kararıyla silindi (K-145).
- Zenweld'e giden "Yeni servis talebi" e-postasına seri numarası eklendi.

### 4. Fiyat listeleri ve patlatılmış şemalar

- [x] Yedek parça listesi: kod, ad, fiyat (KDV dahil) ve kullanıldığı
      modeller (bir parça birden çok modelde); tablolar hazır. Bugün
      sembolik tek parça: "Dijital panel" (K-147).
- [x] Yedek parça listesini **Excel dosyasıyla panelden yükleme** (.xlsx ya
      da .csv; şablon panelden indirilir): Parça Kodu, Parça Adı, Fiyat
      (KDV dahil), Modeller (ürün kodu ya da adı). Önizleme, hatalı satır
      varsa yüklenmez; parça koduyla eşleşir (yeni eklenir, var olan
      güncellenir; dosyada olmayan silinmez); yüklenince hemen
      veritabanına yazılır. Sahibinin Excel'i şablondan farklı gelirse
      kolonlar ona göre uyarlanır.
- [x] Panelde parçadan kullanıldığı modellere, modelden parçalarına
      bakma (Panel › Yedek Parça ve Şemalar; salt okunur).
- [x] Patlatılmış şema: modele birden çok şema; şemadaki her parçanın
      numarası ve yeri, yedek parça listesine bağlı. Bugün örnek veride
      tek sembolik şema (ForceMIG 200; K-147, K-176).
- [x] Patlak şemaları yükleme (K-151): görsel panelden dosyayla (demo
      modunda tarayıcıya, veritabanı modunda dosya deposuna); numaralar
      Excel'le (Model, Şema Adı, Numara, Parça Kodu; şablon panelden
      indirilir) ya da panelde tek tek; numaranın yeri panelde görsele
      tıklanarak. Excel'de modelde o adla şema yoksa görselsiz açılır;
      numara varsa parçası değişir (yeri korunur); dosyada olmayan şema
      ve numara silinmez; hatalı satır varsa hiçbiri yazılmaz.
- [x] İşçilik fiyat listesi: şimdilik **işlem başına** (K-146); her
      işlemin müşteri fiyatı ve servis hakedişi; aktif / pasif (Panel ›
      Fiyat Listeleri). Örnek 4 işlem. İleride makine modeline ve işleme
      göre değişebilir: sahibine sorulacak, ona göre yeniden yapılacak.
- [x] Kurulum fiyat listesi (makine modeline göre; müşteri fiyatı ve
      hakediş).
- [x] Yol ücreti: **km başına** tek bir ücret, bütün servislerde aynı
      (K-146); panelde girilir. Km gidiş-dönüş; Google Maps ile
      hesaplanması 5. aşamada (K-150). Müşteri makineyi servise
      getirdiyse çıkmaz; garantili işte Zenweld öder.

Fiyat Listeleri için sahibine sorulmadan seçilenler (sahibine
bildirildi; istenirse değişir):

- Km ücreti tek bir tutardır: garanti dışı işte müşteriye yansıyan ve
  garantili işte servise ödenen aynıdır (işçilik ve kurulumdaki gibi
  ayrı hakediş tutarı yok).
- Örnek değerler: Arıza tespiti 750 / 600 ₺, Kart değişimi işçiliği
  1.500 / 1.200 ₺, Periyodik bakım 1.250 / 1.000 ₺, Kullanım eğitimi
  1.000 / 800 ₺ (müşteri / hakediş); her makineye kurulum 2.000 /
  1.600 ₺; km 15 ₺. Canlıya yüklenmez.
- Tutar Türkçe yazımla girilir ("1.250,50"); en çok iki kuruş hanesi.
- İşlem silinebilir (kullanıldığı iş kaydı 5. aşamada gelecek; o zaman
  kullanılmış işlem için pasif yapma önerilecek).

Patlak şema yüklemesinde sahibine sorulmadan seçilenler (sahibine
bildirildi; istenirse değişir):

- Görsel tarayıcıda küçültülür (uzun kenar en fazla 1.600 piksel; diğer
  panel görselleri gibi). Değiştirilen eski görsel dosya deposunda kalır.
- Numara 1–999; bir şemada en çok 300 numara. Şema adı bir modelde tekrar
  edemez (büyük/küçük harf gözetilmez).
- Şema numaralarıyla birlikte silinir; servisin maliyet listesindeki
  satırlar etkilenmez (parçanın kodu, adı ve fiyatı satıra kopyalıdır).
- Parça listesinde parçanın modeli sonradan çıkarılırsa şemadaki numara
  kalır; panelde "Parça bu modelin parça listesinde yok" uyarısı çıkar,
  servis o parçayı ekleyemez.

### 5. İş kaydı ve ücret onayı

Üç parçada yapılıyor: **5.1** iş kaydı ve tutarlar (bitti), **5.2** ücret
onayı (bitti), **5.3** e-postalar (bitti) ve km'nin Google Maps ile
hesaplanması (sonra).

- [x] İş kaydı (servis panelinde talebin sayfasında; 5.1): teknisyen
      (noktanın listesinden), tespit, işçilik süresi, garanti kararı.
      Panelde Servis Kayıtları'nda salt okunur.
- [x] Süre: adımların süresi kendiliğinden (talepten üstlenmeye,
      üstlenmeden bitişe, toplam); işçilik süresini teknisyen girer.
- [x] Garanti kararı işin tamamı için, servis seçer (K-153): "Garantili"
      yalnızca garantisi geçerli makinede ve bütün parçaların nedeni
      garanti kapsamındaysa; garantili işte kapsam dışı nedenle parça
      eklenmez.
- [x] Parça seçimi: şemada fare üzerine gelince (klavyede odaklanınca)
      önizleme: numara, ad, kod, fiyat; tıklayınca (telefonda dokununca)
      seçim, ardından adet, neden ve **Maliyet listesine ekle**; ya da
      modelin parça listesinden seçme.
- [x] Parça değişim kaydı: parça, adet, eklendiği andaki fiyat, değişim
      nedeni (sabit listeden, zorunlu; "Diğer"de açıklama zorunlu),
      açıklama, kim ve ne zaman. Model ve seri numarası talepten gelir.
      Satır silinebilir (iş bitene kadar).
- [x] Değişim nedenlerinin sabit listesi (panelden değiştirilmez;
      K-141; sahibi onayladı, K-148).
- [ ] Nedene göre garanti: her nedenin yanında "Garanti kapsamında /
      kapsamı dışında / garantiyi bozar" yazıyor, ama **şimdilik örnek**
      (K-148); sahibinin listesi gelince değişecek ve ücrete yansıtılacak.
- [x] Maliyet listesi (5.1): parçaların yanında işçilik (Fiyat
      Listeleri'nden, adetle), kurulum (modelin fiyatı) ve yol; her
      satırda müşteri tutarı ve servis hakedişi; garanti kararına göre
      müşteriden alınacak ve Zenweld'in servise ödeyeceği (garantili işte
      parça bedeli, işçilik ve yol hakedişe; K-135, K-146, K-149).
- [x] Yol ücreti şimdilik elle (K-153): servis müşteriye olan tek yön
      mesafeyi yazar, km gidiş-dönüş sayılır.
- [x] 5.2 Ücret onayı: garanti dışı işte servis listeyi onaya gönderir
      (durum "Ücret onayı bekleniyor"; liste o sırada değişmez); müşteri
      sitede (Hesabım, durum sorgulama) listeyi ve toplamı görür, onaylar
      ya da reddeder; servis müşteri adına (telefonla / yüz yüze) işler.
      Onay → İşlemde; ret → İnceleniyor; servis listeyi değiştirip
      yeniden gönderir ya da **Onarmadan kapat** der (İptal, neden
      kendiliğinden, müşteri görür; K-153). Tespit ücreti alınmaz. Bütün
      listeler kararlarıyla kayıtta kalır (servis paneli ve Panel › Servis
      Kayıtları › Ücret onayı).
- [x] Garanti dışı iş müşteri onayı olmadan, ya da onaydan sonra liste
      değiştiyse tamamlanmaz; listesi olan işte garanti kararı gerekir
      (sahibinin kararı, K-154).
- [x] Maliyet listesi boş iş, "Garanti dışı" seçili de olsa onaysız ve
      ücretsiz tamamlanır (K-167); "tamamlandı" e-postasında tutar
      yazılmaz.
- [x] 5.3 Müşteriye bilgi e-postaları: liste onaya gidince "Servis ücreti
      onayınızı bekliyor" (satırlar, toplam, onay sayfası) ve iş
      tamamlanınca "Servis talebiniz tamamlandı" (garantili işte ücret
      yok, garanti dışında onaylanan tutar). Gönderen info@zenweld.com
      (K-155). Demo modunda gönderilmez, talebin yazışmalarına
      "Gönderilmedi" olarak yazılır.
- [ ] 5.3 Yol ücreti Google Maps ile: müşterinin adresi → koordinat;
      servis noktasından karayolu, en kısa rota; gidiş-dönüş. Adres
      bulunamazsa servis düzeltir. Google Cloud hesabı ve anahtar gerekir
      (K-150); anahtar gelene kadar servis yazar. **Sonra:** sahibi BT
      ekibinden gerçek sunucu ve veritabanı gelince Google ayarlarını
      yapacak; o zaman bağlanır.

### 6. Yedek parça siparişi

- [ ] Servisin Zenweld'den parça istemesi.
- [ ] Panel › Parça Siparişleri.
- Servisin kendi parça stoğu tutulmaz (sistemde servis deposu yok);
  garantili işte kullanılan parça yerine konmaz, bedeli hakedişe eklenir
  (K-149).

### 7. Analiz

Panel ana sayfasında **Teknik Servis** sekmesi; dönem Gün, Hafta, Ay, Yıl
(hepsi son 1), önceki dönemle karşılaştırma (K-157). Ana site sekmesi de
aynı aşamada yeniden düzenlendi (ana sitenin işi; bu dosyaya girmez).

- [x] Model, parça, yetkili servis ve teknisyen bazlı raporlar: servis
      noktaları (atanan, üstlenme oranı, yanıt ve tamir süresi,
      tamamlanan, açık, hakediş), teknisyenler (iş, işçilik süresi),
      modele göre arıza (onarım talebi, satılan makine, 100 makinede).
- [x] Parça değişim raporu: hangi modelde hangi parça, hangi nedenle, kaç
      kez değişti; garantiye etkisiyle. Aynı işte aynı parça bir kez
      (K-156); onarılmadan kapanan iş sayılmaz (K-148).
- [x] Süreler (üstlenme, tamir) ve hakediş; müşteriden alınacak,
      garantili iş oranı, ücret onayı (gönderilen, onaylanan, reddedilen,
      karar süresi), garanti kayıtları, talep nedenleri ve iller.
- Örnek veride tamamlanan servis işlerine iş kaydı, parça, ücret ve
  onaylanmış ücret listesi eklendi (sekme demoda boş görünmesin).

---

## 9. Açık konular

**Sahibinden**

- [x] Aynı makine için açık talep varken yeni talep açılabiliyordu (kodda
      engel yoktu). Sahibinin kararı: açılmasın; yönetici de kapanmış
      talebi yeniden açamasın (K-159; yapıldı).
- [ ] İş "Garantili" kaydedildikten sonra makinenin garantisi biterse ya da
      Fatura Kontrol faturayı reddederse karar kendiliğinden değişmez; iş
      garantili olarak tamamlanabilir ([10](#10-bilinen-sınırlar) › Garanti
      kararı sonradan). Bu durumda ne olsun: tamamlanırken engel mi, uyarı
      mı, böyle mi kalsın?
- [ ] Fatura Kontrol reddedince ya da yeni fatura isteyince müşteriye
      e-posta gitmiyor; müşteri ancak garanti sorgulamada ya da Hesabım ›
      Garantilerim'de görüyor. (2.3'te yapılacak olarak da duruyor: e-posta
      servisi kurulunca.)
- [ ] Garanti dışı işte ödeme: müşteri parayı servise öder; sistemde
      tahsilat, fatura ya da "ödendi" bilgisi yok. Böyle mi kalacak?
- [x] İş kaydında "Garanti dışı" seçili ama maliyet listesi boşsa iş
      tamamlanamıyordu (seçim ekranda geri alınamıyor). Sahibinin kararı:
      liste boşsa iş, garanti kararı ne olursa olsun, onaysız ve ücretsiz
      tamamlanır (K-167; yapıldı). Servis talebi üstlenmeden iptal
      edemez; bugünkü gibi kalır.
- [ ] Müşteri listeyi onayladıktan sonra servis listeyi boşaltıp işi
      ücretsiz tamamlarsa (K-167) müşteri Hesabım'da ve durum sorgusunda
      eski onayı ("Ücreti onayladınız", eski toplam) görmeye devam eder;
      e-postada tutar yazmaz. Böyle mi kalsın, yoksa "ücret alınmadı" notu
      mu çıksın?
- [ ] Yetkili servisin bayi kaydı pasif yapılınca, "Yetkili Servis" rozeti
      kaldırılınca ya da hesabı askıya alınınca üzerindeki açık talepler
      kendiliğinden başka servise geçsin mi? Bugün geçmez; yönetici elle
      atar.
- [ ] Hesabı olmayan ya da askıdaki yetkili servise yeni talep atanıyor
      (atama yalnızca bayinin "Yetkili Servis" rozetine bakıyor); talebi
      üstlenecek kimse olmuyor, yönetici elle atayana kadar bekliyor. Ne
      olsun? Öneri: aktif servis hesabı olmayan nokta aday sayılmasın,
      talep hesabı olan en yakın noktaya (ya da merkeze) gitsin
      ([PLAN.md](PLAN.md) › Kararlar; K-134)
- [ ] Yetkili servisin merkeze devrettiği talebi merkez reddedebiliyor;
      talep çoğunlukla devreden servise geri atanıyor, döngü olabiliyor.
      Öneri: merkez devralınan talebi reddedemesin, yalnızca sürdürsün ya
      da iptal etsin ([PLAN.md](PLAN.md) › Kararlar)
- [ ] Yönetici onaylanmış listeli işi başka noktaya atayınca iş kaydı,
      liste ve onay da taşınıyor: yeni servis hiçbir şey yapmadan
      "Tamamlandı" diyebiliyor, teknisyen adı eski servisinki kalıyor.
      Öneri: liste ve geçmiş kalsın; garanti dışı işte yeni servis listeyi
      yeniden onaya göndermeden tamamlayamasın; teknisyen alanı boşalsın
      ([PLAN.md](PLAN.md) › Kararlar; K-153)
- [ ] Açık servis talebi olan bayi silinince talep aynı durumda kalıyor
      ama servis noktasız: hiçbir yetkili servis göremiyor, merkez görüp
      işlem yapamıyor, olay kaydına bir şey düşmüyor. Demo modunda
      ayrıca talep (ve bayilik başvurusu) silinmiş noktaya bağlı kalıyor.
      Öneri: açık talebi olan bayi silinemesin, kaç talep olduğu
      söylensin (önce talepler başka noktaya atanır); karardan sonra demo,
      veritabanı moduyla aynı yapılır ([PLAN.md](PLAN.md) › Kararlar)
- [ ] Doğrudan satışta (SAP'ta alıcı son kullanıcı) kalem sitedeki bir
      ürünle eşleşmezse modeli müşteri seçiyor; Force modeli seçilirse
      kayıt faturasız "Onaylı" olur, +1 yıl alır ve Fatura Kontrol'e
      düşmez. Öneri: model satış kaydından gelmediyse kayıt "Bekliyor"
      olsun, +1 yıl hesaplanmasın, Fatura Kontrol'de "SAP'ta model
      eşleşmedi" diye görünsün (K-133, K-166; [PLAN.md](PLAN.md) ›
      Kararlar)
- [ ] Yukarıdaki üç karar (servis hesabı, merkezin reddi, atama) verilince [11. Durumlar](#11-durumlar)'a
      eklenecekler: aday nokta için servis hesabı koşulu (B.2 › 1) ve
      hesap askıdayken yeni talep (C.2); merkezin devralınan talebi
      reddetmesi (B.2 › 7); atamada iş kaydı, liste ve onayın taşınması,
      yeniden atamada servise e-postanın yeniden gitmesi, yeniden açılan
      işte listenin değişebilmesi, "Tamamlandı → İptal → Tamamlandı"da her
      seferinde e-posta (B.3); devirden sonra merkezin de onarmadan
      kapatabilmesi, kapalı durumlar arasında gidip gelince müşterinin
      gördüğü nedenin kaybolması (B.7 › 2). Testleri de: hesapsız ya da
      askıdaki noktaya atama, merkezin reddi, yöneticinin ücret onayına
      müdahalesi ve onaylı işin yeniden atanması, talep formundan açılan
      garanti kaydının bildirimi, pasif bayinin açık talepleri.

- [ ] Öneri: SAP seri numarası okuması üst üste başarısız olursa (ör. SAP
      görünümüne ulaşılamıyor) panelin ana sayfasında uyarı çıksın mı?
      Canlıda Seri Numaraları ekranı olmadığı için bugün yalnızca sunucu
      kaydında görünür.
- [ ] Önerilen ekler (istenenler seçilecek): makine geçmişi (seri
      numarasının önceki servis kayıtları), arıza türü listesi, fotoğraf
      ekleme, yazdırılabilir servis formu, gecikme uyarısı, memnuniyet
      puanı.
- [x] İşçilik fiyatı şimdilik işlem başına; yol ücreti km başına,
      müşteri makineyi servise getirirse yok (sahibinin kararı, K-146).
- [ ] İşçilik ücreti ileride makine modeline ve yapılan işleme göre
      değişecek mi? Sorulacak; değişirse fiyat listesi ona göre yeniden
      yapılacak.
- [ ] Yol ücreti (4. aşamadan önce):
  - [x] Hangi işlerde çıkar: servis müşterinin adresine gittiğinde;
    yerinde yapıldığını servis iş kaydında belirler, formda sorulmaz
    (sahibinin kararı, K-146).
  - [x] Km gidiş-dönüş; sistem hesaplar (karayolu, kurallara uyan en kısa
    rota); km ücreti bütün servislerde aynı; garantili işte Zenweld öder
    (sahibinin kararı, K-146).
  - [x] Harita/rota servisi: **Google Maps** (sahibinin kararı, K-150).
    Bağlamadan önce Google Cloud hesabı açılıp ödeme bilgisi tanımlanmalı
    ve anahtar sunucuya ortam değişkeni olarak girilmeli. Değerlendirilen
    seçenekler:
    - **Google Maps** (adres bulma + rota): ayda 10.000 adres bulma ve
      10.000 rota hesabı ücretsiz, sonrası her 1.000 istek için yaklaşık
      5 $. Yerinde iş başına 2 istek; ayda 5.000 yerinde işe kadar
      ücretsiz. Google hesabında ödeme bilgisi tanımlanması zorunlu.
      Türkiye adreslerinde en doğru sonuç.
    - **OpenRouteService** (ücretsiz anahtar): günde yaklaşık 2.000 rota
      hesabı; OpenStreetMap verisi. Ücretsiz; Türkiye'de adres bulma
      Google kadar doğru değil (eksik adreste ilçe merkezine düşebilir).
    - **Kendi sunucumuzda OSRM** (OpenStreetMap): istek ücreti ve sınırı
      yok; yalnızca sunucu maliyeti (Türkiye haritası için birkaç GB
      bellek) ve harita verisinin ara ara yenilenmesi. Adres bulma için
      ayrıca Nominatim (yine OpenStreetMap) gerekir.
  - [ ] Müşterinin adresi haritada bulunamazsa (eksik adres) servis
    mesafeyi elle düzeltebilsin mi?
- [x] Yedek parça listesi, fiyatları, parçaların hangi modellerde
      kullanıldığı ve patlak şemalar sahibinden **Excel dosyasıyla**
      gelecek; sisteme o dosyadan kaydedilir. O zamana kadar sembolik
      örnek kullanılabilir.
- [x] Değişim nedenlerinin ilk listesi kullanılıyor (sahibi onayladı,
      K-148).
- [ ] Sahibi verecek: değişim nedenlerinden hangileri **garantiyi bozar**
      ve hangileri **garanti kapsamına girmez**. Şimdilik örnek
      sınıflandırma var ([6](#6-yedek-parça-şema-ve-parça-değişimi);
      K-148). Garanti Koşulları metni de buna göre gözden geçirilir.
      K-149 ile birlikte düşünülmeli: "diğer" ve "önleyici değişim"
      kapsamda sayıldığı için garantili işte servis kendi hakedişini
      Zenweld'in onayı olmadan belirleyebiliyor.
- [x] Müşteri ücreti reddederse değişmeyen parça raporda sayılmaz
      (sahibinin kararı, K-148).
- [ ] Gerçek yedek parça listesi, fiyatlar, parçaların modelleri ve patlak
      şemalar: sahibi Excel dosyasıyla verecek; kolonları dosyaya göre
      kesinleşir. Her modelin kendi şemaları gelecek; her şemadaki
      parçaların adları ve fiyatları da sahibinden (K-147). Şema görselleri ayrı dosya olarak (JPG ya da PNG; PDF ise
      sayfa sayfa görsele çevrilerek) gelecek.
- [ ] Garanti Koşulları metni (`/garanti/kosullar`; panelden
      düzenlenir) "garanti fatura tarihinden itibaren başlar" diyor; 2.2'deki
      kural farklı: fatura tarihinden sonraki 30 gün içindeki kayıtta garanti
      kayıt gününden başlar (K-133). Metin sahibi ve hukuk danışmanıyla
      güncellenecek.
- [x] Raporda "kaç kez": aynı işte aynı parçadan birden çok adet değişse
      de iş başına bir kez sayılır (sahibinin kararı, K-156).
- [ ] Parça siparişinde ödeme ve teslimat nasıl olacak? (6. aşamadan önce)
      Servisin parça stoğu tutulmaz; garantili işteki parça yerine
      konmaz, bedeli hakedişe eklenir (K-149).
- [ ] Online siparişte (siteden alınan makine) garanti kaydının 30 gün
      kuralı **sipariş gününden mi, teslim gününden mi** sayılacak?
      Karar verilecek; bugün Zenweld'in doğrudan satışında satış tarihi
      (SAP kaydı) kullanılıyor (K-133).
- [x] Merkez servis yakınlık sıralamasına bir servis noktası olarak
      girer (sahibinin kararı, K-134).
- [x] Merkez servisin adresi, ilçesi ve konumu: İstanbul, İkitelli OSB
      (sahibinin kararı, K-143; panelden değişir).
- [ ] Canlıya çıkmadan: yetkili servislerin ve merkez servisin gerçek
      hesapları, e-posta adresleri ve teknisyen isimleri panelden girilir
      (Teknik Servis › Servis Hesapları).
- [ ] Canlıya çıkmadan: bayilerin ve merkez servisin haritadaki konumu
      (enlem, boylam) gerçek adreslerine göre girilir. Atama müşterinin
      il merkezinden bu konuma kuş uçuşu uzaklıkla yapılır; ilçe
      merkezleri listede yok (K-134).
- [ ] Servis e-postalarının metinleri (müşteriye ve servise;
      `packages/data/src/service.ts`) taslaktır; son hali sahibiyle
      birlikte verilir. İmzaya destek e-postası ve telefonu eklenebilir.
- [ ] Servisin durumu değişince müşteriye e-posta gitsin mi? Bugün
      yalnızca talep alındı, ücret onayınızı bekliyor ve tamamlandı
      e-postaları var ([10](#10-bilinen-sınırlar) › Müşteriye durum
      e-postası).
- [ ] Canlıya çıkmadan: bayilerin gerçek VKN'leri Panel › Bayiler'e
      girilir (SAP'taki alıcı bayiyle bu numarayla eşleşir; örnek
      veridekiler temsilidir).
- [x] Garanti süresi: 24 ay + online kayıtta 12 ay uzatma (sahibinin
      kararı, K-139; ürün verisi, SSS ve örnekler değişti). Değişti →
      K-166: +12 ay yalnızca Force serisine.
- [x] Seri numarası kaydında alıcının adı, VKN'si ve bayi bağlantısı
      tutulur (sahibinin kararı, K-132): Fatura Kontrol'deki "faturayı
      kesen firma, makinenin satıldığı bayi mi?" uyarısı bunlarla yapılır.
      2.1'den beri tutuluyor; ek iş gerekmedi.

**SAP danışmanından** (liste:
[YAPILACAKLAR.md](YAPILACAKLAR.md#2-şirketten-öğrenilecekler-kişiye-göre)
› SAP danışmanı › Seri numaraları)

- [ ] Seri numarası SAP'ta hangi belgede seçiliyor; "seri numaralı
      satışlar" görünümü hazırlanabilir mi?
- [ ] **İstek (şart; K-158):** siteden verilen siparişin numarası
      (SIP-2026-…) SAP satış belgesinde bir alanda tutulsun, seri
      numarasının seçildiği belgeye (teslimat ya da fatura) taşınsın ve
      ürün–seri numarası görünümünde kolon olarak gelsin.
  - Neden: "Siteden aldı, siparişteki e-postayla kayıt" kontrolü (K-152)
    yalnızca bu numarayla çalışır. Gelmezse makine merkez mağaza satışı
    gibi görünür: fatura istenmez ama e-posta da karşılaştırılmaz.
  - Bayiden ve merkez mağazadan satılan makineleri etkilemez.
  - BT'den alınacak cevap: hangi alan (standart "müşteri referans
    numarası" ya da kullanıcı tanımlı alan) ve görünümdeki kolonun adı.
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
  - Servis talebi akışı demo modunda yalnızca aynı tarayıcıda denenebilir:
    müşteri talebi, servis ve panel aynı tarayıcıda açılmalıdır.
  - Servise "yeni talebiniz var" e-postası demo modunda gönderilmez ve
    talebin yazışmalarına da yazılmaz.
  - Durum sorgusundaki yanlış deneme sınırı yalnızca veritabanı modunda
    vardır.
  - Yanlış şifre sınırı, 12 saatlik oturum süresi ve şifre sıfırlama
    e-postası yalnızca veritabanı modunda vardır; demo modunda giriş
    gerçek güvenlik sağlamaz.
- **E-posta:** E-posta servisi kurulmadığı için hiçbir e-posta gitmiyor
  ([SUNUCU.md](SUNUCU.md) › 9); servise bildirim ve şifre sıfırlama da buna
  bağlıdır.
- **SAP:** Bağlı değil; seri numaraları SAP görünümü hazır olana kadar
  okuma işinin okuduğu deneme dosyasından gelir.
  - Seri numaralarını bugün garanti kaydı (model, doğrudan satış) ve
    Fatura Kontrol (SAP satış kaydı, uyarılar) ve servis talebi (model)
    kullanır.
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
  - Merkez servis faturayı Fatura Kontrol'de ve her talebin sayfasında
    **Faturayı aç** ile görür; yetkili servis yalnızca üstlendiği talebin
    sayfasında (K-133; kod incelemesi 6.2).
  - Demo modunda Fatura Kontrol kararı ve yeni fatura yalnızca o
    tarayıcıda görünür (müşterinin sorgulaması da aynı tarayıcıda
    yapılmalı); veritabanı modunda her yerde görünür.
- **Yeni fatura yükleme:** Garanti sorgulamadan, seri numarası ve kayıttaki
  e-postayla yapılır (K-142). Canlıdan önce bu uç da istek sınırına
  alınmalı ([SUNUCU.md](SUNUCU.md) › 9).
- **Yedek parça ve şema sembolik:** Bugün tek parça ("Dijital panel",
  bütün makinelerde) ve tek sembolik şema (ForceMIG 200) var; fiyatlar ve
  garantiye etki örnek.
  Bunlar canlıya yüklenmez (`db:yukle`); gerçek liste Excel'le panelden
  gelecek (K-147). Müşteri maliyet listesini yalnızca garanti dışı işte,
  servis onaya gönderince görür (5.2); garantili işin listesini görmez.
- **E-postalar gerçekten gitmiyor:** Müşteriye "ücret onayınızı bekliyor"
  ve "tamamlandı" e-postaları hazır, ama e-posta servisi (Resend anahtarı)
  kurulana kadar gönderilmez; talebin yazışmalarına kaydedilir.
  Onarılmadan kapanan iş için ayrı e-posta yok (müşteri nedeni sitede
  görür).
- **Km elle:** Google Maps bağlanana kadar yol ücretindeki mesafeyi servis
  yazar; sistem denetlemez (K-153).
- **Garanti kararı sonradan:** İş "Garantili" kaydedildikten sonra
  makinenin garantisi biterse karar kendiliğinden değişmez; servis
  kaydı yeniden kaydederken "Garantili" seçemez.
- **Şema görseli demo modunda:** Görsel tarayıcının deposuna yazılır;
  depo küçük olduğundan birkaç büyük görselden sonra kaydedilemeyebilir
  ("Kaydedilemedi"). Veritabanı modunda görsel dosya deposuna yazılır;
  depo ayarlı değilse (`DOSYA_KLASORU`) görsel yüklenemez.
- **Alt satıcı zinciri:** Bayiden alt satıcıya geçiş SAP'ta yoktur; son
  halka müşterinin faturasından (satıcı VKN) anlaşılır.
- **Durum sorgusu sınırı:** Yanlış deneme sayacı sunucunun belleğinde
  tutulur; sunucu yeniden başlayınca sıfırlanır, birden çok sunucu
  çalışırsa her biri ayrı sayar ([SUNUCU.md](SUNUCU.md)).
- **Müşteriye durum e-postası:** Durum değişince müşteriye e-posta gitmez;
  yalnızca talep alındı, ücret onayınızı bekliyor ve tamamlandı
  e-postaları var (5.3).

---

## 11. Durumlar

Garanti kaydında, servis talebinde ve servis panelinde karşılaşılabilecek
bütün durumlar ve sistemin her birinde ne yaptığı. Liste koda bakılarak
yazılmıştır ve güncel tutulur: bir davranış değişince bu bölüm de aynı
commit'te değişir.

- Kuralların ayrıntısı ve örnekler: [IS-KURALLARI.md](IS-KURALLARI.md)
  (9 Servis talebi, 10 Garanti, 28–32).
- Kararların nedeni: [KARARLAR.md](KARARLAR.md).
- E-postalar e-posta servisi kurulunca gider; o zamana kadar ilgili kaydın
  yazışmalarına "Gönderilmedi" olarak kaydedilir.

**Kısaltmalar:** *Doğrudan satış* = SAP satış kaydında alıcı son kullanıcı
(sitemizden, merkezden ya da mağazadan satış; sitemizin siparişleri de
SAP'a gider). *Bayiye satış* = SAP satış kaydında alıcı bayi. *Force
bayisi* = Panel › Bayiler'de Force Bayi işaretli bayi (pasif olsa da).

### A. Garanti kaydı

#### A.1 Sistemin kararı (sırayla)

1. **Seri numarası daha önce kaydedilmiş mi?** (büyük/küçük harf, boşluk
   ve İ/I önemsiz; K-178) Evet → kayıt alınmaz: "Bu seri numarası daha önce
   kaydedilmiş."
2. **Zorunlu alanlar:** ad soyad, e-posta, telefon, şehir, posta kodu (5
   hane), adres, seri numarası ve model. Eksikse kayıt alınmaz.
3. **Seri numarası SAP satış kayıtlarında var mı, alıcısı kim?**
   * **Yok** → model müşteri seçer; fatura zorunlu; kayıt "Kontrol
     bekliyor".
   * **Var, bayiye satış** → fatura zorunlu; kayıt "Kontrol bekliyor".
   * **Var, doğrudan satış** → fatura istenmez (gelse de alınmaz); kayıt
     hemen "Onaylı"; Fatura Kontrol'e girmez.
     * SAP kaydında site sipariş numarası var **ve** o sipariş sitede
       bulunuyorsa: kaydı yapanın e-postası siparişteki e-postayla aynı
       olmalı (büyük/küçük harf önemsiz); değilse kayıt alınmaz.
     * Sipariş numarası yoksa ya da sipariş sitede bulunamıyorsa e-posta
       karşılaştırılmaz.
4. **Model:** SAP kaydındaki ürün sitede yayındaysa ya da "Satıştan
   kalktı" işaretliyse oradan gelir; formda sorulmaz. Değilse (kayıt yok,
   ürün eşleşmiyor ya da taslak) müşteri yayındaki ve satıştan kalkmış
   ürünlerden seçer (K-169).
5. **Fatura** (yalnızca fatura istenen kayıtta): fatura no (en fazla 40
   karakter), fatura tarihi (bugünden sonra olamaz), satıcı VKN (10 hane;
   şahıs firmasında 11; sağlaması tutmalı) ve fatura dosyası (JPG, PNG, WebP ya da PDF; en
   fazla 10 MB, demo modunda 2 MB). Biri eksik ya da hatalıysa kayıt
   alınmaz, nedeni yazar. Veritabanı modunda dosya deposu ayarlı değilse
   faturalı kayıt alınmaz ("Fatura şu anda yüklenemiyor…").
6. **Esas tarih:** fatura tarihi; doğrudan satışta SAP satış tarihi.
7. **Garanti başlangıcı** (günler Türkiye saatine göre):
   * Esas tarih yok (doğrudan satışta SAP'ta tarih yok) → kayıt günü.
   * Kayıt günü − esas tarih **≤ 30 gün** → kayıt günü.
   * **> 30 gün** → esas tarih ("Faturanız <N> gün önce kesilmiş…"
     uyarısı formda çıkar).
8. **+1 yıl (12 ay; K-166).** Müşteri seçmez, formda kutu yoktur. Şu üçü
   birlikteyse kendiliğinden eklenir:
   * makine **Force serisi** (ürünün Model Serisi filtresinde Force);
   * **ve** satış **doğrudan satış** ya da faturadaki satıcı VKN bir
     **Force bayisinin**;
   * **ve** 7. adımda başlangıç kayıt günü (esas tarih yok ya da ≤ 30
     gün).

   Biri eksikse +1 yıl yok. Force serisinde formda koşulları anlatan not
   çıkar (geç kayıtta "Force serisinin +1 yıl garantisi de verilmez.");
   eklendiyse sonuçta "Force serisi +1 yıl garanti eklendi." yazar.
9. **Bitiş** = başlangıç + ürünün garanti süresi (24 ay; ürün yoksa 24) +
   (+1 yıl varsa 12 ay). Garanti **bitiş günü dahil** geçerlidir.

#### A.2 Durumlar

1. **Sitemizden satın alınan makine, siparişteki e-postayla kayıt.**
   Fatura istenmez, kayıt onaylı. Kayıt satış tarihinden sonraki 30 gün
   içindeyse garanti kayıt gününden başlar ve makine Force serisiyse +1
   yıl eklenir; 30 günden sonraysa garanti satış tarihinden başlar, +1 yıl
   yok.
2. **Sitemizden satın alınan makine, başka e-postayla kayıt.** Kayıt
   alınmaz; müşteriye siparişteki e-postayla kayıt yapması söylenir.
   Kontrolün çalışması için SAP kaydında site sipariş numarası gelmelidir
   (K-158; BT'den şart). Gelmezse makine mağaza satışı gibi görünür,
   e-posta karşılaştırılmaz.
3. **Merkezden ya da mağazadan satın alınan makine.** Fatura istenmez,
   kayıt onaylı; hangi e-posta yazılırsa yazılsın kabul edilir. 30 gün
   kuralı ve +1 yıl 1. maddedeki gibi.
4. **Doğrudan satış, SAP'ta satış tarihi yok.** Garanti kayıt gününden
   başlar; Force serisiyse +1 yıl eklenir (geç kayıt sayılamaz).
5. **Bayiden alınan makine, kayıt 30 gün içinde.** Fatura zorunlu, kayıt
   Fatura Kontrol'de onay bekler; garanti kayıt gününden başlar.
   * Force serisi ve satıcı VKN bir Force bayisinin → +1 yıl (toplam 36
     ay).
   * Force serisi ama satıcı Force bayisi değil (alt satıcı ya da Force
     olmayan bayi) → +1 yıl yok (24 ay).
   * Force serisi değil → Force bayisinden alınsa da +1 yıl yok.
6. **Bayiden alınan makine, kayıt 30 günden sonra.** Fatura zorunlu, onay
   bekler; garanti fatura tarihinden başlar; Force bayisinin faturası olsa
   da +1 yıl yok.
7. **Seri numarası satış kayıtlarında yok.** Model müşteri seçer; fatura
   zorunlu; Fatura Kontrol'de "Seri numarası satış kayıtlarında yok"
   uyarısı çıkar. +1 yıl 5./6. maddedeki gibi satıcı VKN'ye göre.
8. **Seri numarası satış kayıtlarında var, modeli sitede yok ya da
   yayında değil ve "Satıştan kalktı" işaretli de değil.** Model müşteri
   seçer; doğrudan satışta fatura
   istenmez, bayiye satışta istenir; Fatura Kontrol'de "SAP'taki kalem
   sitedeki bir ürünle eşleşmiyor" uyarısı çıkar.
9. **Aynı seri numarasıyla ikinci kayıt.** Kabul edilmez.
10. **Fatura bilgisi eksik ya da hatalı, dosya deposu yok.** Kayıt
    alınmaz (A.1 › 5).
11. **Bayi sonradan Force işaretini kaybediyor ya da kazanıyor.** Eski
    kayıtların +1 yılı değişmez; karar kayıt anında verilir ve kayda
    yazılır. Yalnızca yeni fatura yüklenirse yeniden hesaplanır (A.3 › 4).
12. **Kaydı yapan site üyesi.** Kayıt e-posta eşleşmesiyle Hesabım ›
    Garantilerim'de görünür (büyük/küçük harf önemsiz); Fatura Kontrol'ün
    kararı ve notu da orada görünür. Kayıt üye olmadan da yapılabilir.
13. **Her garanti kaydında** Zenweld'e bildirim e-postası gider (servis
    talebi formunda faturayla açılan kayıtta da, servis bildiriminin
    yanında; kod incelemesi 6.5); fatura e-postaya eklenmez, panelden
    açılır.
14. **Eski kayıt.** 2.2'den önce faturasız yapılmış kayıt "Eski kayıt"
    görünür; süresi içindeyse garantili sayılır; Fatura Kontrol'e girmez.

#### A.3 Fatura Kontrol

Yalnızca faturayla yapılmış kayıtlar kontrol edilir (doğrudan satış ve
eski kayıt girmez).

1. **Kim yapar.** Yönetici (yönetim paneli) ve merkez servis (servis
   paneli). Yetkili servis karar veremez; faturayı yalnızca üstlendiği
   talebin sayfasında **Faturayı aç** ile görür; üstlenmeden ya da talep
   başka noktaya geçince açamaz (adres "bulunamadı" döner). Merkez servis
   her talepte açar (K-133).
2. **Ekranda.** Fatura; müşterinin yazdıkları; "Satıcı: Force bayisi: <ad>"
   ya da "Force bayisi değil" (faturadaki VKN'ye göre); +1 yıl verildiyse
   Garanti satırında "(+12 ay)"; SAP satış kaydı; sistemin uyarıları.
3. **Sistemin uyarıları** (karar yine kontrol edenin):
   * seri numarası satış kayıtlarında yok;
   * SAP'taki kalem sitedeki bir ürünle eşleşmiyor ya da kayıttaki model
     SAP'takiyle uyuşmuyor;
   * fatura tarihi makinenin Zenweld'den çıkışından önce;
   * satıcı VKN makinenin SAP'ta satıldığı bayininki değil ("alt satıcı
     olabilir"; yalnızca bayiye satışta bakılır; bayi panelde kayıtlı
     olmasa da çalışır, çünkü SAP'taki VKN'yle karşılaştırılır);
   * aynı satıcının (aynı VKN) aynı fatura numarası başka kayıtta da var.
4. **Kararlar.**
   * **Onayla** → "Onaylı"; not isteğe bağlı.
   * **Yeni fatura iste** → "Yeni fatura bekleniyor"; not zorunlu,
     müşteri görür. Müşteri yeni faturayı Garanti Sorgulama'dan seri
     numarası ve kayıttaki e-postayla yükler (yalnızca yeni fatura
     istenen kayda). Kayıt yeniden "Kontrol bekliyor" olur; başlangıç,
     bitiş ve +1 yıl yeni faturaya göre A.1 › 6–9'daki gibi yeniden
     hesaplanır (kayıt günü aynı; panelde elle verilmiş +12 ay da bu
     hesaba göre değişir).
   * **Reddet** → "Reddedildi"; not zorunlu, müşteri görür. Garanti
     bitiş tarihinden önce de **geçersiz** olur.
   * Not en fazla 500 karakter. Karar sonradan değiştirilebilir (ör.
     reddedilen kayıt sonra onaylanırsa garanti yeniden geçerli olur);
     aynı karar aynı notla yeniden verilirse kayıt değişmez.
5. **Force bayisinin VKN'si yazıldı ama fatura başka satıcının.** +1 yıl
   kayıtta verilir; Fatura Kontrol faturayla karşılaştırır: reddederse
   garanti tümden geçersiz; yeni fatura isterse +1 yıl yeni faturaya göre
   yeniden hesaplanır; onaylarsa kalır.
6. **Sıra.** Açık servis talebi olan makinenin kaydı "Kontrol
   bekleyenler"de en üstte.
7. **Müşteriye e-posta** gitmez (açık konu D › 6); müşteri sorgulayınca ya
   da Garantilerim'de görür.

#### A.4 Kayıt açıldıktan sonra

1. **Garantinin durumu:**
   * Sorgulama, Garantilerim ve panel: faturası reddedilmiş → "Geçersiz";
     bitiş günü geçmiş → "Süresi doldu"; diğer → geçerli. Fatura Kontrol
     durumu ("Kontrol bekliyor", "Yeni fatura bekleniyor", "Onaylı")
     ayrıca yazar; eski kayıtta yazmaz.
   * Servis (garanti kararı için): bunlara ek olarak kontrol bekleyen ya
     da yeni fatura beklenen kayıt "Garanti: fatura kontrolde" sayılır;
     iş "Garantili" seçilemez (B.4).
2. **Yönetici düzenlemesi** (Panel › Garantiler): bitiş tarihini elle
   değiştirir; "+12 ay" kutusuyla bitişe 12 ay ekler ya da çıkarır (elle
   girilmiş tarih korunur; K-40); kaydı siler. Değişiklik sorgulamaya ve
   Garantilerim'e anında yansır.


### B. Servis talebi

#### B.1 Talebin açılması

1. **Siteden (Destek › Servis Talebi).**
   * Zorunlu: seri numarası, model, firma / şahıs adı, telefon, yetkili
     kişi, yetkili kişi GSM, e-posta, il (81 ilden), ilçe, adres, en az bir
     neden
     (Kurulum, Bakım, Onarım, Kullanım/Bakım Eğitimi), şikayet (en fazla
     400 karakter) ve gizlilik onayı.
   * Model SAP satış kaydında yayındaki ya da satıştan kalkmış bir
     ürünse oradan gelir; yoksa müşteri seçer (K-169).
   * Müşteriye "talebiniz alındı" e-postası (servis bilgisi ve formdan
     yazılan metin yok; aynı adrese saatte en çok 3; K-171),
     Zenweld'e bildirim gider. Talep hemen atanır (B.2).
2. **Serviste (elden gelen makine).** Müşteri makineyi servise kendisi
   getirir; kaydı servis kendi panelinden açar. Aynı alanlar istenir;
   yalnızca gizlilik onayı istenmez (müşteri formu kendisi doldurmaz).
   Talep doğrudan o servisin "Servis üstlendi" işi olarak başlar (atama ve
   üstlenme yok). Bu yoldan garanti kaydı açılmaz; müşteriye ve servise
   e-posta gitmez.
3. **Makinenin açık talebi var** (aynı seri numarası; tamamlanmamış ve
   iptal edilmemiş; yazılış önemsiz). Ne siteden ne serviste yeni talep
   açılır; müşteriye talebini Talep Durumu'ndan ya da Hesabım › Servis
   Taleplerim'den izleyebileceği söylenir; formdaki faturayla garanti
   kaydı da açılmaz. Talep tamamlanınca ya da iptal edilince yeni talep
   açılabilir (K-159).
4. **Garanti kaydı yok; müşteri formda "Faturamı ekle"yi işaretliyor.**
   * Talep ile birlikte garanti kaydı A'daki kurallarla açılır (sahibi,
     e-postası, telefonu, ili ve adresi talepteki bilgiler; +1 yıl da
     aynı kuralla kendiliğinden).
   * Bayiye satılmış ya da satış kayıtlarında olmayan makinede fatura
     istenir; kayıt Fatura Kontrol'de onay bekler ve listede öne alınır.
   * Doğrudan satışta fatura istenmez, yalnızca posta kodu; kayıt hemen
     onaylı.
   * Garanti kaydı alınamazsa (fatura eksik, e-posta siparişle
     uyuşmuyor) talep de gönderilmez.
   * Makinenin garanti kaydı zaten varsa kutu görünmez.
5. **Garanti kaydı yok, fatura da eklenmedi.** Makine garantisiz sayılır;
   iş garanti dışı yürür.

#### B.2 Atama ve yanıt

1. **Aday noktalar:** Bayiler'de aktif ve "Yetkili Servis" rozetli
   kayıtlar, bir de aktif merkez servis hesabı varsa merkez servis.
2. **Sıra:** önce aynı ilçe, sonra aynı il, sonra müşterinin il merkezine
   kuş uçuşu en yakın; uzaklığı bilinmeyen nokta (konumu girilmemiş) kendi
   grubunun sonunda; eşitlikte ada göre. Talebi reddetmiş nokta sıraya
   bir daha girmez.
3. **Uygun nokta var** → "Servise atandı"; servise "yeni talebiniz var"
   e-postası (müşterinin kişisel bilgisi yok). **Yok** → "Talep alındı";
   yönetici atar.
4. **Servis üstlenir** → "Servis üstlendi"; müşterinin iletişim
   bilgilerini o zaman görür. Yönetici talebi doğrudan Servis üstlendi /
   İnceleniyor / İşlemde yaparsa servis adına üstlenme sayılır (servis
   müşteri bilgisini ve faturayı görür). Yönetici üstlenilmemiş talebi
   kapatırsa (Tamamlandı, İptal) üstlenme sayılmaz; servis müşteri
   bilgisini görmez. Talep başka noktaya (ya da aynı noktaya yeniden)
   atanınca üstlenme baştan başlar (K-134).
5. **Servis reddeder** (neden zorunlu) → sıradaki noktaya (B.2 › 2–3);
   nokta kalmazsa "Talep alındı".
6. **24 saat yanıt yok** → yönetim ve servis panelinde uyarı; talep
   kendiliğinden başka servise geçmez.
7. **Devir:** Yalnızca yetkili servis, talebi üstlendikten sonra
   (Servis üstlendi, İnceleniyor ya da İşlemde) ve nedenini yazarak
   merkez servise devreder → "Servise atandı" (merkez); merkez servis
   yeniden üstlenir. Merkez servis kendine devredemez. Aktif merkez
   servis hesabı yoksa (hiç yok ya da askıda) devir yapılamaz: düğme
   görünmez, sunucu "Merkez servis şu anda talep almıyor; talep
   devredilemez. Zenweld'e bildirin." der.

#### B.3 Durumlar ve kim ne yapabilir

| Durum | Servis (talep kendisinin) | Yönetici |
|---|---|---|
| Talep alındı | — | Atar; durumu değiştirir |
| Servise atandı | Üstlenir ya da reddeder (B.2) | Atar; durumu değiştirir |
| Servis üstlendi, İnceleniyor, İşlemde | Durumu İnceleniyor / İşlemde / Tamamlandı yapar (tamamlama B.6'daki kurallarla); iş kaydı ve maliyet listesi (B.4–B.5); garanti dışı işte listeyi onaya gönderir; iptal eder (neden zorunlu); yetkili servisse merkeze devreder | Başka noktaya atar; yalnızca Tamamlandı (kuralları aşıp) ya da İptal yapar |
| Ücret onayı bekleniyor | Yalnızca müşteri adına karar işler ya da iptal eder (neden zorunlu); liste, iş kaydı ve durum değişmez | Başka noktaya atar; yalnızca Tamamlandı ya da İptal yapar (bekleyen liste geri çekilir) |
| Tamamlandı, İptal | — (kapalı) | Üstlenilmiş talepte yalnızca başka bir noktaya atayarak, üstlenilmemişte bir duruma da alarak yeniden açabilir (B.7 › 4) |

Yönetici kuralları:

* Herhangi bir noktaya atayabilir (daha önce reddetmiş olsa da); yayından
  kalkmış bayiye ve aktif hesabı olmayan merkeze atayamaz.
* **Talep üstlenildikten sonra** (servis üstlendi ya da yönetici çalışma
  durumuna aldı) işin akışına karışmaz: yalnızca Tamamlandı ya da İptal
  yapar; servis işi bırakmak isterse talebi başka noktaya atar (K-134,
  kod incelemesi 6.4). Panel listesinde başka durum çıkmaz; sunucu da
  reddeder ("Talep servis tarafından üstlenildi: …").
* "Ücret onayı bekleniyor"a getiremez (onu yalnızca servis yapar).
* Servis noktası olmayan talebi servisin iş durumlarına (Servise atandı,
  Servis üstlendi, İnceleniyor, İşlemde) getiremez; önce atar.
* "Servise atandı"ya geri alınca 24 saatlik süre yeniden başlar; "Talep
  alındı" atamayı kaldırır (ikisi de yalnızca üstlenilmemiş talepte).
* İptalde not isteğe bağlı. Her işlem talebin değişiklik kaydına ve
  işlem kaydına yazılır.

#### B.4 Garanti kararı

1. **Servisin gördüğü garanti durumu:** "Garantili" (geçerli kayıt, eski
   kayıt dahil), "Garanti: fatura kontrolde" (kontrol bekliyor ya da yeni
   fatura bekleniyor), "Garanti süresi dolmuş", "Garanti geçersiz (fatura
   reddedildi)", "Garanti kaydı yok".
2. **"Garantili" seçilebilir mi:** yalnızca durum "Garantili" **ve**
   listede kapsam dışı ya da garantiyi bozan nedenli parça yoksa.
   Durum başka ise iş garanti dışıdır, müşteri öder.
3. **Parça değişim nedenleri ve garantiye etkisi** (K-148; örnek liste):
   * **Kapsamda:** üretim ya da malzeme hatası; başka bir parçanın
     arızasından etkilendi; önleyici değişim; diğer (açıklama zorunlu).
   * **Kapsam dışı:** normal aşınma; aşırı yüklenme ya da ısınma; şebeke
     kaynaklı; hatalı kullanım ya da yanlış bağlantı; darbe, düşme ya da
     taşıma; su, nem ya da paslanma; toz ve kir birikmesi.
   * **Garantiyi bozar:** yetkisiz müdahale.
4. **Engel iki yönlü:** listede kapsam dışı ya da garantiyi bozan nedenli
   parça varken "Garantili" seçilemez; "Garantili" seçiliyken böyle bir
   nedenle parça eklenemez (önce iş garanti dışına çevrilir).
5. **Garantili iş:** müşteri hiçbir şey ödemez; Zenweld servise parça
   bedelini ve ücret satırlarının hakedişini öder (işçilik, kurulum,
   yol); müşteri onayı gerekmez; müşteri maliyet listesini görmez.
6. **Garanti dışı iş:** müşteri parça ve ücret satırlarının müşteri
   fiyatını öder; Zenweld hakediş ödemez; liste önce müşterinin onayına
   gider (B.6).

#### B.5 İş kaydı ve maliyet listesi

Yalnızca talep servise atanmış ve "Servis üstlendi", "İnceleniyor" ya da
"İşlemde" iken değişir ("Ücret onayı bekleniyor"da değişmez).

1. **İş kaydı:** teknisyen (noktanın aktif listesinden; sonradan pasif
   olanın adı eski kayıtta kalır), tespit (en fazla 1.000 karakter),
   işçilik süresi (0–100 saat), garanti kararı (B.4).
2. **Parça:** yalnızca talepteki modelde kullanılan parça; adet 1–99;
   değişim nedeni zorunlu ("Diğer"de açıklama zorunlu). Fiyat eklendiği
   andaki fiyattır.
3. **İşçilik:** Fiyat Listeleri'ndeki aktif bir işlem, adet 1–99; birden
   çok satır olabilir.
4. **Kurulum:** modelin kurulum fiyatı girilmişse bir kez eklenir; yoksa
   eklenemez ("Zenweld'e bildirin").
5. **Yol:** servis müşterinin adresine gittiyse (servis karar verir;
   makine getirildiyse eklenmez). Tek yön mesafe 0'dan büyük, en fazla
   2.000 km, en çok bir ondalık; sistem gidiş-dönüş hesaplar; km ücreti
   müşteri ve servis için aynı; listede bir kez. Google Maps bağlanınca
   mesafe kendiliğinden hesaplanacak.
6. Ücret satırlarının fiyatı eklendiği andaki fiyat listesinden
   kopyalanır; fiyat listesi sonradan değişse de satır değişmez.

#### B.6 Ücret onayı ve tamamlama

1. **Onaya gönderme:** yalnızca garanti dışı seçili işte ve liste boş
   değilken → "Ücret onayı bekleniyor"; müşteriye "ücret onayınızı
   bekliyor" e-postası (liste ve toplam, müşteri tutarlarıyla).
2. **Müşterinin kararı:** üye Hesabım › Servis Taleplerim'den, üye olmayan
   Talep Durumu'ndan (talep no ve talepteki telefonlardan birinin son 4
   hanesi) verir. Yalnızca son gönderilen listeye karar verilir; eski
   liste için "geçerli değil" yazar.
   * **Onay** → "İşlemde".
   * **Ret** → "İnceleniyor"; servis listeyi değiştirip yeniden gönderir
     ya da onarmadan kapatır (B.7 › 2).
3. **Servis müşteri adına** "onayladı" ya da "reddetti" işler; nasıl
   bildirildiği (telefonla / yüz yüze) seçilmek zorunda ve kayda yazılır.
   Müşteriye ayrıca e-posta gitmez.
4. **Tamamlama ("Tamamlandı")** servis için şu sırayla denetlenir:
   * **Liste boş** → tamamlanır; garanti kararı ne olursa olsun ("Garanti
     dışı" seçili de olsa) onay istenmez, ücret alınmaz (K-167). Ör. iş
     yapıldı ama ücret çıkmadı ya da makinede arıza çıkmadı. Müşteri
     onayladıktan ya da reddettikten sonra servis listeyi boşaltırsa da
     böyle tamamlanır.
   * Liste dolu, garanti kararı yok → tamamlanamaz ("Tamamlamadan önce iş
     kaydında garanti kararını verin.").
   * Liste dolu, **Garantili** → tamamlanır.
   * Liste dolu, **Garanti dışı** → son gönderilen liste **onaylanmış** ve
     onaydan sonra **değişmemiş** olmalı. Onaylanmadıysa "Garanti dışı
     işte liste müşteriye onaylatılmadan iş tamamlanamaz."; değiştiyse
     yeniden onaya gönderilir.
5. **Tamamlanınca** müşteriye "tamamlandı" e-postası: garantili işte "İş
   garanti kapsamında yapıldı; sizden ücret alınmaz.", garanti dışında
   onaylanan tutar. Liste boşsa, onaylanan liste yoksa ya da liste
   onaydan sonra değiştiyse (yönetici onaysız tamamladı) tutar yazılmaz.
   Yönetici tamamlasa da gider.
6. **Liste gönderildikten sonra iş "Garantili" yapılırsa** (ör. müşteri
   listeyi onayladı ya da reddetti, sonra garanti kabul edildi): müşteri
   son gönderilen listeyi ve kararını görmeye devam eder; ekran garanti
   kararına bakmaz. Tamamlama kuralı garantili işe göre işler (› 4).
7. **Geri çekilen liste:** karar verilmemiş liste, talep artık "Ücret
   onayı bekleniyor"da değilse (yönetici tamamladı, iptal etti ya da başka
   servise atadı; servis yeni liste gönderdi) geri çekilmiş sayılır:
   müşteri "Bu liste geri çekildi; sizden karar beklenmiyor." notuyla,
   düğmesiz görür; panelde "Geri çekildi" yazar.

#### B.7 İptal ve kapanış

1. **Servis iptal eder:** talep onunsa ve üstlenilmişse (Servis üstlendi,
   İnceleniyor, İşlemde ya da Ücret onayı bekleniyor); neden zorunlu.
   Üstlenmeden iptal edemez, reddeder (B.2 › 5). Talep "İptal"; müşteri
   yalnızca durumu görür (neden ve e-posta yok).
2. **Onarmadan kapat:** yalnızca müşteri son listeyi reddettikten sonra
   ve iş sürerken → "İptal"; nedeni kendiliğinden yazılır ("Müşteri
   ücreti reddetti; makine onarılmadan iade edildi."), müşteri sitede
   görür, ayrı e-posta yok. Müşteriden inceleme ya da tespit ücreti
   alınmaz; bu işin parçaları parça raporunda sayılmaz; analizde
   "onarılmadan kapandı" ayrı sayılır. Sunucu yalnızca son listenin
   reddedildiğine bakar; iş bu arada "Garantili" yapıldıysa da onarmadan
   kapatılabilir.
3. **Müşteri iptal etmek istiyor:** sitede iptal edemez; servisi ya da
   Zenweld'i arar, servis ya da yönetici iptal eder.
4. **Yönetici kapalı talebi yeniden açar** (bir noktaya atayarak ya da,
   talep hiç üstlenilmediyse, açık bir duruma alarak): makinenin başka
   açık talebi varsa yapamaz;
   mesajda diğer talebin numarası yazar. Tamamlandı ile İptal arasında
   geçiş serbesttir (K-159).

#### B.8 Müşterinin gördüğü

1. **Durumlar** (yalnızca durum değişimleri ve tarihleri; atama geçmişi ve
   iç not yok).
2. **Servisin adı, adresi ve telefonu:** servis üstlendikten sonra
   (Servis üstlendi, İnceleniyor, Ücret onayı bekleniyor, İşlemde,
   Tamamlandı); "İptal"de görünmez. Yönetici üstlenilmemiş talebi
   doğrudan kapatırsa görünmez; çalışma durumuna alırsa görünür.
3. **Garanti dışı işte** onaya gönderilen liste ve tutarlar; garantili
   işin listesi görünmez.
4. **Onarmadan kapanan işin nedeni** (B.7 › 2).
5. **Durum sorgusunda yanlış deneme:** üye olmayanın sorgusunda sınır var
   (veritabanı modunda): aynı adresten ya da aynı talebe 15 dakikada 10
   yanlış. Sınır dolunca 15 dakika doğru bilgiyle de sorgulanamaz; talebe
   göre dolduysa başka adresten de.
6. **E-postalar:** talep alındı, ücret onayınızı bekliyor, tamamlandı.
   Başka durum değişikliğinde e-posta gitmez.


### C. Servis paneli ve hesaplar

1. **Hesap açma.** Servis hesabını yönetici açar. Yetkili servis hesabı
   Bayiler'deki "Yetkili Servis" kaydına bağlıdır; merkez servis hesabında
   adres ve konum girilir.
2. **Askıya alınan hesap** giriş yapamaz; açık oturumu hemen kapanır.
3. **Şifre.** Sıfırlama bağlantısı hesabın e-postasına gider, bir kez
   kullanılır; şifre değişince bütün oturumlar kapanır. Yanlış şifre sınırı
   (aynı adresten 10, bütün adreslerden toplam 50 yanlışta 15 dakika;
   olmayan kullanıcı adında da aynı; K-183) ve 12 saatlik oturum süresi var
   (veritabanı modunda).
4. **Kim neyi görür.** Yetkili servis yalnızca kendisine atanan talepleri
   görür. Merkez servis bütün talepleri görür ama yalnızca kendisine
   atananlarda işlem yapar ve müşteri bilgisini (talebi kendisi
   üstlenince) görür. Servise garanti kaydının yalnızca durumu ve faturası
   gider (sahibinin bilgileri ve satıcı VKN gitmez); fatura yetkili
   servise yalnızca üstlendiği talepte, merkez servise her talepte gider
   (K-133). Fatura Kontrol'ü yalnızca merkez servis görür. Talebin
   **değişiklik kaydını** (kim, ne zaman, hangi durum, not; önceki
   servislerin kayıtları dahil) talebi gören servis ve yönetici görür;
   müşteri yalnızca durum değişimlerini görür (B.8 › 1). İşlem kaydını
   (kim, hangi IP) yalnızca yönetici görür.
5. **Yetkili servis pasif yapılıyor.** Bayi kaydı pasif yapılırsa ya da
   "Yetkili Servis" rozeti kaldırılırsa ona yeni talep atanmaz (sıraya
   girmez, yönetici de atayamaz). Üzerindeki açık talepler kendiliğinden
   başka servise geçmez; servis hesabı işi sürdürür, yönetici isterse
   başka servise atar. Süren işlerde müşteri "Servisiniz"de adını,
   adresini ve telefonunu görmeye devam eder; panelde "Şu anda: <ad>
   (yeni talep almıyor)" yazar (kod incelemesi 6.6).
6. **Merkez servis hesabı yok ya da askıda.** Merkez servis atama
   sırasına girmez (B.2 › 1), ona devir yapılamaz; merkezdeki süren işler
   panelde "Zenweld Merkez Servis (yeni talep almıyor)" görünür. Birden
   çok merkez hesabı varsa merkezin adresi ve konumu hep ilk açılan aktif
   hesaptan alınır (6.7).
7. **"Yeni talebiniz var" e-postası** iki modda da talebin yazışmalarına
   düşer; demo modunda gönderilmez, "Gönderilmedi" olarak kaydedilir
   (6.8).


### D. Kararı verilmemiş durumlar (bugünkü davranış)

Soruların kendisi ve sahibinin cevabı:
[9. Açık konular](#9-açık-konular).

1. **Siteden alınan makinede 30 gün kuralının başlangıcı.** Bugün SAP satış
   tarihi esas; sipariş günü mü teslim günü mü olacağı açık konu.
2. **İade edilip yeniden satılan makine.** Bugün aynı seri numarasında en
   yeni satış geçerli sayılıyor; SAP'ta nasıl görüneceği BT'ye sorulacak.
3. **Garantili makinede bakım, kurulum ve eğitim talepleri.** Bugün iş
   başına garanti kararını servis veriyor; genel bir kural yok.
4. **Parça siparişi (6. aşama).** Servisin Zenweld'den parça istemesi
   henüz yok; ödeme ve teslimat kararı bekleniyor.
5. **İş "Garantili" kaydedildikten sonra garanti biterse ya da fatura
   reddedilirse.** Bugün karar kendiliğinden değişmez; iş garantili olarak
   tamamlanabilir. Servis iş kaydını yeniden kaydederken "Garantili"
   seçemez.
6. **Fatura Kontrol kararı e-postası.** Bugün reddetme ya da yeni fatura
   isteme kararında müşteriye e-posta gitmiyor; müşteri sorgulayınca
   görüyor.
7. **Garanti dışı işte ödeme.** Müşteri parayı servise öder; sistemde
   tahsilat, fatura ya da "ödendi" bilgisi yok.
8. **Pasif yapılan servisin açık talepleri.** Bugün kendiliğinden başka
   servise geçmiyor; yönetici elle atıyor.
9. **Onaydan sonra boşaltılan liste.** Servis onaylanan listeyi boşaltıp
   işi ücretsiz tamamlarsa (B.6 › 4) müşteri Hesabım'da ve durum
   sorgusunda eski onayı ve toplamı görmeye devam ediyor; "tamamlandı"
   e-postasında tutar yazmıyor.

---

## 12. İlgili belgeler

Modülün bir parçası bitince ayrıntısı şu belgelere yazılır:

| Konu | Belge |
|---|---|
| Sitede değişen sayfalar (giriş, servis talebi, garanti, Hesabım) | [WEBSITE-KULLANIM.md](WEBSITE-KULLANIM.md) |
| Paneldeki Teknik Servis ekranları | [ADMIN-KULLANIM.md](ADMIN-KULLANIM.md) |
| Kurallar: servis talebi, atama ve durumlar [9](IS-KURALLARI.md#9-servis-talebi); garanti ve Fatura Kontrol [10](IS-KURALLARI.md#10-garanti); hesap ve oturum [28](IS-KURALLARI.md#28-teknik-servis-hesapları); seri numaraları [29](IS-KURALLARI.md#29-makine-seri-numaraları); yedek parça [30](IS-KURALLARI.md#30-yedek-parça-ve-maliyet-listesi); fiyat listeleri [31](IS-KURALLARI.md#31-servis-fiyat-listeleri); iş kaydı ve ücret onayı [32](IS-KURALLARI.md#32-i̇ş-kaydı-ve-tutarlar) | [IS-KURALLARI.md](IS-KURALLARI.md) |
| Tablolar ve alanlar | [VERITABANI.md](VERITABANI.md) |
| SAP'tan seri numarası okuma ([11](SUNUCU.md#sap-seri-numarası-okuma)), ortam değişkenleri | [SUNUCU.md](SUNUCU.md) |
| Kararlar ve nedenleri | [KARARLAR.md](KARARLAR.md) K-131–K-159, K-166 |
| Nasıl denenir | [KABUL-KONTROL-LISTESI.md](KABUL-KONTROL-LISTESI.md) |
| Şirketten öğrenilecekler | [YAPILACAKLAR.md](YAPILACAKLAR.md) |
| Servis panelinin ekranları | Bu dosya › [7](#7-ekranlar) (ayrıntı aşama bittikçe eklenir) |
| Bütün durumlar (garanti kaydı, servis talebi, servis paneli), kodla aynı ve güncel | Bu dosya › [11](#11-durumlar) |
