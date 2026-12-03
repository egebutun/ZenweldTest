# Teknik servis: durumlar

Garanti kaydında, servis talebinde ve servis panelinde karşılaşılabilecek
bütün durumlar ve sistemin her birinde ne yaptığı. Liste koda bakılarak
yazılmıştır ve güncel tutulur: bir davranış değişince bu dosya da aynı
commit'te değişir.

- Modülün özeti, kararları ve yapılacaklar: [TEKNIK-SERVIS.md](TEKNIK-SERVIS.md).
- Kuralların ayrıntısı ve örnekler: [IS-KURALLARI.md](IS-KURALLARI.md)
  (9 Servis talebi, 10 Garanti, 28–32).
- Kararların nedeni: [KARARLAR.md](KARARLAR.md).
- E-postalar e-posta servisi kurulunca gider; o zamana kadar ilgili kaydın
  yazışmalarına "Gönderilmedi" olarak kaydedilir.

---

## A. Garanti kaydı

**+1 yıl (12 ay ek garanti; K-166):** Müşteri seçmez, formda kutu yoktur.
Yalnızca **Force serisi** makineye, iki koşul birlikte olunca kendiliğinden
eklenir: (1) faturadaki satıcı VKN bir **Force bayisinin** (Panel ›
Bayiler'de Force Bayi işaretli) ya da makine **Zenweld'in doğrudan
satışı** (SAP satış kaydında alıcı son kullanıcı: sitemizden, merkezden
ya da mağazadan satış); (2) kayıt fatura
(doğrudan satışta satış) tarihinden sonraki **30 gün içinde**. Force
serisinde formda koşulları anlatan not çıkar; sonuçta eklendiyse "Force
serisi +1 yıl garanti eklendi." yazar.

1. **Makine sitemizden satın alındı, müşteri siparişteki e-postayla kayıt
   yapıyor.**
   * Fatura istenmez; kayıt hemen onaylı olur.
   * Kayıt SAP satış tarihinden sonraki 30 gün içindeyse garanti kayıt
     gününden başlar; makine Force serisiyse +1 yıl kendiliğinden eklenir.
     30 günden sonraysa garanti satış tarihinden başlar, +1 yıl verilmez.
2. **Makine sitemizden satın alındı ama müşteri başka bir e-posta
   yazıyor.**
   * Kayıt alınmaz; müşteriye siparişteki e-postayla kayıt yapması söylenir.
   * Büyük/küçük harf farkı gözetilmez.
   * SAP kaydında sipariş numarası var ama o sipariş sitede bulunamıyorsa
     e-posta karşılaştırılmaz (mağaza satışı gibi).
   * Kontrolün çalışması için SAP kaydında site sipariş numarası gelmelidir
     (K-158; BT'den şart olarak istenecek). Gelmezse siteden satılan makine
     mağaza satışı gibi görünür ve e-posta karşılaştırılmaz.
3. **Makine merkez mağazadan (Zenweld'in doğrudan satışı) satın alındı.**
   * Fatura istenmez; kayıt hemen onaylı olur.
   * Hangi e-posta yazılırsa yazılsın kabul edilir.
   * 30 gün kuralı ve Force serisinin +1 yılı 1. maddedeki gibi SAP satış
     tarihine göre işler.
4. **Makine bayiden alındı; kayıt fatura tarihinden sonraki 30 gün içinde
   yapılıyor.**
   * Fatura yüklemek zorunlu; kayıt Fatura Kontrol'de onay bekler.
   * Garanti kayıt gününden başlar.
   * Makine Force serisi ve faturadaki satıcı VKN bir Force bayisininse +1
     yıl kendiliğinden eklenir (toplam 36 ay).
   * Force serisi ama satıcı Force bayisi değil (alt satıcı ya da Force
     olmayan bayi): +1 yıl yok (24 ay).
   * Force serisi olmayan makine Force bayisinden alınsa da +1 yıl yok.
5. **Makine bayiden alındı; kayıt 30 günden sonra yapılıyor.**
   * Fatura zorunlu; kayıt yine onay bekler.
   * Garanti fatura tarihinden başlar; Force bayisinin faturası olsa da +1
     yıl verilmez (formda "Force serisinin +1 yıl garantisi de verilmez."
     yazar).
6. **Seri numarası satış kayıtlarımızda yok.**
   * Müşteri modeli kendisi seçer.
   * Fatura zorunlu; kayıt Fatura Kontrol'e gider.
   * Fatura Kontrol'de "Seri numarası satış kayıtlarında yok" uyarısı
     çıkar.
7. **Seri numarası satış kayıtlarında var ama modeli sitede yok ya da
   yayından kalkmış.**
   * Müşteri modeli kendisi seçer.
   * Satış doğrudan müşteriye yapılmışsa fatura istenmez; bayiye
     satılmışsa fatura istenir.
   * Fatura Kontrol'de "SAP'taki kalem sitedeki bir ürünle eşleşmiyor"
     uyarısı çıkar.
8. **Aynı seri numarasıyla ikinci kez garanti kaydı.** Kabul edilmez: "Bu
   seri numarası daha önce kaydedilmiş."
9. **Fatura bilgisi eksik ya da hatalı.** Kayıt alınmaz, nedeni yazar:
   * fatura numarası boş;
   * fatura tarihi geçersiz ya da bugünden sonra;
   * satıcı VKN 10 hane değil (şahıs firmasında 11);
   * fatura dosyası yok, türü uygun değil (JPG, PNG, WebP ya da PDF) ya da
     10 MB'tan büyük (demo modunda 2 MB).
10. **Fatura Kontrol faturayı yetersiz buluyor ve yenisini istiyor.**
    * Neyin istendiği not olarak yazılmak zorunda; müşteri notu görür.
    * Müşteri yeni faturayı Garanti Sorgulama'dan, seri numarası ve
      kayıttaki e-postayla yükler. Yalnızca yeni fatura istenen kayda
      yüklenir.
    * Kayıt yeniden onaya düşer.
    * Garanti başlangıcı ve bitişi yeni fatura tarihine göre yeniden
      hesaplanır; +1 yıl da yeni faturaya göre: Force serisi, yeni
      faturadaki satıcı VKN Force bayisinin ve 30 gün içindeyse verilir,
      değilse düşer (panelde elle verilmiş +12 ay da).
11. **Fatura Kontrol faturayı reddediyor.**
    * Ret nedeni yazılmak zorunda; müşteri notu görür.
    * Garanti geçersiz olur; müşteri bunu Garanti Sorgulama'da ve Hesabım ›
      Garantilerim'de görür.
12. **Faturadaki satıcı, makinenin satıldığı bayiden farklı.** Fatura
    Kontrol'de uyarı çıkar ("alt satıcı olabilir"). Karşılaştırma SAP'taki
    bayinin VKN'siyle yapılır; bayi panelde kayıtlı olmasa da uyarı
    çalışır. Onaylama ya da reddetme kararı kontrolü yapanındır.
13. **Makineyi satan bayi panelde kayıtlı değil.** Makine paneldeki bir
    bayiye bağlanmaz (Seri Numaraları'nda bayi boş görünür); Fatura
    Kontrol'deki karşılaştırma 12. maddedeki gibi çalışır.
14. **Fatura Kontrol'ün diğer uyarıları** (karar yine kontrol edenin):
    * kayıttaki model SAP'taki modelle uyuşmuyor;
    * fatura tarihi makinenin Zenweld'den çıkışından önce;
    * aynı satıcının aynı fatura numarası başka bir kayıtta da var.
15. **Fatura Kontrol'ü kim yapar.** Yönetici (yönetim paneli) ve merkez
    servis (servis paneli). Yetkili servis yapamaz; faturayı yalnızca kendi
    talebinin sayfasında **Faturayı aç** ile görür.
16. **Eski kayıt.** 2.2'den önce faturasız yapılmış kayıt "Eski kayıt"
    görünür. Süresi içindeyse garantili sayılır; Fatura Kontrol'e girmez.
17. **Kaydı yapan site üyesi.** Kayıt e-posta eşleşmesiyle Hesabım ›
    Garantilerim'de görünür; Fatura Kontrol'ün kararı ve notu orada da
    görünür.
18. **Her garanti kaydında** Zenweld'e bildirim e-postası gider; faturası
    e-postaya eklenmez, panelden açılır.

---

## B. Servis talebi

1. **Talebin açılması.**
   * Seri numarası zorunlu. Satış kaydında varsa model oradan gelir; yoksa
     müşteri seçer.
   * İl 81 ilden seçilir; en az bir neden; gizlilik sözleşmesi onayı
     zorunlu.
   * Müşteriye "talebiniz alındı" e-postası, Zenweld'e bildirim gider.
2. **Makinenin açık talebi var** (aynı seri numarası; tamamlanmamış ve
   iptal edilmemiş).
   * Yeni talep açılmaz; müşteriye talebini Talep Durumu sayfasından ya da
     Hesabım › Servis Taleplerim'den izleyebileceği söylenir.
   * Formdaki faturayla garanti kaydı da açılmaz.
   * Servis de aynı makine için "elden gelen makine" kaydı açamaz.
   * Yönetici de aynı makinenin kapanmış bir talebini yeniden açamaz (C.6).
   * Seri numarasının yazılışı (büyük/küçük harf, boşluk) önemsizdir.
   * Talep tamamlanınca ya da iptal edilince aynı makine için yeni talep
     açılabilir (K-159).
3. **Atama.**
   * Talep en yakın servis noktasına kendiliğinden atanır: önce aynı ilçe,
     sonra aynı il, sonra en yakın mesafe.
   * Aday noktalar: Bayiler'de aktif ve "Yetkili Servis" rozetli olanlar ve
     merkez servis. Merkezin konumu girilmemişse merkez listenin sonunda
     kalır.
   * Atanan servise "yeni talep" e-postası gider; müşterinin kişisel
     bilgileri yoktur.
4. **Servis talebi üstlenmeden** müşterinin adını, telefonunu, e-postasını
   ve adresini görmez. Müşteri de servisin bilgisini servis üstlenince
   görür.
5. **Müşterinin garanti kaydı yok; talep formunda "Faturamı ekle"yi
   işaretliyor.**
   * Talep ile birlikte garanti kaydı da açılır.
   * Bayiden alınan ya da satış kayıtlarında olmayan makinede fatura
     istenir; kayıt Fatura Kontrol'de onay bekler ve bu makine listede öne
     alınır (servis bekliyor).
   * Zenweld'in doğrudan sattığı makinede (site ya da mağaza) fatura
     istenmez, yalnızca posta kodu; kayıt hemen onaylı olur, Fatura
     Kontrol'e gitmez.
   * Bu yoldan açılan kayıtta da +1 yıl aynı kuralla kendiliğinden
     hesaplanır (Force serisi; Force bayisinin faturası ya da Zenweld'in
     doğrudan satışı; 30 gün içinde). Kimse istemez (K-166).
   * Garanti kaydı alınamazsa (fatura eksik, e-posta siparişle uyuşmuyor)
     talep de gönderilmez.
   * Makinenin garanti kaydı zaten varsa kutu görünmez, fatura istenmez.
6. **Müşteri garanti kaydı yapmadan talep açıyor ve fatura da eklemiyor.**
   Makine garantisiz sayılır; iş garanti dışı olur.
7. **Garanti kaydı Fatura Kontrol'de onay bekliyor.** Servis işi
   "Garantili" seçemez; önce faturanın onaylanması gerekir.
8. **Faturası reddedilmiş (garanti geçersiz) ya da garanti süresi dolmuş
   makine.** Servis işi "Garantili" seçemez; iş garanti dışı olur, müşteri
   öder.
9. **Garantili makine, arıza nedeni garanti kapsamında** (ör. üretim
   hatası).
   * Müşteri hiçbir şey ödemez.
   * Zenweld servise parça bedelini ve listedeki bütün ücretlerin
     hakedişini öder: işçilik, kurulum ve yol.
   * Müşteri onayı gerekmez; servis işi doğrudan tamamlar.
   * Müşteriye "tamamlandı" e-postası gider: "İş garanti kapsamında
     yapıldı; sizden ücret alınmaz."
   * Müşteri garantili işin maliyet listesini görmez.
10. **Garantili makine, arıza nedeni kapsam dışı** (ör. aşınma, darbe,
    nem) **ya da garantiyi bozuyor** (ör. yetkisiz müdahale).
    * İş "Garantili" seçilemez; garanti dışı olur, müşteri öder; liste
      önce müşteriye onaya gider.
    * Engel iki yönlü: listede kapsam dışı nedenli parça varken "Garantili"
      seçilemez; "Garantili" seçiliyken kapsam dışı nedenle parça eklenemez
      (önce iş garanti dışına çevrilir).
11. **Garanti kararı verilmemiş iş.**
    * Maliyet listesi varsa iş tamamlanamaz; önce garantili mi garanti dışı
      mı seçilmeli.
    * Maliyet listesi boşsa (ör. ücretsiz bilgi verme) iş kararsız da
      tamamlanabilir; tutarı 0 olur.
12. **Garanti dışı iş, müşteri site üyesi.**
    * Servis ücret listesini onaya gönderir; müşteriye "ücret onayınızı
      bekliyor" e-postası gider.
    * Müşteri Hesabım › Servis Taleplerim'den (ya da durum sorgulamadan)
      onaylar; iş "İşlemde" olur.
    * Servis işi bitirir; müşteriye onayladığı tutarla "tamamlandı"
      e-postası gider.
13. **Garanti dışı iş, müşteri üye değil.**
    * Müşteri listeyi sitede talep no ve telefonunun son 4 hanesiyle görür.
    * Reddederse iş "İnceleniyor"a döner.
    * Servis listeyi değiştirip yeniden gönderebilir; müşteri onaylarsa iş
      sürer.
14. **Ücret onayı kuralları.**
    * Onay yalnızca garanti dışı işte istenir; liste boşsa onaya
      gönderilemez.
    * Onay beklerken liste, iş kaydı ve durum değiştirilemez. Servis bu
      sırada yalnızca müşteri adına karar işleyebilir ya da talebi iptal
      edebilir.
    * Müşteri yalnızca son gönderilen listeye karar verir; eski liste için
      "geçerli değil" yazar.
15. **Müşteri kararını telefonla ya da yüz yüze söylüyor.** Servis müşteri
    adına "onayladı" ya da "reddetti" işler; nasıl bildirildiği (telefonla /
    yüz yüze) seçilmek zorunda ve kayda yazılır.
16. **Müşteri onayladıktan sonra servis listeye kalem ekliyor ya da
    siliyor.** İş tamamlanamaz; değişen liste yeniden müşteriye onaya
    gönderilmeli.
17. **Müşteri ücreti reddetti, servis onarmadan iade ediyor.**
    * "Onarmadan kapat" yalnızca müşteri reddettikten sonra kullanılır;
      talep "İptal" olur.
    * Müşteri kapanış nedenini sitede görür; ayrı e-posta gitmez.
    * Bu işteki parçalar parça raporunda sayılmaz; analizde "onarılmadan
      kapandı" ayrı sayılır.
    * Müşteriden inceleme ya da arıza tespiti ücreti alınmaz.
18. **Talep başka bir nedenle iptal ediliyor** (ör. müşteri makineyi başka
    yerde tamir ettirdi).
    * Servis iptal ederken neden yazmak zorunda; ücret onayı beklerken de
      iptal edebilir (ör. müşteriye ulaşılamıyor). Yönetici de iptal
      edebilir.
    * Talep "İptal" olur; analizde "onarılmadan kapandı"dan ayrı sayılır.
19. **Müşteri talebini iptal etmek istiyor.** Sitede iptal edemez; servisi
    ya da Zenweld'i arar, servis ya da yönetici iptal eder.
20. **Atanan yetkili servis işi reddediyor ya da yanıt vermiyor.**
    * Ret nedeni yazmak zorunlu. Talep sıradaki en yakın servise geçer;
      reddeden servise aynı talep bir daha kendiliğinden atanmaz (yönetici
      elle atayabilir).
    * 24 saat yanıt yoksa yönetim panelinde ve servis panelinde uyarı çıkar;
      talep kendiliğinden başka servise geçmez.
    * Hiç servis kalmazsa talep "Talep alındı"ya döner; yönetici elle atar.
21. **Servis işi çözemiyor, merkez servise devrediyor.** Devir için talebi
    önce üstlenmiş olmak ve nedenini yazmak gerekir. Merkez servis talebi
    yeniden üstlenir; merkez servis kendine devredemez.
22. **Müşteri makineyi servise kendisi getiriyor (siteden talep açmadan).**
    Servis "elden gelen makine" kaydını kendisi açar; talep doğrudan
    servisin üstlendiği iş olur (atama ve üstlenme adımı yok). Makinenin
    açık talebi varsa kayıt açılmaz (2. madde).
23. **Yol ücreti.**
    * Yalnızca servis müşterinin adresine gittiyse eklenir (siteden açılan
      talepte de). Makine servise getirildiyse yol ücreti yok.
    * Servis tek yön mesafeyi yazar (0–2000 km, en çok bir ondalık); sistem
      gidiş-dönüş hesaplar. Km ücreti müşteri ve servis için aynıdır.
    * Yol ücreti listede bir kez olur. Google Maps bağlanınca mesafe
      kendiliğinden hesaplanacak.
24. **Kurulum ücreti.** Kurulum işinde modele göre kurulum ücreti eklenir;
    bir kez eklenir. Modelin kurulum fiyatı girilmemişse eklenemez
    ("Zenweld'e bildirin").
25. **İş kaydı.**
    * Teknisyen servis noktasının aktif listesinden seçilir; sonradan pasif
      olan teknisyenin adı eski kayıtta kalır.
    * İşçilik süresi 0–100 saat.
26. **Parça.**
    * Yalnızca talepteki modelde kullanılan parça eklenir; adet 1–99;
      değişim nedeni zorunlu.
    * "Diğer" nedeninde açıklama zorunlu.
    * Fiyat eklendiği andaki fiyattır; fiyat listesi sonradan değişse de
      satır değişmez.
27. **Durum sorgusunda yanlış deneme.** Üye olmayanın sorgusunda yanlış
    deneme sınırı var (veritabanı modunda); sınır dolunca bir süre doğru
    bilgiyle de sorgulanamaz.

---

## C. Servis paneli ve hesaplar

1. **Hesap açma.** Servis hesabını yönetici açar. Yetkili servis hesabı
   Bayiler'deki "Yetkili Servis" kaydına bağlıdır; merkez servis hesabında
   adres ve konum girilir.
2. **Askıya alınan hesap** giriş yapamaz; açık oturumu hemen kapanır.
3. **Şifre.** Sıfırlama bağlantısı hesabın e-postasına gider, bir kez
   kullanılır; şifre değişince bütün oturumlar kapanır. Yanlış şifre sınırı
   ve 12 saatlik oturum süresi var (veritabanı modunda).
4. **Kim neyi görür.** Yetkili servis yalnızca kendisine atanan talepleri
   görür. Merkez servis bütün talepleri görür ama yalnızca kendisine
   atananlarda işlem yapar ve müşteri bilgisini görür.
5. **Yetkili servis pasif yapılıyor.** Bayi kaydı pasif yapılırsa ya da
   "Yetkili Servis" rozeti kaldırılırsa ona yeni talep atanmaz. Üzerindeki
   açık talepler kendiliğinden başka servise geçmez; yönetici elle atar.
6. **Yönetici müdahalesi.**
   * Talebi herhangi bir noktaya atayabilir (o nokta daha önce reddetmiş
     olsa da).
   * Durumu değiştirebilir; "Ücret onayı bekleniyor"a getiremez (onu
     yalnızca servis yapar).
   * Servis noktası olmayan talebi servisin iş durumlarına (atandı,
     üstlendi, inceleniyor, işlemde) getiremez; önce atar.
   * "Servise atandı"ya geri alınca 24 saatlik süre yeniden başlar; "Talep
     alındı" atamayı kaldırır.
   * Tamamlanmış ya da iptal edilmiş talebi, makinenin başka açık talebi
     varken yeniden açamaz (bir noktaya atayarak ya da açık bir duruma
     alarak); mesajda diğer talebin numarası yazar. Tamamlandı ile İptal
     arasında geçiş serbesttir (K-159).
   * Onay kuralını aşıp "Tamamlandı" yapabilir.
   * Her işlem talebin değişiklik kaydına ve işlem kaydına yazılır.

---

## D. Kararı verilmemiş durumlar (bugünkü davranış)

Soruların kendisi ve sahibinin cevabı:
[TEKNIK-SERVIS.md › 9 Açık konular](TEKNIK-SERVIS.md#9-açık-konular).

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
   tamamlanabilir.
6. **Fatura Kontrol kararı e-postası.** Bugün reddetme ya da yeni fatura
   isteme kararında müşteriye e-posta gitmiyor; müşteri sorgulayınca
   görüyor.
7. **Garanti dışı işte ödeme.** Müşteri parayı servise öder; sistemde
   tahsilat, fatura ya da "ödendi" bilgisi yok.
8. **Pasif yapılan servisin açık talepleri.** Bugün kendiliğinden başka
   servise geçmiyor; yönetici elle atıyor.
