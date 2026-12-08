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

**Kısaltmalar:** *Doğrudan satış* = SAP satış kaydında alıcı son kullanıcı
(sitemizden, merkezden ya da mağazadan satış; sitemizin siparişleri de
SAP'a gider). *Bayiye satış* = SAP satış kaydında alıcı bayi. *Force
bayisi* = Panel › Bayiler'de Force Bayi işaretli bayi (pasif olsa da).

---

## A. Garanti kaydı

### A.1 Sistemin kararı (sırayla)

1. **Seri numarası daha önce kaydedilmiş mi?** (büyük/küçük harf ve boşluk
   önemsiz) Evet → kayıt alınmaz: "Bu seri numarası daha önce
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

### A.2 Durumlar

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

### A.3 Fatura Kontrol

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

### A.4 Kayıt açıldıktan sonra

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

---

## B. Servis talebi

### B.1 Talebin açılması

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

### B.2 Atama ve yanıt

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

### B.3 Durumlar ve kim ne yapabilir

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

### B.4 Garanti kararı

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

### B.5 İş kaydı ve maliyet listesi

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

### B.6 Ücret onayı ve tamamlama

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

### B.7 İptal ve kapanış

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

### B.8 Müşterinin gördüğü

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
