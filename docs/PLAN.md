# Plan — Canlıya Kadar Kalan İşler (Sıralı)

Son güncelleme: 2026-12-10.

Canlıya çıkana kadar kalan **bütün** işler burada, yapılacak sırayla.

- Ayrıntısı başka belgede olan iş burada tek satırdır ve ayrıntısına
  bağlantı verilir; aynı bilgi iki yerde yazılmaz.
- Yeni iş aynı commit'te buraya sırasıyla tek satır olarak yazılır;
  ayrıntısı [Y]'ye, SEO ya da hız işiyse [S]'ye de, teknik servis işiyse
  yalnızca [TS]'ye gider.
- Biten madde buradan ve ayrıntısının durduğu yerden silinir. SEO.md tam
  kayıttır: orada silinmez, yapıldı diye işaretlenir; TEKNIK-SERVIS.md'de
  `[x]` olur. Kural: CLAUDE.md › Belgeleri güncel tutma › Kalan işler
  (KARARLAR K-175).
- Kod değiştiren her iş gönderilmeden önce `code-reviewer` ile taranır;
  tarama bu dosyanın ve ayrıntı belgelerinin aynı commit'te
  güncellendiğini de denetler (K-168). Canlıya çıkmadan önce bütün kod
  bir kez baştan taranır (8 › 11).
- Ayrıntıların yeri:
  - **[Y]** [YAPILACAKLAR.md](YAPILACAKLAR.md)
  - **[S]** [SEO.md](SEO.md)
  - **[TS]** [TEKNIK-SERVIS.md](TEKNIK-SERVIS.md)
- **Kimi bekliyor:**
  - **Kod:** Claude yapar.
  - **Sahibi:** sizin kararınız, bilginiz ya da içeriğiniz.
  - **BT, SAP, Hukuk, Muhasebe:** ilgili kişi.
  - **SEO sohbeti:** SEO ve hız işleri o sohbette yapılır.

**Sıra:**

1. Kod işleri.
2. Kararlarınız.
3. Bülten.
4. İçerik ve bilgiler.
5. Tasarım.
6. SEO ve hız.
7. Şirketten öğrenilecekler.
8. Canlı sunucu ve bağlantılar.
9. Geçiş günü.
10. Canlıdan sonra.

4–7. aşamalar birbirini beklemez, birlikte yürüyebilir. 8. aşama 7'deki
cevaplara bağlıdır.

---

## 1. Kod işleri (karar beklemeyen) — Kod

1. **İş kuralları** (kod incelemesinin 4. parçası; ertelenen iş):
   - Fatura no 40 karakterden uzunsa hata versin; bugün sunucu sessizce
     kesiyor (`packages/data/src/warranty.ts`), sınır yalnızca tarayıcıda.
   - Tahmini komisyon kuralı ekrandan (`OrderDetailClient.tsx`)
     `packages/data`'ya alınır; IS-KURALLARI › 5'e "Kod" satırı ve test.
   - Eski garanti kuralı (`warrantyExpiryDate`, `warrantyExpiry`)
     kaldırılır; test `warrantyTerms`'e geçer (örnek veri geçti, K-176).
   - Kopyalar tek yere:
     - gün denetimi (`isDay` / `isValidDateKey`);
     - kuruş yuvarlaması;
     - sütun başlığı sadeleştirme;
     - sitede yeniden yazılan kurallar: `clampQuantity`, `minutesBetween`,
       havale son ödeme anı, iki yerdeki "Tamamlandı" denetimi.
   - Sayı alanları yalnızca rakam kabul etsin: bugün işçilik dakikasında
     "1e2" 6000, şema numarasında "0x10" 16 sayılıyor.
   - `service-work.ts`'teki iki tip zorlaması; büyük tipler
     (`Order.payment`, `ServiceRequest`) en sona.
   - **Tarih yardımcılarının testleri** (ertelenen iş): `toDateTimeLocal`,
     `fromDateTimeLocal`, `localDateKey`. `addMonthsToDate` bozuk girdide
     hata versin; bugün "NaN-NaN-NaN" döndürüp geçerli sayılıyor. Ay sonu
     davranışı 2 › 16'ya bağlı.
   - **Diğer eksik testler:**
     - `slugify`, posta kodu, `parseNumber` ("0.500", "12.500");
     - fatura numarasında i/I, doğrudan satış + eşleşmeyen ürün, yeni
       fatura tarihi;
     - örnek verinin kurallara uyması;
     - panel kuralları: `optionDefinitionError`, `categoryFiltersError`,
       `retailerDraftError`, `salesRepDraftError`, `eventDraftError`,
       `validLocation`, `orderItemsFromLines`.
   - Talep koduyla arama tek yardımcıda (ek not 5.3); 2 › 17'deki seri
     numarası kararıyla birlikte.
2. **Küçük kod işleri:**
   - İşlem Kaydı'nda "Görünüm" ve "Stok ayarı" kayıtlarının bağlantısı
     Mağaza Ayarları'nı açıyor; doğrusu Görünüm ve Stok ekranları
     (`lib/admin-log-labels.ts`; yalnızca veritabanı modunda görünür).
   - Favorilerim açılırken liste bir an boş görünüyor (eskiden beri).
   - Bayilik başvurusu e-postasında "Showroom var mı" ve "Servis
     kabiliyeti" formdan geldiği gibi "evet" / "hayir" yazıyor; panelde
     "Evet" / "Hayır" (`app/api/bayilik/route.ts`; eskiden beri).
   - Demo modunda depo stoğu satırı yoksa önbellek hiç tutmuyor
     (`packages/store/src/repo/warehouse.ts`).
   - Görsel betiklerine tür denetimi (`prepare-images`, `optimize-images`,
     `make-brand-images`).
   - Sitenin sunucu kodunda (`apps/zenweld-web/src/lib/server`) tarayıcı
     tipleri açık; kapatmak ayrı bir tür ayarı ister.
3. **Eksik ya da oynak olabilecek testler:**
   - **Demo deposu** (`packages/store`):
     - işlemlerin çoğunun birim testi yok;
     - `database.ts`'in tarayıcı yolu denenmiyor (sürüm farkı, bozuk
       kayıt, depo dolu, başka sekme);
     - ileri tarihle stok görünürlüğü.
   - **Veritabanı:** ana sayfanın işlem dışında çalışması, posta kutusunun
     aynı anda okunması, veritabanı kapalıyken uçların davranışı.
   - **Oynak olabilir:**
     - anasayfa testinde sabit 500 ms bekleme;
     - Hakkımızda'da sayfa kayması ölçümü;
     - panel videolarında gerçek dönüştürme (150 sn).

---

## 2. Kararlarınız ve onaylarınız — Sahibi

Her karar gelince kodu yapılır ve KARARLAR'a yazılır. Öneriler benim.
Başka aşamalardaki kararlar kendi yerinde yazılı (ör. SEO C1–C9 › 6, SAP
K-136 › 8).

**Ödeme ve kupon**

1. **Havale kuponu tüketebilir (K-85):** ödenmeyen havale siparişleri art
   arda verilerek toplam sınırı olan bir kupon tüketilebiliyor. Öneri: üye
   başına açık havale siparişi sınırı (ör. 2).
2. **Stok adetle karşılaştırılmıyor (K-82):** SAP'ta 1 adet varken 99
   adetlik sipariş alınıyor. Adet depo stoğuyla sınırlansın mı?
3. **KDV dahil fiyat tam liraya yuvarlanıyor:** siparişteki KDV tam %20
   tutmuyor. Örnek: KDV hariç 999.999 ₺ → müşteri 1.199.999 ₺ öder; %20
   ile 1.199.998,80 ₺ olurdu. Faturada ve SAP'ta esas tutar muhasebeye
   sorulsun mu?
4. **Kampanyasız fiyat kuruşlu kalabiliyor**, kampanyalı tam liraya
   yuvarlanıyor. Hangi yöne düzelsin, ya da böyle mi kalsın?
5. **Kartla ödemede "temsili" sağlayıcı canlı adreste de açık (K-97):**
   `ODEME_SAGLAYICI` boş kalırsa canlıda kartla sipariş para çekilmeden
   "ödendi" olur. Öneri: canlı adreste sağlayıcı temsiliyse kart kapansın,
   yalnızca havale kalsın.

**Üyelik ve güvenlik**

6. **Üyelikte e-posta doğrulaması yok (K-34, K-86):** başkasının
   e-postasıyla kaydolan, o kişinin garanti kaydını, faturasını ve kişiye
   özel kuponunu görüp kullanabiliyor. Öneri:
   - site hemen kullanılsın;
   - e-postaya bağlı bilgiler doğrulanana kadar kapalı kalsın;
   - kayıt mesajı e-postanın kayıtlı olduğunu ele vermesin.
7. **Hesap kilidi dışarıdan tetiklenebiliyor (K-94):** e-postayı bilen biri
   yöneticiyi panelden sürekli kilitli tutabilir. Öneri: kilit hesap +
   ziyaretçi adresi (IP) ile sayılsın; olmayan hesapta da aynı yanıt.
8. **Servis durum sorgusu (K-134):** ücret onayı gibi para sonuçlu işlem
   son 4 hane yerine müşteriye e-postayla giden tek kullanımlık
   bağlantıyla mı yapılsın?
9. **Ortam değişkenleri:** gizli anahtar olarak "1" kabul ediliyor;
   `VEKIL_SUNUCU_SAYISI` ve `IMAP_PORT` geçersizse sessizce varsayılana
   dönüyor.
   - Geçersiz değerde site hiç mi açılmasın, yalnızca o iş mi kapansın?
   - Anahtar en az kaç karakter olsun?
   - Öneri: yalnızca o iş kapansın ve nedenini söylesin; anahtar en az 32
     karakter.

**Teknik servis** (soruların ayrıntısı ve önerilerim [TS](TEKNIK-SERVIS.md)
› 9 › Sahibinden'de; modülün yapılacakları yalnızca orada durur, K-137)

10. Hesabı olmayan ya da askıdaki servise talep atanıyor (K-134).
11. Merkez, devralınan talebi reddedebiliyor.
12. Atamada iş kaydı, liste ve onay da taşınıyor (K-153).
13. Açık talebi olan bayi silinince talep servis noktasız kalıyor; demo
    modunda ayrıca silinmiş noktaya bağlı kalıyor (9.3; **ertelenen iş**).
14. Doğrudan satışta modeli müşteri seçiyor; kayıt kontrolsüz "Onaylı" ve
    +1 yıl alıyor (K-133, K-166).
15. Diğer açık sorular: garanti kararı sonradan değişirse, Fatura Kontrol
    reddinde e-posta, garanti dışı işte ödeme, onaydan sonra boşaltılan
    liste, pasif yapılan servisin talepleri, işçilik ve yol ücreti, değişim
    nedenleri (K-148, K-149), Garanti Koşulları, parça siparişi, 30 gün
    kuralı, öneriler (SAP seri numarası okuması başarısız olunca panelde
    uyarı; servis için önerilen ekler: makine geçmişi, fotoğraf, servis
    formu …).
    - Kararlar gelince (Kod): kodu, [TS](TEKNIK-SERVIS.md) › 11 Durumlar'daki
      senaryoları ve testleri ([TS](TEKNIK-SERVIS.md) › 9'daki liste).

**Tarih ve numaralar**

16. **Ay sonunda ay ekleme taşıyor (K-40):** 31.08.2026 + 6 ay →
    03.03.2027 (28.02.2027 olmalı). Öneri: ayın son gününe sabitlensin.
17. **Seri ve talep numarasında boşluk ve İ/I:** belge "önemsiz" diyor, kod
    "ZW 12" ile "ZW12"yi eşleştirmiyor. Öneri: kod düzeltilsin (tek
    yardımcı).

**Metinler ve görünüm**

18. **Arayüz metinlerinin yeri:** CLAUDE.md "metinler `tr.ts`'te" diyor;
    kural mesajları `packages/data`'da, panel metinleri ekranlarda.
    - Öneri: kural gerçek düzene göre yazılsın.
    - Kampanya rozetindeki "'e kadar" eki saatlerde yanlış düşüyor ("00:30'e
      kadar"; **ertelenen iş**). Öneri: "Bitiş: {tarih}". Rozetin metni de
      bu karara bağlı.
19. **"Anasayfaya Dön" mü "Ana sayfaya dön" mü** (**ertelenen iş**)? Panelde
    ve KARARLAR'da "Anasayfa" yaygın.
20. **Henüz canlıda olmadığını ima eden metinler (K-02).** Öneri: durumu
    söylemeyen metin.
    - Panelde: "site veritabanına bağlandığında", "kurulunca açılacak",
      "E-posta servisi bu sitede ayarlı olmadığı için".
    - Garanti Sorgulama'da: "Örnek sorgulama için: ZW250-2026-004821".
21. **Karşılama penceresi** her oturumun ilk sayfasında açılıyor (ödeme ve
    giriş dahil). Öneri: yalnızca anasayfada.
22. **Çerez bandı** bugün olmayan reklam ve analiz paylaşımını anlatıyor
    (K-49). Öneri: bugünkü duruma göre yazılsın.
23. **İngilizce ve katalog yazımı (K-114):** "Showroom", "Full Dijital",
    "Makinası", "online". Öneri: "Mağaza / Teşhir Salonu", "Tam Dijital",
    "Makinesi".

**SEO, erişilebilirlik ve veri**

24. **Ürünsüz kategori, grup ve bölümler aramaya açık (K-78):** site
    haritasındaki 147 adresin 55'i ürünsüz. Öneri: ürün gelene kadar
    `noindex` ve haritada yok.
25. **Menü bağlantıları sayfanın HTML'inde değil** ([S](SEO.md) › 16 ›
    B8.3): bağlantılar sayfada nerede dursun?
26. **Erişilebilirlik notlarının yeri:** SEO.md "kod tarafı yapıldı",
    YAPILACAKLAR "önerilen, zorunlu değil" diyor. Hangisi esas?
27. **`db:yukle guncelle` canlıda ödeme, banka, kargo ve ayar tablolarının
    üzerine yazıyor (K-91):** öneri: bunlar yalnızca eksikse eklensin.
28. **Kullanılmayan `next_record_number()` SQL fonksiyonu:** kayıt numarası
    hızıyla ([S](SEO.md) › 18 › 26) birlikte karar verilir.
29. **`apps/zenweld-web/next-env.d.ts` depodan çıkarılsın mı?** Next her
    derlemede kendisi yazıyor. Öneri: evet (dosya silineceği için
    soruluyor).

**Sonda ayrı ayrı konuşulacaklar** (K-106, K-107): her biri derin ayar
ister; o zamana kadar bugünkü düzen kalır.

- fotoğraflar ve belgeler ([Y](YAPILACAKLAR.md) › Görseller ve yüklenen
  dosyalar, Ürün fotoğrafları);
- SEO (6. aşama);
- kargo ([Y](YAPILACAKLAR.md) › Online satış 8–9);
- iade ([Y](YAPILACAKLAR.md) › İade talebi);
- SAP ayarları, stok kontrolü ve SAP'a sipariş kaydı ([Y](YAPILACAKLAR.md)
  › Zenweld depo stoğu, Bayi ve satıcı stokları; 8 › 5–6);
- API ayarları ([SUNUCU.md](SUNUCU.md); [Y](YAPILACAKLAR.md) ›
  Bağlantıların durumu);
- banka ve ödeme ayarları ([Y](YAPILACAKLAR.md) › Online satış 1, 9);
- e-postalar ([Y](YAPILACAKLAR.md) › Üyelik 1, Müşteriye e-posta
  bildirimleri).

**Onaylarınız ve küçük konular**

- Teknik servisin 2.3, 3, 4, 5 ve 7. aşamaları onayınızı bekliyor
  ([TS](TEKNIK-SERVIS.md) › Durum).
- Önceki konuşmalardan kalan küçük konular:
  - öneri: Bayilik başvurularına "E-posta gönder" kutusu;
  - öneri: yazışma satırında iç kimlik yerine kayıt numarası (SRV-…);
  - Hesabım'a "Değerlendirmelerim" eklensin mi?
  - Panel › E-posta menüde "Müşteriler ve Servis" altında kalsın mı?
  - Force sayfası: 4a ürün sayfalarındaki teknik değerler kataloğa
    uydurulsun mu; 4c Teknik Özellikler tablosundaki makine seçimi kalsın
    mı ("Makinası / Makinesi" 23'te);
  - panel formlarındaki kayıt hatası (#181): "Başla" demenizi bekliyor.
- Ertelenenler (yerleri): site içi aramanın hangi kelimede hangi sayfayı
  bulacağı (10), Force sayfasının panelden yönetimi, fotoğraf ve videolar
  (4), fotoğraf düzenleyici (5).

---

## 3. Adım 4 — Bülten — Kod (iki soruya cevap gelince)

- **Yapılacaklar:**
  - abone listesi;
  - alt bilgideki kutu gerçekten kaydeder;
  - Profil'de izin kutusu;
  - Panel › Bülten Aboneleri ve CSV İndir (Excel'de açılır);
  - İYS notu.
- **Cevabınızı bekleyen sorular:**
  1. Üyelerin bülten izni abone listesine taşınsın mı (tek liste)?
     Öneri: evet.
  2. Paneldeki yeri Müşteriler ve Servis › Bülten Aboneleri olsun mu?
- **Sonra** ([Y](YAPILACAKLAR.md) › Bülten ve İYS 1–3):
  - bülten servisi seçilince kayıtların oraya gönderilmesi;
  - izinlerin İYS'ye bildirilmesi;
  - her e-postada abonelikten çıkma.

---

## 4. Sizden gelecek içerik ve bilgiler — Sahibi

- **Ürün içeriği** ([Y](YAPILACAKLAR.md) › Ürün içeriği 2–7):
  - Force dışı ekipmanların gerçek açıklaması, teknik değerleri, kutu
    içeriği ve kılavuzu;
  - gerçek fiyatlar ve seçenek farkları;
  - ara paket uzunlukları;
  - SAP kodu verilmeyen 5 ürünün kodu;
  - plazma ürünlerinde "kesme/kesim";
  - örnek kampanya ve yorumların yerine gerçekleri.
- **Fotoğraflar** ([Y](YAPILACAKLAR.md) › Ürün fotoğrafları, Gerçek
  fotoğraflar — tam liste, Ürün grupları 1):
  - 15 ürün ve 4 soğutma hali;
  - blog kapakları ve etkinlik fotoğrafları;
  - anasayfa tanıtımındaki atölye fotoğrafı;
  - grup ve kategori kart görselleri;
  - fotoğraf boyutu ve kalitesi için standart;
  - gerçek fotoğraflar gelince görsel küçültme ve optimizasyon kararı
    hatırlatılır (K-102; [Y](YAPILACAKLAR.md) › Görsel optimizasyonu).
- **Jasic lazer kaynak ürünleri** (6 model; seçenekler, adlar, fotoğraf;
  [Y](YAPILACAKLAR.md) › Jasic).
- **Katalog** ([Y](YAPILACAKLAR.md) › Kategori filtreleri, Ürün grupları
  2–3):
  - filtre değerleri (Şebeke Voltajı, Amper, Güç) ve ürünlere eşlenmesi;
  - Güvenlik, Aksesuarlar ve Dolgu Metalleri kategorilerine filtre
    istenirse değişkenleri ([Y](YAPILACAKLAR.md) › Kategori filtreleri 3);
  - Lazer Aksesuarları ürünleri;
  - grup ve kategori tanıtım metinleri.
- **Force sayfası** ([Y](YAPILACAKLAR.md) › Force sayfası): panelden
  yönetim, profesyonel fotoğraf ve videolar, teknik değerler.
- **Anasayfa** ([Y](YAPILACAKLAR.md) › Anasayfa 1–6):
  - kurumsal tanıtım metni;
  - güven şeridine eklenecek bilgiler ve sayıların kontrolü;
  - Neden Zenweld? metinleri;
  - videoların ürünleri;
  - atölye fotoğrafı.
- **Yazılar ve belgeler:**
  - 6 blog yazısının gerçek metni ya da yayından kaldırılması
    ([Y](YAPILACAKLAR.md) › Blog);
  - Teklif Al formunun soruları;
  - SSS'deki yer tutucu cevaplar;
  - kullanım kılavuzu PDF'leri;
  - sertifikalar (CE, TSE, ISO) ve parti sertifikaları;
  - blog yazarı (gerçek kişi ve unvan);
  - gerçek müşteri yorumları ve referans işler (fabrika, tersane
    uygulama fotoğrafları; [S](SEO.md) › 16 › 5);
  - Hakkımızda'daki fabrika alanı;
  - sosyal medya adresleri.
- **Teknik servisin gerçek verisi ve canlıdan önce panelden
  girilecekler** (yedek parça Excel'i; her modelin patlak şemaları,
  şemalardaki parçaların adları ve fiyatları (K-147); değişim nedenleri, Garanti Koşulları, gerçek servis hesapları, bayi VKN'leri ve
  servis noktalarının konumları):
  [TS](TEKNIK-SERVIS.md) › 9. Ardından **6. aşama (Parça siparişi)**.

---

## 5. Tasarım — Sahibi

([Y](YAPILACAKLAR.md) › Sitenin tasarımı)

- Sitenin tasarımı (renk, yerleşim, yazı tipi, efektler).
- Renk kontrastı ([S](SEO.md) › 18 › 20).
- Menüdeki grup simgeleri (K-161; bugünkü 12 simge geçici).
- Görsel düzenleyici ve sayfa görsellerinin panelden değişmesi.
- Ardından tarayıcı testleri ve kabul kontrol listesi.
- Sonra hız ölçüm turu 2: madde 1, 2, 5, 7, 8 ve 10 yeni tasarıma göre.

---

## 6. SEO ve hız — SEO sohbeti

(ayrıntı [S](SEO.md) › 16 ve 18; [Y](YAPILACAKLAR.md) › SEO)

- **B8 · Kod incelemesinden gelen teknik işler:**
  - **B8.1** (öncelikli, canlıdan önce): site adresi "https://" olmadan
    yazılırsa sayfalar ve derleme çöküyor;
  - B8.2 bulunamayan sayfa 404/noindex;
  - B8.3 menü bağlantıları (karar 2 › 25);
  - B8.4 kapaksız video;
  - B8.5 yapısal veride elle KDV;
  - B8.6 SEO.md'deki eski bilgiler.
- **A1–A8 · Sayfa sayfa düzenleme:**
  - A1 ad, başlık ve link kalıbı;
  - A2 ürün sayfaları;
  - A3 kategoriler ve gruplar;
  - A4 anasayfa, bölümler ve Force;
  - A5 sabit sayfalar;
  - A6 mevcut yazılar;
  - A7 yeni içerik;
  - A8 iç bağlantılar.
- **B6 · B7:**
  - B6: analiz kodu (Google Analytics 4) ve çerez onayı; çerez ayarları
    penceresi ([Y](YAPILACAKLAR.md) › Çerezler 1–3);
  - B7: sayfa içi teknik denetim (tek H1, başlık sırası, açıklama, alt
    metin);
  - yeni fotoğraflarda alt metne görünüm.
- **Hız** ([S](SEO.md) › 18):
  - 13 dış kaynaklar ilk açılışta inmesin;
  - 15 sepet sunucuda;
  - kod incelemesinden gelen 21–50:
    - en büyük kazanç 33: veritabanı modunda her sayfaya gömülen katalog;
    - 35 şerit kopyası, 39 mega menü, 47 görsel küçültme ucu, 48 nginx
      önbelleği;
    - 49–50 test ve derleme süresi;
    - diğerleri sorgu, panel ve bileşen maliyetleri;
  - 12 kullanılmayan kod (2 yapılınca yeniden ölçülür);
  - 14 sunucu ayarları (ilk bayt, sıkıştırma, HTTP/2, sayfa önbelleği; BT,
    tur 4);
  - 17 sayfanın çizimini bekleten CSS (yeniden denenir);
  - 18 eski tarayıcılar için ek kod (Next.js güncellemelerinde);
  - 19 sayfanın kodunu çalıştırma süresi (7 ile izlenir);
  - LCP 2,5 sn ve kilitlenme 0,2 sn hedefi;
  - 4 her işten sonra ölç ve kaydet; 11 her turda Lighthouse denetimi;
  - ölçüm turları 3 (gerçek fotoğraflardan sonra), 4 (deneme sunucusu) ve
    5 (canlı).
- **Yapısal veri:**
  - videoların video sonuçlarında çıkmaması bulgusu (C8);
  - teslim süresi ve iade kargo ücreti (C5);
  - barkod (GTIN; C6);
  - Search Console › Geliştirmeler.
- **İçerik:**
  - 31 üründe örnek metin;
  - blog takvimi (ayda 2–4; konular [S](SEO.md) › 13);
  - Google İşletme Profili açıklamaları (İstanbul ve İzmir; [S](SEO.md) ›
    16 › 8);
  - sitedeki bütün yazıların denetimi;
  - ürün kullanım videoları;
  - iç bağlantılar.
- **Kampanya başlangıç ve bitişinde ürün sayfasının yenilenmesi**
  ([Y](YAPILACAKLAR.md) › SEO alanları 1).
- **Kararlarınız** ([Y](YAPILACAKLAR.md) › SEO › C):
  - C1 anti-spatter satılacak mı;
  - C2 ad, başlık ve link kalıbı;
  - C3 ürün gamı fırsatları;
  - C4 Search Console doğrulaması (DNS);
  - C5 teslim süresi ve iade kargo ücreti;
  - C6 barkod;
  - C8 her videoya kendi sayfası;
  - C9 yönlendirme listesindeki iki eşleştirme: eski Arc 200 ve Arc 200S
    ForceArc 200'e mi gitsin (bugün MMA kategorisine), eski Ultimate 400
    ACDC'nin iPanel'e gitmesi onaylanıyor mu ([S](SEO.md) › 15).

---

## 7. Şirketten öğrenilecekler

(kişiye göre; [Y](YAPILACAKLAR.md) › 2)

- **BT:**
  - sunucu: yeri ve KVKK; kim kuracak; deneme ortamı; derlemede
    veritabanı erişimi; tek mi çok mu sunucu;
  - alan adı: DNS'i kim yönetiyor;
  - veri: PostgreSQL'in yeri ve ayarları; yedekler; dosya ve belgelerin
    yeri;
  - araçlar: ffmpeg; zamanlayıcı; izleme;
  - bağlantılar: SAP'a ağ erişimi; bot koruması ve istek sınırı; alt alan
    adlarının https'i;
  - ayarlar: sunucu ayarlarını kim girer;
  - e-posta: servisi (Resend); gönderen adres; info@zenweld.com'u kim
    okur, hangi sağlayıcıda.
- **SAP danışmanı:**
  - kurulum: sürüm ve veritabanı; Service Layer; test şirketi;
  - stok: "kullanılabilir stok" görünümü; depolar; kodların birebir
    aynılığı (K-72); okuma yolu;
  - sipariş: satış siparişi API'si; cari; KDV dahil mi hariç mi, kargo
    ve vade satırı; ödeme kesinleşince aktarım; başarısız aktarımı kim
    izler; faturayı SAP mi keser; ekip elle girmeyi bırakacak mı; site
    sipariş numarası (şart, K-158);
  - seri numaraları: görünüm; alıcı türü; iade edilip yeniden satılan
    makine; site sipariş numarası kolonu; geçmiş satışların tarihi.
- **Ödeme kuruluşu:**
  - hangi kuruluş;
  - 3D Secure sayfası;
  - üye işyeri numaraları ve anahtarlar;
  - taksit programları;
  - para iadesi;
  - gerçek IBAN'lar ve ödeme süresi.
- **Muhasebe:**
  - e-Fatura / e-Arşiv yazılımı;
  - saklama süreleri;
  - kurumsal fatura bilgileri;
  - kargo ve vade farkının faturada gösterimi;
  - KDV yuvarlaması (2 › 3).
- **Kargo:**
  - firmalar;
  - takip adresleri;
  - API;
  - ücret yapısı;
  - iade kargo kodu.
- **Hukuk ve KVKK:**
  - sözleşme ve yasal metinler;
  - kurumsal alıcıya 14 gün iade (K-65);
  - ETBİS ve MERSİS;
  - yurt dışı sunucu;
  - yazışmaların saklama süresi;
  - hesap silmede saklanacaklar;
  - çerezler;
  - İYS;
  - Force yetkilileri (K-164);
  - garanti faturası görselinin ve servis kayıtlarının KVKK metinleri ve
    saklama süresi ([TS](TEKNIK-SERVIS.md) › 9);
  - AB'ye satış.
- **Satış ve müşteri hizmetleri:**
  - iade süreci;
  - form e-postalarının alıcıları;
  - panel kullanıcıları;
  - anti-spatter;
  - müşteriye gidecek e-postalar.
- **Pazarlama:**
  - gerçek fotoğraflar ve değerler;
  - fotoğraf standardı;
  - Search Console ve Analytics hesapları;
  - bülten servisi;
  - İzmir fabrikasının alanı;
  - sosyal medya adresleri.

---

## 8. Canlı sunucu ve bağlantılar

([Y](YAPILACAKLAR.md) › 1'deki tablo, sırasıyla)

1. **Canlı sunucu ve veritabanı** — BT, Kod:
   - **Canlı sunucu ve Vercel temizliği:**
     - oturum çerezinde `Secure`;
     - `DATA_SOURCE` yanlışsa hata;
     - site yalnızca 127.0.0.1'i dinler, nginx başlıkları;
     - derlemede veritabanı erişimi;
     - Vercel'e özel parçaların kaldırılması.
   - **Veriyi canlıya taşıma:**
     - `db:migrate`, `db:yukle canli`, `yonetici:olustur`;
     - işlem kaydı temizliği.
   - **Veritabanı kalanları:**
     - katalog önbelleği;
     - süreye bağlı yenileme;
     - form kayıtlarının saklama süresi;
     - "doğrulanmış alıcı";
     - panel ana sayfasının okuması.
   - **Güvenlik başlıkları:**
     - HSTS'te alt alan adları;
     - satır içi kod izni;
     - görsel adresleri;
     - yeni dış servisler;
     - Vercel araç çubuğu;
     - hata sayfalarında HSTS.
   - **Next.js 16** ([Y](YAPILACAKLAR.md) › Next.js 16):
     - canlıdan önce güvenlik taraması tekrarlanır;
     - TypeScript 7, ESLint 10, read-excel-file 9 ve drizzle-kit 1.0
       hazır olunca denenir;
     - yeni önbellek yöntemi (Cache Components): sizin kararınızla ayrı iş;
     - kapatılan `react-hooks/set-state-in-effect` kuralı, tarayıcı
       deposunu okuyan bileşenler yeniden yazılınca açılır.
   - **Yol ücreti için Google Maps** — Sahibi, BT, Kod: Google Cloud
     hesabı ve anahtarı sunucuya girilince müşterinin adresinden servis
     noktasına karayolu km'si hesaplanır; o zamana kadar servis km'yi
     elle yazar (K-150; [TS](TEKNIK-SERVIS.md) › 8 › 5).
2. **E-posta servisi ve posta kutusu** — BT:
   - Resend, DNS doğrulaması ve anahtar;
   - posta kutusunun bağlanması;
   - ilk e-postada denetim;
   - metinler, ekler, saklama süresi ([Y](YAPILACAKLAR.md) › E-posta 1–5).
3. **Müşteriye e-postalar** — Sahibi, sonra Kod:
   - sipariş onayı ve sözleşme (yasal zorunlu);
   - havale hatırlatma, kargo;
   - teklif, servis, garanti ve iade durum bildirimleri (garantide Fatura
     Kontrol'ün ret ve yeni fatura isteme kararı: [TS](TEKNIK-SERVIS.md) ›
     8 › 2);
   - servis e-postaları: metinler, durum e-postası, servis hesaplarının
     adresleri, servis noktalarının konumu ([TS](TEKNIK-SERVIS.md) › 9).
4. **Gerçek ödeme** — Sahibi, Kod:
   - **Online satış 1–10:**
     - kuruluş ve 3D Secure; ödeme iki adıma ayrılır (sipariş önce
       "ödeme bekleniyor" kaydedilir, kuruluşun dönüşü kesinleştirir).
       Bu, bugünkü riski de kapatır: tahsilat siparişin kaydından önce
       yapıldığı için kayıt o arada hata verirse (ör. ürün o anda
       silindiyse) çekilen paranın izi kalmıyor
       ([SUNUCU.md](SUNUCU.md) › Kartla ödeme › Canlı için 6);
     - hukuk metinleri, ETBİS, e-Fatura;
     - bildirimler ve Resend;
     - havale iptal işi;
     - kargo entegrasyonu;
     - gerçek değerler;
     - ziyaretçi verileri.
   - **Kuponlar 1–2:** kaba deneme sınırı; kişiye özel kupon.
   - **İade 1–4:**
     - kurumsal alıcıya göre metinler;
     - ürünün geri gönderilmesi;
     - para iadesi;
     - süreç.
5. **SAP stok bağlantısı** — SAP, Kod:
   - SAP'tan okuyan kaynak;
   - zamanlayıcı.
6. **SAP satış siparişi aktarımı** — SAP, Kod ([Y](YAPILACAKLAR.md) ›
   Zenweld depo stoğu 2, 4–8):
   - aktarıcı;
   - iptal ve iadenin SAP'a bildirilmesi;
   - paneldeki sayılar;
   - aktarım açılacak mı (K-136);
   - seri numarası okuma (K-132);
   - seçeneksiz üründe uzunluk ekli kod;
   - SAP ve bayi kodları kararı: sitede türetilen kodlar (ör. torç
     uzunluğu ekli `-4M`) SAP'ta da açılacak mı; bayinin tek SAP kodu
     birden çok seçeneğe sayılsın mı ([Y](YAPILACAKLAR.md) › Ürün
     seçenekleri 3).
7. **Form güvenliği** — Kod:
   - **Formlar 1–3:** istek sınırı; bot koruması; bildirim ucu.
   - dosya yükleme ucu `Content-Length` yoksa boyutu gövdeyi okuduktan
     sonra denetliyor;
   - bot tuzağına düşen her istek e-posta kaydına satır yazıyor;
   - web sunucusunun uç bazında istek sınırı ve zaman aşımları
     ([Y](YAPILACAKLAR.md) › Görseller 3).
8. **Dosya deposu** — Sahibi, BT:
   - deponun yeri ve yedeği;
   - kullanılmayan dosyaların temizliği;
   - video hazırlama aracı (ffmpeg);
   - videoların ürünleri;
   - yüklenen stok dosyalarının saklanması ve günlük yenileme
     ([Y](YAPILACAKLAR.md) › Bayi ve satıcı stokları);
   - görsel küçültme ve optimizasyon kararı hatırlatılır (K-102).
9. **Hukuk ve muhasebe** — Hukuk, Muhasebe:
   - yasal metinler;
   - ETBİS doğrulama kodu ve gerçek MERSİS no ([Y](YAPILACAKLAR.md) ›
     Satıcı bilgileri);
   - KVKK saklama süreleri;
   - e-Fatura;
   - **hesap silme 1–9:** yasal saklama, diğer kayıtlar, yorumlar,
     garanti, açık işler, yeniden üyelik, bülten izni, kopyalar, iz
     kaydı;
   - Tanımlama Bilgisi Ayarları penceresi.
10. **Gerçek içerik ve değerler** — Sahibi (4. aşama).
11. **Canlıya hazırlık (kod)** — Kod, BT:
    - zamanlanmış işler: havale iptali, işlem kaydı temizliği, kampanya
      yenilemesi;
    - hata izleme;
    - yedekten geri dönme denemesi;
    - performans ve güvenlik testleri;
    - hız ölçüm turu 4;
    - örnek verinin koddan kaldırılması;
    - görsel optimizasyonu kararı son kez hatırlatılır (K-102);
    - şifre sıfırlama e-postasının konuşulması ([Y](YAPILACAKLAR.md) ›
      Üyelik 1);
    - bütün kodun baştan taranması: `code-reviewer` (hata) ve
      `/security-review` (güvenlik); bulgular düzeltilip yeniden taranır
      (K-168).

---

## 9. Geçiş günü — BT, Sahibi

([S](SEO.md) › 16 › 10; sıra önemli)

1. Sitenin adresi `https://zenweld.com` yapılır (`NEXT_PUBLIC_SITE_URL`),
   site derlenir; site arama motorlarına açılır.
2. 85 eski adresin 301'i denenir.
3. `www` ve `http` adresleri tek adrese yönlenir; eski sitenin ikinci
   adresi `zenweld.vercel.app` kapatılır ya da yönlendirilir.
4. Search Console'a site haritası bildirilir; ana sayfalar için dizine
   ekleme istenir; Bing Webmaster Tools.
5. İlk iki hafta her gün Search Console › Sayfalar'da hata ve 404 kontrolü.
6. Kabul kontrol listesi canlı adreste denenir; Vercel'deki demo
   kaldırılır. **Bu adım bitince canlıdayız.**

---

## 10. Canlıdan sonra ve isteğe bağlı

- **Ölçüm ve izleme:**
  - hız ölçüm turu 5;
  - Search Console ve Önemli Web Verileri ayda bir;
  - Merchant Center;
  - sıralama izleme ([S](SEO.md) › 16 › 9);
  - SEO analizinin üç ayda bir tekrarı, Search Console'un gerçek
    verisiyle ([S](SEO.md) › 17).
- **Site dışı ve yerel SEO** ([S](SEO.md) › 16 › 7–8):
  - bayi sitelerinden bağlantı;
  - online satıcıların ürün adları;
  - Jasic distribütör bağlantısı;
  - fuar sayfaları;
  - basın bültenleri;
  - sosyal medya;
  - Google İşletme Profili;
  - ad, adres ve telefonun her yerde aynı yazılması;
  - il adları;
  - yorum toplama.
- **İleride yapılacak özellikler** ([Y](YAPILACAKLAR.md) › İleride):
  - Ürün Seçici ve site içi arama (en son);
  - ürün önerileri 1–9;
  - bayilik başvurusundan bayi açma;
  - Zenweld–bayi B2B;
  - müşterinin siparişi iptal etmesi;
  - KVKK başvuru formu (2b);
  - Bağlantılar ekranı (öneri);
  - ürün karşılaştırma;
  - ayrı ürünü seçeneğe dönüştürme ekranı;
  - seçeneksiz üründe tek varyant (öneri);
  - menü düzeni ve sayfalar (K-102);
  - yöneticinin kendi şifresini değiştirmesi.
- **Önerilen, zorunlu değil:**
  - erişilebilirlik ("İçeriğe atla", klavye odağı, dokunma alanları);
  - görsel optimizasyonu (`next/image`).
