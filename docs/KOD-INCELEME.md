# Kod İncelemesi ve İyileştirme

Bütün kodun (site, panel, teknik servis, paketler, testler, betikler)
baştan incelenip iyileştirilmesi. Sahibinin isteği; bültenden önce yapılır.
Geçici dosyadır: iş bitince silinir; başka belgeler buna bağlantı vermez.

## Nasıl işler

- **Tarama ve düzeltme:** bütün parçalar (aşağıda 0–12) taranır, bulgular
  buraya yazılır ve sahibine gösterilir. Sahibinin isteğiyle düzeltmeler
  tarama sürerken başladı: önem sırasıyla yapılır, kalan taramaların
  baktığı dosyalara o tarama bitince dokunulur; her düzeltme için ayrıca
  onay istenmez.
- Bu dosya bu işin **yapılacaklar listesidir**. Bir madde düzeltilip test
  edilip gönderilince buradan **silinir**; ne yapıldığı commit mesajında
  yazar. "Sıradaki parçalar", "Sahibinin kararını bekleyenler" ve
  "Bulgular" boşalınca iş biter.
- Bulunan her şey uygulanır; seçim yapılmaz.
- KARARLAR'daki bir karara dokunan bulgu kendiliğinden düzeltilmez;
  "Sahibinin kararını bekleyenler"e yazılır. Sahibi karar verince ona göre
  uygulanır (karar değişirse KARARLAR'a işlenir).
- Her bulgu kodla kanıtlanır ve şöyle yazılır: önem (**Kritik** /
  **Yüksek** / **Orta** / **Düşük**), dosya ve satır, ne olunca ne bozulur,
  önerilen düzeltme.
- Düzeltmeler önem sırasıyla yapılır. Her düzeltmeden sonra typecheck,
  lint, birim testleri, `test:db`, derleme ve iki modda tarayıcı testleri
  çalışır; ilgili belgeler aynı commit'te güncellenir; commit, gönderim ve
  Vercel kontrolü (CLAUDE.md).
- **Hız:** koddaki hız sorunları ve hata olmasa da hızı artıracak kod
  iyileştirmeleri yapılır. Sayfa hızı ölçümleri (Lighthouse vb.) tasarım
  ve yeni özellikler bitince yapılır (sahibinin kararı). Veritabanı,
  sunucu, ödeme (POS), kargo gibi kodlar ayrıntılı taranır.
- **Belgeler (sahibinin kuralı; bu işin tamamı için):** inceleme notları,
  plan ve bulgular yalnızca bu dosyaya yazılır. Düzeltmelerde:
  - Belgede yazanı geri getiren hata düzeltmesi diğer belgelere yazılmaz;
    madde buradan silinir, ne yapıldığı commit mesajında yazar.
  - Yeni bir davranış, kural, ayar ya da tablo eklenirse ilgili belgesi
    (CLAUDE.md › Belgeleri güncel tutma) aynı commit'te güncellenir; hız
    işinde SEO.md › 18'deki kayıt. Değişiklik sahibine gösterilir.
  - Yapılan iş belgeyle uyuşmazsa belge sahibinin kararlarına göre
    güncellenir; bir kararı değiştirecekse önce sahibine sorulur.

## Yöntem ve kaynaklar

- **Hata avı:** `code-reviewer` skill'i (`.claude/skills/code-reviewer`):
  hata türleri, her bulguyu kodla kanıtlama, önem derecesi. Bütün kod
  incelendiği için "yalnızca değişikliğe bak" sınırı uygulanmaz; eski
  sorunlar da yazılır.
- **Güvenlik:** `/security-review`. **Sadeleştirme ve verim:** `/simplify`'ın
  baktığı konular (tekrar, gereksiz karmaşıklık, verim).
- **Katalogdan kontrol listeleri** (projeye kurulmadı; gerektiğinde
  `davila7/claude-code-templates` deposunun `592c28d` commit'inden,
  `cli-tool/components/` altından okunur):

| Konu | Kaynak |
|---|---|
| API yolları ve yetki | `agents/security/api-security-audit.md` (OWASP API Top 10 2023; uç listesi) |
| React ve Next.js hızı | `skills/development/react-best-practices` (Vercel; 45 kural) |
| Veritabanı | `skills/development/postgres-best-practices` (Supabase; 30 kural) |
| Sayfa hızı, erişilebilirlik, genel kalite | `skills/development/core-web-vitals`, `performance`, `accessibility`, `web-quality-audit` |
| Ölü kod, karmaşıklık, tekrar, test boşluğu | `skills/development/technical-debt-auditor` |
| Tarayıcı testleri | `skills/development/e2e-testing-patterns` |

## Her parçada bakılan konular

1. **Doğruluk:** fiyat, KDV, taksit, kupon, stok; parada yuvarlama; tarih
   ve saat dilimi; boş, eksik ve sınır değerler; iki modun aynı sonucu
   vermesi (K-110).
2. **Güvenlik:** her API yolunda yetki; başkasının kaydına erişim; girdi
   denetimi; SQL ve HTML enjeksiyonu; dosya yükleme; deneme sınırı; şifre,
   oturum çerezi, CSRF; yönlendirme; gizli anahtarların tarayıcıya
   sızmaması; cron anahtarları; POS dönüşü; kayıtlarda kişisel veri;
   güvenlik başlıkları.
3. **Veri:** birlikte yazılması gerekenlerin tek işlemde olması; aynı anda
   gelen isteklerin çakışması; indeksler; gereksiz tekrarlanan sorgular;
   şema, geçiş betikleri ve VERITABANI.md uyumu; işlem kaydı.
4. **Hata yönetimi ve dış servisler:** yutulan hatalar, unutulmuş `await`;
   SAP, POS, e-posta, posta kutusunda zaman aşımı, yeniden deneme, aynı
   işin iki kez yapılmaması.
5. **Hız:** gereksiz tarayıcı bileşenleri, JavaScript boyutu, görseller,
   yazı tipleri, önbellek, sorgu sayısı, gereksiz yeniden çizim.
6. **Erişilebilirlik ve ekran:** etiketler, klavye, odak, kontrast, ekran
   genişlikleri.
7. **Teknik SEO:** başlık ve açıklama, canonical, site haritası, robots,
   yapılandırılmış veri, yönlendirmeler.
8. **Kod kalitesi:** tekrar ve ölü kod, çok uzun dosyalar, tip kaçamakları
   (`as`, `!`, `any`), `tr.ts` dışındaki arayüz metinleri, "Demo" yazısı
   (K-02).
9. **Testler:** kuralların testi var mı; başarısız olamayan, oynak ve saate
   bağlı testler; yetkisiz erişim testleri; testlerin hızı ve tekrarı.
10. **Yapılandırma ve paketler:** next.config, tsconfig, ortam
    değişkenleri, Vercel ve cron; açığı olan, eskimiş, kullanılmayan
    paketler.
11. **Belge ve kod uyumu:** uyuşmazlık sahibine söylenir.
12. **Canlıya hazırlık:** kayıt (log), hata izleme, yedekleme
    (YAPILACAKLAR › Canlıya giden yol ile karşılaştırılır).

## Sıradaki parçalar (riskten aza)

0. **Otomatik tarama:** yapıldı; sonuçlar aşağıda (0.1–0.6). Sayfa hızı
   ölçümü bu işte yapılmaz; tasarım bitince yapılır (sahibinin kararı).
1. **Ödeme ve sipariş:** tarandı; bulgular aşağıda (1.1–1.10).
2. **Giriş, oturum ve yetki; API yolları:** tarandı; bulgular aşağıda
   (2.1–2.7).
3. **Veritabanı katmanı:** tarandı; bulgular aşağıda (3.1–3.11).
4. **İş kuralları:** tarandı; bulgular aşağıda (4.1–4.12).
5. **Formlar, dosyalar, e-posta, zamanlanmış işler:** tarandı; bulgular
   aşağıda (5.1–5.13).
6. **Teknik servis modülü:** tarandı; bulgular aşağıda (6.1–6.8).
7. **Yönetim paneli ekranları:** tarandı; bulgular aşağıda (7.1–7.16).
8. **Site sayfaları ve bileşenleri:** tarandı; bulgular aşağıda
   (8.1–8.12).
9. **Demo modu** (`packages/store`): tarandı; bulgular aşağıda (9.1–9.7).
10. **Küçük paketler** (`ui`, `utils`, `i18n`, `auth`): tarandı; bulgular
    aşağıda (10.1–10.4).
11. **Testler ve betikler:** tarandı; bulgular aşağıda (11.1–11.12).
12. **Yapılandırma, paketler ve güvenlik başlıkları:** tarandı; bulgular
    aşağıda (12.1–12.10).

## Sahibinin kararını bekleyenler

1. **Havale siparişleri kuponu tüketebilir (K-85):** kupon havale
   siparişinde de verildiği anda kullanılmış sayılıyor. Toplam kullanım
   sınırı olan ama kişi başı sınırı olmayan bir kuponu tek üye, ödemediği
   havale siparişlerini art arda vererek tüketebilir; hak ancak ödeme
   süresi dolunca geri gelir. Her sipariş ayrıca bildirim e-postası
   gönderir. Üye başına açık havale siparişi sınırı (ör. 2) konsun mu?
2. **Kişiye özel kupon ve e-posta doğrulaması (K-86):** kupon e-postaya
   bağlı; üyelik kaydında e-posta doğrulanmıyor
   (`packages/auth/src/server/accounts.ts:132`, hesap hemen etkin). O
   e-postayı bilen biri onunla ilk kaydolursa kuponu kullanır. Kayıtta
   e-posta doğrulaması 2. parçada ayrıca ele alınacak.
3. **Stok adetle karşılaştırılmıyor (K-82, IS-KURALLARI › 20):** SAP'ta 1
   adet varken 99 adetlik sipariş alınabiliyor; kartla ödenen sipariş
   ödenmiş sayılıyor. Gerçek tahsilat başlayınca iade yükü doğar.
   Siparişte adet, depo stoğuyla sınırlansın mı?
4. **KDV dahil fiyat tam liraya yuvarlanıyor (IS-KURALLARI › 1):**
   siparişteki KDV (KDV dahil − KDV hariç) tam %20 etmiyor; ör. KDV hariç
   999.999 ₺ → müşteri 1.199.999 ₺ öder, %20 ile 1.199.998,80 ₺ olurdu.
   Faturada ve SAP'ta hangi tutarın esas alınacağı muhasebeyle
   netleşmeli. Muhasebeye sorulacaklar listesine eklensin mi?
5. **Üyelikte e-posta doğrulaması yok (K-34; 2. parça, Yüksek):** kayıt
   olan hemen girer, e-posta doğrulanmaz. Garantilerim ve fatura dosyası
   e-posta eşleşmesiyle açıldığı için biri başkasının e-postasıyla kayıt
   olup o kişinin garanti kaydını (ad, telefon, adres, VKN, fatura no) ve
   fatura dosyasını görebiliyor (denendi). Kişiye özel kupon da aynı
   yoldan kullanılabiliyor (madde 2).
   - Önerim: site yine hemen kullanılır (K-34 korunur); kayıtta
     doğrulama bağlantısı gider; doğrulanana kadar e-postaya bağlı
     bilgiler (garantiler, fatura, kişiye özel kupon) kapalı kalır.
   - Bununla birlikte kayıttaki "Bu e-posta zaten kayıtlı" mesajı da
     "kayıt alındı, e-postanızı kontrol edin" olabilir (e-postanın kayıtlı
     olduğu anlaşılmasın, K-95'in amacı).
6. **Hesap kilidi dışarıdan tetiklenebiliyor (K-94; 2. parça, Orta):**
   kilit yalnızca hesaba göre. Yöneticinin e-postasını bilen biri 15
   dakikada 10 yanlış denemeyle hesabı kilitler, bunu sürdürürse yönetici
   panele hiç giremez (doğru şifre de reddedilir). Üye ve servis hesapları
   için de aynı. Ayrıca kilit yanıtı yalnızca var olan hesapta çıktığı için
   e-postanın kayıtlı olduğu anlaşılıyor.
   - Önerim: kilit hesap + ziyaretçi adresi (IP) birlikte sayılsın; IP
     başına ayrı sınır olsun; olmayan hesapta da aynı yanıt dönsün.
7. **Servis durum sorgusu: talep no + son 4 hane (K-134; 2. parça):** talep
   numaraları sıralı, 4 hane 10.000 olasılık; koruma adres (IP) ve talep
   başına yanlış deneme sayacı (2.1 düzeltmesiyle eklendi).
   Ek öneri: ücret onayı gibi para sonucu olan işlem son 4 haneyle değil,
   müşteriye e-postayla giden tek kullanımlık bağlantıyla yapılsın mı?
8. **`db:yukle guncelle` ödeme ve ayar tablolarının üzerine yazıyor
   (K-91; 3. parça):** `guncelle` bütün tabloları birlikte günceller
   (yalnızca stok tabloları korunur, `packages/db/src/load.ts:77`).
   Canlıda çalıştırılırsa panelden girilmiş gerçek POS kayıtları, banka
   hesapları (IBAN), kargo firmaları, ayarlar, bayiler ve satıcılar koddaki
   örnek veriye döner.
   - Önerim: ödeme, banka, kargo ve ayar tabloları `guncelle`'de de
     yalnızca eksikse eklensin; `guncelle` istenirse bir grup alsın (ör.
     `guncelle icerik`).
9. **Açık servis talebi olan bayi silinince (3. parça):** bugün talep
   aynı durumda (ör. "İşlemde") ama servis noktasız kalıyor; hiçbir
   yetkili servis göremiyor, merkez servis görüp işlem yapamıyor, olay
   kaydına bir şey düşmüyor (denendi).
   - Seçenekler: (a) açık talebi olan bayi silinemesin, kaç talep olduğu
     söylensin (önerim; önce talepler başka noktaya atanır); (b) açık
     talepler "Talep alındı"ya dönsün ve olay kaydına yazılsın.
   - Demo modunda ayrıca talep silinmiş noktaya bağlı kalıyor (9.3);
     karardan bağımsız olarak demo veritabanı moduyla aynı yapılır.
10. **Doğrudan satışta modeli müşteri seçiyor, kayıt kontrolsüz "Onaylı"
   (K-133, K-166; 4. parça, Orta):** SAP kaydında alıcı son kullanıcı ama
   kalem sitedeki bir ürünle eşleşmiyorsa formda model seçtiriliyor.
   Müşteri Force serisi bir model seçerse kayıt faturasız "Onaylı" olur ve
   +1 yıl alır; Fatura Kontrol'e de düşmez (denendi; örnek veride böyle
   seri yok).
   - Önerim: model satış kaydından gelmediyse kayıt "Bekliyor" olsun, +1
     yıl hesaplanmasın ve Fatura Kontrol'de "SAP'ta model eşleşmedi" diye
     görünsün.
11. **Ay sonunda ay ekleme taşıyor (K-40; 4. parça, Düşük):** 31.08.2026 + 6
   ay → 03.03.2027 (28.02.2027 olmalı). Garanti süresi 12'nin katı değilse
   (panel her tam sayıyı kabul ediyor) ayın 29–31'inde başlayan garanti
   1–3 gün uzun çıkıyor. Düzeltilince K-40'taki 29 Şubat + 12 ay da 1 Mart
   yerine 28 Şubat olur.
   - Önerim: ayın son gününe sabitlensin (K-40 buna göre değişir).
   - Ayrıca (karardan bağımsız düzeltme; 10. parça): girdi "YYYY-AA-GG"
     değilse `addMonthsToDate` "NaN-NaN-NaN" döndürüyor ve bu metin
     karşılaştırmada "geçerli" sayılıyor (`packages/utils/src/format.ts:94-98`);
     bozuk girdide hata verilsin.
12. **Arayüz metinleri kuralı (CLAUDE.md › Metinler; 4., 7. ve 8. parça):**
   CLAUDE.md "arayüz metinleri `tr.ts`'tedir" diyor; ama `packages/data`'da
   yaklaşık 450 Türkçe hata ve uyarı metni (`SERVICE_FLOW_ERRORS`,
   `validateCoupon` …), panel bileşenlerinde de en az 1.487 satır metin
   doğrudan bileşenin içinde (en çok `ServiceDashboard.tsx` 71,
   `SiteDashboard.tsx` 62, `HeroClient.tsx` 54, `OptionsTab.tsx` 51).
   Sitede de yaklaşık 131 satır, 40 dosyada (en çok `lib/page-meta.ts` 27
   SEO başlığı, `InvoiceCheckBoard.tsx` 18, `lib/search/search-client.ts`
   13, `LegalDocument.tsx` 9; tek tek: `not-found.tsx`, `Header.tsx`
   "Menü", `Modal.tsx` "Kapat", `CampaignBadge.tsx` "süresiz").
   - Seçenekler: (a) hepsi `tr.ts`'ye taşınsın (büyük iş, çok dosya);
     (b) CLAUDE.md'ye gerçek düzen yazılsın: "site metinleri ve ortak
     mesajlar `tr.ts`'te; kural mesajları kuralın yanında; panelin kendi
     metinleri ekranında" (önerim: b); (c) yalnızca kural mesajları
     kuralın yanında kalsın, panel metinleri taşınsın.
13. **Hesabı olmayan ya da askıdaki yetkili servise talep atanıyor (K-134;
   6. parça, Yüksek):** atama yalnızca bayinin "Yetkili Servis" rozetine
   bakıyor. Örnek veride rozetli 29 bayiden yalnızca 2'sinin servis
   hesabı var. Müşterinin ilçesindeki servisin hesabı yoksa talep ona
   atanır, "yeni talebiniz var" e-postası kimseye gitmez, talebi
   üstlenecek kimse olmaz; yönetici 24 saat uyarısını görüp elle atayana
   kadar bekler (denendi).
   - Seçenekler: (a) aktif servis hesabı olmayan nokta aday sayılmasın,
     talep hesabı olan en yakın noktaya (ya da merkeze) gitsin (önerim;
     merkez için bu kural zaten var); (b) atansın ama yöneticiye hemen
     uyarı çıksın.
14. **Merkez, devralınan talebi reddedebiliyor (6. parça, Orta):** yetkili
   servis talebi merkeze devredince merkez "Reddet"e basabiliyor; talep
   çoğunlukla devreden servise geri atanıyor, döngü olabiliyor (denendi).
   - Seçenekler: (a) merkez devralınan talebi reddedemesin, yalnızca
     sürdürsün ya da iptal etsin (önerim); (b) devreden servis sıradan
     çıkarılsın.
   - Ayrıca (karardan bağımsız düzeltme): merkez hesabı yoksa ya da
     askıdaysa devir yapılamasın.
15. **Yönetici başka noktaya atayınca iş kaydı, liste ve onay taşınıyor (K-153;
   6. parça, Düşük):** onaylanmış listeli iş başka noktaya atanırsa yeni
   servis üstlenip hiçbir şey yapmadan "Tamamlandı" diyebiliyor; teknisyen
   adı eski servisinki kalıyor (denendi).
   - Önerim: atamada liste ve geçmiş kalsın ama garanti dışı işte yeni
     servis listeyi yeniden onaya göndermeden tamamlayamasın; teknisyen
     alanı boşalsın.
16. **Panelde ve sitede sitenin henüz canlıda olmadığını ima eden metinler
   (K-02; 7. ve 8. parça):** "demo" sözcüğü geçmiyor ama: panelde
   `tr.panel.auditLogNotRecorded` ("site veritabanına bağlandığında"),
   `tr.panel.uploadDisabled` ve `documentUploadDisabled` ("kurulunca
   açılacak"), `VideosClient.tsx` ("yalnızca canlı sunucuda (veritabanı
   modu) yüklenir"); sitede Garanti Sorgulama'daki ipucu "Örnek sorgulama
   için: ZW250-2026-004821" (`components/warranty/WarrantyCheck.tsx:75`;
   canlıda da görünür, `tr.ts` dışında); panelde ayrıca "E-posta servisi
   bu sitede ayarlı olmadığı için…" (`tr.ts:1283`).
   - Önerim: K-02'nin amacına uygun, durumu söylemeyen metin ("Bu
     özellik bu kurulumda kapalı" gibi); sitedeki ipucu "Seri numarası
     makinenin etiketinde yazar" gibi bir metinle değişsin.
17. **Karşılama penceresi her oturumun ilk sayfasında açılıyor
   (WEBSITE-KULLANIM › Karşılama penceresi; 8. parça):** Hesabım dışında
   her sayfada; Google'dan gelinen ürün sayfası, ödeme, giriş ve şifre
   sıfırlama dahil (`components/layout/WelcomeGate.tsx:9`). Ödemeye ya da
   girişe gelen müşteri önce pencereyi kapatmak zorunda; Google telefonda
   arama sonucundan açılan sayfayı kaplayan pencereyi olumsuz sayabilir.
   Hız ölçümleri pencere kapalıyken yapılıyor; ilk ziyaretçinin gördüğü
   ölçülmüyor.
   - Seçenekler: (a) yalnızca anasayfada çıksın (önerim); (b) ödeme,
     sepet, giriş, üyelik, şifre, garanti ve servis formu sayfalarında
     çıkmasın; (c) olduğu gibi kalsın.
18. **Ürünsüz bölüm, grup ve kategoriler aramaya açık (K-78; 8. parça):**
   site haritasındaki 147 adresin 55'i ürünsüz (Aksesuarlar 35, Dolgu
   Metalleri 12, Güvenlik 8; 50 kategorinin 42'si boş). Sayfada yalnızca
   "Bu kategoriye henüz ürün eklenmedi." yazıyor; site `zenweld.com`'a
   geçince Google bunları boş sayfa sayar.
   - Seçenekler: (a) ürünü olmayan kategori, grup ve bölüm `noindex`
     olsun ve haritaya girmesin; ürün eklenince kendiliğinden açılır
     (önerim); (b) ayrıca menüden de gizlensin; (c) olduğu gibi kalsın.
19. **Çerez bandı bugün olmayan reklam ve analiz paylaşımını anlatıyor
   (K-49; 10. parça):** metin "reklamları kişiselleştirmek … reklamcılık ve
   analiz ortaklarımızla paylaşıyoruz" diyor (`tr.ts:1125`); sitede analiz
   ya da reklam kodu yok. Ayarlar bölümü "Çerez tercihleri yakında buradan
   ayarlanabilecek." diyor (`tr.ts:1150`).
   - Seçenekler: (a) metin bugünkü duruma göre yazılsın (yalnızca sitenin
     çalışması için gerekli çerezler; analiz kurulunca yeniden yazılır;
     önerim); (b) analiz kurulacağı için olduğu gibi kalsın.
20. **Metinlerde İngilizce ve katalog yazımı (CLAUDE.md › Dil, K-114; 10.
   parça):** "Showroom / Mağazanız Var mı?" (`tr.ts:318`); Force
   bölümünde "Full Dijital Kontrol" (7 yerde, `tr.ts:654-820`) ve "MIG / TIG / MMA Kaynak
   Makinası", "Plazma Kesim Makinası" (`tr.ts:673, 706, 737, 768`; sitenin
   geri kalanı "Makinesi"). Force metinleri kataloğdan alınmış (K-114).
   - Önerim: "Showroom" → "Mağaza / Teşhir Salonu", "Full Dijital" →
     "Tam Dijital", "Makinası" → "Makinesi"; katalogla aynı kalsın
     derseniz olduğu gibi.
21. **Kartla ödemede "temsili" sağlayıcı canlı alan adında da açık (K-97,
   K-108; 12. parça):** `ODEME_SAGLAYICI` boş bırakılırsa canlı alan adında
   da kartla sipariş para çekilmeden "ödendi" sayılıyor
   (`lib/server/payment.ts:17`); bunu engelleyen bir denetim yok.
   - Önerim: site arama motorlarına açık alan adındayken (`zenweld.com`)
     sağlayıcı "temsili" ise kartla ödeme kapansın, yalnızca havale
     kalsın; ya da olduğu gibi kalsın (canlıya geçişte elle ayarlanır).
22. **`apps/zenweld-web/next-env.d.ts` depodan çıkarılsın mı? (12. parça):**
   dosyayı Next her derlemede kendisi yazıyor; depodaki hali test
   derlemesinin klasörünü (`.next-db`) gösteriyor, her derlemeden sonra
   elle geri alınıyor. Next'in önerisi dosyanın GitHub'da olmaması
   (`.gitignore`'a eklenir).
   - Önerim: depodan silinsin (dosya silineceği için soruyorum).

## Bulgular

### Sahibinin kararıyla; düzeltme aşamasında ilk yapılacaklar

1. **GitHub'da otomatik kontrol (CI) kurulur** (K-67 değişir; sahibi "en
   iyisi neyse" dedi):
   - GitHub Actions; repo herkese açık olduğu için ücretsiz, süre sınırı
     yok.
   - Her kod gönderiminde (yalnızca `.md` dosyaları değiştiyse çalışmaz):
     typecheck, lint, birim testleri, derleme, veritabanı testleri
     (PostgreSQL 18, CI'ın içinde kurulur), tarayıcı testleri demo ve
     veritabanı modunda. Gizli anahtar gerekmez.
   - Aynı dala yeni gönderim gelince öncekinin çalışması durdurulur.
   - Sonuç commit'in yanında Vercel'in işaretiyle birlikte görünür;
     kırmızıysa iş bitmiş sayılmaz.
   - Kurulunca K-67 yeniden yazılır, CLAUDE.md › Doğrulama ve Yayın'a CI
     sonucunun kontrolü eklenir.

### 0. Otomatik tarama

**Bugünkü durum (öncesi kaydı, 4 Aralık 2026):** bütün kontroller ve
testler geçiyor. Süreler: typecheck 26 sn, lint 45 sn, birim testleri 8
sn, derleme 85 sn, tarayıcı testleri demo 340 sn, veritabanı testleri 48
sn, tarayıcı testleri veritabanı modu 397 sn (toplam yaklaşık 16 dk).

**Temiz çıkanlar:** kullanılmayan dosya yok; dosyalar arasında döngüsel
bağımlılık yok; kullanılmayan değişken ya da parametre yok (TypeScript
`noUnusedLocals`/`noUnusedParameters`); kullanılmayan dış paket yok;
TODO/FIXME yok; `@ts-ignore` yok; `console.log` yok; `any` yalnızca 3
yerde. Siteye giden paketlerde bilinen güvenlik açığı yok (`npm audit
--omit=dev`). Not: dosyaların %42'si (672'de 283) tarayıcı bileşeni;
8. parçada incelenir.

0.1 **Geliştirme araçlarında bilinen açıklar (12).** Düşük.
   - 1 kritik: ESLint'in kullandığı `cross-spawn` (yalnızca Windows'ta
     komut enjeksiyonu); 11 orta: `typescript-eslint` ve `minimatch`,
     `drizzle-kit`'in kullandığı eski `esbuild` (yalnızca geliştirme
     sunucusunda).
   - Düzeltme: ESLint ve `typescript-eslint` güncellenir; `drizzle-kit`'in
     açıksız sürümü varsa ona geçilir, yoksa nedeni yazılır.
0.2 **Eskimiş paketler (17).** Düşük.
   - Küçük güncellemeler: `next` 16.5.0, `eslint-config-next`,
     `tailwindcss` ve `@tailwindcss/postcss` 4.3.5, `postcss`, `vitest`
     5.1.2, `sharp`, `imapflow`, `mailparser`, `@types/react`,
     `@types/leaflet`. `@playwright/test` 1.65 ortamdaki tarayıcıyla
     uyumu denenerek.
   - Büyük sürümler: TypeScript 7, ESLint 10, `lucide-react` 1.x,
     `read-excel-file` 9. Tek tek denenir; uyumsuzsa nedeni yazılıp
     bırakılır. `@types/node` Node 22 kullanıldığı için 22'de kalır.
0.3 **Ölü kod (5).** Düşük.
   - Hiç kullanılmayan: `RateMetric` (`apps/zenweld-web/src/lib/admin-stats.ts:229`),
     `isInvoiceCheckFilter` (`packages/data/src/invoice-check.ts:146`),
     `findServiceAccount` (`packages/store/src/repo/service-accounts.ts:17`),
     `skuAliasesOf` ve `deleteSkuAlias` (`packages/store/src/repo/stock.ts:447, 462`;
     iki modda da tek eşleştirmeyi silen ekran yok, eşleştirme yenisiyle
     değişiyor). Silinir; SUNUCU.md:1637'deki ad listesi düzeltilir.
0.4 **Gereksiz dışarı açılmış adlar (172).** Düşük. Yalnızca kendi
   dosyasında kullanılan fonksiyon ve tiplerde `export` kaldırılır (en
   çok: `components/admin/charts.tsx` 10, `packages/data/src/email.ts` 7).
   Tam liste düzeltme sırasında yeniden çıkarılır.
0.5 **Tekrar eden kod.** Düşük (ilki Orta: aynı kuralın kopyası).
   - CSV satırı ayrıştırıcı birebir kopya: `packages/data/src/serials.ts:128-147`
     ve `packages/db/src/sap-stock.ts:148-167`; benzerleri
     `apps/zenweld-web/src/lib/stock-file.ts` (`parseCsv`),
     `packages/data/src/spare-parts-import.ts:29-40` ile
     `packages/data/src/stock.ts:165-181`. Tek ortak fonksiyon olsun.
   - Panel ekranlarında tekrar eden liste ve filtre parçaları:
     `DealerApplicationsClient.tsx:166-194` = `MessagesClient.tsx:194-222`
     = `ReturnRequestsClient.tsx:197-220`; `BlogListClient` = `NewsListClient`;
     `CouponsClient` = `stock/StockSources`; `RetailersClient` = `FaqClient`;
     `SalesRepsClient` = `ServiceAccountsClient`; `ServiceDashboard` =
     `SiteDashboard`; `CompanySettingsForm` = `ShopSettingsClient`;
     `content-form.tsx:277-289` = `355-367`. Ortak bileşene alınır.
   - Diğer: `packages/auth/src/auth-context.tsx:121-135` =
     `service-context.tsx:62-76`; `packages/db/src/read.ts:1237-1248` =
     `seed.ts:753-764`; `lib/admin-stats.ts` `SiteDashboardData` =
     `packages/db/src/admin-dashboard.ts` `DashboardRecords` (tek tip);
     `WarrantyCheck.tsx:254-264` = `WarrantyRegister.tsx:312-322`;
     `teknik-servis/giris` = `sifremi-unuttum` sayfası.
   - Testlerde: `tests/e2e-db/panel-ayarlar`, `panel-bayi-agi`,
     `panel-icerik`, `panel-sayfalar`, `panel-sirket` aynı 13-14 satırlık
     hazırlığı tekrar ediyor (`tests/e2e-db/yardimci.ts`'e alınır);
     `tests/unit/servis-talebi.test.ts:342-355` = `387-400`;
     `tests/db/is-kaydi.test.ts:15-29` = `yedek-parca.test.ts:26-40`.
0.6 **TypeScript'in ek sıkılık ayarı kapalı.** Düşük.
   `noUncheckedIndexedAccess` açılırsa dizi ve sözlükte olmayan öğeye
   erişim derlemede yakalanır. Bugün açılırsa yaklaşık 360 yerde düzeltme
   gerekir (en çok `packages/db/src` 98, örnek veri 65,
   `packages/data/src` 43). Her yer ya gerçek bir denetimle ya da
   gerekçeli olarak düzeltilir; en sona bırakılır.

### 1. Ödeme ve sipariş

1.1 **POS'un mağaza numarası ve komisyonları her ziyaretçinin
   tarayıcısına gidiyor.** Orta · veritabanı modu.
   - Yer: `packages/db/src/read.ts:446-458` (`readSettings`
     `merchantNo`, `posName`, `commissions` ile döner) →
     `apps/zenweld-web/src/lib/server/catalog.ts` (`getLayoutData`) →
     `app/(site)/layout.tsx` → `providers.tsx` (tarayıcı bileşenine
     veri); `packages/data/src/returns.ts:63-67` (`memberOrder` yalnızca
     iç notu siler).
   - Sorun: panelde gerçek mağaza no ve komisyon oranları girilince
     giriş yapmamış her ziyaretçi sayfa kaynağında görür. Üyenin sipariş
     listesi de siparişin komisyonunu ve POS kimliğini döndürür. K-23 ve
     IS-KURALLARI › 5 ("komisyon müşteriye gösterilmez") ile çelişir.
   - Düzeltme: siteye giden ayarlarda POS'ta yalnızca `id, name, program,
     active, isDefault, installments` kalsın; `memberOrder`
     `commissionPercent` ve `posId`'yi de silsin. Test: sayfa verisinde ve
     üyenin sipariş yanıtında bu alanların olmadığı denenir.
1.2 **Aynı sipariş isteği iki kez gelirse iki sipariş oluşur.** Orta
   (gerçek POS bağlanınca çift tahsilat; o zaman Yüksek) · veritabanı
   modu.
   - Yer: `packages/db/src/orders.ts:219` (`placeOrder`; tekrar
     denetimi yok), `app/api/siparis/[islem]/route.ts`,
     `app/(site)/odeme/page.tsx:274-296`.
   - Sorun: sunucu siparişi kaydeder ama yanıt tarayıcıya ulaşmazsa
     (bağlantı kopması) müşteri hata görür, yeniden basar; ikinci sipariş
     de ödenmiş kaydedilir, SAP sırasına ikinci kez girer, kupon ikinci
     kez sayılır. Çift tıklamayı yalnızca tarayıcı engelliyor.
   - Düzeltme: ödeme sayfası açılışta bir istek kimliği üretip göndersin;
     `orders` tablosuna benzersiz `request_id` (yeni geçiş betiği);
     aynı üyenin aynı kimlikli siparişi varsa yeni kayıt açılmadan o
     döner. Test: aynı istek iki kez → tek sipariş, tek ödeme kaydı, tek
     kupon kullanımı.
1.3 **SAP'a giden siparişte KDV dahil birim fiyat ve KDV yok.** Orta ·
   veritabanı modu.
   - Yer: `packages/db/src/sap-orders.ts:53-108` (`SapOrderPayload`);
     kural `packages/utils/src/format.ts` › `priceWithVat` (tam liraya
     yuvarlar).
   - Sorun: satırda yalnızca KDV hariç fiyat ve oran gidiyor. SAP kendi
     hesaplarsa müşterinin ödediğinden kuruşlarca farklı tutar çıkar
     (örnek veride 112 ürün ve seçenekte fark var); SAP'taki sipariş
     toplamı tahsilatla tutmaz. Belgeler (IS-KURALLARI › 7, SUNUCU › 11)
     "siparişin bütün bilgisi gider" diyor.
   - Düzeltme: satırlara KDV dahil birim fiyat, üst düzeye ara toplam ve
     KDV eklensin (ve müşteri notu). Test: `tests/db/sap-siparis.test.ts`.
1.4 **Kupon payı son satıra eksi yazılabiliyor.** Düşük · iki mod.
   - Yer: `packages/data/src/coupon.ts:216-226` (`spread`).
   - Sorun: her satırın payı yukarı yuvarlanınca toplam kuponu aşıyor,
     fark son satıra eksi yazılıyor. 18 eşit satır + 1 ₺ kupon → son
     satır −0,02 ₺ (denendi). Veritabanında `order_items_coupon_discount
     >= 0` kısıtına takılır, müşteri hata alır; demo modunda eksi pay
     kaydedilir.
   - Düzeltme: her pay kalan tutarla sınırlansın; son uygun satıra kalan.
     Test: `tests/unit/kupon.test.ts`.
1.5 **Reddedilmiş iade talebi sonradan onaylanınca iade adedi sipariş
   adedini aşabiliyor.** Düşük · iki mod.
   - Yer: `packages/db/src/admin-sales.ts:342-366`
     (`adminSaveReturnRequest`), `packages/store/src/repo/returns.ts:60-65`.
   - Sorun: A talebi (2/2 adet) reddedilir, müşteri aynı 2 adet için B
     talebini açar; yönetici A'yı yeniden "Onaylandı" yaparsa açık
     taleplerde 4 adet olur. Durum değişirken adet kuralı denetlenmiyor.
   - Düzeltme: "Reddedildi"den başka duruma geçişte diğer talepler
     okunup adet denetlensin; aşarsa kaydedilmesin. Test:
     `tests/db/panel-satis.test.ts`, `tests/unit/iade.test.ts`.
1.6 **Kupon denetimi geçici hata verince geçerli kupon "geçersiz"
   görünüyor.** Düşük · veritabanı modu.
   - Yer: `apps/zenweld-web/src/lib/cart.tsx:235-267` (`askServer`).
   - Sorun: ağ hatası ya da sunucu hatasında sonuç "geçersiz" sayılıp o
     sepet için saklanıyor; müşteri kuponu kaldırmadan ya da sepeti
     değiştirmeden sipariş veremiyor.
   - Düzeltme: hata ayrı tutulsun ("Kupon şu an doğrulanamadı, tekrar
     deneyin"), saklanmasın, yeniden sorulsun.
1.7 **Demo modunda sipariş kaydedilemese de "sipariş alındı" deniyor.**
   Düşük · demo modu.
   - Yer: `packages/store/src/repo/commerce.ts:90-109` (`placeOrder`
     `mutate` sonucunu yok sayıyor; `createQuote` denetliyor).
   - Sorun: tarayıcı deposu doluysa sipariş kaydedilmez ama sepet
     boşalır, bildirim gider, müşteri olmayan siparişin sayfasına gider.
   - Düzeltme: kaydedilemezse `null` dönsün; sayfa "Sipariş
     kaydedilemedi" göstersin, sepeti silmesin.
1.8 **Üyenin sipariş listesi okunamazsa "sipariş yok" gösteriliyor.**
   Düşük · veritabanı modu.
   - Yer: `apps/zenweld-web/src/lib/member-orders.ts:49-51`.
   - Sorun: sipariş verildikten hemen sonra liste isteği hata verirse
     müşteri "Sipariş bulunamadı" görür, siparişi yeniden verebilir
     (1.2 ile birleşir).
   - Düzeltme: hata ayrı gösterilsin ("Siparişler şu an okunamadı",
     yeniden dene).
1.9 **SAP aktarımında hata fırlatan tek sipariş bütün sırayı durdurur.**
   Düşük · veritabanı modu (bugünkü deneme aktarıcısı hata fırlatmıyor;
   gerçek aktarıcı ağ hatasında fırlatabilir).
   - Yer: `packages/db/src/sap-orders.ts:166-205`.
   - Sorun: `exporter.send` hata fırlatırsa işlem geri alınır, deneme
     sayısı artmaz; her çalışmada aynı sipariş başa gelir, arkasındakiler
     hiç gitmez. Ağ çağrısı da açık işlem ve satır kilidi içinde.
   - Düzeltme: `send` hatası yakalanıp "yeniden denenecek" sayılsın.
     Test: hata fırlatan aktarıcıyla `tests/db/sap-siparis.test.ts`.
1.10 **Süresi dolan havaleleri iptal eden sorgu kilitleri sırasız
   alıyor.** Düşük · veritabanı modu (yalnızca süresi dolmuş havale
   varken, aynı anda iki okumada).
   - Yer: `packages/db/src/orders.ts:385-396` (`cancelExpiredTransfers`).
   - Sorun: panel listesi, sipariş detayı ve üyenin listesi aynı anda
     açılırsa PostgreSQL birini "deadlock" ile kesebilir; sayfa hata
     verir.
   - Düzeltme: sorguya sipariş kimliğine göre sıralama (ya da kilitli
     satırı atlama) eklensin.

**Sadeleştirme ve kod kalitesi (1. parça)**

- `packages/db/src/orders.ts:99-108`: `fail`, `text`, `record`, `newId`
  `panel.ts:30-37`'dekilerle aynı; ortak dosyadan alınsın.
- Havale iptali üç yerde ayrı yazılmış (`orders.ts:400-413`,
  `admin-sales.ts:186-189`, `admin-sales.ts:290-292`); tek fonksiyon olsun.
- `app/(site)/odeme/page.tsx:198-208` sipariş satırlarını elle kuruyor;
  `orderItemsFromLines` (`packages/data/src/cart.ts:105`) aynı işi yapıyor.
- `orders.ts:231` `priced as PricedCartLine[]`: tip denetimli süzgeçle
  zorlama kalksın.
- `admin-stock.ts:181, 223, 262`: `owner` sütunu üç kez elle seçiliyor;
  351'deki `ownerColumn` kullanılsın. `admin-stock.ts:99, 160`'taki tip
  zorlamaları iki ayrı dalla kalksın.
- `admin-stock.ts:167-262` (`adminSetStockLevel`, `adminDeleteStockLevel`)
  kaynak kilidi almıyor; aynı anda dosya yüklemesiyle çakışırsa yeni
  satırda hata (500) olabilir; kilit eklensin.
- `read.ts:749` silinmiş üyede `userId` boş metin oluyor; boş bırakılsın
  (`undefined`).
- `yonetim/(panel)/siparisler/[id]/OrderDetailClient.tsx:79` kupon payını
  kuruşsuz yazıyor (333,33 + 333,33 + 333,34 → "₺333 ₺333 ₺333");
  `formatAmount` kullanılsın.
- Eski yorumlar: `orders.ts:433-434` ve `store/src/repo/returns.ts:34-35`
  "bireysel üye" diyor (K-65: kurumsal da); `lib/server/bearer.ts:4` iki
  uç sayıyor (beş uç kullanıyor).

**Hız (1. parça)**

- `orders.ts:149` → `read.ts:852-866`: her kupon denetiminde kuponun
  bütün kullanımları okunuyor; iki sayım yeter.
- `orders.ts:148-149`: kupon kodu aramasında `upper(code)` dizini
  kullanılamıyor (`eq(coupons.code, code)`).
- Kuponlar paneli bütün kuponları ve kullanımları sayfasız okuyor;
  düzenleme ekranı bütün üyeleri telefon ve vergi numarasıyla tarayıcıya
  gönderiyor (e-posta ve ad yeter) — `admin-sales.ts:118-135`.
- `orders.ts:418-428`: Siparişlerim ve tek sipariş her açılışta üyenin
  bütün siparişlerini okuyor; `return_requests.user_id` için dizin yok.
- `admin-sales.ts:71, 95`: her panel sipariş açılışında kilitli iptal
  sorgusu çalışıyor.
- `orders.ts:112-117`: her siparişte bütün katalog okunuyor (bugün
  katalog küçük).

**Test boşlukları (1. parça):** 1.1, 1.2, 1.4, 1.5, 1.9 ve 1.7 için test
yok; aynı anda gelen iki siparişin farklı numara aldığını deneyen
veritabanı testi yok.

**Belge–kod uyuşmazlıkları (1. parça):** IS-KURALLARI › 5 ve K-23 ↔ 1.1;
IS-KURALLARI › 7 ve SUNUCU › 11 ↔ 1.3; K-65 ↔ yukarıdaki eski yorumlar;
SUNUCU › 2 (`CRON_SECRET` beş uçta) ↔ `bearer.ts:4` yorumu.

**Bu parçada ayrıntılı okunamayanlar** (sonraki parçalara eklendi): bayi
ve satıcı stoğu (`packages/store/src/repo/stock.ts`,
`packages/data/src/stock.ts`, `lib/stock-file.ts`, `lib/admin-stock.ts`,
`components/admin/stock/*`), `CouponForm.tsx`, `PaymentPosSettings.tsx`
→ 7. parça; `CardPayment.tsx`, sepet sayfası → 8. parça; geçiş betikleri
ile şemanın karşılaştırılması → 3. parça.

### 2. Giriş, oturum, yetki ve API yolları

Genel durum iyi: her panel ve servis sayfası verisini okumadan oturumu
kendisi denetliyor (37 panel sayfası tek tek bakıldı); şifreler argon2id;
oturum ve sıfırlama anahtarları rastgele ve veritabanında özetli; çerezler
HttpOnly/Lax/Secure; girişten sonra yönlendirme site içiyle sınırlı;
toplu atama yok; şifre özeti tarayıcıya gitmiyor; sunucunun istemcinin
verdiği adrese istek attığı uç yok. Kararınızı bekleyen 5, 6 ve 7. maddeler
bu parçadan.

2.2 **Kimin üye olduğu birkaç yoldan anlaşılabiliyor.** Orta · veritabanı
   modu. (Kararla ilgili kısmı: madde 5 ve 6.)
   - Yer: `packages/auth/src/server/accounts.ts:73-80` (hesap yoksa şifre
     özeti hiç hesaplanmıyor: yanıt ~2 ms, varsa ~27 ms; denendi),
     `packages/auth/src/server/service.ts:117-124` (servis hesabında aynı);
     `app/api/uyelik/[islem]/route.ts:110-127` ve
     `app/api/teknik-servis/oturum/[islem]/route.ts:77-93` (sıfırlama
     e-postası yanıttan önce bekleniyor: hesap varsa yanıt gecikiyor).
   - Düzeltme: hesap yoksa da sabit bir sahte özetle denetim yapılsın;
     sıfırlama e-postası yanıttan sonra gönderilsin (`after()`).
2.3 **`yonetici:olustur` kilitli yöneticinin kilidini açmıyor; başarısız
   panel girişleri kayda yazılmıyor.** Orta · veritabanı modu.
   - Yer: `packages/auth/scripts/create-admin.ts:109-112` (şifreyi
     değiştirir ama yanlış deneme sayacını ve kilidi sıfırlamaz);
     `app/api/yonetim/oturum/[islem]/route.ts:57-69` (yalnızca başarılı
     giriş ve çıkış işlem kaydında).
   - Sorun: kilitlenen yöneticiyi kurtarmanın tek yolu bu komut (yönetici
     şifre sıfırlaması yok, K-105) ve kilidi açmıyor.
   - Düzeltme: komut kilit kolonlarını da sıfırlasın; başarısız panel
     girişleri işlem kaydına yazılsın. Test eklenir.
2.4 **Şifre değiştirme ve hesap silmede "mevcut şifre" denemesi
   sınırsız.** Düşük · veritabanı modu.
   - Yer: `accounts.ts:175-213` (`changePassword`, `deleteAccount`),
     `service.ts:171-193`.
   - Sorun: açık kalmış bir oturumu ele geçiren, şifreyi sınırsız deneyip
     değiştirebilir ya da hesabı silebilir; girişteki 10 deneme sınırı
     burada yok.
   - Düzeltme: bu üç yerde de giriş sayacı kullanılsın.
2.5 **Şifre sıfırlama e-postasına başkası serbest metin koyabiliyor.**
   Düşük · veritabanı modu.
   - Yer: `accounts.ts:107` (ad 200 karaktere kadar serbest),
     `app/api/uyelik/[islem]/route.ts:115` (ad e-postanın başına yazılır).
   - Sorun: biri kurbanın e-postasıyla kayıt olup ada "Hesabınız askıya
     alındı, şu adrese girin…" yazar, sonra şifre sıfırlama ister; kurbana
     Zenweld'in adresinden bu metinle başlayan e-posta gider.
   - Düzeltme: e-postada ad kullanılmasın ya da harf ve boşluk dışı
     ayıklanıp kısaltılsın (asıl çözüm madde 5).
2.6 **Üç form ucunda "başka siteden gelen istek" denetimi yok.** Düşük ·
   iki mod.
   - Yer: `app/api/bayilik/route.ts`, `app/api/destek/route.ts`,
     `app/api/bildirim/route.ts` (`sameOrigin` çağrılmıyor; diğer
     uçlarda var).
   - Sorun: başka bir site, ziyaretçilerinin tarayıcısından bu uçlara form
     göndertebilir (kayıt ve info@ e-postası).
   - Düzeltme: üçüne de denetim; yabancı köken → 403. Test eklenir.
2.7 **Beklenmeyen istek gövdesinde 500 hatası.** Düşük · veritabanı modu
   (yalnızca merkez servis ve yönetici çağırabilir).
   - Yer: `app/api/teknik-servis/fatura-kontrol/route.ts:26-31` (gövde
     nesne değilse çöker); `app/api/yonetim/video-yukle/route.ts:43`
     (bozuk dosya adında `decodeURIComponent` hatası).
   - Düzeltme: gövde nesne değilse ve ad çözülemezse 400.

**Sadeleştirme ve kod kalitesi (2. parça)**

- Gövde okuma kalıbı `((await request.json().catch(() => null)) ?? {}) as
  Record<string, unknown>` 7 uçta tekrar ediyor ve nesne olup olmadığına
  bakmıyor; `lib/server/mail.ts:72`'deki `readJsonObject` ortak yere
  alınıp hepsinde kullanılsın (2.7'yi de kapatır).
- "Köken + yönetici oturumu" denetimi `runPanelAction` dışında üç kez elle
  yazılmış (`yonetim/dosya`, `yonetim/video-yukle`, `yonetim/eposta`);
  tek ortak fonksiyon olsun.
- Servis oturumu denetimi ve Türkçe hata metinleri rotanın içinde
  (`teknik-servis/talep/[islem]/route.ts:49,52`,
  `teknik-servis/fatura-kontrol/route.ts:22-30`); metinler `tr.ts`'ye,
  denetim ortak fonksiyona.
- Üye ve servis hesabının giriş/kilit/sıfırlama kodu iki kopya
  (`accounts.ts` ↔ `service.ts`, `password-reset.ts` ↔ `service.ts:200-266`);
  özet fonksiyonu üç kopya (`session.ts:38`, `password-reset.ts:26`,
  `service.ts:50`). Tek uygulama olsun; 2.2–2.4 tek yerde düzelir.
- Çerez yazma/silme dört fonksiyon (`session-cookie.ts:34-57`) → çerez adı
  parametreli iki fonksiyon. Tarayıcıdaki istek fonksiyonu üç kopya
  (`auth-context.tsx:124`, `service-context.tsx:65`, `lib/account-api.ts:7`).
- Eski yorumlar: `packages/auth/src/hash.ts:1-8` ("canlıdan önce
  Supabase/Auth0"; argon2 zaten var).
- Eski demo şifre özeti (`zw1$`) veritabanı modunda da kabul ediliyor
  (`packages/auth/src/server/password.ts:24-27`); canlıya üye yüklenmediği
  için (K-91) kullanılmayan yol, kapatılsın.

**Test boşlukları (2. parça):** sonradan aynı e-postayla açılan hesabın
garantiyi görmesi (`garanti-kaydi.spec.ts:101` yorumu "başka üye açamaz"
diyor ama denemiyor); `clientInfo` ve deneme sayacı; olmayan hesapta aynı
yanıt; şifre değiştirme ve hesap silmede deneme sınırı; servis hesabının
`/api/yonetim/*`, üyenin `/api/teknik-servis/*` çağırması; üç form ucunda
yabancı köken; `/api/yenile`, `/api/posta/oku`, `/api/sap/stok` için
anahtarsız istek; `yonetici:olustur` komutu.

**Belge–kod uyuşmazlıkları (2. parça):** SUNUCU › 10 "işlem kaydına
yöneticinin IP'si yazılır" (IP sahte olabilir; web sunucusu şartı
yazmıyor); `attempts.ts:8-9` "SUNUCU › 9" diyor, öyle bir bölüm yok
(konu YAPILACAKLAR › Formlar — güvenlik'te); SUNUCU › 7 "panel girişi ve
çıkışı kayda yazılır" (yalnızca başarılı giriş).

### 3. Veritabanı katmanı

Genel durum iyi: şema geçiş betikleriyle birebir uyumlu; bekleyen geçişler
tek işlemde çalışıyor; panel yazmalarının hepsi tek işlemde ve işlem
kaydına yazılıyor; para `numeric`, zamanlar saat dilimli; durum
kolonlarında denetim (CHECK) var; işlem kaydı silinemiyor. Kararınızı
bekleyen 8 ve 9. maddeler bu parçadan.

3.1 **`db:yukle` (varsayılan mod) panelde değiştirilmiş ürünün alt
   satırlarını geri ekliyor ya da yüklemeyi tümden durduruyor.** Orta ·
   veritabanı modu (denendi).
   - Yer: `packages/db/src/load.ts:108, 144` (her tablo ayrı "yoksa
     ekle"); tetikleyici `migrations/0001_kurallar.sql:95-108`.
   - Sorun: panelde silinen kombinasyon ve filtre işareti geri gelir
     (K-91 "paneldeki değişikliklere dokunmaz" diyor). Panelde başka
     kategoriye taşınan ürün varsa komut "Filtre değeri ürünün kendi
     kategorisinden olmalı" hatasıyla her seferinde durur; 0035 ve 0036
     geçişlerinin içeriği (Hakkımızda, Force yetkilileri) bu komutla
     geldiği için o içerik de gelmez.
   - Düzeltme: alt tablo satırları yalnızca üst kaydı bu yüklemede
     eklendiyse yazılsın. Test: `tests/db/yukleme.test.ts`'e üç durum.
     SUNUCU.md › Veri yükleme düzeltilir.
3.2 **Yayında olmayan ürünler veritabanı modunda her ziyaretçinin
   tarayıcısına gidiyor.** Orta · veritabanı modu.
   - Yer: `apps/zenweld-web/src/lib/server/catalog.ts:60-72`
     (`getLayoutData` kataloğu süzmeden veriyor); bayi, satıcı ve
     içerik süzülüyor, ürün süzülmüyor.
   - Sorun: panelde hazırlanıp yayına alınmamış ürünün adı, kodu,
     fiyatı, kampanyası ve açıklaması her sayfanın kaynağından okunur.
   - Düzeltme: siteye giden veride yalnızca yayındaki ürünler; panel tam
     katalogla kalır. Sepette, favoride ve sipariş geçmişinde yayından
     kalkan ürünün davranışı denenir. Test: pasif ürünün kodu sayfa
     HTML'inde yok.
3.3 **Panel ana sayfası süresi dolan havaleleri işlem (transaction)
   dışında iptal ediyor.** Orta · veritabanı modu.
   - Yer: `apps/zenweld-web/src/app/yonetim/(panel)/page.tsx:28`
     (`readDashboardPanel(database(), now)`; sipariş sayfaları aynı işi
     işlem içinde yapıyor); `packages/db/src/orders.ts:385-413`.
   - Sorun: araya hata girerse sipariş "İptal Edildi" olur ama zaman
     çizelgesi satırı ve kupon iadesi yazılmaz; sonraki çağrı da
     tamamlamaz. İptal güncellemesi durum koşulu taşımadığı için arada
     panelden "Ödeme Alındı" denirse ödenmiş sipariş iptal edilebilir
     (dar pencere).
   - Düzeltme: ana sayfa da işlem içinde çağırsın; güncellemeye
     `status = 'awaiting_payment'` koşulu eklensin. Test:
     `tests/db/panel-ana-sayfa.test.ts`.
3.4 **Veritabanı bağlantı havuzunda hiçbir sınır ve süre ayarı yok.**
   Orta · veritabanı modu.
   - Yer: `packages/db/src/client.ts:11` (`new Pool({ connectionString })`).
   - Sorun: bağlantı bekleme süresi, sorgu süresi sınırı ve işlemde
     boşta bekleme sınırı yok. İşlem içinde ağ çağrısı yapan yerler var
     (ödeme sağlayıcısı, SAP aktarıcısı, dosya deposu); karşı taraf yanıt
     vermezse bağlantı ve kilitler süresiz açık kalır, 10 asılı istek
     havuzu bitirir ve siteyi durdurur. Havuz hata dinleyicisi de yok.
   - Düzeltme: havuza bağlantı bekleme (ör. 5 sn), sorgu süresi (ör. 30
     sn) ve işlemde boşta bekleme (ör. 60 sn) sınırları; değerler ortam
     değişkeninden; hata dinleyicisi. Betikler (`db:yukle`, `db:migrate`)
     uzun sürebileceği için sınırsız kalır. SUNUCU.md'ye yazılır.
   - 12. parçadan ek: istek kontrolü (`proxy.ts` › `readMovedPaths`,
     `lib/server/moved.ts:35-45`) de bu yüzden her ürün, blog ve kategori
     isteğini bekletebilir; ona ayrıca 1-2 sn'lik süre sınırı konsun
     (süre dolunca yönlendirmesiz devam).
3.5 **Stok yüklemesini geri alma, o arada silinmiş ürünü içeriyorsa
   hata (500) veriyor.** Düşük · veritabanı modu (denendi).
   - Yer: `packages/db/src/admin-stock.ts:490-507`
     (`adminRevertStockImport`).
   - Düzeltme: geri yazmadan önce bugün olmayan ürün ve kombinasyonlar
     süzülsün; atlanan sayı özete ve işlem kaydına yazılsın. Test:
     `tests/db/panel-stok.test.ts`.
3.6 **Yedek parça kodunda i/I: tarayıcı kuralı ile veritabanı farklı
   karşılaştırıyor.** Düşük · veritabanı modu (denendi).
   - Yer: `packages/data/src/spare-parts-import.ts:66`
     (`toLocaleUpperCase("tr")`: i → İ), veritabanı dizini `upper(code)`
     (i → I).
   - Sorun: kayıtlı "Kit-i1" varken dosyada "KIT-I1" gelirse yeni parça
     sanılır, bütün Excel yüklemesi hangi satır olduğu söylenmeden düşer.
   - Düzeltme: anahtar `toUpperCase()` olsun (seri numarası ve ürün
     koduyla aynı kural). Test: birim ve `tests/db/yedek-parca.test.ts`.
3.7 **Posta kutusu okumasında tek hatalı e-posta kutuyu kalıcı
   durdurabilir; aynı anda iki okuma birbirini bozar.** Düşük · veritabanı
   modu (kod okumayla; hatalı e-postayla denenmedi).
   - Yer: `packages/db/src/mailbox.ts:154-180` (döngü tek `try`
     içinde), `emails.ts` `importIncomingEmail`.
   - Sorun: işlenemeyen bir e-posta (ör. metninde NUL baytı; veritabanı
     bunu reddediyor, denendi) her okumada yeniden gelir; o kutudan panele
     hiç e-posta alınmaz. Zamanlanmış okuma ile paneldeki "oku" düğmesi
     çakışırsa aynı e-posta iki kez eklenmeye çalışılır.
   - Düzeltme: e-posta başına hata yakalansın, hatalı e-posta kayda
     yazılıp atlansın; metinlerden NUL temizlensin; kutu başına kilit;
     eklemede çakışma yok sayılsın. Test: `tests/db/eposta.test.ts`.
3.8 **Bayilerin vergi numarası ve yorumların üye kimliği herkese açık
   sayfa verisinde.** Düşük · veritabanı modu.
   - Yer: `packages/db/src/read.ts:297` (`taxNumber`),
     `apps/zenweld-web/src/lib/server/catalog.ts:109-111`;
     `packages/data/src/types.ts` "Sitede gösterilmez" diyor.
   - Düzeltme: siteye giden bayi verisinden `taxNumber`, yorumlardan
     `userId` çıkarılsın.
3.9 **Kayıt numarası (sipariş, teklif, servis, iade) her kayıtta bütün
   tabloyu tarıyor.** Düşük · veritabanı modu (50.000 satırda ölçüldü).
   - Yer: `packages/db/src/codes.ts:11-26`.
   - Düzeltme: önce sayaç satırı artırılsın; satır yoksa (yılın ilk
     kaydı) bugünkü yol çalışsın.
3.10 **Dar yarışlar (önce bak, sonra yaz).** Düşük · veritabanı modu
   (kod okumayla).
   - `packages/db/src/admin-network.ts:184-192` (`adminSaveDealer`):
     mağaza aynı anda silinirse "bulunamadı" yerine 500.
   - `admin-catalog.ts` `adminSaveProduct` ile `admin-stock.ts`
     `adminApplyStockImport` aynı anda çalışırsa kilitlenme (deadlock).
   - Düzeltme: mağaza satırı paylaşımlı kilitle okunsun; ürün kaydında
     stok kaynağının kilidi önce alınsın ya da kilitlenmede bir kez
     yeniden denensin.
3.11 **Canlı veritabanının yerel ayarı (locale) belgede yok.** Düşük.
   - Test veritabanı `C.UTF-8`. Kod büyük/küçük harf karşılaştırmasını
     buna göre yapıyor (kupon kodu, seri no, e-posta, yedek parça kodu
     dizinleri). Canlı `tr_TR` ile kurulursa `upper('i') = 'İ'` olur ve
     davranış değişir. SUNUCU.md kurulum bölümüne yazılır.

**Belgede zaten yazılı (3. parça):** kart tahsilatının siparişin
kaydından önce ve işlem içinde yapılması (`orders.ts:289-296`): gerçek POS
bağlanırken iki adımlı akışa geçilecek (SUNUCU.md › Kartla ödeme › Canlı
için 6). Ek bilgi: o zamana kadar tahsilattan sonra bir kayıt hatası
olursa (ör. ürün o arada silindiyse) tahsilatın izi kalmaz.

**Dizin ve sorgu maliyeti (3. parça)** — büyüyen tablolar: siparişler,
işlem kaydı, e-posta kaydı, servis talepleri, garantiler, seri numaraları,
oturumlar, stok yüklemeleri.

- Teknik servis paneli (`service-flow.ts:248-251` `readServicePanel`):
  merkez servis her açılışta bütün talepleri ayrıntılarıyla okuyor,
  sayfalama yok; çok sayıda talepte `inArray` parametre sınırına takılır.
- Herkese açık servis sorgusu `upper(code) = $1` ile arıyor
  (`service-flow.ts:286`, `service-approval.ts:149`); dizin `code`
  üzerinde. Kodlar zaten büyük harf saklanıyor: `eq(code, …)` yeter.
- E-posta kaydı: gelen her e-postada alıcı listesinde arama dizinsiz
  (`emails.ts:198`); panel araması gövdede `ILIKE '%q%'`
  (`admin-logs.ts`). `recipients` için GIN, `created_at` için dizin (yeni
  geçiş betiği).
- İşlem kaydı ekranı her açılışta bütün tabloda tür ve yönetici
  listesini çıkarıyor (`admin-logs.ts:131` `auditLogFacets`).
- Panel listelerinde arama `LIKE '%q%'` (`panel-lists.ts:28`); büyüyünce
  `pg_trgm`.
- Sıralama dizini eksik: `warranties.registered_at`, `users.created_at`,
  `return_requests.created_at`, `reviews.created_at`,
  `sessions.expires_at`.
- Üye silinince boşalan kolonlarda dizin yok (`return_requests.user_id`,
  `reviews.user_id`, `dealer_applications.user_id`,
  `coupon_redemptions.user_id`, `order_status_history.changed_by`,
  `email_log.actor_user_id`); ürün silinince boşalanlarda da
  (`quote_items`, `return_request_items`, `service_requests`,
  `warranties`, `documents`, `support_messages`, `videos`,
  `sku_aliases`).
- Yedek parça: tek parçayı bulmak için bütün parçalar okunuyor
  (`spare-parts.ts:56`); Excel yüklemesi satır başına 2-3 sorgu.
- Seri numaraları: her SAP okumasında bütün tablo belleğe alınıyor
  (`serials.ts:111`).
- Fatura Kontrol: onaylanmışlar dahil bütün faturalı garantiler her
  açılışta okunuyor (`invoice-check.ts:41`).
- `sap_sync_runs` 15 dakikada bir satır, temizlenmiyor; süresi dolan
  oturum ve şifre sıfırlama anahtarları için genel temizlik yok.

**Sadeleştirme ve kod kalitesi (3. parça)**

- Danışma kilidi yardımcısı (`pg_advisory_xact_lock(hashtext(...))`) yedi
  dosyada ayrı tanımlı, beş yerde satır içinde; `panel.ts`'te tek
  fonksiyon.
- Aynı işi yapan çiftler: `service-flow.ts:91` `lockRequest` =
  `spare-parts.ts:37` `lockServiceRequest`; `reread`
  (`service-work.ts:38` = `service-approval.ts:43`); `serviceBy` =
  `serviceActorOf`; `admin-logs.ts:71` `like` = `panel-lists.ts:17`
  `escapeLike`.
- `sap-stock.ts` `syncWarehouseStock` ile `serials.ts` `syncMachineSerials`
  ~40 satırlık aynı iskelet; ortak fonksiyon.
- `iso`, `opt`, `record` yardımcıları on dosyada yeniden tanımlı.
- `admin-content.ts` (9 yer) ve `admin-stock.ts` (3 yer) "ekran
  açıldıktan sonra değişti mi" denetimini `checkRow` yerine elle yazıyor.
- Kullanılmayan: SQL fonksiyonu `next_record_number()`
  (`0001_kurallar.sql:176`); `read.ts` `readDatabase`, `readSupport`,
  `readStock`, `readRecordCounters` yalnızca testlerde.
- `scripts/reset.ts` ve `seed.ts` "localhost" denetimini düzenli ifadeyle,
  `load.ts` adres ayrıştırarak yapıyor; tek yardımcı.

**Test boşlukları (3. parça):** `db:yukle`'de panelde değişmiş kayıtlar
ve `guncelle`'nin ödeme/ayar tablolarına etkisi; açık talebi olan bayinin
silinmesi; ana sayfanın işlem dışında çalışması; geri almada silinmiş
ürün; yedek parça i/I; posta kutusunda hata ve aynı anda okuma; iki
bağlantılı eşzamanlılık testi hiç yok (kupon sınırı, kayıt numarası, açık
talep, stok kilidi); veritabanı kapalıyken uçların davranışı.

**Belge–kod uyuşmazlıkları (3. parça):** SUNUCU.md:434-438 (taşınan
ürünün filtrelerini veritabanı siler) ↔ yükleme duruyor (3.1); K-91 ve
SUNUCU "paneldeki değişikliklere dokunmaz" ↔ alt tablolar (3.1);
VERITABANI.md › 15 benzersiz alanlar listesinde yedek parça kodu, işçilik
işlemi adı, YouTube video kimliği, kargo firması adı, gelen e-postanın
Message-ID'si yok; `types.ts` "VKN sitede gösterilmez" ↔ 3.8; SUNUCU.md
bağlantı havuzunu anlatmıyor; `readSettings` (`read.ts:434-468`) ayar
satırları yoksa bazı alanlar varsayılanları eziyor (yalnızca `db:migrate`
sonrası `db:yukle`'den önce; bu sıra belgede zorunlu yazmıyor).

### 4. İş kuralları

Genel durum iyi: KDV, vade farkı ve yüzdelik kupon yuvarlaması
milyonlarca değerde tam sayı hesabıyla karşılaştırıldı, fark yok;
IS-KURALLARI'ndaki örnekler gerçek fonksiyonlarla yeniden hesaplandı ve
tuttu (› 1, 2, 3, 4, 5, 7, 10, 21, 31, 32); sepet ve fiyat hesapları
hızlı. Kararınızı bekleyen 10, 11 ve 12. maddeler bu parçadan.

4.1 **Vergi numarasında (VKN) sağlama denetimi yok; tek hane yanlış
   yazılınca Force +1 yıl sessizce düşüyor.** Orta · iki mod (denendi).
   - Yer: `packages/data/src/forms.ts:28` (`isValidSellerTaxNumber`:
     yalnızca 10–11 rakam), `packages/data/src/payment.ts:43`
     (`isValidTaxNumber`), `network-rules.ts:20` (bayi formu).
   - Sorun: Force bayisinin VKN'sinin son hanesi yanlış yazılınca kayıt
     hatasız alınır ama +1 yıl verilmez (müşteri fark etmez);
     `00000000000` satıcı VKN'si, `0000000000` kurumsal fatura VKN'si
     olarak kabul ediliyor ve siparişle SAP'a gidiyor.
   - Düzeltme: `packages/data`'ya VKN sağlama denetimi (11 hanede T.C.
     kimlik denetimi zaten var); garanti, ödeme ve bayi formunda
     kullanılsın. Örnek verideki 29 bayi VKN'sinin yalnızca 3'ü sağlamadan
     geçiyor; örnek veri de düzeltilir (`DB_VERSION` artar). Test:
     `garanti-kaydi.test.ts`, `sepet-ve-odeme.test.ts`.
4.2 **Seçeneksiz üründe koddan "-3M" gibi uzunluk eki atılıyor.** Orta
   (tetikleyici dar; sonuç ürünün satılamaması) · iki mod (denendi).
   - Yer: `packages/data/src/warehouse.ts:36` (`productSapCodes`),
     `packages/data/src/serials.ts:208` (`productOfSapCode`).
   - Sorun: kodu `TORC-MB25-3M` olan seçeneksiz bir aksesuarın SAP kodu
     `TORC-MB25` sanılıyor; SAP'ta 12 adet olsa da "stokta yok" görünür,
     sepete eklenmez; seri numarası ürünle eşleşmez. IS-KURALLARI › 20
     "seçeneksiz ürünün kodu SAP kodudur" diyor. Örnek veride böyle kod
     yok.
   - Düzeltme: seçeneksiz üründe kod olduğu gibi kullanılsın (iki yer).
     Test: `depo-stogu.test.ts`, `seri-numaralari.test.ts`.
4.3 **Aynı fatura numarası uyarısı Türkçe büyük harf yüzünden kaçıyor.**
   Düşük · iki mod (denendi).
   - Yer: `packages/data/src/invoice-check.ts:79`
     (`toLocaleUpperCase("tr-TR")`).
   - Sorun: `gib2026000000123` ile `GIB2026000000123` (e-Fatura numaraları
     "GIB" ile başlar) aynı sayılmıyor ("i" → "İ").
   - Düzeltme: `toUpperCase()`. Test: `fatura-kontrol.test.ts`.
4.4 **Kampanya fiyatı bazı yüzdelerde 1 ₺ düşük yuvarlanıyor.** Düşük ·
   iki mod (denendi).
   - Yer: `packages/data/src/discount.ts:93`
     (`Math.round(priceExVat * (1 - percent / 100))`).
   - Sorun: 1.075 ₺, %6 → 1.010 (doğrusu 1.010,5 → 1.011); %6 ve %30 gibi
     oranlarda yarım liralı sonuçların bir kısmı 1 ₺ düşük.
   - Düzeltme: `Math.round((priceExVat * (100 - percent)) / 100)`. Test:
     `fiyat-ve-kampanya.test.ts`'e 1.075 / %6.
4.5 **Yeni faturanın tarihi kayıt gününden sonraysa garanti faturadan
   önce başlıyor.** Düşük · iki mod.
   - Yer: `packages/data/src/invoice-check.ts:191`,
     `packages/data/src/warranty.ts:139-140`.
   - Sorun: kayıt 01.11, Zenweld yeni fatura ister, müşteri 20.11 tarihli
     fatura yükler: garanti 01.11'de başlar, 19 gün erken biter.
   - Düzeltme: başlangıç kayıt günü ile fatura tarihinin büyüğü. Test:
     `fatura-kontrol.test.ts`. IS-KURALLARI › 10 "Yeni fatura".
4.6 **"Bugün" iki ayrı fonksiyonla hesaplanıyor; panelin tarih-saat
   alanları tarayıcının saat diliminde.** Düşük · iki mod.
   - Yer: `packages/utils/src/format.ts:89` (`localDateKey`: tarayıcının
     saati), `:56-67` (`toDateTimeLocal`/`fromDateTimeLocal`); kural
     tarafı `warranty.ts` › `turkeyDateKey`.
   - Sorun: ekranlar (`ServiceDesk.tsx:286`, `WarrantyCheck.tsx:52-53`,
     `garantilerim/page.tsx:77`, `servis-talebi/page.tsx:102`,
     `RequestParts.tsx:42`) tarayıcının gününü, kayıt Türkiye gününü
     kullanıyor: Türkiye dışında ya da gece yarısı civarında aynı garanti
     ekranda "geçerli", kayıtta "dolmuş" olabilir. Yurt dışındaki bir
     yönetici kampanya saatini girince saat kayıyor.
   - Düzeltme: `turkeyDateKey` `packages/utils`'e alınıp ekranlar onu
     kullansın; tarih-saat alanları sabit +03:00 ile çevrilsin;
     `content-form.tsx:164` `toLocalInput` kopyası silinsin.
4.7 **Tarihler metin olarak sıralanıyor.** Düşük · demo modu.
   - Yer: `packages/data/src/invoice-check.ts:158,160`,
     `packages/data/src/messages.ts:58`.
   - Sorun: örnek veride "+03:00", yeni kayıtlarda "Z" biçimi var; metin
     sıralaması yanlış sıra veriyor. `packages/utils/src/time.ts` bunun
     için yazılmış ama burada kullanılmıyor.
   - Düzeltme: tarih değerine göre sıralansın.
4.8 **Stok miktarı okumada "0.500" → 500.** Düşük · veritabanı modu
   (muhtemel: SAP'ın miktarı hangi biçimde gönderdiğine bağlı).
   - Yer: `packages/data/src/stock.ts:139-158` (`parseNumber`),
     `warehouse.ts` › `readSapStock`.
   - Sorun: belge "kg ile satılan kalemler en fazla 3 ondalık" diyor;
     SQL'den gelen "0.500" 500 okunur ("stokta mı" sonucu değişmez,
     paneldeki adet yanlış olur).
   - Düzeltme: SAP okumasında sayı tipi zorunlu olsun ya da biçim SAP
     ekibiyle sabitlenip ayrı okuyucu kullanılsın. Test:
     `depo-stogu.test.ts`.
4.9 **Link üretici şapkalı ve birleşik yazılmış harfleri bozuyor.** Düşük
   · iki mod (denendi).
   - Yer: `packages/utils/src/images.ts:1-14` (`slugify`).
   - Sorun: "Hakkâri Kâğıt" → `hakk-ri-k-git`; Mac'ten kopyalanan
     "şema çelik" → `s-ema-c-elik`.
   - Düzeltme: harfler önce ayrıştırılıp işaretleri atılsın (`ı → i`
     önce); fonksiyon `format.ts`'e taşınsın. Birim testi eklenir.
4.10 **Örnek veride kurala aykırı 5 servis kaydı.** Düşük · demo ve deneme
   veritabanı.
   - Yer: `packages/data/src/seed/sample-activity.seed.ts:523`.
   - Sorun: SRV-2026-0009, 0011, 0018, 0019, 0022 "Garantili" tamamlanmış
     ama makinelerin garanti kaydı yok (K-153); panel özetinde 10.710 ₺
     Zenweld'in ödediği tutara giriyor.
   - Düzeltme: "Garanti dışı" yapılsın ya da garanti kaydı eklensin
     (`DB_VERSION` artar); "örnek veri kurallara uyar" birim testi
     eklensin.
4.11 **Okunamayan tarihli kampanya ve kupon "geçerli" sayılıyor.** Düşük
   · demo modu (sunucu tarihi ayrıca denetliyor).
   - Yer: `packages/data/src/discount.ts:39-49, 68`; `coupon.ts`
     `validateCoupon`, `couponStatus`.
   - Düzeltme: tarih okunamıyorsa hata.
4.12 **Ürünün garanti ayı, fiyat ve KDV sınırları yalnızca sunucuda.**
   Düşük · demo modu (K-110).
   - Yer: `packages/db/src/admin-catalog.ts:879-881`; `packages/data`'da
     ortak kural yok, demo panelinde eksi ya da kesirli garanti ayı
     kabul ediliyor.
   - Düzeltme: kural `packages/data`'ya alınıp iki modda kullanılsın.

**Belge–kod uyuşmazlıkları (4. parça):** IS-KURALLARI › 9 "seri numarası
ve talep numarasında büyük/küçük harf ve boşluk önemsiz" ↔
`forms.ts:25` ve `service-flow.ts:299` yalnızca baştaki ve sondaki boşluğu
atıyor ("ZW 12" ≠ "ZW12"; "İ" ile yazılan seri eşleşmiyor); › 10 "Fatura
No en fazla 40 karakter" ↔ `warranty.ts:212` uzununu reddetmiyor, sessizce
kesiyor; › 5 tahmini komisyon kuralı `packages/data`'da değil, ekranda
(`OrderDetailClient.tsx:368`); › 10 "Kod" listesi `warrantyExpiryDate`'i
(eski kural) hâlâ anıyor.

**Sadeleştirme ve kod kalitesi (4. parça)**

- Ölü kural: `packages/data/src/forms.ts:45` `warrantyExpiryDate` ve
  `packages/store/src/repo/warranties.ts:73` `warrantyExpiry` yalnızca bir
  testte kullanılıyor (`havale-ve-garanti.test.ts:40-75`); gerçek kural
  `warrantyTerms`. Test gerçek kurala çevrilir, eskisi silinir.
- Kopyalar: `TURKEY_OFFSET_MS` üç dosyada (`orders.ts:11`, `forms.ts:30`,
  `warranty.ts:89`); gün doğrulaması iki kez (`isValidDateKey`,
  `hero-rules.ts:53` `isDay`); e-posta deseni 12 yerde (`isEmailAddress`
  tek kaynak olsun); kuruş yuvarlaması dört kez; sütun başlığı
  sadeleştirme üç çeşit (`stock.ts:164`, `spare-parts-import.ts:28`,
  `serials.ts` `fold`).
- Uygulamada yeniden yazılanlar: `apps/zenweld-web/src/lib/seo.ts:153`
  KDV'yi elle hesaplıyor (`priceWithVat` var); `QuantityStepper.tsx:26`
  `clampQuantity` kopyası; `lib/service-stats.ts:87` `minutesBetween`
  kopyası; havale son ödeme anı iki yerde (`packages/db/src/orders.ts:281`,
  `odeme/page.tsx:319`) → `transferDueAt`; "Tamamlandı" denetimi iki yerde
  (`packages/db/src/service-flow.ts:157`, `packages/store/src/repo/service.ts:116`).
- Tipler: `service-flow.ts:194` `as never`; `service-work.ts:161,165`
  `as ServiceOperation`/`as InstallationPrice` (denetim atlanırsa çöker);
  `Order.payment` havale ve kart alanlarını birlikte kabul ediyor;
  `ServiceRequest` hem merkez hem bayi noktası taşıyabiliyor.
- Kampanyasız fiyat kuruşlu kalabiliyor, kampanyalı tam liraya
  yuvarlanıyor (`admin-catalog.ts:779`).
- `laborMinutesOf("1e2")` → 6000 ve şema numarasında `"0x10"` → 16 kabul
  ediliyor; yalnızca rakam denetimi yeterli.

**Hız (4. parça)**

- Yedek parça Excel'i (belgedeki üst sınır 5.000 parça):
  `readSparePartTable` 9,7–22 sn, `applySparePartImport` 8,5 sn (ölçüldü);
  ekran donuyor, sunucuda aynı iş işlem içinde. Neden her satırda bütün
  listeyi aramak (`spare-parts-import.ts:71, 148, 163`). Başta bir kez
  sözlük (Map) kurulsun. `schematics.ts` › `readSchematicTable` aynı
  kalıpta; `applySchematicImport` her satırda sıralıyor.
- `InvoiceCheckBoard.tsx:77` her çizimde 5 süzgeç için ayrı sıralama
  yapıyor (yalnızca sayı için).

**Test boşlukları (4. parça):** `slugify`; `isValidTcKimlikNo`,
`isValidTaxNumber`, `isValidSellerTaxNumber`, `isValidPostalCode`;
`addMonthsToDate` ay sonu; kampanyada yarım liralı sonuç; `parseNumber`
"0.500" ve "12.500"; fatura numarasında i/I; doğrudan satış + eşleşmeyen
ürün; yeni fatura tarihi kayıttan sonra; seçeneksiz üründe uzunluk ekli
kod; örnek verinin kurallara uyduğu; panel kurallarından
`optionDefinitionError`, `categoryFiltersError`, `retailerDraftError`,
`salesRepDraftError`, `eventDraftError`, `validLocation`, `clampQuantity`,
`orderItemsFromLines`. `tests/unit/iade.test.ts:125` ve
`kayit-numarasi.test.ts:31` yılı `new Date().getFullYear()` ile alıyor
(31 Aralık gecesi kırılır; testlerdeki UTC maddesine eklenir).

**Sahibinden beklenen (4. parça):** K-148 garanti kapsamı nedenleri hâlâ
örnek sınıflandırma (`spare-parts.ts:64-77`; "diğer" nedeni kapsamda
sayılıyor); sahibinin listesi gelince düzeltilir.

### 5. Formlar, dosyalar, e-posta, zamanlanmış işler

Genel durum iyi: dosya deposunda yol kaçışı kapalı; SVG ve HTML yüklenemiyor;
tür dosyanın içeriğinden bulunuyor; fatura ve video aslı herkese açık
adresten sunulmuyor; video işlemede komut kabuksuz çalışıyor ve geçici
dosyalar siliniyor; e-posta HTML'indeki bütün alanlar kaçışlı; form
e-postaları kayıttan sonra gönderiliyor; zamanlanmış işlerin anahtarı
sabit sürede karşılaştırılıyor.

5.2 **Posta okuma 200 e-postanın ham halini ekleriyle birlikte belleğe
   alıyor.** Orta · veritabanı modu (muhtemel: büyük ekli e-postalarla
   denenince kesinleşir).
   - Yer: `packages/db/src/mailbox.ts:31, 66-72` (`BATCH = 200`,
     `source: true` sonuçları dizide birikiyor), `:125-126` (ekler de
     çözülüyor; panelde yalnızca ek adı gösteriliyor).
   - Sorun: kısa sürede çok sayıda büyük ekli e-posta gelirse (25 MB × 200)
     sunucunun belleği biter, site kapanır; okuma ilerlemediği için her
     seferinde tekrar eder.
   - Düzeltme: e-postalar tek tek işlensin; önce boyut ve yapı istensin,
     büyük e-postada yalnızca başlık ve metin indirilsin, ek adları
     yapıdan alınsın. Test: büyük `.eml` ile `tests/db/eposta.test.ts`.
5.3 **Servis talebi formu, sitenin adresinden istenen kişiye serbest
   metinli e-posta gönderiyor.** Orta · veritabanı modu.
   - Yer: `app/api/formlar/[tur]/route.ts:158-166`,
     `packages/data/src/service.ts:284-303` (`serviceCreatedMail`:
     `Merhaba ${contactName}`, `Şikayet: ${complaint}`, `Konum: …`).
   - Sorun: biri forma kurbanın e-postasını ve ad/şikayet alanına
     bağlantılı oltalama metni yazar, her seferinde uydurma seri numarası
     verir; kurbana Zenweld'in doğrulanmış adresinden "Servis talebiniz
     alındı" e-postası gider. Aynı metin atanan servise ve info@'ya da
     gider, her seferinde talep açılır. Alan adının itibarı ve e-posta
     hesabı riske girer.
   - Düzeltme: müşteriye giden onay e-postasında ziyaretçinin serbest
     metni olmasın (talep no, katalogdaki makine adı, sabit listeden talep
     konusu kalsın; ad, şikayet ve ilçe çıksın); aynı alıcıya saatte en
     fazla N onay e-postası. Test: `tests/unit/servis-talebi.test.ts`,
     `tests/db/formlar.test.ts`. IS-KURALLARI › 18.
5.4 **E-posta servisine (Resend) yapılan çağrıda süre sınırı yok.** Orta
   · iki mod (anahtar tanımlıysa).
   - Yer: `apps/zenweld-web/src/lib/server/mail.ts:213-228`; yanıtı
     bekleyenler `api/bayilik`, `api/destek`, `api/bildirim`,
     `api/yonetim/eposta/[islem]`.
   - Sorun: e-posta servisi yavaşlarsa iletişim, bayilik ve ürün sorusu
     formu 5 dakikaya kadar "Gönderiliyor…"da kalır; ziyaretçi yeniden
     gönderir, kayıt çoğalır. Paneldeki "E-posta gönder" de asılır.
   - Düzeltme: çağrıya 10 saniyelik süre sınırı; kaydı olan üç formda
     e-posta yanıttan sonra (`after()`) gönderilsin. `mail.ts` için birim
     testi eklenir.
5.5 **Yorum fotoğraflarındaki konum ve cihaz bilgisi (EXIF) silinmeden
   saklanıyor.** Orta · veritabanı modu (muhtemel; KVKK).
   - Yer: `packages/db/src/forms.ts:653-686` (görsel yeniden
     işlenmiyor).
   - Sorun: müşterinin telefonla çektiği fotoğrafta konum bilgisi varsa,
     yorum onaylanınca ürün sayfasında herkesin indirebileceği dosyada
     kalır. Çok büyük piksel boyutlu görseller de olduğu gibi saklanıyor.
   - Düzeltme: yorum görseli sunucuda yeniden kodlansın (projede `sharp`
     var): üst bilgi silinsin, boyut sınırlansın.
5.6 **Boş gövdeli video yüklemesi hata (500) veriyor ve depoda 0 baytlık
   dosya kalıyor.** Düşük · veritabanı modu (yalnızca yönetici).
   - Yer: `app/api/yonetim/video-yukle/route.ts:58`
     (`Math.min(size, 64) - 1`), `packages/db/src/file-storage.ts:126`.
   - Düzeltme: boyut 0 ise dosya silinip 400 dönsün. Test:
     `tests/e2e-db/panel-videolar.spec.ts`.
5.7 **İletişim formunda kayıt yazıldıktan sonra "geçersiz" (400)
   dönebiliyor.** Düşük · veritabanı modu.
   - Yer: `app/api/bildirim/route.ts:39-57` (alanların bir kısmı kayıttan
     sonra okunuyor).
   - Sorun: biçimi bozuk bir alanla gelen istekte mesaj panele düşer ama
     gönderen hata görür, yeniden gönderince kayıt çoğalır.
   - Düzeltme: bütün alanlar kayıttan önce okunsun. Test:
     `tests/db/formlar.test.ts`.
5.8 **Bayilik ve ürün sorusu formunda sunucu denetimi tarayıcıdakinden
   zayıf.** Düşük · iki mod.
   - Yer: `app/api/bayilik/route.ts:42`, `app/api/destek/route.ts:30-36`;
     tarayıcıda `bayilik-basvurusu/page.tsx:105-158`.
   - Sorun: geçersiz e-posta kaydediliyor; şehir, yetkili, telefon
     sunucuda zorunlu değil; alanlar 5.000 karaktere kadar; ürün
     sorusundaki "üye mi" bilgisi tarayıcının beyanı.
   - Düzeltme: sunucuda aynı zorunluluklar, e-posta denetimi, alan
     uzunlukları öteki formlardaki gibi; "üye mi" oturumdan.
5.9 **Form bildirimlerinin konusunda satır sonu temizlenmiyor.** Düşük ·
   iki mod (muhtemel: e-posta servisinin davranışına bağlı).
   - Yer: `lib/server/mail.ts:65, 220`, `lib/server/notify.ts:25, 32, 49`.
   - Düzeltme: konudaki satır sonları ve boşluklar tek boşluğa
     indirilsin (paneldeki e-postada zaten var, `email.ts:132`).
5.10 **Üyenin garanti listesinde kararı veren kişinin adı dönüyor.**
   Düşük · veritabanı modu.
   - Yer: `packages/db/src/forms.ts:641-642`, `read.ts:1106`
     (`checkedBy`, `checkedAt`).
   - Düzeltme: üyeye giden garanti görünümü (mesajlardaki gibi, K-130);
     karar veren ve zamanı çıkarılsın.
5.11 **Panel e-postası gittikten sonra kayıt yazılamazsa 500 dönüyor;
   yönetici yeniden gönderiyor.** Düşük · veritabanı modu.
   - Yer: `app/api/yonetim/eposta/[islem]/route.ts:55-73`.
   - Düzeltme: e-posta gittiyse sonraki hata uyarıyla birlikte "gönderildi"
     olarak dönsün ve kayda yazılsın.
5.12 **Yalnızca numarayla eşleşen gelen e-postada gönderen
   denetlenmiyor.** Düşük · veritabanı modu (K-116).
   - Yer: `packages/db/src/emails.ts:208-213`.
   - Sorun: numaralar sıralı ve tahmin edilebilir; biri müşterinin adını
     taklit ederek bir siparişin yazışmalarına "teslimat adresini şuna
     çevirin" gibi bir e-posta düşürebilir.
   - Düzeltme: gönderen kayıttaki e-posta değilse panelde "gönderen
     kayıttaki adres değil" uyarısı.
5.13 **Geri alınan kayıtta yüklenen fatura dosyası depoda sahipsiz
   kalıyor.** Düşük · veritabanı modu (K-133).
   - Yer: `packages/db/src/forms.ts:401-420, 481, 522`.
   - Düzeltme: dosya işlem başarıyla bitince kalıcı sayılsın; işlem geri
     alınırsa silinsin.

**Belgede zaten yazılı, ama risk büyük (5. parça):** istek gövdesi
sınırı (YAPILACAKLAR › Görseller 3 yalnızca yorumu ve videoyu anıyor):
bütün form uçları gövdeyi sınırsız belleğe alıyor; web sunucusunda uç
bazında sınır gerekir (formlar ~1 MB, yorum ve garanti ~45 MB, video 1 GB).
`/api/yonetim/dosya:41-44`'te `Content-Length` yoksa denetim geçiyor. Bot
tuzağına düşen her istek e-posta kaydına satır yazıyor (`mail.ts:185-191`).

**Sadeleştirme ve kod kalitesi (5. parça)**

- `lib/server/video-worker.ts:163`: istek bittikten sonra çağrılan
  `refreshSite` büyük olasılıkla etkisiz (Next.js etiketleri isteğin
  sonunda işliyor); video süreye bağlı yenilemeyle görünüyor.
- `isEmail` üç yerde ayrı (`lib/server/mail.ts:104`,
  `packages/db/src/forms.ts:87`, `packages/data/src/email.ts:74`); tek kural.
- `packages/db/src/mailbox.ts:154-170`: gelen e-postanın zamanı okuma anı;
  e-postanın kendi tarihi kullanılsın.
- `bayilik-basvurusu/page.tsx:30-32` yorumu "açık rıza kutusu var" diyor;
  formda yok (yalnızca KVKK bilgisi).
- `api/yenile/route.ts:19`: gövde anahtar denetiminden önce okunuyor;
  sıra değişsin.

**Hız (5. parça):** `api/yonetim/icerik/[islem]/route.ts:111-116` Videolar
ekranının her açılışında hiçbir şey değişmediği halde bütün içerik
sayfalarını yeniden hazırlatıyor; `app/dosya/[...yol]/route.ts:34,54`
her istekte dosyaya iki kez bakıyor; `emails.ts:192-204` eşleştirmede
e-postaları gövdeleriyle çekiyor (yalnızca birkaç kolon yeter).

**Test boşlukları (5. parça):** `lib/server/mail.ts` (süre aşımı, servis
hatası, alan okuma, konu temizliği, HTML kaçışı); `bearer.ts` doğrudan;
video işleme ve video yükleme (boş gövde, tür uyuşmazlığı, büyük dosyada
geçici dosyanın silinmesi); `/dosya` ucunda parça istekleri (Range) ve
indirme/açma ayrımı; posta kutusunda büyük e-posta ve çok numaralı metin;
`/api/bildirim` kayıt sonrası 400.

**Belge–kod uyuşmazlıkları (5. parça):** `video-worker.ts:161` "en geç 30
saniye" ↔ `lib/server/db.ts:26-27` toplam 60 saniye; SUNUCU › Video
hazırlama "bir video en fazla 2 saat" ↔ sınır komut başına (bir videoda
5-6 komut); SUNUCU › E-posta "konu 200 karakter" (satır sonu temizlenmiyor);
zamanlanmış işlerin `curl` satırlarında süre sınırı yok (yavaş okuma
sürerken sonraki başlar).

### 6. Teknik servis modülü

Genel durum iyi: servisin bütün işlemlerinde nokta denetimi sunucuda;
Fatura Kontrol kararı yalnızca merkezde; "Ücret onayı bekleniyor" kilidi
sunucuda; aynı talepte eşzamanlı işlemler kilitli; müşteriye giden veride
hakediş ve iç not yok; tamamlama kuralları (K-167 dahil) iki modda aynı
fonksiyonla. Kararınızı bekleyen 13, 14 ve 15. maddeler bu parçadan.

6.1 **Yönetici üstlenilmemiş talebi "İptal" ya da "Tamamlandı" yapınca
   servis müşterinin iletişim bilgilerini görüyor.** Orta · iki mod
   (denendi; K-134 "yalnızca üstlenince görür").
   - Yer: `packages/data/src/service-flow.ts:234-235` (`seesContact`
     yalnızca "Talep alındı" ve "Servise atandı"yı dışlıyor),
     `packages/db/src/service-flow.ts:253`, `ServiceDesk.tsx:106, 288`.
   - Sorun: talep "Servise atandı"dayken yönetici kapatırsa, hiç
     üstlenmemiş servis "Bitenler"de firma, yetkili, GSM, telefon, e-posta
     ve adresi görür; müşteri de o servisin adını ve telefonunu görür.
     Yönetici durumu doğrudan "Servis üstlendi/İnceleniyor/İşlemde"
     yaparsa da aynı.
   - Düzeltme: görünürlük duruma değil üstlenmeye bağlansın (noktanın
     "üstlendi" olayı ya da elden kaydı var mı). Test:
     `tests/unit/servis-talebi.test.ts`, `tests/db/servis-akisi.test.ts`.
6.2 **Fatura üstlenmeden açılabiliyor; fatura ucu talebin sahibini
   denetlemiyor.** Orta · veritabanı modu.
   - Yer: `app/api/garanti/fatura/[id]/route.ts:29-34` (herhangi bir
     servis oturumu yetiyor), `ServiceDesk.tsx:333-337` (düğme üstlenmeye
     bağlı değil), `packages/db/src/service-flow.ts:255`.
   - Sorun: servis, "Servise atandı" talepte müşterinin faturasını (ad,
     adres, vergi bilgisi) üstlenmeden açabiliyor (K-134); uç her servis
     hesabına her faturayı veriyor (kimlikler tahmin edilemez olsa da).
   - Düzeltme: üstlenilmemiş talepte fatura bağlantısı gönderilmesin; uç
     servis oturumunda yalnızca merkezi ya da o seri numarasında bu
     noktaya atanmış ve üstlenilmiş talebi kabul etsin. Test:
     `tests/e2e-db/teknik-servis.spec.ts` (üstlenmeden ve başka noktanın
     faturası 404).
6.3 **Merkez hesabı yokken de talep merkeze devredilebiliyor.** Orta · iki
   mod.
   - Yer: `packages/data/src/service-flow.ts:148-151, 173-180`;
     `ServiceDesk.tsx:387`.
   - Sorun: merkez hesabı yoksa ya da askıdaysa devredilen talep
     kimsenin göremediği "merkez"e gider, e-posta gitmez.
   - Düzeltme: merkez noktası yoksa devir hata versin, düğme gizlensin.
     (Merkezin devralınan talebi reddetmesi: karar 14.)
6.4 **Yöneticinin "Ücret onayı bekleniyor"daki talebe müdahalesi onay
   kaydını tutarsız bırakıyor.** Düşük · iki mod (denendi).
   - Yer: `packages/data/src/service-flow.ts:187-222`,
     `service-approval.ts:155-170`, `service.ts:366-378`.
   - Sorun: yönetici bekleyen talebi başka duruma alırsa son liste
     kararsız kalır; müşteri listeyi görür ama karar düğmesi yoktur.
     Onaydan sonra listesi değişmiş garanti dışı işi yönetici
     tamamlarsa e-postada eski "Onayladığınız tutar" yazar.
   - Düzeltme: yönetici talebi bu durumdan çıkarınca bekleyen liste
     "geri çekildi" işaretlensin; "tamamlandı" e-postası tutarı yalnızca
     liste onaylı ve değişmemişse yazsın. Test: `tests/unit/ucret-onayi.test.ts`.
6.5 **Servis talebi formundan açılan garanti kaydı için Zenweld'e
   "garanti" bildirimi gitmiyor.** Düşük · iki mod.
   - Yer: `app/api/formlar/[tur]/route.ts:153-167`,
     `app/(site)/servis-talebi/page.tsx:183-214`.
   - Sorun: durumlar A.2 › 13 "her garanti kaydında bildirim gider" diyor;
     talepte faturayla açılan kayıtta gitmiyor.
   - Düzeltme: talepte garanti kaydı açıldıysa garanti bildirimi de
     gönderilsin. Test: `tests/e2e/servis-talebi.spec.ts`.
6.6 **Pasif yapılan yetkili servisin açık işlerinde müşteri servis
   bilgisini kaybediyor; panel "Atanmadı" gösteriyor.** Düşük · iki mod
   (denendi).
   - Yer: `packages/data/src/service.ts:389` (noktalar yalnızca aktif
     bayilerden), `ServiceRequestsClient.tsx:60, 237`.
   - Sorun: bayi pasif yapılınca servis hesabı işi sürdürmeye devam eder
     ama müşterinin "Servisiniz" bilgisi kaybolur, panelde talep
     "Atanmadı" görünür.
   - Düzeltme: gösterimde nokta adı yayına bakmadan bayi kaydından
     okunsun (atama adayları ayrı liste kalsın).
6.7 **Birden çok merkez servis hesabında merkezin adresi sırasız
   seçiliyor.** Düşük · veritabanı modu (muhtemel).
   - Yer: `packages/db/src/service-flow.ts:55` (sıralama yok) →
     `packages/data/src/service.ts:196` ("ilk aktif merkez hesabı").
   - Düzeltme: sıralama eklensin ya da merkezin adresi tek kayıtta
     tutulsun.
6.8 **Demo modunda "yeni talebiniz var" e-postası yazışmalara
   kaydedilmiyor.** Düşük · demo modu (K-110).
   - Yer: `apps/zenweld-web/src/lib/service-mail-demo.ts` (yalnızca fiyat
     ve tamamlandı e-postaları).
   - Düzeltme: atama e-postası da "Gönderilmedi" olarak kaydedilsin.

**`teknik-servis-durumlar.md`'de düzeltilecek ve eklenecek senaryolar**
(düzeltmeler yapılınca son davranışa göre yazılır):

- B.2 › 1: aday nokta olmak için servis hesabı koşulu (karar 13); C.2:
  hesap askıdayken o bayiye yeni talep atanması.
- B.2 › 7: merkezin devralınan talebi reddetmesi (karar 14), merkez yokken
  devir (6.3).
- B.2 › 4, B.8 › 2: yönetici üstlenilmemiş talebi kapatınca ya da
  doğrudan "üstlendi/İnceleniyor/İşlemde" yapınca kim neyi görür (6.1).
- B.3: yönetici "Ücret onayı bekleniyor"a müdahale edince bekleyen liste
  (6.4); atamada iş kaydı, liste ve onay geçmişinin taşınması (karar 15);
  "Servise atandı"ya alınınca ya da aynı noktaya yeniden atanınca servise
  e-postanın yeniden gitmesi; yeniden açılan işte listenin yeniden
  değişebilmesi ve "Tamamlandı → İptal → Tamamlandı"da her seferinde
  "tamamlandı" e-postası.
- B.4 › 5, B.8 › 3: iş önce garanti dışı gönderilip sonra "Garantili"ye
  çevrilirse müşteri eski listeyi görmeye devam eder.
- B.6 › 5: yönetici, listesi değişmiş garanti dışı işi tamamlarsa
  e-postadaki tutar (6.4).
- B.7 › 2: "Onarmadan kapat" sunucuda garanti kararına bakmıyor (son
  liste reddedilmiş + iş sürüyor yeter; düğme yalnızca "Garanti dışı"da);
  devirden sonra merkez de kapatabilir; yönetici talebi başka kapalı
  duruma alıp geri getirirse müşterinin gördüğü neden kaybolur.
- B.1 › 2 (elden kayıt): gizlilik onayı istenmez; veritabanı modunda
  sunucu SAP'taki modeli yazar; sonraki e-postalar elden kayıt
  müşterisine de gider.
- A.2 › 13: talep formundan açılan garanti kaydında bildirim (6.5).
- A.3 › 1, C.4: faturayı yalnızca kendi ve üstlenilmiş talebinde görür
  (6.2); servis ve merkez değişiklik kaydını tam görür (önceki
  servislerin ret nedenleri, yöneticinin adı ve notu dahil).
- C.5: bayi pasif ile rozetin kaldırılması ayrı yazılsın (6.6).
- Giriş paragrafı: demoda atama e-postasının kaydı (6.8).

**Sadeleştirme ve kod kalitesi (6. parça):** `ServiceDesk.tsx:491,494`
`channel as "phone"` (boş seçim sunucuya gidiyor; istemcide denetlensin);
`ServiceDesk.tsx:76` `accountPoint` = `packages/db/src/service-flow.ts:118`
(`packages/data`'ya alınsın); `upper(code)` ile iki ayrı arama (tek
yardımcı); `app/api/teknik-servis/talep/[islem]/route.ts:59` "yeni"
işleminde IP işlem kaydına verilmiyor.

**Hız (6. parça):** `packages/db/src/spare-parts.ts` `addServicePart`
tek parça için bütün yedek parça listesini okuyor; her servis işleminde
bütün bayiler ve hesaplar okunuyor, ad için ikinci kez okunuyor; durum
sorgusu yanlış denemede de bütün alt tabloları okuyor.

**Test boşlukları (6. parça):** hesapsız ya da askıdaki noktaya atama;
yönetici üstlenilmemiş talebi kapatınca görünürlük; merkezin devralınan
talebi reddi ve merkez yokken devir; yöneticinin ücret onayına
müdahalesi ve onaylı işin yeniden atanması; fatura ucunda servis yetki
sınırı; talep formundan açılan garanti kaydının bildirimi; pasif bayinin
açık talepleri; durum sorgusu sayacı (`attempts.ts`).

**Belge–kod uyuşmazlıkları (6. parça):** TEKNIK-SERVIS.md:535, 1175
(faturayı açma koşulu kodda yok, 6.2); TEKNIK-SERVIS › 9 açık konularda
"askıdaki hesaba yeni talep" ve "merkez reddi" yok; IS-KURALLARI:590-592
ve WEBSITE-KULLANIM:1531 "üstlenince görür" yönetici kapatmasında doğru
değil (6.1); ADMIN-KULLANIM › Servis Kayıtları pasif bayideki talebin
"Atanmadı" görünmesini yazmıyor.

**Sahibinden beklenen (6. parça):** K-149: garantili işte servisin
hakedişi Zenweld'in onayı olmadan kesinleşiyor; "diğer" ve "önleyici
değişim" nedenleri kapsamda sayıldığı için servis kendi hakedişini tek
başına belirleyebiliyor. K-148 nedenler listesi kesinleşirken birlikte
düşünülmeli.

### 7. Yönetim paneli ekranları

Bu parçanın yüksek önemli bulgusu 1.1'in aynısı (POS komisyonu ve mağaza
numarası; ayrıca üyenin sipariş yanıtında `posName` de gidiyor, 1.1'in
düzeltmesine eklenir). Genel durum iyi: yönetici içeriği sitede HTML olarak
çizilmiyor; `javascript:` bağlantıları React engelliyor; kalıcı silmelerin
hepsinde onay var; liste sayfalama ve süzgeçleri adreste; Excel okuyucu
yalnızca gerekince indiriliyor. Kararınızı bekleyen 16. madde ve 12'nin
genişlemesi bu parçadan.

7.1 **Kategori formundaki "Yeni Seçenek Tanımı" penceresinin düğmeleri
   kategori formunu da gönderiyor.** Orta · iki mod.
   - Yer: `components/admin/CategoryOptions.tsx:100` (pencere formun
     içinde), `OptionEditor.tsx:68,71` ve `packages/ui/src/components/Modal.tsx:55`
     (türü belirtilmemiş düğmeler), `packages/ui/src/components/Button.tsx:46`.
   - Sorun: pencerede Kaydet, Vazgeç ya da X'e basmak kategoriyi o anki
     haliyle istenmeden kaydeder; yeni kategoride kategori oluşturulur,
     ad boşsa hata çıkıp pencere kapanır.
   - Düzeltme: `Button` ve pencerenin kapat düğmesinde varsayılan tür
     "button" olsun. Test: `tests/e2e-db/panel-katalog.spec.ts`.
7.2 **Oturum bitince panelde menüden geçilen ekranlar boş açılıyor.** Orta
   · veritabanı modu.
   - Yer: 39 yerde `if (!(await hasPanelSession())) return null;` (ör.
     `siparisler/page.tsx:23`); `yonetim/(panel)/layout.tsx:21-25`
     (giriş yönlendirmesi yalnızca tam yüklemede).
   - Sorun: 8 saat dolunca ya da hesap askıya alınınca menüden başka
     ekrana geçen yönetici bomboş sayfa görür; mesaj ya da yönlendirme yok.
     ADMIN-KULLANIM › 1 "giriş ekranına yönlendirilir" diyor.
   - Düzeltme: sayfalar boş yerine giriş ekranına yönlendirsin; panel
     istekleri 401 alınca da. Test: `tests/e2e-db/panel.spec.ts`.
7.3 **Garanti bitiş tarihi her tuşta kaydediliyor.** Orta · iki mod
   (muhtemel: klavyeyle yazınca kesinleşir).
   - Yer: `garantiler/WarrantiesClient.tsx:177-180`.
   - Sorun: günü "15" yazmak için "1"e basılınca ayın 1'i kaydedilir,
     kutu istek bitene kadar kapanır, "5" kaybolur; müşterinin garantisi
     yanlış günle kalır. Yıl yazarken ilk rakamda hata çıkar.
   - Düzeltme: tarih ekranda tutulsun, alandan çıkınca ya da Enter ile
     kaydedilsin. ADMIN-KULLANIM › 17.
7.4 **Stok satırında bir alan kaydedilirken yazılan diğer alan geri
   dönüyor.** Orta · veritabanı modu (muhtemel: yavaş ağda denenince).
   - Yer: `components/admin/stock/StockSourceDetail.tsx:281-287`.
   - Sorun: Adet değiştirilip Tab ile Fiyat'a geçilir; ilk kaydın yanıtı
     gelince Fiyat kutusu eski değere döner, yazılmaya devam edilen yanlış
     değer kaydedilir.
   - Düzeltme: eşitlemede yalnızca odakta olmayan ve değiştirilmemiş
     kutular güncellensin.
7.5 **Görsel yüklenirken yazılan diğer alanlar siliniyor.** Orta · iki mod.
   - Yer: `videolar/VideosClient.tsx:394`,
     `satis-temsilcileri/SalesRepsClient.tsx:241`,
     `bayiler/DealersClient.tsx:413`, `hakkimizda/AboutClient.tsx:99, 404`.
   - Sorun: görsel küçültülüp yüklenirken yazılan başlık, telefon ya da
     işaretlenen kutu, görsel gelince geri alınır; Videolar'da video
     yüklemesinin bilgisi de silinebilir.
   - Düzeltme: güncelleme o anki taslağa uygulansın (`setEditing((d) =>
     …)`); görsel yüklenirken Kaydet kapalı olsun.
7.6 **Mesajlar'daki "Sayfa" bağlantısı ziyaretçinin gönderdiği adrese
   gidiyor.** Orta · veritabanı modu.
   - Yer: `app/api/destek/route.ts:50` (`pageUrl: values.productUrl`,
     denetimsiz), `mesajlar/MessagesClient.tsx:184-189`.
   - Sorun: ziyaretçi adres olarak sahte bir giriş sayfası gönderir;
     yönetici ürün sayfasını açtığını sanarak dış siteye gider (oltalama).
   - Düzeltme: yalnızca "/" ile başlayan site içi yol kabul edilsin. Test:
     `tests/e2e-db/destek.spec.ts`.
7.7 **Sayı alanları denetlenmiyor: boş kutu 0 oluyor, sunucu hangi alan
   olduğunu söylemiyor, demo her değeri kaydediyor.** Orta · iki mod
   (K-110).
   - Yer: `components/admin/product/BasicsTab.tsx:59,121,128`,
     `ProductForm.tsx`, `bayiler/DealersClient.tsx:237,245`;
     `packages/db/src/admin-catalog.ts:879-906`, `admin-network.ts:165-181`;
     demo `packages/store/src/repo/products.ts`, `dealers.ts:25-34`.
   - Sorun: bayinin enlem kutusuna Google Maps'ten "41.0082, 28.9784"
     yapıştırılınca (ipucu bunu öneriyor) değer 0 olur, bayi haritada
     okyanusta çıkar; enlem 95 girilince veritabanı modu yalnızca "İstek
     geçersiz" der, demo kaydeder; ürün fiyatı boşaltılınca 0 ₺
     kaydedilir; KDV 150 ya da garanti 12,5 demo modunda kaydedilir.
   - Düzeltme: fiyat, KDV, garanti ve koordinat denetimi alan adıyla
     ortak kurala (`packages/data`) alınsın (4.12 ile birlikte); boş kutu 0
     sayılmasın; koordinat yapıştırılınca ikiye ayrılsın.
7.8 **Üyeler ekranında rol seçimi onay sorulmadan kaydediliyor.** Orta ·
   iki mod.
   - Yer: `uyeler/MembersClient.tsx`.
   - Sorun: tek tıkla bir üyeye "Yönetici" rolü verilebiliyor.
   - Düzeltme: rol değişikliğinde (özellikle yöneticiye) onay sorulsun.
7.9 **Stok fiyatı elle "1.250" yazılınca 1,25 ₺ kaydediliyor** (dosyada
   aynı metin 1.250). Düşük · iki mod (denendi).
   - Yer: `components/admin/stock/StockSourceDetail.tsx:305-308`.
   - Düzeltme: elle girişte de dosyadaki okuyucu (`parseNumber`)
     kullanılsın; okunamayan değerde uyarı.
7.10 **Stok dosyasında tarih biçimli hücre ve "1E3" hata vermeden sayı
   okunuyor.** Düşük · iki mod (denendi).
   - Yer: `packages/data/src/stock.ts:139-158`.
   - Düzeltme: tarih değeri ve rakam dışı harf içeren metin "okunamadı"
     sayılsın; adede üst sınır.
7.11 **Stok şablonu ürün düzeyindeki adedi her seçeneğe ayrı yazıyor.**
   Düşük · iki mod (denendi: 5 adet → şablon aynen geri yüklenince 10).
   - Yer: `packages/data/src/stock.ts:471`.
   - Düzeltme: ürün düzeyindeki satır şablonda tek satır (ürün koduyla)
     olsun.
7.12 **Boş bırakılan öne çıkan özellik, teknik özellik ve kutu içeriği
   satırları kaydediliyor.** Düşük · iki mod.
   - Yer: `components/admin/product/DescriptionTab.tsx`, `ListTabs.tsx`,
     `ProductForm.tsx`, `packages/db/src/admin-catalog.ts:768-776`.
   - Sorun: ürün sayfasında boş onay işaretli satır çıkar.
   - Düzeltme: kayıtta boş satırlar atılsın (form ve sunucu).
7.13 **Etkinlik web sitesi ve kullanım kılavuzu adresi denetlenmiyor.**
   Düşük · iki mod.
   - Yer: `EventForm.tsx:165`, `product/BasicsTab.tsx:151`,
     `packages/db/src/admin-content.ts:458`, `admin-catalog.ts:959`.
   - Sorun: "www.fuar.com" yazılırsa sitede bağlantı 404 açar.
   - Düzeltme: sosyal medya adreslerindeki `https://` (ya da "/") kuralı.
7.14 **İşlem Kaydı'nda "Görünüm" ve "Stok ayarı" kayıtları Mağaza
   Ayarları'na bağlanıyor.** Düşük · veritabanı modu.
   - Yer: `lib/admin-log-labels.ts:61-63, 90`.
   - Düzeltme: `rich_text` → `/yonetim/gorunum`, `stock` → `/yonetim/stok`.
7.15 **Sipariş detayında iç not kaydedilince yazılmış takip numarası ve
   iptal nedeni siliniyor.** Düşük · iki mod.
   - Yer: `siparisler/[id]/OrderDetailClient.tsx:49` (`key={order.updatedAt}`).
   - Düzeltme: `key` sipariş durumuna bağlansın.
7.16 **Seçenekli üründe "Fiyat farkı" kutusuna eksi ile başlanamıyor.**
   Düşük · iki mod (muhtemel).
   - Yer: `components/admin/product/OptionsTab.tsx:470-475`.
   - Düzeltme: metin ekranda tutulsun, kayıtta sayıya çevrilsin.

**Yalnızca bir modda olanlar (K-110; 7. parça):** Videolar › "Kendi
videomuz (dosya yükle)" ve "yeniden hazırla" yalnızca veritabanı modunda
(ADMIN-KULLANIM girişindeki "yalnızca veritabanı modunda olanlar"
listesinde yok); stok dosyası uygulanırken "önizlemeden sonra stok
değişti" denetimi yalnızca sunucuda; ürün ve bayi sayı alanlarının
denetimi yalnızca sunucuda (7.7); stok geçerlilik süresi demo modunda
sonucu denetlenmeden "Kaydedildi" diyor (`lib/admin-stock.ts`); sipariş
işlemleri demo modunda her zaman "başarılı" dönüyor (`lib/admin-sales.ts`).
Belgede yazılı olanlar: Seri Numaraları yalnızca demo (K-132); SAP
Aktarımı, posta kutusu satırı ve İşlem Kaydı tablosu yalnızca veritabanı.

**Sadeleştirme ve kod kalitesi (7. parça)**

- İngilizce sözcük: `ImagesTab.tsx` "markalı Zenweld placeholder".
- Hata metninden sekme tahmini (metin değişirse bozulur): `CouponForm.tsx:97`,
  `ProductForm.tsx`, `CategoryForms.tsx`, `content-form.tsx` (`errorTab`),
  `HeroClient.tsx`; sunucu yanıtına alan ya da sekme kodu eklensin.
- Kupon durum etiketleri iki yerde (`CouponsClient.tsx`,
  `EditCouponClient.tsx`); bölüm listesi üç yerde (`ProductsClient.tsx`,
  `BasicsTab.tsx`, `lib/catalog`).
- İşlem sürerken kapanmayan liste düğmeleri (çift tıklamada ikinci istek
  hata alır): `NewsListClient.tsx`, `EventsListClient.tsx`, `VideosClient.tsx`.
- Yeni üründe varsayılan kategori bölümle uyuşmayabiliyor (`ProductForm.tsx`).
- `AppearanceClient.tsx` eşitlemesi `updatedAt`'li karşılaştırma yüzünden
  başka sekmedeki değişikliği forma yansıtmıyor.
- `StockUpload.tsx` `colLetter` 26'dan sonraki sütunda yanlış harf.
- `DocumentsClient.tsx` "Sayfayı aç" `siteUrl()` kullanmıyor.

**Hız (7. parça):** içerik ekranları tek kayıt için bütün içeriği okuyup
tarayıcıya gönderiyor (`readContentPanel`, `readPagesPanel`; Videolar
yalnızca videolar için hepsini okuyor); ürün, kategori ve seçenek
ekranları her açılışta ve kayıttan sonra kataloğun tamamını gönderiyor;
Ürünler listesi sayfasız ve aramada her tuşta bütün satırlar yeniden
hesaplanıyor (`ProductsClient.tsx`); Haberler, Etkinlikler, Blog, Bayiler,
SSS, Belgeler listeleri sayfasız.

**Erişilebilirlik (7. parça)**

- Yalnızca fareyle açılan satırlar (`<tr onClick>`):
  `DealerApplicationsClient.tsx:69`, `ServiceRequestsClient.tsx:96`,
  `MessagesClient.tsx:84`, `ReturnRequestsClient.tsx:70`,
  `EmailParts.tsx:192`, `stock/StockByProduct.tsx:67`.
- "Dosya Yükle" klavyeyle ulaşılamıyor (gizli dosya kutusu):
  `ImageField.tsx:65`, `ImagesTab.tsx:80`, `content-form.tsx:303, 383`,
  `SchematicEditor.tsx:140`.
- Adı olmayan simge düğmeleri: `ImagesTab.tsx`, `ListTabs.tsx`,
  `content-form.tsx` (`GalleryField`).
- Hata ekran okuyucuya okunmuyor (`packages/ui/src/components/Misc.tsx:77`
  `Alert`'te `role="alert"` yok); uzun formda hata en üstte, Kaydet altta.
- Pencere (`Modal`) odağı içine almıyor ve tutmuyor.

**Test boşlukları (7. parça):** oturum bitince menüyle geçiş; kategori
formundaki yeni seçenek penceresi; garanti tarihinin klavyeyle yazılması;
stok satırında art arda iki alan; `/api/destek` adres denetimi; stok
dosyasında tarih hücresi, "1E3", şablon; görsel yüklenirken başka alan
yazma.

**Belge–kod uyuşmazlıkları (7. parça):** ADMIN-KULLANIM › 8 "Yeni Seçenek
Tanımı" (7.1); › 1 Oturum (7.2); › 17 "değişince hemen kaydedilir" (7.3);
giriş paragrafındaki "yalnızca veritabanı modunda olanlar" listesi
(Videolar eksik).

### 8. Site sayfaları ve bileşenleri

Bu parçada kritik ya da yüksek önemli bulgu yok. En büyük kazanç hızda:
veritabanı modunda her sayfanın HTML'ine kataloğun tamamı gömülüyor (aşağıda
Hız › 1); bu iş 1.1'deki POS bilgisi sızıntısını da kapatır. Önceki
incelemenin iki maddesi (görsel boyutları, Lorem ipsum) burada doğrulandı
ve bu parçaya alındı. Kararınızı bekleyen 17. ve 18. madde bu parçadan;
12. ve 16. madde genişledi.

8.1 **Fiyat panelde değişince açık sekmedeki müşteri siparişi
   tamamlayamıyor.** Orta · veritabanı modu.
   - Yer: `app/(site)/odeme/page.tsx:262-299`, `app/(site)/layout.tsx:47-51`,
     `packages/db/src/orders.ts:284-287`.
   - Sorun: müşteri siteyi açtıktan sonra panelde fiyat, kargo ücreti ya
     da taksit oranı değişir; "Öde"ye basınca sunucu "Fiyatlar güncellendi;
     ödenecek tutar artık X…" der. Ama tarayıcıdaki katalog yenilenmiyor
     (sitede `router.refresh()` hiç yok, sayfa geçişinde layout verisi
     yeniden istenmiyor); sepet eski tutarı göstermeye devam eder, her
     deneme aynı hatayı alır. Müşteri sayfayı elle yenilemedikçe çıkış
     yok. Stok bitince de aynı.
   - Düzeltme: bu hatada `router.refresh()` çağrılsın, yeni toplam
     gösterilsin. Test: `tests/e2e-db` "fiyat değişti → yeniden dene
     başarılı". WEBSITE-KULLANIM › Ödeme.
8.2 **Sunucunun hazırladığı sayfa kampanyayı son derlemenin anına göre
   hesaplıyor.** Orta · veritabanı modu.
   - Yer: `packages/store/src/hooks.ts` `useNow` (sunucuda `BUILD_TIME`),
     `packages/store/src/database.ts:34-37`, `next.config.mjs:83`;
     kullananlar `ProductCard.tsx`, `ProductDetailParts.tsx`,
     `HomeSections.tsx`, `EventList.tsx`.
   - Sorun: sayfalar 30 saniyede bir yeniden hazırlanıyor ama "şimdi" son
     yayının anı. Yayından sonra başlayan kampanyada HTML indirimsiz fiyat
     gösterir, Hot Sale bölümü yoktur; tarayıcıda kod çalışınca fiyat
     değişir, bölüm sonradan girer (sayfa kayar). Biten kampanyada HTML
     geçersiz indirimli fiyatı gösterir. Aynı sayfanın yapısal verisi
     (JSON-LD) gerçek saati kullandığı için Google'a giden iki fiyat
     çelişir. Son yayından bu yana süre uzadıkça sıklaşır.
   - Düzeltme: layout sunucuda sayfanın hazırlandığı anı da versin;
     `useNow` sunucuda ve ilk çizimde bunu kullansın. Test: `tests/e2e-db`
     derlemeden sonra başlatılan kampanyanın HTML'deki fiyatı.
8.3 **Ürün sayfasında Açıklama, Kutu İçeriği, Garanti ve SSS sekmeleri
   HTML'de yok.** Orta · iki mod (SEO).
   - Yer: `app/(site)/urun/[slug]/ProductPageClient.tsx:167-232`;
     `packages/ui/src/components/Tabs.tsx`.
   - Sorun: yalnızca seçili sekme çiziliyor (açılışta Teknik Özellikler).
     Ürünün uzun açıklaması sayfada görünür metin olarak bulunmuyor
     (denendi: `evomig-205-p` sayfasında açıklama yalnızca yapısal veride);
     Google tıklamadığı için hiç görmüyor.
   - Düzeltme: bütün sekmeler çizilsin, seçili olmayanlar gizlensin;
     `Tabs`'a `role="tablist"`, `role="tab"`, `aria-selected`. Test:
     ürün HTML'i açıklamayı içerir. SEO.md › 16, WEBSITE-KULLANIM › Ürün
     sayfası.
8.4 **Yer tutucu metin (Lorem ipsum) Google'a giden yapısal veriye de
   giriyor.** Orta · iki mod.
   - Yer: `lib/seo.ts:221-236` (`productDescription`), `lib/seo.ts:517`
     (`faqJsonLd`, anasayfanın ilk 6 sorusu).
   - Sorun: 40 ürünün 31'inin açıklaması "… Lorem ipsum …"; bu metin
     ürünün yapısal verisine (Product `description`) ve Açıklama sekmesine
     gidiyor. SSS'nin 5. ve 6. sorusunun cevabı da Lorem ipsum ve
     anasayfanın SSS yapısal verisine giriyor (denendi). Site
     `zenweld.com`'da açılınca Google bu metni okur.
   - Lorem ipsum'un geçtiği bütün yerler: `HomeSections.tsx:203-204`
     (Neden Zenweld?'in 5 kutusu), `ProductPageClient.tsx:202-204` (Garanti
     sekmesi), `teklif-al/page.tsx:370` (alan ipucu),
     `hesabim/adreslerim/page.tsx:51` (boş adres durumu); örnek veride
     `products.seed.ts` (31 ürün açıklaması), `content.seed.ts` (6 blog
     yazısının özeti ve gövdesi, SSS 5 ve 6, örnek teklif mesajları),
     `orders.seed.ts` ve `users.seed.ts` (örnek adreslerde "Lorem Mah.");
     `blog/[slug]/layout.tsx:38` ve `highlights.ts` yalnızca yorumda ya
     da süzgeçte.
   - Düzeltme: gerçek metin gelene kadar yapısal veri yer tutucuyu atsın
     (`packages/data/src/highlights.ts`'teki `LOREM` kalıbı); arayüzdeki
     yer tutucular gerçek metinle değişsin ya da kaldırılsın (metinler
     sahibinden). Test: yapısal veride yer tutucu yok (birim testi).
8.5 **Kategoride seçilen sıralama 2. sayfaya taşınmıyor.** Düşük · iki mod
   (bugün hiçbir kategoride 24'ten fazla ürün yok; katalog büyüyünce
   görünür).
   - Yer: `components/product/CategoryListing.tsx:51,89-93`,
     `components/common/Pager.tsx:33`.
   - Sorun: "Fiyat: artan" seçilip 2. sayfaya geçilince liste "Önerilen"
     sıranın 2. sayfasını gösterir; bazı ürünler iki kez görünür, bazıları
     hiç görünmez.
   - Düzeltme: sıralama da filtreler gibi adrese yazılsın. Test:
     `tests/e2e/sayfalama.spec.ts`. WEBSITE-KULLANIM › Kategori sayfası.
8.6 **Ödemede 1,5 saniyelik bekleme iptal edilmiyor.** Düşük · iki mod.
   - Yer: `app/(site)/odeme/page.tsx:276` (veritabanı), `:336` (demo).
   - Sorun: "Öde"ye basıp hemen "Sepete dön"e ya da Geri'ye basan
     müşterinin siparişi yine verilir, sepeti boşalır, sipariş sayfasına
     çekilir. Demo modunda sipariş kaydı hata verirse düğme "İşleniyor"da
     kalır.
   - Düzeltme: bekleme sayfadan çıkınca iptal edilsin; demo yolunda hata
     yakalansın. Gerçek POS bağlanınca bu taklit zaten kalkar (K-97).
8.7 **Alt bilgideki yıl 1 Ocak'ta sayfa hatası verecek.** Düşük · demo
   modunda yeniden derlenene kadar her sayfa; veritabanı modunda sayfa
   yeniden hazırlanana kadar.
   - Yer: `components/layout/Footer.tsx:138` (`new Date().getFullYear()`
     tarayıcı bileşeninde).
   - Sorun: 2026'da hazırlanmış HTML 2027'de açılınca metin tutmaz; React
     hata verip sayfayı tarayıcıda baştan çizer (yavaşlama, konsol hatası).
     Dört hafta sonra demo adresinde her sayfada görülür.
   - Düzeltme: yıl sunucuda üretilsin ya da `useNow` kullanılsın.
8.8 **Aramada sabit sayfaların başlığı anahtar kelime kırpıntısı.** Düşük ·
   iki mod.
   - Yer: `lib/search/search-client.ts:47-60, 148`.
   - Sorun: başlık, anahtar kelime dizisinin ilk üç sözcüğü: "Teklif Al
     kurumsal", "İletişim destek yardım", "Ürün Seçici hangi".
   - Düzeltme: sabit sayfalara ayrı başlık (`lib/page-meta.ts`'teki ad).
8.9 **Bozuk teklif listesi kaydı bütün siteyi hata sayfasına düşürüyor.**
   Düşük · iki mod.
   - Yer: `lib/quote-list.tsx:83-90` (`JSON.parse(raw) as QuoteLineItem[]`).
   - Sorun: tarayıcı deposundaki değer dizi değilse (`null`, nesne) site
     layout'undaki sağlayıcı hata verir; o tarayıcıda her sayfa genel hata
     sayfasına düşer, "Tekrar dene" düzeltmez. Başka sekmedeki değişiklik
     alınmıyor, adede üst sınır yok.
   - Düzeltme: sepetteki gibi denetimli okuma (`parseStored`), sekme
     eşitlemesi ve adet sınırı (`lib/cart.tsx:106-124`).
8.10 **Giriş ve üyelikten sonra müşteri geldiği yere dönmüyor.** Düşük · iki
   mod.
   - Yer: `odeme/page.tsx:122` ("Üye Ol" `/kayit`, `next` yok),
     `kayit/page.tsx:104` (hep `/hesabim`), `AccountShell.tsx:36`.
   - Sorun: ödemeden üye olan müşteri sepetine kendisi dönmek zorunda;
     oturumu kapanmışken sipariş sayfasını açan müşteri girişten sonra
     siparişi değil Genel Bakış'ı görür.
   - Düzeltme: `/kayit?next=/odeme` (girişteki site içi adres denetimiyle);
     Hesabım girişi bulunduğu sayfayı `next` olarak versin.
8.11 **Bazı formlarda çift gönderim engeli yok.** Düşük · veritabanı modu.
   - Yer: `kayit/page.tsx:57-105`, `hesabim/adreslerim/page.tsx:121-126`,
     `components/shop/CouponField.tsx:60-65`.
   - Sorun: adres formunda çift tıklama iki adres ekler; kayıtta ikinci
     istek, ilki başarılı olduğu halde "e-posta kayıtlı" hatası gösterir.
   - Düzeltme: istek sürerken düğme kapalı (iletişim formundaki gibi).
8.12 **Çerezler reddedilse de Google Haritalar yükleniyor.** Düşük · iki mod
   (muhtemel: deneme sunucusunda `/iletisim` açılıp çerez listesine
   bakılarak kesinleşir).
   - Yer: `app/(site)/iletisim/page.tsx:167-173`, `CookieBanner.tsx`.
   - Sorun: "Tümünü Reddet" diyen ziyaretçinin İletişim sayfasında iki
     Google Haritalar çerçevesi yükleniyor; Google kendi çerezini
     yazabilir. YouTube'da tıklamadan yüklememe kuralı var (K-125).
   - Düzeltme: harita yerine kapak ve "Haritayı göster" düğmesi (YouTube
     gibi) ya da yalnızca "Yol tarifi" bağlantısı. WEBSITE-KULLANIM ›
     İletişim, çerez politikası.

**Hız (8. parça; ölçümler bugünkü derlemelerden, ilk dört madde en büyük
kazanç)**

1. **Veritabanı modunda her sayfanın HTML'ine katalog ve içerik
   gömülüyor:** `/sss` 36 → 200 KB (gzip 8 → 33 KB), `/hakkimizda` 59 →
   232 KB, anasayfa 434 → 617 KB (gzip 31 → 59 KB); sayfa başına yaklaşık
   +165 KB. En ağır alanlar ürünlerin seçenekleri, açıklaması ve teknik
   özellikleri, `settings.shop`. Yer: `lib/server/catalog.ts:62-73`,
   `app/(site)/layout.tsx:50`. Düzeltme: layout'a ince katalog (menü, kart
   ve sepetin kullandığı alanlar); tam ürün yalnızca ürün sayfasına;
   arama dizini arama açılınca. 1.1'i de kapatır.
2. **Metin sözlüğü her sayfada iki kez iniyor:** iki parça (49 KB, gzip
   17 KB) `tr`'nin tamamını içeriyor; ikincisi genel hata sayfasının
   (`app/global-error.tsx:3`). Düzeltme: genel hata sayfası dört metnini
   küçük ayrı bir modülden alsın; sayfa başına ~17 KB gzip.
3. **Anasayfa çok büyük: 3.700 öğe, 434 KB HTML.** Üç ürün şeridi listeyi
   iki kez (az ürün varsa 8'e tamamlayıp iki kez) basıyor
   (`ProductMarquee.tsx:99-100`). Düzeltme: ikinci kopya sayfa
   canlandıktan ve şerit ekrana yaklaştıktan sonra eklensin. SEO.md › 18
   madde 7'deki "React'in iki ~280 ms'lik işi" ile doğrudan ilgili.
4. **Her ürün kartı sepetin bütün değerine bağlı:** sepete her eklemede ve
   dakikada bir (`useNow`) sayfadaki bütün kartlar (anasayfada 48+) ve
   başlık yeniden çiziliyor (`ProductCard.tsx:196`). Düzeltme: sepet
   bağlamı değişmeyen işlemler ve değişen durum olarak ikiye bölünsün;
   kart `memo` olsun.
5. **Veritabanı modunda tarayıcı deposunun kayıt kodu her sayfada iniyor**
   (95 KB, gzip 32 KB; sipariş, servis talebi, servis fiyatı kodu):
   `@zenweld/store` okuma ve yazmayı tek kapıdan veriyor (ör.
   `lib/cart.tsx:28`). Nedeni ve düzeltmesi: 9.7.
6. **Karşılama penceresi ve animasyonu her sayfanın temel paketinde**
   (`WelcomeGate.tsx:4`); pencere gösterilecekse yüklensin.
7. **Mega menü ve menü simgeleri başlıkta baştan yükleniyor**
   (`Header.tsx:21`, `MenuIcons.tsx` 370 satır); arama penceresi gibi ilk
   açılışta yüklensin.
8. **Gereksiz tarayıcı bileşenleri:** `HomeSections.tsx` içinde
   `FinderBand`, `WhyZenweld`, `CtaCards`; `TrustStrip`, `Breadcrumbs`,
   `PageShell`, `CatalogAbout`; `Footer`'ın bülten formu dışı. `useT()`
   gerçek bir hook değil; bunlar sunucu bileşeni olabilir.
9. **`/force` açılışında 5 görsel birden yüksek öncelikli**
   (`ForcePage.tsx:151,166`); yalnızca usta öncelikli olmalı (SEO.md › 18
   madde 8'e ek).
10. **Yorumlardaki videolar sayfa açılırken iniyor**
    (`packages/ui/src/components/ProductReviews.tsx:240,299`);
    `preload="none"`.
11. **Görsellerde `width`/`height` yok:** 7 `<img>`'nin hiçbirinde
    (`ProductImage` dahil); sayfa kayması (SEO.md › 18'de anasayfa 0,30).
    Görsel optimizasyonu YAPILACAKLAR › Hız'da da var.
12. Ödeme sayfası sözleşme metninin bağlamını her tuşta yeniden kuruyor
    (`odeme/page.tsx:232`); yalnızca pencere açıkken.
13. Yalnızca demo: örnek veri parçası 248 KB (gzip 76 KB); canlıyı
    etkilemez.

**SEO (teknik; 8. parça)**

- Ürün sekmeleri (8.3) ve Lorem ipsum (8.4) yukarıda.
- Mega menü ve telefon menüsündeki grup ve kategori bağlantıları HTML'de
  yok (`Header.tsx:250`, menü açılınca çiziliyor); iç bağlantı yalnızca
  bölüm sayfası üzerinden.
- Kapağı ve YouTube kimliği olmayan video site haritasına site kökünü
  kapak olarak yazıyor (`app/sitemap.ts:36-39`); böyle video haritaya
  alınmasın.
- `NEXT_PUBLIC_SITE_URL` şemasız yazılırsa (`zenweld.com`) adres
  `https://`'siz kalıyor (`lib/seo.ts:41`); `https://` eklensin.
- Bulunamayan üründe yalnızca başlık dönüyor (`urun/[slug]/page.tsx:48`);
  `noindex` eklensin (grup ve kategoride var).
- Ürünsüz kategoriler: kararınızı bekleyen 18. madde.

**Erişilebilirlik (8. parça)**

- Ürün şeritlerinin ikinci kopyası ekran okuyucudan gizli değil; Tab her
  kartı iki kez geziyor; şerit klavye odağında durmuyor
  (`ProductMarquee.tsx:103-118`).
- Pencereler: `Modal`'da `aria-labelledby` yok, odak kapanınca geri
  dönmüyor (7. parçadaki maddeye ek); `MobileDrawer.tsx`, telefon filtre
  penceresi (`CategoryListing.tsx:185-209`) ve `SearchOverlay.tsx`'te
  `role="dialog"` ve Esc yok.
- Etiketsiz alanlar: arama kutuları (`SearchOverlay.tsx:100-107`,
  `arama/page.tsx:58-63`), bülten e-postası (`Footer.tsx:98-105`).
- 18 yerde bağlantının içinde düğme (`<a><button>`; sepet, ödeme, Teklif
  Al, Hesabım sayfaları, karşılama penceresi); `Button` bağlantı olarak
  çizilebilsin.
- Sekmelerde `tablist`/`tab`/`aria-selected` yok (`Tabs.tsx`); hata
  mesajları duyurulmuyor (`Alert`, 7. parçada da yazılı).
- Kart üstündeki favori düğmesinin adı sabit "Favori", `aria-pressed` yok
  (`ProductCard.tsx:52-55`); hesap menüsü ve menülü başlık düğmelerinde
  `aria-expanded` yok, hesap menüsü Esc ile kapanmıyor (`Header.tsx`).

**Yalnızca bir modda olanlar (K-110; 8. parça):** ürün yapısal verisinde
yıldızlar yalnızca veritabanı modunda; linki değişen kaydın 301'i
veritabanı modunda sunucuda, demo modunda tarayıcıda; sınır dışı sayfa
(`/sayfa/99`) veritabanı modunda 404, demo modunda "Bu sayfada kayıt yok";
yorum videosu sınırı 10 MB / 2 MB; okuma hatasında favoriler, adresler ve
teklif, garanti, servis, mesaj listeleri veritabanı modunda boş görünüyor
(`lib/favourites.tsx:88`, `lib/addresses.ts:39`, `lib/member-records.ts:46-51`;
1.8'deki "sipariş yok" ile aynı türden); panelden eklenen ürün, grup ve
kategori demo modunda yalnızca o tarayıcıda.

**Karara dokunanlar (8. parça):** K-50: alt bilgideki bülten formu
"Bültenimize kaydoldunuz" diyor ama adres bir yere gitmiyor; Bülten
adımında (YAPILACAKLAR › 1) düzelecek. K-125: YouTube kapakları ve harita
parçaları sayfa açılırken dış adrese gidiyor; SEO.md › 18 madde 13'te
bekliyor.

**Sadeleştirme ve kod kalitesi (8. parça)**

- `FilterState.maxPrice` hiç ayarlanmıyor; ölü kod
  (`ProductFilters.tsx:12,17,118`).
- `lib/catalog.ts:55-87`: fonksiyonların varsayılanı örnek veri; çağıran
  unutursa veritabanı modunda sessizce örnek veriyle çalışır.
- `lib/quote-list.tsx` ile `lib/cart.tsx` aynı işi iki ayrı biçimde
  yapıyor; ortak yardımcı.
- `lib/payment.ts`: dosya başlığı "DEMO" diyor, sunucu da kullanıyor.
- `hesabim/siparislerim/[code]/page.tsx:166,173`: `key={l}`; aynı iki
  adres satırında çakışır.
- `ProductReviewsSection.tsx:80-93`: `forEach(async …)` içinde görsel
  küçültme hatası yakalanmıyor; bozuk görselde mesaj çıkmıyor.
- `hesabim/adreslerim/page.tsx:46-55`: son adres silinemezse hata
  görünmüyor.
- `tr.ts` dışındaki site metinleri: kararınızı bekleyen 12. madde.
  İngilizce: "online" (`tr.ts`'te 7 yer), arama düğmesinde Windows'ta da
  "⌘K".

**Test boşlukları (8. parça):** fiyat değişince ödemenin toparlanması;
derlemeden sonra başlayan kampanyanın HTML'i; ürün HTML'inde açıklama;
sıralama ile sayfalama; karşılama penceresi açıkken ödeme ve giriş; bozuk
teklif listesi kaydıyla açılış; yapısal veride yer tutucu; pencerelerde
klavye odağı.

**Belge–kod uyuşmazlıkları (8. parça):** SEO.md › 18 madde 1 "ilk sayfanın
görseli önce indir diye işaretlenir: Yapılacak" diyor, kodda yapılmış
(`HomeHero.tsx:190`); SEO.md › 18 "Dokunulmayanlar"da demo örnek verisi
~47 KB yazıyor, bugün gzip 76 KB; `lib/server/catalog.ts:33` yorumu
"kataloğun tamamı ~110 KB" diyor, ölçülen fark ~165 KB; WEBSITE-KULLANIM
› Kategori sayfası sıralamanın sayfa değişince sıfırlandığını yazmıyor
(8.5).

### 9. Demo modu (`packages/store`)

Bu parçada kritik ya da yüksek önemli bulgu yok; bulguların hepsi demo
modunda (herkese açık önizleme), biri veritabanı modunun paketiyle ilgili.
Yardımcının 6 kanıt testi burada da çalıştırıldı, hepsi geçti. Genel durum
iyi: okuma fonksiyonları ve kayıtlar paylaşılan veriyi yerinde
değiştirmiyor (dondurulmuş veriyle denendi); veritabanı modunda tarayıcı
deposuna yazılmıyor, eski demo kaydı siliniyor, örnek veri pakete girmiyor;
CSV dışa aktarımında formül etkisizleştirme doğru.

9.1 **Eski ve yeni yayının açık iki sekmesi birbirinin verisini durmadan
   siliyor.** Orta · demo modu.
   - Yer: `packages/store/src/database.ts:76-93` (sürüm tutmazsa örnek
     veriyi yazar), `:115-121` (başka sekmedeki değişiklik olayı).
   - Sorun: `DB_VERSION` artan bir yayından sonra eski sekme açık kalır,
     yeni sekme açılır. Yeni sekme kendi örnek verisini yazar; eski sekme
     bunu duyup okur, sürüm tutmadığı için kendi eski örnek verisini yazar;
     yeni sekme aynısını yapar. Döngü iki sekme açık kaldıkça sürer (denendi:
     50 turda durmadı, depodaki sürüm 117, 118, 117, 118… gidip geldi). Her
     turda 1,2 MB baştan üretilip yazılır; iki sekmede panelde yapılan her
     değişiklik bir tur içinde silinir.
   - Düzeltme: başka sekmeden gelen olayda depodaki sürüm bu yayınınkinden
     farklıysa depoya yazılmasın ("Site güncellendi, sayfayı yenileyin"
     uyarısı); örnek veri depoya yalnızca ilk yüklemede yazılsın. Test:
     `tests/unit`'te sahte depoyla `database.ts` denemesi (sürüm farkı,
     bozuk kayıt, olay). VERITABANI › 18.
9.2 **Örnek bayi ve satıcı stoğu, ziyaretçinin ilk gelişinden 3 gün sonra
   sitede görünmüyor.** Orta · demo modu.
   - Yer: `packages/store/src/database.ts:82` (sürüm tutarsa kayıt aynen
     kullanılır), `:65` (depo kapalıysa örnek veri yayın anına göre
     kurulur); `packages/data/src/seed/stock.seed.ts:56-57` (yükleme
     zamanları kurulum anına göre); `settings.seed.ts:156` (`staleDays: 3`,
     K-28).
   - Sorun: siteyi bir kez açan ziyaretçi 3 günden sonra yeniden gelirse
     (arada `DB_VERSION` artmadıysa) hiçbir üründe "Stoktaki Bayiler" ve
     online satıcı görmez; panelde bütün kaynaklar "güncellenmedi · sitede
     gizli" olur (denendi: kurulumda 40 üründe 861 bayi eşleşmesi, 4 gün
     sonra 0). Çerezleri engelleyen ziyaretçide son yayın 3 günden eskiyse
     ilk ziyarette de boş. İlk kez gelen görmediği için fark edilmiyor.
   - Düzeltme: kural (K-28) aynı kalır; örnek verinin kurulum anı saklanır,
     yüklemede panelde dokunulmamış örnek stok satırlarının tarihi bugüne
     kaydırılır; depo kapalıyken yayın anı yerine bugün kullanılır. Test:
     tarihi ilerletilmiş örnek veriyle stok görünür. VERITABANI › 18,
     STOK.md.
9.3 **Demo modunda bayi silinince servis talepleri silinmiş noktaya bağlı
   kalıyor.** Düşük · demo modu (K-110 farkı).
   - Yer: `packages/store/src/repo/dealers.ts:37-48`; veritabanında bağ
     boşalıyor (`packages/db/src/schema/support.ts:41`).
   - Sorun: talep hiçbir servisin göremediği noktada kalır; yönetici durumu
     "İşlemde" yapabilir (veritabanı modunda "Önce talebi bir servis
     noktasına atayın." der; denendi). Bayilik başvurusundaki bayi bağı da
     demo modunda boşalmıyor.
   - Düzeltme: `deleteDealer` talepteki ve başvurudaki bağı boşaltsın.
     Kararınızı bekleyen 9. maddeyle birlikte ele alınır. Test:
     `tests/unit/teknik-servis.test.ts`.
9.4 **Demo modunda ürün silinince şeması, kurulum fiyatı, yedek parça ve
   video bağı kalıyor.** Düşük · demo modu (K-110 farkı).
   - Yer: `packages/store/src/repo/products.ts:131-150`; veritabanında
     zincirle siliniyor ya da boşalıyor (`schema/service.ts:171, 183, 240`,
     `schema/content.ts:90`).
   - Sorun: kayıtlar ekranlarda görünmüyor ama panelden silinemiyor,
     depoda yer tutuyor, Excel dışa aktarımına girebiliyor.
   - Düzeltme: `deleteProduct` bu dört bağı da temizlesin. Test:
     `tests/unit/yedek-parca.test.ts` ya da `patlak-sema.test.ts`.
9.5 **Depo doluyken "oldu" diyen dört işlem daha** (1.7'deki `placeOrder`
   bulgusunun devamı). Düşük · demo modu (denendi).
   - Yer: `repo/returns.ts:39-58` (iade talebi numara veriyor, kayıt yok),
     `users.ts:69-79` (adres), `commerce.ts:130-144` ("Ödeme alındı"),
     `coupons.ts:67-86` (kupon).
   - Sorun: deposu dolu tarayıcıda üye iade talebi açar ya da adres ekler;
     site talep numarası verir, kayıt yoktur. Panelde kırmızı uyarı var,
     Hesabım'da yok.
   - Düzeltme: bu işlemler kaydın yazılıp yazılmadığına baksın (`mutate`'in
     sonucu); yazılamadıysa hata dönsün. Test: aynı sahte depoyla birim
     testi.
9.6 **Demo modunda iade talebinde aynı satır iki kez gelirse sipariş
   adedinden fazlası kabul ediliyor.** Düşük · demo modu (bugünkü ekran her
   satırı bir kez gönderiyor; denendi: 1 adetlik siparişe 2 adet iade).
   - Yer: `packages/store/src/repo/returns.ts:49-51`; veritabanı modu
     reddediyor (`packages/db/src/orders.ts:465`).
   - Düzeltme: denetim `packages/data/src/returns.ts`'e tek fonksiyon olarak
     alınsın, iki mod onu çağırsın. Test: `tests/unit/iade.test.ts`.
9.7 **Veritabanı modunda demo yazma kodu her sayfanın paketinde** (8.
   parça Hız › 5'in nedeni). Düşük · veritabanı modu (hız; veri sızıntısı
   yok).
   - Yer: 95 KB (gzip 32 KB) parça, anasayfa ve İletişim dahil her sayfada;
     içinde `database.ts`, `files.ts`, servis, sipariş, iade, kupon, üye ve
     belge kayıt kodu.
   - Neden: mod tarayıcıda çalışırken seçiliyor (`const server = api !==
     null`: `lib/cart.tsx:133`, `lib/member-orders.ts:34`,
     `lib/admin-files.ts:49`, `lib/admin-panel.ts:45-46`); derleyici demo
     yolunu atamıyor. `@zenweld/store` tek kapıdan (`export *`) her şeyi
     veriyor.
   - Düzeltme: bu yerlerde mod derleme sabitinden okunsun
     (`NEXT_PUBLIC_DATA_SOURCE`, `ServiceDesk.tsx:74`'teki gibi); gerekirse
     paket okuma ve demo yazma olarak iki girişe bölünsün. Sonra paket
     yeniden ölçülür, SEO.md › 18'e yazılır.

**Demo ile veritabanı modu farkları (K-110; 9. parça; ekranda görünmeyenler
dahil):** bayi silme (9.3), ürün silme (9.4), tekrarlı iade satırı (9.6);
garanti kaydında kayıtlı seri no ile eksik form: demo önce "kayıtlı" der,
veritabanı önce form hatasını (`warranties.ts:41`, `db/src/forms.ts:466-476`);
kargo, üye silme ve rol, değişmeyen stok satırı: demo
denetimi daha gevşek ama ekran ikisinde de engellediği için kullanıcı fark
görmüyor (`commerce.ts:147-152`, `users.ts:40-56`, `stock.ts:366-409`).

**Hız (9. parça; yalnızca demo):** her kayıtta bütün veri kopyalanıp (≈6 ms)
metne çevriliyor (≈4 ms) ve 1,2 MB depoya yazılıyor; bütün listelerin
kimliği değiştiği için veriyi kullanan her bileşen baştan hesaplıyor
(`database.ts:161-179`). Her sayfa yüklemesinde örnek veri yalnızca ilk
çizim için bir kez daha üretiliyor (≈25 ms; `:104-108`). Başka sekmedeki her
kayıtta 1,2 MB yeniden okunuyor. Örnek verinin %43'ü bayi stoğu (521 bin
karakter). Demo modunda yorum videosu ve fatura sınırı 2 MB (K-128): metne
çevrilince ≈2,7 milyon karakter; örnek veriyle birlikte tarayıcının ~5 MB
sınırına yaklaşıyor (muhtemel: ikinci dosya sığmaz; tarayıcıda denenmedi).

**Sadeleştirme ve kod kalitesi (9. parça)**

- `returns.ts:33-38` ve `packages/db/src/orders.ts:432-436` yorumları
  "bireysel üye" diyor; kural bireysel ve kurumsal (K-65).
- `reviews.ts:35-36`: sahipsiz kalmış yorum bloğu.
- Kayıt nesnesi hem taslağa konuyor hem döndürülüyor (`stock.ts:302-321`,
  `warranties.ts:49-59`); çağıran değiştirirse bellekteki veri habersiz
  değişir. Diğer yerlerdeki gibi kopya konsun.
- Kullanılmayan dışa aktarımlar (0.3 ve 0.4'tekilere ek): `MAX_DOCUMENT_BYTES`,
  `NewReturnRequest`, `SourcedStockRow`, `findCouponByCode`.
- `warehouse.ts:13`: alan yoksa önbellek hiç tutmuyor.
- `database.ts:50-54` yorumu "veri yalnızca bellekte tutulur" diyor; depo
  var ama yazılamıyorsa değişiklik hiç uygulanmıyor (bilinçli; yorum
  ayırmıyor).

**Test boşlukları (9. parça):** `database.ts`'in tarayıcı yolu hiç
denenmiyor (sürüm farkı, bozuk kayıt, depo dolu, başka sekme olayı); depo
doluyken işlemlerin sonucu; silme temizlikleri; tekrarlı iade satırı;
ilerletilmiş tarihle stok görünürlüğü.

**Belge–kod uyuşmazlıkları (9. parça):** VERITABANI.md'de "ürün silinince
silinir/boşalır" (184-185, 1249, 1256, 1368) yalnızca veritabanı modu için
doğru; § 2'deki farklar listesinde yok (9.3, 9.4). VERITABANI › 18 ve
README › Demo: örnek stoğun 3 gün sonra gizlendiği ve depo kapalıyken yayın
anının kullanıldığı yazmıyor (9.2).

### 10. Küçük paketler (`ui`, `utils`, `i18n`, `auth`)

Bu parçada kritik ya da yüksek önemli bulgu yok. Yardımcının 7 bulgusundan
3'ü raporda vardı (ay sonu taşması: karar 11, oraya "NaN" notu eklendi;
panelin tarih-saat alanları: 4.6; "mevcut şifre" denemesi: 2.4). Genel durum
iyi: şifre kuralı istemcide ve sunucuda aynı fonksiyonla; oturum anahtarı
rastgele ve veritabanında özetli; Türkçe I/İ/ı/i aramada doğru; sayfalama
sınırları doğru; `tr.ts`'teki 57 şablonun yer tutucuları kodla birebir
eşleşiyor. Kararınızı bekleyen 19. ve 20. madde bu parçadan; 16 genişledi.

10.1 **Ürün görselinin yer tutucusu adın 34. karakterinde kesilince sayfa
   düşüyor ya da yer tutucu bozuluyor.** Orta · iki mod (denendi).
   - Yer: `packages/ui/src/components/ProductImage.tsx:12-31` (`.slice(0, 34)`
     HTML kaçışından sonra); ürün kartı, ürün sayfası, etkinlik, haber ve
     panel listeleri kullanıyor.
   - Sorun: adın 33–34. karakterine emoji denk gelirse
     `encodeURIComponent` hata fırlatır, bileşen ve sayfa hata sayfasına
     düşer ("Kaynak Eldiveni ve Kaynak Önlüğü 😀 seti"). 30–34. karakterde
     `&` varsa `&amp;` ortadan kesilir; görsel yüklenemezse yer tutucu
     yerine kırık görsel çıkar.
   - Düzeltme: önce kısalt (harf harf), sonra kaçır (`@zenweld/utils`
     `escapeHtml`; buradaki kopya kalkar). Test: birim testi.
10.2 **Yorum formunda üyenin adı, sayfa doğrudan açılınca gelmiyor.** Düşük
   · iki mod.
   - Yer: `packages/ui/src/components/ProductReviews.tsx:95`
     (`useState(defaultName)`), `ProductReviewsSection.tsx:41`.
   - Sorun: giriş yapmış üye ürün sayfasını doğrudan açar ya da yeniler;
     ilk çizimde üye bilgisi henüz yok, sonradan gelen ad alana girmez.
     Site içinden gezinerek gelince çalışıyor.
   - Düzeltme: form açılırken ad o anki üyeden doldurulsun.
10.3 **Demo modunda profil kaydedilemese de "Profiliniz güncellendi."
   deniyor.** Düşük · demo modu.
   - Yer: `packages/auth/src/auth-context.tsx:307-315` (`saveUser` sonucuna
     bakılmıyor; aynı dosyadaki şifre değiştirme ve hesap silme bakıyor).
   - Düzeltme: kayıt yazılamazsa "depo dolu" hatası dönsün.
10.4 **Metindeki yer tutucular `replace` ile dolduruluyor; değerdeki `$`
   dizileri ve `{…}` metni bozuyor.** Düşük · iki mod (denendi).
   - Yer: `tr.ts`'teki 57 şablonun kullanım yerleri; ör.
     `app/(site)/arama/page.tsx:74-76`, `app/api/uyelik/[islem]/route.ts:115-121`.
   - Sorun: aramaya `$' abc` yazılınca başlık bozuk çıkar; adı "Ali {link}"
     olan üyenin sıfırlama e-postasında bağlantı selamlama satırına girer
     (yalnızca kendini etkiler). Güvenlik sorunu değil (React kaçırıyor).
   - Düzeltme: `@zenweld/utils`'e tek geçişte dolduran `fill(şablon,
     değerler)`; kullanım yerleri ona geçer. Test: birim testi.

**Hız (10. parça)**

- **Biçimleyiciler her çağrıda yeniden kuruluyor**
  (`packages/utils/src/format.ts:2, 17, 31, 42`): 20.000 çağrıda
  `formatPrice` 643 ms → bir kez kurulunca 10 ms; `formatDateTime` 1.205 ms
  → 22 ms (ölçüldü). Fiyat ve tarih her listede, her kartta yüzlerce kez
  çağrılıyor. Düzeltme: dört biçimleyici modülde bir kez kurulsun.
- `ProductImage.tsx:59`: yer tutucu SVG her görsel için her çizimde
  üretiliyor; yalnızca görsel yüklenemezse gerekir.
- `Modal.tsx:35`: Esc dinleyicisi her çizimde söküp takılıyor (çağıranlar
  satır içi `onClose` veriyor).

**Metinler (`tr.ts`; 10. parça)**

- Kullanılmayan 13 anahtar (TypeScript'in başvuru sayımıyla):
  `common.add`, `common.all`, `home.faqSubtitle`, `home.blogSubtitle`,
  `product.requestQuote`, `product.faq`, `cart.link`, `checkout.bankName`,
  `checkout.iban`, `orders.orderNo`, `orders.viewDetails`,
  `service.approvalDone`, `reviews.sending` (yorum gönderilirken düğme
  "Gönder" yazmaya devam ediyor; bu metin gösterilsin).
- Yazım: "Firma Ünvanı" → "Firma Unvanı" (`tr.ts:373, 420, 955`; 313'te
  doğru); "Anasayfaya Dön" (`:327`) ile "Ana sayfaya dön" (`:1296-1297`)
  tutarsız → "Ana sayfa"; "Sizlere … maili üzerinden dönüş sağlıyor
  olacağız" (`:330`) → "Size … adresinden dönüş yapacağız".
- Kampanya rozetinde "'e kadar" eki saate göre yanlış ("00:30'e kadar",
  `packages/ui/src/components/CampaignBadge.tsx:29`) → "Bitiş: {tarih}".
- Yorum ortalaması "4.5" yazıyor (`ProductReviews.tsx:138`) → "4,5".
- "En az 8 karakter" ve "15 dakika" metne gömülü (`tr.ts:428, 440, 1108`);
  kuraldaki sayı değişirse metin eski kalır; `{min}` gibi doldurulsun.
  `service.statusTooMany` ile `auth.errors.tooManyAttempts` aynı metin.
- `tr.ts:1183`: panel metinlerinin açıklaması `b2b` bölümünün üstünde
  kalmış.
- İngilizce ve katalog yazımı: kararınızı bekleyen 20. madde; çerez metni:
  19; "demo" ima eden metinler: 16.

**Karara dokunanlar (10. parça):** K-94'ün "e-posta ele verilmesin" ilkesine
uymayan kayıt mesajı ve hesap kilidi 2.2 ve kararınızı bekleyen 6. maddede
yazılı. K-47: güven şeridi sabit metin ("₺5.000 üzeri ücretsiz kargo",
"12 taksit"); panelde kargo sınırı ya da taksit değişirse şerit eski kalır
(karar gereği; bilginize).

**Sadeleştirme ve kod kalitesi (10. parça)**

- Demo şifre özeti (`demoHash`) iki kopya: `packages/auth/src/hash.ts:9-21`
  ve `packages/data/src/seed/users.seed.ts:13-25`; biri değişirse örnek
  hesaplara girilemez. Tek yerden alınsın.
- E-posta deseni 12 yerde ayrı yazılı (`auth/src/rules.ts:25`,
  `data/src/coupon.ts:31`, `email.ts:73`, `settings-rules.ts:43`,
  `network-rules.ts:40, 57`, `service-accounts.ts:64`, `db/src/forms.ts:87`,
  `lib/server/mail.ts:104`, `CouponForm.tsx:405`, `teklif-al/page.tsx:108`,
  `create-admin.ts:91`); tek yardımcıya alınsın.
- `sha256` özeti üç dosyada ayrı (`session.ts:38`, `password-reset.ts:26`,
  `service.ts:50`).
- Dışa verilip kullanılmayanlar: `@zenweld/ui` `Label`,
  `placeholderDataUri` ve 6 tip; `@zenweld/auth` `verifyPassword` ve 3 tip.
- `ProductReviews.tsx:14-15` "paket store'a bağımlı kalmaz" diyor; aynı
  paketteki `RichText.tsx:5` `@zenweld/store`'u kullanıyor.
- `CampaignBadge.tsx:19`: `d.startsAt!` (tip bunu garanti etmiyor).

**Test boşlukları (10. parça):** `formatPrice`, `formatAmount`,
`formatDate`, `formatDateTime`, `toDateTimeLocal`, `fromDateTimeLocal`,
`localDateKey`, `addMonthsToDate` (ay sonu, bozuk girdi), `escapeHtml`,
`slugify`, `isValidEmail`, `demoHash` için birim testi yok; saat dilimine
bağlı fonksiyonlar başka saat dilimiyle denenmiyor; `packages/ui` için hiç
test yok (`placeholderDataUri`, `RichText`); `tr.ts` için "kullanılmayan
anahtar yok" ve "her yer tutucu dolduruluyor" denetimi yok.

**Belge–kod uyuşmazlıkları (10. parça):** `tr.ts:4-6` "yönetim panelinin
metinleri burada değil" diyor, dosyada `panel` ve `servicePanel` bölümleri
var; `packages/utils/src/index.ts:4-5` sayfalamayı saymıyor.

### 11. Testler ve betikler

Bu parçada kritik bulgu yok; iki yüksek önemli bulgu var, ikisi de CI
kurulmadan önce düzeltilmeli. Sahibinin sorusu: "testlerde de iyileştirme
gerekir mi?" Evet: testler kuralların çoğunu iyi deniyor (sahte fonksiyon
yok, gerçek kural çağrılıyor; 40 küsur bilerek bozma denemesinin çoğu
yakalandı), ama para hesabındaki yuvarlamalar, sunucu uçlarının oturum
denetimi ve bazı ekranlar denenmiyor; birkaç ayar yalnızca bu makinede
çalışıyor. **CI ile birlikte yapılacaklar:** 11.1, 11.2, 11.5, 11.8, 11.12.

11.1 **Temiz kopyada demo tarayıcı testleri hiç başlamıyor.** Yüksek (CI'ın
   ilk çalıştırması bununla kırılır).
   - Yer: `tests/e2e/giris.kurulum.ts:18-22` (`saveSession`),
     `tests/e2e/yardimci.ts:31-35`.
   - Sorun: oturum dosyaları `tests/e2e/.oturum/` klasörüne yazılıyor; klasör
     GitHub'da yok (`.gitignore`), kod da oluşturmuyor. Yeni indirilen
     depoda üç giriş testi "klasör yok" hatasıyla düşer, onlara bağlı 143
     test hiç çalışmaz. Bu makinede klasör eskiden kaldığı için görünmüyor.
   - Düzeltme: yazmadan önce klasör oluşturulsun.
11.2 **`npm run test:db` uzaktaki bir veritabanını da silebilir.** Yüksek
   (veri kaybı; tetiklenmesi yanlış yazılmış bir ortam değişkeni ister).
   - Yer: `tests/db/ortak.ts:13-21`, `tests/db/kurulum.ts:8` →
     `packages/db/src/migrate.ts:23` (`DROP SCHEMA public CASCADE`);
     `scripts/e2e-db.mts:36`.
   - Sorun: `test:db`'de "yalnızca bilgisayardaki veritabanı" denetimi yok
     (`test:e2e:db`'de var). `TEST_DATABASE_URL` kabukta tanımlıysa
     `.env.local` okunmuyor; `DATABASE_URL` boş kalınca "ikisi aynı olamaz"
     denetimi hiçbir şeyi yakalamıyor; karşılaştırma düz metin
     (`localhost` ile `127.0.0.1` farklı sayılıyor; denendi).
   - Düzeltme: iki betik de ortak bir denetim kullansın: yalnızca
     localhost, veritabanı adı `_test` ile bitmeli, karşılaştırma adres +
     port + veritabanı adıyla.
11.3 **Para hesabındaki yuvarlama ve sınır kurallarını hiçbir test
   yakalamıyor.** Orta (bilerek bozma denemesiyle doğrulandı).
   - Bozulduğunda testlerin yine geçtiği kurallar: kampanya fiyatının ve
     kupon indiriminin tam liraya yuvarlanması (örnekler 849,15 ve 210,21;
     yuvarlama ile aşağı kesme aynı sonucu veriyor), kuponun "en az 1 ₺"
     kuralı, kupon payının yuvarlama farkının son satıra yazılması (örnek
     üç eşit satır), KDV'nin kuruşa yuvarlanması, taksit alt sınırının tam
     sınır değeri, T.C. kimlik no'nun 11. hane denetimi, vergi no denetimi
     (hiç testi yok), servis tutarlarının kuruşa yuvarlanması, SAP yarım
     okuma eşiğinin tam 10 kalem değeri; kampanya ve kuponun başlangıç ve
     bitiş anı, havale süresinin tam bitiş anı.
   - Yer: `tests/unit/fiyat-ve-kampanya.test.ts:69-71`,
     `kupon.test.ts:140-146` ve ilgili kural dosyaları
     (`packages/data/src/discount.ts`, `coupon.ts`, `checkout.ts`,
     `payment.ts`, `service-work.ts`, `warehouse.ts`, `orders.ts:41`).
   - Düzeltme: her kurala yuvarlamayı gerçekten gösteren bir örnek
     (ör. `applyDiscount(990, 15)` → 842) ve tam sınır değerleri.
11.4 **Sayfa taraması girişe yönlenen sayfayı "geçti" sayıyor; liste eksik;
   veritabanı modunda panel taraması yok.** Orta.
   - Yer: `tests/e2e/tarama.spec.ts:72-98` (`scan` son adresi denetlemiyor),
     `:33-71` (panel listesi), `:18`; `tests/e2e-db/veritabani.spec.ts:37-55`.
   - Sorun: oturum yüklenmezse sayfa giriş ekranına düşer, test yine geçer.
     Taranmayan panel ekranları: Bayilik Başvuruları, E-posta, Fatura
     Kontrol, Mesajlar, Tanıtım, Videolar; servis panelinde Fatura Kontrol.
     Veritabanı modunda yalnızca site haritası ve 3 sayfa taranıyor;
     `tests/e2e-db`'deki 43 dosyanın 23'ü JS hatası / güvenlik politikası
     ihlali toplayıcısını kullanmıyor.
   - Düzeltme: taramada varılan adres denetlensin; panel listesi
     klasörlerden üretilsin; toplayıcı her testte kendiliğinden denetlensin;
     veritabanı moduna panel, Hesabım ve servis paneli taraması eklensin.
11.5 **Testlerin açtığı site `.env.local`'daki gerçek anahtarları
   kullanıyor.** Orta (geliştirici bilgisayarında; CI'da `.env.local` yok).
   - Yer: `scripts/e2e-db.mts:31, 54-56`, `playwright.db.config.ts:36-47`,
     `playwright.config.ts:31-36`.
   - Sorun: `.env.local`'da e-posta servisi anahtarı doluysa testlerdeki
     onlarca form gerçek e-posta gönderir; posta kutusu ve ödeme ayarı da
     aynı. README'deki gibi `DATA_SOURCE=database` yazılıysa demo testleri
     geliştirme veritabanına bağlı siteyle çalışır.
   - Düzeltme: iki test ayarında bu değişkenler boş verilsin (demoda
     `DATA_SOURCE` ve `DATABASE_URL` de).
11.6 **Sunucu uçlarının çoğunda "oturumsuz / başka siteden istek" denetimi
   denenmiyor.** Orta (bir güvenlik gerilemesi fark edilmez).
   - Hiç denenmeyenler: `/api/yonetim/` `ayarlar`, `bayi-agi`, `icerik`,
     `katalog`, `stok`, `talepler`, `uyeler`, `video-yukle` (hiçbir testte
     geçmiyor); `/api/teknik-servis/talep/*` (ücret ve onay dahil 10 işlem);
     `/api/siparis/*` (oturumsuz).
   - Düzeltme: `app/api` altındaki uçları kendisi sayan tek bir test: her
     yazma isteği çerezsiz 401, başka siteden 403. Yeni uç kendiliğinden
     kapsama girer.
11.7 **Veritabanı modu tarayıcı testlerinde bir hata arkasındakileri de
   düşürüyor; panel girişi 24 dosyada kopya.** Orta.
   - Yer: `tests/e2e-db/panel.spec.ts:89-96, 102-117`; `panelLogin` 24
     dosyada; 32 dosya sıralı (`serial`) çalışıyor.
   - Sorun: kilit testi gerçek yönetici hesabına 10 yanlış şifre giriyor;
     test zaman aşımına uğrarsa yönetici 15 dakika kilitli kalabilir ve
     sonraki bütün panel dosyaları düşer. Sıralı modda ilk hata dosyanın
     kalanını atlatıyor; her panel testi yeniden arayüzden giriş yapıyor
     (65 giriş).
   - Düzeltme: giriş ortak yardımcıya ve bir kez açılan oturuma alınsın;
     kilit testleri kendi açtıkları ayrı bir yönetici hesabıyla çalışsın.
11.8 **Veritabanı testleri ile veritabanı modu tarayıcı testleri aynı test
   veritabanını kullanıyor.** Orta (bu oturumda yaşandı: ikisi aynı anda
   çalışınca tarayıcı testleri örnek kayıtları bulamayıp başarısız oldu;
   ayrı veritabanıyla geçti).
   - Yer: `TEST_DATABASE_URL` iki işte de aynı; `test:e2e:db` başlarken
     veritabanını sıfırlıyor.
   - Düzeltme: iki iş ayrı veritabanı kullansın (ör. `TEST_E2E_DATABASE_URL`;
     yoksa adın sonuna `_e2e`); CI'da da ayrı veritabanı. README güncellenir.
11.9 **Geçici klasörler silinmiyor; bir betik yarıda kalınca dosya değişmiş
   kalıyor.** Düşük.
   - `/tmp`'de 220 klasör, 67 MB birikmiş: `tests/db/fatura-kontrol.test.ts:48`,
     `formlar.test.ts:194, 235, 300, 473`, `seri-numaralari.test.ts:157, 180`,
     `yukleme.test.ts:186, 228`, `tests/e2e-db/panel-videolar.spec.ts:70`;
     `scripts/e2e-db.mts:74` derleme başarısız olunca posta klasörünü
     silmiyor; `:71-73` `tsconfig.json` ve `next-env.d.ts` geri yazımı
     yarıda kesilince yapılmıyor.
11.10 **Örnek veri değişirse sessizce atlanan testler.** Düşük.
   - `tests/e2e-db/panel-stok-dosya.spec.ts:46, 54`, `panel-stok.spec.ts:87`
     (`test.skip`); bugün atlanmıyor. Atlamak yerine hata versin.
11.11 **Bir test makinenin saat dilimine bağlı.** Düşük (denendi:
   `TZ=Pacific/Kiritimati` ile düşüyor).
   - `tests/unit/kayit-numarasi.test.ts:57` (`new Date(2099, 0, 1, 10, 0)`);
     Türkiye saatiyle yazılsın.
11.12 **Unutulan `test.only` CI'ı tek testle "geçti" yapar.** Düşük.
   - `playwright.config.ts`, `playwright.db.config.ts`: `forbidOnly` yok;
     demo ayarında işçi sayısı yok (makineye göre değişir).

**Başarısız olamayan ya da yanlış şeyi deneyen testler (11. parça):**
yuvarlama örnekleri (11.3); yönlenen sayfanın geçmesi (11.4); kartla
satın alma testi tutarı hiç denetlemiyor (`tests/e2e/odeme.spec.ts:20-43`);
`tests/e2e/tarama.spec.ts:162-170` 401 ya da 404 kabul ediyor, demo
derlemesinde hep 404 döndüğü için 401 yolu orada denenmiyor (veritabanı
modunda deneniyor).

**Oynaklık (CI için; muhtemel):** sabit 500 ms bekleme ve sayfa kayması
ölçümü (`tests/e2e/anasayfa.spec.ts:268`, `hakkimizda.spec.ts:65-79`);
gerçek video dönüştürmesi, 150 sn bekleme (`panel-videolar.spec.ts:68-91`);
`networkidle` 7 yerde. Tarih: birim testleri sahte saatle (yılbaşı, 29
Şubat, ay sonları) ve `TZ=UTC` ile denendi, hepsi geçti.

**Test boşlukları (öncelik sırasıyla):** para yuvarlamaları (11.3); uçların
oturum denetimi ve video yükleme (11.6); ödeme ekranında taksit seçimi ve
vade farkı hiçbir tarayıcı testinde yok, demo modunda havaleyle sipariş
denenmiyor; demo modunda sipariş durumları (Kargoya Ver, İptal ve kuponun
geri sayılması, Ödeme Alındı) hiç denenmiyor; veritabanı modunda panel,
Hesabım ve servis paneli taraması (11.4); demo deposunun işlemlerinin
çoğunun birim testi yok; yüklenen dosya anahtarındaki `..` denetimi
kaldırılınca hiçbir test düşmüyor (`file-rules.ts:154`).

**Tekrar ve bakım (11. parça):** `panelLogin` 24 dosyada, `field` 6,
`newEmail` 4, `loginViaForm` 3 dosyada; dört SAP / posta betiği
(`scripts/sap-stok.mjs`, `sap-seri.mjs`, `sap-siparis.mjs`, `posta-oku.mjs`)
aynı iskeletin kopyası; testlerde örnek veriye bağlı sabitler
(`/urun/forcemig-200` 6 yerde vb.); `scripts/e2e-db.mts`, `playwright*.ts`,
`vitest*.mts` hiçbir TypeScript denetiminde değil. `DB_VERSION` artışı
testleri bozmuyor.

**Hız ve CI'da bölünme (11. parça):** birim testleri 6 sn, veritabanı
testleri 40 sn; kalan süre iki derleme ve iki tarayıcı turu. CI'da dört iş
aynı anda: (1) typecheck + lint + birim; (2) veritabanı testleri (kendi
PostgreSQL 18'i); (3) demo derleme + tarayıcı testleri; (4) veritabanı
modu tarayıcı testleri (kendi PostgreSQL 18'i). Site haritası taraması
3-4 parçaya bölünebilir; derleme önbelleği ve tarayıcılar saklanmalı.
`npm run build` ESLint'i yeniden çalıştırıyor (ayrı lint adımıyla iki kez).

**CI'a hazırlık (11. parça):** CI'ın sağlaması gerekenler: Node 22,
`npm ci`, `npx playwright install --with-deps chromium` (bu makinede tarayıcı
hazır kurulu), `ffmpeg`, iki ayrı PostgreSQL 18 veritabanı (adres
`localhost`; `e2e-db.mts:37` başka adı reddediyor), `TEST_DATABASE_URL`
tanımlı ve `DATABASE_URL` tanımsız, `CI=true`, `NEXT_PUBLIC_SITE_URL` boş,
e-posta ve posta kutusu anahtarları tanımsız, hata halinde test raporlarının
saklanması.

**Betikler (11. parça):** `db:reset`, `db:seed`, `db:yukle`,
`yonetici:olustur` korumalı ve doğru (yalnızca localhost / terminal onayı /
tek işlem / şifre ekrana basılmıyor); `test:db`'de koruma yok (11.2).
`site:yenile`, `sap:*`, `posta:oku` başarısızlıkta 1 ile çıkıyor, anahtar
yazdırmıyor; yanıt beklenen biçimde değilse hata yanlışlıkla "Siteye
ulaşılamadı" diye bildiriliyor (`scripts/site-yenile.mjs:44-47` ve
ötekiler). `test:e2e:db` derlemede `prepare-images` adımını atlıyor (bugün
görseller depoda hazır olduğu için fark yok).

### 12. Yapılandırma, paketler ve güvenlik başlıkları

Bu parçada kritik ya da yüksek önemli bulgu yok; bulguların çoğu canlı
sunucuya (K-92) geçişte ortaya çıkacak türden. Genel durum iyi: açık
yönlendirme yok (82 yönlendirmenin hepsi sabit iç adres); gizli anahtar,
`.env` ya da veritabanı adresi ne depoda ne tarayıcı paketinde var;
paket kilidi bütün; panel, servis paneli ve API yanıtlarının önbellek
ve arama motoru başlıkları doğru. Kararınızı bekleyen 21. ve 22. madde bu
parçadan.

12.1 **Oturum çerezleri kendi sunucumuzda `Secure` işaretini almayabilir.**
   Orta · veritabanı modu (canlı; Next'in kaynak koduna göre, canlı
   sunucuda denenecek).
   - Yer: `lib/server/session-cookie.ts:29` (`request.nextUrl.hostname`
     localhost değilse `Secure`).
   - Sorun: `next start` altında bu adres ziyaretçinin yazdığı alan
     adından değil sunucunun kendi adından kuruluyor (`localhost`); nginx
     arkasında üye, panel ve servis oturum çerezleri `Secure` olmadan
     yazılır. SUNUCU.md "gerçek alan adında Secure" diyor.
   - Düzeltme: karar sitenin adresinden (`https://` ile başlıyorsa) ya da
     `Host` başlığından verilsin.
12.2 **`DATA_SOURCE` yanlış yazılırsa site sessizce demo moduna düşüyor.**
   Orta · veritabanı modu.
   - Yer: `next.config.mjs:84`, `lib/server/db.ts:30`,
     `packages/store/src/database.ts:25` (birebir `=== "database"`).
   - Sorun: `Database`, sonda boşluk ya da `db` yazılırsa hata çıkmaz;
     canlı alan adında site çalışır görünür ama siparişler ve formlar
     ziyaretçinin tarayıcısında kalır. Derleme ile çalıştırma farklı
     değerle yapılırsa tarayıcı demo, sunucu veritabanı modunda çalışır.
   - Düzeltme: boş ya da `database` dışındaki değerde derleme hata versin;
     sunucu, derlemedeki değerle çalışırken okunan değer uyuşmazsa hata
     versin. SUNUCU.md › 2.
12.3 **Güvenlik politikasında `worker-src` yok: büyük Excel dosyası panelde
   okunamayabilir.** Orta · iki mod (muhtemel: ~10 bin satırlık `.xlsx`
   yüklenince kesinleşir).
   - Yer: `next.config.mjs:31-44`; `lib/stock-file.ts:68` (stok ve yedek
     parça listeleri).
   - Sorun: Excel okuyucu büyük dosyayı ayrı bir iş parçacığında açıyor;
     politika buna izin vermediği için yükleme askıda kalır ya da "Excel
     dosyası okunamadı" çıkar (dosya bozuk değildir).
   - Düzeltme: `worker-src 'self' blob:`; SUNUCU.md › 3'teki listeye
     eklenir. Büyük dosyalı bir tarayıcı testi.
12.4 **Site bütün ağ arayüzlerini dinliyor; nginx'in eklemesi gereken iki
   başlık belgede yok.** Orta · veritabanı modu (canlı).
   - Yer: `apps/zenweld-web/package.json:9` (`next start -p 3000`, `-H` yok).
   - Sorun: 3000 portu dışarıdan erişilebilirse biri nginx'i atlayıp IP
     adresini yine sahte yazabilir (2.1'in düzeltmesi nginx'e güveniyor);
     HTTPS ve nginx sınırları atlanır. nginx'te `Host` başlığı
     iletilmezse bütün form ve giriş istekleri "başka site" diye
     reddedilir.
   - Düzeltme: canlıda site yalnızca `127.0.0.1`'i dinlesin; SUNUCU.md › 3'e
     nginx satırları (`Host`, `X-Forwarded-Proto`, `X-Forwarded-For`),
     YAPILACAKLAR › canlı sunucu maddesine "3000 portu dışarı kapalı".
12.5 **Kullanılmayan görsel küçültme ucu (`/_next/image`) açık.** Düşük.
   - Kodda `next/image` hiç yok; uç herkese açık, sunucuya görsel küçültme
     işi yaptırılabilir ve önbelleği doldurulabilir. Düzeltme:
     `images: { unoptimized: true }`.
12.6 **`X-Powered-By: Next.js` başlığı gidiyor.** Düşük. `poweredByHeader:
   false`.
12.7 **Node sürümü sınırı gerçeği yansıtmıyor.** Düşük.
   - `package.json:33` `>=20.9` diyor; `next.config.mjs` 20.10, betikler
     20.12, e-posta okuyucu ve test araçları 20.19 / 22.12 istiyor. Node
     20.9–20.18 ile kurulum uyarısız geçip derleme kırılır. Düzeltme:
     `>=22.12`; SUNUCU.md › 3 ve README.
12.8 **Canlıda derleme ve komutlar geliştirme paketlerini istiyor; belgede
   yazmıyor.** Düşük.
   - `npm ci --omit=dev` ya da `NODE_ENV=production` ile kurulumda
     derleme (`eslint`, `typescript`, `tailwindcss`) ve `db:migrate`,
     `db:yukle`, `yonetici:olustur` (`tsx`) kırılır. Düzeltme: SUNUCU.md › 3
     ve README'ye "sunucuda `npm ci` geliştirme paketleriyle".
12.9 **`NEXT_PUBLIC_SITE_URL` derlemede de tanımlı olmalı; belgede yazmıyor.**
   Düşük.
   - Derlemede değişken yoksa `robots.txt` site haritasını bildirmiyor ve
     bazı sayfalar bir sonraki derlemeye kadar aramaya kapalı kalıyor.
     Düzeltme: SUNUCU.md › 2 ve `.env.example`'a "derlemede de okunur".
12.10 **`.gitignore` eksikleri ve geliştirme veritabanının portu.** Düşük.
   - `.env.production`, `.env.development`, `.claude/settings.local.json`
     yok sayılmıyor; `docker-compose.yml` veritabanını bütün ağ
     arayüzlerine açıyor (`127.0.0.1:5432:5432` yeterli).

**Güvenlik başlıkları (12. parça):** site, panel, servis paneli, API ve
dosyalarda aynı temel başlıklar var (güvenlik politikası, çerçeve yasağı,
HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy`); panel ve servis
paneli arama motorlarına kapalı; kişisel veri taşıyan API yanıtları
önbelleğe alınmıyor. Eksik: `Cross-Origin-Opener-Policy`,
`Cross-Origin-Resource-Policy`, ihlal raporu (`report-to`), `worker-src`
(12.3). `script-src 'unsafe-inline'`, `img-src https:` ve HSTS'te
`includeSubDomains` yokluğu YAPILACAKLAR › Güvenlik başlıkları'nda bekliyor.
nginx'in kendi hata sayfaları (Node kapalıyken 502) bu başlıkları taşımaz;
HSTS nginx'te de verilmeli.

**Ortam değişkenleri (12. parça):** kodda okunup belgede olmayan yalnızca
araçlar (`CHROME_PATH`, `CI`); belgede olup kodda olmayan yok; tarayıcıya
giden dört `NEXT_PUBLIC_*` değişkeninde gizli bilgi yok. Eksik ya da bozuk
değerde: `DATA_SOURCE` sessizce demo (12.2); `CRON_SECRET` ve
`REVALIDATE_SECRET` için uzunluk denetimi yok ("1" kabul ediliyor);
`VEKIL_SUNUCU_SAYISI` ve `IMAP_PORT` geçersizse sessizce varsayılan;
`DOSYA_KLASORU` ve `SAP_*_DOSYASI` göreli yolları site kökten başlatılırsa
belgede yazandan farklı klasöre çözülüyor.

**Paketler (12. parça):** `packages/auth` (`drizzle-orm`, `react`),
`packages/store` ve `packages/ui` (`react`, `lucide-react`) kullandıkları
paketi kendi `package.json`'larında bildirmiyor (kökteki kuruluma
güveniyor); yalnızca `packages/db` `"type": "module"`; `packageManager`
alanı yok. Sürüm çakışması yalnızca geliştirme araçlarında.

**TypeScript ve lint (12. parça):** `strict` açık; sunucu paketlerinde de
tarayıcı tipleri (`dom`) açık, sunucu kodunda `window` kullanımı tip
hatası vermiyor; `next/link` yasağı yalnızca `.tsx` dosyalarında;
`react/no-danger` kapalı (bugünkü 3 kullanım güvenli); unutulmuş `await`
denetimi (`no-floating-promises`) yok; uyarılar derlemeyi durdurmuyor;
`playwright-report/`, `test-results/` lint dışında değil (CI kurulurken).
Tarayıcı bileşenlerinin sunucu kodunu içe almasını engelleyen
`server-only` yok (bugün yalnızca `import type` var).

**Canlıya hazırlık (12. parça; YAPILACAKLAR › Canlıya giden yol'da
olmayanlar):** nginx'te `Host` ve `X-Forwarded-Proto` başlıkları; site
yalnızca 127.0.0.1'i dinlesin ya da 3000 portu kapalı olsun; `npm ci`
geliştirme paketleriyle; `NEXT_PUBLIC_SITE_URL` ve `DATA_SOURCE`
derlemeden önce tanımlı; HSTS nginx hata sayfalarında da; nginx önbelleği
açılırsa çerezli ve `private` yanıtlar önbelleğe alınmasın; büyük
yüklemeler için zaman aşımı ayarları; Node en az 22.12.
