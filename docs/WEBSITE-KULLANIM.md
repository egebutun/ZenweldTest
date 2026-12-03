# Website Kullanımı — Sitenin Özellikleri

Bu dosya ziyaretçinin ve üyenin sitede gördüğü her sayfayı ve özelliği tarif
eder: sayfada ne olduğu, hangi alanların zorunlu olduğu, hangi mesajların
çıktığı, bir işlem yapılınca ne olduğu. Tasarım (renk, yerleşim) anlatılmaz.

İlgili dosyalar:

- Panelde bu içeriklerin nasıl yönetildiği:
  [ADMIN-KULLANIM.md](ADMIN-KULLANIM.md)
- Fiyat, KDV, kampanya, taksit, stok ve e-posta kurallarının ayrıntısı:
  [IS-KURALLARI.md](IS-KURALLARI.md)
- Sunucu, ödeme, e-posta ve harita servisleri: [SUNUCU.md](SUNUCU.md)

Ekranlar ve kurallar demo modunda da veritabanı modunda da aynıdır.
**Demo notu** ile işaretli yerler yalnızca demo modunun sınırıdır (verinin
tarayıcıda durması gibi); "Veritabanı modunda" diye başlayan maddeler
sunucunun ek olarak ne yaptığını söyler. İki modun farkları:
[README](../README.md) › Demo ve veritabanı modu.

---

## İçindekiler

1. [Ortak davranışlar](#1-ortak-davranışlar)
2. [Sayfa çerçevesi: üst menü, alt bilgi, pencereler](#2-sayfa-çerçevesi)
3. [Anasayfa](#3-anasayfa)
4. [Katalog: bölüm, grup ve kategori sayfaları](#4-katalog)
5. [Ürün kartı](#5-ürün-kartı)
6. [Ürün sayfası](#6-ürün-sayfası)
7. [Bayi ve servis bulucu](#7-bayi-ve-servis-bulucu)
8. [Arama](#8-arama)
9. [Ürün Seçici](#9-ürün-seçici)
10. [Sepet](#10-sepet)
11. [Ödeme](#11-ödeme)
12. [Sözleşmeler](#12-sözleşmeler)
13. [Üyelik: giriş, kayıt, şifre, çıkış](#13-üyelik)
14. [Hesabım](#14-hesabım)
15. [Teklif Al](#15-teklif-al)
16. [İletişim, Bayilik Başvurusu, Servis Talebi](#16-formlar)
17. [Garanti](#17-garanti)
18. [Belgeler: MSDS, Kaynak Rehberi, Parti Sertifikaları](#18-belgeler)
19. [Kurumsal sayfalar: Hakkımızda, Satış Temsilcilerimiz, SSS](#19-kurumsal-sayfalar)
20. [Blog, Haberler, Etkinlikler](#20-blog-haberler-etkinlikler) (Videolar sayfası dahil)
21. [Yasal metinler](#21-yasal-metinler)
22. [Bulunamayan sayfa (404) ve hata sayfası](#22-bulunamayan-sayfa-404-ve-hata-sayfası)
23. [Arama motorları (SEO)](#23-arama-motorları-seo)
24. [Bütün sayfa adresleri](#24-bütün-sayfa-adresleri)
25. [Bilinen durumlar](#25-bilinen-durumlar)

---

## 1. Ortak davranışlar

- **Dil:** Site yalnızca Türkçedir; adreslerde dil öneki yoktur
  (`/urun/...`, `/ekipmanlar/...`).
- **Yayında olmayan içerik görünmez.** Panelde "yayında değil" yapılan ürün,
  blog yazısı, haber ve etkinlik listelerde, aramada, sepette, favorilerde ve
  teklif listesinde görünmez; adresi açılırsa 404 sayfası çıkar.
- **Eski link yönlendirmesi:** Linki panelde değiştirilen ürün, grup,
  kategori, blog yazısı, haber ve etkinliğin eski adresi yeni adrese gider.
  Bir ürünün seçeneğine dönüştürülen eski ürünün adresi o seçenekle açılır
  (ör. `/urun/<eski ürün>` → `/urun/<ürün>?secenek=4-m`; bugün örnek veride
  böyle bir ürün yok).
- **Üye bilgileri formlara dolu gelir:** Giriş yapmış üyede Teklif Al,
  Bayilik Başvurusu, Servis Talebi, Garanti Kaydı, ürün değerlendirmesi ve
  ürün destek sohbetinde ad, e-posta, telefon, şehir ve firma bilgileri
  hesaptan doldurulur; değiştirilebilir.
- **Form etiketleri alanlara bağlıdır:** Etikete tıklayınca alan seçilir;
  ekran okuyucu alanı etiketiyle okur. Ödeme yöntemi gibi düğme
  gruplarında etiket grubun adıdır.
- **KVKK notu:** Kişisel veri alan her formda "Kişisel verileriniz KVKK
  Aydınlatma Metni kapsamında işlenir." yazar; bağlantı `/yasal/kvkk`'ya gider.
- **Yasal bağlantılar yeni sekmede açılır:** Formlardaki yasal metin
  bağlantıları (KVKK, Kullanım Koşulları, Gizlilik, Garanti Koşulları) yeni
  sekmede açılır; doldurulan form kaybolmaz.
- **Bot tuzağı:** E-posta gönderen her formda ziyaretçinin görmediği bir alan
  vardır. Formu otomatik dolduran bot bu alanı da doldurur; o zaman sunucu
  e-posta göndermez ama bota başarılı gibi yanıt verir.
- **Form e-postaları:** Formlar `info@zenweld.com` adresine, bu adresten
  e-posta gönderir. Veritabanı modunda gönderici ve alıcılar türe göre
  panelden değişir (Müşteriler ve Servis › E-posta › Adresler; KARARLAR
  K-116). Bugün e-posta servisi (Resend) kurulu olmadığı için hiçbir
  e-posta gitmez; bu belgede "e-posta gider" diye anlatılanlar servis
  kurulunca geçerlidir ([SUNUCU.md](SUNUCU.md)).
  Hangi formun hangi bilgileri gönderdiği: [IS-KURALLARI.md](IS-KURALLARI.md).
  - Kaydı panelde tutulan formlar (sipariş, teklif, servis talebi, garanti,
    değerlendirme, üyelik) e-postanın sonucunu beklemez; kayıt her durumda
    yapılır.
  - E-posta formları (iletişim, bayilik): sitenin gerçek adresinde
    (`zenweld.com`) e-posta gidemezse ziyaretçiye hata gösterilir ve
    `info@zenweld.com`'a doğrudan yazması söylenir. Demo adresinde
    (vercel.app, bilgisayar) e-posta gitmese de form başarılı sayılır.
    Demo modunda form ulaşınca kayıt tarayıcıya da yazılır ve aynı
    tarayıcının panelinde görünür (KARARLAR K-109). Veritabanı modunda bu
    formlar veritabanına kaydedilir; kayıt yapıldıysa e-posta gitmese de
    hata gösterilmez.
  - Ürün destek sohbeti hata göstermez: soru her durumda kaydedilir;
    e-posta gitmezse "Mesajınız alındı. Acele bir durumsa…" notu çıkar.
  - **Demo notu:** Tarayıcının deposu doluysa Teklif Al, servis talebi,
    garanti kaydı ve Üye Ol kaydedilmez ve e-posta gitmez; formda
    "Gönderilemedi: tarayıcınızın deposu dolu, kayıt yapılmadı…" (Üye Ol'da
    "Üyelik oluşturulamadı: tarayıcınızın deposu dolu…") yazar.
    Değerlendirme formunun kendi mesajı vardır ([6](#6-ürün-sayfası)).
  - Veritabanı modunda teklif, servis talebi, garanti kaydı ve
    değerlendirmeyi sunucu kaydeder ve kuralları yeniden denetler; gönderilen
    her e-posta metniyle kayıt altına alınır ve panelde E-posta ›
    Yazışmalar'da görünür (`email_log`; K-116).
- **Form hataları (bütün formlarda aynı):** Giriş, Üye Ol, Ödeme, Teklif
  Al, İletişim, Bayilik Başvurusu, Servis Talebi, Servis Talebi Durumu,
  Garanti Kaydı, Garanti Sorgulama ve Fatura Kontrol'ün istediği yeni
  fatura formunda:
  - Gönderince bütün eksik ve hatalı alanlar birden gösterilir; tarayıcının
    kendi uyarı balonu çıkmaz.
  - Her alanın mesajı alanın altında yazar, alan işaretlenir. Mesaj alana
    bağlıdır: ekran okuyucu alana gelince adıyla birlikte okur.
  - Formun başında kısa bir özet çıkar ve ekran okuyucuya duyurulur:
    "Form gönderilmedi. İşaretli alanları düzeltin; ne yapılacağı alanın
    altında yazıyor."
  - İmleç ilk hatalı alana gider; alan ekranın ortasına gelir, üst menünün
    altında kalmaz.
  - Alan düzeltilince mesajı hemen kalkar; hepsi düzelince özet de kalkar.
    Henüz gönderilmemiş formda alan yazılırken mesaj çıkmaz.
  - Bir alana ait olmayan sorun (yanlış şifre, sunucunun cevabı, sepetteki
    stok ya da kupon sorunu, bulunamayan talep) özetin yerinde yazar ve
    imleç özete gider.
  - Alana özel mesajı olmayan zorunlu alanda "Bu alanı doldurun.", açılır
    listede "Listeden bir seçim yapın.", e-postada "Geçerli bir e-posta
    adresi girin." yazar. Seçilen fatura dosyası uygun değilse (tür, boyut)
    mesaj gönderimi beklemeden dosya alanının altında çıkar.
  - Ad, e-posta, telefon, firma ve adres alanları tarayıcının otomatik
    doldurmasına açıktır. Telefonda alan yazıları büyütmeye yol açmayacak
    boydadır (iPhone alana dokununca sayfayı büyütmez).
- **Klavyeyle kullanım:**
  - Sayfada ilk Tab'da sol üstte **İçeriğe atla** bağlantısı görünür
    (çerez bandı açıksa banttan sonra); Enter üst menüyü atlayıp sayfanın
    ana içeriğine gider.
  - Tab ile gelinen her düğme ve bağlantının çevresinde aynı odak
    çerçevesi çıkar (içte beyaz, dışta koyu iki çizgi): beyaz, koyu ve
    kırmızı zeminde görünür. Yazı alanlarında alanın kenarlığı belirginleşir;
    adet kutusunda bütün kutunun (−, adet, +) çevresinde çerçeve çıkar.
    Fareyle tıklayınca çerçeve çıkmaz (yazı alanları hariç).
  - **Pencereler** (arama penceresi, telefon menüsü, karşılama penceresi,
    Tanımlama Bilgisi Ayarları, sözleşme metinleri, Stoktaki Bayileri Gör ve
    sitedeki diğer açılır pencereler) aynı davranır: açılınca odak
    pencereye geçer (arama penceresinde arama kutusuna), Tab pencerenin
    içinde döner, **Esc** kapatır. Pencere açıkken arkadaki sayfa kaymaz,
    tıklanmaz, klavyeyle ve ekran okuyucuyla ulaşılmaz; pencere kapanınca
    odak pencereyi açan düğmeye döner. Pencerenin dışındaki karartılmış
    alana tıklamak da kapatır.
  - Ürün kartında fotoğraf ve ürün adı aynı sayfaya gider; klavyede ve ekran
    okuyucuda kartın tek bağlantısı ürün adıdır.
- **Dokunmatik ekranda** (telefon ve tablet, parmakla): Üst bar simgeleri
  (Menü, Ara, konum, sepet, hesap), telefon menüsünün satırları ve kapatma
  düğmesi, ürün kartındaki kalp, ürün adı ve adet kutusu (−, adet, +),
  sepetteki **Kaldır**, alt bilginin bağlantıları, bülten onay kutusunun
  satırı, KVKK bağlantısı ve sosyal medya simgeleri, İletişim
  sayfasındaki telefon ve e-posta bağlantıları en az 44 × 44 piksellik
  dokunma alanı taşır (görünen simge küçük kalabilir). Fareli bilgisayarda
  ölçüler değişmez. Üst menü tablette dokunmayla açılır
  ([Üst menü](#üst-menü-her-sayfada-sayfa-kaydırılırken-üstte-sabit));
  Force bayileri haritasında noktanın yanına dokunmak da o ili seçer
  ([Force Serisi](#force-serisi-force)).
- **Tarayıcıda tutulanlar:** Sepet, teklif listesi, çerez seçimi,
  karşılama penceresinin görülmesi ve giriş yapmamış ziyaretçinin
  favorileri ziyaretçinin tarayıcısında tutulur. **Demo notu:** Demo
  modunda oturum ve bütün site verisi de (ürünler, siparişler, üyeler…)
  tarayıcıdadır. Veritabanı modunda oturum, giriş yapmış üyenin adresleri,
  favorileri ve siparişleri sunucudadır (bkz. [Hesabım](#14-hesabım)).
- **Tarayıcının deposu kapalıysa** (ziyaretçi çerezleri/site verisini
  engellediyse; ör. iPhone'da "Tüm Çerezleri Engelle") site yine açılır. Bu
  bilgiler yalnızca sayfa açıkken hatırlanır: sayfa yenilenince sepet
  boşalır, karşılama penceresi ve çerez bandı yeniden çıkar. **Demo notu:**
  Demo modunda site verisi de sayfa yenilenince örnek veriye döner.
- **Bağlantıların önceden yüklenmesi:** Sitedeki bir bağlantının sayfası,
  ziyaretçi bağlantının üzerine gelince (masaüstü), dokununca (telefon) ya
  da klavyeyle bağlantıya gelince önceden indirilir; tıklanınca hızlı
  açılır. Ekranda görünen ama tıklanmayan bağlantıların sayfaları
  indirilmez (telefonda sayfa başına ~70–100 KB daha az indirme;
  SEO.md › 18, madde 9).
- **Görsellerin yüklenme sırası:** Sayfanın ilk ekranındaki görsel (kategori
  ve grup sayfasında ilk kart, ürün sayfasının ana fotoğrafı, haber kapağı,
  sayfa başlığındaki görsel) hemen ve öncelikli istenir; diğer görseller
  ekrana yaklaşınca yüklenir (SEO.md › 18, madde 16).

---

## 2. Sayfa çerçevesi

### Üst menü (her sayfada, sayfa kaydırılırken üstte sabit)

| Öğe | Davranış |
|---|---|
| Logo | Anasayfaya gider. |
| **FORCE** (ilk başlık, kırmızı) | Menüsü yoktur; tıklayınca [Force Serisi sayfası](#force-serisi-force) (`/force`) açılır. |
| **Ekipmanlar, Güvenlik, Aksesuarlar, Dolgu Metalleri** | Başlığa tıklayınca bölüm sayfası açılır; üzerine gelince mega menü açılır. Başlığın yanındaki ok düğmesi menüyü açıp kapatır (klavyeyle; 1536 px'ten dar ekranda yalnızca Tab ile gelince başlığın altında görünür). |
| **Destek ve Garanti** | Başlığa tıklayınca [Destek ve Garanti sayfası](#destek-ve-garanti-destek) (`/destek`) açılır. Üzerine gelince ya da yanındaki ok düğmesiyle (klavye) menü açılır: solda başlık, kısa açıklama ve **Tümünü Gör** (`/destek`); sağda iki kolonda, sembolleriyle ve kısa açıklamalarıyla: 1. kolon İletişim, Yetkili Bayi ve Servis Bul, Servis Talebi, Sık Sorulan Sorular; 2. kolon Garanti Kaydı, Garanti Sorgulama, Garanti Koşulları, İade ve Değişim (`/yasal/iade`). |
| **Keşfet** (en sonda) | Başlık bir sayfa açmaz; üzerine gelince, tıklayınca ya da Enter ile menü açılır. Solda "Keşfet" ve "Zenweld'i tanıyın; haberler, etkinlikler, rehberler ve belgeler tek yerde."; sağda üç başlıklı kolonda, sembolleriyle ve kısa açıklamalarıyla: **Kurumsal** (Hakkımızda, Satış Temsilcilerimiz, Bayimiz Olun), **Güncel** (Haberler, Etkinlikler, Blog, Videolar), **Diğer** (Ürün Seçici, Ultimate Kaynak Rehberi, MSDS, Parti Sertifikaları). "Tümünü Gör" yoktur. |
| **Ara** kutusu | Arama penceresini açar. Klavyede **⌘K / Ctrl+K** ile de açılır. |
| Konum simgesi | Yetkili Bayi ve Servis Ağı sayfasına gider. 375 px'ten dar telefonda ve 1024–1279 px arasında yoktur (logo ile Ara kutusu arasında yer kalsın diye; bayi bulucu Destek ve Garanti menüsünde de var). |
| Sepet simgesi | Sepete gider; sepetteki toplam adet rozetle yazar (99'dan fazlaysa "99+"). |
| Hesap simgesi | Girişliyse: ad soyad, e-posta, **Hesabım**, **Siparişlerim**, **Çıkış Yap** (çıkınca anasayfa). Girişsizse: **Giriş Yap**, **Üye Ol**. Simgeye tekrar basınca ya da **Esc** ile kapanır. Ekran okuyucu düğmeyi "Hesabım" (girişliyse "Hesabım (Ad)") diye okur. |

Sayfa değişince açık menüler kapanır.

**Bulunulan bölüm:** Ziyaretçinin bulunduğu sayfanın başlığı koyu yazılır ve
altında ince bir çizgi durur (FORCE'ta kırmızı, diğerlerinde koyu). Bölüm,
grup ve kategori sayfaları ile ürün sayfası ürünün bölümünü (ör. Ekipmanlar),
garanti, servis, iletişim, SSS, bayi bulucu ve İade ve Değişim Destek ve
Garanti'yi, Keşfet'teki sayfalar (blog yazıları, haberler, etkinlikler dahil)
Keşfet'i işaretler. Anasayfada ve menüde olmayan sayfalarda (sepet, Teklif
Al, arama) işaret yoktur. Ekran okuyucu işaretli başlığı "geçerli" diye
okur.

**Menüler dokunmatik ekranda** (tablet, 1024 px ve geniş, parmakla):
Üzerine gelme olmadığı için bölüm başlığına ve Destek ve Garanti'ye ilk
dokunuş sayfaya gitmez, menüyü açar; açık başlığa ikinci dokunuş başlığın
sayfasına gider. Bölüm sayfası menünün içinden de açılır (ürün menüsünde
grupların üstündeki **Tümünü Gör**, Destek ve Garanti'de soldaki **Tümünü
Gör**). Keşfet'e dokunmak menüyü açar ve kapatır. Fareyle tıklama eskisi
gibi doğrudan sayfaya gider.

**Fareyle menü:** Fare başlığın üzerinde kısa bir an (yaklaşık 0,1 sn)
durunca menü açılır; başlıkların üzerinden geçip giden fare menü açmaz.
Açık menüde başka bir başlığa geçip orada durunca menü kapanmadan içeriği
değişir; başlıktan panele çapraz inerken yoldaki başlığın üzerinden geçmek
menüyü değiştirmez. Fare menüden ve başlıklardan çıkınca menü yaklaşık
çeyrek saniye bekler, sonra kapanır (fare geri gelirse kapanmaz). Panel
kısa sürede (0,2 sn) açılır.

**Menü açıkken** (bütün üst menüler) sayfanın geri kalanı soluk görünür
(bulanık değildir). Soluk alana tıklanınca ya da **Esc** tuşuna basılınca
menü kapanır.

**Menüler klavyeyle:** Bölümlerde ve Destek ve Garanti'de başlığın
yanındaki ok düğmesi, Keşfet'te başlığın kendisi menüyü açar (Enter ya da
boşluk); düğme menünün açık ya da kapalı olduğunu ekran okuyucuya bildirir.
Menü açıkken sonraki Tab panelin ilk bağlantısına gider; panelin sonundan
Tab bir sonraki başlığa geçer ve menü kapanır, panelin başından Shift+Tab
düğmeye döner. Ürün menüsünde Tab bir grubu seçer, sonraki Tab o grubun
kategorilerine ve ürünlerine, grubun sonundan sonraki gruba gider. **Esc**
menüyü kapatır ve odak düğmeye döner; odak menünün dışına çıkınca menü
kapanır.

**Ürün mega menüsü** (bölüm başlığının üzerine gelince):

- Solda bölümün grupları vardır; grup adına tıklayınca grup sayfası açılır.
  Grupların üstündeki **Tümünü Gör** bölüm sayfasını açar (başlıkla aynı
  sayfa; tablette menüden bölüme gitmenin yolu).
- Grubun kategorileri, her birinin ürün sayısıyla listelenir (ürünü
  olmayan kategoride sayı yazmaz, "0" görünmez).
- Kategorinin üzerine gelince o kategorinin ilk 6 ürünü (görsel, ad ve ürün
  kartındaki gibi en fazla 3 öne çıkan özellik) ve **Tümünü Gör** görünür. Kategoride 6'dan fazla
  ürün varsa düğme "Tümünü Gör (N)" olur.
- Grup ve kategori, fare üzerinde kısa bir an durunca seçilir (ürünlere
  doğru çapraz inen fare yoldaki kategoriyi değiştirmez); klavyeyle ve
  tıklayınca beklemeden seçilir.
- 1280 px'ten dar ekranda (ör. 1024 px) gruplar ve kategoriler daha dar
  durur, ürünler iki sütundur ve öne çıkan özellikler gösterilmez; ürün
  adları kelime kelime alt alta kırılmaz.
- **Ürünü olmayan bölüm** (bugün Güvenlik, Aksesuarlar, Dolgu Metalleri;
  KARARLAR K-102, bölümler menüde kalır): ürün bölmesi ve sayılar yoktur.
  Solda gruplar, yanında seçili grubun kategorileri açıklamalarıyla
  (kategori sayfasına gider); altta "Bu bölümün ürünleri yakında
  eklenecek." notu, kısa açıklama ve **Bayiden Sorun**
  (`/yetkili-bayi-ve-servis-agi`) ile **Ekipmanlara Göz At**
  (`/ekipmanlar`) bağlantıları (boş kategori sayfasındaki yollarla aynı).
- Ürünü olan bölümde boş bir kategori seçilirse ürünlerin yerinde "Bu
  kategorideki ürünler yakında eklenecek." ve **Bayiden Sorun** yazar. Boş
  grupta "Bu grupta henüz kategori yok." yazar.
- Gruplar ve kategoriler panelde verilen sırayla dizilir. Menüdeki ürünler
  kayıt sırasıyla gelir; Sıra numarası menüde kullanılmaz.

**Mobil menü:** Telefonda menü simgesinden yandan açılan çekmecedir. Aynı
menüler aynı sırada açılıp kapanır; en üstteki FORCE açılmaz, doğrudan
`/force`'a gider. Bölümlerde ve Destek ve Garanti'de
(`/destek`) "Tümünü Gör", bölümlerde tıklanabilir grup başlıkları vardır.
Menü, bulunulan bölüm açık olarak açılır; bölümün başlığı ve sayfanın
menüdeki bağlantısı (ürün sayfasında ürünün kategorisi) koyu ve solunda
çizgiyle işaretlidir.
Keşfet'te Kurumsal, Güncel, Diğer başlıkları görünür; Destek ve Garanti'nin
iki listesi başlıksız alt alta durur. Semboller ve açıklamalar telefonda
gösterilmez. Menü bir penceredir ([Klavyeyle kullanım](#1-ortak-davranışlar)):
açıkken arkadaki sayfa kaymaz, **Esc** ya da karartılmış alana dokunmak
kapatır.

### Alt bilgi (her sayfada)

- **Beş sütun:** Üst menüyle aynı sırada Destek (İletişim, Yetkili Bayi ve
  Servis Bul, Servis Talebi, Sık Sorulan Sorular), Garanti (Garanti Kaydı,
  Garanti Sorgulama, Garanti Koşulları), Kurumsal, Güncel, Diğer (üst
  menüdekiyle aynı bağlantılar; İade ve Değişim yalnızca Politikalar &
  Yasal'da).
- **Politikalar & Yasal:** 11 yasal metin sütun olarak değil, alttaki gri
  şeritte durur. Geniş ekranda (768 px ve üstü) başlığın altında sarılan tek
  satırdır; telefonda "Politikalar & Yasal" başlığı kapalı gelir, dokununca
  liste açılır (alt bilgi iki ekran boyunda olmasın). Adlar panelden
  değişebildiği için kayıtlı başlıklardan okunur; sırası
  [21. bölümdeki](#21-yasal-metinler) gibidir.
- **İletişim:** Logo, merkez ofisin adresi, telefon ve e-posta; telefon `tel:`, e-posta
  `mailto:` bağlantısıdır, ayrı satırlardadır (dokunmatik ekranda 44 px
  yüksekliğinde) (örnek veride
  İstanbul, +90 212 549 61 86, `info@zenweld.com`). Sosyal medya bağlantıları
  yeni sekmede açılır: Instagram, YouTube, LinkedIn, TikTok (adresi boş
  olan gösterilmez). Hepsi panelden (Mağaza Ayarları › Şirket ve İletişim;
  KARARLAR K-105) değişir.
- **Bülten kaydı:**
  - "Kampanya ve yeni ürün duyuruları" başlığı ve kısa bir açıklama; altında
    e-posta kutusu (başlıkla adlandırılır), **Abone Ol** düğmesi ve "Zenweld'den bülten ve pazarlama
    e-postaları almayı kabul ediyorum" onay kutusu vardır. Kutu boş gelir;
    işaretlenmeden kayıt yapılmaz: "Bülten kaydı için onay kutusunu
    işaretleyin."
  - Gönderince "Teşekkürler! Bültenimize kaydoldunuz." yazar.
  - **Bülten kaydı bugün hiçbir yere gönderilmez ve saklanmaz.** Bilerek
    `info@zenweld.com`'a gönderilmiyor; bir bülten servisi seçilince
    bağlanacak.
- **Telif satırı:** "© <yıl> ZENWELD. Tüm hakları saklıdır."; yıl kendiliğinden
  güncellenir.

### Karşılama penceresi

- **Ne zaman çıkar:** Site ilk açıldığında, yaklaşık yarım saniye sonra.
  Ziyaretçi çerez bandında henüz seçim yapmadıysa pencere bekler ve seçim
  yapıldıktan yaklaşık yarım saniye sonra açılır; çerez bandıyla aynı anda
  görünmez. Hesabım sayfalarında ve panelde çıkmaz.
- **İçerik:** Kaynakçı animasyonu, logo, "Zenweld'e Hoş Geldiniz" başlığı,
  kısa tanıtım metni ve iki bağlantı: **Keşfetmeye Başla** (`/ekipmanlar`),
  **Bayi Bul** (bayi haritası).
- **Kapatma:** Kapat düğmesi, Esc tuşu ya da pencere dışına tıklama.
- **Klavye:** Pencere açılınca klavye odağı pencereye geçer; Tab pencerenin
  içinde döner, arkadaki sayfaya geçmez. Pencere kapanınca odak önceki
  yerine döner.
- **Tekrar görünme:** Kapatıldıktan sonra o tarayıcı sekmesi açık kaldıkça
  tekrar çıkmaz; sekme kapanıp yeniden açılırsa yine gösterilir.

### Çerez bandı

- **Ne zaman çıkar:** İlk ziyarette sayfanın altında görünür. Karşılama
  penceresi bu sırada açılmaz (yukarıda). Klavyeyle gezen ziyaretçi ilk
  Tab'da banda gelir.
- **Metin:** Tek cümle: "Sitenin çalışması için gerekli olanları
  kullanırız; analiz ve reklam amaçlı olanları yalnızca onayınızla
  kullanırız." Bağlantı: **Çerez Politikası** (yeni sekme).
- **Düğmeler:**
  - **Tümünü Reddet** ve **Tümünü Kabul Et**: aynı görünüşte ve aynı
    boyda; telefonda yan yana.
  - **Tanımlama Bilgisi Ayarları:** Şimdilik yalnızca "Çerez tercihleri
    yakında buradan ayarlanabilecek." yazan bir pencere açar. Pencere
    bandın üstünde açılır; Kapat ya da Esc yalnızca bu pencereyi kapatır,
    bant yerinde kalır ve odak düğmeye döner.
- **Seçimin saklanması:** Seçim ziyaretçinin tarayıcısına kaydedilir ve aynı
  tarayıcıda bir daha sorulmaz. Başka cihazda, gizli sekmede ya da tarayıcı
  verisi silinince yeniden sorulur.
- **Analiz ve reklam kodları:** Bugün sitede yok. Eklenirse yalnızca
  "Tümünü Kabul Et" seçilmişse yüklenmelidir.

---

## 3. Anasayfa

Yukarıdan aşağıya bölümler (KARARLAR K-47):

1. **Tanıtım alanı:** Sayfalar yana kayar. Sayfaların hepsi panelden
   yönetilir (Panel › Anasayfa Tanıtım; KARARLAR K-45): sıra, sekme adı,
   başlık, metin, maddeler, etiketler, görünüm, görsel, düğmeler, yayın
   tarihi ve ekranda kalma süresi (başlangıçta 7 sn). Sitede yalnızca
   yayında ve yayın tarihi içindeki sayfalar görünür (kurallar:
   [IS-KURALLARI.md › 25](IS-KURALLARI.md#25-anasayfa-tanıtım-alanı)).
   Başlangıçtaki üç sayfa:
   - **Zenweld** (fotoğraf arka planlı): atölye fotoğrafı, Zenweld'i ve
     farkını anlatan başlık ve metin, üç madde (Yerinde yetkili servis,
     Hızlı yedek parça, Uzman teknik destek); **Ürünleri Keşfet**
     (`/ekipmanlar`) ve **Zenweld'i Tanıyın** (`/hakkimizda`). Metin
     örnektir; sahibi panelden girecek.
   - **Force Serisi** (ürün · koyu atölye): ForceMIG 200 fotoğrafı, arka
     planda "FORCE"; tek düğme: **Force Serisini İncele** ([Force Serisi
     sayfası](#force-serisi-force), `/force`).
   - **Jasic Lazer** (ürün · teknik çizim): Jasic lazer kaynak makinesi
     fotoğrafı, arka planda "LAZER", etiketler Lazer Kaynak · Lazer
     Temizleme · Lazer Markalama; **Lazer Makinelerini İncele**
     (`/ekipmanlar/lazer-makineleri`) ve **Teklif Al**.
   - Alttaki sekmelerde (01 Zenweld · 02 Force Serisi · 03 Jasic Lazer)
     ilerleme çizgisi dolunca sonraki sayfa gelir; sekmeye ya da
     **‹ / ›** oklarına tıklanınca o sayfa açılır. Fare tanıtım alanının
     üzerindeyken ya da klavyeyle içindeyken durur. Telefonda parmakla
     sağa-sola kaydırılır. Tek sayfa varsa sekmeler ve oklar yoktur;
     görünen sayfa yoksa tanıtım alanı görünmez.
   - Okların yanındaki **Durdur** düğmesi sayfaların dönmesini ve
     sürekli hareketleri (kıvılcımlar, süzülen ürün, ürünün arkasındaki
     ışık) durdurur; düğme **Oynat** olur, basınca kaldığı yerden
     sürer. Tek sayfada da Durdur düğmesi vardır. Tanıtım alanı ekranda
     değilken (sayfa aşağı kaydırılınca) hepsi kendiliğinden durur;
     kıvılcımlar yalnızca görünen sayfada döner.
   - Telefonda sekmelerde yazı yoktur (yalnızca çizgi); sayfanın sekme adı
     (ör. "Force Serisi") başlığın üstünde yazar. Telefonda etiketler
     gösterilmez.
   - Sayfanın ana başlığı (arama motorları için) "Zenweld Kaynak Makineleri
     ve Plazma Kesme Sistemleri"dir; ekranda görünmez.
2. **Güven şeridi:** Sabit yazılar; kaymaz, sekiz bilgi birlikte görünür.
   Hiçbir veriye ya da panel
   ayarına bağlı değildir, değişmesi için kodda düzenlenir
   (`packages/i18n/src/tr.ts` › `home.trust.items`): "29+" yetkili bayi ve
   servis noktası, "25" şehirde satış ve servis, "+12 ay" online kayıtla
   ücretsiz garanti uzatma, "12 taksit" kredi kartına taksit, "₺5.000"
   üzeri siparişlerde ücretsiz kargo, "14 gün" iade hakkı, "Havale & Kredi
   Kartı & Vadeli & Çek" ödeme seçenekleri, "2 ofis" İstanbul · İzmir.
   Sayıların kontrolü: [YAPILACAKLAR.md](YAPILACAKLAR.md) › Anasayfa.
3. **Ne arıyorsunuz?** Kategori kartları; ürün listesi yoktur.
   - Ekipmanlar bölümünün kategorileri, panelde verilen sırayla (önce
     grup, sonra kategori): ürün sayısı (yayındaki ürünler), görsel ve ad.
     Kart kategori sayfasına gider.
   - Kart görseli: kategoride fotoğrafı olan ilk ürünün fotoğrafı; yoksa
     kategorinin çizimi. Lazer Kaynak Makineleri'nde Jasic fotoğrafı
     kullanılır.
   - Altında Güvenlik, Aksesuarlar ve Dolgu Metalleri kartları: grup
     adları ve kategori sayısı; bölüm sayfasına gider.
4. **Force Serisi:** Model Serisi "Force" olan yayındaki ürünler; kategori
   sayfasındaki Model Serisi filtresinde "Force" seçilince çıkan ürünlerle
   aynıdır.
   - Koyu bant. Serinin adı ve açıklamasının yanında "Seride N makine"
     (yayındaki Force ürünü sayısı) ve **Force Serisini İncele** düğmesi
     ([Force Serisi sayfası](#force-serisi-force), `/force`). "Tümünü Gör"
     yoktur.
   - Çok geniş ekranda (1280 px ve üstü) bu bilgiler solda bir sütunda,
     ürünler sağda: bir ekranda 3 kart. Daha dar ekranda bilgiler üstte,
     ürünler altta tam genişlikte.
5. **Jasic Lazer Ürünleri:** Markası Jasic olan yayındaki ürünler.
   - Açık bant. Başlığın yanında (telefonda altında) ortaklık notu:
     "2012'den beri" ve "Shenzhen Jasic'in Türkiye'deki yetkili
     distribütörü ve OEM çözüm ortağıyız."; altında "Tümünü Gör"
     (`/ekipmanlar/lazer-makineleri`).
   - Kartlar ekrana sığdığında (geniş ekranda 4 ürün) şeridin bütün
     genişliğini paylaşır; boş yer kalmaz.
   - Seriye ya da markaya ürün eklenince kendiliğinden girer; ürün yoksa
     bölüm görünmez (Force için de aynı).
6. **Kampanyalı Ürünler (Hot Sale):**
   - Kampanyası **şu an geçerli** olan ürünler, en yüksek indirim önce, en
     fazla 12 tane.
   - Kampanya başlayınca ürün buraya kendiliğinden girer, bitince çıkar.
   - Şeridin başında koyu bir özet kutusu: "En yüksek indirim", en yüksek
     indirim oranı (ör. %25), "N üründe sınırlı süreli fiyat" ve "Tümünü
     Gör" (`/ekipmanlar`). Kutu bir kart yeri kaplar ve şeritle birlikte
     kayar. Telefonda (768 px altı) kutu yoktur; aynı bilgi başlığın
     altında tek satırdır ("En yüksek indirim %25" ve "Tümünü Gör").
   - Kampanyalı ürün yoksa bölüm görünmez.
7. **Ürün seçici bandı:** "Hangi kaynak makinesi size uygun?" ve **Teste
   Başla!** (`/urun-secici`).
8. **Bayi ve servis haritası:** "Size En Yakın Zenweld Bayi ve Yetkili
   Servisini Bulun" başlığıyla bayi bulucunun anasayfa hali
   ([7. bölüm](#7-bayi-ve-servis-bulucu)).
9. **Videolar** (başlık panelden; bugün "Gerçek İşler, Gerçek Kaynak";
   KARARLAR K-125):
   - Video kütüphanesinde (Panel › Videolar) yayında ve "Anasayfada
     göster" işaretli videolar (YouTube Shorts ya da kendi videomuz;
     kendi videomuz sunucuda hazırlanması bitince), paneldeki sırayla
     yan yana dik kartlar olarak durur.
   - **Video ve ürün kartı yan yana:** Ürünü olan her videonun sağına
     yapışık o ürünün kartı durur; ikisi tek parçadır ve birlikte kayar.
     Kartta ürünün fotoğrafı, adı, öne çıkan özellikleri (geniş ekranda),
     fiyatı (kampanyada indirimli fiyat ve üstü çizili normal fiyat),
     **favorilere ekle** (kalp), adet kutusu ve **Sepete Ekle** düğmesi
     ([5. Ürün kartı](#5-ürün-kartı)'ndaki gibi: seçenekli üründe hızlı
     seçim penceresi açılır; stokta yoksa STOKTA YOK) bulunur. Fotoğrafa ya da
     ada tıklanınca ürün sayfası açılır. Videonun altında ayrıca ürün
     satırı yoktur.
   - Geniş ekranda ortada bir çift (video + ürün kartı), iki yanda
     komşu çiftlerin ucu; tablet ve telefonda da ortadaki çift tam görünür.
     Ortadaki çift renkli, yanlardakiler soluk. Soluk çiftin ürün kartı
     ortaya gelene kadar kullanılmaz (tıklanmaz, klavyeyle ve ekran
     okuyucuyla atlanır); yandaki videoya tıklamak çifti ortaya getirir.
   - Ürünü olmayan videolar (Genel sekmesi) tek başına durur: geniş
     ekranda 5, tablette 3, telefonda 1 kart (yanlarda komşuların ucu);
     ortadaki kart daha uzun ve renkli, yanlardakiler kısa ve soluk.
   - Ok, nokta, yandaki karta tıklama ya da telefonda parmakla kaydırma
     bütün şeridi tek parça yana kaydırır; yeni ortadaki çift (ya da kart)
     renklenir. Liste sonsuz döner: sondan sonra baştaki gelir, uçtan yeni
     kart girer.
   - Altta her video için bir nokta ve **Önceki video** / **Sonraki video**
     okları.
   - Sayfa açılırken yalnızca kapak resmi yüklenir; oynatıcı ve video
     yüklenmez. Kapak, panelde seçilmişse o görsel; yoksa YouTube'un en
     yüksek çözünürlüklü kapak resmi (önce Shorts'un dik kapağı, yoksa
     1280×720, o da yoksa 480×360) ya da kendi videomuzun kapak karesi
     ([IS-KURALLARI.md › 27](IS-KURALLARI.md#27-videolar)).
   - Ortadaki kartta **Oynat**'a basılınca video oynar: YouTube videosu
     YouTube'un çerezsiz oynatıcısıyla (`youtube-nocookie.com`), kendi
     videomuz tarayıcının oynatıcısıyla (geniş ekranda 1080p, telefonda
     720p; ileri sarılabilir, tam ekran açılır). Başka videoya geçilince
     oynatıcı kapanır.
   - Ürün yayında değilse ya da silinmişse video ürünsüz görünür (Genel
     sekmesinde, ürün kartı olmadan).
   - **Kategori sekmeleri:** Videolar ürünlerinin kategorisine göre
     ayrılır; sekmeler menüdeki sırayla (bölüm, grup, kategori), kısa adla
     (ör. "MIG (GMAW) Gazaltı", "Plazma Kesim", "Lazer Kaynak"). "Tümü" sekmesi yoktur;
     açılışta ilk sekme seçilidir. Ürünü olmayan ya da ürünü yayında
     olmayan videolar en sondaki **Genel** sekmesindedir. Tek grup varsa
     sekmeler görünmez. Sekme değişince şerit baştan başlar.
   - Altta **Tüm videolar →** Videolar sayfasını seçili sekmenin
     kategorisiyle açar (`/videolar?kategori=<kategorinin linki>`).
   - Gösterilecek video yoksa bölüm görünmez.
10. **Neden Zenweld?** Beş madde: Sanayinin Tercihi, Ödüllü Marka, Kolay
   Destek, Garanti Sorgula, Yetkili Bayi ve Servis Ağı; sonda **Zenweld'i
   Tanıyın** kutusu (`/hakkimizda`). Madde açıklamaları yer tutucudur
   (lorem ipsum). Sıra numarası yoktur.
   - İlk üç madde bilgi kutusudur: tıklanmaz, üzerine gelince değişmez.
   - **Garanti Sorgula** (`/garanti/sorgulama`) ve **Yetkili Bayi ve
     Servis Ağı** (`/yetkili-bayi-ve-servis-agi`) bağlantıdır: başlığın
     yanında ok vardır, üzerine gelince kutu koyulaşır.
11. **Müşterilerimiz Ne Diyor?**
    - Panelde "anasayfada göster" işaretlenmiş, onaylı ve ürünü yayında
      olan değerlendirmeler, en fazla 10 tane.
    - Kartta puan, başlık, yorum, yazan ve ürün adı vardır.
12. **Kurumsal teklif ve bayilik** (yan yana iki kart):
    - "Kurumsal alım mı yapacaksınız? Vadeli ödeme ve çek ile ödeme
      seçenekleri için satış ekibimizden teklif alın." → **Teklif Al**.
    - "Birlikte çalışalım — Zenweld Bayisi Olmak İster misiniz?" →
      **Bayilik Başvurusu**.
13. **Sık Sorulan Sorular ve Blog** (yan yana): ilk 6 soru (açılır-kapanır,
    "Tümünü Gör" `/sss`) ve en yeni 3 blog yazısı (kapak, kategori, başlık,
    tarih; "Tümünü Gör" `/blog`).

**Ürün ve yorum şeritleri:** Force Serisi, Jasic Lazer, Hot Sale ve
yorumlar kendiliğinden kaymaz. Ziyaretçi parmakla (ya da izleme
yüzeyiyle) yana kaydırır veya şeridin altındaki **Önceki** / **Sonraki**
düğmeleriyle bir ekran ilerler; kartlar her duruşta sol kenara oturur.
Altındaki ince çizgi şeridin ne kadarının görüldüğünü ve nerede olunduğunu
gösterir. Her ürün ve yorum şeritte bir kez yer alır (tekrar edilmez).
Kartlar ekrana sığıyorsa (ör. geniş ekranda Jasic'in 4 ürünü,
Kampanyalı Ürünler'in özet kutusu ve 4 ürünü) şerit sabit bir sıradır:
kartlar genişliği paylaşır, sağda boş yer kalmaz; düğme ve çizgi
görünmez. Bir ekrandaki kart sayısı: ürün şeritlerinde telefonda 1,
640 px'ten 2, 768 px'ten 3, 1024 px'ten 4, 1280 px'ten 5 (Force'ta
1280 px'ten 3, yanında seri sütunu); yorumlarda 1, 2, 2, 3, 4.
Telefonda yandaki kartın ucu görünür.
Klavyeyle karttaki düğme ve
bağlantılara gelindiğinde kart görünür alana gelir ve yerinde durur.
İşletim sisteminde "hareketi azalt" seçiliyse tanıtım alanı kendiliğinden
dönmez, hiçbir şey hareket etmez (Durdur düğmesi de görünmez); düğmeler
şeridi yumuşak kaydırma yerine doğrudan ilerletir.

---

## 4. Katalog

Katalog dört seviyelidir: **bölüm › grup › kategori › ürün**.

| Seviye | Adres | Sayfada ne var |
|---|---|---|
| Bölüm | `/ekipmanlar`, `/guvenlik`, `/aksesuarlar`, `/dolgu-metalleri` | Bölümün grupları kart olarak |
| Grup | `/ekipmanlar/kaynak-makineleri` | Grubun kategorileri kart olarak |
| Kategori | `/ekipmanlar/kaynak-makineleri/mig-gazalti-kaynak-makineleri` | Kategorinin ürünleri; varsa filtreleri; sayfa başına 24 ürün, fazlası `/sayfa/2`'de (filtreler korunur, filtre değişince 1. sayfa) |
| Ürün | `/urun/<ürün-linki>` | Ürün sayfası (kısa ve kalıcı adres; ürün başka kategoriye taşınsa da değişmez) |

Her seviyede üstte konum satırı (ör. Ekipmanlar › Kaynak Makineleri ›
...) vardır.

**Bölüm sayfası:**

- **Üst kısım:** Başlık ve sabit bir açıklama. Örnek: "Zenweld lazer ve kaynak
  makinelerini inceleyin, size en yakın yetkili bayiden satın alın."
- **Grup kartı:**
  - Görsel, grup adı, "N ürün" ve grubun kategorilerinin adları.
  - Düğme: **Kategorileri Gör**.
  - Grubun görseli yoksa ilk kategorinin, "Önerilen" sıradaki ilk ürününün
    fotoğrafı kullanılır.

**Grup sayfası:**

- **Üst kısım:** Grup adı ve açıklaması. Açıklama panelde boş bırakılmışsa
  kategori adlarından otomatik oluşturulur.
- **Kategori kartı:**
  - Görsel (yoksa kategorinin ilk ürününün fotoğrafı), ad, "N ürün" ve kısa
    açıklama.
  - Düğme: **Ürünleri İncele**.
- **Tanıtım metni:** Kartların altında "<Grup> Hakkında" başlığıyla, panelde
  yazıldıysa görünür.

**Kategori sayfası:**

- **Üst kısım:** Kategori adı ve kısa açıklaması.
- **Ürünler:** Ürün kartları ([5. bölüm](#5-ürün-kartı)).
- **Sırala:**
  - **Önerilen** (varsayılan): Panelde verilen Sıra numarası; eşit
    numaralılar ada göre, numarası olmayanlar en sonda.
  - **Fiyat (artan)** ve **Fiyat (azalan):** Müşterinin göreceği fiyatla, yani
    kampanya uygulanmış haliyle.
  - **İsme göre (A-Z):** Türkçe alfabe sırasıyla.
  - **En yeniler:** Ürünün eklenme tarihine göre.
- **Filtreler** (filtresi olan kategoride; bugün ekipmanların 8 alt
  kategorisi, KARARLAR K-76):
  - Sıralamanın altında her filtre bir başlık (ör. "Model Serisi") ve
    değerlerinin işaret kutularıdır, paneldeki sırayla.
  - Değerin yanında, seçilirse kalacak ürün sayısı yazar ("Evomig (3)").
    Sayısı 0 olan değer soluktur ve seçilemez; seçili değer her zaman
    kaldırılabilir.
  - Hiçbir ürüne eşlenmemiş filtrenin (bugün Çalışma Modu, Fiziki Yapı,
    Lazer Tipi) değerleri sayısızdır; seçilebilir ama liste değişmez.
  - Değeri olmayan filtre (bugün Şebeke Voltajı, Amper, Güç) görünmez.
  - Seçim sayfa adresine yazılır (`?model-serisi=evomig&calisma-modu=puls`);
    link paylaşılınca ya da ürün sayfasından geri dönülünce aynı seçimle
    açılır. Kurallar: [IS-KURALLARI.md](IS-KURALLARI.md) › 19.
  - Filtresi olmayan kategoride yalnızca sıralama vardır.
- **Ürün sayısı ve sıfırlama:** "N ürün" yazar; **Filtreleri Temizle**
  sıralamayı varsayılana döndürür ve filtre seçimini kaldırır.
- **Telefonda:** Sıralama ve filtreler, "Filtreler (N)" düğmesiyle açılan
  bir pencerede durur; penceredeki düğme "N ürün" yazar ve pencereyi kapatır.
- **Boş kategori:** Filtre sütunu, sıralama ve telefondaki Filtreler düğmesi
  gösterilmez. "Bu kategorideki ürünler yakında eklenecek." yazar; altında
  **Bayiden Sorun** (bayi ve servis ağı) ve **Ekipmanlara Göz At**
  bağlantıları çıkar. Ürünü olmayan kategori ve grup kartları (Güvenlik,
  Aksesuarlar, Dolgu Metalleri) "0 ürün" yerine "Yakında" yazar, soluk
  görünür.
- **Filtreye uyan ürün yoksa:** "Seçtiğiniz filtrelere uyan ürün yok." ve
  **Filtreleri Temizle** düğmesi.
- **Tanıtım metni:** En altta "<Kategori> Hakkında", panelde yazıldıysa
  görünür.

**Kurallar:**

- Bir kategori yalnızca kendi grubunun adresinde açılır. Başka bir grubun
  altından yazılan adres 404 verir; her sayfanın tek adresi olur.
- Linki ya da grubu değişen kategorinin ve linki değişen grubun eski adresi
  yeni adrese yönlenir. Grubun linki değişirse içindeki bütün kategorilerin
  eski adresleri de yönlenir.

### Force Serisi (`/force`)

Force serisinin tanıtım sayfası (KARARLAR K-114). Üst menüdeki **FORCE** ve
anasayfa tanıtım alanındaki **Force Serisini İncele** buraya gelir. Koyu
zeminlidir. Açılış, sayfa açılınca bir kez yumuşakça belirir; sonra her
şey yerinde durur. Aşağı inildikçe bölümler yalnızca hafifçe yukarı kayarak
belirir; kaydırmaya bağlı kayma, kıvılcım, sayaç ve sıra numarası yoktur.
Makinelerin arkasında ışık, parlama ya da yansıma, bölümlerin arkasında
silik yazı yoktur; üzerine gelinince yalnızca tıklanan kartların çerçevesi
belirginleşir. Hareket azaltma tercihi olan ziyaretçide hareket olmaz, her
şey hemen görünür.

Makinelerin türü, sloganı, öne çıkan özellikleri, özellik simgeleri ve
teknik değerleri sahibinin Force kataloğundan (FORCE SERİSİ) alınmıştır ve
şimdilik kodda yazılıdır (`packages/i18n` › `forcePage`). Bu bilgiler
yalnızca Force sayfasında görünür; ürün sayfalarındaki teknik özellikler
ürün kayıtlarından gelir ve değişmez. Fiyat, stok, sepet ve ürün sayfası
bağlantısı ürün kaydından gelir.

1. **Açılış:** "Zenweld Force Serisi"; arkada dev **FORCE** yazısı, onun
   altında kaynak ustası (Force fuar davetiyesindeki karikatür), önde
   aralıklı dört makine (ForceArc 200, ForceMIG 200, ForceTIG 200,
   ForceCut 45; zemini kaldırılmış fotoğraflar; birbirinin üstüne binmez).
   Altında "Kompakt gövde. Tam güç." ve "MIG, TIG,
   MMA ve plazma kesimde profesyonel çözüm. Full dijital kontrol, düşük
   ağırlıklı ve kompakt dizayn." **Makineleri Keşfet** dört makinenin
   kartlarına, **Teknik Özellikler** en alttaki tabloya iner. Sayfa
   kaydırılınca makineler ve usta yerinden oynamaz.
2. **Yöntemler bandı** (sabit, kaymaz): MIG, TIG Pulse, MMA, Plazma Kesim,
   Sinerjik Program, IGBT Teknolojisi, Full Dijital Kontrol, Jeneratör ile
   Çalışabilme.
3. **Dört yöntem. Tek seri.:** Dört makinenin kartı (tür, ad, slogan); karta
   tıklayınca o makinenin bölümüne iner.
4. **Makine bölümleri** (ForceMIG 200, ForceTIG 200, ForceArc 200, ForceCut
   45):
   - Ad; altında katalogdaki tür ("MIG Kaynak Makinası", "TIG Kaynak
     Makinası", "MMA Kaynak Makinası", "Plazma Kesim Makinası") ve slogan
     ("MIG kaynağında profesyonel çözüm!" gibi).
   - **Öne Çıkan Özellikleri:** katalogdaki madde listesi (ForceMIG 200: 9,
     ForceTIG 200: 7, ForceArc 200: 7, ForceCut 45: 8 madde).
   - Üç rakam: akım ayar aralığı, maks. güç tüketimi ve net ağırlık
     (ForceCut 45'te 10 mm temiz kesim, 16 mm kopartma ve net ağırlık).
   - Görselin altında katalogdaki özellik simgeleri: aşırı ısınma
     sonrasında devreye giren koruma modülü, elektromanyetik uyumluluk
     testi, LCD dijital ekran, jeneratör ile çalışabilme, koruma sınıfı
     testi, IGBT teknolojisi (dördünde); sinerjik program (ForceMIG 200,
     ForceTIG 200, ForceArc 200); ark gücü, sıcak başlangıç ve elektrodun
     yapışmama özelliği (ForceTIG 200, ForceArc 200).
   - Fiyat (ürün kartındaki kuralla, KDV dahil ve hariç), adet kutusu ve
     **Sepete Ekle** (ürün kartındaki kurallar), favori kalbi, **Ürünü İncele** (ürün sayfası) ve **Teknik Özellikler**
     (tabloya iner). Ürün yayında değilse bölümde fiyat, sepet ve ürün
     bağlantısı görünmez.
5. **Her Force'ta standart:** Altı ortak özellik (full dijital kontrol,
   kompakt ve hafif, jeneratörle çalışır, koruma modülü, test edilmiş gövde,
   kolay servis).
6. **Kapanış:** "Force'u yakından görün."; hemen altında **Destek ve
   Garanti** (`/destek`), onun altında **Force Bayileri** haritası
   (KARARLAR K-115). Teknik özelliklerin üstündedir:
   - Panelde **Force Bayi** işaretli ve aktif bayiler Türkiye haritasında
     görünür: bayisi olan iller kırmızı tonla boyanır, her ile bir nokta
     düşer (bayilerinin ortalama konumunda; ilde birden çok bayi varsa
     noktanın içinde sayısı yazar). Aynı ildeki bayiler birbirine çok yakın
     olduğundan tek tek nokta olsalar üst üste binerlerdi. Başlığın yanında
     "N bayi · M il" yazar.
   - Yanda (telefonda altta) **İl** seçimi ("Tüm iller" ve Force bayisi olan
     iller, yanında bayi sayısı) ve bayi listesi (ad, ilçe / il). İl
     seçilince liste daralır, haritada o il koyu boyanır, öteki illerin
     noktaları solar.
   - İlin noktasına dokununca o il seçilir (ilin tek bayisi varsa
     bilgileri hemen açılır); yeniden dokununca seçim kalkar. Noktalar
     küçük olduğundan noktanın yanına (22 piksel içine) dokunmak da en
     yakın noktanın ilini seçer; klavyede noktalar ayrı düğmedir. Listedeki
     bayiye dokununca bayinin adı, adresi, çalışma saatleri ve **Ara** /
     **WhatsApp** (varsa) / **Yol Tarifi** görünür; yeniden dokununca
     kapanır.
   - Force bayisi yoksa harita bölümü hiç görünmez. Force Bayi işareti
     sitenin başka yerinde (Yetkili Bayi ve Servis Ağı, ürün sayfası)
     gösterilmez.
7. **Teknik Özellikler** (sayfanın en altı): yalnızca tanıtılan dört makine;
   değerler Force kataloğundan.
   - **Makineleri seçin:** Dört makine işaretlenir; sayfa açılınca dördü de
     işaretlidir. **Seçimi temizle** hepsini kaldırır; hiç makine seçili
     değilse tablo yerine "Teknik özellikleri görmek için yukarıdan en az
     bir makine işaretleyin." yazar.
   - Kolonlar seçim sırasına bakılmadan sayfadaki sırayla dizilir (ForceMIG
     200, ForceTIG 200, ForceArc 200, ForceCut 45). Kolonun üstünde
     makinenin fotoğrafı, türü ve adı (ürün sayfasına gider) ve kolonu
     çıkaran çarpı (**Tablodan çıkar**).
   - Satırlar katalogdaki tablodur: Makine kodu, Şebeke voltajı, Maks. güç
     tüketimi, Akım ayar aralığı, Devrede kalma (40 °C), Boşta çalışma
     voltajı, Verimlilik, Koruma sınıfı, İzolasyon sınıfı, Boyutlar (Y × G
     × D), Net ağırlık. Makine kodu katalogdaki gibidir (ör. 30100000074;
     sitedeki ürün kodunun başında "ZW" vardır).
   - Her kolonun en altında fiyat, adet kutusu, **Sepete Ekle** ve favori
     kalbi (ürün kartındaki kurallar: depoda yoksa "STOKTA YOK"); ürün yayında değilse
     "—".
   - Tablet ve bilgisayarda kolonlar en az 150 piksel genişliktedir; ekran
     dar kalırsa tablo kendi kutusunda yana kayar, satır adları solda sabit
     kalır. Sepete Ekle yazısı hiçbir genişlikte kesilmez (kalp adet
     kutusunun yanındadır).
   - **Telefonda** (640 pikselden dar) yana kaydırma yoktur: makine adları
     üstte yan yana durur ve sayfa aşağı kaydırılırken başlığın altında
     sabit kalır; her satırın adı tam genişlikte, altında seçili makinelerin
     değerleri yan yana. Fiyat, adet kutusu, **Sepete Ekle** ve kalp tablonun
     altında her makine için ayrı bir kutudadır (fotoğraf, tür ve ad ürün
     sayfasına gider). Seçim ve çıkarma yukarıdaki işaretlerle yapılır.

---

## 5. Ürün kartı

Katalogda, anasayfa şeritlerinde, aramada, Ürün Seçici'de, favorilerde ve
"İlgili Ürünler"de aynı kart kullanılır.

- **Telefonda listeler** (640 px altı; kategori, arama, Favorilerim, Ürün
  Seçici, İlgili Ürünler): kart yatay bir satırdır; solda küçük fotoğraf,
  yanında kod, rozet, ad ve fiyat, altta adet kutusu ve Sepete Ekle. Bir
  ekranda en az iki ürün görünür. Öne çıkan özellikler bu satırda
  gösterilmez (ürün sayfasında durur). Anasayfa şeritlerindeki kart
  değişmez.

- **Favori kalbi:** Ürünü favorilere ekler ya da çıkarır. Giriş gerekmez; bkz.
  [Favorilerim](#favorilerim).
- **Görsel:** Ürünün ilk görseli; yoksa markalı yer tutucu.
- **Rozetler:**
  - Kampanya **%25 ve üzerindeyse** "Flaş İndirim %X" yazar ve kartın etrafında
    kırmızı çerçeve olur (hareketsiz). Bu eşik koddaki tek bir sayıdır,
    değiştirilebilir.
  - Daha düşük kampanyada "%X indirim" yazar.
  - Ürünün hiçbir seçeneği Zenweld deposunda yoksa görselin altında
    **STOKTA YOK** yazar ([IS-KURALLARI.md › Zenweld depo
    stoğu](IS-KURALLARI.md#20-zenweld-depo-stoğu)).
- **Ürün kodu ve adı:** Ad ürün sayfasına gider. Seçenekli üründe kartta kod
  yazmaz; kod seçilen kombinasyona göre ürün sayfasında görünür. Makinenin
  adı iki satırda yazar: model büyük ("Evomig 405 P"), tür altında küçük
  ("MIG Gazaltı Kaynak Makinesi"). Ad aynı kalır (ekran okuyucu tam adı
  okur); türü olmayan ürünün adı tek satırdır.
- **Öne çıkan özellikler:** Panelde girilen ilk 3 özellik. Yer tutucu (lorem
  ipsum) metinler gösterilmez; hiç gerçek özellik yoksa kısa açıklama gösterilir.
- **Fiyat:**
  - Büyük yazan fiyat KDV dahildir.
  - Kampanyadaysa indirimli fiyat vurgulu, normal fiyat üstü çizili
    gösterilir.
  - Altında "KDV Dahil · <tutar> KDV Hariç" yazar.
- **Adet ve Sepete Ekle** (KARARLAR K-126):
  - Her kartta adet kutusu (– / +, 1–99; elle de yazılır) ve **Sepete Ekle**
    düğmesi vardır. Geniş kartta ve telefondaki satır kartta yan yana, dar
    kartta (anasayfa şeridi, video yanındaki kart, Force tablosu) alt alta
    durur.
  - **Seçeneksiz ürün:** Sepete Ekle, kutudaki adedi doğrudan sepete ekler.
  - **Seçenekli ürün:** Sepete Ekle, **hızlı seçim penceresini** açar
    (başlık "Seçenek Seçin"): ürünün fotoğrafı, adı, ürün kodu, seçenek
    düğmeleri, fiyat, adet ve **Sepete Ekle**. Seçenekler ürün sayfasındaki
    gibidir: ilk kombinasyon seçili gelir, diğer seçimlerle satılmayan değer
    soluk görünür; seçim değişince fotoğraf, ürün kodu ve fiyat değişir.
    Fiyat alanı ürün sayfasındaki gibidir (KDV dahil ve hariç, KDV oranı;
    kampanyada indirim oranı, normal fiyat ve bitiş tarihi). Adet karttan
    gelir, pencerede değiştirilebilir. Seçilen kombinasyon depoda yoksa
    düğme devre dışı **STOKTA YOK** olur. Sepete Ekle'ye basınca seçilen
    kombinasyon ve adet sepete girer, pencere kapanır. Pencere ✕, Esc ya da
    dışına tıklanınca da kapanır.
  - Eklenince düğme 2 saniye yeşil **✓ Sepete eklendi** yazar, sonra yeniden
    **Sepete Ekle** olur; kartın adedi 1'e döner. Böylece aynı üründen başka
    bir seçenek de eklenebilir. Sepete üstteki sepet simgesinden gidilir
    (sayısı hemen artar).
  - Sepette her kombinasyon ayrı satırdır; aynı kombinasyon yeniden
    eklenirse adet o satıra eklenir (en fazla 99).
  - Ürün depoda yoksa adet kutusu ve düğme yerine devre dışı **STOKTA YOK**
    yazar; sepete eklenmez.
  - Aynı düğme kartın bulunduğu her yerdedir: kategori sayfası, arama,
    Favorilerim, Ürün Seçici, anasayfadaki ürün şeritleri ve video
    yanındaki ürün kartları, ürün sayfasındaki benzer ürünler, Force
    sayfasındaki makine bölümleri ve teknik özellikler tablosu.

---

## 6. Ürün sayfası

Adres: `/urun/<ürün-linki>`. Yalnızca yayındaki ürün açılır. Adres bir ürünün
eski linkiyse ya da seçeneğe dönüşmüş eski bir ürünse yeni adrese yönlenir;
hiçbiri değilse 404 çıkar.

### Üst bölüm

Sayfanın üstü iki kısımdır: fotoğraflar ve satın alma bölümü (geniş ekranda
yan yana; sayfa kaydırılırken fotoğraflar satın alma bölümü bitene kadar
ekranda kalır). Altında tam genişlikte sekmeler, online satıcılar,
değerlendirmeler ve İlgili Ürünler gelir. Telefonda sıra aynıdır: teknik
özellikler online satıcı kutularından önce gelir.

- **Konum satırı:** Bölüm › Grup › Kategori › Ürün adı.
- **Galeri:**
  - Büyük görsel ve küçük resimler; küçük resme tıklayınca büyür.
  - Seçilen seçeneğin fotoğrafı varsa galeri o fotoğrafla açılır (ör.
    soğutmalı makinede Hava ya da Su seçilince o halin fotoğrafı).
  - **Videolar** (KARARLAR K-125): Ürüne bağlı, panelde "Ürün sayfasında
    göster" işaretli, yayında ve oynatılabilir videolar fotoğrafların
    ardından küçük resim olarak durur (kapak, ortada
    oynat işareti). Seçilince büyük alanda dik (9:16) kapak ve **Oynat**;
    basınca video orada oynar (YouTube'un çerezsiz oynatıcısı ya da kendi
    videomuz). Başka küçük resme geçilince oynatıcı kapanır.
- **Ürün adı ve kısa açıklama:** Makinenin adı iki satırda yazar: model
  büyük, tür ("Çok Fonksiyonlu Kaynak Makinesi") altında küçük; sayfa
  başlığı tam addır ([5. bölüm](#5-ürün-kartı)'teki gibi).
- **Bilgi satırı:**
  - **Ürün Kodu:** Seçenekli üründe seçilen kombinasyonun kodu.
  - **Model:** Model kodu girilmişse.
- **Seçenek seçici** (yalnızca seçenekli üründe):
  - Her seçenek ayrı satırdır (en fazla 3): seçenek adı (ör. "Soğutma",
    "Torç Uzunluğu") ve değer düğmeleri (Hava Soğutmalı / Su Soğutmalı,
    4 m / 8 m).
  - Seçenekler panelde ürüne eklendiği sırayla, değerler Seçenek
    Tanımları'ndaki sırayla dizilir; ilk kombinasyon seçili gelir.
  - Bir değer seçilince diğer seçeneklerdeki seçim korunur. O kombinasyon
    satılmıyorsa o değeri içeren ilk kombinasyona geçilir.
  - Diğer seçimlerle birlikte satılmayan değer **kesik çizgili ve soluk**
    görünür (üzerine gelince "Bu seçimle birlikte satılmıyor; seçilirse diğer
    seçenekler değişir"); yine de tıklanabilir.
  - Seçim değişince fiyat, ürün kodu (üstte ve Teknik Özellikler tablosunda),
    teknik özellikler, kutu içeriği, fotoğraf, bayi listesi ve online satıcılar
    değişir. Kurallar: [IS-KURALLARI.md](IS-KURALLARI.md).
  - **Yorumlar değişmez;** ürünün tüm kombinasyonları için ortaktır.
  - Seçim adrese yazılır (`/urun/ultimate-250-mtc?secenek=5-m`; iki ya da üç
    seçenekte ör. `?secenek=su_8-m`); bu link o kombinasyonla açılır. Geçersiz
    kombinasyon yazılmışsa ilk kombinasyon açılır.
- **Fiyat:**
  - Kampanyada önce "%X indirim" rozeti çıkar; %25 ve üzerinde "Flaş İndirim"
    yazar ve alev simgesi eklenir.
  - "Normal fiyat" üstü çizili, KDV dahil gösterilir.
  - Büyük yazan fiyat KDV dahildir (kampanyada vurgulu). Altında
    "<tutar> KDV Hariç · KDV %<oran>" yazar.
  - Kampanyanın bitiş tarihi varsa "Kampanya <tarih saat> tarihinde sona
    eriyor" yazar.
- **Sepete ekleme:**
  - Adet kutusu (1–99; – ve + düğmeleri, elle de yazılır).
  - **Sepete Ekle** düğmesi ve favori kalbi.
  - Ekleyince "Sepete eklendi · Sepete Git →" çıkar. Seçili kombinasyon da
    eklenir.
  - Seçili kombinasyon Zenweld deposunda yoksa adet kutusu ve **Sepete Ekle**
    yerine devre dışı **STOKTA YOK** düğmesi görünür (kırmızı değil); sepete
    eklenmez. Başka bir kombinasyon seçilince (o depodaysa) düğme geri
    gelir.
- **Depoda yoksa önce alternatif:** STOKTA YOK'un altında "Zenweld
  deposunda şu anda yok." ve nereden alınacağı yazar: "Stoktaki bayilerden
  ya da online mağazalardan alabilirsiniz." (yalnızca bayi ya da yalnızca
  online mağaza varsa yalnızca o; hiçbiri yoksa "Yetkili bayilerimize
  sorabilirsiniz."). Hemen altında bayi kutusu gelir; **Stoktaki Bayileri
  Gör** bu durumda kırmızı (birincil) düğmedir.
- **Satın alma bilgileri** (Sepete Ekle'nin altında; depoda yoksa bayi
  kutusunun altında yalnızca garanti satırı):
  - **Taksit:** "Kredi kartına <N> aya varan taksit; havale / EFT ile de
    ödenir". N, bu fiyata ödeme sayfasında sunulabilecek en çok taksittir
    ([IS-KURALLARI.md › 5](IS-KURALLARI.md#5-kartla-ödeme-taksit-ve-banka-komisyonu)).
    Fiyat taksit için en düşük tutarın altındaysa ya da hiçbir POS taksit
    sunmuyorsa "Kredi kartı ya da havale / EFT ile ödeme" yazar.
  - **Kargo:** Fiyat ücretsiz kargo sınırına ulaşıyorsa "Kargo ücretsiz",
    değilse "<sınır> üzeri siparişlerde ücretsiz kargo" (Mağaza
    Ayarları'ndan).
  - **İade:** "14 gün iade hakkı".
  - **Garanti:** "<N> ay garanti · Online kayıtla +12 ay"; ikinci kısım
    Garanti Kaydı'na gider.
- **Nereden alınır kutusu** (ürün ya da seçilen kombinasyon için):
  - "<N> bayide stokta" ve bayilerin illeri (en çok bayisi olan ilk üç il,
    "… ve <N> il daha"). Bayi adları burada yazmaz; yalnızca haritada
    görünür (KARARLAR K-29).
  - **Stoktaki Bayileri Gör:** Pencerede bayi bulucuyu açar
    ([7. bölüm](#7-bayi-ve-servis-bulucu)). Pencerenin başlığı "Bu ürünü
    stokta tutan bayiler"dir; yalnızca bu ürünü (seçenekli üründe seçilen
    kombinasyonu) stokta tutan bayiler listelenir, sayı "<N> bayide
    stokta" diye yazar. Üstte "Aranan ürün: <ad> (<kombinasyon>)" yazar
    (ör. "(Su Soğutmalı · 8 m)").
  - Stokta bayi yoksa: "Şu anda stokta gösteren bayi yok." ve **Bayi ve
    servis ağını görün** bağlantısı (Yetkili Bayi ve Servis Ağı sayfası).
  - Online satıcı varsa "<N> online mağazada stokta" ve **Mağazaları Gör**
    (sayfanın altındaki online satıcılara iner).
  - Altında "Stok bilgisi <tarih> itibarıyladır" (bayi ve satıcı stok
    dosyalarının en yenisi).
- **Öne Çıkan Özellikler:** Panelde girilen özelliklerin tamamı.
- **Ürün desteği satırı:** "Ürün hakkında sorunuz mu var?" ve **Ürün
  Desteği** düğmesi; [ürün destek sohbetini](#ürün-destek-sohbeti) açar.
- **Telefonda alt satın alma çubuğu** (1024 px altı): Sayfadaki Sepete Ekle
  satırı ekranın üstünden çıkınca ekranın altında bir çubuk belirir:
  fiyat (KDV dahil), destek sohbeti, stoktaki bayiler (bayi varsa; pencereyi
  açar) ve **Sepete Ekle** (seçilen kombinasyondan 1 adet; eklenince 2
  saniye "✓ Eklendi" yazar). Depoda yoksa Sepete Ekle yerine **Stoktaki
  Bayiler** (bayi yoksa "STOKTA YOK" yazısı). Yukarı çıkılıp Sepete Ekle
  görününce çubuk kaybolur. Bir pencere (bayi haritası, menü, arama, destek
  sohbeti) açıkken çubuk gizlenir; çerez bandı çubuğun üstünde kalır.
  Çubuk varken sayfanın altına çubuk kadar boşluk eklenir; sayfanın son
  satırı çubuğun altında kalmaz.

### Online satıcılar

- **"Ayrıca online alışveriş olarak şurada da mevcuttur:"** (sekmelerin
  altında):
  - Ürünü (seçenekli üründe seçilen kombinasyonu) stokta tutan online
    satıcıların kartları; kendi mağazamız en başta, diğerleri ada göre.
  - Kart, satıcının o ürüne ya da kombinasyona ait sayfasına yeni sekmede gider.
  - Satıcının fiyatı ve adedi gösterilmez.
  - 8'den fazla satıcı varsa "Daha Fazla Göster" ile açılır.
  - Altında "Stok bilgisi <tarih> itibarıyladır" yazar.
  - Hiç satıcı yoksa: "Bu ürün şu anda online satıcılarda stokta değil. En
    yakın Zenweld bayisinden temin edebilirsiniz."

### Sekmeler

Sekmeler sayfa genişliğindedir. Geniş ekranda Teknik Özellikler tablosu iki
kolona bölünür (önce sol kolon yukarıdan aşağı, sonra sağ); telefonda tek
liste.


| Sekme | İçerik |
|---|---|
| **Teknik Özellikler** | Özellik–değer tablosu. Seçenekli üründe her seçeneğin satırı ("Soğutma: Su Soğutmalı", "Torç Uzunluğu: 8 m") eklenir, kombinasyona özel değerler (ör. Ağırlık) uygulanır ve ürün kodu satırı kombinasyonun kodunu gösterir. |
| **Ürün Açıklaması** | Uzun açıklama, düz metin olarak. `## ara başlık`, `- madde`, `**kalın**` biçimleri ürün açıklamasında bugün çalışmaz, işaretler olduğu gibi görünür (bkz. [25. bölüm](#25-bilinen-durumlar)). Kullanım kılavuzu bağlantısı girilmişse "Kullanım Kılavuzu (PDF)". |
| **Kutu İçeriği** | Madde listesi (kombinasyona göre değişebilir). Liste boşsa sekme görünmez. |
| **Garanti** | "<N> ay garanti", bir metin (yer tutucu) ve **Garanti Kaydı →**, **Garanti Sorgula →** bağlantıları. |
| **SSS** | Sık sorulan soruların tamamı (açılır-kapanır). |

### Değerlendirmeler

- **Liste:** Yalnızca panelde onaylanmış değerlendirmeler görünür, yeniden
  eskiye. Üstte ortalama puan (bir ondalık) ve "<N> değerlendirme" yazar.
- **Değerlendirme kartı:**
  - Puan (yıldız), başlık, yorum, yazan ve tarih.
  - Fotoğraf ve videolar.
  - "Doğrulanmış alıcı" rozeti.
- **Boşsa:** "Bu ürün için henüz değerlendirme yok. İlk yorumu siz yazın."
- **Değerlendirme Yaz** formu:
  - **Puan:** Zorunlu, 1–5 yıldız.
  - **Ad:** Zorunlu; üyede hazır gelir.
  - **Başlık:** İsteğe bağlı.
  - **Yorum:** Zorunlu.
  - **Fotoğraf / Video Ekle:** Görseller otomatik küçültülür; video en fazla
    10 MB olabilir (demo sitede 2 MB). Dosyalar sunucuda dosya deposuna
    yazılır (K-128).
  - KVKK notu ve bot tuzağı vardır.
- **Hata mesajları:** "Lütfen puan verin.", "Lütfen adınızı girin.", "Lütfen
  yorumunuzu yazın.", "\"<dosya>\" çok büyük. Video en fazla 10 MB olabilir."
  (demo sitede 2 MB), "Değerlendirmeniz kaydedilemedi; dosyalar çok büyük
  olabilir..."; sunucu dosyayı kabul etmezse nedeni yazar ("Video MP4, MOV,
  M4V ya da WebM olmalı.", "Dosyalar toplamda en fazla 30 MB olabilir.").
- **Gönderince:**
  - "Değerlendirmeniz alındı. Yayınlanmadan önce ekibimiz tarafından kontrol
    edilecek." yazar.
  - Değerlendirme panelde onay bekler.
  - `info@zenweld.com`'a "Yeni ürün yorumu" e-postası gider.
- **Not (iki modda da):** Giriş yapmış üyenin değerlendirmesi "Doğrulanmış
  alıcı" sayılır. Bunun üyenin o ürünü satın almış olmasıyla eşleştirilmesi
  sonraya kaldı.
- **Veritabanı modunda** değerlendirmeyi sunucu kaydeder; kurala
  uymayan gönderimde sunucunun mesajı formda görünür.
- **Seçenekten bağımsız:** Değerlendirmeler ürüne bağlıdır; ürünün bütün
  seçeneklerinde aynı liste görünür.

### İlgili Ürünler

Aynı kategorideki yayındaki ürünlerden ilk 4 tanesi (ürünün kendisi hariç).

### Ürün destek sohbeti

Yalnızca ürün sayfalarında açılır. Açan düğmeler:

- Satın alma bölümündeki **Ürün Desteği** ve telefondaki alt çubuğun sohbet
  düğmesi.
- Sağ alttaki yuvarlak sohbet düğmesi ("Ürün Desteği"). Satın alma bölümü
  ekrandayken görünmez (aynı düğme orada var); telefonda alt çubuk varken
  de görünmez (sohbet çubuktan açılır). Bir pencere (bayi haritası, arama,
  hızlı seçim) açıkken gizlenir; pencerelerin üstüne çıkmaz.

- **Açılınca:** İlk mesaj olarak "Merhaba! Bu ürünle ilgili sorunuzu buraya
  yazabilirsiniz." ve "Sorum bu ürün hakkında: <ürün adı> · <ürün kodu>" hazır
  gelir.
- **Soru:** Zorunlu; boşsa "Lütfen sorunuzu yazın."
- **İletişim bilgisi:**
  - Üyede hesaptan alınır: "Yanıtımız hesabınızdaki <e-posta> adresine
    iletilecek."
  - Üye değilse e-posta ya da telefondan en az biri zorunludur: "Size
    dönebilmemiz için e-posta veya telefon girin."
- **Gönderince:**
  - `info@zenweld.com`'a "Ürün destek talebi — <ürün> (<kod>)" e-postası gider.
    E-postada ürün, ürün kodu, sayfanın adresi, ad, e-posta, telefon, üye olup
    olmadığı ve soru yer alır. E-postaya "yanıtla" denince cevap ziyaretçiye
    gider.
  - Ekranda sabit yanıt çıkar: "Destek ekibimiz size en kısa sürede dönüş
    yapacaktır. İyi günler dileriz."
  - Demo modunda soru tarayıcıya da kaydedilir ve aynı tarayıcıda panelin
    Mesajlar ekranında görünür (KARARLAR K-109). Veritabanı modunda soru
    veritabanına kaydedilir.
  - Üye girişliyse soru ve Zenweld'in panelden yazdığı yanıt Hesabım ›
    [Mesajlarım](#mesajlarım)'da görünür (KARARLAR K-130); sabit yanıtın
    altında "Mesajınızı ve yanıtımızı Hesabım › Mesajlarım'da da
    görebilirsiniz. **Mesajlarım**" yazar (bağlantı). Soru kaydedilemediyse
    bu satır çıkmaz.
  - E-posta gidemezse ayrıca "Mesajınız alındı. Acele bir durumsa
    info@zenweld.com adresine de yazabilirsiniz." yazar.
- KVKK notu ve bot tuzağı vardır.
- **İleride:** Sohbet bugün sabit yanıt verir. Gerçek ürün bilgileri
  girildikten sonra bir yapay zekâyla sık soruları kendisi yanıtlayacak şekilde
  geliştirilebilir.

### Arama motoru bilgileri

- **Sayfa başlığı:** Panelin SEO sekmesinden gelir; boşsa "<Ürün adı> |
  ZENWELD" (kategori eklenmez).
- **Açıklama:** SEO sekmesinden gelir; boşsa kısa açıklama.
- **Paylaşım önizlemesi:** Ürünün ilk görseliyle (yoksa marka görseliyle)
  hazırlanır.
- **Yapısal veri:** Google'a ürün bilgileri bildirilir: marka (ürünün Marka
  alanı, boşsa Zenweld), KDV dahil kampanyalı fiyat ve kampanya bitişi,
  stok durumu (Zenweld deposunda stok varsa "stokta", yoksa "stokta yok";
  seçenekli üründe her seçeneğin kendi stoğu), "yeni ürün",
  teknik özellikler, konum satırı; kargo (Türkiye; ürünün fiyatı ücretsiz
  kargo sınırına ulaşıyorsa 0, değilse Mağaza Ayarları'ndaki kargo
  ücreti), iade (teslimden itibaren 14 gün, kargoyla) ve ürünün onaylı
  yorumu varsa yıldız (ortalama puan ve yorum sayısı). Açıklama olarak
  kısa açıklama, öne çıkan özellikler ve uzun açıklama gider. Seçenekli
  üründe her seçenek kendi adı ("… — Su Soğutmalı · 8 m"), kodu, fiyatı,
  stoğu ve seçenekli linkiyle ayrı gider (ürün grubu). **Yıldız yalnızca
  veritabanı modunda** gider; demo modunda yorumlar tarayıcıda durur
  (ekranda fark yoktur; KARARLAR K-123).
- **Asıl adres (canonical):** `/urun/<link>`; seçenek linkleri ayrı sayfa
  sayılmaz.

---

## 7. Bayi ve servis bulucu

Üç yerde kullanılır: **Yetkili Bayi ve Servis Ağı** sayfası
(`/yetkili-bayi-ve-servis-agi`), anasayfa ve ürün sayfasındaki
**Stoktaki Bayileri Gör** penceresi. Yalnızca panelde aktif olan bayiler
listelenir.

**Harita ne zaman yüklenir:** harita kodu (Leaflet) ve harita parçaları
sayfa açılırken inmez; harita bölümü ekrana yaklaşınca (yaklaşık 400 px
kala) yüklenir. Anasayfada bölüm sayfanın aşağısında olduğu için telefonda
~45 KB ve 13 istek daha az iner; bayi sayfasında harita ilk ekranda
olduğundan hemen yüklenir. Haritanın yeri baştan ayrılır (gri alan), harita
gelince sayfa kaymaz; bayi sayfasındaki liste harita yüklenmeden çalışır.
Force sayfasındaki Force Bayileri haritası Leaflet değil, sitenin kendi
Türkiye çizimidir; ayrıca yüklenen kod yoktur.

**Filtreler:**

- **Şehir Seçin:** Bayilerin bulunduğu şehirler alfabetik sırayla; varsayılan
  "Tüm Şehirler".
- **Yetkili Servis:** İşaretlenirse yalnızca servis veren noktalar listelenir.
- **Konumumu Kullan:**
  - Tarayıcıdan konum ister.
  - İzin verilmezse: "Konum izni alınamadı. Aşağıdan şehir seçerek de arama
    yapabilirsiniz."
- **Sıralama:**
  - Konum alınmışsa ya da şehir seçilmişse noktalar uzaklığa göre sıralanır;
    kartta "<N> km" yazar.
  - Hiçbiri yoksa liste şehir adına göre sıralanır.

**Liste (bayi sayfasında ve ürün penceresinde):**

- **Üstte:** "<N> nokta bulundu" yazar; ürün penceresinde "<N> bayide
  stokta".
- **Kart:**
  - Ad, uzaklık, adres ve çalışma saatleri.
  - Rozetler: **Yetkili Bayi** / **Yetkili Servis**; online mağazası varsa
    "Online mağazası var".
- **Düğmeler** (kartın altında yan yana, eşit genişlikte; telefonda
  parmakla basılacak büyüklükte):
  - **Ara:** Telefon araması.
  - **WhatsApp:** Numara girilmişse.
  - **Yol Tarifi:** Google Haritalar'da bayinin koordinatına yol tarifi açar.
- **Seçim:** Bayinin adına (klavyeyle de) ya da kartın boş yerine
  tıklayınca harita o noktaya yakınlaşır ve kart seçili görünür. Telefonda
  sayfa haritaya ve altındaki seçili nokta kartına kayar.
- **Boşsa:** "Sonuç bulunamadı."
- **Yerleşim:** Liste sayfayla birlikte akar; içinde ayrıca kayan bir kutu
  yoktur. Telefonda ve tablette önce harita, hemen altında seçili noktanın
  kartı (seçim yoksa "Haritadan veya listeden bir nokta seçin."), sonra
  liste gelir. Geniş ekranda liste solda, harita sağda; sayfa aşağı
  kaydırılırken harita ekranda kalır.

**Harita:**

- **Altyapı:** OpenStreetMap; API anahtarı gerektirmez.
- **İşaretçiler:** Her bayi için bir işaretçi vardır. Üzerine gelince bayi adı
  ve ilçe/şehir yazar; bu metin düz yazı olarak gösterilir, içine yazılan kod
  çalışmaz.
- **İşaretçiye dokununca:** O nokta seçilir. Telefonda ve tablette nokta
  kartı haritanın hemen altında açılır ve harita ile kart birlikte ekrana
  gelir; geniş ekranda listedeki kartı seçili görünür ve ekrana gelir.
- **Konum:** Ziyaretçinin konumu "Konumunuz" noktasıyla gösterilir.
- **Kapsama:** Harita bütün noktaları sığdıracak şekilde açılır.

**Anasayfa hali:**

- Yalnızca filtreler, "<N> nokta bulundu" ve harita görünür.
- Haritada bir noktaya tıklayınca altında o noktanın kartı (uzaklık,
  rozetler ve eylemleriyle) açılır ve ekrana gelir.
- Seçim yoksa "Haritadan veya listeden bir nokta seçin." yazar.

**Ürün sayfası hali:**

- Yalnızca o ürünü stokta tutan bayiler listelenir.
- **Seçenekli üründe:** Yalnızca seçilen kombinasyonu stokta tutanlar
  listelenir. Bayi stoğu kombinasyon belirtilmeden (ürünün ana koduyla)
  verilmişse, ürünün bütün kombinasyonları için geçerli sayılır.
- **Stokta sayılma koşulları:** Adedin 0'dan büyük olması ve stok bilgisinin
  güncel olması gerekir (varsayılan son 3 gün; panelden değişir).
- Ayrıntı: [STOK.md](STOK.md).

---

## 8. Arama

**Arama penceresi** (üst menüdeki "Ara" ya da ⌘K / Ctrl+K):

- **Anlık sonuçlar:** Yazdıkça en fazla 24 sonuç çıkar.
- **En iyi eşleşme:** Adı aynen yazılan (ya da tam ürün kodu girilen) veya
  adı yazılanla başlayan ilk sonuç en üstte "En iyi eşleşme" başlığıyla
  durur (ör. "garanti kaydı" → Garanti Kaydı, "ForceArc 200" → ForceArc
  200 MMA). Ok tuşları ondan başlar; Enter onu açar.
- **Sonuç grupları:** Gruplar en iyi sonuçlarının sırasıyla dizilir (ör.
  "garanti" yazınca Sayfalar, açıklamasında garanti geçen ürünlerden önce
  gelir):
  - **Ürünler:** Kampanyalı, KDV dahil fiyatla.
  - **Kategoriler.**
  - **Yazılar:** Blog, haber, etkinlik.
  - **Sayfalar:** Menüdeki adı ve kısa açıklamasıyla (ör. "Garanti Kaydı ·
    Makinenizi online kaydedin; 24 ay garantiye 12 ay eklensin").
- **Klavye:** Açılınca imleç arama kutusundadır. Ok tuşları ve Enter ile
  seçilir; Esc kapatır ve odak Ara düğmesine döner. Pencere davranışı:
  [Klavyeyle kullanım](#1-ortak-davranışlar).
- **Kutu boşken (2 harften kısa sorgu):** İpucu ("Arama yazım hatalarını
  tolere eder: "kanak makinesi" yazsanız da bulur."), **Sık aranan
  konular** (MIG, TIG, Plazma kesim, Kaynak makinesi; basınca aranır),
  **Bölümlere göz atın** (dört bölüm) ve **Hızlı erişim** (Garanti Kaydı,
  Servis Talebi, Yetkili Bayi ve Servis Bul). Bölüm ve kısayollar arama
  sayfasındakilerle aynı yollardır.
- **Sonuç yoksa:** "Sonuç bulunamadı", varsa "Bunu mu demek istediniz?"
  önerileri; altında kutu boşkenki gibi sık aranan konular, bölümler ve
  kısayollar.
- **Tümünü Gör (N):** `/arama?q=...` sayfasına gider; sonuçlar kaysa da
  pencerenin altında durur.
- **Telefonda** (640 px'ten dar) pencere ekranın tamamını kaplar.

**Arama sayfası** (`/arama`):

- **Kutu:** Arama kutusu ve **Ara** düğmesi.
- **Sonuç sayısı:** "\"<sorgu>\" için <N> sonuç" (en fazla 60).
- **Sonuç türleri:** Sonuç sayısının altında her türün adı ve sonuç sayısı
  bağlantı olarak durur (Ürünler, Kategoriler, Yazılar, Sayfalar; sonucu
  olmayan tür yazmaz, tek tür varsa satır yoktur). Bağlantı o gruba atlar.
- **Sıra:** Önce **Ürünler** (kart olarak; sayfa başına 24, `&sayfa=2`, sayfa
  numaralarıyla), sonra **Kategoriler**, **Yazılar** (her birinin üstünde
  Blog, Haber ya da Etkinlik yazar) ve **Sayfalar** (başlık, alt başlık;
  yazılarda görsel). Her grubun başlığında sonuç sayısı yazar.
- **Sonuç yoksa:** "Sonuç bulunamadı", varsa "Bunu mu demek istediniz?"
  önerileri (basınca o kelime aranır), dört bölümün (Ekipmanlar, Güvenlik,
  Aksesuarlar, Dolgu Metalleri) bağlantıları ve sık aranan konular (MIG, TIG,
  Plazma kesim, Kaynak makinesi) bağlantı olarak çıkar.
- **Kutu boşken:** Aynı bölüm bağlantıları ve sık aranan konular görünür.
- **İpucu:** Yazım hatası ipucu yalnızca kutu boşken ya da sonuç yokken yazar.

**Neler aranır:**

- **Ürünler** (yalnızca yayındakiler): Ad, kod, kategori, kısa ve uzun
  açıklama, kaynak yöntemleri, model kodu, teknik özellikler ve panelde girilen
  SEO anahtar kelimeleri.
- **Kategoriler:** Ad, açıklama ve anahtar kelimeleri.
- **İçerik:** Yayındaki etkinlikler, haberler ve blog yazıları.
- **Sabit sayfalar** (menüdeki adı, kısa açıklaması ve anahtar
  kelimeleriyle): Teklif Al, Yetkili Bayi ve Servis Ağı, Garanti Sorgulama,
  Garanti Kaydı, Garanti Koşulları, Servis Talebi, MSDS, Parti
  Sertifikaları, Ürün Seçici, İletişim, Sık Sorulan Sorular, Hakkımızda,
  Blog, Etkinlikler, Haberler.

**Arama kuralları:**

- **Sıra:** Adı aynen yazılan (ya da tam ürün kodu) en üstte, adı
  yazılanla başlayan (3 harf ve üstü) hemen altında; gerisi puan sırasında.
  Arama sayfasında da her grubun içinde bu sıra geçerlidir.
- **Alan ağırlıkları:** Başlık ×4, ürün kodu ×3 (seçenekli üründe
  kombinasyon kodları da; ör. `ZW30100000012` Ultimate 405 THP'yi bulur), alt
  başlık (kategori) ×2, gövde ×1.
- **Kelime başı eşleşmesi:** "pla" yazınca "Plazma" bulunur.
- **Yazım hatası toleransı:** 3 harften uzun kelimelerde çalışır; "kanak
  makinesi" → Kaynak Makinesi.
- **Türkçe karakterler:** Karakter farkı ve büyük/küçük harf önemsizdir
  ("ortulu" ≈ "örtülü").
- **Eşanlamlılar:**
  - mig ↔ gazaltı / gmaw / telli
  - tig ↔ argon / gtaw
  - mma ↔ örtülü / elektrot / çubuk / stick
  - plazma ↔ kesme
  - maske ↔ kask
  - torç ↔ torch / tabanca
  - tel ↔ makara / bobin
  - paslanmaz ↔ inox / 304 / 316
  - ve benzerleri
- **Not (iki modda da):** Arama tarayıcıda çalışır (MiniSearch,
  Elasticsearch ile aynı BM25 puanlaması). İstenirse aynı arayüzle bir arama
  sunucusuna bağlanabilir (`lib/search/search-client.ts` › `search()`).

---

## 9. Ürün Seçici

> Sorular ve süzme mantığı geçicidir; bkz. [25. bölüm](#25-bilinen-durumlar)
> ([KARARLAR.md](KARARLAR.md) K-69).

Adres: `/urun-secici`. `?malzeme=celik` gibi bir ön seçimle açılırsa
1. adımı atlar.

**Adımlar:**

- Üç adımdır: "Adım N / 3".
- Her adımda birden fazla seçenek işaretlenebilir ("Birden fazla seçenek
  işaretleyebilirsiniz.").
- Seçim yapılmadan **İleri** çalışmaz; **Önceki** ile geri gidilir. Son
  adımda düğme **Sonuçları Gör** olur.

| Adım | Soru | Seçenekler ve anlamı |
|---|---|---|
| 1 | Hangi malzemeleri kaynatacaksınız? | Çelik / Karbon Çeliği → MIG, MAG, MMA · Paslanmaz Çelik → TIG, MIG, PULSE · Alüminyum → TIG, PULSE, MIG · Kesim yapacağım → PLAZMA |
| 2 | Kullanım amacınız nedir? | Hobi / Ev → en fazla 15.000 ₺ · Küçük Atölye → en fazla 50.000 ₺ · Sanayi / Seri Üretim → sınırsız (KDV hariç; birden çok seçilirse en geniş bütçe) |
| 3 | Elektrik altyapınız? | 220V Monofaze → 3 faz istemeyen makineler · 380V Trifaze → teknik özelliklerinde "3 faz" geçenler · Farketmez |

**Sonuç:**

- **Listelenen ürünler:** Ekipmanlar bölümündeki yayındaki ürünlerden
  aşağıdaki koşulların hepsine uyanlar listelenir:
  - Kaynak yöntemlerinden biri, seçilen malzemelerin yöntemlerinden biri olmalı.
  - Kampanya uygulanmış KDV hariç fiyatı bütçeyi aşmamalı.
  - Elektrik altyapısına uymalı.
- Ürün çıkarsa başlıkta "Size uygun <N> ürün" yazar; ürünler kart olarak,
  yanında **Yeniden başla** düğmesiyle gösterilir.
- Hiç ürün çıkmazsa (bugün hep böyle; bkz. [25. bölüm](#25-bilinen-durumlar))
  "0 ürün" yazılmaz. Başlık "Bu işe bakabileceğiniz makineler"dir; altında
  seçilen cevaplar ("Seçtikleriniz: …"), makinelerin cevaplara göre tek
  tek eşleştirilemediğini söyleyen kısa bir yazı ve seçilen malzemeye göre
  kategori bağlantıları vardır (Çelik: MIG, MMA, Çok Fonksiyonlu · Paslanmaz
  ve Alüminyum: TIG, MIG, Çok Fonksiyonlu · Kesim: Plazma Kesim). Ayrıca
  **Tüm Kaynak Makineleri**, **Teklif Al** ve "satış ekibimize yazın"
  (İletişim) bağlantıları ile **Yeniden başla** durur. Bu bağlantılar
  süzme mantığı değildir; mantık yine en sonda kurulacak (K-69).

---

## 10. Sepet

Adres: `/sepet`. Sepet için giriş gerekmez; ödeme adımında istenir.

- **Saklanan bilgi:** Sepette yalnızca ürün, kombinasyon ve adet saklanır. Fiyat
  her zaman ürünün **o anki** fiyatından (kampanya dahil) hesaplanır; panelde
  fiyat değişirse sepet de güncel fiyatı gösterir.
- **Satır kuralları:**
  - Aynı ürünün aynı kombinasyonu tek satırdır; tekrar eklenince adet artar.
    Farklı kombinasyonlar ayrı satırdır.
  - Adet 1–99 arasıdır.
- **Stokta olmayan satır:** Depoda olmayan ürün sepete hiç eklenmez. Sepete
  eklendikten sonra stoğu biten satırda **STOKTA YOK** yazar; **Ödemeye Geç**
  devre dışı kalır ve altında "Sepetinizde stokta olmayan ürün var. Siparişe
  devam etmek için bu ürünü sepetten çıkarın." yazar. Stok gelince düğme
  kendiliğinden açılır.
- **Gizlenen satırlar:** Yayından kaldırılan ürünün satırı ve seçilen
  kombinasyonu artık bulunmayan satır (ör. kombinasyon panelden
  kaldırıldıysa) gösterilmez; başka bir kombinasyon sessizce satılmaz.
- **Satır:**
  - Görsel (kombinasyonun fotoğrafı, yoksa ürününki), ürün adı (ürüne
    bağlantı), seçenekler ("Soğutma: Su Soğutmalı · Torç Uzunluğu: 8 m").
  - Birim fiyat ve satır toplamı (KDV dahil).
  - Adet kutusu ve **Kaldır**.
- **Sipariş Özeti:**
  - **Kupon kodu:** Özetin üstünde "Kupon kodu" alanı ve **Uygula** vardır
    (giriş gerekmez; büyük/küçük harf fark etmez).
    - Uygulanırsa alanın yerine "<KOD> kuponu uygulandı." ve **Kuponu
      kaldır** çıkar; tutarlarda "Kupon (<KOD>)" satırı indirimi eksi olarak
      gösterir.
    - Uygulanamazsa kod kaydedilmez ve nedeni yazar: "Bu kupon kodu geçerli
      değil.", "Bu kupon <tarih> tarihinde başlıyor.", "Bu kuponun süresi
      dolmuş.", "Bu kuponun kullanım sınırı dolmuş.", "Bu kupon hesabınıza
      tanımlı değil. Kuponun verildiği e-posta adresiyle giriş yapın."
      (kişiye özel kupon, başka e-postayla giriş yapmış üyede), "Bu kuponu
      kullanım hakkınız dolmuş." (giriş yapmış üyede), "Bu kupon <tutar> ve
      üzeri sepetlerde geçerlidir.", "Sepetinizde bu kuponun geçerli olduğu
      ürün yok."
    - Kişiye özel kupon giriş yapmamış ziyaretçiye de uygulanır; altında
      "Kişiye özel kupon: ödeme adımında giriş yaptığınız e-posta adresi
      kontrol edilir." yazar.
    - Uygulanmış kupon sonradan geçersiz kalırsa (süresi doldu, pasife
      alındı, sepet değişti) kutu kırmızı olur ve nedeni yazar; indirim
      düşülmez, **Ödemeye Geç** devre dışı kalır ve altında "Kupon
      uygulanamıyor: <neden> Kuponu kaldırarak devam edebilirsiniz." yazar.
      Sorun giderilince (ör. sepete ürün eklenince) kupon kendiliğinden
      yeniden uygulanır.
    - Kupon kodu sepetle birlikte tarayıcıda saklanır; sipariş verilince
      silinir. Hesap kuralları: [IS-KURALLARI.md](IS-KURALLARI.md#21-kuponlar).
    - Veritabanı modunda kupon sunucuda denetlenir; sepet
      değişince (adet, satır) sonuç sunucudan yeniden alınır. Kuponların
      kendisi tarayıcıya gelmez.
  - Tutarlar: Ara Toplam (KDV dahil), kupon (varsa), "KDV (fiyatlara dahil)"
    (kupondan sonraki tutarın KDV'si), Kargo ("Ücretsiz" ya da ücret), Toplam.
  - Kargo durumu: Kargo bedavaya kalan tutar varsa "<tutar> daha ekleyin, kargo
    ücretsiz olsun." yazar; yoksa "Kargonuz ücretsiz!".
  - Kargo kuralı: Ara toplamdan kupon düşüldükten sonra kalan tutar, Mağaza
    Ayarları'ndaki eşiğe (varsayılan 5.000 ₺) eşit ya da üzerindeyse kargo
    ücretsizdir; değilse kargo ücreti eklenir. Kupon kargo ücretine
    uygulanmaz.
  - Düğmeler: **Ödemeye Geç** ve **Alışverişe Devam Et**.
- **Boş sepet:** "Sepetiniz boş — Ürün sayfalarından sepete ürün
  ekleyebilirsiniz." ve **Alışverişe Devam Et**.
- **Sekmeler arası:** Sepet başka bir sekmede değişirse açık sekmeye de yansır.

---

## 11. Ödeme

Adres: `/odeme`. Tek sayfada üç adım ve sağda özet vardır (telefonda ve
tablette özet adımların altındadır).

- **Giriş yapılmamışsa:** "Sipariş vermek için giriş yapın — Online
  siparişler yalnızca üye hesaplarla verilebilir. Sepetiniz giriş yaptıktan
  sonra da korunur." **Giriş Yap** düğmesi girişten sonra ödemeye geri döner;
  yanında **Üye Ol** vardır.
- **Sepet boşsa:** Boş sepet mesajı görünür.
- **Stokta olmayan ürün:** Sepette depoda olmayan bir satır varsa sipariş
  verilmez; **Siparişi Tamamla**'ya basınca "Sepetinizde stokta olmayan
  ürün var…" uyarısı çıkar.
- **Kupon:** Sepette uygulanan kupon özette "Kupon (<KOD>)" satırıyla
  görünür; ödeme sayfasında değiştirilmez (sepete dönülür). Kupon üyeye göre
  yeniden denetlenir: kupon artık uygulanamıyorsa (ör. üyenin kullanım hakkı
  dolmuş ya da kişiye özel kupon üyenin e-postasına tanımlı değil) indirim
  düşülmez ve sipariş verilmez; düğmeye basınca "Kupon
  uygulanamıyor: <neden> Kuponu kaldırarak devam edebilirsiniz." çıkar.
- **Veritabanı modu** (KARARLAR K-97): sipariş sunucuda
  kaydedilir. Sunucu tutarı, stoğu ve kuponu güncel verilerle yeniden
  hesaplar; tarayıcıya kartın yalnızca ilk 6 ve son 4 hanesi gider. Düğmeye
  basınca sunucunun verebileceği ek mesajlar:
  - Müşterinin gördüğü tutar tutmazsa (ör. fiyat bu arada değişti):
    "Fiyatlar güncellendi; ödenecek tutar artık <tutar>. Sepetinizi kontrol
    edip yeniden deneyin." Sipariş alınmaz, müşteri ödeme sayfasında kalır.
  - "Sepetinizdeki bazı ürünler değişti ya da artık satışta değil. Sepetinizi
    kontrol edin."
  - "Seçtiğiniz taksit artık sunulmuyor. Taksit seçiminizi kontrol edin."
  - Sunucuya ulaşılamazsa: "Sipariş oluşturulamadı. Bağlantınızı kontrol edip
    tekrar deneyin."

### 1. Teslimat Adresi

- **Kayıtlı adres seçimi:** Kayıtlı adresler seçilebilir kartlardır; ilki
  seçili gelir.
- **Yeni adres alanları:**
  - Zorunlu: Ad Soyad, Telefon, İl, İlçe, Açık adres.
  - İsteğe bağlı: Adres başlığı ("Ev, İş, Atölye…").
- **"Bu adresi adreslerime kaydet":** İşaretli gelir. Sipariş tamamlanınca adres
  Adreslerim'e eklenir; başlık boşsa "Teslimat Adresi" olur. Üyenin 20
  kayıtlı adresi varsa adres kaydedilmez; sipariş yine tamamlanır.

### 2. Fatura Bilgileri

- **Fatura türü:**
  - **Bireysel:** Ad Soyad ve T.C. Kimlik No (11 hane, algoritma kontrolü).
  - **Kurumsal:** Firma Ünvanı, Vergi Dairesi ve Vergi No (10 hane).
  - Varsayılan tür üyenin hesap türüne göre gelir; değiştirilebilir.
- **Hazır bilgiler:** Üyenin adı ve firma bilgileri dolu gelir.
- **"Fatura adresim teslimat adresiyle aynı":** İşaretli gelir. İşaret
  kaldırılınca ayrı fatura adresi alanları açılır.

### 3. Ödeme Yöntemi

**Kredi / Banka Kartı:**

- **Kart alanları:**
  - Kart üzerindeki isim.
  - Kart numarası: Yazarken dörderli gruplanır, kart markası (Visa,
    Mastercard, Troy, American Express) yanında görünür.
  - Son kullanma (AA/YY).
  - CVC (3–4 hane).
- **Taksit seçenekleri:**
  - Kartın ilk 6 hanesi girilince "Kart programı: <program> · <banka>" ve
    taksit seçenekleri çıkar.
  - **Tek Çekim** her zaman vardır. Taksitler (2, 3, 6, 9, 12) kartın
    bankasının panelde açık olan taksitleridir.
  - Taksit satırında "<aylık tutar> × <N> ay" yazar; vade farkı yoksa
    "Vade farksız".
  - Kart değişince seçim Tek Çekim'e döner.
- **Tek çekimle sınırlı durumlar:**
  - Kartın programı hiçbir bankayla eşleşmezse varsayılan bankadan yalnızca
    tek çekim yapılır; "Bu kartla yalnızca tek çekim yapılabilir." yazar
    (kart programı satırında banka adı yazmaz).
  - Sepet tutarı taksit alt sınırının altındaysa: "Taksit seçenekleri <tutar>
    ve üzeri siparişlerde geçerlidir."
- **Ödeme alınamıyorsa:** "Bu kartla şu an ödeme alınamıyor. Havale / EFT ile
  ödeyebilirsiniz."
- **Vade farkı:** Özette ve sözleşmede ayrı satırdır. Ödenecek tutar vade
  farkı dahil düğmede yazar.
- Kart programı, banka eşleşmesi ve vade farkı hesabı:
  [IS-KURALLARI.md](IS-KURALLARI.md).

**Havale / EFT:**

- Bilgi metni: "Siparişiniz oluşturulduktan sonra aşağıdaki hesaplardan birine
  ödeme yapın ve açıklamaya sipariş numaranızı yazın. Ödeme <N> gün içinde
  hesabımıza geçmezse sipariş iptal edilir."
- Banka hesapları (banka, alıcı, IBAN; IBAN tek tıkla kopyalanır) Mağaza
  Ayarları'ndan gelir.

**Sipariş notu:** İsteğe bağlıdır.

### Özet ve onay

- **İçerik:** Ürün satırları (adet × ad) ve tutarlar; kupon ve kartla
  taksitte vade farkı ayrı satırdır. Vade farkı kupon düşülmüş toplamdan
  hesaplanır.
- **Onay kutusu:** "Ön Bilgilendirme Formu ile Mesafeli Satış Sözleşmesi'ni
  okudum ve kabul ediyorum." İki bağlantı da pencerede, **o siparişin
  bilgileriyle doldurulmuş** metni açar.
- **Düğme:** Kartta "<tutar> Öde", havalede "Siparişi Tamamla".
- **Düğmenin altında:**
  - **Güvenli ödeme** (yalnızca kartta): "Kart bilgileriniz Zenweld'de
    saklanmaz; ödeme bankanızın 3D Secure sayfasında onaylanır."
  - **İade hakkı:** "Teslimden itibaren 14 gün içinde Hesabım ›
    Siparişlerim'den iade talebi açabilirsiniz." ve yeni sekmede açılan
    **İade ve Değişim** bağlantısı (KARARLAR K-65).
  - **Sorunuz mu var?** Şirketin telefonu ve e-postası (Mağaza Ayarları ›
    Şirket ve İletişim); telefona dokununca arama açılır.

**Tutar çubuğu (telefon ve tablet, 1024 px altı):**

- Sayfanın altında durur: "Toplam · <N> ürün", ödenecek toplam (vade farkı
  dahil; özetteki Toplam'la aynı) ve düğme (kartta **Öde**, havalede
  **Siparişi Tamamla**).
- Toplama dokununca sipariş özeti (ürünler, tutarlar, düğmenin altındaki
  bilgiler) çubuğun üstünde açılır; tekrar dokununca ya da **Esc** ile
  kapanır.
- Düğme özetteki düğmeyle aynı işi yapar: eksik ya da hatalı alan varsa
  sayfa ilk hatalı alana (onay kutusu boşsa onay kutusuna) gider; her şey
  tamamsa sipariş verilir.
- Çubuk şu durumlarda görünmez: özetteki düğme ekrana girince ya da
  geçilince, bir yazı alanına odaklanınca (telefonda klavye açıkken alanı ve
  hatasını örtmesin), çerez bandı açıkken. Sözleşme penceresi, menü ve arama
  çubuğun üstünde açılır. Özetteki düğme yeniden ekranın altında kalınca
  çubuk geri gelir (sayfanın sonundan başına bir atlayışta da).
- Klavyede çubuğun düğmeleri formdan sonra, özetten önce gelir.

**Kontroller ve hata mesajları** (gösterilişi:
[1](#1-ortak-davranışlar) › Form hataları):

- Önce sepet: stoğu biten ürün ya da artık geçmeyen kupon siparişi durdurur;
  mesajı özette yazar.
- Sonra alanlar, hepsi birden; mesaj alanın altında:
  - Yeni adres ve ayrı fatura adresinin boş alanları: "Bu alanı doldurun."
    Seçilen kayıtlı adres eksikse özette "Lütfen zorunlu alanları
    doldurun."
  - Bireysel faturada ad ("Bu alanı doldurun.") ve T.C. kimlik no:
    "Geçerli bir T.C. kimlik numarası girin."
  - Kurumsal faturada unvan, vergi dairesi ("Bu alanı doldurun.") ve vergi
    no: "Vergi numarası 10 haneli olmalıdır."
  - Kart alanları: kart üzerindeki isim ("Bu alanı doldurun."), "Kart
    numarası geçersiz." (kartın bankası yoksa kart numarasının altında
    yukarıdaki "ödeme alınamıyor" mesajı), "Son kullanma tarihi geçersiz.",
    "CVC geçersiz."
  - Sözleşme onayı (kutunun altında): "Devam etmek için Ön Bilgilendirme
    Formu ve Mesafeli Satış Sözleşmesi'ni onaylayın."

**Sipariş tamamlanınca:**

- **Sipariş numarası:** `SIP-<yıl>-<5 haneli sıra>` biçiminde verilir.
- **Durum:**
  - Kartla ödemede sipariş **Hazırlanıyor** durumunda açılır.
  - Havalede **Ödeme Bekleniyor** durumunda açılır; son ödeme tarihi bugün +
    Mağaza Ayarları'ndaki gün sayısıdır.
- **Kaydedilenler:** Sözleşmenin onaylandığı an ve sipariş anındaki ürün adı,
  seçenek adı, kodu, birim fiyatı ve KDV oranı saklanır. Sonradan ürün değişse
  de sipariş değişmez. Kupon varsa kodu, indirimi ve indirimin her satıra
  düşen payı da saklanır; kupon kullanılmış sayılır.
- **E-posta:** `info@zenweld.com`'a "Yeni sipariş" e-postası gider (kupon
  varsa "Kupon" satırıyla). T.C. kimlik numarası ve kart bilgisi e-postaya
  yazılmaz. Veritabanı modunda e-postayı sipariş kaydedildikten sonra sunucu
  gönderir; müşteri e-postayı beklemez.
- **Sonrası:** Sepet boşalır ve müşteri sipariş onayına gider
  (`/hesabim/siparislerim/<sipariş-no>?yeni=1`); bkz.
  [Siparişlerim](#siparişlerim-ve-sipariş-detayı) › Sipariş onayı.

**Not (iki modda da, ödeme kuruluşu bağlanana kadar; K-97):**

- Kartla ödemede 1,5 saniyelik "3D Secure doğrulanıyor…" beklemesinden sonra
  ödeme onaylanmış sayılır; para çekilmez.
- Kart programı, kartın ilk 6 hanesinden sabit bir kuralla seçilir;
  bağlanınca ödeme kuruluşunun kart (BIN) sorgusundan gelecek.
- Siparişte karttan yalnızca marka, program, son 4 hane, taksit sayısı, banka
  adı ve komisyon oranı saklanır.

---

## 12. Sözleşmeler

**Ön Bilgilendirme Formu** ve **Mesafeli Satış Sözleşmesi** (6502 sayılı Kanun
ve Mesafeli Sözleşmeler Yönetmeliği gereği ödeme öncesi onaylanır).

- **Üstteki otomatik tablolar:**
  - **Satıcı:** Unvan, merkez ofisin adresi, telefon, e-posta, MERSİS No
    (panelde Mağaza Ayarları › Şirket ve İletişim'den; boşsa "[—]", örnek
    veride boş).
  - **Alıcı:** Ad soyad ya da unvan, e-posta, telefon, teslimat adresi, fatura
    bilgileri.
  - **Sözleşme konusu ürünler:** Ürün (seçeneğiyle), adet, KDV dahil birim
    fiyat, toplam.
  - **Tutarlar ve ödeme:** Ürünler toplamı, kargo ücreti, vade farkı (varsa),
    ödenecek toplam tutar (KDV dahil), ödeme şekli ("Visa •••• 1111 · 3
    taksit" gibi) ve sipariş tarihi.
- **Altındaki metin:** Teslimat, cayma hakkı gibi bölümleri içerir; panelden
  (Yasal Metinler) düzenlenir.
- **Nerede ne görünür:**
  - Ödeme sayfasında o siparişin bilgileriyle doldurulur.
  - Sipariş detayından açılan kopya, onaylanan anın bilgilerini gösterir.
  - `/yasal/...` sayfalarında tablolar boş şablondur: "Sipariş sırasında
    doldurulur".

---

## 13. Üyelik

- **Ayrı oturumlar:** Site ile panelin oturumları ayrıdır. Panelden çıkış
  yapmak sitedeki oturumu etkilemez, tersi de öyle.
- **Kimler giriş yapabilir:** Site yalnızca **Bireysel** ve **Kurumsal**
  hesapları kabul eder.
  - Yönetici hesabıyla sitede giriş denenirse yanlış şifreyle aynı mesaj
    çıkar ("E-posta ya da şifre hatalı."). Böylece yönetici e-postaları ele
    verilmez.
- **Askıya alma:** Panelde askıya alınan hesabın açık oturumu hemen kapanır.

### Giriş (`/giris`)

- **Form:** E-posta ve Şifre; **Şifremi unuttum**, "Hesabınız yok mu?
  **Üye Ol**". Adreste `?next=` varsa **Üye Ol** bağlantısı onu taşır.
- **Teknik servis bağlantısı:** Formun altında "Yetkili servis misiniz?
  **Teknik Servis Girişi**" yazar; bağlantı teknik servis panelinin kendi
  giriş sayfasını (`/teknik-servis/giris`) açar (KARARLAR K-131;
  [TEKNIK-SERVIS.md](TEKNIK-SERVIS.md)). Servis hesabı bu formdan giremez.
- **Hata mesajları** (KARARLAR K-94):
  - "E-posta ya da şifre hatalı.": hesap yoksa da şifre yanlışsa da aynı
    mesaj; bir e-postanın üye olup olmadığı belli olmaz.
  - "Hesabınız askıya alınmış. Lütfen bizimle iletişime geçin."
  - "Çok fazla deneme yapıldı. 15 dakika sonra tekrar deneyin.": bir hesaba
    15 dakikada 10 yanlış şifre girilince o hesaba 15 dakika giriş
    yapılamaz (doğru şifreyle de). Yalnızca veritabanı modunda.
- E-posta büyük/küçük harf duyarsızdır.
- Hesabını silen üye buraya gelir (`/giris?hesap=silindi`); formun üstünde
  "Hesabınız silindi." yazar.
- **Girişten sonra nereye gider:**
  - Adreste `?next=` varsa ve site içi bir adresse oraya gider (ör. ödemeden
    gelindiyse ödemeye).
  - Başka bir siteye yönlendirme denemeleri reddedilir.
  - Yoksa Hesabım'a gider.

### Üye Ol (`/kayit`)

- **Ödemeden gelen ziyaretçi:** Ödeme sayfasındaki giriş duvarında **Üye
  Ol** bağlantısı `/kayit?next=/odeme` adresini açar. Kayıttan sonra
  Hesabım yerine ödemeye dönülür; sepet olduğu gibi durur. `?next=` yalnızca
  site içi bir adresse kullanılır (girişle aynı kural); başka bir siteye
  yönlendirme denemesinde Hesabım'a gidilir. Giriş ve Üye Ol sayfaları
  birbirine geçerken `?next=` kaybolmaz.
- **Hesap türü:** **Bireysel** ya da **Kurumsal**.
- **Bayiler için not:** "Zenweld Bayisi Olmak İster misiniz? Bayilik
  Başvurusu →" yazar. Bayiler sitede hesap açmaz.
- **Alanlar:**
  - Zorunlu: Ad, Soyad, E-posta, Telefon, Şifre (en az 8 karakter), Şifre
    (Tekrar).
  - İsteğe bağlı: Şehir.
  - Yalnızca kurumsalda: Firma Ünvanı (zorunlu), Vergi Dairesi, Vergi No,
    Sektör.
- **Onaylar:**
  - **Kullanım Koşulları**'nı okudum ve kabul ediyorum: Zorunlu; bağlantı yeni
    sekmede açılır.
  - "Zenweld'den haber ve kampanya e-postaları almak istiyorum": İsteğe bağlı,
    boş gelir.
- KVKK notu ve bot tuzağı vardır.
- **Hata mesajları** (gösterilişi: [1](#1-ortak-davranışlar) › Form
  hataları): Şifre (Tekrar)'ın altında "Şifreler eşleşmiyor.", onay
  kutusunun altında "Üye olmak için Kullanım Koşulları'nı kabul
  etmelisiniz.", şifrenin altında "Şifre en az 8 karakter olmalıdır.",
  e-postanın altında "Geçerli bir e-posta adresi girin."; boş zorunlu
  alanda "Bu alanı doldurun.". "Bu e-posta adresi zaten kayıtlı." kayıt
  sırasında anlaşılır ve özette yazar.
- **Kayıt sonrası:**
  - Hesap hemen aktif olur ve oturum açılır; üye Hesabım'a gider. Panelden
    onay gerekmez; üye siteyi hemen kullanabilir.
  - `info@zenweld.com`'a "Yeni üye" e-postası gider: ad, e-posta, telefon,
    şehir, tür, firma ve bülten izni.

### Şifremi Unuttum (`/sifremi-unuttum`)

- E-posta girilir, **Sıfırlama Bağlantısı Gönder**'e basılır.
- Hesap olsa da olmasa da aynı mesaj çıkar (KARARLAR K-95): "Bu e-postayla
  kayıtlı bir hesap varsa şifre sıfırlama bağlantısı gönderildi. Bağlantı 1
  saat geçerlidir. Gelen kutunuzda yoksa istenmeyen e-postalara bakın."
- **Veritabanı modunda** hesap varsa (aktif bireysel ya da kurumsal üye)
  üyenin e-postasına bağlantı gider: "Zenweld şifre sıfırlama". Bağlantı 1
  saat geçerlidir ve bir kez kullanılır. Aynı hesap için 15 dakikada bir
  bağlantı gönderilir; yeni bağlantı eskisini geçersiz kılar. E-posta
  Resend kurulunca gider ([SUNUCU.md](SUNUCU.md) › 9).
- **Demo modunda** e-posta gönderilmez.

### Yeni Şifre (`/sifre-sifirla`)

E-postadaki bağlantı bu sayfayı açar (`/sifre-sifirla?anahtar=…`).

- Alanlar: Yeni Şifre (en az 8 karakter), Yeni Şifre (Tekrar). Düğme:
  **Şifreyi Değiştir**.
- Başarılıysa üyenin bütün oturumları kapanır ve Giriş sayfası açılır:
  "Şifreniz değiştirildi. Yeni şifrenizle giriş yapabilirsiniz."
- Bağlantı yoksa, süresi dolmuşsa ya da kullanılmışsa: "Bağlantı geçersiz ya
  da süresi dolmuş. Lütfen yeniden şifre sıfırlama isteyin." ve **Yeni
  bağlantı iste** (Şifremi Unuttum'a gider).
- Diğer hatalar: "Şifreler eşleşmiyor.", "Şifre en az 8 karakter
  olmalıdır."
- Sayfa arama motorlarına kapalıdır.

### Çıkış (`/cikis`)

Oturumu kapatır ve kısa bir süre sonra anasayfaya gider. Üst menüdeki **Çıkış
Yap** da aynı işi yapar.

**Üyelik nerede çalışır:**

- **Veritabanı modunda** (`DATA_SOURCE=database`): kayıt, giriş,
  çıkış, profil, şifre değiştirme ve hesap silme sunucudan yapılır. Şifre
  güçlü özetle saklanır; oturum yalnızca sunucunun okuyabildiği bir çerezde
  durur ve 30 gün sürer (site kullanıldıkça uzar). Sayfa yenilense de oturum
  açık kalır.
- **Demo modunda** şifreler tarayıcıda karşılaştırılır; bu gerçek bir
  güvenlik değildir.
- Veritabanı modunda giriş yapmış üyenin adresleri, favorileri,
  siparişleri ve iade talepleri de sunucudadır; başka cihazda
  giriş yapınca aynısı görünür. Teklifler, garantiler ve formlar da
  sunucudadır.

---

## 14. Hesabım

Adres: `/hesabim/...`.

- **Girişsizse:** "Giriş Yap" kutusu çıkar.
- **Üst kısım:** "Hoş geldiniz, <Ad Soyad>" ve hesap türü rozeti (Bireysel /
  Kurumsal).
- **Menü:** Genel Bakış, Profil, Tekliflerim, Siparişlerim, Favorilerim,
  Garantilerim, Servis Taleplerim, Mesajlarım, Adreslerim. Alt sayfalarda da (ör. sipariş
  detayı) ilgili menü seçili kalır. Çıkış Yap menünün sonundadır.
  Geniş ekranda (1024 px ve üstü) menü soldaki listedir; daha dar
  ekranda sayfa başlığının altında tek satır, yana kayan sekmelerdir
  (aynı bağlantılar, aynı sıra; seçili bölüm görünür kalır), böylece
  telefonda sayfanın içeriği ilk ekranda başlar.
- **Durum rozetleri:** Siparişlerde, servis taleplerinde, iadelerde,
  tekliflerde, mesajlarda ve garanti kayıtlarında (Fatura Kontrol) rozet
  aynı dört anlamdan birini taşır: sizi bekliyor (havale bekleniyor, ücret
  onayı, fatura istendi, teklif gönderildi), Zenweld'de ilerliyor,
  tamamlandı, reddedildi ya da iptal edildi. Aynı anlam her sayfada aynı
  görünür; Talep Durumu ve Garanti Sorgula sayfaları da bu ölçeği
  kullanır. Yönetim ve servis panelleri kendi rozetlerinde kalır.
- Bu sayfalar arama motorlarına kapalıdır.

### Genel Bakış

Tekliflerim, Siparişlerim, Favorilerim, Garantilerim, Servis Taleplerim ve
Mesajlarım için sayı kartları; kartlar ilgili sayfaya gider. Veritabanı
modunda teklif, sipariş, garanti, servis talebi ve mesaj sayısı sunucudan
gelir; gelene kadar "…" yazar.

### Profil

- **Alanlar:**
  - Ad, Soyad, Telefon, Şehir.
  - E-posta: Değiştirilemez.
  - Yalnızca kurumsalda: Firma Ünvanı, Vergi Dairesi, Vergi No.
- **Kaydet:** "Profiliniz güncellendi." yazar.
- **Şifre Değiştir:** Mevcut Şifre, Yeni Şifre (en az 8 karakter), Yeni Şifre
  (Tekrar).
  - Başarılıysa "Şifreniz değiştirildi." yazar ve alanlar boşalır; oturum
    açık kalır. Veritabanı modunda üyenin diğer cihazlardaki oturumları
    kapanır.
  - Hatalar: "Mevcut şifre hatalı.", "Şifreler eşleşmiyor.", "Şifre en az 8
    karakter olmalıdır."
- **Hesabımı Sil:** Açıklama: hesap ve kayıtlı adresler kalıcı olarak
  silinir, işlem geri alınamaz; siparişler, teklifler, servis ve iade
  talepleri, garanti kayıtları ve yorumlar silinmez.
  - Onay için şifre istenir, ardından "Hesabınız kalıcı olarak silinsin mi?"
    sorulur.
  - Şifre yanlışsa "Şifre hatalı." yazar, hesap silinmez.
  - Silinince oturum kapanır, Giriş sayfası açılır ve "Hesabınız silindi."
    yazar. Aynı e-postayla giriş "E-posta ya da şifre hatalı." der; aynı e-postayla
    yeniden üye olunabilir.
  - Sitede KVKK başvurusu (verilerini öğrenme, düzeltme, itiraz) için ayrı bir
    form yoktur; ileride düşünülecek ([YAPILACAKLAR.md](YAPILACAKLAR.md) ›
    Hesap silme — açık konular 10).

### Tekliflerim

- **Kart:** Üyenin gönderdiği teklif talepleri; teklif numarası, durum, tarih,
  ürün satırları (adet × ad — seçenek) ve müşteri notu.
- **Durumlar:** Yeni, İnceleniyor, Teklif Gönderildi, Kazanıldı, Kapandı.
  Panelde durum değişince burada hemen görünür.
- **Boşsa:** "Henüz teklif talebiniz yok."
- Veritabanı modunda teklifler sunucudan okunur; panelin iç notu ve atanan
  temsilci sunucudan da gelmez.

### Siparişlerim ve sipariş detayı

**Liste:**

- **Kart:** Sipariş no, tarih, durum, ürünler (seçenekleriyle), kargodaysa
  "kargo firması · takip no", tutar.
- Karta tıklayınca detay açılır.
- **Boşsa:** "Henüz siparişiniz yok." ve **Alışverişe Devam Et**.

**Detay** (`/hesabim/siparislerim/<sipariş-no>`):

- **Erişim:** Üye yalnızca kendi siparişini görür; değilse "Sipariş
  bulunamadı."
- **Sipariş onayı** (sipariş verilince açılan adres, `?yeni=1`): Hesabım
  başlığı ve menüsü olmadan kendi sayfasıdır.
  - Başlık "Siparişiniz alındı"; altında Sipariş No (kopyalanır), sipariş
    tarihi ve durumu, Toplam ve ödeme ("Visa •••• 1111 · 3 taksit" ya da
    "Havale / EFT").
  - **Sırada ne var?** üç adım:
    1. Kartla **Hazırlık**: "Ödemeniz onaylandı; siparişiniz
       hazırlanıyor." Havaleyle **Havale / EFT ile ödeme**: son ödeme
       tarihi ve sipariş numarasıyla ödeme metni (aşağıdaki "Ödeme
       bekleniyorsa" metni) ve banka hesapları.
    2. **Kargo**: "Kargoya verildiğinde kargo firması ve takip numarası
       sipariş detayında görünür."
    3. **Teslim ve iade hakkı**: "Teslimden itibaren 14 gün içinde sipariş
       detayından iade talebi açabilirsiniz."
  - Siparişte garantisi olan ürün (makine) varsa **Makinenizin garanti
    kaydını yapın**: seri numarasıyla kayıt, satıştan sonraki 30 gün
    içindeki kayıtta 12 ay ücretsiz uzatma, kayıtta siparişteki e-posta
    (KARARLAR K-133, K-139, K-152); **Garanti Kaydına Git** garanti kaydı
    formunu açar.
  - **Sipariş Detayını Gör** (aynı sipariş, Hesabım içinde) ve
    **Alışverişe Devam Et** (anasayfa).
  - Sipariş Özeti: ürünler ve tutarlar (aşağıdaki Ürünler gibi), teslimat
    adresi.
  - Onay adresi sonradan açılırsa ve sipariş ilk durumundan çıkmışsa
    (kartta Hazırlanıyor, havalede Ödeme Bekleniyor değilse) adres
    `?yeni=1` olmadan sipariş detayına döner.
- **Durum ve tarih:** Durum rozeti ve sipariş tarihi/saati.
- **Sipariş Durumu çizelgesi:**
  - Adımlar: (havalede) Ödeme Bekleniyor → Hazırlanıyor → Kargoya Verildi →
    Teslim Edildi. Geçilen adımlar tarihleriyle görünür.
  - İptal edilmiş siparişte geçilen adımlar ve iptal anı ile nedeni yazar.
- **Ödeme bekleniyorsa:** "Ödemenizi <son tarih> tarihine kadar aşağıdaki
  hesaplardan birine yapın; açıklamaya <sipariş no> yazın..." ve banka
  hesapları (IBAN kopyalanır).
- **Kargoya verildiyse:** Kargo firması ve takip numarası (kopyalanır).
  Firmanın takip adresi panelde girildiyse yanında **Kargoyu takip et ↗**
  bağlantısı çıkar; kargo firmasının sayfasını takip numarasıyla yeni
  sekmede açar (KARARLAR K-105). Örnek veride takip adresleri boştur.
- **Ürünler:** Ürün ve seçenek, adet, satır tutarı; Ara Toplam, kupon
  (varsa, "Kupon (<KOD>)"), Kargo, vade farkı (varsa), Toplam.
- **Ödeme, adresler ve sözleşmeler:**
  - Ödeme: "Visa •••• 1111 · 3 taksit", "Tek çekim" ya da "Havale / EFT".
  - Teslimat adresi ve fatura bilgileri.
  - Sözleşmeler: Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi, sipariş
    anının bilgileriyle.
- **İade Talebi** (bireysel ve kurumsal üyede; kurallar
  [IS-KURALLARI.md](IS-KURALLARI.md#7-sipariş-durumları)):
  - Bölüm, siparişin iade talebi varsa ya da talep açılabiliyorsa görünür.
  - Açılmış talepler: numara, durum (Yeni, İnceleniyor, Onaylandı,
    Reddedildi), tarih-saat, ürünler ve neden.
  - Talep açılabiliyorsa: "Teslim tarihinden itibaren 14 gün içinde iade
    talebi oluşturabilirsiniz. Son gün: <tarih>." ve **İade Talebi Oluştur**.
  - Form: iade edilecek her ürün için adet (0'dan iade edilebilecek adede
    kadar), İade nedeni (Vazgeçtim, Kusurlu ürün, Yanlış ürün gönderildi,
    Diğer), Açıklama (isteğe bağlı); **Talebi Gönder**, **Vazgeç**. Ürün
    seçilmezse "İade edilecek en az bir ürün seçin."
  - Gönderince: "İade talebiniz alındı. Talep numaranız <IAD-…>. Talebiniz
    incelendikten sonra sizinle iletişime geçilecek; onaylanırsa ödeme iadesi
    ayrıca yapılır." Talep info@zenweld.com'a e-postayla da gider.
- **Süresi dolan havale:** Ödeme süresi dolan havale siparişleri,
  Hesabım, Siparişlerim ya da sipariş detayı açıldığında iptal edilir.
  Veritabanı modunda bunu sunucu yapar ve kupon hakkını geri verir (K-97);
  canlıda ayrıca günlük zamanlanmış bir iş yapmalıdır.
- **Nerede tutulur:** Veritabanı modunda siparişler ve iade talepleri
  sunucudadır; üye başka cihazda giriş yapınca da görür. Demo
  modunda tarayıcıdadır. Siparişin ve iade talebinin panelde yazılan iç
  notu Hesabım'a gelmez (sunucudan da).

### Favorilerim

- **Liste:** Favorilere eklenen ürünlerin kartları. Yayından kaldırılan ürün
  görünmez.
- **Boşsa:** "Henüz favori ürününüz yok."
- **Nerede tutulur** (KARARLAR K-96):
  - Giriş yapmadan eklenen favoriler tarayıcıda durur.
  - Veritabanı modunda giriş yapmış üyenin favorileri hesabındadır; her
    cihazda aynı liste görünür. Üye giriş yapınca tarayıcıdaki favoriler
    hesaba eklenir ve tarayıcıdan silinir.
  - Çıkış yapınca kalpler boş görünür; favoriler hesapta kalır, tekrar
    girişte geri gelir.
  - Demo modunda favoriler üyeye değil tarayıcıya bağlıdır.
- **Sınır:** En fazla 500 favori. Dolunca kalbe basıldığında "En fazla 500
  favori ekleyebilirsiniz." uyarısı çıkar.

### Garantilerim

- **Kapsam:** Üyenin e-posta adresiyle yapılmış garanti kayıtları
  (büyük/küçük harf farkı gözetilmez).
- **Kart:** Ürün, seri numarası, kayıt tarihi, garanti başlangıcı (kayıt
  gününden farklıysa, geç kayıtta), garanti bitişi ve uzatılmış garantide
  "Uzatılmış garanti" rozeti.
- **Faturayı aç:** Faturayla yapılmış kayıtta faturayı yeni sekmede açar
  (KARARLAR K-133). Veritabanı modunda fatura yalnızca kaydın sahibine
  (aynı e-postayla giriş yapmış üye), yöneticiye ve teknik servislere
  açılır.
- **Fatura kontrolü:** Kartta "Fatura kontrolü: <durum>" rozeti (eski
  kayıtta yok). Reddedilen kayıtta "Geçersiz" rozeti, bitiş tarihi üstü
  çizili; ret ya da yeni fatura isteminde açıklama ve Zenweld'in notu.
  Yeni fatura istendiyse "… Garanti Sorgulama sayfasından yükleyin." ve
  **Garanti Sorgulama** bağlantısı (K-142).
- **Yeni Garanti Kaydı** düğmesi kayıt formuna gider.
- **Boşsa:** "Kayıtlı garanti bulunamadı." ve Garanti Kaydı.
- Veritabanı modunda garantiler sunucudan okunur.

### Servis Taleplerim

`/hesabim/servis-taleplerim` (KARARLAR K-134; teknik servis modülü 3.
aşama).

- **Kapsam:** Üyenin giriş yapmışken gönderdiği servis talepleri, en yeni
  önce.
- **Kart:** Talep no, durum rozeti, tarih; Model (altında makine türü),
  Seri Numarası, Servis Talep Nedeni, Konum (ilçe / il), şikayet ve
  açılır **Durum geçmişi** (tarih-saat ve durum).
- **Durumlar:** Talep alındı, Servise atandı, Servis üstlendi, İnceleniyor,
  Ücret onayı bekleniyor, İşlemde, Tamamlandı, İptal (panelle aynı yazı).
- **Servisiniz:** Servis talebi üstlendikten sonra (Servis üstlendi,
  İnceleniyor, Ücret onayı bekleniyor, İşlemde, Tamamlandı) servisin adı,
  adresi ve telefonu görünür; öncesinde görünmez.
- **Ücret onayı** (garanti dışı iş; 5.2, K-153): servis listeyi onaya
  gönderince kartta "Ücret onayı" kutusu çıkar: "Servis, makinenizin
  garanti dışı onarımı için aşağıdaki ücreti onayınıza sundu. Onarım
  onayınızdan sonra yapılır; reddederseniz sizden ücret alınmaz."; satırlar
  (Parça / İşçilik / Kurulum / Yol: ad × adet ya da km, tutar) ve "Toplam
  (KDV dahil)". **Ücreti onaylıyorum** → "Ücreti onayladınız", durum
  İşlemde. **Reddediyorum** önce sorar ("Ücreti reddederseniz makineniz
  onarılmadan iade edilebilir. Reddetmek istiyor musunuz?") → "Ücreti
  reddettiniz", durum İnceleniyor. Servis kararı müşteri adına işlediyse
  "Kararınızı servis sizin adınıza işledi (telefonla | yüz yüze)." yazar.
  Kutu son gönderilen listeyi gösterir; servis hizmet bedelini (hakediş)
  göstermez.
- **E-postalar** (5.3): liste onaya gidince müşteriye "Servis ücreti
  onayınızı bekliyor — <no>" (satırlar, toplam ve onay sayfasının adresi),
  iş tamamlanınca "Servis talebiniz tamamlandı — <no>" gider
  (info@zenweld.com'dan; demo modunda gönderilmez).
- **Kapanış nedeni:** servis ücreti reddedilen işi onarmadan kapattıysa
  "Kapanış nedeni: Müşteri ücreti reddetti; makine onarılmadan iade
  edildi."
- Durum geçmişinde ret ve yeniden atama tek "Servise atandı" satırıdır;
  servisin adı ve notları, iç not görünmez.
- **Boşsa:** "Henüz servis talebiniz yok." ve **Servis Talebi Oluştur**.
- Veritabanı modunda talepler sunucudan okunur; iç not, atama ayrıntısı ve
  servis üstlenmeden servis bilgisi sunucudan da gelmez.

### Mesajlarım

`/hesabim/mesajlarim` (KARARLAR K-130).

- **Kapsam:** Üyenin giriş yapmışken gönderdiği mesajlar (İletişim formu
  ve ürün sayfasındaki destek sorusu), en yeni önce. Giriş yapmadan
  gönderilen mesaj burada görünmez.
- **Kart:** Ürün sorusunda ürün adı, iletişim formunda konu; durum rozeti,
  tarih, tür (İletişim formu / Ürün sorusu) ve mesajın tamamı.
- **Durum:** Zenweld panelden e-posta yazınca "Yanıtlandı"; öncesinde
  "Yanıt bekleniyor".
- **Zenweld'in yanıtı:** Panelden yazılan her yanıt tarihiyle mesajın
  altında, eskiden yeniye. Gönderilemeyen e-posta, Zenweld'e giden
  bildirim, iç not ve yanıtı yazanın adı gösterilmez.
- **Boşsa:** "Henüz mesajınız yok." ve **Bize Yazın** (İletişim sayfası).
- Veritabanı modunda mesajlar sunucudan okunur; iç not, iletişim bilgileri
  ve yanıtı yazanın adı sunucudan da gelmez.

### Adreslerim

- **Kart:**
  - Başlık, "Varsayılan" rozeti, ad soyad, açık adres, ilçe / il ve telefon.
  - Düğmeler: **Düzenle**, **Varsayılan yap**, **Sil**. Silmeden önce
    "“<başlık>” adresi silinsin mi?" diye sorulur.
- **Yeni Adres Ekle:** Ödeme sayfasındaki adres alanları ve başlık.
- **Varsayılan:** İlk eklenen adres varsayılan olur. Varsayılan adres
  silinirse kalan adreslerden ilk eklenen varsayılan olur. Ödeme sayfasında
  varsayılan adres seçili gelir.
- **Sınır:** En fazla 20 adres. Fazlasında form "En fazla 20 adres
  kaydedebilirsiniz." der.
- **Nerede tutulur:** Veritabanı modunda üyenin hesabında (her cihazda aynı);
  demo modunda tarayıcıda.
- **Boşsa:** "Kayıtlı adres yok" (altındaki açıklama yer tutucu).

---

## 15. Teklif Al

Adres: `/teklif-al`. Kurumsal müşteriler içindir (KARARLAR K-25); vadeli
ödeme ve çekle almak isteyen firma buradan teklif ister, satış ekibi
teklifi ayrıca hazırlar. Giriş gerekmez; üyede bilgiler hesaptan gelir.
Formun soruları henüz tam doğru değil; düzenlenecek
([YAPILACAKLAR.md](YAPILACAKLAR.md) › Teklif Al formu).

**Ürün sayfasında teklife ekleme düğmesi yoktur ve olmayacaktır** (karar,
bkz. [KARARLAR.md](KARARLAR.md)). Ürünler yalnızca bu sayfadaki listeden
seçilir. Siteden Teklif Al'a anasayfadaki tanıtım alanı ve teklif bandından
gelinir.

**Adımlar:**

- Dört adımlıdır; üstteki adım çubuğuna tıklanarak da geçilir.
- 2. ve sonraki adımlara geçmek için 1. adımın eksiksiz olması gerekir.
- Önceki ve İleri düğmeleri vardır; son adımda **Teklif Talebini Gönder**.

1. **Firma Bilgileri:**
   - Zorunlu: Yetkili Kişi, E-posta (biçimi kontrol edilir), Telefon.
   - Firma Ünvanı: Ziyaretçi ve kurumsal üye için zorunlu, bireysel üye için
     isteğe bağlı.
   - İsteğe bağlı: Vergi No, Şehir.
   - Hata mesajları (alanın altında; [1](#1-ortak-davranışlar) › Form
     hataları): boş zorunlu alanda "Bu alanı doldurun.", e-posta biçimi
     yanlışsa "Lütfen geçerli bir e-posta adresi girin." Eksik varken
     sonraki adımlara geçilmez; 1. adım açılır.
2. **Ürünler** (KARARLAR K-79, K-80):
   - **Ürün Seçin** (Teklif Al ürün listesi; ana sayfadaki
     [Ürün Seçici](#9-ürün-seçici) testinden ayrıdır): "Makine grubunu ve
     türünü seçin, sonra modele tıklayın. Seçenekli modelde seçenekler altta
     açılır."
     - **Gruplar:** Ekipmanlar'ın grupları (Lazer Makineleri, Kaynak
       Makineleri) yan yana düğmelerdir; her birinde "N model" yazar. Sıra
       menüdekiyle aynıdır; açılışta ilk grup seçilidir.
     - **Türler:** Altında seçili grubun alt kategorileri model sayısıyla
       sıralanır; açılışta ilki seçilidir. Telefonda yana kayar.
     - **Modeller:** Seçili türün modelleri fotoğraf ve adla satır satır
       listelenir (kategorideki "Önerilen" sırayla). Altında seçenekli
       modelde "Seçenekli", seçeneksizde ürün kodu yazar; listeye eklenmiş
       modelde "✓ Listede" çıkar.
     - Bu listede Ekipmanlar'daki yayındaki ürünlerin hepsi vardır; diğer
       bölümlerin ürünleri yoktur. Ürünü olmayan tür ve grup görünmez.
   - **Seçilen model:** Modele tıklayınca altında bir panel açılır (aynı
     modele tekrar tıklayınca kapanır; telefonda sayfa panele kayar):
     - Fotoğraf, tür adı, model adı ve "Ürün kodu".
     - Seçenekli modelde seçenek düğmeleri ürün sayfasındakiyle aynıdır:
       açılışta ilk kombinasyon seçilidir; seçime göre fotoğraf ve ürün kodu
       değişir; diğer seçimlerle satılmayan değer soluk görünür.
     - Adet (− / +, en az 1) ve **Teklif Listesine Ekle**; eklenince
       "Teklif listenize eklendi." yazar.
     - Aynı ürün ve kombinasyon tekrar eklenirse listedeki adet artar.
   - **Teklif Listeniz (N):** Her satırda seçilen kombinasyonun fotoğrafı,
     ürün adı, altında seçenekler ve ürün kodu ("Torç Uzunluğu: 5 m ·
     ZW30100000024-5M"), adet kutusu (en az 1) ve silme düğmesi (Çıkar).
     Seçenekli ürünün her kombinasyonu ayrı satırdır.
   - **Saklanma (Demo notu):** Liste tarayıcıda tutulur. Yayından kalkan ya da
     Ekipmanlar dışına taşınan ürün ve seçeneği artık bulunmayan satır
     gösterilmez.
   - **Liste boşsa:** "Teklif listeniz boş. Yukarıdan model seçip listeye
     ekleyin."
3. **Ödeme Tercihi** (zorunlu):
   - Seçenekler: **Vadeli Ödeme**, **Çek ile Ödeme**, **Havale / EFT**,
     **Görüşelim**.
   - Vadeli'de **Vade (gün):** 30 / 45 / 60 / 90 / 120 (varsayılan 60).
   - **Notunuz** alanı vardır; örnek yazısı "Örneğin: 2 adet MIG makinesi,
     380V trifaze; teslimat İstanbul." şeklindedir.
4. **Özet:**
   - Firma ve iletişim bilgileri.
   - Ürünler (adet × ad — seçenek).
   - Ödeme tercihi (vadeli ise gün sayısıyla) ve not.

**Gönderince:**

- **Kayıt:** Teklif `TKL-<yıl>-<4 haneli sıra>` numarasıyla **Yeni**
  durumunda kaydedilir. Veritabanı modunda kaydı sunucu yapar;
  listedeki bir ürün artık yoksa "Teklif listenizdeki bazı ürünler değişti
  ya da artık listelenmiyor. Listenizi kontrol edin." yazar.
  - Her satırda o anki ürün adı, seçenek adı ve ürün kodunun kopyası
    saklanır.
  - Üye gönderdiyse teklif Hesabım › Tekliflerim'de görünür.
- **E-posta:** `info@zenweld.com`'a "Yeni teklif talebi" e-postası gider.
  Satırlar "adet × ad (seçenek) · kod" biçimindedir.
- **Ekran:**
  - Teklif listesi boşalır.
  - Formun yerinde gönderim kutusu açılır ([16. Formlar](#16-formlar) ›
    Gönderince): "Teklif talebiniz alındı", **Teklif Numaranız** (yanında
    **Kopyala**) ve "Satış ekibimiz en geç 1 iş günü içinde sizinle
    iletişime geçecek."
  - Düğmeler: (üyeyse) **Tekliflerim** ve **Ana Sayfaya Dön**.
- Bot tuzağı vardır.

---

## 16. Formlar

**Gönderince (bütün formlarda aynı):** Teklif Al, iletişim, bayilik
başvurusu, servis talebi ve garanti kaydı gönderilince formun yerinde aynı
kutu açılır: onay işareti, başlık, (varsa) kayıt numarası ve yanında
**Kopyala**, sırada ne olduğu, altında önce ana eylem sonra ikincisi.
Sayfanın başlığı yerinde kalır. Kutu ekrana kaydırılır, odak başlığına
alınır ve ekran okuyucuya duyurulur (telefonda altbilgide kalmaz).
Gönderme düğmeleri her formda büyük boydadır (telefonda tam genişlik) ve ne
gönderdiğini söyler (**Mesajı Gönder**, **Başvuruyu Gönder**…).

### İletişim (`/iletisim`)

- **Form:**
  - Zorunlu: Ad Soyad, E-posta, Konu, Mesajınız.
  - KVKK notu ve bot tuzağı vardır.
- **Sonuç:**
  - Gönderme düğmesi **Mesajı Gönder**.
  - Başarı: form yerine "Mesajınız alındı — En kısa sürede dönüş
    yapacağız." ve **Ana Sayfaya Dön**.
  - Hata: "Mesajınız şu an gönderilemedi. Lütfen tekrar deneyin ya da
    info@zenweld.com adresine e-posta gönderin."
- **Kayıt:** Demo modunda form ulaşınca (demo adresinde e-posta gitmese de)
  mesaj tarayıcıya da kaydedilir ve
  aynı tarayıcıda panelin Mesajlar ekranında görünür (KARARLAR K-109).
  Veritabanı modunda mesaj veritabanına kaydedilir; kayıt
  yapıldıysa e-posta gitmese de başarı mesajı çıkar. Üye girişliyse mesaj
  ve Zenweld'in panelden yazdığı yanıt Hesabım › [Mesajlarım](#mesajlarım)'da
  görünür (KARARLAR K-130); başarı kutusunda ayrıca "Mesajınızı ve
  yanıtımızı Hesabım › Mesajlarım'da da görebilirsiniz." yazar ve ilk
  düğme **Mesajlarım** olur. Ziyaretçide bu satır ve düğme çıkmaz.
- **Ofislerimiz:** Panelde girilen ofislerin kartları, panelindeki sırayla
  (örnek veride İstanbul ve İzmir).
  - Kartta şehir, başlık (merkezde ticari unvan, diğerlerinde "Zenweld
    <şehir>"), adres, telefonlar (tıklayınca arar) ve e-posta yer alır.
  - Gömülü Google haritası vardır; haritaya tıklamak ya da **Yol tarifi al**
    Google Haritalar'da yol tarifini açar.

### Bayilik Başvurusu (`/bayilik-basvurusu`)

- **Firma Bilgileri:**
  - Zorunlu: Firma Unvanı, Şehir.
  - İsteğe bağlı: Vergi Dairesi / No, Faaliyet Alanı ("Örn. hırdavat, sanayi,
    metal işleme"), Çalıştığınız Markalar.
  - Seçmeli: Sektörde Kaç Yıldır Faaliyettesiniz? (0–2 / 3–5 / 6–10 / 10+),
    Showroom / Mağazanız Var mı? (Evet / Hayır), Teknik Servis Verebiliyor
    musunuz? (Evet / Hayır).
- **İletişim:**
  - Zorunlu: Yetkili Kişi, E-posta, Telefon.
  - İsteğe bağlı: Eklemek İstedikleriniz.
- KVKK notu ve bot tuzağı vardır. Gönderme düğmesi **Başvuruyu Gönder**.
- **Kayıt:** `info@zenweld.com`'a "Bayilik başvurusu — <firma>" e-postası
  gider. Demo modunda form ulaşınca (demo adresinde e-posta gitmese de) başvuru tarayıcıya da kaydedilir ve
  aynı tarayıcıda panelin Bayilik Başvuruları ekranında görünür (KARARLAR
  K-109). Veritabanı modunda başvuru veritabanına kaydedilir;
  kayıt yapıldıysa e-posta gitmese de başarı ekranı çıkar.
- **Sonuç:**
  - Başarı: Form yerine "Başvurunuz Alındı — İlginiz için teşekkür ederiz.
    Sizlere info@zenweld.com maili üzerinden dönüş sağlıyor olacağız." ve
    **Ana Sayfaya Dön** görünür.
  - Hata: "Başvurunuz şu an iletilemedi. Lütfen tekrar deneyin ya da
    info@zenweld.com adresine e-posta gönderin."

### Servis Talebi (`/servis-talebi`)

Teknik servis modülünün 3. aşamasıyla değişti (KARARLAR K-134, K-143;
[TEKNIK-SERVIS.md](TEKNIK-SERVIS.md)). Kurallar:
[IS-KURALLARI.md › Servis talebi](IS-KURALLARI.md#9-servis-talebi).

- **Üstte:** "Garanti kapsamındaki işler için **Garanti Koşulları**
  geçerlidir." (yeni sekme) ve "Açtığınız talebin durumunu öğrenmek için:
  **Talep Durumu**" (durum sorgusu).
- Form üç başlıklı bölümdür: **Makine** ("Seri numarasıyla makinenizi ve
  garanti durumunu buluruz."), **Talep** ("Ne yapılmasını istediğinizi
  seçin ve sorunu kısaca anlatın.") ve **Firma / Şahıs Bilgileri**
  ("Talebinizi üstlenen servis bu bilgilerle size ulaşır."). Onay ve
  gönder düğmesi en sondadır.
- **Seri Numarası:** Zorunlu, ilk alan ("Yazınca makineniz bulunur, model
  kendiliğinden gelir."; örnek biçim "ZW250-2026-000000" alanın içinde
  silik yazar). Altında **Seri numarası nerede?** açılır yardımı:
  "Makinenin arka etiketinde yazar.", "Etiketteki gibi, tireleriyle
  birlikte yazın. Büyük ya da küçük harf fark etmez. Örnek biçim:
  ZW250-2026-000000" ve "Etiket okunmuyorsa **İletişim** sayfasından bize
  yazın." (yeni sekme). Ziyaretçi yazmayı bırakınca seri numarası aranır
  ve altında bir kutu çıkar:
  - Satış kayıtlarında varsa "Makineniz kayıtlarımızda: <model>." ve makine
    türü ile model alanları gizlenir.
  - **Garanti durumu:** Garantili (bitiş tarihiyle), Garanti: fatura
    kontrolde, Garanti süresi dolmuş, Garanti geçersiz (fatura
    reddedildi) ya da Garanti kaydı yok.
  - Garanti kaydı yoksa: "Bu makinenin garanti kaydı yok. Faturanızı
    eklerseniz garanti kaydınız da açılır; Zenweld faturanızı kontrol eder.
    Eklemezseniz servis işi garanti dışı yürür." ve **Faturamı ekle
    (garanti kaydı açılsın)** kutusu. İşaretlenince Posta Kodu, Fatura No,
    Fatura Tarihi, Satıcı VKN ve fatura dosyası istenir; Zenweld'in
    doğrudan sattığı makinede yalnızca Posta Kodu. Sitede satılan makinede
    formdaki E-posta siparişteki e-postayla aynı olmalı; değilse "Bu
    makine sitemizden başka bir e-posta adresiyle satın alınmış. Garanti
    kaydını siparişte kullandığınız e-posta adresiyle yapın." yazar ve
    talep de gönderilmez (K-152).
- **Makine bilgileri** (seri numarasının sonucu geldikten sonra ve
  yalnızca satış kayıtlarında değilse; seri numarası yazılmadan
  sorulmaz):
  - **Makine Türü:** Zorunlu. Kaynak Makineleri ve Lazer Makineleri
    gruplarının kategorileri, grup başlıklarıyla listelenir.
  - **Model:** Zorunlu. Seçilen kategorinin yayındaki ürünleri, ada göre;
    önce makine türü seçilmelidir.
- **Servis Talep Nedeni:** Zorunlu, birden fazla seçilebilir: Kurulum,
  Bakım, Onarım, Kullanım/Bakım Eğitimi.
- **Müşteri Şikayeti:** Zorunlu, en fazla 400 karakter (sayaç görünür).
- **"Firma / Şahıs Bilgileri"** (hepsi zorunlu): Firma /
  Şahıs Adı, Adres, İl, İlçe, E-posta, Telefon, Yetkili Kişi, Yetkili Kişi GSM.
  - **İl:** 81 illik açılır liste, alfabetik ("İl seçin"). Üyede hesaptaki
    il listede varsa seçili gelir.
- **KVKK metni** (onayın üstünde): "Talebinizin yerine getirilebilmesi için
  adınız, telefonunuz, e-postanız ve adresiniz, talebinizi üstlenecek Zenweld
  yetkili servis noktasıyla paylaşılır."
- **Onay:** "**Gizlilik sözleşmesini** okudum, kabul ediyorum." Zorunlu;
  bağlantı yeni sekmede açılır.
- Bot tuzağı vardır.
- **Hata mesajları** (alanın altında; [1](#1-ortak-davranışlar) › Form
  hataları): "Makinenin seri numarasını yazın.", boş alanda "Bu alanı
  doldurun.", boş listede (makine türü, model, il) "Listeden bir seçim
  yapın.", "İli listeden seçin.", "En az bir servis talep nedeni seçin.",
  "Devam etmek için gizlilik sözleşmesini onaylayın."; seri numarası
  yazılır yazılmaz gönderilirse (sonucu henüz gelmeden) özette "Seri
  numaranız kontrol ediliyor. Birkaç saniye sonra yeniden gönderin.";
  fatura eklenmişse
  garanti kaydının fatura alanlarındaki hataları (ör. "Faturanızın
  fotoğrafını ya da PDF'ini ekleyin."). Kayıt sırasında anlaşılan sorunlar
  (siparişteki e-postayla uyuşmama, açık talep) özette yazar. Garanti
  kaydı alınamazsa talep de kaydedilmez. Makinenin açık talebi varsa (tamamlanmamış, iptal
  edilmemiş): "Bu makine için açık bir servis talebi var; tamamlanmadan ya
  da iptal edilmeden aynı makine için yeni talep açılamaz. Talebinizin
  durumunu Talep Durumu sayfasından ya da üyeyseniz Hesabım › Servis
  Taleplerim'den izleyebilirsiniz."; bu durumda faturayla garanti kaydı da
  açılmaz (K-159).
- **Gönderince:**
  - Fatura eklendiyse önce garanti kaydı açılır (Kontrol bekliyor; Fatura
    Kontrol'de en üstte).
  - Talep `SRV-<yıl>-<4 haneli sıra>` numarasıyla kaydedilir ve en yakın
    servis noktasına kendiliğinden atanır (**Servise atandı**); panelde
    Servis Kayıtları'na düşer.
  - `info@zenweld.com`'a "Yeni servis talebi" e-postası gider (türün
    alıcıları; seri numarası dahil).
  - Müşteriye "Servis talebiniz alındı — <no>" e-postası gider: "Talebiniz
    başarıyla oluşturulmuştur. En yakın yetkili servisimiz sizinle iletişime
    geçecektir.", talep no, özet ve durumun nasıl sorgulanacağı; servis
    bilgisi yok. Demo modunda gönderilmez, panelde talebin yazışmalarına
    "Gönderilmedi" olarak yazılır.
  - Atanan servise "yeni talebiniz var" e-postası gider (veritabanı modu;
    müşterinin kişisel bilgisi yok).
  - Formun yerinde (sayfa başlığı kalır) "Servis talebiniz alındı",
    **Talep Numaranız** (yanında **Kopyala**) ve "Talebiniz en yakın servis
    noktamıza iletildi; servis üstlenince sizinle iletişime geçecek." yazar.
    - Üyeyse "Talebinizi Hesabım › Servis Taleplerim'den
      izleyebilirsiniz." ve **Servis Taleplerim** düğmesi.
    - Üye değilse "Talebinizin durumunu talep numaranız ve telefonunuzun son
      4 hanesiyle Talep Durumu sayfasından sorgulayabilirsiniz." ve **Talep
      Durumu** düğmesi.
  - **Yeni talep oluştur** düğmesi seri numarası, makine, model, şikayet,
    nedenler, fatura ve onayı temizler; iletişim bilgileri kalır.
  - Veritabanı modunda talebi (ve garanti kaydını) sunucu kaydeder ve
    kuralları yeniden denetler.

### Servis Talebi Durumu (`/servis-talebi/durum`)

Üye olmayan müşteri talebini buradan izler (KARARLAR K-134). Arama
motorlarına kapalıdır, site haritasında yoktur.

- "Talep numaranızı ve talepte yazdığınız telefonun son 4 hanesini girin."
- **Talep No** (örnek "SRV-2026-0001"; büyük/küçük harf önemsiz) ve
  **Telefonun son 4 hanesi** (Telefon ya da Yetkili Kişi GSM; yalnızca
  rakam), **Sorgula**.
- İki alan da zorunlu ("Bu alanı doldurun."). Eşleşmezse "Talep numarası
  ve telefon eşleşmedi." formun üstündeki özette yazar
  ([1](#1-ortak-davranışlar) › Form hataları).
- Eşleşirse talebin kartı çıkar (Hesabım › Servis Taleplerim'deki kartla
  aynı). Ücret onayı bekliyorsa müşteri burada da onaylar ya da reddeder
  (sorgudaki talep no ve son 4 haneyle).
- Eşleşmezse "Talep numarası ve telefon eşleşmedi." Veritabanı modunda aynı
  adresten 15 dakikada 10 yanlış denemeden sonra "Çok fazla deneme
  yapıldı. 15 dakika sonra tekrar deneyin."
- Demo modunda sorgu yalnızca o tarayıcıdaki talepleri bulur.

---

## 17. Garanti

Garanti kaydında seri numarası, fatura, 30 gün kuralı ve Fatura Kontrol
teknik servis modülüyle geldi (KARARLAR K-133, K-139, K-142;
[TEKNIK-SERVIS.md](TEKNIK-SERVIS.md)).

**Adresler ve seçim:**

| Adres | Sayfa |
|---|---|
| `/garanti` | Seçim ekranı |
| `/garanti/kayit` | Garanti Kaydı formu |
| `/garanti/sorgulama` | Garanti Sorgulama formu |
| `/garanti/kosullar` | Garanti Koşulları metni ([21. bölüm](#21-yasal-metinler)) |

- Seçim ekranında "Ne yapmak istiyorsunuz?" başlığı ve iki kart vardır:
  **Garanti Kaydı** ("Makinenizi online kaydedin; 24 ay garantiye 12 ay
  eklensin"; menüde de bu açıklama) ve
  **Garanti Sorgula** ("Ürününüzün garanti kapsamını ve detaylarını
  görüntüleyin").
- Seçim yapılınca o seçeneğin adresine gidilir ve form kartların hemen altında
  açılır. Kayıt ve sorgulamanın ayrı adresleri ve başlıkları vardır.

**Garanti Kaydı formu** (sırayla):

- **Teklif** (formun üstünde): "Online kayıtla 36 ay garanti"; 24 ay
  (Zenweld garantisi), +12 ay (Online kayıtla ücretsiz uzatma), 36 ay
  (Toplam garanti) ve "Uzatma, makineyi fatura tarihinden sonraki 30 gün
  içinde kaydedip istediğinizde eklenir." (KARARLAR K-133, K-139).
- Form başlıklı bölümlerdir: **Makine** ("Önce seri numarasını yazın;
  fatura ve model gerekiyorsa ardından sorulur."), gerekirse **Fatura**,
  **Garanti Uzatması** ve **Kişi Bilgileri**. Seri numarası yazılmadan
  yalnızca Makine ve Kişi Bilgileri görünür; fatura, model ve uzatma
  seri numarasının sonucu gelince açılır.
- **Seri Numarası:** Zorunlu, ilk alan; ipucu "Yazınca makineniz bulunur,
  model kendiliğinden gelir.", alanın içinde örnek biçim
  "ZW250-2026-000000" ve altında **Seri numarası nerede?** yardımı
  (servis talebindekiyle aynı). Ziyaretçi yazmayı bırakınca satış
  kayıtlarında aranır ve altında sonucu yazar:
  - Makine kayıtlarda: "Makineniz kayıtlarımızda: <model>." Kategori ve
    model sorulmaz.
  - Zenweld'den doğrudan satılan makine: ayrıca "Bu makineyi Zenweld'den
    doğrudan satın aldınız; fatura gerekmez. Satış tarihi: <tarih>." Fatura
    bölümü görünmez.
  - Kayıtlarda yok: "Bu seri numarası satış kayıtlarımızda bulunamadı.
    Modeli seçin ve faturanızı ekleyin; kaydınız Zenweld tarafından
    kontrol edilecek."
- **Ürün Kategorisi** ve **Model** (yalnızca model kayıtlardan gelmezse):
  Zorunlu. Ekipmanlar bölümünün kategorileri, grup başlıklarıyla; modelde
  kategorinin yayındaki ürünleri.
- **Fatura** (seri numarasının sonucu geldikten sonra, doğrudan satış
  dışında): "Makineyi bayiden aldıysanız faturanız gerekir; Zenweld
  faturanızı kontrol eder."
  - Fatura No, Fatura Tarihi (bugünden sonrası seçilemez), Satıcı VKN
    (10 ya da 11 hane; "Ürünü satın aldığınız firmanın vergi kimlik
    numarası (faturada yazar)") ve **Fatura (fotoğraf ya da PDF)**: en
    fazla 10 MB (demo modunda 2 MB). Seçilen dosyanın adı altında yazar.
- **Garanti Uzatması** (seri numarasının sonucu geldikten sonra):
  **"12 ay ücretsiz garanti uzatması istiyorum"** kutusu boş gelir
  (K-48); altında "İşaretlerseniz garantiniz 24 yerine 36 ay sürer."
  Fatura tarihi 30 günden eskiyse üstünde uyarı çıkar: "Faturanız <N> gün
  önce kesilmiş. Kayıt fatura tarihinden sonraki 30 gün içinde
  yapılmadığı için garanti fatura tarihinden başlar ve uzatma
  yapılamaz." Uzatma kutusu kapanır.
- **Kişi Bilgileri:** Zorunlu: Ad Soyad, E-posta, Telefon, Şehir, Posta
  Kodu (5 hane, yalnızca rakam), Adres. Üye girişliyse ad, e-posta,
  telefon ve şehir dolu gelir.
- KVKK notu ve bot tuzağı vardır.

**Kurallar** (ayrıntı: [IS-KURALLARI.md › 10](IS-KURALLARI.md#10-garanti)):

- Seri numarası büyük harfe çevrilip baştaki ve sondaki boşluklar silinerek
  saklanır. Aynı seri numarası ikinci kez kaydedilemez: "Bu seri numarası daha
  önce kaydedilmiş."
- E-posta küçük harfle saklanır; Garantilerim bu e-postayla eşleşir.
- **Sitede satılan makine** (K-152): e-posta siparişteki e-postayla aynı
  olmalıdır (büyük/küçük harf önemsiz); değilse kayıt alınmaz: "Bu makine
  sitemizden başka bir e-posta adresiyle satın alınmış. Garanti kaydını
  siparişte kullandığınız e-posta adresiyle yapın." Fiziki satışta
  karşılaştırılmaz.
- **Garanti başlangıcı:** fatura (ya da doğrudan satışta satış) tarihinden
  sonraki 30 gün içinde kayıtta kayıt günü; daha geç kayıtta fatura tarihi.
- **Garanti bitişi:** başlangıç + ürünün garanti süresi (24 ay; KARARLAR
  K-139) + uzatma istendiyse ve 30 gün içindeyse 12 ay.
- **Hata mesajları** (alanın altında; [1](#1-ortak-davranışlar) › Form
  hataları): "Posta kodu 5 haneli olmalıdır.", "Satıcı VKN 10 haneli
  (şahıs firmalarında 11 haneli) olmalıdır.", "Fatura numarasını yazın.",
  "Geçerli bir fatura tarihi girin.", "Fatura tarihi bugünden sonra
  olamaz.", "Faturanızın fotoğrafını ya da PDF'ini ekleyin.", "Fatura
  fotoğraf (JPG, PNG, WebP) ya da PDF olmalı.", "Fatura dosyası en fazla
  10 MB olabilir."; boş zorunlu alanda "Bu alanı doldurun.", boş listede
  "Listeden bir seçim yapın.", e-posta biçimi yanlışsa "Geçerli bir
  e-posta adresi girin.". Seri numarası yazılır yazılmaz gönderilirse
  (sonucu henüz gelmeden) özette "Seri numaranız kontrol ediliyor.
  Birkaç saniye sonra yeniden gönderin." Kayıt sırasında anlaşılan sorunlar (aynı seri
  numarası, siparişteki e-postayla uyuşmama) özette yazar.

**Gönderince:**

- "Garanti kaydınız oluşturuldu." ve "Garantiniz <başlangıç> tarihinde
  başladı, <bitiş> tarihinde bitecek." yazar; faturalı kayıtta ayrıca
  "Faturanız Zenweld tarafından kontrol edilecek." Altında (üyeyse)
  **Garantilerim** ve **Garanti Sorgula** düğmeleri vardır. Form
  kısaldığı için onay yazısı ekrana kaydırılır, odak onun başlığına
  alınır ve ekran okuyucuya duyurulur (telefonda altbilgide kalmaz).
- Kayıt panelde Garantiler'e düşer; `info@zenweld.com`'a "Yeni garanti kaydı"
  e-postası gider (dayanak, fatura no ve tarihi, garanti başlangıcı ve
  bitişi dahil; dosya e-postaya eklenmez, panelde açılır).
- Veritabanı modunda kaydı sunucu yapar ve kuralları yeniden denetler; eksik
  alan varsa "Lütfen zorunlu alanları doldurun." yazar. Fatura sunucunun
  dosya deposuna yazılır; depo ayarlı değilse faturalı kayıt alınmaz:
  "Fatura şu anda yüklenemiyor. Lütfen daha sonra tekrar deneyin."

**Garanti Sorgulama:**

- **Arama:** Seri Numarası girilir (ipucu: "Makinenin üzerindeki etikette
  yazan seri numarasını girin."; alanın içinde örnek biçim
  "ZW250-2026-000000", gerçek bir kayda ait örnek numara gösterilmez;
  altında **Seri numarası nerede?** yardımı).
  Büyük/küçük harf ve baştaki/sondaki boşluklar önemsizdir.
- **Bulunamazsa:** "Bu seri numarası ile kayıtlı bir garanti bulunamadı." ve
  **Garanti Kaydı →** (kayıt formuna geçer).
- **Bulunursa:** "Garanti kaydı bulundu" başlığı altında ürün, seri numarası,
  kayıt sahibi, kayıt tarihi, garanti bitişi ve (faturalı ya da doğrudan
  satış kaydında) **Fatura kontrolü** durumu gösterilir: Onaylı, Kontrol
  bekliyor, Yeni fatura bekleniyor, Reddedildi.
  - Rozetler: Uzatılmış garantide "Uzatılmış garanti".
  - Bitiş günü geçmişse "Süresi Doldu". Bitiş günü dahil garanti geçerli
    sayılır.
  - Kontrol bekliyorsa: "Faturanız Zenweld tarafından kontrol ediliyor."
  - **Reddedildi:** "Geçersiz" rozeti ve "Faturanız kontrolde
    onaylanmadı; bu kaydın garantisi geçerli değildir." altında
    Zenweld'in notu (K-142).
  - **Yeni fatura bekleniyor:** "Zenweld faturanız için yeni bir belge
    istiyor. …" ve Zenweld'in notu; altında **Yeni fatura yükle** formu:
    Kayıttaki e-posta adresi, Fatura No, Fatura Tarihi, Satıcı VKN,
    fatura dosyası (kayıt formundaki kurallarla) ve **Yeni Faturayı
    Gönder**. E-posta kayıttakiyle tutmazsa "Seri numarası ve e-posta
    adresi eşleşen bir garanti kaydı bulunamadı."; gönderilince "Yeni
    faturanız alındı; Zenweld kontrol edecek." ve durum "Kontrol
    bekliyor" olur. Üyelik gerekmez.
- Veritabanı modunda sorgu sunucuya gider ve yalnızca bu kartta
  görünen bilgiler döner; e-posta, telefon, adres ve fatura dönmez.

---

## 18. Belgeler

Üç sayfa aynı düzendedir: **MSDS** (`/msds`), **Ultimate Kaynak Rehberi**
(`/kaynak-rehberi`) ve **Parti Sertifikaları** (`/parti-sertifikalari`).

- **Başlık ve açıklama:** Panelden (Belgeler) düzenlenir.
- **Liste:** Panelde verilen sırayla dizilir.
- **Satır:**
  - Dosya türü (PDF, DOCX…; dosya adında uzantı yoksa "DOSYA") ve belge adı.
  - Bağlı ürün "ad · kod": Ürün yayındaysa ürün sayfasına bağlantıdır, değilse
    düz yazıdır.
  - Sertifikalarda "Parti No: <no>".
  - Dosya boyutu (KB / MB; boyutu bilinmeyen belgede yazmaz) ve güncelleme
    tarihi.
  - Düğme: PDF'te **Görüntüle** (yeni sekmede açar), diğer dosyalarda
    **İndir**. Adresi panelde girilen belge (veritabanı modu) o adreste yeni
    sekmede açılır.
- **Arama kutusu:**
  - Yer tutucu: "Belge veya ürün ara…"; sertifikalarda "Belge, ürün veya parti
    no ara…".
  - Belge adı, ürün adı, ürün kodu ve parti numarasında arar.
  - Türkçe küçük harfle karşılaştırır; ı ile i aynı sayılır.
- **Boşsa:** "Bu sayfaya belgeler ekleniyor." ve "İhtiyacınız olan belgeyi
  ürün adı ve parti numarasıyla bize yazın" yazısı; altında **İletişim** ve
  **Servis Talebi** bağlantıları. Sayfa alt yazıları belge eklenene kadar
  yapılamayan bir işlem (sorgulama, sipariş, indirme) vaat etmez.
- **Dosya açılamazsa:** "Dosya açılamadı. Lütfen daha sonra tekrar deneyin."
- **Demo notu:** Yüklenen dosyalar yükleyen tarayıcıda saklanır; başka
  bilgisayarda açılmaz.
- Veritabanı modunda panelde yüklenen dosya sunucunun dosya deposundadır
  ve `/dosya/belge/…` adresinde açılır: PDF ve görsel tarayıcıda açılır,
  Word, Excel ve ZIP iner (KARARLAR K-108). Dosya deposu ayarlı değilse
  panelde girilen adreste açılır (K-104).

---

## 19. Kurumsal sayfalar

### Hakkımızda (`/hakkimizda`)

İçerik panelden (Hakkımızda) gelir; bölümler bu sırayla ve sabittir
(KARARLAR K-160). Boş bırakılan bölüm gösterilmez. Küçük etiketler büyük
harfle görünür.

1. **Üst bölüm:** Etiket ("Hakkımızda"), sayfanın tek ana başlığı (H1),
   tanıtım metni, iki düğme (örnekte **Çözümlerimizi inceleyin** →
   Ekipmanlar, **Bize ulaşın** → İletişim) ve fotoğraf. Fotoğraf sayfanın
   ilk ekranındaki en büyük içeriktir; hemen yüklenir.
2. **Rakamlar:** Koyu bantta değer ve açıklama (örnekte 5 rakam).
3. **Biz kimiz:** Başlık, fotoğraf ve paragraflar; altında vurgu kutusu
   (örnekte "2023'ten bu yana – Lazer kaynakta öncü").
4. **Ne sunuyoruz:** Başlık, giriş paragrafı, geniş fotoğraf ve numaralı
   kartlar. Bağlantısı olan kart tıklanınca ilgili sayfaya gider (örnekte
   Ark kaynak makineleri → Kaynak Makineleri grubu, Lazer kaynak → Lazer
   Kaynak Makineleri, Plazma kesim → Plazma Kesim Makineleri, Cobot
   otomasyon → İletişim, Torç ve aksesuarlar → Aksesuarlar, Kişisel
   koruyucu ekipman → Güvenlik).
5. **Yolculuğumuz:** Koyu bantta yıllar (örnekte 2000–2026, 8 yıl); son
   yıl kırmızı çizgiyle.
6. **Çözüm ortaklığı:** Başlık, giriş ve maddeler (fotoğrafsız).
7. **Tesislerimiz:** Fotoğraf, tesis kartları (etiket, başlık, metin,
   adres) ve altında açıklamalı fotoğraflar.
8. **Vizyonumuz / Misyonumuz:** Yan yana iki kutu (telefonda alt alta).
9. **Değerlerimiz:** Numaralı maddeler.
10. **Soru-cevap:** Örnekte "Zenweld hangi ülkenin markası?" ve cevabı;
    Google'a soru-cevap olarak bildirilir (SEO.md › 11).

- Fotoğraflar ölçülü kutularda durur (sayfa yüklenirken kaymaz); ilk
  fotoğraf dışındakiler ekrana yaklaşınca yüklenir.
- Sayfanın en altında ayrı bir iletişim bandı yoktur (sahibinin kararı;
  K-160).
- Veritabanında Hakkımızda kaydı yoksa (`0035` geçişinden sonra,
  `db:yukle`'den önce) bölümler gösterilmez.

### Satış Temsilcilerimiz (`/satis-temsilcilerimiz`)

- **Giriş metni:** "Ürünlerimiz, fiyatlar ve kurumsal alımlar için bölgenizdeki
  satış temsilcimize telefon, WhatsApp veya e-posta ile doğrudan
  ulaşabilirsiniz."
- **Bölge düğmeleri:** "Tüm bölgeler" ve temsilcilerin bölgeleri (liste
  sırasıyla, tekrarsız). Yalnızca birden fazla bölge varsa görünür.
- **Kart:**
  - Fotoğraf (yoksa adın baş harfleri), ad, bölge, telefon, e-posta.
  - Düğmeler: **Ara** ve **WhatsApp**.
- **Boş bölge:** "Bu bölgede satış temsilcimiz bulunmuyor."
- Liste panelden yönetilir.

### Destek ve Garanti (`/destek`)

Üst menüdeki **Destek ve Garanti** başlığı ve menüdeki **Tümünü Gör** bu
sayfayı açar.

- **Üst kısım:** "Zenweld", altında "Destek ve Garanti" ve kısa açıklama;
  arkada ürün görseli (bugün geçici olarak Evomig 205 P).
- **Size nasıl yardımcı olabiliriz?** Menüdeki sekiz bağlantı, menüdeki
  sırayla kart olarak (geniş ekranda dörderli iki satır): İletişim ("Bize
  ulaşın →"), Yetkili Bayi ve Servis Bul, Servis Talebi, Sık Sorulan
  Sorular, Garanti Kaydı, Garanti Sorgulama, Garanti Koşulları, İade ve
  Değişim. Kartta sembol, başlık, kısa açıklama ve bağlantı metni (ör.
  "Soruları inceleyin →") vardır; kartın tamamı tıklanır. Telefonda kartlar
  iki sütundur ve açıklama gösterilmez.
- Adres, telefon ve e-posta bu sayfada yazmaz; İletişim kartı İletişim
  sayfasını açar.

### Sık Sorulan Sorular (`/sss`)

- **Konu düğmeleri:** Tümü, Genel, Sipariş & Teklif, Garanti, Teknik.
- **Sorular:** Açılır-kapanır; ilk soru açık gelir. Sorular panelden yönetilir.
- **Cevaplarda bağlantı:** Cevapta adı geçen sayfalar (Destek ve Garanti >
  Garanti Kaydı, Hesabım > Siparişlerim, Keşfet > Bayilik Başvurusu, Servis
  Talebi, Garanti Sorgulama, Teklif Al) tıklanabilir bağlantı olur; cevap
  metnine işaret konmaz, adlar kodda eşleştirilir.
- **Listenin sonunda:** "Cevabı bulamadınız mı?" ve **İletişim**, **Yetkili
  Bayi ve Servis Bul**, **Servis Talebi** bağlantıları ile şirket telefonu
  (`tel:` bağlantısı).

---

## 20. Blog, Haberler, Etkinlikler

İçeriklerin metni panelde basit biçimlendirmeyle yazılır: `## ara başlık`,
`- madde`, `**kalın**`. Punto ve renk panelin Görünüm ekranından değişir.
Başlangıç değerleri: gövde 17 px, ara başlık 24 px, giriş paragrafı 20 px.
Metin sütunu gövde puntosunun 36 katı genişliğinde durur (satırda
yaklaşık 65–75 karakter); yasal sayfalar, haber, etkinlik, blog ve
Hakkımızda aynı sütunu kullanır. Birden çok satıra inen büyük başlıklarda
satır aralığı, İ ve Ö gibi harflerin noktaları üstteki satıra değmeyecek
kadar açıktır.

Blog, haber ve etkinlik listeleri sayfa başına 12 kayıt gösterir; fazlası
sonraki sayfalara geçer (`/blog/sayfa/2`), listenin altında sayfa numaraları
(‹ 1 2 3 ›) çıkar. Etkinliklerde filtre ya da sıralama seçilince eşleşenlerin
hepsi tek listededir. Kurallar: [IS-KURALLARI.md › 26](IS-KURALLARI.md#26-listelerin-sayfalanması).

### Blog

- **Liste (`/blog`):**
  - Yalnızca yayındaki yazılar, yayın tarihine göre yeniden eskiye.
  - Kart: Kapak, kategori, başlık, özet (en fazla 3 satır), "yazar · tarih".
- **Yazı (`/blog/<link>`):**
  - Üst kısımda başlık, "kategori · yazar · tarih" ve kapak.
  - Metin ve "← Blog" bağlantısı.
- Yayında olmayan yazı 404 verir; linki değişen yazının eski adresi yönlenir.
- Paylaşım önizlemesi yazı türündedir: yayın tarihi, yazar ve kapakla;
  kapak yoksa Zenweld'in markalı paylaşım görseli.
- Kapak yoksa kartta markalı yer tutucu görünür, yazı sayfasının üstü
  görselsizdir.
- Örnek yazıların metinleri yer tutucudur; kapakları yoktur (gerçek
  görseller panelden yüklenir).

### Haberler

- **Liste (`/haberler`):**
  - Yalnızca yayındaki haberler, yayın tarihine göre yeniden eskiye; kartlar
    aynı boyutta, görsel kırpılmaz.
  - Kart: Başlık, özet (en fazla 3 satır) ve tarih.
  - Boşsa: "Henüz haber yok."
- **Haber (`/haberler/<link>`):**
  - "← Tüm haberler", tarih, başlık.
  - Kapak görseli kendi oranında gösterilir; afişler kırpılmaz.
  - Metin, **Fotoğraflar** galerisi (varsa) ve **Diğer haberler** (3 tane).
- Yayında olmayan haber 404 verir; eski link yönlenir.

### Etkinlikler

**Liste ("Etkinlik Takvimi", `/etkinlikler`):**

- **Filtreler:**
  - **Etkinlik Durumu:** Tüm Etkinlikler, Yaklaşan Etkinlikler, Geçmiş
    Etkinlikler.
  - **Ülke:** Etkinliklerin ülkeleri, alfabetik.
  - **Sıralama:** Tarihe göre yeniden eskiye (varsayılan), eskiden yeniye.
- **Sayı ve sıfırlama:** "<N> etkinlik" yazar. Filtre seçiliyse
  **Filtreleri Temizle** görünür.
- **Yaklaşan ve geçmiş ayrımı:** Etkinlik son gününün sonuna (23:59) kadar
  yaklaşan ya da devam eden sayılır.
- **Kart:**
  - Tarih bloğu: Gün aralığı, ay adı, yıl. Başlangıç ve bitiş ayları farklıysa
    "gg.aa - gg.aa" yazar.
  - Etkinlik logosu: Bütün logolar eşit görsel ağırlıkta ve kırpılmadan
    gösterilir.
  - Rozet: "Devam ediyor", "<N> gün kaldı"; bitmiş etkinlikte gri
    "Tamamlandı".
  - Başlık, özet, mekan ve **Detaylar**.
- **Yaklaşan etkinlik yoksa:** Listenin üstünde "Şu an planlanmış yeni
  etkinlik yok; geçmiş etkinliklerimiz aşağıda." yazar.
- **Boşsa:**
  - Yaklaşan filtresinde: "Planlanmış yaklaşan etkinlik yok." ve açıklaması.
  - Diğer durumlarda: "Seçtiğiniz filtrelere uygun etkinlik bulunamadı."
    (**Filtreleri Temizle** ile).

**Etkinlik sayfası (`/etkinlikler/<link>`):**

- Bitmiş etkinlikte başlığın üstünde "Tamamlandı" rozeti ve "Bu etkinlik
  <tarih> tarihinde sona erdi." yazar (açıklama metni panelden yazıldığı
  gibi kalır).
- "← Tüm etkinlikler", başlık (yazıldığı gibi; büyük harfe çevrilmez) ve logo.
- Açıklama ve **Fotoğraflar** galerisi (fotoğraf yoksa görünmez; örnek
  veride yalnızca WIN EURASIA 2026'nın fotoğrafları var, diğerleri panelden
  yüklenecek).
- **Yan kutu:**
  - Tarih (başlangıç — bitiş).
  - Mekan: mekanın adı, altında şehir · ülke.
  - **Etkinlik sitesi:** Girilmişse, yeni sekmede.
- Yayında olmayan etkinlik 404 verir; eski link yönlenir.

### Videolar (`/videolar`)

KARARLAR K-125. Menüde Keşfet › Güncel › **Videolar**; anasayfadaki video
bölümünün altındaki **Tüm videolar →** de buraya gelir.

- Başlık "Videolar", altında "Ürünlerimiz sahada: kategoriye göre kaynak
  videoları". Sayfa başlığı ve Google açıklaması panelden (Sayfa SEO).
- Video kütüphanesindeki yayında ve oynatılabilir bütün videolar ("Anasayfada
  göster" ve "Ürün sayfasında göster" işaretlerinden bağımsız), ürünlerinin
  kategorisine göre gruplu.
- **Kategori sekmeleri** (anasayfadaki gibi): menüdeki sırayla, kısa adla;
  "Tümü" yok, açılışta ilk sekme seçili; ürünsüz videolar en sonda
  **Genel**; tek grup varsa sekme yok. Sekme seçilince altında yalnızca o
  kategorinin videoları görünür ve adres `/videolar?kategori=<kategorinin
  linki>` olur (Genel'de `genel`); bu adresle açılınca o sekme seçili
  gelir. Diğer kategorilerin videoları sayfada gizli durur (Google hepsini
  görür; gizli kartların kapakları yüklenmez).
- Seçili kategorinin başlık satırı: solda kategorinin tam adı ve "· <n>
  video", sağda **Tüm <kategorinin adı> →** (kategori sayfası; ör. "Tüm
  MIG (GMAW) Gazaltı Kaynak Makineleri →"). Telefonda bağlantı başlığın
  altına iner.
- Kartlar dik (9:16), geniş ekranda satırda 5, tablette 3, telefonda 2.
  Kartta kapak ve oynat işareti, altında videonun başlığı (yoksa ürünün
  adı) ve ürünün küçük fotoğrafıyla adı (ürün sayfasına gider).
- Oynat'a basınca video kartın içinde oynar; başka videoyu oynatınca önceki
  kapanır. Sayfa açılırken yalnızca kapaklar (ekrana gelince) yüklenir.
- Hiç video yoksa "Henüz video yok."

---

## 21. Yasal metinler

On bir sayfa vardır; adresleri sabittir. Başlık ve metin panelden (Yasal
Metinler) düzenlenir. Alt bilgideki "Politikalar & Yasal" listesi bu
sıradadır:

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

- **Sayfa düzeni:** Başlık, "Son güncelleme: <tarih>" ve metin.
- **İade ve Değişim:** Başlığın hemen altında, "Son güncelleme"nin üstünde
  koyu yazıyla "İade veya Değişim Talebi işlemleriniz için SİPARİŞLERİM
  menüsündeki ilgili siparişi (son 14 gün içerisinde teslim edilmiş) seçerek
  ilerleyebilirsiniz." yazar. Bu yazı sabittir, panelden değişmez; altındaki
  metin panelden gelir.
- **Sözleşme sayfaları:** Ön Bilgilendirme Formu ile Mesafeli Satış
  Sözleşmesi'nde metnin üstünde boş sipariş tabloları vardır
  ([12. bölüm](#12-sözleşmeler)).
- **Arama motorları:** Metinler henüz taslak (yer tutucu) olduğu için bu
  sayfalar aramaya kapalıdır.

---

## 22. Bulunamayan sayfa (404) ve hata sayfası

Eşleşmeyen her adreste ve yayında olmayan içerikte, üst menü ve alt bilgiyle
birlikte "Sayfa bulunamadı" ve "Aradığınız sayfa taşınmış veya kaldırılmış
olabilir." yazar. Altında bir arama kutusu (**Ara**, `/arama` sayfasını
açar), ekipman kategorilerinin bağlantıları, Garanti Kaydı, Servis Talebi,
Yetkili Bayi ve Servis Bul, Sık Sorulan Sorular ve İletişim kısayolları ve
**Ana Sayfa** düğmesi çıkar.

**Hata sayfası:** Bir sayfa açılırken beklenmeyen bir hata olursa boş ekran
yerine "Bir sorun oluştu" sayfası çıkar; üst menü ve alt bilgi yerinde kalır.
- **Tekrar Dene** sayfayı yeniden açmayı dener.
- **Ana sayfaya dön** anasayfaya götürür.
- Üst menü ya da alt bilginin kendisi hata verirse aynı yazı ve düğmeler
  menüsüz, tek başına bir sayfada çıkar.

---

## 23. Arama motorları (SEO)

- **Başlık:** Her sayfanın başlığı "<sayfa başlığı> | ZENWELD" biçimindedir.
  Anasayfanınki "ZENWELD — Kaynak Makineleri ve Plazma Kesme Sistemleri".
  - Sabit sayfaların başlık ve açıklaması panelin **Sayfa SEO** ekranından
    değişir.
  - Ürün, grup, kategori, blog, haber ve etkinliklerinki kendi **SEO**
    sekmelerinden değişir; boş alanlar otomatik dolar.
- **Aramaya açıklık:** Site yalnızca gerçek alan adında (`zenweld.com`,
  `www.zenweld.com`) arama motorlarına açıktır. Demo adresinde, önizleme
  sürümlerinde ve bilgisayarda her sayfa "noindex" taşır ve site haritası
  bildirilmez.
- **Her zaman kapalı sayfalar:** Yönetim paneli, Giriş, Üye Ol, Şifremi
  Unuttum, Yeni Şifre, Çıkış, Sepet, Ödeme, Arama, Hesabım ve yasal metinler (taslak).
  Bunlar site haritasına da girmez.
- **robots.txt:** Yalnızca `/api/` taramaya kapalıdır. Gizli sayfalar bilerek
  engellenmez; Google sayfayı okuyamazsa "noindex" etiketini de göremez.
  Gerekçesi: [KARARLAR.md](KARARLAR.md).
- **Site haritası (`/sitemap.xml`):** Aramaya açık sabit sayfalar, gruplar,
  kategoriler, yayındaki ürünler (son değişiklik tarihiyle), blog yazıları ve
  haberler (yayın tarihiyle) ve etkinlikler.
- **Sayfalı listeler:** 2. ve sonraki sayfaların asıl adresi kendisidir,
  başlığına " — Sayfa <n>" eklenir; site haritasında yalnızca 1. sayfa var
  (K-124).
- **Asıl adres ve önizleme:** Her sayfa kendi adresini asıl adres (canonical)
  olarak bildirir. WhatsApp, LinkedIn ve X'te paylaşınca başlık, açıklama ve
  görselle önizleme çıkar.
- **Yapısal veri:** Anasayfada şirket bilgisi (marka adı ZENWELD; ticari
  unvan Mağaza Ayarları › Şirket ve İletişim'den) ve sık sorulan sorular; ürün
  sayfasında ürün (fiyat, stok, kargo, iade, onaylı yorum varsa yıldız;
  seçenekli üründe her seçenek ayrı); anasayfada site adı (ZENWELD); blog,
  haber ve etkinlik sayfalarında yazı, haber ve etkinlik (ülke kodla;
  etkinlik görseli olarak etkinliğin fotoğrafları, yoksa logo); ürün sayfasında ürünün videoları ve Videolar
  sayfasında bütün videolar (başlık, açıklama, kapak, siteye eklendiği
  tarih; kendi videomuzda dosyanın adresi ve süresi, YouTube videosunda
  çerezsiz oynatıcı adresi; K-123, K-125); katalog ve ürünlerde konum
  satırı Google'a bildirilir (schema.org: `WebSite`, `Organization`,
  `FAQPage`, `Product`, `ProductGroup`, `BlogPosting`, `NewsArticle`,
  `Event`, `VideoObject`, `BreadcrumbList`). Site haritasında Videolar
  sayfasının ve videosu olan ürün sayfalarının satırında video bilgisi de
  vardır. Hepsi sayfa hazırlanırken sitedeki veriden üretilir:
  ürün, fiyat, stok, ayar ya da yazı değişince Google'a giden bilgi de
  değişir (Google sayfayı bir sonraki taramasında görür).
- **Panel değişiklikleri:** Veritabanı modunda site haritası ve arama
  motorunun gördüğü başlıklar tablolardan gelir; panelde yapılan değişiklik
  (yeni ürün, değişen başlık, yeni link) hemen görünür (KARARLAR K-88).
  **Demo notu:** Demo modunda panel değişiklikleri yalnızca tarayıcıda
  kaldığı için bunlar koddaki örnek veriden üretilir.
- **Eski linkler:** Linki panelde değişen ürün, grup, kategori, blog
  yazısı, haber ve etkinliğin eski adresi açılınca ziyaretçi bugünkü adrese
  gider. Veritabanı modunda bunu sunucu **301 (kalıcı)** ile yapar; Google
  eski sonucu yeni adresle değiştirir. Demo modunda tarayıcı yönlendirir
  (kurallar: [IS-KURALLARI.md › 13](IS-KURALLARI.md#13-linkler-yönlendirme-ve-arama-motorları)).
- **Eski sitenin adresleri:** Eski zenweld.com'un adresleri
  (`/urunler/…`, `/kurumsal/…`, eski haber ve etkinlik adresleri) iki
  modda da 301 ile yeni sitedeki karşılığına gider (ör.
  `/urunler/argon-kaynak-makineleri-dc/ultimate-320-thp-su-sogutmali-arabali`
  → Ultimate 320 THP iPanel ürün sayfası, Su Soğutmalı seçili). Liste:
  [SEO.md](SEO.md) › 15.

---

## 24. Bütün sayfa adresleri

| Adres | Sayfa |
|---|---|
| `/` | Anasayfa |
| `/force` | Force Serisi |
| `/ekipmanlar`, `/guvenlik`, `/aksesuarlar`, `/dolgu-metalleri` | Bölüm sayfaları |
| `/<bölüm>/<grup>` | Grup sayfası |
| `/<bölüm>/<grup>/<kategori>` | Kategori sayfası (24'ten fazla üründe `/sayfa/<n>` ile sonraki sayfalar) |
| `/blog/sayfa/<n>`, `/haberler/sayfa/<n>`, `/etkinlikler/sayfa/<n>` | Listenin sonraki sayfaları (12'den fazla kayıtta; `…/sayfa/1` 301 ile listenin kendi adresine gider) |
| `/urun/<link>` | Ürün sayfası (`?secenek=<değer>` ile seçenekli açılır) |
| `/arama?q=<sorgu>` | Arama sonuçları |
| `/urun-secici` | Ürün Seçici (`?malzeme=celik` ön seçimi) |
| `/yetkili-bayi-ve-servis-agi` | Bayi ve servis bulucu |
| `/sepet` | Sepet |
| `/odeme` | Ödeme |
| `/giris`, `/kayit`, `/sifremi-unuttum`, `/sifre-sifirla`, `/cikis` | Üyelik |
| `/hesabim` | Hesabım › Genel Bakış |
| `/hesabim/profil`, `/hesabim/tekliflerim`, `/hesabim/siparislerim`, `/hesabim/favorilerim`, `/hesabim/garantilerim`, `/hesabim/servis-taleplerim`, `/hesabim/mesajlarim`, `/hesabim/adreslerim` | Hesabım sayfaları |
| `/hesabim/siparislerim/<sipariş-no>` | Sipariş detayı |
| `/teklif-al` | Teklif Al |
| `/iletisim` | İletişim |
| `/bayilik-basvurusu` | Bayilik Başvurusu |
| `/servis-talebi` | Servis Talebi |
| `/servis-talebi/durum` | Servis Talebi Durumu (arama motorlarına kapalı) |
| `/garanti`, `/garanti/kayit`, `/garanti/sorgulama`, `/garanti/kosullar` | Garanti |
| `/msds`, `/kaynak-rehberi`, `/parti-sertifikalari` | Belgeler |
| `/destek` | Destek ve Garanti |
| `/hakkimizda`, `/satis-temsilcilerimiz`, `/sss` | Kurumsal ve destek |
| `/blog`, `/blog/<link>` | Blog |
| `/videolar` | Videolar (kategoriye göre gruplu; K-125) |
| `/haberler`, `/haberler/<link>` | Haberler |
| `/etkinlikler`, `/etkinlikler/<link>` | Etkinlikler |
| `/yasal/<metin>` | Yasal metinler ([21. bölüm](#21-yasal-metinler)) |
| `/yonetim` | Yönetim paneli ([ADMIN-KULLANIM.md](ADMIN-KULLANIM.md)) |
| `/teknik-servis`, `/teknik-servis/giris`, `/teknik-servis/sifremi-unuttum`, `/teknik-servis/sifre-sifirla`, `/teknik-servis/hesap` | Teknik servis paneli: yetkili servisler ve merkez servis içindir; sitenin üst menüsünü ve alt bilgisini içermez, arama motorlarına kapalıdır ([TEKNIK-SERVIS.md](TEKNIK-SERVIS.md) › 7) |
| `/sitemap.xml`, `/robots.txt` | Arama motorları için |

---

## 25. Bilinen durumlar

Bugünkü sitede bilinen, karar bekleyen ya da sonraya bırakılmış durumlar:

- **Teklif Al formu:** Soruları henüz tam doğru değil; sahibinin
  göndereceği sorularla düzenlenecek ([YAPILACAKLAR.md](YAPILACAKLAR.md) ›
  Teklif Al formu).
- **Bülten ve çerez ayarları:** Bülten kaydı bir yere gönderilmez, çerez
  ayarları penceresi boştur; bkz. [2. bölüm](#2-sayfa-çerçevesi).
- **Yer tutucu metinler:** Anasayfadaki "Neden Zenweld?" açıklamaları,
  ürünlerin Garanti sekmesi, boş Adreslerim açıklaması ve örnek blog
  yazıları lorem ipsum'dur. Ekipmanların 40 ürününden 31'inin uzun
  açıklaması (Force serisi dışındakiler) örnek metindir. Bütün ürünlerde
  kullanım kılavuzu bağlantısı "#"tır; "Kullanım Kılavuzu (PDF)" görünür ama
  bir dosya açmaz. Yasal metinler örnek taslaktır; hukuk danışmanı yazacak.
- **Ürün açıklamasında biçim:** Uzun açıklama düz metin basılır; `##` ve
  `**` gibi işaretler çalışmaz (kategori ve grup Tanıtım Metni, blog,
  haber ve etkinlikte çalışır). Düzeltilmesi
  [YAPILACAKLAR.md](YAPILACAKLAR.md) › SEO › A2'de.
- **Ürün fotoğrafları:** Ekipmanların 40 ürününden 15'inin gerçek fotoğrafı
  yok: 10'unda alt kategorinin kart çizimi, Force serisinin 5 ürününde
  (ForceArc 250, 280; ForceMIG 125, 185 MP, 205 DP) ortak geçici bir
  fotoğraf görünür. 4 soğutmalı üründe bir soğutma halinin fotoğrafı
  eksik; o halde çizim görünür (KARARLAR K-77,
  [YAPILACAKLAR.md](YAPILACAKLAR.md) › Ürün fotoğrafları). Güvenlik,
  Aksesuarlar ve Dolgu Metalleri'nde bugün ürün yoktur (KARARLAR K-78).
- **Kategori filtreleri:** Şebeke Voltajı, Amper ve Güç (W) filtrelerinin
  değerleri yok; Model Serisi dışındaki filtreler ürünlere eşlenmedi
  (eşlenmemiş filtre sonucu daraltmaz). Değerler ürünler kesinleşince
  girilecek ([YAPILACAKLAR.md](YAPILACAKLAR.md) › Kategori filtreleri).
- **Ürün Seçici ve kaynak yöntemi:** Ürün Seçici ve aramadaki yöntem
  eşleşmesi (MIG, TIG, MMA…) ürünlerdeki "kaynak yöntemi" bilgisine bakar.
  Bu bilgi bugün hiçbir üründe girili değil ve panelin ürün formunda alanı
  yok; bu yüzden Ürün Seçici bugün hiçbir ürün listelemez; bunun yerine
  kategori bağlantıları gösterir (bkz. 9. bölüm). Sorular ve süzme mantığı geçicidir. Ürün Seçici bütün ürünler
  kesinleşince en son yeniden tasarlanacak ([KARARLAR.md](KARARLAR.md) K-69,
  [YAPILACAKLAR.md](YAPILACAKLAR.md)).
- **İlgili Ürünler:** Bugün aynı kategorideki ilk 4 ürün gösteriliyor; öneri
  mantığı yeniden kurgulanacak ([YAPILACAKLAR.md](YAPILACAKLAR.md)).
