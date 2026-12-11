# İş Kuralları — Hesaplar ve Kurallar

Bu dosya sitenin ve panelin hesaplarını ve kurallarını anlatır: fiyat ve
KDV, kampanya, seçenekli ürün, sepet ve kargo, kartla ödeme ve taksit,
havale süresi, sipariş ve teklif durumları, iade talebi, servis talebi,
garanti, stok, ürün kodları, linkler ve eski adresler, yayında olma,
yorumlar, üyelik, kayıt numaraları, form e-postaları, kategori filtreleri,
Zenweld depo stoğu, kuponlar, panelde kayıt düzenleme, yüklenen dosyalar,
panel listeleri, ana sayfa tanıtım alanı, liste sayfalaması, ana sayfa
videoları, teknik servis hesapları ve makine seri numaraları. Ekranların
tarifi bu dosyada yoktur; yalnızca kurallar vardır.

İlgili dosyalar:

- Ekranlar: [WEBSITE-KULLANIM.md](WEBSITE-KULLANIM.md),
  [ADMIN-KULLANIM.md](ADMIN-KULLANIM.md)
- Kayıtlar, alanlar ve tablolar: [VERITABANI.md](VERITABANI.md)
- Bayi ve satıcı stok dosyasının biçimi: [STOK.md](STOK.md)
- Sunucu, ödeme kuruluşu, e-posta ve harita servisleri:
  [SUNUCU.md](SUNUCU.md)

Her bölüm bir **Kısaca** özetiyle başlar; ayrıntı ve örnekler altındadır.
Kuralların koddaki yeri her bölümün sonunda yazar. Bir kural değişirse
yalnızca o yer değişmeli; site, panel ve sipariş kaydı aynı yeri kullanır.

Bu dosyadaki kurallar ve örnekler `tests/unit` altında otomatik denenir
(`npm test`). Kural değişince test de değişir.

---

## İçindekiler

1. [Fiyat ve KDV](#1-fiyat-ve-kdv)
2. [Kampanya (indirim)](#2-kampanya-indirim)
3. [Seçenekli ürün](#3-seçenekli-ürün)
4. [Sepet ve kargo](#4-sepet-ve-kargo)
5. [Kartla ödeme, taksit ve banka komisyonu](#5-kartla-ödeme-taksit-ve-banka-komisyonu)
6. [Havale / EFT](#6-havale--eft)
7. [Sipariş durumları](#7-sipariş-durumları)
8. [Teklif](#8-teklif)
9. [Servis talebi](#9-servis-talebi)
10. [Garanti](#10-garanti)
11. [Bayi ve online satıcı stoğu](#11-bayi-ve-online-satıcı-stoğu)
12. [Ürün kodları](#12-ürün-kodları)
13. [Linkler, yönlendirme ve arama motorları](#13-linkler-yönlendirme-ve-arama-motorları)
14. [Yayında olma](#14-yayında-olma)
15. [Ürün yorumları](#15-ürün-yorumları)
16. [Üyelik ve oturum](#16-üyelik-ve-oturum)
17. [Kayıt numaraları](#17-kayıt-numaraları)
18. [E-postalar](#18-e-postalar)
19. [Kategori filtreleri](#19-kategori-filtreleri)
20. [Zenweld depo stoğu](#20-zenweld-depo-stoğu)
21. [Kuponlar](#21-kuponlar)
22. [Panelde kayıt düzenleme](#22-panelde-kayıt-düzenleme)
23. [Yüklenen dosyalar](#23-yüklenen-dosyalar)
24. [Panel listeleri: sayfalama ve arama](#24-panel-listeleri-sayfalama-ve-arama)
25. [Ana sayfa tanıtım alanı](#25-ana-sayfa-tanıtım-alanı)
26. [Listelerin sayfalanması](#26-listelerin-sayfalanması)
27. [Videolar](#27-videolar)
28. [Teknik servis hesapları](#28-teknik-servis-hesapları)
29. [Makine seri numaraları](#29-makine-seri-numaraları)
30. [Yedek parça ve maliyet listesi](#30-yedek-parça-ve-maliyet-listesi)
31. [Servis fiyat listeleri](#31-servis-fiyat-listeleri)
32. [İş kaydı, tutarlar ve ücret onayı](#32-i̇ş-kaydı-ve-tutarlar)
33. [Panel ana sayfası: özetler](#33-panel-ana-sayfası-özetler)
34. [Force yetkilileri](#34-force-yetkilileri)

---

## 1. Fiyat ve KDV

**Kısaca:** Fiyat KDV hariç saklanır; müşteriye KDV dahil, kuruşuyla
gösterilir. Hiçbir tutar tam liraya yuvarlanmaz (KARARLAR K-180).

- Üründe **normal fiyat KDV hariç** saklanır (`priceExVat`). Panelde girilen
  budur.
- KDV oranı ürün başınadır (`vatRate`, ör. %20).
- **Panelde girilen sayılar** (iki mod; panel formu ve sunucu aynı
  kural, `packages/data/src/catalog-rules.ts` › `productNumbersError`;
  kod incelemesi 7.7, 4.12): normal fiyat 0 ya da daha büyük (kuruşlu
  olabilir), KDV %0–100, garanti 0 ya da daha büyük tam ay. Boş kutu 0
  sayılmaz; uyarı alanın adını söyler (ör. "KDV (%) 0 ile 100 arasında
  olmalı.").
- **KDV dahil fiyat** = KDV hariç × (1 + KDV oranı / 100), **kuruşuyla**
  (2 hane; tam liraya yuvarlanmaz).
- **Tutarın yazılışı:** tam tutar kuruşsuz ("₺1.200"), kuruşlu tutar iki
  haneyle ("₺1.198,80"); sitede, panelde, e-postada ve sözleşmede aynı
  (`formatPrice`).
- Müşteriye gösterilen her fiyat, kampanya uygulanmış KDV hariç fiyattan
  hesaplanır (bkz. [2](#2-kampanya-indirim)). Normal fiyat doğrudan
  gösterilirse kampanya gözden kaçar.
- Sitede fiyatlar KDV dahil gösterilir; ürün sayfasında altında "<tutar> KDV
  Hariç · KDV %<oran>" da yazar.
- Bütün tutarlar Türk lirasıdır.

**Örnek:** KDV hariç 1.000 ₺, KDV %20 → KDV dahil 1.200 ₺. KDV hariç
999.999 ₺ → 1.199.998,80 ₺. KDV hariç 1.250,50 ₺ → 1.500,60 ₺.

Kod: `packages/utils/src/format.ts` › `priceWithVat`, `formatPrice`.

---

## 2. Kampanya (indirim)

**Kısaca:** Üründe bir indirim oranı ve isteğe bağlı başlangıç/bitiş olur;
zamanı gelince fiyat kendiliğinden değişir. %25 ve üzeri "Flaş İndirim"dir.

**Kayıt:** Üründe bir kampanya olur: oran (%), isteğe bağlı başlangıç ve
bitiş.

**Kurallar:**

- Oran **1 ile 90 arasında tam sayı** olmalıdır.
- Bitiş, başlangıçtan sonra olmalıdır.
- Başlangıç boşsa kampanya hemen başlar; bitiş boşsa süresizdir.
- Panelde başlangıç ve bitiş **Türkiye saatiyle** girilir ve gösterilir;
  yöneticinin bilgisayarının saat dilimi önemsizdir (kupon tarihleri ile
  blog ve haber yayın tarihi de böyledir).
  - **Örnek:** New York'taki bilgisayardan başlangıç 09:00 girilir →
    kampanya Türkiye saatiyle 09:00'da başlar.
- Normal fiyat üründe kalır; indirim yalnızca kampanya süresi içinde
  uygulanır. Başlangıç ve bitiş saati gelince fiyat **kendiliğinden**
  değişir, ürünü elle düzenlemeye gerek yoktur.

**Kampanyanın durumu:**

| Durum | Ne zaman |
|---|---|
| Yok | Kampanya kaydı yok ya da oran 0 |
| Planlandı | Başlangıç henüz gelmedi |
| Geçerli | Başlangıç geçti (ya da yok) ve bitiş gelmedi (ya da yok) |
| Bitti | Bitiş geçti |

**Hesap:**

- Kampanya fiyatı (KDV hariç) = normal fiyat × (1 − oran / 100),
  **kuruşuyla**; yüzde hesabının karşılığıdır, tam liraya yuvarlanmaz
  (1.075 ₺, %6 → 1.010,50 ₺; 999 ₺, %15 → 849,15 ₺).
- Kampanyanın başlangıç ya da bitiş tarihi okunamıyorsa kampanya geçerli
  sayılmaz; panelde böyle tarih kaydedilmez ("Kampanya tarihi okunamadı.").
- Sonra KDV eklenir ([1](#1-fiyat-ve-kdv); kuruşuyla).

**Örnek:** Normal 1.000 ₺ + KDV, kampanya %15 → 850 ₺ + KDV → KDV dahil
1.020 ₺ (normal KDV dahil 1.200 ₺ üstü çizili gösterilir).

**Görünüm kuralları:**

- **Flaş İndirim:** Oran **%25 ve üzerindeyse** "Flaş İndirim" olarak
  gösterilir (eşik `FLASH_DISCOUNT_THRESHOLD`).
- **Ana sayfadaki indirimli ürünler bölümü:** Kampanyası geçerli olan ürünler
  kendiliğinden girer, kampanya bitince çıkar. Ayrıca işaretlemeye gerek
  yoktur.
- **Google'a giden fiyat:** Ürün sayfasının yapısal verisinde kampanyalı
  KDV dahil fiyat yazar; kampanyanın bitişi varsa "şu tarihe kadar geçerli"
  olarak bildirilir.

Kod: `packages/data/src/discount.ts`.

---

## 3. Seçenekli ürün

**Kısaca:** Bir ürün en fazla 3 seçenekle satılır. Seçilen kombinasyon
(varyant) fiyatı, kodu, fotoğrafı ve stoktaki satıcıları değiştirir;
yorumlar değişmez.

Bir ürün tek sayfada seçenekleriyle satılabilir (ör. Soğutma: Hava / Su ve
Torç Uzunluğu: 4 m / 8 m). Satılan her kombinasyon (ör. Su Soğutmalı · 8 m)
bir **varyanttır** (KARARLAR K-70).

**Kurallar:**

- Bir üründe **en fazla 3 seçenek** olur.
- Seçenek adları ve değerleri ortak [Seçenek Tanımları](ADMIN-KULLANIM.md#9-seçenek-tanımları)'ndan
  gelir; adların ve değerlerin sırası tanımdan, seçeneklerin sayfadaki sırası
  üründen okunur.
- Varyantın her seçenekten bir değeri olur; aynı kombinasyon bir üründe iki
  kez olamaz. Satılmayan kombinasyonun varyantı yoktur.
- Her varyantın kodu zorunludur (bkz. [12](#12-ürün-kodları)).
- Ürüne ancak ürünün kategorisinde işaretli tanımlar eklenebilir. Kategoride
  işaretin kaldırılması o kategorideki ürünlerin mevcut seçeneklerini
  değiştirmez.
- Bir üründe kullanılan tanım ya da değer silinemez.

**Seçim yapılınca değişenler:**

| Bilgi | Kural |
|---|---|
| Fiyat | Normal fiyat = ürünün fiyatı + varyantın fiyat farkı (KDV hariç; eksi olabilir, toplam eksiye düşemez). Kampanya varsa **aynı oran** bu fiyata uygulanır |
| Ürün kodu | Varyantın kodu |
| Teknik özellikler | Ürünün koduyla yazılmış satır varyantın koduna döner; her seçenek için "<Seçenek>: <değer>" satırı eklenir; varyantın farklı satırları aynı adlı satırın yerine geçer, yoksa sona eklenir |
| Kutu içeriği | Varyantın ayrı listesi varsa o, yoksa ürününki |
| Fotoğraf | Varyantın fotoğrafı varsa o, yoksa ürünün fotoğrafları |
| Stoktaki bayiler ve online satıcılar | Yalnızca o varyantı stokta tutanlar (bkz. [11](#11-bayi-ve-online-satıcı-stoğu)) |
| Yorumlar | **Değişmez**; bütün varyantlar aynı yorumları paylaşır |

**Örnek:** Ürün 1.000 ₺ + KDV, 5 m seçeneği +200 ₺, kampanya %15 → 1.200 ×
0,85 = 1.020 ₺ + KDV → KDV dahil 1.224 ₺.

**Seçim:**

- Bir seçenekte değer seçilince diğer seçeneklerdeki seçim korunur. O
  kombinasyon satılmıyorsa o değeri içeren ilk varyanta geçilir (diğer
  seçenekler ona göre değişir).
- Diğer seçeneklerdeki seçimle satılmayan değer soluk görünür ama seçilebilir.
- Varyantlar önce birinci seçeneğin, sonra ikincisinin tanımdaki değer
  sırasıyla dizilir; "ilk varyant" bu sıradaki ilktir.
- Kombinasyonun **kısa adı** (Teklif Al listesi, Stoktaki Bayileri Gör
  başlığı, panelde kombinasyon kartı, stok ekranları ve stok şablonu)
  değerlerden oluşur: "Su Soğutmalı · 8 m". Aynı birimle biten değerlerin
  (iki uzunluk) önüne seçenek adı yazılır: "Hava Soğutmalı · Torç Uzunluğu
  3 m · Ara Paket Uzunluğu 5 m". Sepette ve siparişte uzun ad yazar
  ("Soğutma: Su Soğutmalı · Torç Uzunluğu: 8 m").

**Örnek:** Soğutma × Torç Uzunluğu'nda Hava · 4 m, Hava · 8 m ve Su · 8 m
satılıyor (Su · 4 m yok). Hava · 4 m seçiliyken Su seçilince Su · 8 m'ye
geçilir; bu sırada 4 m soluk görünür.

**Adres:**

- Seçim adrese yazılır: `/urun/<ürün>?secenek=<varyant>` (ör.
  `?secenek=su-sogutmali_8-m`; tek seçenekte değerin kimliği, `?secenek=5-m`).
  Bu adres sayfayı o varyantla açar.
- Seçim yoksa ya da adresteki varyant artık yoksa ilk varyant seçili gelir.
- Arama motoruna sayfa tek adresle (seçeneksiz) bildirilir.

**Sepet ve teklif listesi:**

- Aynı ürünün farklı varyantları ayrı satırdır; satırda bütün seçenekler
  yazar ("Soğutma: Su Soğutmalı · Torç Uzunluğu: 8 m").
- Sepette ya da teklif listesinde duran varyant üründen kaldırılırsa o satır
  **gösterilmez** (başka bir varyant yerine sessizce satılmasın diye).

Kod: `apps/zenweld-web/src/lib/variants.ts`, `packages/data/src/variants.ts`.

---

## 4. Sepet ve kargo

**Kısaca:** Toplam = ürünler − kupon + kargo. Kupon düşüldükten sonraki
tutar ücretsiz kargo sınırına ulaşırsa kargo ücretsizdir. Veritabanı modunda
sunucu tutarı siparişte yeniden hesaplar.

**Satır:**

- Birim fiyat (KDV hariç) = kampanya uygulanmış fiyat ([1](#1-fiyat-ve-kdv),
  [2](#2-kampanya-indirim), [3](#3-seçenekli-ürün)).
- Birim fiyat (KDV dahil) = birim KDV hariç + KDV, kuruşuyla.
- Satır tutarı = birim × adet (KDV dahil ve hariç ayrı ayrı), kuruşa
  çekilir. Ara toplam, kupon sonrası tutar ve genel toplam da kuruşa
  çekilir: bilgisayarın kesir hatası (ör. 0,1 + 0,2) tutara karışmaz.
- Adet **1 ile 99** arasındadır; dışındaki değer bu sınıra çekilir. Aynı ürün
  ve seçenek tekrar eklenirse adet artar (toplam en fazla 99). Adet ayrıca
  depo stoğunu aşamaz ([20](#20-zenweld-depo-stoğu) › Sepet ve sipariş;
  K-181).
- **Ürün kartından ekleme** (KARARLAR K-126): kartta adet kutusu (1–99) ve
  her üründe "Sepete Ekle". Seçeneksiz ürün kutudaki adetle eklenir.
  Seçenekli üründe hızlı seçim penceresi açılır: ilk varyant seçili gelir,
  seçim kuralları ürün sayfasıyla aynıdır ([3](#3-seçenekli-ürün)); adet
  karttan gelir, pencerede değişebilir; seçilen varyant depoda yoksa
  eklenmez ([20](#20-zenweld-depo-stoğu)). Eklenince kartın adedi 1'e
  döner. Ürünün hiçbir varyantı depoda yoksa kartta yalnızca "STOKTA YOK"
  (adet kutusu yok).
  - **Örnek:** Ultimate 405 MTS kartında adet 2 → Sepete Ekle → pencerede
    Hava · 3 m · 5 m → Sepete Ekle: sepete 2 adet. Yine Sepete Ekle →
    Hava · 4 m · 10 m, adet 3 → Sepete Ekle: sepette ikinci satır, 3 adet.
    Su Soğutmalı seçilirse (örnek veride depoda yok) düğme "STOKTA YOK".
- Sepette fiyat saklanmaz; her açılışta ürünün güncel fiyatından
  hesaplanır. Bu yüzden kampanya sepette beklerken başlar ya da biterse
  fiyat da değişir.
- Yayından kalkan ürünün satırı gösterilmez.

**Toplamlar (hepsi KDV dahil):**

- **Ara toplam** = satır tutarlarının toplamı.
- **İçindeki KDV** = her satırda (KDV dahil − KDV hariç) toplamı; bilgi
  amaçlıdır.
- **Kupon** (varsa): ara toplamdan düşülür ([21](#21-kuponlar)). KDV,
  kupondan sonraki tutarın KDV'sidir.
- **Kargo:**
  - Ara toplam − kupon, **ücretsiz kargo sınırına** eşit ya da büyükse 0.
  - Sepet boşsa 0.
  - Aksi halde Mağaza Ayarları'ndaki kargo ücreti. Kupon kargo ücretine
    uygulanmaz.
- **Ücretsiz kargoya kalan** = sınır − (ara toplam − kupon) (sınır aşıldıysa 0).
- **Toplam** = ara toplam − kupon + kargo.
- Kartla taksitte vade farkı bu toplamın üstüne eklenir (bkz.
  [5](#5-kartla-ödeme-taksit-ve-banka-komisyonu)).

**Örnek:** Sınır 5.000 ₺, kargo 250 ₺. Ara toplam 4.800 ₺ → toplam 5.050 ₺,
"ücretsiz kargoya 200 ₺ kaldı". Ara toplam 5.000 ₺ → kargo ücretsiz.

Aynı hesap sepet sayfası, ödeme sayfası ve sipariş kaydında kullanılır;
müşterinin gördüğü tutar ile kaydedilen tutar hep aynıdır.

**Sipariş anında sunucuda yeniden hesap** (veritabanı modu,
KARARLAR K-97):

- Tarayıcı yalnızca sepetteki ürün, seçenek ve adedi, kupon kodunu, adres
  ve fatura bilgisini, ödeme yöntemini ve taksit sayısını gönderir. Satır
  fiyatları, kupon, kargo, vade farkı ve toplam sunucuda, veritabanındaki
  güncel ürün, ayar ve POS bilgisiyle aynı kurallardan yeniden hesaplanır.
- Müşterinin ödeme sayfasında gördüğü tutar sunucunun hesabıyla tutmazsa
  sipariş alınmaz: "Fiyatlar güncellendi; ödenecek tutar artık <tutar>.
  Sepetinizi kontrol edip yeniden deneyin."
  - **Örnek:** Müşteri sayfayı 2.650 ₺ ile açtı; bu arada ürünün fiyatı
    arttı. "Öde"ye basınca sipariş alınmaz ve yeni tutar söylenir.
- Sepetteki bir ürün satıştan kalktıysa ya da seçeneği silindiyse:
  "Sepetinizdeki bazı ürünler değişti ya da artık satışta değil. Sepetinizi
  kontrol edin." Stoğu
  bittiyse stokta olmayan ürün mesajı ([20](#20-zenweld-depo-stoğu)).
- Sayfadaki fiyatlar önbellekten gelir (en geç 30+30 sn eski olabilir,
  K-88); sunucu siparişte her zaman güncel fiyatı kullanır.
- **Aynı sipariş iki kez alınmaz.** Sipariş kaydedilir ama yanıt
  tarayıcıya ulaşmazsa (bağlantı koptu) müşteri "Sipariş oluşturulamadı"
  görür. Yeniden "Öde"ye bastığında ya da sayfayı yenileyip bastığında
  ikinci sipariş açılmaz; ilk siparişin sayfası açılır. Kart bir kez
  çekilir, kupon bir kez sayılır, Zenweld'e bir bildirim gider. Ödeme
  sayfası her siparişi bir istek kimliğiyle gönderir; kimlik sekmede
  saklanır, sipariş alınınca silinir. Kimlik sepete bağlıdır: sepetteki
  ürün, seçenek ya da adet değişirse yeni sipariş sayılır (adres, fatura
  ya da ödeme yöntemi değişse de aynı sipariştir).
  - **Örnek:** Müşteri "Öde"ye bastı, sipariş SIP-2026-00042 olarak
    kaydedildi ama bağlantı koptu. Müşteri yeniden bastı: yeni sipariş
    açılmaz, SIP-2026-00042'nin sayfası açılır.

Kod: `packages/data/src/cart.ts` (`priceCartLines`),
`packages/data/src/checkout.ts` › `cartTotals`,
`apps/zenweld-web/src/lib/cart.tsx`, `apps/zenweld-web/src/lib/order-request.ts`
(istek kimliği); sunucu: `packages/db/src/orders.ts` (`placeOrder`).

---

## 5. Kartla ödeme, taksit ve banka komisyonu

**Kısaca:** Kart, programı eşleşen bankanın POS'undan onun taksitleriyle
çekilir; eşleşmeyen kart tek çekim ödenir. Vade farkı toplamın üstüne
eklenir. Kart bilgisi saklanmaz; bugün ödeme temsilidir.

**Kart kapalı (K-182):** Canlı adreste (arama motorlarına açık alan adı)
ödeme sağlayıcısı temsiliyse kartla ödeme kapalıdır; ödeme sayfasında
yalnızca Havale / EFT görünür ve "Kartla ödeme şu an kullanılamıyor.
Siparişinizi Havale / EFT ile verebilirsiniz." yazar. Sunucu kartlı
siparişi almaz (409). Ödeme kuruluşu bağlanınca kart kendiliğinden açılır;
demo ve deneme adreslerinde temsili kart açıktır. Kod:
`packages/data/src/checkout.ts` › `cardPaymentOpen`,
`apps/zenweld-web/src/lib/server/payment.ts` › `cardPaymentOpen`.

**Kart kontrolleri** (ödeme sayfasında):

- Kart numarası 15–19 hane ve Luhn kontrolünden geçmeli.
- Son kullanma AA/YY; kart son kullanma **ayının sonuna kadar** geçerlidir.
- CVC 3 ya da 4 hane.
- Kart markası numaranın başından anlaşılır: 4 → Visa; 51–55 ya da 22–27 →
  Mastercard; 9792 → Troy; 34 ya da 37 → American Express.

**Kart programı:**

- Taksit, kartın **programına** (Bonus, World, Maximum, Axess, CardFinans,
  Paraf, Advantage, BankkartCombo) göre yapılır.
- **Not (iki modda da):** Program bugün kartın ilk 6 hanesinden sabit bir
  kuralla seçilir; ödeme kuruluşu bağlanınca onun kart (BIN) sorgusundan
  gelecek.
- **Ödeme sağlayıcısı (veritabanı modu, KARARLAR K-108):** Sunucuda kartın
  programını ve tahsilatı ödeme sağlayıcısı verir. Sağlayıcı
  tahsilatı reddederse sipariş alınmaz, sipariş numarası verilmez ve
  sağlayıcının nedeni ödeme sayfasında gösterilir (ör. "Kart limiti
  yetersiz.").

**Kartın çekileceği POS (banka):**

1. Programı kartın programıyla eşleşen **ilk aktif** POS. Listedeki sıra
   önceliktir; aynı programda alttaki POS kullanılmaz.
2. Eşleşen yoksa (ya da program bilinmiyorsa) **varsayılan** aktif POS;
   bu durumda yalnızca **tek çekim** yapılır.
3. Varsayılan aktif POS da yoksa kartla ödeme alınamaz: "Bu kartla şu an
   ödeme alınamıyor. Havale / EFT ile ödeyebilirsiniz."

**Sunulan taksitler:**

- **Tek çekim** her zaman ilk seçenektir.
- Eşleşen POS'ta "sunulsun" işaretli taksitler (2, 3, 6, 9, 12) küçükten
  büyüğe eklenir.
- Toplam, **taksit için en düşük tutarın** altındaysa yalnızca tek çekim
  sunulur.

**Vade farkı:**

- Vade farkı = toplam (kupon düşülmüş, kargo dahil) × taksitin vade farkı
  oranı / 100, **kuruşuyla** (tam liraya yuvarlanmaz).
- Ödenecek tutar = toplam + vade farkı.
- Aylık taksit = ödenecek tutar / taksit sayısı (yalnızca gösterim).
- Oran %0 ise müşteri peşin fiyatına taksit yapar; komisyonu Zenweld öder.

**Örnek:** Toplam 10.000 ₺, 6 taksit, vade farkı %4,5 → vade farkı 450 ₺,
ödenecek 10.450 ₺, ayda 1.741,67 ₺. Toplam 9.999 ₺ → vade farkı 449,96 ₺
(449,955), ödenecek 10.448,96 ₺.

**Banka komisyonu (yalnızca panelde):**

- POS'un "firma taksit oranları", bankanın her çekimde Zenweld'den kestiği
  komisyondur (tek çekim dahil). Müşteriye gösterilmez.
- Siparişe, **sipariş anındaki** oran kopyalanır.
- Panelde tahmini komisyon = siparişin toplamı (vade farkı dahil) × oran /
  100 (kuruşuyla); tahmini net tahsilat = toplam − komisyon.
  Kesin tutar banka ekstresindedir.

**Saklanan kart bilgisi:** Yalnızca marka, program, son 4 hane, taksit
sayısı, POS adı ve komisyon oranı. Tam kart numarası, son kullanma ve CVC
**hiçbir yerde saklanmaz**, e-postaya yazılmaz. Veritabanı modunda sunucuya
kartın yalnızca **ilk 6 ve son 4 hanesi** gider; program, marka, POS ve
taksit sunucuda yeniden bulunur. Seçilen taksit artık sunulmuyorsa sipariş
alınmaz: "Seçtiğiniz taksit artık sunulmuyor. Taksit seçiminizi kontrol
edin."

**Temsili ödeme (K-97):** Kartla ödemede 1,5 saniyelik "3D Secure
doğrulanıyor…" beklemesinden sonra ödeme onaylanmış sayılır; para çekilmez.
Veritabanı modunda da gerçek POS bağlanana kadar böyledir: sipariş
"Hazırlanıyor" ve ödeme anıyla kaydedilir. Canlıya gerçek ödeme
bağlanmadan çıkılmaz.

Kod: `packages/data/src/checkout.ts` (`posForCard`, `cardInstallments`,
`installmentQuote`, `estimatedCommission`), `packages/data/src/payment.ts` (`cardBrand`,
`cardProgram`), `apps/zenweld-web/src/lib/payment.ts`; ödeme sağlayıcısı:
`packages/db/src/payment.ts`.

---

## 6. Havale / EFT

**Kısaca:** Havale siparişi ödeme bekler; süre son ödeme gününün 23:59'unda
(Türkiye saati) dolar, dolunca sipariş iptal olur.

- Havaleyle verilen sipariş **Ödeme Bekleniyor** durumunda açılır.
- **Son ödeme** = sipariş anı + Mağaza Ayarları'ndaki gün sayısı (örnek
  değer 3 gün).
- Süre son ödeme **gününün sonunda** (Türkiye saatiyle 23:59:59) dolar.
  Sunucu UTC'de çalışsa da gün sonu Türkiye saatine göredir.
  - **Örnek:** Pazartesi 15:00'te verilen siparişte, süre 3 gün ise son
    ödeme Perşembe'dir; sipariş Perşembe 23:59'a kadar onaylanabilir.
- Süresi dolan sipariş "Ödeme süresi doldu" notuyla **İptal** edilir ve
  artık onaylanamaz.
- Ödeme hesaba geçince panelde **Ödeme Alındı** denir; sipariş
  Hazırlanıyor'a geçer ve ödeme tarihi yazılır.
- Müşteri ödeme açıklamasına sipariş numarasını yazar.
- **Açık havale sınırı (K-179):** üyenin ödemesi beklenen havale siparişi
  aynı anda en çok **2** olur. Üçüncüsünde sipariş alınmaz: "Ödemesi
  beklenen 2 havale / EFT siparişiniz var. Yeni bir havale siparişi için
  önce bunların ödemesini yapın ya da kartla ödeyin." Kart kapalıysa
  (K-182) ikinci cümle "Yeni bir sipariş için önce bunların ödemesini
  yapın." olur.
  - Sayılmaz: kartla sipariş, ödenen (Hazırlanıyor ve sonrası), iptal
    edilen ve son ödeme günü geçen (henüz iptal edilmemiş olsa da)
    sipariş.
  - **Örnek:** Üyenin Pazartesi ve Salı verdiği iki havale siparişi ödeme
    bekliyor; Çarşamba üçüncü havale siparişi alınmaz, aynı sepet kartla
    alınır. Pazartesi'ki siparişin ödemesi alınınca (ya da son ödeme günü
    geçince) yeni havale siparişi verilebilir.
  - Aynı üyenin aynı anda gelen iki havale siparişi sunucuda sırayla
    sayılır; ikisi birden sınırı aşamaz.
- **Süre kontrolü:** Demo modunda sipariş sayfaları (müşterinin
  Siparişlerim sayfası ve panel) açılınca yapılır. Veritabanı modunda üyenin
  siparişleri ve panelin Siparişler ekranı ile ana sayfası sunucudan
  okunurken sunucu yapar ve kupon hakkını geri verir
  (K-97); canlıda ayrıca her gün çalışan zamanlanmış bir iş yapmalıdır
  ([YAPILACAKLAR.md](YAPILACAKLAR.md)).

Kod: `packages/data/src/orders.ts` (`transferDueAt`, `isTransferExpired`,
`MAX_OPEN_TRANSFERS`, `transferLimitReached`),
`packages/store/src/repo/commerce.ts` (`cancelExpiredTransfers`,
`markOrderPaid`); sunucu: `packages/db/src/orders.ts`
(`cancelExpiredTransfers`; açık havale sınırı `placeOrder` içinde).

---

## 7. Sipariş durumları

**Kısaca:** Ödeme Bekleniyor → Hazırlanıyor → Kargoda → Teslim Edildi (ya da
İptal). Ödemesi kesinleşen sipariş SAP'a aktarılmak üzere sıraya girer.
Üye (bireysel ya da kurumsal) teslimden sonra 14 gün içinde iade talebi açar.

Siparişi yalnızca **üye** verir.

| Durum | Nasıl girilir | Sonraki |
|---|---|---|
| **Ödeme Bekleniyor** | Havaleyle sipariş | Hazırlanıyor (Ödeme Alındı), İptal |
| **Hazırlanıyor** | Kartla sipariş (ödeme anında alınmış sayılır) ya da havale onayı | Kargoda (Kargoya Ver), İptal |
| **Kargoda** | Panelde kargo firması + takip numarası girilir | Teslim Edildi, İptal |
| **Teslim Edildi** | Panelde Teslim Edildi | — (son) |
| **İptal** | Panelde iptal ya da havale süresinin dolması | — (son) |

- Her durum değişikliği sipariş geçmişine tarih-saat ve varsa notla yazılır;
  müşteri bu geçmişi Hesabım › Siparişlerim'de görür.
- Kargo firması ve takip numarası zorunludur. Kargodaki siparişte takip
  numarası düzeltilebilir; ilk kargoya verilme tarihi değişmez.
- **Takip bağlantısı (KARARLAR K-105):** Mağaza Ayarları'nda her kargo
  firmasına takip sayfasının adresi girilebilir; adresteki `{takip}` yerine
  gönderinin takip numarası (boşlukları atılarak) yazılır. Müşteri sipariş
  detayında "Kargoyu takip et", panel sipariş detayında "<firma> takip
  sayfasını aç" bağlantısını görür. Firma gönderideki adıyla bulunur
  (büyük/küçük harf fark etmez); takip adresi yoksa ya da firma listeden
  çıkarıldıysa bağlantı gösterilmez. Takip adresi `https://` ile başlar,
  `{takip}` içerir, boşluk içermez.
  - **Örnek:** Adres `https://kargo.ornek/sorgula?no={takip}`, takip
    numarası "YK 1029 3847 56" → `https://kargo.ornek/sorgula?no=YK1029384756`.
  - Kargo firmasının API'si (etiket, durum ve teslim bilgisi) ileride
    bağlanırsa bağlantı bu tek kuraldan değişir (`packages/data/src/shipping.ts`).
- Teslim edilmiş ya da iptal edilmiş sipariş iptal edilemez.
- İptal edilen siparişte (havale süresinin dolması dahil) kupon kullanımı
  geri sayılır ([21](#21-kuponlar)).
- İptal nedenini müşteri görür. Ödemesi alınmış siparişin iadesi banka ya da
  ödeme kuruluşu üzerinden **ayrıca** yapılır; sistem iade yapmaz.
- Müşteri sitede siparişini iptal edemez (bugün düğme yok; ileride
  düşünülecek, [YAPILACAKLAR.md](YAPILACAKLAR.md)).
- Sipariş kaydı ürün adı, kodu, seçenek adı, birim fiyat ve KDV oranını
  sipariş anındaki haliyle saklar ([VERITABANI.md](VERITABANI.md)).
- Durum değişince müşteriye e-posta **gitmez**.
- **Nerede çalışır:** Veritabanı modunda sipariş sunucuda kaydedilir ve
  üyenin siparişleri sunucudan okunur (K-97); başka üyenin
  siparişi görünmez. Panelin Siparişler ekranı da veritabanından okur ve
  yazar (K-99); panel işlemleri [22](#22-panelde-kayıt-düzenleme)'deki
  kurallarla kaydedilir.

Kod: `packages/store/src/repo/commerce.ts`; sunucu: `packages/db/src/orders.ts`,
panel: `packages/db/src/admin-sales.ts`.

**SAP'a aktarım (veritabanı modu, KARARLAR K-84, K-108):**

- Ödemesi kesinleşen sipariş SAP'a satış siparişi olarak aktarılmak üzere
  sıraya girer: kartla verilen sipariş verildiği anda, havale siparişi
  panelde **Ödeme Alındı** denince. Ödeme bekleyen sipariş sıraya girmez;
  süresi dolup iptal edilen havale siparişi hiç girmez.
- Zamanlanmış iş sıradaki siparişleri gönderir. Gönderilemeyen sipariş
  artan aralarla yeniden denenir: n. başarısız denemeden sonra
  5 × 2<sup>n−1</sup> dakika, en fazla 6 saat.
  - **Örnek:** 1. deneme 10:00'da olmadı → 10:05; o da olmadı → 10:15;
    sonra 10:35, 11:15, 12:35, 15:15, 20:35.
- 8. denemede de olmazsa ya da SAP hatanın geçici olmadığını söylerse
  (ör. cari bulunamadı) sipariş "Aktarılamadı" olur; panelden yeniden
  sıraya alınır (deneme sayısı sıfırdan, hemen).
- Gönderilmeden iptal edilen sipariş aktarılmaz ("Aktarılmadı"). SAP'a
  aktarılmış siparişin iptali ve iadesi SAP'ta ayrıca yapılır (bugün
  sistem SAP'a iptal göndermez).
- Siparişin SAP'ta nasıl yazılacağı (cari, KDV, kargo, kupon, vade farkı)
  SAP danışmanıyla kesinleşir; aktarıcıya siparişin bütün bilgisi gider.

Kod: `packages/db/src/sap-orders.ts`.

**İade (cayma) talebi:**

- Üye (bireysel ya da kurumsal), yalnızca **Teslim Edildi** durumundaki
  siparişi için açar ([KARARLAR.md](KARARLAR.md) K-65).
- **Süre:** Teslim gününden itibaren **14 gün**; son gün 23:59'a kadar
  (Türkiye saati).
  Teslim anı kargo kaydındaki teslim tarihidir (yoksa durum geçmişindeki
  Teslim Edildi anı).
  - **Örnek:** 10 Mart 15:00'te teslim edilen siparişte son gün 24 Mart;
    24 Mart 23:59'a kadar talep açılır, 25 Mart'ta açılmaz.
- Müşteri ürünleri ve adetlerini seçer (en az bir ürün), nedeni seçer
  (Vazgeçtim, Kusurlu ürün, Yanlış ürün gönderildi, Diğer) ve isterse
  açıklama yazar.
- **İade edilebilecek adet** = siparişteki adet − reddedilmemiş taleplerdeki
  adet.
- Açık talep (Yeni ya da İnceleniyor) varken aynı siparişe yeni talep
  açılamaz. Talep onaylanır ya da reddedilirse, kalan ürünler için süre
  içinde yeni talep açılabilir.
- **Durumlar:** Yeni → İnceleniyor → Onaylandı ya da Reddedildi; panelde
  istenen duruma geçilir. Müşteri durumu sipariş detayında görür; e-posta
  gitmez.
- **Reddedilmiş talebi yeniden açma:** Panelde "Reddedildi"den başka bir
  duruma alınan talebin adetleri, siparişin diğer reddedilmemiş
  talepleriyle birlikte sipariş adedini aşamaz; aşarsa kaydedilmez: "Bu
  talep yeniden açılamaz: siparişin diğer iade talepleriyle birlikte iade
  adedi sipariş adedini aşıyor." (iki mod; kod incelemesi 1.5).
  - **Örnek:** 2 adetlik siparişte A (2 adet) reddedildi, müşteri aynı 2
    adet için B'yi açtı. A "Onaylandı" yapılamaz; önce B reddedilirse
    yapılır.
- Para iadesi panelden yapılmaz; banka ya da ödeme kuruluşu üzerinden
  ayrıca yapılır (K-27).
- Numara `IAD-<yıl>-<4 hane>` ([17](#17-kayıt-numaraları)).
- Veritabanı modunda talep sunucuda açılır (K-97): siparişin sahibi, süre,
  açık talep ve adetler sunucuda denetlenir; sipariş satırı kilitlenir, aynı
  anda iki talep açılamaz. Kurala uymayan talep: "Talep oluşturulamadı.
  Sayfayı yenileyip tekrar deneyin."

Kod: `packages/data/src/returns.ts`, `packages/store/src/repo/returns.ts`;
sunucu: `packages/db/src/orders.ts` (`createReturnRequest`).

---

## 8. Teklif

**Kısaca:** Teklif Al kurumsal müşteriler içindir (KARARLAR K-25);
yalnızca Ekipmanlar'daki ürünler için teklif istenir. Teklifte fiyat
sistemde hesaplanmaz; satış ekibi ayrıca gönderir.

**Kim:** Kurumsal müşteriler. Formun soruları yalnızca firmanın
verebileceği bilgileri isteyecek şekilde düzenlenecek
([YAPILACAKLAR.md](YAPILACAKLAR.md) › Teklif Al formu); bugünkü formu
giriş yapmadan ya da üye olarak herkes gönderebiliyor. Üye gönderirse
teklif Hesabım › Tekliflerim'de görünür.

**Ürünler:**

- Yalnızca **Ekipmanlar**'daki yayındaki ürünler seçilebilir; hepsi
  listededir (ürün bazında işaret yoktur). Güvenlik, Aksesuarlar ve Dolgu
  Metalleri'ndeki ürünler teklife giremez (KARARLAR K-79).
- Tarayıcıda saklanan teklif listesindeki ürün yayından kalkar ya da
  Ekipmanlar dışına taşınırsa listede görünmez ve teklife eklenmez.
- Seçenekli üründe önce model, sonra seçenekler seçilir; teklif listesinde
  her seçenek kombinasyonu ayrı satırdır. Aynı kombinasyon tekrar eklenirse
  adet artar.
- En az bir ürün olmalı; adet en az 1.
- Ürün sayfasında teklife ekleme düğmesi yoktur ve olmayacaktır (karar,
  [KARARLAR.md](KARARLAR.md)); ürünler yalnızca Teklif Al sayfasındaki
  listeden seçilir.

**Zorunlu bilgiler:**

- Yetkili kişi, geçerli e-posta, telefon.
- Firma ünvanı: ziyaretçide ve kurumsal üyede zorunlu, bireysel üyede
  isteğe bağlı.

**Ödeme tercihi:** Vadeli (30 / 45 / 60 / 90 / 120 gün; varsayılan 60), Çek,
Havale/EFT, Görüşelim.

**Durumlar:** Yeni → İnceleniyor → Teklif Gönderildi → Kazanıldı ya da
Kapandı.

- Durumlar arasında sabit bir sıra zorunlu değildir; panelde istenen duruma
  geçilir.
- Panel ana sayfasındaki teklif hunisi bu durumları sayar: incelenen = Yeni
  olmayan; teklif verilen = Gönderildi + Kazanıldı + Kapandı; kazanma oranı
  = kazanılan ÷ (kazanılan + kapanan) ([33](#33-panel-ana-sayfası-özetler)).

**Fiyat:** Teklifte fiyat sistemde hesaplanmaz; satış ekibi teklifi ayrıca
hazırlayıp e-postayla gönderir.

**Veritabanı modunda** teklifi sunucu kaydeder ve numarasını
verir. Kurallar sunucuda yeniden denetlenir; ürün adı, kodu ve seçenek adı
tarayıcıdan değil katalogdan alınır. Listedeki bir ürün ya da seçenek artık
yoksa ya da Ekipmanlar dışındaysa teklif alınmaz: "Teklif listenizdeki bazı
ürünler değişti ya da artık listelenmiyor. Listenizi kontrol edin." Adet
1–9.999; teklif listesi de adedi bu aralığa çeker (iki modda; sepette
1–99).

Kod: `apps/zenweld-web/src/app/(site)/teklif-al/page.tsx`,
`packages/store/src/repo/commerce.ts`, `packages/data/src/forms.ts`;
sunucu: `packages/db/src/forms.ts` (`createQuote`).

---

## 9. Servis talebi

**Kısaca:** Herkes servis talebi açabilir; seri numarası ve bütün alanlar
zorunlu, il 81 illik listeden. Talep en yakın servis noktasına (yetkili
servisler ve merkez servis) kendiliğinden atanır. Servis talebi kendi
panelinden üstlenir ya da nedenini yazarak reddeder; müşterinin iletişim
bilgilerini ve garanti faturasını talebi üstlenince görür (yönetici
talebi çalışma durumuna alırsa da üstlenmiş sayılır; kapatırsa sayılmaz).
Müşteri durumu Hesabım ›
Servis Taleplerim'de ya da talep numarası ve telefonunun son 4 hanesiyle
görür; servisin bilgisini servis üstlenince görür (KARARLAR K-133, K-134, K-143;
teknik servis modülü 3. aşama). Ücret onayı ve iş kaydı sonraki
aşamalardadır ([TEKNIK-SERVIS.md](TEKNIK-SERVIS.md)).

**Form**

- Herkes servis talebi oluşturabilir; üyede bilgiler hesaptan gelir (il,
  hesaptaki il listede varsa seçili gelir).
- **Seri numarası** ilk sorulur ve zorunludur; boşlukları atılıp büyük
  harfe çevrilerek saklanır (Türkçe İ ve ı da I olur; K-178). Seri numarası satış kayıtlarında (K-132) yayındaki bir ürünle
  eşleşirse model oradan gelir, makine türü ve model sorulmaz; yoksa
  müşteri seçer.
- Seri numarası yazılınca makinenin **garanti durumu** görünür: Garantili,
  Garanti: fatura kontrolde, Garanti süresi dolmuş, Garanti geçersiz
  (fatura reddedildi), Garanti kaydı yok.
- **Garanti kaydı yoksa** müşteri "Faturamı ekle (garanti kaydı açılsın)"
  kutusunu işaretleyebilir: posta kodu ve fatura (no, tarih, satıcı VKN,
  dosya) istenir; Zenweld'in doğrudan sattığı makinede yalnızca posta
  kodu. Talep kaydedilirken garanti kaydı da [Garanti](#10-garanti)
  kurallarıyla açılır (sahibi, e-postası, telefonu, ili ve adresi
  talepteki bilgiler; Force serisinin +1 yılı da aynı kuralla
  kendiliğinden hesaplanır, K-166). Bayiden alınan ya da satış
  kayıtlarında olmayan makinede kayıt Fatura Kontrol'e düşer (Kontrol
  bekliyor); Zenweld'in doğrudan sattığı makinede fatura istenmez, kayıt
  hemen onaylı olur ve Fatura Kontrol'e gitmez. Sitede
  satılan makinede talepteki e-posta siparişteki e-postayla aynı olmalıdır
  (K-152). Garanti kaydı alınamazsa (ör. fatura eksik, e-posta siparişle
  uyuşmuyor) talep de kaydedilmez. Kutuyu
  işaretlemeyen müşterinin işi garanti dışı yürür (K-143).
- **Aynı makine için tek açık talep (K-159):** makinenin (aynı seri
  numarası; büyük/küçük harf, boşluk ve İ/I önemsiz, K-178) tamamlanmamış ve iptal
  edilmemiş talebi varken yeni talep açılmaz: "Bu makine için açık bir
  servis talebi var; tamamlanmadan ya da iptal edilmeden aynı makine için
  yeni talep açılamaz. Talebinizin durumunu Talep Durumu sayfasından ya da
  üyeyseniz Hesabım › Servis Taleplerim'den izleyebilirsiniz." Bu denetim
  garanti kaydından önce yapılır: faturayla garanti kaydı da açılmaz.
  Talep tamamlanınca ya da iptal edilince yeni talep açılabilir. Yönetici
  de kapanmış talebi, makinenin başka açık talebi varken yeniden açamaz
  (aşağıda Yönetici).
  - **Örnek:** ZW-2026-900002'nin "Ücret onayı bekleniyor" talebi varken
    "zw-2026-900002" yazılan yeni talep kaydedilmez; talep tamamlanınca
    kaydedilir.
- Talep nedeni en az bir tanedir: Kurulum, Bakım, Onarım, Kullanım/Bakım
  Eğitimi.
- Bütün alanlar zorunludur; model, seçilen kategorideki yayındaki ya da
  "Satıştan kalktı" işaretli bir ürün olmalıdır (KARARLAR K-169); açıklama en fazla 400 karakter; gizlilik sözleşmesi onayı
  zorunludur.
- İl 81 illik listeden seçilir. Sunucu yazılan ili büyük/küçük harf ve
  Türkçe harf farkı gözetmeden listede arar ve listedeki yazımıyla saklar
  ("KONYA" → "Konya"); listede yoksa "İli listeden seçin." Eski
  kayıtlarda il serbest yazı olabilir.
- Formda KVKK metni: ad, telefon, e-posta ve adres talebi üstlenecek
  yetkili servis noktasıyla paylaşılır.
- Veritabanı modunda talebi sunucu kaydeder, kuralları yeniden denetler ve
  numarasını (`SRV-…`) verir. Model adı katalogdan alınır.

**Durumlar**

| Durum | Ne zaman |
|---|---|
| Talep alındı | Atanacak servis noktası yok (hepsi reddetti ya da hiç nokta yok); yönetici atar |
| Servise atandı | Talep bir noktaya atandı; servis üstlenecek ya da reddedecek |
| Servis üstlendi | Servis talebi üstlendi |
| İnceleniyor | Servis makineyi inceliyor (müşteri ücreti reddedince de buraya döner) |
| Ücret onayı bekleniyor | Garanti dışı işte liste müşterinin onayında (5.2; K-153) |
| İşlemde | Servis işi yapıyor (müşteri ücreti onaylayınca da buraya geçer) |
| Tamamlandı | İş bitti |
| İptal | Servis ya da yönetici nedenini yazarak iptal etti; ya da ücreti reddedilen işi servis onarmadan kapattı |

Panelde, servis panelinde ve müşteride aynı yazı görünür. Eski kayıtlar
3. aşamada çevrildi: "Yetkili servis atanması bekleniyor" → servisi
seçilmişse Servise atandı, değilse Talep alındı; "Yetkili servis atandı"
→ Servis üstlendi.

**Servis noktaları ve atama**

- Servis noktaları: Bayiler'de "Yetkili Servis" türü olan yayındaki
  kayıtlar ve **merkez servis** (ilk açılan aktif merkez servis hesabının
  adresi ve konumu; panelde Servis Hesapları'nda girilir; birden çok
  merkez hesabı varsa hep aynısı). Merkezin il ya da konumu girilmemişse
  merkez sıralamanın sonunda kalır.
- **Yayından kalkan bayi:** bayi pasif yapılır ya da "Yetkili Servis"
  rozeti kaldırılırsa ona yeni talep atanmaz (sıraya girmez, yönetici de
  atayamaz). Süren işleri onda kalır: müşteri "Servisiniz"de adını,
  adresini ve telefonunu görmeye devam eder; panelde "Şu anda: <ad> (yeni
  talep almıyor)" yazar. Aktif merkez servis hesabı yoksa merkez de böyle
  görünür; ona devir yapılamaz.
- Sıra: önce talebin ilçesindeki nokta ("aynı ilçe"), sonra ilindeki
  ("aynı il"), sonra müşterinin il merkezine kuş uçuşu en yakın nokta
  ("yaklaşık 45 km"). Aynı gruptakiler uzaklığa, sonra ada göre sıralanır.
  İl ve ilçe büyük/küçük harf ve Türkçe harf farkı gözetmeden
  karşılaştırılır; il listede yoksa ya da noktanın konumu yoksa uzaklık
  bilinmez (en sonda).
- Talep gelince **sıradaki ilk noktaya kendiliğinden atanır** (Servise
  atandı). Nokta yoksa Talep alındı kalır.
- **Reddedilen talep** sırada onu reddetmemiş bir sonraki noktaya geçer;
  reddetmemiş nokta kalmazsa Talep alındı olur.
- **Devir:** yetkili servis üstlendiği işi nedenini yazarak merkez
  servise devreder; talep merkezde Servise atandı olur. Merkez servis
  kendine devredemez.
- **Yönetici** talebi herhangi bir noktaya atayabilir (daha önce
  reddetmiş olsa da) ve durumu değiştirebilir (nedeni kayda yazılır).
  **Talep üstlenildikten sonra** (servis üstlendi ya da yönetici çalışma
  durumuna aldı) yönetici yalnızca **Tamamlandı** ya da **İptal** yapar;
  servis işi bırakmak isterse talebi başka bir noktaya atar. Başka durum
  seçilirse: "Talep servis tarafından üstlenildi: yönetici yalnızca
  Tamamlandı ya da İptal yapabilir; servis talebi bırakmak isterse talebi
  başka bir servis noktasına atayın." (K-134; kod incelemesi 6.4).
  - **Örnek:** Konya Servis talebi üstlendi, "İnceleniyor"da. Yönetici
    talebi "İşlemde" yapamaz; Tamamlandı ya da İptal yapabilir, ya da
    Konya işi bırakırsa talebi Ankara'ya atar (Ankara yeniden üstlenir).
  Servisi olmayan talep Servise atandı, Servis üstlendi, İnceleniyor ya
  da İşlemde yapılamaz ("Önce talebi bir servis noktasına atayın.");
  "Ücret onayı bekleniyor" seçilemez (yalnızca servisin onaya
  göndermesiyle olur);
  Talep alındı yapılınca atama kalkar; Servise atandı'ya geri alınan
  talepte 24 saat yeniden başlar (ikisi de yalnızca üstlenilmemiş
  talepte). Tamamlanmış ya da iptal edilmiş talep,
  makinenin başka açık talebi varken bir noktaya atanamaz ve açık bir
  duruma alınamaz: "Bu makinenin açık bir servis talebi daha var
  (<talep no>); bu talep yeniden açılamaz. Önce o talep tamamlanmalı ya da
  iptal edilmeli." (K-159). Kapalı durumlar arasında geçiş (Tamamlandı ↔
  İptal) serbesttir.
- **24 saat:** Servise atanalı 24 saatten fazla olmuş, üstlenilmemiş ve
  reddedilmemiş talep "yanıtsız" sayılır: panelde ve servis panelinde
  uyarı çıkar. Talep kendiliğinden başka servise geçmez; yönetici atar
  (K-143).

**Örnek:** Örnek veride İstanbul'daki merkez servis bir servis noktasıdır:
İstanbul / Maltepe'den gelen talep "aynı il" olarak merkeze atanır
(merkez reddederse Kocaeli / Gebze'deki servise, "yaklaşık 44 km").
Ankara'dan gelen talep Ostim'deki servise atanır.

**Servisin işlemleri** (teknik servis paneli)

- Servis yalnızca **kendisine atanmış** talepte işlem yapar.
- Servise atandı'da: **Üstlen** ya da **Reddet** (neden zorunlu).
- Üstlendikten sonra: İnceleniyor, İşlemde, Tamamlandı; **İptal et**
  (neden zorunlu); yetkili serviste **Merkez servise devret** (neden
  zorunlu). Notlar en fazla 500 karakter. Garanti dışı işte
  **Tamamlandı** için müşteri onayı gerekir (maliyet listesi boşsa
  gerekmez, ücret alınmaz); ücret onayı beklerken durum değişmez ve
  devredilmez, iptal edilebilir ([32](#32-i̇ş-kaydı-ve-tutarlar); K-153,
  K-154, K-167).
- Müşterinin iletişim bilgileri (firma, yetkili kişi, GSM, telefon,
  e-posta, adres) yalnızca talebi **üstlenen** servise görünür; atanmış
  ama üstlenmemiş servis ve başka servisler görmez. İç not servislere hiç
  görünmez. Makinenin garanti kaydından servise yalnızca garanti durumu,
  tarihleri ve fatura gider; garanti sahibinin adı, e-postası, telefonu,
  adresi ve satıcının VKN'si gitmez.
- Yetkili servis yalnızca kendisine atanmış talepleri listeler; merkez
  servis bütün talepleri görür (Tümü), ama yalnızca kendisininkinde işlem
  yapar ve müşteri bilgisini görür.
- **Elden gelen makine:** müşteri makineyi servise getirdiyse kaydı servis
  açar (aynı alanlar; seri numarası zorunlu). Kayıt o servisin üstlendiği
  iş olarak başlar (Servis üstlendi; atama ve üstlenme adımı yok);
  panelde "Serviste açıldı" yazar. Makinenin açık talebi varsa kayıt
  açılmaz: "Bu makine için açık bir servis talebi var; aynı makine için
  yeni kayıt açılamaz. Talep size atanmışsa Talepler listenizdedir; değilse
  Zenweld'e bildirin." (K-159).

**Değişiklik kaydı:** Her değişiklik talebin kaydına kim, ne zaman, ne
yaptı, hangi nokta ve not olarak yazılır. Yazanlar: "Müşteri", "Sistem"
(kendiliğinden atama), "Yönetici · <ad>", "<servis noktası> · <yetkili
kişi>". Önceki satırlar değişmez. Panel ve servis paneli kaydı tam
görür; müşteri yalnızca durum değişimlerini tarih ve durumla görür (ret
ve yeniden atama tek "Servise atandı" satırıdır; servisin adı ve notlar
yok).

**Müşterinin gördüğü** (Hesabım › Servis Taleplerim ve durum sorgusu)

- Talep no, durum, makine, seri numarası, neden, konum, şikayet, durum
  geçmişi.
- **Servisiniz:** servisin adı, adresi ve telefonu yalnızca servis
  üstlendikten sonra (Servis üstlendi, İnceleniyor, Ücret onayı
  bekleniyor, İşlemde, Tamamlandı) ve yalnızca talebi o servis
  üstlendiyse. "Üstlendi": talep şu an o noktada ve son atamadan sonra
  nokta talebi kendisi üstlendi, elden kaydı kendisi açtı ya da yönetici
  talebi çalışma durumuna (Servis üstlendi, İnceleniyor, İşlemde) aldı
  (servis adına; `packages/data/src/service.ts` › `tookOver`, K-134).
  - **Örnek:** Talep Konya Servis'e atandı, üstlenilmeden yönetici
    "Tamamlandı" yaptı → müşteri servisi görmez, Konya Servis "Bitenler"de
    müşterinin bilgisini görmez. Yönetici aynı talebi "İşlemde" yapsaydı
    Konya Servis üstlenmiş sayılırdı: müşterinin bilgisini ve faturayı
    görür, müşteri de Konya Servis'i görür.
- **Ücret onayı** (garanti dışı iş; [32](#32-i̇ş-kaydı-ve-tutarlar)): son
  gönderilen liste ve toplamı; bekliyorsa onaylar ya da reddeder.
  Onarılmadan kapanan talepte nedeni yazar.
- İç not, atama ayrıntısı ve servislerin notları görünmez.
- **Durum sorgusu** (`/servis-talebi/durum`; üye olmayan için): talep
  numarası (büyük/küçük harf, boşluk ve İ/I önemsiz, K-178; tire korunur)
  ve talepteki telefonlardan
  birinin (Telefon ya da Yetkili Kişi GSM) son 4 hanesi. Eşleşmezse tek
  mesaj: "Talep numarası ve telefon eşleşmedi." Veritabanı modunda aynı
  adresten ya da aynı talep numarasına 15 dakikada 10 yanlış denemeden
  sonra sorgu 15 dakika kapanır ("Çok fazla deneme yapıldı. 15 dakika
  sonra tekrar deneyin."); talep numarasına göre kapandıysa o talep doğru
  bilgiyle ve başka adresten de sorgulanamaz.

**Fatura Kontrol sırası:** Açık (tamamlanmamış, iptal edilmemiş) servis
talebi olan makinenin bekleyen fatura kontrolü listede **en üstte** durur
ve "Servis talebi var" yazar (K-143).

**E-postalar** (talebin yazışmalarında; KARARLAR K-116)

- **Müşteriye, talep gelince:** "Servis talebiniz alındı — `<talep no>`";
  "Merhaba," ve "Talebiniz başarıyla oluşturulmuştur. En yakın yetkili
  servisimiz sizinle iletişime geçecektir." Talep no, makine (katalogdaki
  model ve kategori), talep konusu (listeden seçilen) ve durumun nasıl
  sorgulanacağı. Servis bilgisi yoktur. Formdan yazılan hiçbir metin (ad,
  şikayet, ilçe) yoktur: form başkasının adresine bizim adresimizden
  oltalama metni göndermek için kullanılamaz (KARARLAR K-171). Aynı
  adrese saatte en çok 3 onay e-postası gider; fazlasında talep yine
  açılır, yalnızca müşteriye e-posta gitmez (veritabanı modu). Demo
  modunda gönderilmez, "Gönderilmedi" olarak yazılır.
  - **Örnek:** Biri formu başkasının e-postasıyla doldurup ad alanına
    "Hesabınız askıya alındı: kotu-site.com" yazar; giden e-postada bu
    metin yer almaz, yalnızca "Merhaba," ve talebin bilgileri vardır.
- **Servise "yeni talebiniz var"** (veritabanı modu): talep bir noktaya
  her atandığında (kendiliğinden, ret sonrası, devir, yönetici ataması)
  noktanın aktif servis hesaplarının e-posta adreslerine. Konu "Yeni
  servis talebi — `<talep no>` — `<ilçe>` / `<il>`"; talep no, talep
  konusu, makine, şikayet, ilçe/il ve teknik servis panelindeki talebin
  bağlantısı. Müşterinin adı, telefonu, e-postası ve adresi yoktur. Demo
  modunda gönderilmez ve kaydedilmez.
- **Müşteriye, liste onaya gidince** (garanti dışı iş; 5.3): "Servis
  ücreti onayınızı bekliyor — `<talep no>`"; satırlar (tür: ad × adet,
  tutar), "Toplam (KDV dahil)" ve onay sayfasının adresi
  (`/servis-talebi/durum`; üyeyse Hesabım › Servis Taleplerim). Hakediş
  yoktur. Her gönderimde (yeniden gönderilen listede de) gider.
- **Müşteriye, iş tamamlanınca** (servis ya da yönetici "Tamamlandı"
  yapınca): "Servis talebiniz tamamlandı — `<talep no>`"; garantili işte
  "İş garanti kapsamında yapıldı; sizden ücret alınmaz.", garanti dışında
  onaylanan tutar. Maliyet listesi boşsa ya da onaylanan liste yoksa tutar
  yazılmaz (K-167).
- Müşteriye giden servis e-postaları "servis" türünün göndericisinden
  gider; boşsa info@zenweld.com (K-155). Demo modunda gönderilmez,
  talebin yazışmalarına "Gönderilmedi" olarak yazılır.
- Paneldeki eski iki hazır e-posta ("Servise talep bildirimi", "Servise
  müşteri bilgileri") kaldırıldı (K-134). Yönetici müşteriye talebin
  yazışmalarından elle e-posta yazabilir.
- Durum değişince müşteriye e-posta gitmez (5. aşamada).

Kod: `packages/data/src/service.ts` (il listesi, servis noktaları,
`serviceCandidates`, e-posta metinleri, müşterinin gördüğü),
`packages/data/src/service-flow.ts` (atama, servisin ve yöneticinin
işlemleri, servisin gördüğü, garanti durumu, durum sorgusu),
`apps/zenweld-web/src/app/(site)/servis-talebi/`,
`apps/zenweld-web/src/components/service/ServiceDesk.tsx`,
`packages/store/src/repo/service.ts`; sunucu: `packages/db/src/forms.ts`
(`createServiceRequest`, `createServiceWalkIn`),
`packages/db/src/service-flow.ts` (`serviceRequestAct`,
`adminServiceRequestAct`, `readServicePanel`, `findServiceRequestStatus`).
Testler: `tests/unit/servis-talebi.test.ts`, `tests/db/servis-akisi.test.ts`,
`tests/e2e/servis-talebi.spec.ts`, `tests/e2e-db/servis-talebi.spec.ts`.

---

## 10. Garanti

**Kısaca:** Aynı seri numarası bir kez kaydedilir. Seri numarası SAP satış
kayıtlarındaysa model oradan gelir. Zenweld'in doğrudan sattığı makinede
fatura istenmez; bayiden alınan (ya da satış kaydı bulunamayan) makinede
fatura zorunludur ve kayıt Zenweld'in kontrolünü bekler. Kayıt fatura
tarihinden sonraki 30 gün içindeyse garanti kayıt gününden başlar; daha
geçse fatura tarihinden başlar. Zenweld ürünlerinin garanti süresi 24
aydır. **Force serisi** makine Force bayisinin faturasıyla ya da Zenweld'in
doğrudan satışıyla alınıp 30 gün içinde kaydedilirse garantiye
kendiliğinden **+12 ay** eklenir (36 ay); müşteri bunu seçmez (KARARLAR
K-133, K-139, K-166). Faturayı merkez servis ya da yönetici kontrol eder
(Fatura Kontrol); faturası reddedilen kaydın garantisi geçersizdir (K-142).

**Kayıt:**

- Seri numarasının bütün boşlukları silinir, büyük harfe çevrilir; Türkçe
  İ ve ı da I olur ("zw 12" ile "ZW12" aynı numaradır; K-178).
- **Aynı seri numarası ikinci kez kaydedilemez.**
- E-posta küçük harfle saklanır. Üyenin Garantilerim sayfası kayıtlara
  **e-postayla** eşleşir (büyük/küçük harf farkı gözetilmez); garanti kaydı
  üye olmadan da yapılabilir.
- Zorunlu: ad soyad, e-posta, telefon, şehir, posta kodu (5 hane), adres,
  seri numarası.

**Seri numarası ve model** (makine seri numaraları:
[29](#29-makine-seri-numaraları)):

- Seri numarası satış kayıtlarında var ve ürünü sitede yayındaysa ya da
  "Satıştan kalktı" işaretliyse model oradan gelir; formda kategori ve
  model sorulmaz.
- Satış kayıtlarında yoksa (ya da ürünü sitede yoksa ya da taslaksa)
  kategori ve model formda seçilir: yayındaki ürünler ve yayında olmayan
  ama "Satıştan kalktı" işaretli eski makineler; hiç yayınlanmamış taslak
  çıkmaz (KARARLAR K-169).

**Dayanak ve fatura:**

- **Zenweld'in doğrudan sattığı makine** (satış kaydında alıcı son
  kullanıcı; sitede ya da fiziki satış): fatura istenmez. Satış tarihi SAP
  kaydından alınır; satıcı VKN boş kalır. Kayıt **Onaylı**dır.
  - **Sitede satılan makine** (satış kaydında site sipariş numarası var;
    K-152): kaydı yapanın e-postası **siparişteki e-postayla aynı**
    olmalıdır (büyük/küçük harf ve baştaki/sondaki boşluk önemsiz). Değilse
    kayıt alınmaz: "Bu makine sitemizden başka bir e-posta adresiyle satın
    alınmış. Garanti kaydını siparişte kullandığınız e-posta adresiyle
    yapın." Böylece kaydı siparişi verenden başkası açamaz.
  - Fiziki satışta (sipariş numarası yok) ve sipariş sitede bulunamazsa
    e-posta karşılaştırılmaz.
- **Diğer makine** (bayiye satılan ya da seri numarası satış kayıtlarında
  bulunamayan): fatura zorunludur. Kayıt **Kontrol bekliyor** olur; kararı
  merkez servis ve yönetici verir (aşağıda Fatura Kontrol).
  - Fatura No (en fazla 40 karakter; baştaki ve sondaki boşluk sayılmaz,
    daha uzunu kesilmez, "Fatura numarası en fazla 40 karakter olabilir."
    uyarısıyla reddedilir), Fatura Tarihi (bugünden sonra olamaz), Satıcı
    VKN ve fatura dosyası zorunludur. Satıcı VKN: firmada
    10 haneli VKN, şahıs firmasında 11 haneli T.C. kimlik no; ikisinde de
    sağlaması tutmalıdır (aşağıda **VKN sağlaması**).
  - Dosya: fotoğraf (JPG, PNG, WebP) ya da PDF; tür dosyanın içeriğinden
    anlaşılır. Fotoğraf tarayıcıda küçültülür. En fazla 10 MB (demo
    modunda 2 MB: dosya tarayıcıda durur).
- **VKN sağlaması:** VKN'nin 10. hanesi ilk 9 haneden hesaplanan sağlama
  rakamıdır (Gelir İdaresi'nin kuralı; T.C. kimlik no'nun son iki hanesi
  gibi). Bir hane yanlış yazılınca tutmaz ve numara kabul edilmez. Aynı
  kural kurumsal faturanın vergi numarasında (ödeme) ve paneldeki bayi
  VKN'sinde de geçerlidir. Sağlama numaranın biçimini doğrular, Gelir
  İdaresi'nde kayıtlı olduğunu göstermez.
  - **Örnek:** Force bayisinin VKN'si 3900000015; müşteri faturadan
    3900000016 yazarsa "Satıcı VKN geçersiz…" görür ve düzeltir (eskiden
    kayıt alınıyor, Force +1 yıl sessizce verilmiyordu).
  - Kod: `packages/data/src/payment.ts` › `isValidVkn`,
    `isValidBusinessTaxNumber`.
- **2.2'den önceki kayıtlar** (faturasız) olduğu gibi geçerlidir ve
  **Eski kayıt** sayılır; kontrole düşmez.
- Fatura dosyasını yönetici, kaydın sahibi üye (kayıttaki e-postayla
  girmiş), merkez servis ve yetkili servisler açar (K-133); herkese açık
  bir adresi yoktur.
- Hata mesajları: "Fatura numarasını yazın.", "Geçerli bir fatura tarihi
  girin.", "Fatura tarihi bugünden sonra olamaz.", "Satıcı VKN geçersiz: 10 haneli VKN (şahıs firmalarında 11 haneli T.C. kimlik no) olmalı; haneleri faturadan kontrol edin.", "Faturanızın fotoğrafını ya
  da PDF'ini ekleyin.", "Fatura fotoğraf (JPG, PNG, WebP) ya da PDF
  olmalı.", "Fatura dosyası en fazla 10 MB olabilir."

**Başlangıç ve bitiş:**

- Fatura tarihi (doğrudan satışta SAP satış tarihi) ile kayıt günü arası
  **30 gün ya da daha azsa** garanti **kayıt gününden** başlar.
- **30 günden fazlaysa** garanti **fatura tarihinden** başlar; +1 yıl
  verilmez (formda neden yazar: "Faturanız <N> gün önce kesilmiş. …";
  Force serisinde "Force serisinin +1 yıl garantisi de verilmez.").
- Satış tarihi bilinmiyorsa (doğrudan satışta SAP'ta tarih yoksa) garanti
  kayıt gününden başlar.
- Bitiş = başlangıç + ürünün garanti süresi (ay; ürün bulunamazsa 24) +
  Force serisinin +1 yılı hak edildiyse 12 ay. Başlangıcın günü bitiş
  ayında yoksa ayın son günü alınır; sonraki aya taşmaz (KARARLAR K-192).

**Force serisinin +1 yılı** (KARARLAR K-166):

- Müşteri seçmez; kayıtta kendiliğinden hesaplanır ve kayda yazılır.
  Formda eski "12 ay ücretsiz garanti uzatması istiyorum" kutusu yoktur.
- İki koşul birlikte:
  1. Makine **Force serisi** (ürünün Model Serisi filtresinde Force;
     ana sayfadaki Force Serisi şeridiyle aynı ölçüt) **ve** ya faturadaki
     **satıcı VKN** panelde **Force Bayi** işaretli bir bayinin VKN'si
     (bayi pasif olsa da) ya da makine **Zenweld'in doğrudan satışı**
     (SAP satış kaydında alıcı son kullanıcı: sitemizden, merkezden ya
     da mağazadan satış; fatura istenmez).
  2. Kayıt fatura (doğrudan satışta satış) tarihinden sonraki **30 gün
     içinde**.
- Force serisi olmayan makine Force bayisinden alınsa da +1 yıl almaz;
  alt satıcının ya da Force olmayan bayinin faturasında +1 yıl yoktur.
- Bayi sonradan Force işaretini kaybetse de eski kayıt değişmez. Bayinin
  VKN'si sitede görünmez; formda yalnızca Force serisi makinede koşullar
  yazar, sonucu kayıttan sonra: "Force serisi +1 yıl garanti eklendi."
- Panelde "+12 ay" düğmesi (K-40) kalır: yönetici elle verebilir ya da
  kaldırabilir.
- Günler **Türkiye saatine** göredir (sunucu UTC'de çalışsa da gece 00:00–
  03:00 arasındaki kayıtta gün kaymaz). Ekranlar da (garanti sorgulama,
  Garantilerim, servis talebi formu, servis paneli, panel) "bugün"ü Türkiye
  gününe göre alır; bilgisayarın saat dilimi sonucu değiştirmez.
- **Bitiş günü dahil** garanti geçerlidir; ertesi gün "Süresi Doldu".
- **Faturası reddedilen** kaydın garantisi bitiş tarihinden önce de
  geçersizdir (K-142): sorgulamada "Geçersiz", panelde "Geçersiz"; panelin
  "Garantisi devam eden" süzgecinde ve geçerli sayısında yer almaz.

**Örnekler:**

- Fatura 01.11.2026, kayıt 20.11.2026 (19 gün) → başlangıç 20.11.2026,
  bitiş 20.11.2028. Makine Force serisi ve satıcı VKN bir Force bayisinin
  ise bitiş 20.11.2029 (+1 yıl); aynı makinede başka satıcının faturasıyla
  20.11.2028.
- Fatura 01.05.2024, kayıt 30.11.2026 (arıza çıkınca) → başlangıç
  01.05.2024, bitiş 01.05.2026: garanti bitmiş, tamir ücretli.
- Zenweld'in doğrudan sattığı makine, satış 01.09.2026, kayıt 20.11.2026
  (80 gün) → başlangıç 01.09.2026, bitiş 01.09.2028; Force serisi olsa da
  +1 yıl yok (30 günden geç).
- Sitemizden ya da doğrudan Zenweld'den alınan Force makinesi, satış
  10.11.2026, kayıt 20.11.2026 → başlangıç 20.11.2026, bitiş 20.11.2029.
- Kayıt 29.02.2028 (24 ay garanti) → bitiş 28.02.2030; Force serisinin +1
  yılıyla 28.02.2031.
- Garanti süresi 6 ay olan üründe başlangıç 31.08.2026 → bitiş 28.02.2027;
  31.03.2026 → 30.09.2026; 15.05.2026 → 15.11.2026.
- Sitede SIP-2026-00001 siparişiyle (ad@ornek.com) satılan makine:
  "AD@ornek.com" ile kayıt alınır; "baskasi@ornek.com" ile alınmaz.

**Fatura Kontrol** (adım 2.3; KARARLAR K-133, K-142):

- Yalnızca faturayla yapılmış kayıtlar kontrol edilir. Kararı yönetici
  (panel) ya da merkez servis (teknik servis paneli) verir; yetkili servis
  vermez.
- **Sistemin uyarıları** (karar yine kontrol edenindir):
  - Seri numarası satış kayıtlarında yok.
  - Model uyuşmuyor: SAP'taki model kayıttakinden farklı ("Model
    uyuşmuyor: SAP'ta <X>, kayıtta <Y>."); SAP'taki kalem sitedeki bir
    ürünle eşleşmiyorsa ayrı uyarı.
  - Fatura tarihi makinenin Zenweld'den çıkışından önce.
  - Satıcı VKN, makinenin SAP'ta satıldığı bayininki değil ("Alt satıcı
    olabilir."); son kullanıcıya satışta bakılmaz.
  - Aynı satıcının (aynı VKN) aynı fatura numarası başka kayıtta var
    (büyük/küçük harf, Türkçe i/İ ve boşluk önemsiz: "gib2026…" ile
    "GIB2026…" aynı).
- **Satıcı satırı** (K-166): faturadaki VKN panelde Force Bayi işaretli
  bir bayinin ise "Force bayisi: <bayinin adı>", değilse "Force bayisi
  değil". Uyarı değildir; Force serisinin +1 yılını kontrol eden görsün
  diye. Veritabanı modunda yalnızca listedeki faturalarda geçen VKN'lerin
  Force bayileri gönderilir.
- **Karar:**
  - **Onayla** → "Onaylı". Not isteğe bağlı.
  - **Yeni fatura iste** → "Yeni fatura bekleniyor". Not zorunlu
    ("Müşteriden ne istendiğini yazın; müşteri bu notu görür.").
  - **Reddet** → "Reddedildi"; garanti geçersiz. Not zorunlu ("Reddetme
    nedenini yazın; müşteri bu notu görür.").
  - Not en fazla 500 karakter. Kayıtta kararın sahibi ("Yönetici · <ad>"
    ya da "Merkez servis · <ad>") ve anı tutulur. Karar sonradan
    değiştirilebilir; aynı karar aynı notla yeniden verilirse kayıt
    değişmez.
- **Liste:** varsayılan "Kontrol bekleyenler", en eski kayıttan; öteki
  süzgeçler (Yeni fatura beklenenler, Reddedilenler, Onaylananlar, Tümü)
  son karardan geriye. Sıra kaydın saatine göredir (tarihin yazılışına
  göre değil).
- **Yeni fatura** (müşteri, garanti sorgulamadan; üyelik gerekmez):
  - Seri numarası ve **kayıttaki e-posta** tutmalı (büyük/küçük harf
    önemsiz); tutmazsa "Seri numarası ve e-posta adresi eşleşen bir
    garanti kaydı bulunamadı."
  - Yalnızca yeni fatura istenmiş kayıtta: "Bu kayıt için yeni fatura
    istenmemiş."
  - Fatura alanları ve dosya kuralları kayıttakiyle aynı.
  - Gönderilince fatura bilgileri ve dosyası yenilenir; garanti
    başlangıcı, bitişi ve Force serisinin +1 yılı yeni faturaya göre
    yeniden hesaplanır (30 gün kuralı, kayıt günü aynı; +1 yıl yeni
    faturadaki satıcı VKN'ye göre: Force bayisininse ve 30 gün içindeyse
    verilir, değilse düşer; panelde elle verilmiş +12 ay da bu hesaba
    göre değişir); karar notu silinir; kayıt yeniden "Kontrol bekliyor"
    olur. Yeni faturanın tarihi kayıt gününden sonraysa garanti fatura
    tarihinden başlar, faturadan önce başlamaz (kod incelemesi 4.5).
    - **Örnek:** Kayıt 01.11, 20.11 tarihli yeni fatura: 24 aylık
      garanti 20.11'de başlar (önce 01.11'de başlayıp 19 gün erken
      bitiyordu).
- **Müşterinin gördüğü:** sorgulamada ve Garantilerim'de kontrol durumu
  (eski kayıtta yok); ret ve yeni fatura isteminde Zenweld'in notu.
  Kararı veren yöneticinin adı ve kararın zamanı müşteriye gitmez (iki
  mod; `packages/data/src/forms.ts` › `memberWarranty`); yalnızca panelde
  ve servis panelinin Fatura Kontrol ekranında görünür.

**Panelde değişiklik:**

- Bitiş tarihi elle değiştirilebilir.
- "+12 ay" işaretlenince bitiş tarihine 12 ay eklenir, kaldırılınca 12 ay
  çıkarılır; elle girilmiş tarih bu şekilde korunur.
- **29 Şubat (karar):** Bitiş 29 Şubat ise +12 ay 28 Şubat olur (ertesi yıl
  29 Şubat yoktur; ayın son günü alınır); işaret kaldırılınca 28 Şubat'tan 12
  ay çıkar ve tarih 28 Şubat'ta kalır. Bu nadir bir günlük kayma elle
  düzeltilir ([KARARLAR.md](KARARLAR.md) K-40, K-192).
- Değişiklik müşterinin Garantilerim sayfasına ve garanti sorgulamaya anında
  yansır.
- Veritabanı modunda değişiklik sunucuda yapılır: "+12 ay" kayıttaki güncel
  bitiş tarihinden hesaplanır; elle girilen tarih geçerli bir gün olmalıdır
  ("Geçerli bir tarih girin."). Kural: `packages/data/src/forms.ts`
  (`toggledWarrantyExpiry`, `isValidDateKey`).

**Veritabanı modunda:**

- Kaydı sunucu yapar; yukarıdaki kuralların hepsi (satış kaydı, fatura,
  30 gün, siparişteki e-posta, Force serisinin +1 yılı) sunucuda yeniden
  uygulanır; Force bayilerinin VKN'leri `dealers` tablosundan okunur
  (`force_dealer`, `tax_number`). Aynı seri numarası aynı anda iki kez
  gelse de veritabanındaki tekillik kuralı ikincisini reddeder.
- Fatura dosyası sunucunun dosya deposuna yazılır; depo ayarlı değilse
  faturalı kayıt alınmaz: "Fatura şu anda yüklenemiyor. Lütfen daha sonra
  tekrar deneyin." (doğrudan satışta fatura olmadığı için kayıt alınır).
- Formda seri numarası yazılınca sunucuya sorulur; yalnızca doğrudan satış
  olup olmadığı, model ve doğrudan satışta satış tarihi döner. Alıcının
  adı ve VKN'si dönmez.
- **Garanti sorgulama** sunucuya sorulur ve yalnızca sorgulama kartında
  görünen bilgiler döner: seri no, model, sahibi, kayıt ve bitiş tarihi,
  +12 ay (uzatılmış), kontrol durumu ve (ret ya da yeni fatura isteminde) Zenweld'in
  notu. E-posta, telefon, adres ve fatura dönmez.
- Fatura Kontrol kararı sunucuda denetlenir (ekran açıldıktan sonra kayıt
  değiştiyse kaydedilmez) ve işlem kaydına yazılır. Merkez servis dışındaki
  servis hesabı ve ziyaretçi karar veremez.
- Yeni fatura sunucunun dosya deposuna yazılır; eski dosya depoda kalır.
- Garantilerim sunucudan okunur (üyenin e-postasıyla).

Kod: `packages/data/src/warranty.ts` (`planWarranty`, `warrantyTerms`,
`warrantyBasis`, `checkInvoiceFields`, `isWarrantyValid`; +1 yıl:
`isForceSeries`, `forceDealerTaxNumbers`, `forceBonusEligible`),
`packages/data/src/invoice-check.ts` (Fatura Kontrol: `invoiceWarnings`,
`invoiceDecisionError`, `invoiceCheckList`, `newInvoiceFields`),
`packages/data/src/file-rules.ts` (`checkInvoiceFile`),
`packages/store/src/repo/warranties.ts`, `packages/data/src/forms.ts`
(`normalizeSerial`, `normalizeRequestCode`), `packages/utils/src/format.ts` › `addMonthsToDate`;
sunucu: `packages/db/src/forms.ts` (`registerWarranty`, `findWarranty`,
`warrantySerialBasis`, `submitWarrantyInvoice`),
`packages/db/src/invoice-check.ts` (`readInvoiceChecks`,
`decideInvoiceCheck`). Testler: `tests/unit/garanti-kaydi.test.ts`,
`tests/unit/fatura-kontrol.test.ts`, `tests/unit/havale-ve-garanti.test.ts`,
`tests/db/fatura-kontrol.test.ts`, `tests/db/formlar.test.ts`,
`tests/e2e/garanti-kaydi.spec.ts`, `tests/e2e/fatura-kontrol.spec.ts`,
`tests/e2e-db/garanti-kaydi.spec.ts`, `tests/e2e-db/fatura-kontrol.spec.ts`.

---

## 11. Bayi ve online satıcı stoğu

**Kısaca:** Bayi ve satıcı listeleri panelden dosyayla yüklenir. Adedi 0'dan
büyük ve süresi geçmemiş satır "stokta" sayılır. Sitede adet ve fiyat
gösterilmez.

Ayrıntı: [STOK.md](STOK.md). Özet:

**Stokta sayılmak:**

- Bir stok satırı sitede "stokta" sayılır: **adet > 0** ve satır, **stok
  geçerlilik süresinden** eski değil (Stok Matrisi'nde ayarlanır; örnek değer
  3 gün; 0 = süre sınırı yok).
- Zenweld'in kendi deposu bu hesapta yoktur; onun stoğu SAP'tan gelir ve
  stokta olmayan ürün sepete eklenmez ([20](#20-zenweld-depo-stoğu)).

**Ürün sayfasında:**

- **Stoktaki bayiler** (harita): ürünü stokta tutan aktif bayiler.
- **Online satıcılar:** ürünü stokta tutan, **ürün linki olan** aktif
  online satıcılar. Online mağazası olan bayi, bayinin dosyasından gelir.
  Zenweld'in kendi mağazası en başta, diğerleri ada göre.
- Bir satıcı birden çok satırda olsa da bir kez gösterilir.
- **Seçenekli üründe:** Yalnızca seçilen varyantı (kombinasyonu) stokta
  tutanlar. Varyantı belirtilmemiş (ürünün ana koduyla gelen) satır bütün
  varyantlar için geçerli sayılır. Varyantın kendi satırı varsa kart onun
  linkine gider.
- Satıcının adedi ve fiyatı **sitede gösterilmez**.

**Stok dosyası:**

- Her dosya o kaynağın **tam listesidir**; dosyada olmayan ürün stoktan
  çıkar.
- Önceki listede en az 10 stoklu ürün varken yeni dosya bunun yarısından
  azını içeriyorsa uygulamadan önce onay istenir.
- Aynı ürün dosyada birden çok kez geçerse son satır geçerlidir.
- Eksi adet 0 sayılır. Adet en fazla 1.000.000; kesirli adet, tarih biçimli
  hücre ve harf içeren değer (`1E3`, `12 adet`) okunamaz, satır hata verir.
- 0 ile başlayan sayıda binlik ayıracı yoktur: `0.500` 0,5'tir (500
  değil; adet olarak kesirli olduğu için satır hata verir), `0.500.000`
  ve `0.500,25` okunamaz.
- Panelde elle yazılan fiyat dosyadaki gibi okunur: `1.250` bin iki yüz
  elli, `1.250,50` kuruşlu, `0.500` 0,5. Okunamayan fiyat ya da sınırı aşan adet
  kaydedilmez; uyarı çıkar, önceki değer geri gelir.
- Tanınmayan kod bir kez ürüne eşleştirilir; sonraki dosyalarda
  kendiliğinden tanınır.

Kod: `packages/data/src/stock.ts`, `packages/store/src/repo/stock.ts`.

---

## 12. Ürün kodları

**Kısaca:** Ürün ve varyant kodları tek havuzdadır ve hepsi birbirinden
farklıdır; boşluk ve büyük/küçük harf fark etmez.

- Ürün kodu ve varyant (kombinasyon) kodları **tek havuzdadır** ve hepsi
  birbirinden farklı olmalıdır:
  - Ürün kodu başka bir ürünün ya da herhangi bir varyantın koduyla aynı
    olamaz.
  - Varyant kodu ürünün kendi koduyla, aynı ürünün başka varyantıyla ya da
    başka bir ürün/varyant koduyla aynı olamaz.
- Karşılaştırmada **boşluklar atılır ve büyük harfe çevrilir**
  (`zw-trc mb25` = `ZW-TRCMB25`).
- Seçenekli üründe her varyantın kodu zorunludur.
- **Neden:** Bayi ve satıcı stok dosyaları ürünleri bu kodla eşleştirir; aynı
  kod iki yerde olursa stok yanlış ürüne yazılır.
- Dosyadaki kod bu havuzda yoksa ve daha önce eşleştirilmemişse "tanınmayan
  kod" olur.

Kod: `packages/data/src/stock.ts` › `normalizeCode`,
`packages/data/src/catalog-rules.ts` (`productCodeError`, `optionsError`;
panel ve sunucu ortak). Veritabanında kod havuzu `sku_codes` tablosudur.

---

## 13. Linkler, yönlendirme ve arama motorları

**Kısaca:** Link addan üretilir; link değişince eski adres yenisine
yönlenir. Site yalnızca zenweld.com'da arama motorlarına açıktır.

**Link (slug) üretimi:**

- Link addan/başlıktan üretilir: Türkçe harfler sadeleşir (ğ→g, ı→i, ş→s,
  ö→o, ü→u, ç→c), küçük harf, harf ve rakam dışındaki her şey tek tireye
  döner, baştaki ve sondaki tire silinir.
  **Örnek:** "İmatech 2026 Fuarı" → `imatech-2026-fuari`.
- Şapkalı ve işaretli harfler de sadeleşir (â→a, î→i, û→u, é→e); Mac'ten
  kopyalanan, harfi ve işareti ayrı yazılmış metin de aynı sonucu verir.
  **Örnek:** "Hakkâri Kâğıt" → `hakkari-kagit`.
- Adda hiç Latin harf ya da rakam yoksa link üretilemez; kayıt yapılmaz.

**Adresler:**

| Sayfa | Adres |
|---|---|
| Ürün | `/urun/<ürün>` (seçenekle: `?secenek=<varyant>`) |
| Bölüm | `/<bölüm>` (ör. `/ekipmanlar`) |
| Grup | `/<bölüm>/<grup>` |
| Kategori | `/<bölüm>/<grup>/<kategori>` |
| Blog yazısı | `/blog/<yazı>` |
| Haber | `/haberler/<haber>` |
| Etkinlik | `/etkinlikler/<etkinlik>` |

**Benzersizlik:** Ürün linki ürünler arasında, kategori linki bütün sitede,
grup linki kendi bölümünde, blog/haber/etkinlik linki kendi türünde
benzersizdir.

**Eski link yönlendirmesi:**

- Linki değişen kaydın eski adresi yeni adrese yönlenir; paylaşılmış
  bağlantılar ve Google'daki eski sonuç çalışmaya devam eder.
- Grubun linki değişince gruptaki bütün kategorilerin eski adresleri de
  yönlenir.
- Kategorinin linki ya da grubu değişince ürünleri kategoriye bağlı kalır;
  ürün adresleri değişmez.
- Bir ürünün seçeneğine dönüştürülmüş eski ürünün adresi o seçenekle açılır
  (`/urun/<eski ürün>` → `/urun/<ürün>?secenek=4-m`).
- Yeni link başka bir kaydın eski linkiyse eski yönlendirme kalkar; link yeni
  kaydı açar.
- Ürün, blog, haber ve etkinlikte yalnızca **yayındaki** kayda yönlendirilir.
- **Veritabanı modunda** sunucu eski adresi **301 (kalıcı)** ile bugünkü
  adrese gönderir; Google eski sonucu yeni adresle değiştirir. Eski adres
  her zaman kaydın bugünkü adresine gider (zincir olmaz); eski adresteki
  diğer parametreler (ör. `?utm_source=…`) korunur. Panelde link değişince
  yönlendirme hemen başlar (KARARLAR K-120).
- **Demo modunda** paneldeki link değişikliği yalnızca tarayıcıda olduğu
  için yönlendirmeyi tarayıcı yapar (sunucu eski adresi bilmez).

**Google'a giden ürün bilgisi (yapısal veri; KARARLAR K-123):**

- **Kargo:** Türkiye'ye gönderim; ücret, ürünün KDV dahil fiyatı ücretsiz
  kargo sınırına eşit ya da büyükse 0, değilse Mağaza Ayarları'ndaki kargo
  ücreti (sepetteki kuralın tek ürünlük hali, [4](#4-sepet-ve-kargo)).
  - **Örnek:** Sınır 5.000 ₺, kargo 250 ₺: 4.800 ₺'lik ürün → 250 ₺;
    5.000 ₺'lik ürün → 0.
- **İade:** Türkiye, teslimden itibaren 14 gün, kargoyla
  ([7](#7-sipariş-durumları)).
- **Yıldız:** Ürünün onaylı yorumları varsa ortalama puan (bir ondalığa
  yuvarlanmış, sitede görünenle aynı) ve yorum sayısı; yorum yoksa
  gönderilmez. Yalnızca veritabanı modunda.
- **Açıklama:** kısa açıklama, öne çıkan özellikler ve uzun açıklama
  sırayla; HTML ve biçim işaretleri (`##`, `**`, `- `) temizlenir; en çok
  5.000 karakter.
- **Seçenekli ürün:** ürün grubu; her seçenek "<Ürün adı> — <seçenek>"
  adı, kendi kodu, fiyatı (fiyat farkıyla, kampanyalı, KDV dahil), stoğu
  ve `/urun/<link>?secenek=<seçenek>` linkiyle.
  - **Örnek:** 1.000 ₺ + KDV ürün, su soğutmalı seçeneğin farkı +500 ₺ →
    hava 1.200 ₺, su 1.800 ₺.
- Teslim süresi ve iade kargo ücreti sahibinden öğrenilince eklenecek
  ([YAPILACAKLAR.md](YAPILACAKLAR.md) › SEO, C5); barkod (GTIN) varsa
  eklenecek (C6).

**Eski sitenin (zenweld.com) adresleri** (KARARLAR K-121):

- Eski sitenin 85 adresinden 80'i yeni sitedeki karşılığına **301** ile
  gider; 5'i yeni sitede aynı adreste. İki modda da aynıdır.
- Eski sitede olup yeni sitede olmayan ürünün adresi kategorisine gider.
- Eski sitede ayrı sayfa olan hal (ör. "Su Soğutmalı - Arabalı") aynı
  ürünün seçeneğine gider (`/urun/<ürün>?secenek=su_4-m`).
- Eski adresteki diğer parametreler (ör. `?utm_source=…`) korunur.
- Liste: `docs/seo/yonlendirme-listesi.csv`; ayrıntı
  [SEO.md](SEO.md) › 15.

**Sayfa başlığı ve açıklaması:**

| Sayfa | Başlık boşsa | Açıklama boşsa |
|---|---|---|
| Ürün | "<Ürün adı> \| ZENWELD" (kategori eklenmez; ad model ve türü içerir, KARARLAR K-71) | Kısa açıklama |
| Kategori | "<Kategori> \| ZENWELD" | Kısa açıklama |
| Grup | "<Grup> \| ZENWELD" | Grubun kısa açıklaması (boşsa kategori adlarından) |
| Blog yazısı | "<Başlık> \| ZENWELD" | Özet |
| Haber | "<Başlık> \| ZENWELD" | Özet |
| Etkinlik | "<Etkinlik> \| ZENWELD" | Kısa açıklama |
| Sabit sayfalar | Sayfa SEO ekranındaki varsayılan | Varsayılan |

- Panelde başlık yazılırsa **olduğu gibi** kullanılır ("| ZENWELD"
  eklenmez).
- Önerilen uzunluk: başlık 60, açıklama 160 karakter (aşınca uyarı, engel
  yok).
- Anahtar kelimeler site içi aramada ve `keywords` etiketinde kullanılır.
- Arama motorlarına giden ürün bilgisinde (yapısal veri ve `product:brand`)
  marka, ürünün **Marka** alanıdır; boşsa Zenweld (KARARLAR K-08).

**Arama motorlarına açıklık:**

- Site yalnızca **zenweld.com** ve **www.zenweld.com** adresinde yayındayken
  arama motorlarına açıktır. Başka her adreste (demo adresi, önizleme
  sürümleri, yerel bilgisayar) her sayfa "noindex" alır ve site haritası
  bildirilmez.
- Gerçek alan adı farklıysa `apps/zenweld-web/src/lib/seo.ts` ›
  `INDEXABLE_HOSTS` listesine eklenmeli.
- Yönetim paneli, Giriş, Üye Ol, Şifremi Unuttum, Çıkış, Sepet, Ödeme,
  Arama, Hesabım ve yasal metinler (taslak oldukları için) her zaman aramaya
  kapalıdır ve site haritasına girmez.
- `robots.txt` yalnızca `/api/` adreslerini kapatır; kapalı sayfalar bilerek
  engellenmez, çünkü Google sayfayı okuyamazsa "noindex" etiketini de göremez
  ([KARARLAR.md](KARARLAR.md)).
- Site haritasında aramaya açık sabit sayfalar, bölüm/grup/kategori
  sayfaları, yayındaki ürünler (seçeneksiz tek adres), blog, haber ve
  etkinlikler yer alır.

Kod: `packages/utils/src/format.ts` › `slugify`,
`apps/zenweld-web/src/lib/seo.ts`, `apps/zenweld-web/src/lib/page-meta.ts`,
`packages/store/src/repo/shared.ts` › `withPreviousSlugs`; sunucuda 301:
`apps/zenweld-web/src/proxy.ts`, `apps/zenweld-web/src/lib/server/moved.ts`
(`packages/db/src/read.ts` › `readMovedPaths`); eski site:
`apps/zenweld-web/next.config.mjs` › `redirects`,
`apps/zenweld-web/eski-site-yonlendirmeleri.json` (test:
`tests/unit/eski-site-yonlendirmeleri.test.ts`).

---

## 14. Yayında olma

**Kısaca:** Yayında olmayan kayıt sitede görünmez (adresi 404 verir) ama
silinmez. Zamanlanmış yayın yoktur.

- Panelde "yayında değil" yapılan ürün, blog yazısı, haber, etkinlik, belge,
  bayi, online satıcı ve satış temsilcisi sitede görünmez; adresi açılırsa
  404 çıkar. Kayıt silinmez.
- Yayından kalkan ürün; listelerde, aramada, sepette, favorilerde, teklif
  listesinde ve ana sayfa yorum şeridinde görünmez.
- Haber, blog ve etkinlikte yayın tarihi yalnızca sıralama ve gösterim
  içindir. "Yayında" işaretli kayıt **kaydedildiği anda** görünür;
  zamanlanmış yayın yoktur (karar, [KARARLAR.md](KARARLAR.md)).
- Etkinlik, bitiş tarihi bugün ya da sonraysa "Yaklaşan", değilse "Geçmiş"
  sayılır.

Kod: `packages/store/src/repo/products.ts` (`listProducts`; diğer kayıtlar
aynı klasördeki dosyalarda `active` ile süzülür), veritabanı modunda
`packages/db/src/read.ts`; etkinliğin tarihi
`apps/zenweld-web/src/components/events/event-dates.ts` › `eventWindow`.

---

## 15. Ürün yorumları

**Kısaca:** Yorumu herkes yazar; panelde onaylanmadan görünmez. Ortalama
puan yalnızca onaylı yorumlardan hesaplanır; ana sayfada en fazla 10 yorum.

- Yorumu herkes yazabilir; puan (1–5), ad ve yorum zorunludur.
- Yeni yorum **onay bekler**; panelde onaylanmadan sitede görünmez.
- Yorumlar ürüne bağlıdır; seçenekli üründe bütün seçenekler aynı yorumları
  gösterir.
- **Ortalama puan:** Onaylı yorumların ortalaması, bir ondalığa yuvarlanır.
- **Ana sayfa şeridi:** Panelde "Ana sayfada göster" denen, onaylı ve ürünü
  yayında olan yorumlar; en yeniden eskiye, **en fazla 10**. Sınır dolunca
  yenisi eklenemez. Yayından kaldırılan yorum şeritten de çıkar.
- Fotoğraflar otomatik küçültülür. Video en fazla 10 MB (demo modunda
  2 MB); dosyaların kuralları: [23](#23-yüklenen-dosyalar) › Yorum
  fotoğraf ve videoları.
- **Not (iki modda da):** Giriş yapmış üyenin yorumu "Doğrulanmış alıcı"
  sayılır; üyenin o ürünü satın almasıyla eşleştirilmesi sonraya kaldı.
- **Veritabanı modunda** yorumu sunucu kaydeder; ürün yayında olmalı, puan
  1–5 tam sayı, ad ve yorum zorunlu. Fotoğraf ve videolar dosya deposuna
  yazılır, kayıtta adresleri kalır (en fazla 10 dosya, toplam 30 MB;
  [23](#23-yüklenen-dosyalar)).

- **Panelde (veritabanı modu):** Onay, yayından kaldırma, ana sayfa ve silme
  sunucuda yapılır; sitedeki yorumlar hemen yenilenir. Ana sayfa sınırı
  sunucuda da denetlenir ([22](#22-panelde-kayıt-düzenleme)).

Kod: `packages/store/src/repo/reviews.ts`, sınır `packages/data/src/forms.ts`
(`FEATURED_REVIEW_LIMIT`); sunucu: `packages/db/src/forms.ts` (`createReview`),
panel `packages/db/src/admin-requests.ts`.

---

## 16. Üyelik ve oturum

**Kısaca:** E-posta benzersiz, şifre en az 8 karakter, yeni üye hemen aktif.
Girişte tek hata mesajı; veritabanı modunda bir hesaba aynı adresten 15
dakikada 10 yanlış denemede o adresten 15 dakika giriş yok, bütün
adreslerden toplam 50 yanlışta hesap herkese 15 dakika kapalı. Site oturumu
30 gün, panel oturumu 8 saat.

- **Roller:** Bireysel, Kurumsal, Yönetici.
  - Bireysel ve kurumsal üye sitede aynı işlemleri yapar; kurumsal üyede
    kayıtta firma bilgisi istenir, ödemede fatura türü kurumsal gelir, Teklif
    Al'da firma ünvanı zorunludur.
  - Yönetici yalnızca panele girer; sitede giriş yapamaz (yanlış şifreyle
    aynı mesaj, yönetici e-postaları ele verilmez).
  - Bayiler sitenin üyesi değildir (karar, [KARARLAR.md](KARARLAR.md)).
- **Kayıt:** E-posta benzersizdir (büyük/küçük harf duyarsız), şifre en az 8
  karakter (KARARLAR K-94; var olan şifreler etkilenmez). Yeni üye **hemen
  aktiftir**; panelden onay gerekmez (karar).
  - Kayıtlı bir e-postayla kayıt denenince: "Bu e-postayla hesap açılamadı.
    Hesabınız varsa giriş yapın ya da şifrenizi sıfırlayın." Mesaj
    e-postanın kayıtlı olduğunu açıkça söylemez. Veritabanı modunda hesap
    aktif bir site üyesininse sahibine "Zenweld hesabınızla yeniden kayıt
    denendi" e-postası gider (aynı adrese 15 dakikada bir; K-184).
- **E-posta doğrulaması (veritabanı modu; K-184):** Yeni üye kayıttan hemen
  sonra giriş yapmış olur ve siteyi kullanır (sipariş, teklif, servis
  talebi). E-postasına doğrulama bağlantısı gider.
  - Bağlantı 24 saat geçerli ve tek kullanımlıktır; `/eposta-dogrula`
    sayfasında düğmeye basınca e-posta doğrulanır (oturum gerekmez).
    Bağlantı üyenin bugünkü e-postasına gitmemişse doğrulamaz.
  - Doğrulanana kadar kapalı: Hesabım › Garantilerim (garantiler üyenin
    e-postasıyla eşleşir), garanti faturasının indirilmesi ve kişiye özel
    kupon ("Bu kişiye özel kuponu kullanmak için e-posta adresinizi
    doğrulayın…"; [21](#21-kuponlar)).
  - Hesabım'ın üstünde uyarı ve **Bağlantıyı Yeniden Gönder**: 15 dakikada
    bir; yeni bağlantı eskisini geçersiz kılar. Erken istenirse "Yeni
    bağlantı 15 dakikada bir istenebilir…".
  - Şifre sıfırlama bağlantısıyla yeni şifre belirleyen üye de doğrulanmış
    sayılır (bağlantı e-postasına gitti).
  - K-184'ten önce açılmış hesaplar ve örnek veri hesapları doğrulanmış
    sayılır; yönetici hesaplarında doğrulama gerekmez.
  - **Örnek:** 09:00'da kaydolan üyenin bağlantısı ertesi gün 09:00'a kadar
    geçerli; 09:10'da yeniden istenirse verilmez, 09:15'te verilir ve
    09:00'daki bağlantı geçersiz olur.
  - Demo modunda doğrulama yoktur; herkes doğrulanmış sayılır.
- **Giriş (K-94):** Hesap yoksa, bu bölüme ait değilse ya da şifre yanlışsa
  tek mesaj: "E-posta ya da şifre hatalı."
- **Yanlış şifre sınırı (veritabanı modu; K-183):**
  - **Hesap + adres:** Bir hesaba aynı adresten (IP) 15 dakikada 10 yanlış
    şifre girilirse o adresten o hesaba 15 dakika giriş yapılamaz (doğru
    şifreyle de): "Çok fazla deneme yapıldı. 15 dakika sonra tekrar
    deneyin." Başka adresten giriş sürer. Pencere ilk yanlış denemeyle
    başlar; o adresten doğru girişte o adresin sayacı silinir.
  - **Hesap başına üst sınır:** Bir hesaba bütün adreslerden toplam 15
    dakikada 50 yanlış şifre girilirse hesap herkese (sahibine de) 15
    dakika kapanır; mesaj aynı. Arada yapılan doğru giriş bu toplamı
    silmez.
  - Sayaç girilen e-postaya göredir (boşluksuz, küçük harf): hesap yoksa ya
    da bu bölümün hesabı değilse de aynı sayılır; yanıt ve kilit hesabın
    olup olmadığını ele vermez. Site, panel ve teknik servis panelinin
    sayaçları ayrıdır: sitede yönetici e-postasıyla yapılan denemeler panel
    girişini kilitlemez.
  - Adres bilinmiyorsa (sunucu ayarı eksik) bilinmeyen adresler tek
    sayaçta toplanır: hesap başına 10 yanlışta kilit.
  - Şifre değişince (değiştirme, sıfırlama, `npm run yonetici:olustur`)
    hesabın bütün sayaçları ve kilidi silinir.
  - **Şifre değiştirme ve hesap silme:** Hesabım'da istenen mevcut şifrenin
    yanlış denemeleri de aynı sayaçlarda sayılır; 10. yanlışta o adresten
    15 dakika kilit, giriş de kapanır (kod incelemesi 2.4). Teknik servis
    panelinde şifre değiştirmede de aynı kural.
  - **Örnek:** Aynı adresten 09:00–09:09 arası 9 yanlış, 09:10'da 10. yanlış
    → o adresten 09:25'e kadar giriş yok; başka adresten girilir. 09:00–09:08
    arası 9 yanlış, 09:15'te yanlış → sayaç baştan (1).
  - **Örnek (üst sınır):** 09:00–09:05 arası 50 farklı adresten birer
    yanlış → hesaba 09:20'ye kadar hiçbir adresten giriş yok.
  - **Panelde adres sınırı:** Aynı adresten (IP) 15 dakikada 10 başarısız
    panel girişinden sonra o adresten panele 15 dakika giriş denenemez
    (farklı e-postalarla da, doğru şifreyle de); aynı mesaj. Pencere aynı
    şekilde ilk başarısız denemeyle başlar; o adresten başarılı giriş
    sayacı sıfırlar. Adres bilinmiyorsa (sunucu ayarı eksik) adres
    sayılmaz, hesap sınırı sürer.
- **Oturumlar:** Site ve panelin oturumu ayrıdır; birinden çıkmak diğerini
  etkilemez. Veritabanı modunda site oturumu 30 gün sürer ve kullanıldıkça
  uzar (K-94). Teknik servis panelinin hesapları ve oturumu bunlardan
  ayrıdır: [28](#28-teknik-servis-hesapları).
- **Askıya alma:** Askıdaki üye giriş yapamaz ("Hesabınız askıya alınmış.
  Lütfen bizimle iletişime geçin."); açık oturumu hemen kapanır.
- **Son yönetici:** Son aktif yöneticinin rolü düşürülemez, askıya alınamaz
  ve silinemez. Yönetici kendi rolünü değiştiremez ve kendini askıya alamaz.
  Panelde yönetici hesabı silinmez (önce rolü değişir). Veritabanı modunda
  bu kurallar sunucuda denetlenir; iki yönetici aynı anda birbirini askıya
  almaya çalışırsa ikincisi kaydedilmez ("Son aktif yöneticinin rolü
  değiştirilemez, askıya alınamaz.").
- **Şifre değiştirme (Hesabım › Profil):** Mevcut şifre doğru olmalı; yeni
  şifre en az 8 karakter ve tekrarıyla aynı olmalı. Oturum açık kalır;
  veritabanı modunda üyenin diğer oturumları kapanır.
- **Şifre sıfırlama (veritabanı modu, KARARLAR K-95):** "Şifremi unuttum"da
  hesap olsa da olmasa da aynı mesaj. Hesap aktif bir bireysel ya da
  kurumsal üyeyse e-postasına tek kullanımlık bağlantı gider; bağlantı 1 saat
  geçerlidir. Aynı hesap için 15 dakikada en fazla bir bağlantı; yeni bağlantı
  eskisini geçersiz kılar. Yeni şifre en az 8 karakter; değişince üyenin
  bütün oturumları kapanır, yanlış şifre sayaçları ve kilit (her adreste)
  silinir.
  Yöneticinin şifresi `npm run yonetici:olustur` ile değişir.
  - **Örnek:** 09:00'da istenen bağlantı 10:00'a kadar geçerli; 09:10'daki
    ikinci istek bağlantı üretmez, 09:15'teki üretir ve 09:00'daki
    bağlantıyı geçersiz kılar.
- **Üye silinince:** Kayıtlı adresleri (veritabanı modunda favorileri de)
  silinir; siparişleri, teklifleri,
  servis talepleri, iade talepleri, garanti kayıtları ve yorumları kalır.
  - Yönetici panelden siler ya da üye kendi hesabını Hesabım › Profil ›
    **Hesabımı Sil**'den siler (şifresiyle onaylar); sonuç aynıdır.
  - Kendi hesabını silen üyenin oturumu kapanır. Aynı e-postayla yeniden üye
    olunabilir.
- **Sipariş:** Yalnızca üye verebilir. Teklif, servis talebi, garanti kaydı
  ve yorum için üyelik gerekmez.
- **Hesabım'a giden bilgi:** Panelde yazılan iç bilgiler üyeye gitmez:
  teklifin iç notu ve atanan temsilcisi, siparişin ve iade talebinin iç
  notu, siparişin çekildiği POS ve komisyon oranı, servis talebinin iç notu, atama ayrıntısı ve servislerin notları
  (servis noktası yalnızca servis üstlendikten sonra; K-134), mesajın iç notu
  (K-130). Veritabanı modunda sunucu bunları yanıta hiç koymaz; demo
  modunda Hesabım sayfaları da aynı şekli okur. Sipariş geçmişindeki durum
  notları (ör. "Ödeme süresi doldu") üyeye görünür.
- **Adres:** Üyenin ilk adresi varsayılandır; varsayılan silinince kalan ilk
  eklenen adres varsayılan olur. Bir adres yalnızca sahibince değiştirilir ya
  da silinir.
  - Zorunlu alanlar: başlık, ad soyad, telefon, il, ilçe, açık adres.
  - Üye başına en fazla **20 adres** (K-96): "En fazla 20 adres
    kaydedebilirsiniz." Ödemede "adreslerime kaydet" işaretliyken sınır
    doluysa adres kaydedilmez; sipariş yine tamamlanır.
- **Favoriler** (K-96):
  - Giriş yapmamış ziyaretçinin favorileri tarayıcıdadır.
  - Veritabanı modunda giriş yapmış üyenin favorileri hesabındadır. Girişte
    tarayıcıdaki favoriler hesaba eklenir (zaten olanlar ve artık olmayan
    ürünler atlanır) ve tarayıcıdan silinir. Çıkışta favoriler hesapta
    kalır; kalpler boş görünür.
  - Üye başına en fazla **500 favori**: "En fazla 500 favori
    ekleyebilirsiniz." Girişteki eklemede yalnızca sığan kadarı eklenir.
  - Silinen ürün favorilerden de çıkar; yayından kalkan ürün görünmez.
  - **Örnek:** Hesabında 499 favori olan üye, tarayıcıda 3 favoriyle giriş
    yapar: 1'i hesaba eklenir, 2'si eklenmez; tarayıcıdaki liste boşalır.
- **Nerede çalışır:** Veritabanı modunda sitenin üyeliği sunucudadır: şifre güçlü özetle (argon2id) saklanır, oturum sunucuda tutulur.
  Panelin girişi de sunucudadır: panel oturumu girişten 8 saat
  sonra biter, uzamaz (K-94); geçerli yönetici oturumu olmadan panel
  sayfaları gönderilmez.
- **Demo notu:** Demo modunda şifreler tarayıcıda basit bir özetle
  karşılaştırılır; deneme sınırı yoktur.

Kod: `packages/auth/src/auth-context.tsx`, `packages/store/src/repo/users.ts`,
`apps/zenweld-web/src/lib/addresses.ts`, `apps/zenweld-web/src/lib/favourites.tsx`;
sunucu: `packages/auth/src/rules.ts`, `packages/auth/src/server/` (adres ve
favoriler: `account-data.ts`).

---

## 17. Kayıt numaraları

**Kısaca:** Numara önek + yıl + sıradır (SIP-, TKL-, SRV-, IAD-); her yıl
1'den başlar ve hiçbir numara tekrar verilmez.

| Kayıt | Biçim | Örnek |
|---|---|---|
| Sipariş | `SIP-<yıl>-<5 hane>` | SIP-2026-00003 |
| Teklif | `TKL-<yıl>-<4 hane>` | TKL-2026-0004 |
| Servis talebi | `SRV-<yıl>-<4 hane>` | SRV-2026-0034 |
| İade talebi | `IAD-<yıl>-<4 hane>` | IAD-2026-0001 |

- Numara, o yıl şimdiye kadar verilmiş en büyük numaranın bir fazlasıdır;
  her yıl 1'den başlar.
- Silinen kaydın numarası yeniden verilmez; **en son kayıt silinse de**
  numarası bir sonraki kayda verilmez ([KARARLAR.md](KARARLAR.md) K-64).
- Yıl, iki modda da Türkiye saatine göredir.
- Veritabanı modunda sipariş, iade talebi, teklif ve servis talebi
  numarasını sunucu verir: önek başına sayaç (`record_counters`) tek
  işlemde bir artar; aynı anda gelen iki kayıt aynı numarayı alamaz. Sayaç yoksa ya da tablodaki en
  büyük numaranın gerisindeyse (ör. örnek veriyle yüklenmiş siparişler) o
  numaradan devam eder.
  - **Örnek:** Tabloda SIP-2026-00133 varken sayaç boşsa yeni sipariş
    SIP-2026-00134 olur.

Kod: `packages/store/src/repo/shared.ts` › `nextCode` (sipariş, teklif,
servis talebi ve iade talebi aynı yeri kullanır); sunucu:
`packages/db/src/codes.ts` › `nextRecordCode` (veritabanı modunda dördü de
sunucuda).

---

## 18. E-postalar

**Kısaca:** Formlar Zenweld'e e-posta gönderir; panelden de e-posta yazılır
ve yanıtlanır. Her e-posta türünün gönderici ve alıcı adresleri panelde
yazılır (varsayılan info@zenweld.com). E-postalar metniyle saklanır;
sitenin e-postalarına gelen yanıtlar posta kutusundan panele alınır
(KARARLAR K-116). Bugün e-posta servisi kurulu olmadığı için hiçbir e-posta
gitmez.

Servisin ve posta kutusunun kurulumu: [SUNUCU.md](SUNUCU.md) › 9. Panel
ekranı: [ADMIN-KULLANIM.md](ADMIN-KULLANIM.md) › E-posta.

**E-posta türleri** (paneldeki sekmeler; `packages/data/src/email.ts` ›
`EMAIL_KINDS`): Sipariş, İade, Teklif, Servis, Garanti, Yorum, Üyelik,
İletişim, Ürün Sorusu, Bayilik (bu on türde site Zenweld'e bildirim
gönderir), Şifre Sıfırlama (müşteriye) ve Bülten (bugün e-posta yok).

**Adresler (K-116):**

- Her türün bir **gönderici** adresi ve (Zenweld'e giden türlerde)
  **alıcıları** vardır. Yazılmazsa varsayılan kullanılır: gönderici
  sunucudaki `SUPPORT_FROM`, yoksa `SUPPORT_EMAIL`, yoksa
  `info@zenweld.com`; alıcı `SUPPORT_EMAIL`, yoksa `info@zenweld.com`.
- Gönderici tek adrestir. Alıcılar en fazla 10 adres; virgül, noktalı
  virgül, boşluk ya da satır sonuyla ayrılır; küçük harfe çevrilir, aynı
  adres bir kez alınır. Yalnızca müşteriye giden türlerde (Şifre Sıfırlama,
  Bülten) alıcı yazılmaz.
  - **Örnek:** Teklif'in alıcıları "satis@zenweld.com, bolge@zenweld.com"
    yazılırsa yeni teklif e-postası iki adrese gider; Servis'in göndericisi
    "servis@zenweld.com" yazılırsa servis e-postaları ve Servis'ten
    panelden yazılan e-postalar bu adresten gider; boş bırakılan tür
    info@zenweld.com'u kullanır.
- Değişiklik bir sonraki e-postada geçerlidir (veritabanı modu). Adresler
  okunamazsa (veritabanı hatası) varsayılanlar kullanılır.
- Demo modunda adresler tarayıcıda saklanır; e-postayı sunucu gönderdiği
  için e-postalar varsayılan adreslerle gider.
- Gönderici adresin alan adı (zenweld.com) e-posta servisinde doğrulanmış
  olmalıdır; değilse e-posta gönderilemez.

**Panelden yazılan e-posta (K-116):**

- Alıcı (en fazla 10 adres), konu (en fazla 200 karakter, tek satır) ve
  metin (en fazla 20.000 karakter) zorunludur. Düz metin olarak gider;
  gönderen türün göndericisidir.
- **Yanıt:** alıcı gelen e-postada gönderen, sitenin bildiriminde formu
  dolduran kişidir; konu "Re: <konu>" olur (zaten "Re:", "YNT:" ya da
  "Yanıt:" ile başlıyorsa aynı kalır); metnin altına önceki e-posta "> " ile
  alıntılanır. Yanıt aynı kayda ve yanıtlanan e-postaya bağlanır.
- Kayıt ekranından (servis talebi, mesaj) yazılan e-posta o kayda bağlanır.
- E-posta servise verildikten sonra kaydı yazılamazsa (veritabanı hatası)
  yanıt yine e-postanın sonucudur, yanında "Kaydı tamamlanamadı" uyarısı
  çıkar: gitmiş e-posta "hata" sanılıp ikinci kez gönderilmesin
  (veritabanı modu).
- Demo modunda e-posta gönderilmez; "Gönderilmedi" olarak kaydedilir.

**Mesajın yanıtı (K-130):**

- Mesaja (iletişim formu, ürün sorusu) bağlı e-posta panelden yazılınca
  (Mesajlar'daki "E-posta gönder" ya da E-posta'da "Yanıtla") mesajın
  durumu **Yanıtlandı** olur. E-posta "Gönderildi" ya da "Gönderilmedi"
  (demo modu, e-posta servisi ayarlı değil) kaydedildiyse olur;
  "Gönderilemedi"de durum değişmez. Zaten "Yanıtlandı" olan mesaj yeniden
  kaydedilmez.
- **Hesabım › Mesajlarım:** üye, kendi hesabına bağlı mesajları (giriş
  yapmışken gönderdikleri) görür. Mesajın yanıtları: o mesaja bağlı,
  panelden yazılmış (yazanı belli), müşteriye giden ve "Gönderilemedi"
  olmayan e-postalar; eskiden yeniye (gönderildiği saate göre). Zenweld'e giden bildirim ve gelen
  e-posta yanıt sayılmaz.
- Üyeye giden bilgide iç not, iletişim bilgileri (ad, e-posta, telefon),
  sayfa adresi, ürün kodu ve yanıtı yazan yöneticinin adı yoktur. Durum
  "Yeni" ya da "Okundu" ise üyeye "Yanıt bekleniyor" yazar.
- **Örnek:** Üye ürün sayfasından soru sordu → panelde "Yeni"; üyede "Yanıt
  bekleniyor". Yönetici Mesajlar'dan e-posta yazdı → panelde "Yanıtlandı";
  üyede "Yanıtlandı" ve yanıtın metni. E-posta servisi hata verseydi
  (Gönderilemedi) iki tarafta da durum değişmezdi.

**Gelen e-posta (veritabanı modu, K-116):** Site posta kutusunu okur ve
yalnızca şunları panele alır; gerisi posta kutusunda kalır:

1. Sitenin gönderdiği bir e-postaya yanıt (yanıt başlığı o e-postayı
   gösteriyor): o e-postanın türüne ve kaydına bağlanır.
2. Sitenin son 180 günde e-posta gönderdiği kişiden aynı konuyla gelen
   e-posta ("Re:", "YNT:", "Fwd:", "İlt:" gibi ekler, boşluklar ve büyük
   küçük harf farkı sayılmaz).
3. Konusunda, yoksa metninde var olan bir kaydın numarası (SIP-, IAD-,
   TKL-, SRV-) geçen e-posta: o kaydın türüne ve kaydına bağlanır.
   - **Örnek:** Konusu "Talebim srv-2026-0012" olan e-posta SRV-2026-0012
     talebinin yazışmalarına, Servis sekmesine girer. Var olmayan numara
     ("SRV-2026-9999") e-postayı panele almaz.
   - Numaralar sıralı ve tahmin edilebilir: gönderen kayıttaki e-posta
     değilse e-posta yine alınır ama işaretlenir; panelde "Gönderen farklı"
     ve "Gönderen kayıttaki adres değil" uyarısı çıkar. **Örnek:**
     taklit@ornek.com'dan gelen "SIP-… teslimat adresini değiştirin"
     e-postası siparişin yazışmalarına uyarıyla girer; yönetici değişikliği
     kayıttaki e-posta ya da telefonla doğrular. (1. ve 2. yolla eşleşen
     yanıtta gönderen zaten doğrulanmıştır: yanıt başlığı ya da sitenin o
     adrese yazdığı e-posta.)

Sitenin kendi adreslerinden gelen e-posta (ör. info@'ya giden bildirimin
kopyası) ve daha önce alınmış e-posta (aynı Message-ID) alınmaz. Ekler
kaydedilmez; adları görünür, dosyalar posta kutusunda kalır.

**Genel kurallar:**

- Konu satırı ve alan adları sunucuda belirlenir; formdan yalnızca tanımlı
  alanlar kabul edilir. Her alan en fazla 5.000 karakterdir (fazlası
  kesilir); bayilik başvurusunda ve ürün sorusunda alanların kendi
  sınırı vardır (aşağıda). Konu en fazla 200 karakter ve tek satırdır:
  satır sonu, sekme ve art arda boşluklar tek boşluğa iner (sitenin
  gönderdiği her e-postada ve panelden yazılanda; `packages/data/src/email.ts`
  › `emailSubject`). **Örnek:** firma adı "Demo\nHırdavat" yazılan
  başvurunun konusu "Bayilik başvurusu — Demo Hırdavat" olur.
- **Bayilik başvurusu ve ürün sorusu** (iki mod; `packages/data/src/forms.ts`
  › `dealerApplicationProblem`, `supportQuestionProblem`): tarayıcı ve
  sunucu aynı kuralı denetler; sunucu eksik ya da hatalı gönderimi 400
  ile reddeder.
  - Bayilik: firma unvanı, şehir, yetkili kişi, telefon ve geçerli e-posta
    zorunlu. Alan sınırları (fazlası kesilir): firma, faaliyet alanı ve
    yetkili 200; vergi dairesi / no 100; şehir 80; markalar 300; e-posta
    200; telefon 40; not 4.000 karakter.
  - Ürün sorusu: soru, e-posta ya da telefondan biri zorunlu; e-posta
    yazıldıysa geçerli olmalı. Sınırlar: soru 4.000; ad, ürün adı ve
    e-posta 200; ürün kodu 60; telefon 40; sayfa adresi 500 karakter.
  - Geçerli e-posta: "ad@alan.uzantı" biçimi (boşluksuz, @ ve noktalı alan
    adı). Tarayıcının kabul ettiği "ad@alan" kabul edilmez. Sitenin, panelin,
    sunucunun ve üyeliğin bütün e-posta alanları aynı kuralı kullanır
    (`packages/data` › `email-address.ts` › `isValidEmail`).
  - E-postadaki **Üye mi** veritabanı modunda oturumdan bulunur
    (tarayıcının bildirdiği kullanılmaz); demo modunda sunucuda oturum
    olmadığından tarayıcının bildirdiği yazılır.
  - **Örnek:** Şehri boş bayilik başvurusu formda "Lütfen zorunlu alanları
    doldurun." uyarısı verir; doğrudan sunucuya gönderilirse 400 döner.
    Giriş yapmamış biri ürün sorusunda "üyeyim" diye gönderse de e-postada
    "Üye mi: Hayır" yazar (veritabanı modu).
- E-postada **Yanıtla** denince yanıt formu dolduran kişiye gider (yorum
  e-postası hariç).
- Her formda botlar için görünmez bir tuzak alanı vardır; onu dolduran
  gönderim e-posta olarak gelmez ama bota başarılı gibi yanıt verilir.
- **Kaydı panelde olan formlar** (sipariş, teklif, servis, garanti, yorum,
  üyelik, iade talebi) e-postanın sonucunu beklemez; e-posta gitmese de
  kayıt yapılır.
- **Yalnızca e-postayla giden formlar** (iletişim, bayilik başvurusu, ürün
  destek sorusu) e-posta gidemezse ziyaretçiye hata
  gösterir; ziyaretçi tekrar deneyebilir. Veritabanı modunda bu formlar da
  kendi tablolarına kaydedilir (KARARLAR K-81); kayıt yapıldıysa
  e-posta gitmese de form ulaşmış sayılır ve hata gösterilmez. Demo
  modunda form ulaşınca kayıt tarayıcıya da yazılır ve aynı tarayıcıda
  panelde (Mesajlar, Bayilik Başvuruları) görünür (KARARLAR
  K-109); bot tuzağına takılan gönderim kaydedilmez.
- **Bayilik başvurusunun kaydı** (iki modda aynı kural,
  `packages/data/src/forms.ts` › `dealerApplicationFields`): boş alan
  kaydedilmez; "Sektördeki yıl" yalnızca 0-2, 3-5, 6-10, 10+ seçeneklerinden
  biriyse alınır; Showroom ve Servis "evet" / "hayır" ise evet / hayır,
  seçilmediyse boş kalır. Bildirim e-postasında bu iki alan paneldeki gibi
  "Evet" / "Hayır" yazar (seçilmediyse boş).
- **Veritabanı modunda** teklif, servis talebi, garanti kaydı, yorum,
  sipariş ve iade talebinin kaydını ve bildirimini sunucu yapar; bildirim kayıttan sonra gider.
- **Yazışmalar** (veritabanı modu, K-81, K-116): gönderilen ya da
  gönderilemeyen her e-posta metniyle `email_log`'a yazılır: türü, formun
  sayfası, bağlı kayıt, gönderen, alıcı, konu, düz metin ve sonucu
  (Gönderildi / Gönderilemedi / Gönderilmedi; gelen e-postada Geldi).
  E-posta servisi tanımlı değilse ya da bot tuzağına takıldıysa
  "Gönderilmedi" yazılır. Müşteriye giden şifre sıfırlama e-postası da
  metniyle yazılır; sıfırlama bağlantısının yerine "(sıfırlama bağlantısı;
  güvenlik için saklanmaz)" yazar (kaydı gören kimse şifreyi
  değiştiremesin). Yazışmalar panelden silinmez.
- Sipariş e-postasına T.C. kimlik no ve kart bilgisi yazılmaz.
- Bülten kaydı hiçbir yere gitmez. "Şifremi Unuttum" e-postası veritabanı
  modunda gider (K-95).

**Formlar:**

| Form | Konu | Alanlar | Panelde kaydı |
|---|---|---|---|
| İletişim | "İletişim formu — <konu ya da ad>" | Ad Soyad, E-posta, Telefon, Konu; Mesaj | Mesajlar (demo modunda tarayıcıda; veritabanı modunda `support_messages`) |
| Teklif Al | "Yeni teklif talebi — <no> — <firma ya da yetkili>" | Teklif no, Firma, Yetkili, E-posta, Telefon, Vergi no, Şehir, Ürünler ("adet × ad (seçenek) · kod"), Ödeme tercihi; Not | Teklifler |
| Servis Talebi | "Yeni servis talebi — <no> — <makine>" | Talep no, Makine, Seri no, Talep konusu, Firma / Ad Soyad, Yetkili, E-posta, Telefon, Yetkili GSM, Adres, İlçe, Şehir; Şikayet / açıklama | Servis Kayıtları |
| Garanti Kaydı | "Yeni garanti kaydı — <model> (<seri no>)" | Model, Seri no, Ad Soyad, E-posta, Telefon, Şehir, Posta kodu, Adres, Satıcı VKN, Dayanak (doğrudan satış ya da müşterinin faturası), Fatura (no ve tarih), Garanti (başlangıç – bitiş), 12 ay uzatma. Fatura dosyası eklenmez, panelde açılır | Garantiler |
| Ürün yorumu | "Yeni ürün yorumu — <ürün>" | Ürün, Yazan, Puan, Başlık, Fotoğraf / video; Yorum | Yorumlar (onay bekler) |
| Üye Ol | "Yeni üye — <ad> (<tür>)" | Ad Soyad, E-posta, Telefon, Şehir, Üyelik, Firma, Bülten izni | Üyeler |
| Sipariş | "Yeni sipariş — <no> — <toplam>" | Sipariş no, Müşteri, E-posta, Telefon, Ürünler (adet × ad (seçenek) — tutar), Kupon (varsa: kod (−indirim)), Toplam, Ödeme, Teslimat adresi, Fatura (kurumsalda firma, vergi dairesi, VKN; bireyselde ad); Müşteri notu | Siparişler |
| İade talebi | "Yeni iade talebi — <talep no> — <sipariş no>" | Talep no, Sipariş no, Müşteri, E-posta, Telefon, Ürünler (adet × ad (seçenek) — kod), Neden; Açıklama | İade Talepleri |
| Bayilik Başvurusu | "Bayilik başvurusu — <firma>" | Firma unvanı, Vergi dairesi / no, Şehir, Faaliyet alanı, Sektördeki yıl, Çalıştığı markalar, Showroom var mı, Servis kabiliyeti, Yetkili kişi, E-posta, Telefon, Not. Zorunlu alanlar yukarıda | Bayilik Başvuruları (demo modunda tarayıcıda; veritabanı modunda `dealer_applications`) |
| Ürün destek sorusu | "Ürün destek talebi — <ürün> (<kod>)" | Ürün, Ürün kodu, Ürün sayfası (yalnızca sitenin kendi yolu kaydedilir, e-postada sitenin adresiyle yazılır; başka site adresi alınmaz, `sitePath`), Ad Soyad, E-posta, Telefon, Üye mi; Soru. Zorunlu alanlar yukarıda | Mesajlar (demo modunda tarayıcıda; veritabanı modunda `support_messages`) |

(";" sonrası, e-postada tablonun altında uzun metin olarak gösterilen alan.)

Kod: `apps/zenweld-web/src/app/api/bildirim/route.ts`,
`apps/zenweld-web/src/app/api/bayilik/route.ts`,
`apps/zenweld-web/src/app/api/destek/route.ts`,
`apps/zenweld-web/src/app/api/formlar/[tur]/route.ts`,
`apps/zenweld-web/src/lib/notify.ts`, `apps/zenweld-web/src/lib/server/mail.ts`,
`apps/zenweld-web/src/lib/server/notify.ts` (şablonlar),
`apps/zenweld-web/src/lib/form-text.ts`, `apps/zenweld-web/src/lib/order-text.ts`,
`packages/data/src/email.ts` (adres, e-posta ve eşleştirme kuralları),
`packages/db/src/emails.ts`, `packages/db/src/mailbox.ts`.

---

## 19. Kategori filtreleri

**Kısaca:** Aynı filtrede seçilen değerlerden biri yeter; farklı filtreler
birlikte uygulanır. Hiçbir ürüne eşlenmemiş filtre sonucu daraltmaz.

Alt kategori sayfasındaki filtreler (ör. MIG'de Model Serisi, Çalışma Modu,
Fiziki Yapı). Filtreler ve değerleri kategoriye özeldir; ürünün değerleri
üründe durur (KARARLAR K-76).

**Kurallar:**

- Aynı filtrede birden çok değer seçilirse **"ya o ya bu"**: ürün seçilen
  değerlerden en az birini taşıyorsa listede kalır.
- Farklı filtreler **birlikte** uygulanır: ürün her filtrenin seçimine
  uymalıdır.
- Bir ürün bir filtrede birden çok değer taşıyabilir; her değerin
  seçiminde listede çıkar.
- **Eşlenmemiş filtre:** Kategorinin ürünlerinden hiçbirinde değeri işaretli
  olmayan filtre seçilebilir ama **sonucu daraltmaz**; değerlerinin yanında
  sayı yazmaz. Bir ürüne değer işaretlenince filtre normal çalışır; o zaman
  değeri girilmemiş ürün o filtrenin seçiminde elenir.
- **Değeri olmayan filtre** (ör. bugün Şebeke Voltajı, Amper) sitede
  gösterilmez.
- **Sayı:** Bir değerin yanındaki sayı, o değer seçilirse listede kalacak
  ürün sayısıdır; diğer filtrelerdeki seçim hesaba katılır, filtrenin kendi
  seçimi katılmaz. Sayısı 0 olan seçili olmayan değer soluk görünür ve
  seçilemez.
- Sayılar ve sonuç yalnızca kategorinin yayındaki ürünleriyle hesaplanır.
- Seçenekli üründe değer ürüne bağlıdır, seçeneğe değil.
- **Kayıt:** Üründe yalnızca kendi kategorisinin filtrelerine ait değerler
  tutulur. Ürün başka kategoriye taşınınca eski kategorinin değerleri, bir
  filtre ya da değer kategoriden silinince ürünlerdeki karşılığı silinir.

**Örnek:** MIG'de Ultimate 250 MTC (Standart), Ultimate 405 MTS (Standart ve
Puls), Evomig 405 P (Puls). Model Serisi: Ultimate seçilince 2 ürün kalır; o
sırada Çalışma Modu'nda Standart (2) ve Puls (1) yazar. Puls da seçilince
yalnızca Ultimate 405 MTS kalır. Fiziki Yapı hiçbir ürüne eşlenmemişse
Kompakt seçilse de liste değişmez.

**Adres:**

- Seçim adrese yazılır: `?<filtre>=<değer>,<değer>` (ör.
  `?calisma-modu=puls&fiziki-yapi=kompakt,cantali`). Filtre ve değer
  kimlikleri ilk addan üretilir ve değişmez; ad düzeltilince adres bozulmaz.
- Adresteki bilinmeyen filtre ve değer yok sayılır.
- Arama motoruna sayfa filtresiz adresle bildirilir (standart adres).

Kod: `packages/data/src/filters.ts`; sayfada
`apps/zenweld-web/src/components/product/CategoryListing.tsx`.

---

## 20. Zenweld depo stoğu

**Kısaca:** Depo stoğu SAP'tan 15 dakikada bir okunur. Seçili seçeneğin SAP
kaleminde stok yoksa STOKTA YOK yazar ve ürün sepete eklenmez. Bozuk ya da
yarım okuma uygulanmaz.

Sahibinin kararı (KARARLAR K-82, K-84). Kod: `packages/data/src/warehouse.ts`;
sunucu: `packages/db/src/sap-stock.ts`,
`apps/zenweld-web/src/app/api/sap/stok/route.ts`.

**Kaynak:** Zenweld deposunun stoğu SAP'tan gelir. SAP ekibinin hazırladığı
"kullanılabilir stok" görünümü SAP kalem kodu başına miktar verir; sunucu
bunu 15 dakikada bir okuyup kendi veritabanına yazar (`warehouse_stock`).
Sayfa açılırken SAP'a gidilmez. Panelden değiştirilmez. Örnek veride ve
deneme veritabanında örnek depo stoğu vardır; `npm run db:yukle canli` depo
stoğunu yüklemez, canlıda stok yalnızca SAP okumasından gelir ve ilk
okumaya kadar ürünler STOKTA YOK görünür (KARARLAR K-122). SAP bağlanana
kadar okuma işi bir deneme dosyasını okur ([SUNUCU.md](SUNUCU.md) › 11 › SAP stok
okuma).

**SAP okuması** (`readSapStock`, `diffWarehouseStock`):

- Her okuma SAP'taki kullanılabilir stoğun **tam listesidir**: okumada
  olmayan kalem stoktan çıkar (o kalemin ürünü STOKTA YOK olur).
- Kalem kodu boşlukları atılıp büyük harfe çevrilir.
- Aynı kalem birden fazla satırda gelirse (ör. depo başına) miktarlar
  toplanır. Toplam eksiyse (siparişe ayrılan eldekini aşmış) 0 sayılır.
- Miktar ondalıklı olabilir (kg ile satılan kalemler); en fazla 3 basamak.
  SAP'tan gelen miktar sayıdır ya da veritabanının yazımıyla gelir: nokta
  her zaman ondalık ayıracıdır. Başka yazım okunamaz sayılır.
  - **Örnek:** `0.500` → 0,5 (500 değil); `1.250` → 1,25; `12,5` →
    "miktar okunamadı (12,5)".
  - Deneme dosyasında (SAP bağlanana kadar) miktar Türkçe yazılır: "12",
    "12,5", "1.250" (bin iki yüz elli); 0 ile başlayan "0.500" 0,5'tir
    (stok dosyasıyla aynı kural).
- Okuma bütün olarak kabul ya da reddedilir. Hiç satır gelmezse, bir
  satırın kodu boşsa ya da miktarı okunamıyorsa okuma geçersizdir ve
  **son iyi stok olduğu gibi kalır**; hata okuma kaydına yazılır. SAP'a
  ulaşılamazsa da aynısı olur.
  - **Örnek:** `;;5` satırı → "1. satırda kalem kodu boş."; `ZW1;;yok` →
    "ZW1: miktar okunamadı (yok)."
- **Yarım okuma koruması (KARARLAR K-93):** Önceki okumada en az 10 kalem
  stoktayken yeni okumada stoktaki kalem sayısı bunun yarısının altına
  düşerse okuma uygulanmaz, son stok kalır (`looksLikePartialSapRead`).
  Okuma doğruysa elle zorla uygulanır (`npm run sap:stok zorla`).
  - **Örnek:** Önceki okumada 47 kalem stokta; yeni okumada 20 kalem
    stokta → uygulanmaz ("Yarım okuma olabilir: … 47 …, bu okumada 20").
    Yeni okumada 24 kalem stokta → uygulanır.
  - Önceki okumada 10'dan az kalem stoktaysa (ilk okuma, deneme) koruma
    çalışmaz.
- Okumadan sonra yeni gelen, çıkan ya da miktarı değişen kalem varsa
  sayfalar o anda yenilenir; yoksa yenilenmez.

**Ürünün SAP kalemi:**

- Seçeneksiz ürün: ürün kodu SAP kodudur.
- Seçenekli ürün: seçeneğin kodundan torç uzunluğu (`-3M`) ve ara paket
  uzunluğu (`-AP5M`) ekleri atılınca SAP kodu kalır (KARARLAR K-72).
  - **Örnek:** `ZW30100000027-3M-AP5M` → `ZW30100000027`.
  - SAP'ta torç ve ara paket uzunluğuna göre ayrı stok kalemi yoktur
    (K-84). Yalnızca bu uzunlukları farklı olan seçenekler aynı SAP
    kalemini paylaşır ve aynı stoğu gösterir.
  - Kendi SAP kodu olan seçenek (ör. soğutma ya da güç) kendi stoğunu
    gösterir.
- Kodlar boşlukları atılıp büyük harfe çevrilerek eşleştirilir.
- SAP'ta karşılığı olmayan kod (ör. geçici kod, K-75) stokta sayılmaz.

**Stokta mı:**

- Seçili seçeneğin SAP kalemindeki **satılabilecek adet** en az 1 ise
  stoktadır. Satılabilecek adet, miktarın tam kısmıdır (site adetle satar;
  K-181): 2,5 → 2 adet; 0,5 → stokta sayılmaz.
- Ürün kartında ve panelde ürün, seçeneklerinden en az biri stoktaysa
  stokta sayılır. Toplam stok, ürünün SAP kalemlerinin toplamıdır (paylaşılan
  kalem bir kez sayılır).
- **Örnek:** Ultimate 405 MTS'nin hava soğutmalı kalemi 2, su soğutmalı
  kalemi 0 ise: kartta STOKTA YOK yazmaz, panelde "2 adet" ve "1/2 SAP
  kalemi stoksuz" yazar; ürün sayfasında Su Soğutmalı seçilince STOKTA YOK.

**Sepet ve sipariş:**

- Stokta olmayan ürün ya da seçenek sepete eklenmez.
- Arama motorlarına giden ürün bilgisinde (yapısal veri) stok durumu aynı
  kurala göre bildirilir: ürün stoktaysa "stokta", değilse "stokta yok".
  Kod: `apps/zenweld-web/src/lib/seo.ts` › `productJsonLd`.
- Sepete eklendikten sonra stoğu biten satırla ödemeye geçilmez ve sipariş
  verilmez; satır sepetten çıkarılınca ya da stok gelince devam edilir.
- **Adet stokla sınırlıdır (K-181):** sepetteki adet satılabilecek adedi
  aşamaz. Aynı SAP kalemini paylaşan seçenekler (yalnızca torç uzunluğu
  farklı) stoğu birlikte kullanır: satırlarının toplamı stoğu aşamaz.
  - Ürün sayfasında, ürün kartında ve seçenek penceresinde adet kutusu
    stoktan (sepetteki adet düşülerek) fazlasına çıkmaz. Fazlası istenince
    (+ ya da yazarak) adet sınırda kalır ve "Bu ürün için stokta yalnızca
    <N> adet bulunuyor." yazar. Sepette o kalemden stok kadar varsa
    Sepete Ekle bir şey eklemez, aynı uyarı çıkar.
  - Sepette de adet stoktan fazlasına çıkmaz; aynı uyarı çıkar.
  - Stok sonradan azalırsa (SAP okuması) fazla satır uyarıyla işaretlenir;
    ödemeye geçilmez ("Sepetinizdeki bir ürünün adedi stoktakinden
    fazla…"). Sunucu da siparişi almaz (veritabanı modu; 409).
  - **Örnek:** Stokta 3 adet var. Ürün sayfasında adet en çok 3 olur;
    4 istenince "Bu ürün için stokta yalnızca 3 adet bulunuyor." 3 adet
    sepete eklenir; bir daha eklenmek istenince eklenmez, aynı uyarı
    çıkar.
  - Stok bolken satırın sınırı 99'dur; 99'a gelince uyarı çıkmaz, artır
    düğmesi kapanır.
  - Kod: `packages/data/src/cart.ts` (`withStockLimits`,
    `addableQuantity`), `packages/data/src/warehouse.ts`
    (`warehouseUnits`).
- Teklif Al stoktan bağımsızdır; stokta olmayan ürün için de teklif
  istenebilir.
- Bayi ve online satıcı stokları ayrıdır ([11](#11-bayi-ve-online-satıcı-stoğu));
  Zenweld deposunda olmayan ürünün stoktaki bayileri gösterilmeye devam eder.

---

## 21. Kuponlar

**Kısaca:** Siparişte tek kupon kullanılır; kampanyalı fiyatın üstüne
uygulanır, kargoya uygulanmaz, KDV indirimli tutardan hesaplanır. Kişiye
özel kupon e-postaya bağlıdır.

Sahibinin kararları (KARARLAR K-85, K-86). Kod: `packages/data/src/coupon.ts`,
`packages/data/src/checkout.ts` › `cartTotals`,
`packages/store/src/repo/coupons.ts`; sunucu: `packages/db/src/orders.ts`.

**Veritabanı modunda** kupon sepette ve ödemede sunucuda
değerlendirilir (`/api/siparis/kupon`); kuponlar ve kullanımları tarayıcıya
gelmez, tarayıcıya yalnızca sonuç (indirim ya da neden) gider. Sipariş
anında kupon yeniden denetlenir ve kupon kaydı kilitlenir: aynı kuponla aynı
anda verilen iki sipariş toplam ya da kişi başı sınırı aşamaz; ikincisi
"Kupon uygulanamıyor: <neden>" ile alınmaz.

**Kupon kaydı** (Panel › Satış › Kuponlar):

- **Kod:** 3–30 karakter; harf (Türkçe karakter olmadan), rakam ve tire.
  Büyük harfle saklanır ve başka kuponda kullanılamaz. Müşterinin yazdığı
  kodda boşluklar atılır, harfler büyütülür; Türkçe klavyedeki "İ" ve "ı"
  da "I" sayılır.
- **Tür ve değer:** Yüzde (1–100) ya da sabit TL (en az 1, KDV dahil);
  ikisi de tam sayı.
- **En az sepet tutarı** (isteğe bağlı), **başlangıç ve bitiş** (isteğe
  bağlı; bitiş başlangıçtan sonra; okunamayan tarih kaydedilmez, kayıtta
  varsa kupon geçerli sayılmaz), **toplam kullanım sınırı** ve **kişi
  başı kullanım sınırı** (isteğe bağlı, en az 1).
- **Kapsam:** Bütün ürünler ya da seçilen ürün ve kategoriler (en az bir
  seçim). Kategori seçilince kategorideki bütün ürünler kapsama girer.
- **Kimler kullanabilir:** Herkes ya da yalnızca belirli e-posta adresleri
  (kişiye özel, KARARLAR K-86; en az bir geçerli e-posta). E-postalar küçük
  harfle saklanır; kişi henüz üye olmasa da eklenir.
- **Aktif / pasif.** Kullanılmış kupon silinmez, pasife alınır.

**Kuponun durumu** (sırayla bakılır):

| Durum | Ne zaman |
|---|---|
| Pasif | Pasife alınmış |
| Süresi doldu | Bitiş geçti |
| Planlandı | Başlangıç gelmedi |
| Sınır doldu | Geçerli kullanım sayısı toplam sınıra ulaştı |
| Geçerli | Diğerlerinin hiçbiri değil |

**Kullanım sayısı:** Kupon, sipariş verilince kullanılmış sayılır (havale
siparişi de). Sipariş iptal edilirse (havale süresinin dolması dahil)
kullanım geri sayılır ve sınırlarda sayılmaz. İade (cayma) kullanımı geri
saymaz.

**Sepete uygulanması:**

1. Kod yoksa ya da kupon pasifse: "geçerli değil". Süresi dolmuş,
   başlamamış ya da sınırı dolmuşsa nedeni söylenir.
2. **Kişiye özel kupon:** Giriş yapan üyenin e-postası (büyük/küçük harf
   fark etmez) kuponun e-postalarından biri değilse uygulanmaz: "Bu kupon
   hesabınıza tanımlı değil. Kuponun verildiği e-posta adresiyle giriş
   yapın." Veritabanı modunda e-posta tanımlı ama doğrulanmamışsa: "Bu
   kişiye özel kuponu kullanmak için e-posta adresinizi doğrulayın.
   Doğrulama bağlantısını Hesabım'dan yeniden isteyebilirsiniz." (K-184;
   [16](#16-üyelik-ve-oturum)).
3. **Kişi başı sınır:** Üyenin geçerli kullanım sayısı sınıra ulaştıysa
   kupon uygulanmaz.
   - 2 ve 3 sepette ziyaretçiyken denetlenmez (kupon uygulanır; kişiye
     özel kuponda "ödeme adımında e-posta adresi kontrol edilir" notu
     çıkar). Ödeme sayfasında üye bellidir ve yeniden denetlenir.
4. **En az sepet tutarı:** Sepetteki bütün ürünlerin kampanyalı, KDV dahil
   toplamına bakılır (kargo ve kupon hariç; kupon belirli ürünler için
   olsa da).
5. **Uyan ürünler:** Bütün ürünler ya da kapsamdaki ürünler ve
   kategorilerindeki ürünler. Sepette uyan ürün yoksa kupon kabul edilmez.
6. **İndirim:**
   - Yüzde: uyan ürünlerin toplamı × oran / 100, **kuruşuyla** (tam
     liraya yuvarlanmaz; ör. 3.003 ₺ × %7 → 210,21 ₺; 4 ₺ × %10 →
     0,40 ₺); en az 1 kuruş düşülür.
   - Sabit TL: siparişte bir kez düşülür; uyan ürünlerin toplamını
     geçemez.
   - Kupon, kampanya gibi başka indirimlerle birleşir: kampanyalı fiyatın
     üstüne uygulanır.
7. **Satırlara dağıtım:** İndirim uyan satırlara tutarlarıyla orantılı
   dağıtılır. Her satır payının kuruşa aşağı yuvarlanmışını alır; kalan
   kuruşlar küsuratı en büyük satırlara birer birer verilir (eşitlikte
   sondaki satır önce). Toplam indirime eşit kalır; hiçbir pay eksi olmaz
   ve satırın tutarını aşmaz. Bu pay siparişin her satırında saklanır.
   - **Örnek:** 100 ₺ üç eşit satıra: 33,33 + 33,33 + 33,34. 1 ₺ on sekiz
     eşit satıra: sekiz satıra 0,05, on satıra 0,06.

- Siparişte tek kupon kullanılır. Teklifte kupon yoktur.
- Kupon kargo ücretine uygulanmaz. Ücretsiz kargo sınırı, kupon
  düşüldükten sonraki tutara bakar ([4](#4-sepet-ve-kargo)).
- Vade farkı, kupon düşülmüş toplamdan hesaplanır
  ([5](#5-kartla-ödeme-taksit-ve-banka-komisyonu)).
- **KDV:** Kupon KDV matrahını düşürür. Her satırın KDV'si, indirimli
  tutarına oranla azalır (kuruşa yuvarlanır).
- Uygulanmış kupon sonradan uygulanamaz hale gelirse (süresi doldu, pasife
  alındı, sınır doldu, sepet değişti) indirim düşülmez ve kupon
  kaldırılana ya da sorun gidene kadar sipariş verilmez.
- **İade:** İade edilen ürün için müşteriye ödenecek tutar, satır tutarından
  o satıra düşen kupon payı çıkarılarak bulunur (para iadesi panelden
  yapılmaz, K-27).

**Örnekler:**

- %10, bütün ürünler; sepette 6.000 ₺ ve 4.000 ₺'lik iki ürün → indirim
  1.000 ₺; satırlara 600 ₺ ve 400 ₺.
- 500 ₺ kupon yalnızca bir kategoride; sepette o kategoriden 300 ₺'lik,
  başka kategoriden 5.000 ₺'lik ürün → indirim 300 ₺ (uyan tutarı geçemez).
- Ücretsiz kargo sınırı 5.000 ₺, kargo 250 ₺; sepet 5.200 ₺, kupon 300 ₺ →
  4.900 ₺ + kargo 250 ₺ = toplam 5.150 ₺.
- KDV dahil 6.000 ₺'lik ürün (içinde 1.000 ₺ KDV), %10 kupon → indirim
  600 ₺, KDV 900 ₺.
- Toplam 5.150 ₺, 6 taksit, vade farkı %4,5 → vade farkı 231,75 ₺,
  ödenecek 5.381,75 ₺.

Canlıdan önce kalanlar (yanlış kod denemesine sınır, e-posta değişince
doğrulama): [YAPILACAKLAR.md](YAPILACAKLAR.md) › Kuponlar.

---

## 22. Panelde kayıt düzenleme

**Kısaca:** Veritabanı modunda biri açtıktan sonra değişen kayıt kaydedilmez
("sayfayı yenileyin"); her değişiklik işlem kaydına yazılır; kurallar demo
moduyla aynıdır ve sunucuda da denetlenir.

Veritabanı modunda panel kayıtları sunucuda değiştirir (KARARLAR K-99).
Aşağıdaki kurallar panelin bütün ekranlarında geçerlidir.

- **Oturum biterse** (8 saat doldu, hesap askıya alındı) menüden geçilen
  ekran ve kaydedilen işlem giriş ekranına götürür; girişten sonra aynı
  ekrana dönülür (kod incelemesi 7.2).
- **Bayinin konumu** (iki mod; `packages/data/src/network-rules.ts` ›
  `coordinatesError`): enlem -90..90, boylam -180..180; boş kutu 0
  sayılmaz. Google Maps'ten kopyalanan "41.0082, 28.9784" kutulardan
  birine yapıştırılınca enlem ve boylam ayrılır (`parseCoordinates`).

- **Aynı kaydı iki kişi düzenlerse:** Ekran açıldığında kaydın son
  değiştirilme anı alınır. Kaydederken kayıt bu andan sonra değişmişse
  (başka yönetici, müşteri ya da sistem değiştirdiyse) kaydedilmez:
  "Bu kayıt siz açtıktan sonra değişti; sayfayı yenileyin." Sayfa
  yenilenince kaydın güncel hali gelir; değişiklik yeniden yapılır.
  - **Örnek:** Ayşe ve Mehmet aynı siparişi açar. Ayşe kargoya verir.
    Mehmet sayfayı yenilemeden iç not kaydeder → kaydedilmez, uyarı çıkar.
    Mehmet sayfayı yeniler (sipariş artık Kargoda) ve notu yeniden yazar.
  - Aynı anda basılırsa biri önce kaydedilir, diğeri onu bekler ve uyarıyı
    alır; ikisi birden kaydedilmez.
  - Değişiklik yapmayan kayıt (aynı not, aynı durum) hiçbir şey yazmaz.
  - Yöneticinin kendi kaydı "değişiklik" sayılmaz: sayfa yenilenmeden aynı
    kaydı yeniden kaydederse (ör. önce teklifin durumu, hemen ardından iç
    notu) ikisi de kaydedilir.
- **İşlem kaydı:** Her değişiklik, değişiklikle aynı anda işlem kaydına
  (`audit_log`) yazılır: kim (yönetici, IP adresi), ne zaman, hangi kayıt
  (sipariş no, iade no, kupon kodu), hangi alan eskiden neydi ve yeni ne
  oldu. Oluşturmada kaydın ilk hali, silmede son hali yazılır. Panele giriş
  ve çıkış da yazılır. Sistemin kendiliğinden yaptığı değişiklik (süresi
  dolan havalenin iptali) yönetici işlemi değildir, yazılmaz. Kayıtlar
  değiştirilemez, 2 yıl saklanır (K-81).
- **Sipariş geçmişi:** Panelde yapılan her durum değişikliğinde işlemi yapan
  yönetici de saklanır (müşteriye gösterilmez).
- **Silinmeyen kayıtlar:** Bayilik başvurusu ve mesaj panelden silinmez
  (KARARLAR K-100). Kullanılmış kupon da silinmez ([21](#21-kuponlar)).
- **Hakkımızda (K-160):** Sayfa başlığı zorunludur. Düğme ve kart
  adresleri sitenin içindedir: "/" ile başlar, boşluk ve "//" içermez
  (ör. `/guvenlik`, `/ara?q=lazer`); boş bırakılabilir (kart bağlantısız
  olur, düğme gösterilmez). Listelerin sınırı: rakam 8, kart 12, yıl 20,
  çözüm ortaklığı maddesi 8, tesis 4, fotoğraf 6, değer 8, soru 10;
  sınırı aşan ya da kimliği tekrarlanan liste kaydedilmez. Değeri boş
  rakam ve fotoğrafı seçilmemiş açıklamalı fotoğraf kaydedilmez. Yalnızca
  değişen bölümler işlem kaydına yazılır.
  - **Örnek:** Kartın adresine `https://baska-site.com` yazılırsa
    kaydedilmez: "Bağlantı adresi sitenin içinde olmalı ve “/” ile
    başlamalı (ör. /ekipmanlar)."
- **Ana sayfa yorum sınırı:** En fazla 10 yorum ([15](#15-ürün-yorumları));
  iki yönetici aynı anda işaretlese de sınır aşılmaz. Onaylanan ya da
  kaldırılan yorum sitede hemen değişir.
- **Katalog:** Link ve yönlendirme ([13](#13-linkler-yönlendirme-ve-arama-motorları)),
  filtre ([19](#19-kategori-filtreleri)) ve seçenek ([3](#3-seçenekli-ürün))
  kuralları demo moduyla aynıdır ve sunucuda da denetlenir. Ek olarak:
  - Kategorinin eşleme tablosunda değiştirilen ürünler de "aynı kaydı iki
    kişi düzenlerse" kuralına girer: ürün form açıldıktan sonra
    değişmişse kategori kaydedilmez.
  - Kategoriden kaldırılan filtre ya da değer ürünlerden kalkınca o
    ürünler, silinen seçenek tanımını listeleyen kategoriler değişmiş
    sayılır (açık form eski hali geri yazamaz).
  - Sıra değişikliği (oklar) kaydı eskitmez.
  - Aynı link ya da ürün kodu iki yönetici aynı anda kaydetse de iki kayda
    verilmez ([12](#12-ürün-kodları)). Ürünün kodu ile kombinasyonunun kodu
    tek kayıtta yer değiştirebilir.
  - Üründen kaldırılan kombinasyonun (seçenek listesi değiştiyse bütün
    kombinasyonların) bayi ve satıcı stok satırları ile kod eşleştirmeleri
    silinir; bütün kombinasyonlar için girilmiş satırlar kalır (demo ile
    aynı).
  - Değişmeyen ürün değişmiş sayılmaz (ürünün filtre değerlerinin sırası
    önemli değildir).
  - Silinen kategori ya da grubun eski adres yönlendirmeleri de silinir.
- **Bayi ağı:** Bir online mağaza yalnızca bir bayiye bağlanır; iki
  yönetici aynı anda bağlasa da iki bayiye verilmez. Bayi ya da satıcı
  silinince stok satırları, stok geçmişi ve kod eşleştirmeleri de silinir;
  satıcı silinince bağlı bayinin bağlantısı kalkar ve bayi değişmiş sayılır.
- **Stok Matrisi (elle düzeltme):** "Aynı kaydı iki kişi düzenlerse"
  kuralı stok satırı başınadır: satır ekran açıldıktan sonra değişmişse
  (başka yönetici düzeltti, dosya yüklendi) düzeltme kaydedilmez. Yeni
  satır eklenirken o ürün bu arada listeye girmişse eklenmez. Her düzeltme
  stok geçmişine "Elle" kaydı ve işlem kaydına yazılır; geçmiş kayıtları
  silinmez (KARARLAR K-103).
- **Stok Matrisi (dosya ve geri alma):** Dosya kuralları
  ([11](#11-bayi-ve-online-satıcı-stoğu)) demo moduyla aynıdır ve sunucuda yeniden
  denetlenir: tarayıcının okuduğu tablo sunucuda aynı kurallarla
  veritabanındaki ürün kodları ve kod eşleştirmeleriyle yeniden eşleşir.
  - "Aynı kaydı iki kişi düzenlerse" kuralı kaynak başınadır: önizleme
    açıldıktan sonra kaynağın stoğu değiştiyse (dosya, elle düzeltme,
    geri alma) dosya uygulanmaz. Aynı kaynağa iki işlem (dosya, geri alma,
    elle adet ya da satır silme) aynı anda gelirse sırayla yapılır: biri
    uygulanır, diğeri "Bu kayıt siz açtıktan sonra değişti" uyarısını alır.
  - Dosya en fazla 20.000 satır olabilir.
  - Yalnızca kaynağın en son işlemi olan dosya yüklemesi geri alınır; bu
    arada başka işlem yapıldıysa geri alınmaz.
  - Geri alma için önceki hal yalnızca son 5 dosya yüklemesinde saklanır;
    daha eski yüklemeler geri alınamaz (KARARLAR K-103).
- **Mağaza Ayarları:** Kargo ve Ödeme sekmesi tek kayıttır: ekran
  açıldıktan sonra başka bir yönetici kaydettiyse kaydedilmez. Kurallar
  demo moduyla aynıdır ve sunucuda da denetlenir: tutarlar 0 ya da artı,
  ödeme süresi en az 1 tam gün, en az bir kargo firması, her hesapta banka
  adı ve IBAN, her POS'ta etiket ve ad, en fazla bir varsayılan POS;
  metinler kırpılır, IBAN büyük harfe çevrilir, aynı kargo firması bir kez
  alınır. Kayıt sitede (sepet, ödeme) hemen geçerli olur. Listeden çıkan
  POS ya da kargo firması silinir; eski siparişler onların adını kendi
  kopyasında tutar. E-posta adresleri için [18](#18-e-postalar).
- **Şirket ve İletişim (KARARLAR K-105):** Tek kayıttır. Ticari unvan,
  telefon ve geçerli e-posta zorunlu; MERSİS no 16 rakam ya da boş
  (boşluklar atılır; boşsa sözleşmede "[—]"); en az bir, en fazla 10 ofis,
  her ofiste şehir ve en az bir adres satırı (en çok 5 satır, 5 telefon);
  sosyal medya adresleri `https://` ile başlar ya da boştur (boş olan
  sitede gösterilmez). İlk ofis merkezdir: alt bilgide ve sözleşmelerin
  Satıcı bölümünde onun adresi yazar. Kayıt sitede hemen görünür. Kural
  demo modunda da geçerlidir.
  - **Örnek:** MERSİS kutusuna "0123 4567 8901 2345" yazılırsa
    "0123456789012345" kaydedilir; "123" yazılırsa kaydedilmez: "MERSİS
    numarası 16 rakamdan oluşur (boş bırakılabilir)."
- **İçerik:** Link ([13](#13-linkler-yönlendirme-ve-arama-motorları)) ve
  yayında olma ([14](#14-yayında-olma)) kuralları demo moduyla aynıdır ve
  sunucuda da denetlenir. Aynı link iki yönetici aynı anda kaydetse de iki
  haberde (etkinlikte, yazıda) kullanılmaz. Silinen kaydın eski adres
  yönlendirmeleri de silinir. SSS'te sıra değişikliği kaydı eskitmez.
  Kayıt sitede (ana sayfa dahil) hemen görünür.
  - **Yasal metin:** başlık ve metin zorunlu; liste ve adresler sabittir.
  - **Sayfa SEO:** yalnızca Sayfa SEO ekranındaki sayfalar kaydedilir; iki
    alan da boş kalırsa kayıt silinir, sayfa varsayılan metne döner.
  - **Belge sayfası:** başlık zorunlu.
  - **Belge:** başlık zorunlu; seçilen ürün katalogda olmalı; parti
    numarası yalnızca parti sertifikalarında tutulur; sıra okları yalnızca
    aynı sayfadaki belgeler arasında çalışır ve kaydı eskitmez.
- **Görünüm:** Tek kayıttır. Renkler #RRGGBB biçiminde (ör. #141619);
  ara başlık puntosu 14–32, giriş paragrafı 14–26, gövde 12–22, başlık
  altı çizgi 0–160 px (tam sayı). Kural demo modunda da geçerlidir.
  Kayıt sitedeki biçimli metinlerde hemen geçerli olur.
  - **Örnek:** Gövde rengi kutusuna "#fff" yazılırsa kaydedilmez: "Gövde
    rengi #RRGGBB biçiminde olmalı (örnek: #141619)."
- **Görsel yükleme:** Veritabanı modunda dosya deposu ayarlıysa görsel
  dosyası sunucunun deposuna yüklenir ve kayda sitedeki adresi yazılır
  ([23](#23-yüklenen-dosyalar), KARARLAR K-108). Depo ayarlı değilse
  görsel dosyası yüklenmez, görsel adresi girilir (K-101). İki durumda da
  sunucu tarayıcıda tutulan dosya (`data:`) içeren kaydı reddeder. Ürün
  görsellerinde, kategori/grup kart görsellerinde, satış temsilcisi
  fotoğrafında, haber, etkinlik ve blog görsellerinde ve Hakkımızda
  görsellerinde geçerlidir.
- **Belge dosyası:** Veritabanı modunda dosya deposu ayarlıysa belge
  dosyası depoya yüklenir ([23](#23-yüklenen-dosyalar)); dosya adı,
  türü ve boyutu yüklenen dosyadan alınır. Depo ayarlı değilse dosyanın
  adresi girilir (KARARLAR K-104): adres `https://` (ya da sitedeki bir
  yol için `/`) ile başlar ve boşluk içermez; dosya adı ve türü adresin
  son parçasından alınır; boyut bilinmez, gösterilmez. Düzenlemede dosya
  seçilmezse (adres boş bırakılırsa) mevcut dosya kalır. Sitede belge o
  adreste yeni sekmede açılır.
  - **Örnek:** `https://dosya.zenweld.com/msds/ER70S-6%20Tel.pdf` → dosya
    adı "ER70S-6 Tel.pdf", türü PDF (sitede **Görüntüle**).
- Panel işlemleri yalnızca geçerli yönetici oturumuyla yapılır
  ([16](#16-üyelik-ve-oturum)); oturum bitmişse: "Panel oturumunuz kapanmış.
  Lütfen yeniden giriş yapın."

Kod: `packages/db/src/panel.ts` (ortak kurallar), `admin-sales.ts`,
`admin-requests.ts`, `admin-catalog.ts`, `admin-network.ts`,
`admin-stock.ts`, `admin-settings.ts`, `admin-content.ts`, `links.ts`,
`admin-pages.ts`, `audit.ts`; formların ortak kuralları `packages/data/src/catalog-rules.ts`,
`network-rules.ts`, `settings-rules.ts`, `content-rules.ts`; tarayıcı:
`apps/zenweld-web/src/lib/admin-panel.ts`, `admin-sales.ts`,
`admin-requests.ts`, `admin-catalog.ts`, `admin-network.ts`,
`admin-stock.ts`, `admin-settings.ts`, `admin-content.ts`, `admin-pages.ts`.

---

## 23. Yüklenen dosyalar

**Kısaca:** Veritabanı modunda dosya deposu ayarlıysa görsel (en fazla 5 MB),
belge (en fazla 25 MB) ve kendi videomuzun orijinali (en fazla 1 GB) depoya
yüklenir; tür dosyanın içeriğinden bulunur, SVG ve HTML yüklenmez.

Veritabanı modunda panelde yüklenen görsel ve belgeler sunucunun **dosya
deposuna** yazılır (KARARLAR K-108). Depo bugün sunucunun diskidir
(`DOSYA_KLASORU`); BT başka bir depo seçerse yalnızca depo parçası
değişir. Depo ayarlı değilse panelde dosya yüklenmez, adres girilir
([22](#22-panelde-kayıt-düzenleme)). Demo modunda dosyalar tarayıcıda
tutulur; bu kurallar uygulanmaz.

- **Kim yükler:** Yalnızca geçerli panel oturumu olan yönetici. Her
  yükleme işlem kaydına yazılır (kim, ne zaman, dosyanın adı ve boyutu).
- **Türler ve boyut:**

  | Yükleme | Kabul edilen | En fazla |
  |---|---|---|
  | Görsel | JPG, PNG, WebP, GIF, AVIF | 5 MB |
  | Belge | PDF, Word (doc, docx), Excel (xls, xlsx), JPG, PNG, ZIP | 25 MB |
  | Video (orijinal) | MP4, MOV (iPhone), M4V, WebM, MKV | 1 GB |

  Görsel önce tarayıcıda küçültülür (demo modundaki gibi), sonra yüklenir.
  Video olduğu gibi yüklenir; sunucu web için hazırlar
  ([27](#27-videolar)). Video sunucuda belleğe alınmadan doğrudan depoya
  yazılır; sınır aşılırsa yazılan kısım silinir.
- **Tür dosyanın içeriğinden bulunur:** Dosyanın adı ya da tarayıcının
  bildirdiği tür yetmez. İçeriği kabul edilen türlerden biri olmayan
  dosya yüklenmez: "Bu dosya türü yüklenemez. Yüklenebilenler: …" SVG ve
  HTML hiçbir zaman yüklenmez (içlerinde kod çalışabilir).
  - **Örnek:** Adı `resim.png` olan ama içi HTML olan dosya yüklenmez.
    Adı `foto.jpg` olan ama içi PNG olan dosya PNG olarak kaydedilir.
  - Word, Excel ve ZIP aynı kabuktadır; dosyanın adı `.docx`/`.xlsx` ise o
    tür, değilse ZIP sayılır. Eski Word/Excel (`.doc`/`.xls`) yalnızca adı
    öyleyse kabul edilir.
- Boş dosya: "Dosya boş." Sınırı aşan: "Dosya çok büyük; en fazla 5 MB."
  (belgede 25 MB, videoda "en fazla 1 GB").
- **Adres:** Dosya `/dosya/…` adresinden sunulur; her yükleme yeni bir
  adres alır (eski dosyanın üzerine yazılmaz).
  - Görsel: `/dosya/gorsel/<yıl>/<ay>/<16 hane>.<tür>`.
  - Belge: `/dosya/belge/<yıl>/<ay>/<16 hane>/<dosya adı>`; dosya adı
    sadeleşir (Türkçe harfler, boşluk ve işaretler; en fazla 80 karakter;
    uzantı gerçek tür).
  - **Örnek:** "MSDS ER70S-6 (2026).PDF" →
    `/dosya/belge/2026/11/0123456789abcdef/MSDS-ER70S-6-2026.pdf`.
  - Video: orijinal `video/<yıl>/<ay>/<16 hane>/orijinal.<tür>` (sitede
    sunulmaz); hazırlanan dosyalar aynı klasörde: `1080.mp4`, `720.mp4`,
    `kapak.webp` (ffmpeg'de WebP yoksa `kapak.jpg`).
- **Sunma:** Görsel, PDF, JPG, PNG ve video (MP4) tarayıcıda açılır; Word,
  Excel ve ZIP indirilir. Adres değişmediği için tarayıcı dosyayı bir yıl
  saklayabilir. Dosya parça parça istenebilir (HTTP Range: "şu bayttan şu
  bayta"; yanıt 206); video bu sayede iPhone'da ve Safari'de oynar, ileri
  sarınca yalnızca o noktadan sonrası iner. Dosyanın dışını isteyen
  aralık 416 döner.
  Depoda olmayan ya da biçimi geçersiz adres "bulunamadı" (404) döner;
  depo klasörünün dışındaki bir dosya okunamaz.
- **Belge kaydı:** Belgenin dosyası depoya yüklenen dosyaysa sunucu
  dosyanın depoda olduğunu denetler ve boyutunu depodan okur; dosya
  yoksa: "Yüklenen dosya bulunamadı; dosyayı yeniden seçin."
- Kayıttan kaldırılan ya da değiştirilen görselin eski dosyası depoda
  kalır (temizliği sonraya; [YAPILACAKLAR.md](YAPILACAKLAR.md)).
- **Yorum fotoğraf ve videoları** (müşterinin yorumla gönderdiği;
  KARARLAR K-128): Ayrı bir yükleme adresi yoktur; dosyalar yorum formuyla
  gelir, sunucu yorumu kaydederken depoya yazar, kayıtta adresleri kalır
  (`/dosya/yorum/<yıl>/<ay>/<16 hane>.<tür>`).

  | Dosya | Kabul edilen | En fazla |
  |---|---|---|
  | Fotoğraf | JPG, PNG, WebP, GIF, AVIF (tarayıcıda küçültülür) | 5 MB |
  | Video | MP4, MOV, M4V, WebM | 10 MB |
  | Bir yorumda | en fazla 10 dosya | toplam 30 MB |

  - Tür dosyanın içeriğinden bulunur ve gönderilen türle (fotoğraf /
    video) uyuşmalı: "Fotoğraf JPG, PNG, WebP, GIF ya da AVIF olmalı.",
    "Video MP4, MOV, M4V ya da WebM olmalı." Sınırı aşan: "Video en fazla
    10 MB olabilir." (fotoğrafta 5 MB), "Dosyalar toplamda en fazla 30 MB
    olabilir."
  - Dosyalar, yorumun diğer alanları doğruysa yazılır. Depo ayarlı değilse
    (yalnızca bilgisayardaki denemeler) dosyalar alınmaz, yorumun yazısı
    kaydedilir.
  - Demo modunda dosyalar kaydın içinde durur; tarayıcının saklama alanı
    küçük olduğu için video en fazla 2 MB.
- **Garanti kaydının faturası** (KARARLAR K-133; kurallar
  [10](#10-garanti)): Fotoğraf (JPG, PNG, WebP; tarayıcıda küçültülür) ya
  da PDF, en fazla 10 MB. Garanti formuyla gelir; sunucu kaydı yaparken
  depoya `fatura/<yıl>/<ay>/<16 hane>.<tür>` anahtarıyla yazar.
  - **Herkese açık adresi yoktur:** `/dosya/…` adresinden sunulmaz.
    `/api/garanti/fatura/<garanti kaydının kimliği>` adresinden yalnızca
    panel yöneticisi, merkez servis, o makinenin talebini üstlenmiş
    yetkili servis (K-133) ve kaydın sahibi üye açar; başkasına
    "bulunamadı" (404) döner. Tarayıcı ve ara bellekler saklamaz.
  - Garanti faturası kaydın işlemi içinde depoya yazılır; işlem geri
    alınırsa o sırada yazılan dosya silinir (depoda sahipsiz dosya
    kalmaz).
  - Depo ayarlı değilse faturalı garanti kaydı alınmaz.
  - Demo modunda dosya kaydın içinde durur; en fazla 2 MB.

Kod: `packages/data/src/file-rules.ts` (türler, boyut, adres),
`packages/db/src/file-storage.ts` (depo), yükleme ucu
`apps/zenweld-web/src/app/api/yonetim/dosya/route.ts` (video:
`api/yonetim/video-yukle/route.ts`), sunma
`apps/zenweld-web/src/app/dosya/[...yol]/route.ts`, panel
`apps/zenweld-web/src/lib/admin-files.ts`.

---

## 24. Panel listeleri: sayfalama ve arama

**Kısaca:** Uzun panel listeleri sayfa başına 50 kayıt, yeniden eskiye
sıralanır; sayfa, süzgeç ve arama adreste durur; arama Türkçe harf farkı
gözetmez.

Uzun panel listeleri (Siparişler, İade Talepleri, Teklifler, Servis
Talepleri, Garantiler, Yorumlar, Üyeler, Bayilik Başvuruları ve Mesajlar)
iki modda aynı kurallarla sayfalanır. Veritabanı modunda
sunucu yalnızca istenen sayfanın kayıtlarını okur ve gönderir; demo modunda
aynı hesap tarayıcıda yapılır.

- **Sayfa:** Sayfa başına 50 kayıt. Sayfa numarası adreste durur
  (`?sayfa=2`). Son sayfadan büyük bir numara son sayfayı açar.
- **Sıra:** Yeniden eskiye, kaydın saatine göre. Zaman Türkiye saatiyle
  (`+03:00`, örnek veri) ya da UTC olarak (`Z`, sitede yeni oluşan kayıt)
  yazılmış olsa da gerçek saat karşılaştırılır.
  - **Örnek:** 18:00'de gönderilen talep (`15:00Z`), aynı gün 17:30'daki
    örnek talebin (`17:30+03:00`) üstündedir.
  - Aynı anda oluşanlar kayıt numarasına göre (büyük numara önce). Üyelerde aynı anda açılan hesaplar e-postaya göre
  (A'dan Z'ye).
- **Süzgeç ve arama adreste:** Durum `?durum=`, arama `?ara=`. Süzgeç ya
  da arama değişince 1. sayfaya dönülür. Arama en çok 100 karakterdir.
- **Türkçe arama:** Büyük-küçük harf fark etmez; I, İ, ı ve i aynı harf
  sayılır. Diğer Türkçe harfler kendisidir (ş ile s farklıdır). `%` ve `_`
  harfiyen aranır.
  - **Örnek:** "ışık", "IŞIK" ve "işık" aramaları müşterisi "IŞIK Kaynak"
    olan siparişi bulur; "isik" bulmaz. "isparta" ve "ısparta" fatura firması
    "Isparta Ltd" olan siparişi bulur.
- **Siparişler:** Arama sipariş no, müşteri adı, e-posta ve fatura firma
  adında yapılır. Sekmelerdeki durum sayıları aramadan bağımsızdır (bütün
  siparişler).
- **İade Talepleri:** Başlıktaki "<n> talep · <n> yeni" bütün talepleri
  sayar.
- **Servis Talepleri:** Başlıktaki "<n> talep · <n> yetkili servis ataması
  bekliyor" bütün talepleri sayar.
- **Teklifler:** Durum süzgeci (`?durum=`); başlıktaki sayı süzgece uyan
  teklifler.
- **Garantiler:** Arama seri no, sahibi ve e-postada. Süzgeç (`?durum=`):
  garantisi devam eden (bitiş bugün ya da sonra), süresi dolan (bitiş
  bugünden önce), uzatılmış; "bugün" Türkiye günüdür. Başlıktaki toplam ve
  "geçerli" bütün kayıtları sayar. "Üye" rozeti: e-posta bir üyede kayıtlı
  (büyük-küçük harf fark etmez); yönetici hesapları sayılmaz.
- **Yorumlar:** Arama yazar adı ve metinde; "Onay bekleyenler"
  (`?bekleyen=1`). Başlıkta süzgece uyan yorum sayısı, bütün yorumlardaki
  onay bekleyen sayısı ve ana sayfada görünebilenler (onaylı, öne çıkarılmış,
  ürünü yayında).
- **Üyeler:** Arama e-posta, ad soyad ve firma adında; rol (`?rol=`) ve
  durum (`?durum=`) süzgeci. Başlıktaki sayı süzgece uyan hesaplar
  (yöneticiler dahil).
  - **Örnek:** "ışık u1" ve "IŞIK" aramaları adı "IŞIK", soyadı "u1" olan
    üyeyi; "ısparta" firması "Isparta Ltd" olan üyeyi bulur.
- **Mesajlar:** Tür süzgeci (`?tur=`: iletişim formu ya da ürün sorusu).
  Başlıktaki "<n> mesaj · <n> yeni" bütün mesajları sayar.
- **Bayilik Başvuruları:** Başlıktaki "<n> başvuru · <n> yeni" bütün
  başvuruları sayar.
- **CSV İndir** (Teklifler, Garantiler, Üyeler): seçili süzgece uyan
  kayıtların tamamı, sıra listedeki gibi; görünen sayfa değil.
- Testler: `tests/unit/panel-listeleri.test.ts` (demo modu) ile
  `tests/db/panel-satis.test.ts`, `tests/db/panel-talepler.test.ts` ve
  `tests/db/panel-uyeler.test.ts` (veritabanı) aynı örnekleri dener.

Kod: `packages/utils/src/paging.ts`, `packages/db/src/panel-lists.ts`,
`apps/zenweld-web/src/lib/admin-lists.ts`.

---

## 25. Ana sayfa tanıtım alanı

**Kısaca:** Ana sayfanın en üstündeki kayan sayfalar panelden yönetilir
(Panel › Ana Sayfa Tanıtım; KARARLAR K-45). Sitede yalnızca yayında olan ve
yayın tarihi içindeki sayfalar, paneldeki sırayla görünür.

Kurallar demo ve veritabanı modunda aynıdır (`packages/data/src/hero-rules.ts`);
sunucu tarayıcıdan geleni yeniden denetler.

| Alan | Kural |
|---|---|
| Sayfa sayısı | En az 1, en fazla 5; en az biri yayında olmalı |
| Ekranda kalma süresi | 4–12 saniye, tam sayı (başlangıç 7) |
| Sekme adı | Zorunlu, en fazla 24 karakter |
| Başlık | Zorunlu, en fazla 70 karakter |
| Metin | İsteğe bağlı, en fazla 240 karakter |
| Maddeler | En fazla 3, her biri en fazla 40 karakter; boş satır atlanır |
| Etiketler | En fazla 4, her biri en fazla 30 karakter; boş satır atlanır |
| Görünüm | Fotoğraf arka planlı · Ürün · koyu atölye · Ürün · teknik çizim |
| Görsel | Zorunlu; site içi adres (`/…`), `https://…` ya da yüklenen dosya |
| Arka plandaki büyük yazı | En fazla 10 harf, büyük harfe çevrilir; yalnızca ürün görünümlerinde (fotoğraf arka planlıda kaydedilmez) |
| 1. düğme | Yazı (en fazla 30) ve bağlantı zorunlu |
| 2. düğme | Yazı ve bağlantı birlikte; ikisi de boşsa düğme yoktur |
| Bağlantı | `/` ile başlayan site içi adres ya da `https://` adresi |
| Yayın tarihi | İsteğe bağlı başlangıç ve bitiş (YYYY-AA-GG); bitiş başlangıçtan önce olamaz |

- Metinler kırpılır (baştaki ve sondaki boşluk).
- **Yayın tarihi Türkiye günüdür:** Sayfa başlangıç günü 00:00'dan bitiş
  günü 23:59'a kadar görünür. Örnek: bitişi 7 Aralık olan sayfa 8 Aralık
  00:00'da (Türkiye) kalkar.
- Görünen sayfa yoksa tanıtım alanı hiç görünmez (sayfanın arama motorları
  için başlığı kalır). Tek sayfa görünüyorsa alttaki sekmeler ve oklar
  yoktur.
- Veritabanı modunda yüklenen dosya (data:) kaydedilmez; görsel dosya
  deposuna yüklenir (K-108), depo ayarlı değilse adres yazılır.
- Testler: `tests/unit/tanitim-alani.test.ts`, `tests/db/panel-tanitim.test.ts`.

---

## 26. Listelerin sayfalanması

**Kısaca:** Kategori ürün listesi sayfa başına 24, blog, haber ve etkinlik
listesi 12 kayıt gösterir. Sınır aşılmazsa liste tek sayfadır. Sahibinin
kararı (KARARLAR K-124). Kod: `packages/data/src/pagination.ts`.

- **Adres:** 1. sayfa listenin kendi adresidir; sonrakiler
  `<liste>/sayfa/<n>` (ör. `/haberler/sayfa/2`,
  `/ekipmanlar/kaynak-makineleri/mig-gazalti-kaynak-makineleri/sayfa/2`).
  `…/sayfa/1` listenin adresine 301 ile gider. Sayı olmayan sayfa (ör.
  `/sayfa/abc`) 404 döner.
- **Sayfa sayısı** = kayıt sayısı ÷ sayfa başına kayıt, yukarı yuvarlanır;
  boş liste 1 sayfadır.
  - **Örnek:** 30 ürünlü kategori → 2 sayfa (24 + 6); 24 ürün → 1 sayfa.
- **Arama motoru:** Her sayfanın asıl adresi (canonical) kendisidir; 2.
  sayfadan itibaren başlığa " — Sayfa <n>" eklenir ("Haberler — Sayfa 2 |
  ZENWELD"). Sayfa numaraları gerçek bağlantıdır. Site haritasında yalnızca
  1. sayfa vardır.
- **Kategori filtreleri:** Sayfalama filtrelenmiş listeye uygulanır; sayfa
  bağlantıları filtreleri korur; filtre değişince liste 1. sayfaya döner.
- **Etkinlikler:** Varsayılan görünüm (filtresiz, yeniden eskiye)
  sayfalanır; durum ya da ülke filtresi ya da sıralama seçilince eşleşen
  etkinliklerin hepsi tek listede gösterilir.
- **Arama sonuçları:** Ürün sonuçları sayfa başına 24 (`/arama?q=…&sayfa=2`;
  arama sayfası Google'a kapalı); diğer sonuçlar tek liste.
- **Var olmayan sayfa:** Veritabanı modunda kayıt sayısının dışındaki sayfa
  404 döner. Demo modunda panelde eklenen kayıtlar yalnızca tarayıcıda
  olduğu için o sayfa açılır ve "Bu sayfada kayıt yok. İlk sayfaya dön"
  yazar.

Testler: `tests/unit/sayfalama.test.ts`, `tests/e2e/sayfalama.spec.ts`,
`tests/e2e-db/sayfalama.spec.ts`.

---

## 27. Videolar

**Kısaca:** Videolar tek bir kütüphanede durur (Panel › Videolar; KARARLAR
K-125). Her video bir kez eklenir; bir ürüne bağlanabilir ve "Ana sayfada
göster" ile ana sayfaya çıkar. Sitede paneldeki sırayla görünür; YouTube
oynatıcısı yalnızca ziyaretçi Oynat'a basınca yüklenir. Kod:
`packages/data/src/video-rules.ts` (demo ve veritabanı modu aynı; sunucu
tarayıcıdan geleni yeniden denetler).

| Alan | Kural |
|---|---|
| Ana sayfa bölüm başlığı | Zorunlu, en fazla 60 karakter; kırpılır |
| Kaynak | YouTube linki ya da kendi videomuz (dosya). Kaynak sonradan değişmez |
| YouTube linki | Zorunlu. `youtube.com/shorts/<kimlik>`, `youtube.com/watch?v=<kimlik>`, `youtu.be/<kimlik>`, `youtube.com/embed/<kimlik>` ya da yalnızca 11 karakterlik kimlik; `www.` ve `m.` kabul edilir. Yalnızca kimlik saklanır |
| Aynı video | Kütüphanede iki kez olamaz (aynı kimlik) |
| Başlık | İsteğe bağlı, en fazla 100 karakter, kırpılır; boşsa ürünün adı, ürün de yoksa "Zenweld videosu" |
| Ürün | İsteğe bağlı; katalogdaki bir ürün olmalı (veritabanı modunda sunucu denetler). Ürün silinirse video kalır, bağı boşalır |
| Kapak görseli | İsteğe bağlı; site içi adres (`/…`), `https://…` ya da yüklenen dosya. Boşsa YouTube'un kapak resmi (aşağıda) |
| Video dosyası (kendi videomuz) | Yeni videoda zorunlu ("Video dosyası seçilmeli."); düzenlemede yeni dosya seçilirse video yeniden hazırlanır. Türler ve 1 GB sınırı: [23](#23-yüklenen-dosyalar) |
| Ürün sayfasında göster | Yalnızca ürün seçiliyse işaretlenebilir; ürün yoksa kaydedilmez (hayır). Yeni videoda işaretsiz |
| Ana sayfada göster, Yayında | Yeni videoda ikisi de işaretli |

- **Nerede görünür:** Ürün sayfasında o ürüne bağlı ve "Ürün sayfasında
  göster" işaretli videolar (galeride, fotoğrafların ardından); aynı ürünün
  işaretsiz videosu ürün sayfasında görünmez; Videolar sayfasında (`/videolar`) bütün
  videolar; ana sayfada "Ana sayfada göster" işaretliler. Üçünde de yalnızca
  yayında ve oynatılabilir videolar, paneldeki sırayla.
- **Kategoriye göre gruplama** (ana sayfa ve Videolar sayfası sekmeleri):
  video, bağlı ürünün kategorisine girer. Gruplar menüdeki sırayla: bölüm
  (Ekipmanlar, Güvenlik, Aksesuarlar, Dolgu Metalleri), grubun sırası,
  kategorinin sırası. Ürünü olmayan ya da ürünü yayında olmayan videolar en
  sonda **Genel**. Yalnızca videosu olan gruplar görünür; "Tümü" yoktur,
  ana sayfada ilk sekme seçili gelir. Sekmedeki kısa ad: kategorinin adı,
  sonundaki "Kaynak Makineleri" olmadan ("MIG (GMAW) Gazaltı Kaynak
  Makineleri" → "MIG (GMAW) Gazaltı"); geriye tek kelime kalıyorsa
  yalnızca "Makineleri" atılır ("Lazer Kaynak Makineleri" → "Lazer
  Kaynak"); "Kaynak Makineleri" ile bitmiyorsa sondaki "Makineleri" atılır
  ("Plazma Kesim Makineleri" → "Plazma Kesim").
  - **Örnek:** Plazma, TIG ve MMA ürünlerine bağlı birer video ve iki
    ürünsüz video → sekmeler: MMA (Stick) Örtülü Elektrot, TIG (GTAW)
    Argon, Plazma Kesim, Genel (2 video).
  - Videolar sayfasında seçili sekme adreste durur: `?kategori=` kategorinin
    linki (Genel'de `genel`). Adresteki kategori yoksa ilk sekme seçilir.
    Ana sayfadaki "Tüm videolar" seçili sekmenin kategorisiyle açar.
- **Google'a giden bilgi** (VideoObject; K-123): başlık (yoksa ürünün adı,
  o da yoksa "Zenweld videosu"); açıklama "<başlık>. <ürünün adı> —
  Zenweld.", başlıksız ürün videosunda "<ürünün adı> videosu — Zenweld.",
  ürünsüzde "<başlık> — Zenweld." ya da "Zenweld kaynak videosu."; kapak
  (panelde seçilen, kendi videomuzun kapak karesi ya da YouTube'un
  480×360 kapağı); siteye eklendiği tarih; kendi videomuzda 1080p dosyanın
  adresi ve süresi, YouTube'da çerezsiz oynatıcının adresi. Ürün sayfasında
  o ürünün sayfasında gösterilen videoları, Videolar sayfasında bütün
  videolar gider; site haritasında da
  aynı bilgi vardır.
- **Ana sayfada görünen:** Yayında, "Ana sayfada göster" işaretli ve
  oynatılabilir videolar (YouTube videosu; kendi videomuz hazırlanması
  bitince; hazırlanırken ya da hazırlanamadıysa görünmez). Seçilen ürün yayında değilse ya da silinmişse video ürünsüz
  görünür. Gösterilecek video yoksa bölüm görünmez.
- **Ana sayfada video ve ürün kartı:** Ürünü olan video, sağına yapışık
  ürün kartıyla tek parça (çift) gösterilir ve birlikte kayar. Kartta
  fiyat, adet, sepete ekleme ve stok, ürün kartlarındaki kurallarla
  aynıdır ([4](#4-sepet-ve-kargo) › Ürün kartından ekleme; seçenekli üründe
  hızlı seçim penceresi; stokta olmayan ürünün düğmesi pasif). Ürünü olmayan videolar (Genel) tek
  başına gösterilir.
- **Kendi videomuzun hazırlanması** (yalnızca veritabanı modunda; dosya
  deposu ve sunucuda ffmpeg gerekir, yoksa panelde seçenek kapalıdır):
  - Kayıttan sonra video "Hazırlanıyor…" olur ve sıraya girer; sunucu
    videoları tek tek hazırlar.
  - **1080p** (uzun kenar en fazla 1920 px) ve **720p** (uzun kenar en
    fazla 1280 px) iki sürüm: H.264, CRF 20 / 23 (gözle fark edilmeyen
    sıkıştırma), en fazla 8 / 4 Mbit/sn; ses AAC 160 / 128 kbit/sn;
    "hızlı başlama" (video inerken oynar). Daha küçük video büyütülmez;
    dik ya da yatay oranı korunur.
  - **HDR** (iPhone HLG / PQ) video, renkleri soluk görünmesin diye web'in
    renk alanına (SDR, BT.709) dönüştürülür.
  - **Kapak karesi:** videonun 1. saniyesinden (kısa videoda ortasından),
    1080p sürümden, WebP. Panelde kapak seçilirse o kullanılır.
  - Süre ve boyut kaydedilir. Hazırlanınca orijinal dosya silinir; video
    değişecekse yeni dosya yüklenir.
  - Hazırlanamazsa (bozuk dosya, 2 saati aşan iş) video "Hazırlanamadı"
    olur; **Yeniden hazırla** onu sıraya geri koyar (orijinal duruyorsa;
    yoksa "Videonun orijinal dosyası bulunamadı; dosyayı yeniden
    yükleyin."). Sunucu yeniden başlarsa yarım kalan video, Videolar
    ekranı açılınca yeniden hazırlanır.
  - Hazırlanırken yeni dosya yüklenirse eski işin sonucu yazılmaz.
- **Ana sayfada oynayan dosya:** Geniş ekrana (768 px ve üstü) 1080p,
  telefona 720p sürüm gider; tarayıcının kendi oynatıcısıyla, kapak karesi
  önizleme olarak.
- **YouTube'un kapak resmi:** En iyisinden başlanarak denenir:
  Shorts'un dik kapağı (`i.ytimg.com/vi/<kimlik>/oar2.jpg`, dik olmalı),
  yüksek çözünürlük (`maxresdefault.jpg`, 1280×720), her videoda bulunan
  (`hqdefault.jpg`, 480×360). YouTube olmayan boyut için 120×90'lık gri bir
  resim döndürür; o zaman sıradakine geçilir. Kapağın keskinliği videonun
  YouTube'a yüklendiği çözünürlüğe bağlıdır; en keskin sonuç için panelden
  dik (9:16) kapak yüklenir.
- **Oynatma:** Sayfa açılırken yalnızca kapak resmi (ekrana gelince)
  yüklenir. YouTube oynatıcısı `https://www.youtube-nocookie.com/embed/<kimlik>`
  adresinden açılır (çerezsiz; video oynatılmadan YouTube çerezi
  yazılmaz), hemen oynar ve video bitince başka kanalların videolarını
  önermez. Başka videoya geçilince oynatıcı kapanır.
- Veritabanı modunda yüklenen kapak (data:) kaydedilmez; görsel dosya
  deposuna yüklenir (K-108), depo ayarlı değilse adres yazılır.

Hazırlama: `apps/zenweld-web/src/lib/server/video-worker.ts` (ffmpeg),
sıra `packages/db/src/video-jobs.ts`. Testler:
`tests/unit/anasayfa-videolari.test.ts`, `tests/db/panel-videolar.test.ts`,
`tests/e2e/anasayfa.spec.ts`, `tests/e2e/videolar.spec.ts`,
`tests/e2e-db/panel-videolar.spec.ts` (gerçek bir videonun yüklenip
hazırlanması ve parça parça sunulması dahil).

---

## 28. Teknik servis hesapları

**Kısaca:** Teknik servis paneline (`/teknik-servis`) yetkili servisler ve
merkez servis girer. Hesabı yönetici açar; kullanıcı adı ve şifreyle
girilir. Hesaplar ve oturum, site üyeliğinden ve yönetim panelinden
ayrıdır. Şifre ve yanlış deneme kuralları üyelikle aynıdır; oturum 12
saattir (KARARLAR K-131). Modülün bütünü:
[TEKNIK-SERVIS.md](TEKNIK-SERVIS.md).

**Hesap**

- **Türler:** Merkez Servis (Zenweld'in kendi servisi) ve Yetkili Servis.
  - Yetkili servis hesabı Bayiler'de türü "Yetkili Servis" olan bir kayda
    bağlanır. Bir servisin birden çok hesabı olabilir.
  - Merkez servis hesabı bayiye bağlanmaz; servis noktasının adı "Zenweld
    Merkez Servis"tir. Merkez servisin adresi, ili, ilçesi, telefonu ve
    konumu (enlem ve boylam birlikte) hesabında girilir; ilk aktif merkez
    servis hesabınınki servis noktası olarak kullanılır
    ([9](#9-servis-talebi); KARARLAR K-143).
- **Kullanıcı adı:** 3–32 karakter; küçük harf (a–z), rakam, nokta, tire,
  alt çizgi; harf ya da rakamla başlar. Kırpılıp küçük harfe çevrilerek
  saklanır ve karşılaştırılır; benzersizdir.
  - **Örnek:** " Ostim.Servis " → "ostim.servis". "os", "ostim servis",
    "şahin" kabul edilmez.
- **E-posta:** zorunlu ve geçerli olmalı; şifre sıfırlama bağlantısı bu
  adrese gider. Girişte sorulmaz. Benzersiz değildir: bir site üyesinin
  e-postasıyla aynı olabilir.
- **Yetkili kişi:** zorunlu.
- **Şifre:** en az 8 karakter (üyelikteki kural, K-94). İlk şifreyi
  yönetici verir; servis kendi panelinden değiştirir.
- Hesabı yalnızca yönetici açar, düzenler, askıya alır ve siler; serviste
  "Üye ol" yoktur.

**Kim giriş yapabilir**

- Hesap **aktif** olmalı (askıda değil).
- Yetkili servis hesabında bağlı bayi Bayiler'de hâlâ "Yetkili Servis"
  türünde olmalı. Bayi yayında (aktif) olmasa da hesap girer.
- Koşul bozulunca (askıya alma, bayinin türünün değişmesi) açık oturum da
  geçersiz olur.
- Bayi silinince teknik servis hesapları ve teknisyenleri de silinir.

**Giriş**

- Hesap yoksa da şifre yanlışsa da tek mesaj: "Kullanıcı adı ya da şifre
  hatalı." Site üyesinin ya da yöneticinin bilgileri burada kabul edilmez;
  servis hesabı da siteye ve yönetim paneline giremez.
- Şifre doğru ama hesap giriş yapamaz durumdaysa: "Hesabınız kapalı. Lütfen
  Zenweld ile iletişime geçin."
- Veritabanı modunda bir hesaba aynı adresten 15 dakikada 10 yanlış şifre
  girilirse o adresten 15 dakika, bütün adreslerden toplam 50 yanlışta
  hesaba herkese 15 dakika giriş yapılamaz: "Çok fazla deneme yapıldı. 15
  dakika sonra tekrar deneyin." Olmayan kullanıcı adı da aynı sayılır
  (üyelikteki kural ve örnek: [16](#16-üyelik-ve-oturum); K-183).
- Girişten sonra `?next=` yalnızca `/teknik-servis` ile başlayan bir
  adresse oraya gidilir; yoksa panelin ana sayfasına.

**Oturum**

- Teknik servis oturumu site ve yönetim paneli oturumlarından ayrıdır;
  birinden çıkmak diğerlerini etkilemez.
- Veritabanı modunda oturum yalnızca sunucunun okuyabildiği çerezdedir
  (`zw_servis`) ve girişten **12 saat** sonra biter; kullanıldıkça uzamaz.
  - **Örnek:** 09:00'da giren servis 21:00'da yeniden giriş yapar.
- Geçerli oturum yoksa panel sayfaları sunucuda gönderilmez; giriş
  sayfasına yönlendirilir.

**Şifre değiştirme (panel › Hesabım)**

- Mevcut şifre doğru olmalı; yeni şifre en az 8 karakter ve tekrarıyla aynı
  olmalı. Oturum açık kalır; veritabanı modunda hesabın diğer oturumları
  kapanır.
- Yönetici panelden yeni şifre verirse hesabın bütün oturumları kapanır,
  yanlış şifre kilidi her adreste kalkar (kullanıcı adı değiştiyse eski ve
  yeni adın sayaçları).

**Şifre sıfırlama (veritabanı modu)**

- "Şifremi unuttum"da **kullanıcı adı** yazılır; hesap olsa da olmasa da
  aynı mesaj çıkar.
- Hesap giriş yapabilir durumdaysa kayıtlı e-postasına tek kullanımlık
  bağlantı gider; 1 saat geçerlidir. Aynı hesap için 15 dakikada en fazla
  bir bağlantı; yeni bağlantı eskisini geçersiz kılar (üyelikteki kural,
  K-95).
- Yeni şifre belirlenince hesabın bütün oturumları kapanır, yanlış şifre
  sayacı ve kilit sıfırlanır.
- E-posta "Şifre Sıfırlama" türüyle yazışmalara bağlantısız kaydedilir
  (K-116).
- Demo modunda e-posta gitmez; aynı mesaj çıkar.

**Teknisyenler**

- Teknisyen giriş yapmaz; servis iş kaydında seçilen bir isimdir.
- Servis noktasına bağlıdır (yetkili serviste bayi, merkez serviste
  hiçbiri), hesaba değil.
- Ad zorunludur; aynı serviste aynı ad iki kez olmaz (Türkçe büyük/küçük
  harf farkı gözetilmez). Aynı ad başka serviste olabilir.
- Pasif teknisyen yeni kayıtta seçilemez ve serviste listelenmez.
- Teknisyenleri bugün yalnızca yönetici düzenler.

**Servise giden bilgi:** Giriş yapmış hesap için tarayıcıya şifre özeti
gitmez; kullanıcı adı, yetkili kişi, e-posta, servis noktasının adı ve
yeri ile aktif teknisyenlerin adları gider.

Kod: `packages/data/src/service-accounts.ts` (kurallar, mesajlar),
`packages/auth/src/service-context.tsx` (tarayıcı),
`packages/auth/src/server/service.ts` (giriş, oturum, şifre),
`packages/db/src/admin-service.ts` (panel),
`packages/store/src/repo/service-accounts.ts` (demo modu). Testler:
`tests/unit/teknik-servis.test.ts`, `tests/db/teknik-servis.test.ts`,
`tests/e2e/teknik-servis.spec.ts`, `tests/e2e-db/teknik-servis.spec.ts`.

---

## 29. Makine seri numaraları

**Kısaca:** Satılmış her makinenin seri numarası, Zenweld'den çıkış tarihi
ve alıcısı SAP satış kayıtlarından okunur ve sistemde arka planda tutulur
(online ve fiziki satışların hepsi SAP'tadır). Alıcının bayi mi son
kullanıcı mı olduğu SAP kaydında yazar; site tahmin etmez. Okunan kayıt
sitedeki ürünle ve bayiyle kendiliğinden eşleşir. Kayıtlar panelden
eklenmez, düzenlenmez, silinmez; canlıda panelde ekranı yoktur, demoda
salt okunur listelenir (KARARLAR K-132). Garanti kaydı ve Fatura Kontrol
bu kayıtları sonraki adımlarda kullanacak. Modülün bütünü:
[TEKNIK-SERVIS.md](TEKNIK-SERVIS.md).

**Kayıt**

- Bir seri numarası bir kez bulunur (büyük/küçük harf, boşluk ve İ/I farkı
  gözetilmez; K-178). Seri numarası boşlukları atılıp büyük harfe
  çevrilerek saklanır (garanti kaydındaki kuralla aynı, [10](#10-garanti)).
- Alanlar: seri numarası, SAP kalem kodu ve adı, sitedeki ürün, Zenweld'den
  çıkış tarihi (belge tarihi), belge numarası, alıcının adı ve vergi
  numarası, alıcının türü, bayi, site sipariş numarası.
- **Alıcının türü:** Bayi ya da Son kullanıcı. "Son kullanıcı" Zenweld'in
  makineyi doğrudan sattığı müşteridir (sitede ya da fiziki satışla);
  garanti kaydında bu makineler için fatura istenmeyecek (K-133). Türü
  belli olmayan kayıt yoktur.

**Okuma (SAP)**

- SAP ekibi SAP'nin veritabanında satış kayıtlarını içeren bir görünüm
  (view) hazırlayacak; site oradan okuyacak. Görünüm hazır olana kadar
  okuma işi aynı bilgileri taşıyan bir deneme dosyasını okur (depo
  stoğundaki gibi, [20](#20-zenweld-depo-stoğu)). Aşağıdaki kurallar ikisi
  için de aynıdır.
- Deneme dosyası: ilk satır başlık, sonra makine başına bir satır. Ayraç
  noktalı virgül, virgül ya da sekme: ilk satırda en çok geçen işaret.
  Tırnak içindeki ayraç ve satır sonu hücreye aittir. Bayi stok dosyası ve
  depo stoğu deneme dosyası da aynı kuralla okunur. Başlık:
  `seri;kod;ad;tarih;belge;alici;vkn;siparis;tur`. **Seri**, **kod** ve
  **tur** zorunludur; sütunların sırası serbesttir. Başlıkta büyük/küçük
  harf, Türkçe harf ve boşluk farkı gözetilmez ("Seri No", "Kalem Kodu",
  "Belge Tarihi", "Sipariş No", "Alıcı Türü" de okunur).
- **Alıcının türü** her satırda yazar: "bayi" ya da "son kullanıcı"
  ("müşteri" de son kullanıcı sayılır; büyük/küçük harf farkı gözetilmez).
- Okuma **bütün olarak** kabul ya da reddedilir. Şunlarda hiçbir kayıt
  yazılmaz:
  - Hiç satır yok: "Dosyada hiç seri numarası yok."
  - Başlıkta seri, kod ya da tür sütunu yok.
  - Bir satırda seri numarası ya da kalem kodu boş.
  - Bir satırın tarihi okunamıyor. Tarih `30.11.2026`, `30/11/2026` ya da
    `2026-11-30` yazılır; boş olabilir.
  - Bir satırda alıcının türü boş ("ZW-1: alıcı türü boş (bayi ya da son
    kullanıcı).") ya da tanınmıyor ("ZW-1: alıcı türü okunamadı
    (ihracat).").
- **Okuma kayıt silmez.** Okumada olmayan seri numarası yerinde kalır
  (satış geçmişi kaybolmaz). Yeni seri numarası eklenir, var olanın
  bilgileri okunanla güncellenir, değişmeyen yazılmaz.
- Aynı seri numarası okumada birden çok satırda gelirse (iade edilip
  yeniden satılan makine) **tarihi en yeni** satır geçerlidir.
- Kalem kodu boşluksuz ve büyük harfle, vergi numarası yalnızca
  rakamlarıyla, site sipariş numarası büyük harfle saklanır.

**Ürün eşleşmesi**

- Kalem kodu sitedeki ürünü depo stoğundaki kod kuralıyla bulur
  ([20](#20-zenweld-depo-stoğu), K-72): seçeneksiz üründe ürün kodu,
  seçenekli üründe seçeneğin kodunun SAP karşılığı.
- Kod tek bir seçeneği gösteriyorsa seçenek de kaydedilir; aynı SAP
  kalemini paylaşan seçeneklerde (yalnızca torç uzunluğu farklı) seçenek
  belli değildir, yalnızca ürün kaydedilir.
- Kod sitede hiçbir ürünle eşleşmiyorsa kayıt **eşleşmeyen**dir (ör. sitede
  satılmayan eski model). Ürün siteye eklenince (ya da ürün kodu
  düzeltilince) bir sonraki okumada kendiliğinden eşleşir.

**Alıcı ve bayi**

- Alıcının türü okunandır; SAP'ta değişirse bir sonraki okumada kayıtta da
  değişir. Yanlışsa SAP'ta düzeltilir.
- Alıcı **bayi** ise kayıt Bayiler'deki bayiye VKN'yle bağlanır: alıcının
  vergi numarası Bayiler'deki tek bir bayinin VKN'siyse o bayi. VKN hiçbir
  bayide yoksa ya da aynı VKN birden çok bayide varsa (şubeler) bayi
  bağlanmaz; alıcı SAP'taki adıyla durur.
- Alıcı **son kullanıcı** ise bayi yoktur (VKN'si bir bayininkiyle aynı
  olsa da).
- **Örnek:** Okumada türü "bayi", VKN'si 3900000031 olan alıcı; Bayiler'de
  bu VKN "Ostim Kaynak Ekipmanları"nda → o bayiye bağlı. Türü "son
  kullanıcı" olan, fiziki satışla alınmış makine (site sipariş numarası
  yok) → Son kullanıcı.

**Eşleşmenin yenilenmesi:** Her okumada, okumada gelmeyen eski kayıtların
eşleşmesi de yeniden hesaplanır: siteye sonradan eklenen ürün ve
Bayiler'e sonradan girilen VKN kendiliğinden bağlanır. Değişmeyen kayıt
yazılmaz.

- **Örnek:** Bir bayinin VKN'si Bayiler'e sonradan girildi. Bir sonraki
  okumada alıcısı o VKN'li bayi olan bütün kayıtlar o bayiye bağlanır.

**Bayinin VKN'si:** Bayiler'de isteğe bağlı alandır; yazılırsa sağlaması
tutan 10 haneli VKN (şahıs firmasında 11 haneli T.C. kimlik no) olmalıdır
([10](#10-garanti) › VKN sağlaması): "Vergi kimlik numarası geçersiz: 10 haneli VKN (şahıs firmalarında 11 haneli T.C. kimlik no) olmalı; haneleri kontrol edin." Sitede gösterilmez; yalnızca seri numarasındaki
alıcıyı bayiyle eşlemek için kullanılır.

Kod: `packages/data/src/serials.ts` (okuma ve eşleşme kuralları),
`packages/data/src/network-rules.ts` (bayi VKN),
`packages/db/src/serials.ts` (SAP okuma işi). Testler:
`tests/unit/seri-numaralari.test.ts`, `tests/db/seri-numaralari.test.ts`,
`tests/e2e/seri-numaralari.spec.ts`, `tests/e2e-db/seri-numaralari.spec.ts`.
Zamanlanmış okuma: [SUNUCU.md › 11](SUNUCU.md#11-sap).

---

## 30. Yedek parça ve maliyet listesi

**Kısaca:** Yedek parçanın kodu, adı, fiyatı (KDV dahil) ve kullanıldığı
modeller tutulur; her modelin patlak şeması olabilir. Talebi üstlenen
servis değiştirdiği parçayı şemadan seçip talebin maliyet listesine
ekler; değişim nedeni sabit listeden zorunludur (KARARLAR K-140, K-141,
K-147, K-148). Parça listesi ve şema numaraları Excel'le, şema görseli
dosyayla panelden yüklenir; numaranın yeri panelde görsele tıklanarak
işaretlenir (K-151). Bugünkü parça ve şema semboliktir
([TEKNIK-SERVIS.md](TEKNIK-SERVIS.md)).

**Parça ve şema**

- Parça kodu benzersizdir (büyük/küçük harf farkı gözetilmez; `i` ile `I`
  aynı harf sayılır, Türkçe büyütme kullanılmaz: kayıtlı `Kit-i1` ile
  dosyadaki `KIT-I1` aynı parçadır); Excel yüklemesinde parça bu kodla
  bulunur.
- Bir parça birden çok modelde kullanılabilir; bir modelin birden çok
  şeması olabilir.
- Şemadaki her numara listedeki bir parçaya bağlıdır; numaranın yeri
  görselin genişliğinin ve yüksekliğinin yüzdesiyle tutulur (0–100, iki
  hane). Yeri işaretlenmemiş numara şemada gösterilmez; görseli
  yüklenmemiş şema servise gösterilmez.
- **Örnek (sembolik, K-147):** her makinede "Dijital panel", kod
  YP-0001, 1.000 ₺ (KDV dahil); örnek veride tek şema var (ForceMIG 200;
  K-176), "1" numarası bu parçadır.

**Excel'le yükleme** (panel; K-147)

- Dosya `.xlsx` (ilk sayfa) ya da `.csv` (`;`, `,` ya da sekme), en fazla
  5 MB ve 5.000 parça. Sütunlar: **Parça Kodu**, **Parça Adı**, **Fiyat
  (KDV dahil)**, **Modeller**. Başlık ilk 10 satırda aranır; sütun sırası,
  büyük/küçük harf ve Türkçe karakter farkı önemsiz. Şablon panelden
  indirilir (CSV).
- **Modeller:** sitedeki ürün kodu ya da ürün adı; birden çoksa virgül ya
  da noktalı virgülle.
- **Fiyat:** Excel sayısı ya da Türkçe yazım ("1.250,50", "2.750").
- **Eşleşme parça koduyla** (büyük/küçük harf farkı gözetilmez): yeni kod
  eklenir; var olan parçanın adı, fiyatı ve modelleri dosyadakiyle
  değişir (kimliği ve şemadaki numaraları korunur). **Dosyada olmayan
  parça silinmez.**
- Satır hataları satır numarasıyla gösterilir: parça kodu ya da adı boş,
  fiyat okunamadı, model yok ya da bulunamadı, aynı parça kodu iki kez.
  **Hatalı satır varsa hiçbir satır yazılmaz.**
- Önizleme yüklemeden önce "<N> yeni parça, <N> güncellenecek, <N>
  değişmeyecek" der; değişen yoksa yükleme düğmesi kapalıdır.
- Maliyet listesindeki eski satırlar değişmez (fiyat eklendiği andaki
  fiyattır).
  - **Örnek:** "yp-0001;Dijital panel;1.100;ZW-…" satırı YP-0001'in
    fiyatını 1.100 ₺ yapar; "YP-0050;Fan;350,50;…" yeni parça ekler.

**Patlak şema** (panel; K-151)

- **Şema adı** zorunlu, en fazla 120 karakter; bir modelde aynı adla iki
  şema olmaz (büyük/küçük harf ve fazla boşluk gözetilmez): "Bu modelde
  aynı adla bir şema var."
- **Görsel** panelden dosyayla yüklenir: JPG, PNG ya da WebP (PDF önce
  görsele çevrilir). Tarayıcıda küçültülür (uzun kenar en fazla 1.600
  piksel). Veritabanı modunda dosya deposuna yazılır (`/dosya/gorsel/…`;
  depo ayarlı değilse yükleme kapalı), demo modunda tarayıcı deposuna.
  Başka adres (dış site, belge) kabul edilmez: "Şema görseli yüklenemedi;
  JPG, PNG ya da WebP dosyası seçin."
- **Numara** 1–999 tam sayı, yalnızca rakamla yazılır ("0x10", "1e2"
  numara sayılmaz); bir şemada tekrar edemez ("<N> numarası bu
  şemada zaten var."); bir şemada en çok 300 numara.
- Numaranın **parçası o modelin parça listesinde** olmalı: "<kod> bu
  modelin parça listesinde yok; önce parça listesinde modele ekleyin."
- **Yer:** "Yerini işaretle" sonrası görsele tıklanan nokta; görselin
  dışına taşmaz. Görsel varken eklenen numaranın yeri hemen işaretlenmeye
  başlar.
- Şema numaralarıyla birlikte silinir; servisin maliyet listesindeki
  satırlar değişmez.

**Şema numaralarını Excel'le yükleme** (panel; K-151)

- Dosya parça listesindekiyle aynı biçimde (`.xlsx` ya da `.csv`, en fazla
  5.000 satır). Sütunlar: **Model** (ürün kodu ya da adı), **Şema Adı**,
  **Numara**, **Parça Kodu**. Şablon panelden indirilir (CSV). Önce parça
  listesi yüklenmelidir.
- Modelde o adla şema yoksa **görselsiz açılır**; numara varsa parçası
  dosyadakiyle değişir (**yeri korunur**), yoksa yeri işaretlenmemiş
  olarak eklenir. **Dosyada olmayan şema ve numara silinmez.**
- Satır hataları satır numarasıyla: model boş ya da bulunamadı, şema adı
  boş, numara 1–999 değil, parça kodu boş ya da bulunamadı, parça bu
  modelin parça listesinde yok, aynı şemada aynı numara iki kez.
  **Hatalı satır varsa hiçbir satır yazılmaz.**
- Önizleme "<N> yeni şema, <N> numara eklenecek, <N> numaranın parçası
  değişecek, <N> değişmeyecek" der ve açılacak şemaları sayar.
  - **Örnek:** "ZW-…;Gövde;1;YP-0001" satırı o modelde Gövde şeması
    yoksa şemayı açar ve 1 numarasını Dijital panele bağlar; görseli ve
    numaranın yeri panelden girilir.

**Maliyet listesine parça ekleme**

- Yalnızca talebin atandığı ve talebi üstlenmiş servis ekler; talep
  Servis üstlendi, İnceleniyor ya da İşlemde olmalıdır. Aksi halde:
  "Bu talep size atanmamış." / "Parça yalnızca üstlendiğiniz ve bitmemiş
  talebe eklenir."
- Parça, talepteki makinenin modelinde kullanılıyor olmalıdır: "Bu parça
  talepteki makinenin modelinde kullanılmıyor."
- Adet 1–99 tam sayı.
- **Değişim nedeni zorunludur** (sabit liste, K-141): "Değişim nedenini
  seçin." "Diğer" seçilirse açıklama zorunlu: "“Diğer” nedeni için
  açıklama yazın." Açıklama en fazla 300 karakter.
- Satıra parçanın kodu, adı ve **eklendiği andaki fiyatı** kopyalanır;
  fiyat sonradan değişse de satır değişmez. Ekleyen ("<servis noktası> ·
  <yetkili kişi>") ve an da yazılır. Model ve seri numarası talepten
  bellidir.
- Satırı aynı servis, talep bitmeden silebilir.
- **Tutar** = birim fiyat × adet; **toplam** satırların tutarlarının
  toplamı (KDV dahil, kuruşa yuvarlanır).
  - **Örnek:** 2 adet Dijital panel: 2 × 1.000 ₺ = 2.000 ₺.

**Nedenin garantiye etkisi (örnek; K-148)**

- Her nedenin yanında "Garanti kapsamında", "Garanti kapsamı dışında" ya
  da "Garantiyi bozar" yazar. Bu sınıflandırma **şimdilik örnektir**:
  üretim hatası, başka parçadan etkilenme, önleyici değişim ve diğer
  kapsamda; yetkisiz müdahale garantiyi bozar; diğerleri kapsam dışı.
  Sahibinin listesi gelince değişir.
- Ücrete etkisi (garantili işte müşteriden alınmaz; parça bedeli
  servisin hakedişine eklenir, K-149) 5. aşamada uygulanacak.

**Kim görür**

- Talebi üstlenen servis ekler ve siler; başka servisler ve bitmiş talep
  yalnızca görür.
- Panelde Servis Kayıtları'nda liste salt okunur görünür.
- Müşteri bugün görmez (garanti dışı işte ücret onayıyla gelecek).
- Rapor (7. aşama): müşteri ücreti reddederse değişmeyen parça sayılmaz
  (K-148).

Kod: `packages/data/src/spare-parts.ts` (nedenler, garantiye etki,
kurallar, toplam), `packages/data/src/spare-parts-import.ts` (Excel'le
yükleme), `packages/data/src/schematics.ts` (patlak şema ve numaralarının
Excel'le yüklenmesi), `packages/data/src/seed/spare-parts.seed.ts`
(sembolik örnek), `apps/zenweld-web/src/components/service/CostList.tsx`,
`apps/zenweld-web/src/components/service/Schematic.tsx`; sunucu:
`packages/db/src/spare-parts.ts`, `packages/db/src/admin-schematics.ts`.
Testler: `tests/unit/yedek-parca.test.ts`, `tests/unit/patlak-sema.test.ts`,
`tests/db/yedek-parca.test.ts`, `tests/e2e/yedek-parca.spec.ts`,
`tests/e2e-db/yedek-parca.spec.ts`.

---

## 31. Servis fiyat listeleri

**Kısaca:** Teknik servisin ücretleri panelde, Teknik Servis › Fiyat
Listeleri'nde tutulur: işçilik işlem başına, kurulum modele göre, yol
ücreti tek bir km fiyatı. Tutarlar TL, KDV dahil (KARARLAR K-135, K-146,
K-150). Fiyatların servis işinde kullanılması (maliyet listesi, ücret
onayı, hakediş) 5. aşamadadır ([TEKNIK-SERVIS.md](TEKNIK-SERVIS.md)).

**İşçilik (işlem başına)**

- Her işlemin adı, **müşteri fiyatı** (garanti dışı işte müşteriye
  yansır) ve **servis hakedişi** (servise ödenir; garantili işte Zenweld
  öder) vardır.
- Ad zorunlu, en fazla 120 karakter; aynı ad iki kez olmaz (boşluk ve
  Türkçe büyük/küçük harf farkı gözetilmez): "Bu adla bir işlem var."
- Pasif işlem yeni işte seçilemez.
- İleride işçilik modele ve işleme göre değişebilir (sahibine
  sorulacak).

**Kurulum (modele göre):** Ekipmanlar'daki her makine için müşteri
fiyatı ve servis hakedişi. Girilmemiş modelde fiyat yoktur.

**Yol ücreti**

- Tek bir km fiyatı, bütün servislerde aynı (K-146); müşteriye yansıyan
  ve servise ödenen aynıdır.
- Km gidiş-dönüş sayılır; yalnızca servis müşterinin adresine gittiğinde
  çıkar (yerinde yapıldığını servis belirler). Müşteri makineyi servise
  getirirse ya da kargoyla gönderirse çıkmaz; garantili işte Zenweld öder.
- Km'yi sistem Google Maps ile hesaplayacak: müşterinin adresinden servis
  noktasına karayolu, kurallara uyan en kısa rota (K-150; 5. aşama).
  Anahtar gelene kadar servis tek yön mesafeyi elle yazar (K-153;
  [32](#32-i̇ş-kaydı-ve-tutarlar)).
  - **Örnek:** servis 42 km uzaktaysa ve km ücreti 15 ₺ ise yol ücreti
    2 × 42 × 15 = 1.260 ₺.

**Tutar yazımı:** Türkçe yazım okunur: "1.250,50" → 1.250,50 ₺; "2.750"
→ 2.750 ₺; "1250.5" → 1.250,50 ₺. Tutar 0 ya da daha büyük olmalı, en çok
iki kuruş hanesi: "Fiyatlar 0 ya da daha büyük bir tutar olmalı (en çok
iki kuruş hanesi)."

**Örnek değerler** (Zenweld'in fiyatları girilene kadar; canlıya
yüklenmez): Arıza tespiti 750 / 600 ₺, Kart değişimi işçiliği 1.500 /
1.200 ₺, Periyodik bakım 1.250 / 1.000 ₺, Kullanım eğitimi 1.000 / 800 ₺
(müşteri / hakediş); her makineye kurulum 2.000 / 1.600 ₺; km 15 ₺.

Kod: `packages/data/src/service-prices.ts`,
`apps/zenweld-web/src/app/yonetim/(panel)/fiyat-listeleri/`; sunucu:
`packages/db/src/admin-prices.ts`. Testler:
`tests/unit/fiyat-listeleri.test.ts`, `tests/db/fiyat-listeleri.test.ts`,
`tests/e2e/fiyat-listeleri.spec.ts`, `tests/e2e-db/fiyat-listeleri.spec.ts`.

---

## 32. İş kaydı ve tutarlar

**Kısaca:** Talebi üstlenen servis iş bitene kadar iş kaydını tutar:
teknisyen, tespit, işçilik süresi ve garanti kararı. Maliyet listesine
parçaların yanında işçilik, kurulum ve yol ücreti eklenir; her satırda
müşteriye yansıyan tutar ve servis hakedişi vardır. Kimin ödeyeceği garanti
kararına göredir (KARARLAR K-135, K-146, K-149, K-153; teknik servis 5.1).

**Kim değiştirir:** Yalnızca talebin atandığı ve talebi üstlenmiş servis;
talep Servis üstlendi, İnceleniyor ya da İşlemde olmalı. Aksi halde: "Bu
talep size atanmamış." / "İş kaydı yalnızca üstlendiğiniz ve bitmemiş
talepte değişir." Başka noktanın ve bitmiş talebin iş kaydı yalnızca
görünür; panelde Servis Kayıtları'nda salt okunur.

**İş kaydı:**

- **Teknisyen:** servis noktasının aktif teknisyenlerinden (Panel › Servis
  Hesapları); adı kayda kopyalanır. Sonradan pasif olan teknisyen eski
  kayıtta kalır. Listede yoksa: "Teknisyeni listeden seçin."
- **Tespit:** en fazla 1.000 karakter.
- **İşçilik süresi:** teknisyen saat ve dakika girer (yalnızca rakam;
  "1e2" gibi yazım okunmaz); 0–100 saat, dakika 0–59: "İşçilik süresi 0 ile 100 saat arasında olmalı."
- **Adımların süresi** kendiliğinden, talebin geçmişinden: talepten
  üstlenmeye (ilk üstlenme), üstlenmeden bitişe ve toplam.
  - **Örnek:** talep 08:00, üstlenme 09:30, tamamlanma 12:00 → 1 sa 30 dk,
    2 sa 30 dk, 4 sa.
- **Garanti kararı** (işin tamamı için): "Garantili" ya da "Garanti dışı".
  "Garantili" yalnızca şunlar sağlanınca seçilir; aksi halde seçenek
  kapalıdır ve nedeni yazar:
  - makinenin garantisi geçerli (sorgulamada "Garantili"; fatura kontrolde,
    süresi dolmuş, geçersiz ya da kaydı yoksa olmaz): "Makinenin garantisi
    geçerli değil; iş garantili seçilemez.";
  - bütün parçaların değişim nedeni "garanti kapsamında" (örnek
    sınıflandırma, K-148): "<parça> (<neden>): garanti kapsamı dışında; iş
    garantili seçilemez." ("garantiyi bozar" nedeninde de aynı).
- İş garantili seçiliyse garanti kapsamı dışındaki nedenle parça eklenmez:
  "İş garantili seçili; bu neden garanti kapsamında değil. Önce iş kaydında
  garanti kararını “Garanti dışı” yapın."

**Ücret satırları** (birim tutarlar eklendiği andaki fiyat listesinden
kopyalanır; [31](#31-servis-fiyat-listeleri); TL, KDV dahil):

- **İşçilik:** Fiyat Listeleri'ndeki aktif işlemlerden, adet 1–99.
  Pasif işlem seçilemez: "İşlemi listeden seçin."
- **Kurulum:** modelin kurulum fiyatı; bir işte bir kez. Fiyatı
  girilmemiş modelde: "Bu modelin kurulum fiyatı girilmemiş; Zenweld'e
  bildirin."
- **Yol:** servis müşterinin adresine gittiyse; tek yön mesafe yazılır
  (0'dan büyük, en fazla 2.000 km, en çok bir ondalık), **gidiş-dönüş**
  sayılır. Km ücreti müşteri ve hakedişte aynıdır. Bir işte bir kez;
  değiştirmek için satır silinir. Google Maps bağlanınca mesafe
  kendiliğinden hesaplanacak (K-150, K-153).
  - **Örnek:** 35,5 km, km ücreti 15 ₺ → 71 km × 15 = 1.065 ₺.
- Satır iş bitene kadar silinir.

**Tutarlar** (kuruşa yuvarlanır):

- Satırın müşteri tutarı = birim müşteri fiyatı × adet; hakedişi = birim
  hakediş × adet.
- **Garanti dışı iş:** müşteriden alınacak = parçalar + ücretlerin müşteri
  tutarı; Zenweld servise ödemez.
- **Garantili iş:** müşteriden ücret alınmaz; Zenweld'in servise ödeyeceği
  = parçaların bedeli + ücretlerin hakedişi (parça yerine konmaz, bedeli
  hakedişe eklenir; K-149).
- Karar verilmediyse kimin ödeyeceği yazmaz.
  - **Örnek:** 2 adet Dijital panel (2.000 ₺), Arıza tespiti (750 / 600
    ₺), 35 km yol (70 km × 15 = 1.050 ₺): garanti dışında müşteri 3.800 ₺
    öder; garantili işte Zenweld servise 2.000 + 600 + 1.050 = 3.650 ₺
    öder.

**Ücret onayı** (garanti dışı iş; 5.2; K-153, K-154, K-167):

- **Onaya gönderme:** talebi üstlenen servis, iş "Garanti dışı" ve listede
  en az bir parça ya da ücret varken **Müşteriye onaya gönder** der.
  Aksi halde: "Ücret onayı yalnızca garanti dışı işte istenir; …" /
  "Maliyet listesi boş; önce parça ya da ücret ekleyin."
  - Liste o anki haliyle kopyalanır: her satırın adı, adedi (yolda km) ve
    müşteri tutarı; toplam = müşteriden alınacak. Hakediş gönderilmez.
  - Talep **Ücret onayı bekleniyor** olur. Bu sırada parça, ücret ve iş
    kaydı değişmez ("Liste müşterinin onayını bekliyor; bu sırada
    değiştirilemez."), durum değişmez, devredilmez; servis iptal
    edebilir.
- **Müşterinin kararı:** yalnızca bekleyen son listeye; Hesabım › Servis
  Taleplerim'de (kendi talebi) ya da durum sorgusunda (talep no ve
  telefonun son 4 hanesi). Eski ya da karar verilmiş listede: "Bu liste
  artık geçerli değil; sayfayı yenileyin."
- **Servis müşteri adına:** müşteri kararını telefonla ya da yüz yüze
  bildirdiyse servis **Müşteri onayladı** / **Müşteri reddetti** ile işler;
  nasıl bildirdiği seçilir (seçilmeden düğmeler kapalıdır; sunucu da
  "Müşterinin kararını nasıl bildirdiğini seçin." der). Kim, ne zaman,
  nasıl kaydedilir.
- **Onay:** talep **İşlemde** olur. **Ret:** talep **İnceleniyor**'a
  döner; servis listeyi değiştirip yeniden gönderebilir ya da **Onarmadan
  kapat** der.
- **Onarmadan kapat:** yalnızca son liste reddedilmişken. Talep **İptal**
  olur; neden kendiliğinden yazılır: "Müşteri ücreti reddetti; makine
  onarılmadan iade edildi." Müşteri bu nedeni görür. Tespit ücreti alınmaz.
- Gönderilen bütün listeler (reddedilenler de) kararlarıyla kayıtta kalır;
  değişiklik kaydında "Ücreti onaya gönderdi", "Ücret onaylandı", "Ücret
  reddedildi", "Onarmadan kapattı" yazar. Değişmeyen parça raporda
  sayılmaz (K-148).
- **Tamamlandı** (K-154, K-167): liste boşsa iş, garanti kararı ne
  olursa olsun ("Garanti dışı" seçili de olsa), onaysız tamamlanır;
  müşteriden ücret alınmaz. Liste doluysa garanti kararı verilmiş olmalı
  ("Tamamlamadan önce iş kaydında garanti kararını verin."). Garanti dışı
  işte son liste onaylanmış olmalı ("Garanti dışı işte liste müşteriye
  onaylatılmadan iş tamamlanamaz.") ve onaydan sonra liste değişmemiş
  olmalı ("Liste onaydan sonra değişti; tamamlamadan önce yeniden onaya
  gönderin."). Garantili iş onaysız tamamlanır.
  - **Örnek:** Arıza tespiti (750 ₺) onaylandı; servis sonra 10 km yol
    ekledi (300 ₺) → tamamlanmaz; yeni liste (1.050 ₺) onaylanınca
    tamamlanır.
  - **Örnek:** "Garanti dışı" seçildi, makinede arıza çıkmadı, listeye
    bir şey eklenmedi → onaysız tamamlanır, tutar 0. Onaylanan listeyi
    servis sonradan boşaltırsa da böyle.
- Veritabanı modunda üye olmayanın kararı durum sorgusunun yanlış deneme
  sınırına tabidir.
- **Geri çekilen liste** (kod incelemesi 6.4): karar verilmemiş liste,
  talep artık "Ücret onayı bekleniyor"da değilse (yönetici talebi
  tamamladı, iptal etti ya da başka servise atadı; servis yeni liste
  gönderdi) "geri çekildi" sayılır. Müşteri listeyi "Bu liste geri
  çekildi; sizden karar beklenmiyor." notuyla görür, karar düğmesi
  yoktur; panelde ve servis panelinde listenin yanında "Geri çekildi"
  yazar.
- **"Tamamlandı" e-postasındaki tutar:** "Onayladığınız tutar" yalnızca
  son liste onaylandıysa ve onaydan sonra değişmediyse yazılır. Yönetici
  işi onaysız ya da liste değiştikten sonra tamamladıysa (K-154) tutar
  yazılmaz.
  - **Örnek:** Müşteri 2.000 ₺'yi onayladı; servis listeye parça ekledi
    (2.500 ₺), yönetici işi tamamladı → e-postada tutar yazmaz (eskiden
    yanlışlıkla "2.000 ₺" yazıyordu).

Müşteriye "ücret onayınızı bekliyor" ve "talebiniz tamamlandı"
e-postaları gider ([Servis talebi › E-postalar](#9-servis-talebi);
5.3). **Sonra gelecek:** km'nin Google Maps ile hesaplanması (K-150,
K-153).

Kod: `packages/data/src/service-work.ts` (kurallar, tutarlar, süreler),
`packages/data/src/service-approval.ts` (ücret onayı, tamamlama),
`apps/zenweld-web/src/components/service/WorkRecord.tsx`,
`apps/zenweld-web/src/components/service/ChargeList.tsx`; demo:
`packages/store/src/repo/service.ts`; sunucu:
`packages/db/src/service-work.ts`, `packages/db/src/service-approval.ts`.
Testler: `tests/unit/is-kaydi.test.ts`, `tests/unit/ucret-onayi.test.ts`,
`tests/db/is-kaydi.test.ts`, `tests/db/ucret-onayi.test.ts`,
`tests/e2e/is-kaydi.spec.ts`, `tests/e2e/ucret-onayi.spec.ts`,
`tests/e2e-db/is-kaydi.spec.ts`, `tests/e2e-db/ucret-onayi.spec.ts`.

---

## 33. Panel ana sayfası: özetler

**Kısaca:** Panelin ana sayfasında iki sekme var: **Ana site** ve **Teknik
Servis** (K-157). İkisi de aynı dönemden beslenir ve değişimleri önceki
dönemle karşılaştırır. Hesap tek yerdedir: demo modunda tarayıcıda,
veritabanı modunda sunucuda çalışır; tarayıcıya yalnızca sonuç gider
(müşterinin adı yalnızca "Son siparişler"de; e-posta, telefon ve adres
hiç gitmez).

### Dönem

- Seçenekler **Gün, Hafta, Ay, Yıl**; hepsi "son 1". Varsayılan **Ay**.
  Eski seçim (Bugün, 7/30/90 gün) Ay olur.
  - **Gün:** şimdiki saat dahil son 24 saat; saatlik.
  - **Hafta:** bugün dahil 7 gün; günlük.
  - **Ay:** geçen ayın aynı gününden sonraki gün ile bugün arası; günlük.
    O ay kısaysa ayın son günü sayılır.
  - **Yıl:** bu ay dahil 12 ay; aylık.
- Günler Türkiye saatiyle 00:00'da başlar (sunucu UTC'de çalışsa da).
- **Önceki dönem:** aynı uzunlukta, hemen önceki dönem; Yıl'da bir yıl
  öncesinin aynı ayları. Önceki dönemin yalnızca **şimdiki anın
  karşılığına kadarki** kısmı sayılır; süren gün tam bir günle
  karşılaştırılmaz.
  - **Örnek:** 7 Kasım 10:00'da Ay seçili: dönem 8 Ekim – 7 Kasım (31
    gün), önceki dönem 7 Eylül 00:00 – 7 Ekim 10:00.
  - **Örnek:** Yıl seçili, 7 Kasım 2026 10:00: dönem Aralık 2025 – Kasım
    2026, önceki dönem Aralık 2024 – 7 Kasım 2025 10:00.
- **Değişim:** sayı ve tutarlarda yüzde; oranlarda iki oranın farkı
  (puan). Önceki dönemde kayıt yoksa (ya da değer 0'sa) değişim yazılmaz:
  "Önceki dönemde kayıt yok". Yeşil iyi, kırmızı kötü yönde değişimdir;
  süre ve iade oranında artış kötüdür. Gelen talep, garantili iş oranı ve
  tutarlarda değişim iyi ya da kötü sayılmaz (gri).

### Ana site

- **Ciro:** iptal edilmeyen siparişlerin müşteriden tahsil edilen toplamı
  (KDV ve vade farkı dahil). Siparişin tarihi oluşturulduğu an.
- **Sipariş:** iptal hariç. **Ortalama sepet:** ciro ÷ sipariş.
- **İade oranı:** dönemde açılan iade talebi ÷ dönemdeki sipariş.
  - **Örnek:** 4 sipariş, 1 iade talebi → %25.
- **Yeni üye:** bireysel ve kurumsal; yöneticiler sayılmaz.
- **Teklif kazanma oranı:** dönemde gelen tekliflerden kazanılan ÷
  (kazanılan + kapanan). Huni: gelen → incelenen (Yeni olmayan) → teklif
  verilen (Gönderildi + Kazanıldı + Kapandı) → kazanılan; "yanıt bekleyen"
  = Gönderildi.
  - **Örnek:** 2 kazanılan, 1 kapanan, 1 gönderildi → %67.
- **Ürün grubuna göre ciro** ve **en çok satan ürünler:** satırların tutarı
  (birim fiyat × adet, KDV dahil, kupon öncesi; kargo ve vade farkı
  hariç). Grubu
  olmayan ürün "Diğer". En çok satan: ciroya ya da adede göre ilk 8.
- **Ödeme yöntemi:** kart tek çekim / kart taksitli / havale-EFT; sipariş
  sayısı ve tutarı; taksit sayısına göre dağılım.
- **Kupon:** kuponlu sipariş sayısı, siparişlerdeki payı, toplam indirim,
  en çok kullanılan 5 kod.
- **Tekrar alan müşteri:** dönemde sipariş veren üyelerden, dönemin sonuna
  kadar toplam iptal edilmemiş siparişi birden çok olanların oranı.
  Hesabını silmiş üyenin siparişleri (üye bağı boş) sayılmaz.
  - **Örnek:** dönemde 2 üye sipariş verdi; biri ağustosta da almıştı,
    ötekinin eski siparişi iptal → %50.
- **İllere göre sipariş:** teslimat iline göre, ilk 8.
- **İşlem bekleyenler** (dönemden bağımsız, şu an): ödeme bekleyen ve
  hazırlanacak sipariş, yeni teklif, iade talebi (Yeni + İnceleniyor),
  onay bekleyen yorum, yeni mesaj, yeni bayilik başvurusu, hiçbir online
  satıcıda stoğu olmayan aktif ürün.

### Teknik Servis

Teknik servis modülünün analizi (7. aşama; K-135); yalnızca Zenweld görür,
servis panelinde yoktur.

- **Gelen talep:** dönemde açılan talepler (site formu ve servisin açtığı
  kayıtlar). **Açık iş:** tamamlanmamış ve iptal edilmemiş (şu an).
  **24 saattir yanıtsız:** servise atanalı 24 saati geçmiş, üstlenilmemiş
  ya da reddedilmemiş (şu an).
- **Süreler** talep detayındakiyle aynı hesaplanır
  ([32](#32-i̇ş-kaydı-ve-tutarlar)):
  - **Üstlenme:** talepten ilk üstlenmeye; dönemde üstlenilen talepler.
    Servisin kendi açtığı kayıt (hiç atanmadı) sayılmaz.
  - **Tamir:** ilk üstlenmeden tamamlanmaya; dönemde tamamlanan işler.
- **Tutarlar** dönemde tamamlanan işlerin maliyet listesinden (TL, KDV
  dahil): **Zenweld hakediş** = garantili işte parça bedeli + ücretlerin
  hakedişi; **müşteriden alınacak** = garanti dışı işte parça + ücretlerin
  müşteri tutarı. **Garantili iş oranı:** garanti kararı verilmiş
  tamamlanan işlerde garantili olanların payı.
- **Kapanan işler:** tamamlandı, onarılmadan kapandı (ücreti reddedildi;
  iptal sayılır ama ayrı gösterilir, K-153) ve diğer iptaller; kapandığı
  ana göre.
- **Açık işler hattı:** şu an durumlara göre: servis atanmadı, servisin
  yanıtı bekleniyor, servis üstlendi, inceleniyor, ücret onayı bekleniyor,
  işlemde.
- **Servis noktaları:**
  - Atanan: dönemde noktaya yapılan atama (otomatik ya da yönetici).
  - Üstlenme oranı: atamadan sonra noktanın ilk yanıtı "üstlendi" olanlar
    ÷ (üstlenen + reddeden). Yanıtlanmamış atama oranda sayılmaz.
  - Ortalama yanıt: atamadan noktanın yanıtına.
  - Tamamlanan, ortalama tamir ve hakediş: dönemde tamamlanan, talebi o
    noktada olan işler. Açık ve yanıtsız: şu an.
  - **Örnek:** Talep önce Ankara'ya atandı, 3 saatte reddedildi; Konya'ya
    atandı, 1 saatte üstlendi → Ankara: 1 atama, %0, 3 sa; Konya: 1
    atama, %100, 1 sa.
- **Teknisyenler:** dönemde tamamlanan işlerde iş kaydındaki teknisyen;
  iş sayısı, girilen işçilik süresinin toplamı ve iş başına ortalaması.
  Aynı adlı iki teknisyen farklı noktalardaysa ayrı sayılır.
- **Parça değişimleri** (K-140, K-148, K-156):
  - Dönemde **tamamlanan** işlerin maliyet listesinden: model × parça ×
    neden, nedenin garantiye etkisiyle (K-148'deki örnek sınıflandırma).
  - "Kaç kez" **iş sayısıdır**: aynı işte aynı parça birden çok adet ya da
    birden çok satır olsa da bir kez sayılır.
  - İptal edilen, onarılmadan kapanan ve bitmemiş işlerin parçaları
    sayılmaz.
  - **Örnek:** 1. işte 2 adet dijital panel (üretim hatası), 2. işte 1
    dijital panel (üretim hatası) ve 1 fan (toz) → dijital panel 2 iş, fan
    1 iş.
  - Ayrıca bütün modellerde en çok değişen 8 parça ve nedenlere göre iş
    sayısı.
- **Modele göre arıza:** dönemde açılan **onarım** talepleri ve modelin
  bütün talepleri; **satılan makine** = o modelin seri numarası kayıtları
  (SAP satış kayıtları; K-132); **100 makinede** = onarım ÷ satılan × 100.
  Seri numarası kaydı yoksa oran "—". İlk 10 model.
  - **Örnek:** 1 onarım talebi, 4 satılmış makine → 25.
- **Ücret onayı:** dönemde müşteriye gönderilen listeler: onaylanan,
  reddedilen, bekleyen; onaylanan tutar; ortalama karar süresi
  (gönderimden karara); onarılmadan kapanan iş.
- **Garanti kayıtları:** dönemde yeni kayıt; Fatura Kontrol bekleyen ve
  müşteriden yeni fatura beklenen (şu an); dönemde onaylanan ve
  reddedilen (karar anına göre).
- **Talep nedenleri ve iller:** dönemde açılan talepler; bir talepte
  birden çok neden olabilir.

Kod: `apps/zenweld-web/src/lib/admin-stats.ts` (dönem, Ana site),
`apps/zenweld-web/src/lib/service-stats.ts` (Teknik Servis); sunucu:
`packages/db/src/admin-dashboard.ts`. Testler:
`tests/unit/panel-ozeti.test.ts`, `tests/unit/servis-analizi.test.ts`,
`tests/db/panel-ana-sayfa.test.ts`, `tests/e2e/panel-ana-sayfa.spec.ts`,
`tests/e2e-db/panel-ana-sayfa.spec.ts`.

---

## 34. Force yetkilileri

**Kısaca:** Force bayisinin kartında, paneldeki sırayla en fazla 5 Force
yetkilisi görünür; ad soyad ve telefon zorunludur (KARARLAR K-164).

- Bir bayide **en fazla 5** Force yetkilisi olabilir.
- Her yetkilide **ad soyad** ve **telefon** zorunlu; telefon en az **10
  rakam** içermeli (boşluk, artı ve parantez sayılmaz). Görevi, WhatsApp,
  e-posta ve fotoğraf isteğe bağlı; e-posta yazılırsa geçerli olmalı.
  - **Örnek:** "0312 100 00 99" geçer; "0532 000" (7 rakam) geçmez.
- Hata, sorunlu ilk yetkilinin sırasıyla verilir: "2. Force yetkilisi: ad
  soyad ve telefon zorunludur."
- Sırayı panel belirler; sitede aynı sırayla gösterilir.
- Sitede yalnızca bayi **Force Bayi** işaretliyse görünür; işaret
  kalkınca liste silinmez, yalnızca görünmez.
- Fotoğraf yoksa ad soyadın baş harfleri gösterilir ("Ayşe Demir" → AD).
- Veritabanı modunda sunucu aynı kuralları denetler; başındaki ve
  sonundaki boşluklar atılır, boş alanlar kaydedilmez, kimliği olmayan ya
  da aynı kimlikli yetkiliye yeni kimlik verilir. Dosya deposu ayarlı
  değilken yüklenmiş fotoğraf kaydedilmez
  ([23](#23-yüklenen-dosyalar)).

Kod: `packages/data/src/network-rules.ts` › `forceContactsError`
(panel ve sunucu ortak), `packages/db/src/admin-network.ts`. Testler:
`tests/unit/force-yetkilileri.test.ts`, `tests/db/panel-bayi-agi.test.ts`,
`tests/e2e/force.spec.ts`, `tests/e2e-db/force.spec.ts`.
