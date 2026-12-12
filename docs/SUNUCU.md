# Sunucu — Nasıl Çalışır, Neye Bağlanır

Bu dosya sitenin sunucu tarafını anlatır: dış servisler (e-posta, ödeme,
SAP, harita, dosya deposu) ve hangi ayarları istedikleri, sunucunun
veritabanından nasıl okuyup yazdığı, panelin işlemleri, zamanlanmış işler,
betikler ve komutlar.

- **Demo modunda** sunucu e-postaları gönderir (`/api/bildirim`,
  `/api/bayilik`, `/api/destek`) ve sabit adres yönlendirmelerini yapar
  ([3](#3-barındırma-zamanlanmış-işler-ve-güvenlik-başlıkları)); bütün veri
  tarayıcıdadır.
- **Veritabanı modunda** (`DATA_SOURCE=database`, KARARLAR K-88) site,
  üyelik, siparişler, formlar ve panelin bütün işlemleri sunucudan,
  veritabanından yapılır. İki modun farkları:
  [README](../README.md) › Demo ve veritabanı modu.

**Güvenlik kuralı:** Bütün anahtarlar ve şifreler (e-posta servisi, ödeme
kuruluşu, POS, SAP, dosya deposu) yalnızca **sunucuda ortam değişkeni**
olarak tutulur. Panelde, veritabanında, tarayıcıda ya da depoda (GitHub)
**asla** durmaz.

İlgili dosyalar:

- Tablolar ve kolonlar: [VERITABANI.md](VERITABANI.md)
- Hesap kuralları (fiyat, taksit, stok, kupon, form e-postaları):
  [IS-KURALLARI.md](IS-KURALLARI.md)
- Kurulum ve çalıştırma: [README](../README.md)
- Canlıya çıkmadan yapılacaklar: [YAPILACAKLAR.md](YAPILACAKLAR.md)

---

## İçindekiler

1. [Özet: dış bağlantılar](#1-özet-dış-bağlantılar)
2. [Ortam değişkenleri](#2-ortam-değişkenleri)
3. [Barındırma, zamanlanmış işler ve güvenlik başlıkları](#3-barındırma-zamanlanmış-işler-ve-güvenlik-başlıkları)
4. [Kod, geçiş betikleri ve komutlar](#4-kod-geçiş-betikleri-ve-komutlar)
5. [Örnek veri ve veri yükleme](#5-örnek-veri-ve-veri-yükleme)
6. [Okuma ve önbellek](#6-okuma-ve-önbellek)
7. [Üyelik](#7-üyelik)
8. [Siparişler ve ödeme](#8-siparişler-ve-ödeme)
9. [Formlar ve e-posta](#9-formlar-ve-e-posta)
10. [Panel](#10-panel)
11. [SAP](#11-sap)
12. [Görseller ve dosyalar](#12-görseller-ve-dosyalar)
13. [Haritalar ve bağlantılar](#13-haritalar-ve-bağlantılar)
14. [Kullanılan kütüphaneler](#14-kullanılan-kütüphaneler)
15. [Henüz bağlanmayanlar](#15-henüz-bağlanmayanlar)

---

## 1. Özet: dış bağlantılar

| Konu | Bugün | Canlı için |
|---|---|---|
| Veritabanı | PostgreSQL tabloları ve veritabanı modunun bütün kodu hazır; yayındaki site demo modunda | Canlı veritabanı (PostgreSQL 18) ve sunucu; BT ekibi sağlar (K-92) |
| E-posta (Resend) | Kodu hazır; anahtar tanımlı olmadığı için **bugün hiçbir e-posta gitmiyor** | Resend hesabı, `zenweld.com` DNS doğrulaması, anahtar ve gönderici adresi |
| Posta kutusu (gelen yanıtlar) | Okuma işi hazır (IMAP ve deneme klasörü; K-116); bağlı posta kutusu yok | info@zenweld.com'un posta sağlayıcısı (BT) ve bağlantı bilgileri; zamanlayıcı |
| Kartla ödeme | Temsili (para çekilmez); ödeme sağlayıcısı parçası hazır (K-108) | Ödeme kuruluşu ya da banka sanal POS'u |
| Havale / EFT | Elle onay (panelde "Ödeme Alındı") | Aynı kalabilir; istenirse banka hareketi entegrasyonu |
| SAP depo stoğu | Okuma işi hazır; SAP yerine deneme dosyasını okuyor | SAP bağlantısı ve zamanlayıcı |
| SAP'a sipariş | Aktarım sırası hazır; SAP yerine deneme dosyasına yazıyor | SAP sipariş API'si ve zamanlayıcı |
| SAP seri numaraları | Okuma işi hazır; SAP yerine deneme dosyasını okuyor (K-132). Panelden dosya yüklenmez | SAP'ın "seri numaralı satışlar" görünümü, bağlantı ve zamanlayıcı |
| Dosya deposu | Demo modunda tarayıcı; veritabanı modunda sunucunun diski (`DOSYA_KLASORU`; K-108) | Deponun yeri ve yedeği (BT); istenirse nesne deposu |
| Bayi haritası | **Bağlı** (Leaflet + OpenStreetMap) | Trafik artarsa ticari harita sağlayıcısı değerlendirilmeli |
| Ofis haritası ve yol tarifi | **Bağlı** (Google Haritalar gömme ve bağlantı; anahtar gerekmez) | — |
| Ana sayfa videoları | **Bağlı** (YouTube'un çerezsiz oynatıcısı, yalnızca Oynat'a basılınca; kapak resmi `i.ytimg.com`'dan; anahtar gerekmez; K-125) | — |
| Telefon, WhatsApp, e-posta, sosyal medya | **Bağlı** (bağlantılar ve paylaşım önizlemesi) | — |
| Bülten, müşteriye sipariş e-postaları, analitik, e-Fatura, kargo API'si | Yok (müşteriye yalnızca şifre sıfırlama ve servis e-postaları gidiyor: "servis talebiniz alındı", "ücret onayınızı bekliyor", "talebiniz tamamlandı") | [15](#15-henüz-bağlanmayanlar) |

---

## 2. Ortam değişkenleri

Örnek dosya `apps/zenweld-web/.env.example`'dır. Bilgisayarda aynı klasöre
`.env.local` adıyla kopyalanıp doldurulur (`.env.local` GitHub'a
gönderilmez); sunucuda ortam değişkeni olarak tanımlanır (demoda Vercel ›
Project Settings › Environment Variables). **Kural:** Koda yeni bir değişken
eklendiğinde ya da biri kaldırıldığında bu tablo ve `.env.example` birlikte
güncellenir (`.env.example`'a gerçek değer yazılmaz).

**Geçersiz değer** (KARARLAR K-193): site açılmaya devam eder; yalnızca o
değişkene bağlı iş durur ve nedeni sunucu kaydına (süreç başına bir kez)
yazılır. Gizli anahtarın değeri yazılmaz, yalnızca uzunluğu. Bu kural
`REVALIDATE_SECRET`, `CRON_SECRET`, `VEKIL_SUNUCU_SAYISI`, `IMAP_PORT` ve
veritabanı süre ayarlarında (`VERITABANI_..._SN`) geçerlidir; boş değer
bugünkü gibi varsayılanı alır. Süre ayarlarında iş durmaz: geçersiz değerde
varsayılan, bir saatten büyükte 3600 sn kullanılır, nedeni kayda yazılır.

| Değişken | Kim tanımlar | Açıklama |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Yönetici | Sitenin adresi (ör. `https://zenweld.com`). Canonical adresler, site haritası, paylaşım önizlemesi, şifre sıfırlama bağlantısı ve **arama motorlarına açıklık** buna göre belirlenir. **Derlemede de okunur:** `robots.txt` ve önceden hazırlanan sayfalar derlemede üretilir; canlı sunucuda `npm run build`'den önce tanımlı olmalıdır (yalnızca çalıştırırken vermek yetmez). Veritabanı modunda Vercel dışında derlenirken tanımlı değilse derleme durur. Kendi bilgisayarda `http://localhost:3000` yazılır |
| `RESEND_API_KEY` | Yönetici (gizli) | E-posta servisi anahtarı; yoksa e-posta gönderilmez |
| `SUPPORT_EMAIL` | Yönetici | Zenweld'e giden e-postaların varsayılan alıcısı; yoksa `info@zenweld.com`. Veritabanı modunda tür başına panelden (E-posta › Adresler) değişir; alıcısı yazılmayan tür buraya gider (K-116) |
| `SUPPORT_FROM` | Yönetici | Varsayılan gönderici adres; yoksa `SUPPORT_EMAIL` (info@zenweld.com). Veritabanı modunda tür başına panelden değişir. E-postanın "Kimden"i `Zenweld <adres>`'tir. Adresin alan adı (zenweld.com) Resend'de doğrulanmış olmalıdır; doğrulanmamışsa Resend e-postayı reddeder (`failed`) |
| `IMAP_HOST`, `IMAP_USER`, `IMAP_PASSWORD` | Yönetici (gizli) | Sitenin posta kutusu (K-116; [Posta kutusu](#posta-kutusu)). Üçü de doluysa okunur. İkinci kutu aynı adların sonuna `_2` eklenerek (`IMAP_HOST_2` …) tanımlanır |
| `IMAP_PORT`, `IMAP_KLASOR` | Yönetici | Posta kutusunun portu (boşsa 993, TLS) ve okunacak klasör (boşsa `INBOX`); ikinci kutuda `_2` ekiyle. Port 1–65535 arası tam sayı değilse o kutu okunmaz (993 denenmez); neden panelde (kutunun son okuması) ve sunucu kaydında yazar: "IMAP_PORT geçersiz: 143a (1-65535 arası tam sayı olmalı)" |
| `POSTA_KLASORU` | Geliştirici | Posta kutusu bağlanana kadar denemek için: `.eml` dosyalarının ad sırasıyla okunacağı klasör (deneme parçası). Göreli yol sitenin çalıştığı klasöre göredir (belgedeki başlatma komutuyla, `npm run start --workspace apps/zenweld-web`, `apps/zenweld-web`). Canlıda boş kalır |
| `NEXT_PUBLIC_MAIN_SITE_URL` | Yönetici (isteğe bağlı) | Panel ileride ayrı bir adrese (ör. `admin.zenweld.com`) taşınırsa ana sitenin adresi; paneldeki "Sayfayı gör" bağlantıları bunu kullanır. Bugün gerekmez |
| `DATABASE_URL` | Yönetici (gizli) | Veritabanı (PostgreSQL) bağlantı adresi. `npm run db:*` komutları ve `DATA_SOURCE=database` ise site kullanır |
| `DATA_SOURCE` | Yönetici | Sitenin veri kaynağı (KARARLAR K-88). Boşsa demo modu (veri tarayıcıda). `database` ise veritabanı modu: site, üyelik, siparişler, formlar ve panel veritabanından okur ve yazar ([6](#6-okuma-ve-önbellek)). Derlemede de okunur: değiştirince yeniden derlenir, derleme sırasında veritabanına erişilebilmelidir. Ayar tarayıcı paketine de yazılır (`NEXT_PUBLIC_DATA_SOURCE`, elle tanımlanmaz) |
| `VERITABANI_BAGLANTI_BEKLEME_SN`, `VERITABANI_SORGU_SURESI_SN`, `VERITABANI_ISLEM_BEKLEME_SN` | BT (isteğe bağlı) | Sitenin veritabanı bağlantı sınırları, saniye ([6](#6-okuma-ve-önbellek) › Bağlantı sınırları): bağlantı bekleme (boşsa 5), tek sorgunun en uzun süresi (boşsa 30), işlem açıkken iki sorgu arasında en uzun bekleme (boşsa 60). 0 sınırsız; en çok 3600. Geçersizse (ör. "otuz") varsayılan, 3600'den büyükse 3600 kullanılır; nedeni sunucu kaydına yazılır (K-193). Betikler (`npm run db:*`) sınırsız çalışır |
| `REVALIDATE_SECRET` | Yönetici (gizli) | Siteyi beklemeden yenileme anahtarı. Tanımlıysa `/api/yenile` ucu açılır; `npm run site:yenile` aynı anahtarla siteyi o anda yeniler. Boşsa uç kapalıdır. Panel ve SAP stok okuma işi siteyi kendi içinden yeniler, bu anahtara ihtiyaç duymaz. Video hazırlama işi ise (istek bittikten sonra çalıştığı için) siteyi bu uçla yeniler (`http://127.0.0.1:<PORT>/api/yenile`); anahtar boşsa hazırlanan video sitede en geç bir dakikada görünür. **En az 32 karakter**, tahmin edilemez bir değer olmalı; daha kısaysa tanımlı değil sayılır (uç kapalı) ve neden sunucu kaydına yazılır |
| `CRON_SECRET` | Yönetici (gizli) | Zamanlanmış işlerin anahtarı. Tanımlıysa SAP stok okuma (`/api/sap/stok`), SAP sipariş aktarımı (`/api/sap/siparis`), SAP seri numarası okuma (`/api/sap/seri`) ve posta kutusu okuma (`/api/posta/oku`) uçları açılır; zamanlayıcı, `npm run sap:stok`, `npm run sap:siparis`, `npm run sap:seri` ve `npm run posta:oku` bu anahtarla çağırır. Boşsa uçlar kapalıdır. **En az 32 karakter**, tahmin edilemez bir değer olmalı; daha kısaysa tanımlı değil sayılır (uçlar kapalı) ve neden sunucu kaydına yazılır; betikler kısa anahtarla siteyi çağırmaz |
| `VEKIL_SUNUCU_SAYISI` | BT | Sitenin önündeki sunucu sayısı; ziyaretçinin adresi (IP) `X-Forwarded-For` başlığının sondan bu sayıdaki değeridir ([3](#3-barındırma-zamanlanmış-işler-ve-güvenlik-başlıkları) › Ziyaretçinin adresi). Boşsa 1 (canlıda nginx, demoda Vercel); iki katmanda (ör. Cloudflare + nginx) 2; 0 ise adres okunmaz. 0–5 arası tam sayı değilse (ör. "iki", "6") 1 sayılmaz: adres bilinmez ve neden sunucu kaydına yazılır |
| `ODEME_SAGLAYICI` | Yönetici | Kartla ödemenin sağlayıcısı (K-108). Boşsa `temsili` (para çekilmez, sipariş ödenmiş sayılır; K-97). Canlı adreste (`NEXT_PUBLIC_SITE_URL` zenweld.com) boş ya da `temsili` ise kartla ödeme kapalıdır: ödeme sayfasında kart görünmez, sunucu kartlı siparişi almaz (K-182). Ödeme kuruluşu bağlanınca onun adı yazılır (ör. `iyzico`); bilinmeyen ad yazılırsa sipariş alınmaz ve sunucu hata verir. Kuruluşun anahtarları ayrı değişkenlerde, yalnızca sunucuda durur |
| `FFMPEG_PATH`, `FFPROBE_PATH` | BT (isteğe bağlı) | Kendi videolarımızı hazırlayan aracın yolu (K-125); tanımlı değilse `ffmpeg` ve `ffprobe` komutları. Sunucuda ffmpeg yoksa panelde kendi videomuz yüklenemez |
| `DOSYA_KLASORU` | Yönetici | Panelde yüklenen görsel, belge ve videoların, yorum fotoğraflarının ve garanti faturalarının yazıldığı klasör (dosya deposu, K-108). Göreli yol sitenin çalıştığı klasöre göredir (belgedeki başlatma komutuyla, `npm run start --workspace apps/zenweld-web`, `apps/zenweld-web`; site başka klasörden başlatılırsa oraya); canlıda tam yol yazılması önerilir; sunucunun yedeğine eklenmeli. Boşsa veritabanı modunda panelde dosya yüklenmez, adres girilir; faturalı garanti kaydı alınmaz |
| `SAP_STOK_DOSYASI` | Yönetici / geliştirici | SAP bağlanana kadar depo stoğunun okunacağı deneme dosyası (CSV; örnek `packages/db/deneme/sap-stok.csv`). Göreli yol sitenin çalıştığı klasöre göredir (belgedeki başlatma komutuyla, `npm run start --workspace apps/zenweld-web`, `apps/zenweld-web`; site başka klasörden başlatılırsa oraya); canlıda tam yol yazılması önerilir. Boşsa ve SAP bağlantısı da yoksa okuma işi çalışmaz |
| `SAP_SIPARIS_DOSYASI` | Yönetici / geliştirici | SAP bağlanana kadar SAP'a aktarılan siparişlerin yazılacağı deneme dosyası (her satıra bir sipariş, JSON; K-108). Göreli yol sitenin çalıştığı klasöre göredir (belgedeki başlatma komutuyla, `npm run start --workspace apps/zenweld-web`, `apps/zenweld-web`; site başka klasörden başlatılırsa oraya); canlıda tam yol yazılması önerilir. Boşsa ve SAP bağlantısı da yoksa aktarım işi çalışmaz, siparişler sırada bekler |
| `SAP_SERI_DOSYASI` | Yönetici / geliştirici | SAP bağlanana kadar satılmış makinelerin seri numaralarının okunacağı deneme dosyası (CSV; örnek `packages/db/deneme/sap-seri.csv`; K-132). Göreli yol sitenin çalıştığı klasöre göredir (belgedeki başlatma komutuyla, `npm run start --workspace apps/zenweld-web`, `apps/zenweld-web`; site başka klasörden başlatılırsa oraya); canlıda tam yol yazılması önerilir. Boşsa ve SAP bağlantısı da yoksa okuma işi çalışmaz |
| `NEXT_DIST_DIR` | Otomatik (test) | Derleme klasörü; boşsa `.next`. Yalnızca veritabanı modunun testleri (`npm run test:e2e:db`) `.next-db` kullanır, demo derlemesi bozulmaz |
| `SITE_URL` | Geliştirici | Yalnızca `npm run site:yenile`, `npm run sap:stok`, `npm run sap:siparis`, `npm run sap:seri` ve `npm run posta:oku`: sitenin adresi; boşsa `NEXT_PUBLIC_SITE_URL`, o da boşsa `http://localhost:3000` |
| `TEST_DATABASE_URL` | Geliştirici | Yalnızca veritabanı testleri (`npm run test:db`, `test:e2e:db`); her çalıştırmada silinip baştan kurulur. Yanlış veritabanı silinmesin diye testler başlamadan denetlenir (`tests/test-veritabani.ts`): veritabanı bu bilgisayarda olmalı (localhost), adında `test` ayrı bir parça olarak geçmeli (ör. `zenweld_test`), `DATABASE_URL` ile aynı veritabanı olamaz; değilse test başlamaz ve nedeni yazılır |
| `TEST_E2E_DATABASE_URL` | Geliştirici (isteğe bağlı) | Veritabanı modunun tarayıcı testlerinin (`test:e2e:db`) veritabanı; `test:db`'ninkinden ayrıdır, ikisi aynı anda çalışabilir. Boşsa `TEST_DATABASE_URL`'deki adın sonuna `_e2e` eklenir (ör. `zenweld_test_e2e`); veritabanı yoksa oluşturulur. Aynı denetimden geçer |
| `NEXT_PUBLIC_BUILD_TIME` | Otomatik (derleme) | Derleme anı; demo modunda sunucu çıktısı ile tarayıcının ilk çizimi kampanya fiyatını bu ana göre hesaplar (veritabanı modunda sayfanın hazırlandığı an kullanılır, [6](#6-okuma-ve-önbellek) › Kampanya fiyatı ve saat) |
| `VERCEL_ENV`, `VERCEL_PROJECT_PRODUCTION_URL`, `VERCEL_URL` | Otomatik (yalnızca demo, Vercel) | Site adresi tanımlı değilse yedek; önizleme sürümleri her zaman aramaya kapalı. Canlıda yoktur (K-92) |

**Site adresi sırası:** `NEXT_PUBLIC_SITE_URL` → Vercel'in otomatik
değişkenleri → `http://localhost:3000`. Yazılan adres `https://`'e çevrilir
(`http://zenweld.com` → `https://zenweld.com`); yalnızca kendi bilgisayardaki
adres (`localhost`, `127.0.0.1`) `http` kalır.

---

## 3. Barındırma, zamanlanmış işler ve güvenlik başlıkları

**Barındırma:** Bugün demo Vercel'de yayında. Canlı: kendi sunucumuz ve
kendi alan adımız (KARARLAR K-92). Proje standart bir Next.js projesidir;
her Node.js sunucusunda `npm run build` ve
`npm run start --workspace apps/zenweld-web` (uygulama klasöründe
`npm start`) ile çalışır.

- Node.js: 22 (`.nvmrc`); en az 22.12 (`package.json` › `engines`; test
  araçları ve e-posta okuyucu bunu istiyor).
- **Kurulum:** sunucuda `npm ci` geliştirme paketleriyle yapılır
  (`--omit=dev` ya da `NODE_ENV=production` ile değil): derleme (`eslint`,
  `typescript`, `tailwindcss`) ve `db:migrate`, `db:yukle`,
  `yonetici:olustur` komutları (`tsx`) bu paketleri kullanır.
- Sunucunun yeri (KVKK), kurulumu ve demo Vercel'den kalkınca kaldırılacak
  parçalar: [YAPILACAKLAR.md](YAPILACAKLAR.md) › Canlı sunucu.
- **Panel** sitenin içinde `/yonetim` adresinde çalışır; ayrı bir proje ya
  da alan adı yoktur. Arama motorlarına her zaman kapalıdır (sayfa etiketi
  ve `X-Robots-Tag` başlığı).
- **Teknik servis paneli** de sitenin içindedir (`/teknik-servis`; KARARLAR
  K-131): kendi sayfa çerçevesi (`app/teknik-servis/layout.tsx`), kendi
  girişi ve oturumu vardır; arama motorlarına aynı şekilde her zaman
  kapalıdır ve site haritasında yer almaz. İstek öncesi kontrol
  (`proxy.ts`, eski link yönlendirmesi) bu adreslerde çalışmaz
  ([7 › Teknik servis girişi](#teknik-servis-girişi)).
- **Arama motorlarına açıklık:** Site yalnızca `zenweld.com` ve
  `www.zenweld.com` adreslerinde aramaya açıktır. Gerçek alan adı farklıysa
  `apps/zenweld-web/src/lib/seo.ts` › `INDEXABLE_HOSTS` listesine eklenmeli
  ([IS-KURALLARI.md › 13](IS-KURALLARI.md#13-linkler-yönlendirme-ve-arama-motorları)).
- **Eski sitenin adresleri (K-121):** `apps/zenweld-web/next.config.mjs`
  › `redirects()`; liste `apps/zenweld-web/eski-site-yonlendirmeleri.json`
  (80 kural, 301). Sayfadan ve istek kontrolünden önce çalışır, veritabanına
  gitmez; iki modda da aynıdır. Liste değişince site yeniden derlenir. Aynı
  yerde sayfalı listelerin `/sayfa/1` adresi listenin kendi adresine 301
  ile gider (K-124).
- **Eski linklerin yönlendirmesi (veritabanı modu, K-120):** İstek kontrolü
  (`apps/zenweld-web/src/proxy.ts`) ürün, blog, haber, etkinlik ve dört
  bölümün adreslerinde eski adres listesine bakar; eski adresse 301 ile
  bugünkü adrese gönderir. Liste `redirects` tablosundan okunur
  (`readMovedPaths`) ve sunucunun belleğinde en çok 30 saniye tutulur;
  panel kaydı ve yenileme ucu listeyi hemen boşaltır
  (`lib/server/moved.ts`, `lib/server/refresh.ts`). Veritabanına
  ulaşılamazsa ya da liste 1,5 saniyede okunamazsa yönlendirme yapılmaz,
  sayfa her zamanki gibi açılır (yavaş veritabanı ürün, blog ve kategori
  sayfalarını bekletmez); liste arkada okunmaya devam eder, sonraki istek
  onu kullanır.
  Yönlendirme sayfanın içinde yapılmaz: Next önbelleğe aldığı sayfanın
  yönlendirmesini bazen hedef adresi olmadan saklıyor (Next 16.4'te
  denendi). Liste her sunucu işleminin kendi belleğinde olduğu için site
  tek Node.js işlemiyle (`npm run start --workspace apps/zenweld-web`)
  çalıştırılır; birden çok işlemde
  çalışırsa panel değişikliği diğer işlemlerde en geç 30 saniyede görünür.

**Ziyaretçinin adresi (IP):** Durum sorgusunun ve panel girişinin yanlış
deneme sınırı, oturumlar ve işlem kaydı ziyaretçinin adresini kullanır
(`lib/server/client-ip.ts`). Adres, `X-Forwarded-For` başlığının
**sondan** `VEKIL_SUNUCU_SAYISI`'ncı değeridir (boşsa 1): başlığın
solundaki değerleri ziyaretçi kendisi yazabilir, sondaki değeri sitenin
önündeki sunucu ekler. Değer eksik ya da geçersizse adres bilinmez.
`VEKIL_SUNUCU_SAYISI` geçersizse (0–5 arası tam sayı değilse) de adres
bilinmez; neden sunucu kaydına yazılır (K-193).

- **Şart (BT):** sitenin önündeki web sunucusu ziyaretçinin adresini
  başlığın sonuna eklemelidir; nginx'te
  `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` (ya da
  yalnızca `$remote_addr`). Site doğrudan, önünde sunucu olmadan
  çalıştırılırsa başlık ziyaretçinin yazdığıdır: canlıda site yalnızca web
  sunucusunun arkasından erişilebilir olmalı.
  Başlık eklenmezse site (Next) başlığa bağlantının adresini, yani web
  sunucusunun adresini (127.0.0.1) yazar: bütün ziyaretçiler tek adres
  sayılır ve panel girişinin ya da durum sorgusunun yanlış deneme sınırı
  herkes için birden kapanır (biri 10 yanlış denemeyle bütün yöneticileri
  15 dakika dışarıda bırakabilir); hesap + adres başına yanlış şifre
  sayacı (K-183) da herkes için tek sayaç olur.
- Demoda (Vercel) başlığı Vercel yazar; ayar gerekmez.

**Zamanlanmış işler:** Dört iş var; dördü de sitenin ucudur (POST,
`Authorization: Bearer <CRON_SECRET>`; anahtar en az 32 karakter). Canlı sunucunun zamanlayıcısına
(cron) birer satır eklenir (K-92). Sunucu şirket ağına (VPN) bağlıysa SAP
internete açılmadan okunur ve yazılır. Satırlardaki `--max-time` (saniye)
curl'ün en çok ne kadar bekleyeceğidir: asılı kalan istekler zamanlayıcıda
birikmez. Değer işin olağan süresinden uzun, iki çalıştırma arasından kısa
tutulur.

1. **SAP depo stoğu okuma**, 15 dakikada bir (KARARLAR K-84;
   [SAP stok okuma](#sap-stok-okuma)):

   `*/15 * * * * curl -fsS --max-time 300 -X POST -H "Authorization: Bearer <CRON_SECRET>" https://zenweld.com/api/sap/stok`

   Uç başarılı okumada 200, okunamayan ya da yarım okumada 502 (son stok
   kalır), kaynak tanımlı değilse 503 döner; zamanlayıcının kaydında
   başarısız görünür.
2. **SAP'a sipariş aktarımı**, birkaç dakikada bir (KARARLAR K-108;
   [SAP sipariş aktarımı](#sap-sipariş-aktarımı)). Sıklığı SAP ekibiyle
   kesinleşir ([YAPILACAKLAR.md › Şirketten öğrenilecekler](YAPILACAKLAR.md#2-şirketten-öğrenilecekler-kişiye-göre) › SAP danışmanı):

   `*/5 * * * * curl -fsS --max-time 240 -X POST -H "Authorization: Bearer <CRON_SECRET>" https://zenweld.com/api/sap/siparis`

   Uç 200 ile gönderilen, yeniden denenecek, başarısız ve atlanan
   siparişlerin numaralarını döndürür; aktarıcı tanımlı değilse 503.
   Gönderilemeyen sipariş işi durdurmaz, kendi sırasında yeniden denenir;
   deneme hakkı biten sipariş panelde görünür.
3. **Posta kutusu okuma**, 5 dakikada bir (KARARLAR K-116;
   [Posta kutusu](#posta-kutusu)):

   `*/5 * * * * curl -fsS --max-time 240 -X POST -H "Authorization: Bearer <CRON_SECRET>" https://zenweld.com/api/posta/oku`

   Uç 200 ile kutu başına okunan ve panele alınan e-posta sayısını,
   okunamayan kutu varsa 502 (hatasıyla), posta kutusu tanımlı değilse 503
   döndürür.
4. **SAP seri numarası okuma**, saatte bir (KARARLAR K-132;
   [SAP seri numarası okuma](#sap-seri-numarası-okuma)). Sıklığı SAP
   ekibiyle kesinleşir:

   `7 * * * * curl -fsS --max-time 600 -X POST -H "Authorization: Bearer <CRON_SECRET>" https://zenweld.com/api/sap/seri`

   Uç başarılı okumada 200 ile okunan satır, eklenen ve güncellenen kayıt
   sayısını; okunamayan ya da geçersiz okumada 502 (kayıtlara dokunulmaz),
   kaynak tanımlı değilse 503 döndürür.

Henüz zamanlanmamış işler: süresi dolan havaleleri iptal (bugün sayfa
açılınca çalışır), işlem kaydının 2 yıldan eskisini silme
(`purge_audit_log()`), kampanya başlangıç/bitişinde ürün sayfasını yenileme
([15](#15-henüz-bağlanmayanlar)).

**Güvenlik başlıkları:** Her yanıta eklenir (`apps/zenweld-web/next.config.mjs`).

| Başlık | Ne yapar |
|---|---|
| `Content-Security-Policy` | Sayfanın hangi adreslerden kod, görsel, çerçeve yükleyebileceğini ve formun nereye gönderilebileceğini belirler |
| `Strict-Transport-Security` | Tarayıcı siteye bir yıl boyunca yalnızca https ile bağlanır. Alt alan adlarını kapsamaz |
| `X-Frame-Options: DENY` | Site başka bir sitenin içinde (çerçevede) açılamaz. İstisnalar panelin önizleme sayfaları (`/yonetim/onizleme/…`, ör. Ana Sayfa Tanıtım önizlemesi) ve garanti faturası ucu (`/api/garanti/fatura/…`, Fatura Kontrol ekranı; K-142): yalnızca sitenin kendi sayfalarında çerçeveye girer (`SAMEORIGIN`, CSP'de `frame-ancestors 'self'`) |
| `X-Content-Type-Options: nosniff` | Tarayıcı dosya türünü tahmin etmez |
| `Referrer-Policy` | Dış sitelere yalnızca alan adı gider, sayfa yolu gitmez |
| `Permissions-Policy` | Kamera, mikrofon, ödeme ve USB kapalı; konum yalnızca sitenin kendisine açık (bayi ağı sayfasındaki **Konumumu Kullan**) |

Bu başlıkları site verir; site kapalıyken önündeki web sunucusunun kendi
hata sayfası (ör. nginx 502) bunları taşımaz. HSTS web sunucusunda da,
hata sayfalarında da verilmelidir (nginx'te `add_header … always`).

Next.js'in kendiliğinden eklediği `X-Powered-By: Next.js` başlığı
gönderilmez (`poweredByHeader: false`): sitenin hangi yazılımla çalıştığı
söylenmez.

Güvenlik politikasının (CSP) bugün izin verdiği dış adresler:

- **Görseller:** her `https` adresi (panelden herhangi bir görsel adresi
  girilebildiği için; harita döşemeleri dahil), ayrıca
  tarayıcıda tutulan yüklenmiş görseller (`data:`, `blob:`).
- **Çerçeve:** `maps.google.com` ve `www.google.com` (iletişim sayfasındaki
  harita), `www.youtube-nocookie.com` (ana sayfa videoları; oynatıcı
  yalnızca ziyaretçi Oynat'a basınca açılır, K-125), sitenin kendisi (panelin Ana Sayfa Tanıtım ekranındaki
  önizleme çerçevesi; veritabanı modunda Fatura Kontrol'deki fatura) ve
  sayfanın kendi oluşturduğu dosya (`blob:`; demo modunda Fatura
  Kontrol'deki fatura).
- **Kod, bağlantı (istek), yazı tipi:** yalnızca sitenin kendisi. E-posta
  servisine sunucu bağlandığı için tarayıcıya izin gerekmez.

**Kural:** Siteye yeni bir dış servis eklendiğinde (analiz kodu, video,
sohbet aracı, ödeme sayfası, başka bir harita) adresi `next.config.mjs`
içindeki politikaya da yazılmalıdır; yazılmazsa tarayıcı servisi engeller ve
konsolda "Content Security Policy" uyarısı çıkar.

**Tarayıcı önbelleği (`Cache-Control`):**

| Dosyalar | Süre |
|---|---|
| Derlenen kod, stil ve yazı tipleri (`/_next/static/…`) | Kalıcı (adı içeriğiyle değişir; Next.js verir) |
| Dosya deposundakiler (`/dosya/…`) | 1 yıl (her yükleme yeni adres) |
| Sitenin kendi görselleri ve simgeleri (`/images/…`, `/icons/…`) | 7 gün; süresi dolunca bir gün daha eskisi gösterilip arkada yenilenir (`next.config.mjs`). Aynı adla değiştirilen dosya en geç 7 günde görünür; hemen görünmesi gerekirse dosyanın adı değiştirilir |
| Sayfalar | Tarayıcıda saklanmaz; sunucu ve CDN önbelleği Next.js'in kuralıyla |

---

## 4. Kod, geçiş betikleri ve komutlar

**Kod:** `packages/db`

| Yer | İçerik |
|---|---|
| `src/schema/` | Tabloların tanımı (Drizzle ORM), konuya göre dosyalar: `catalog`, `network` (bayi, satıcı, stok), `users`, `sales` (teklif, sipariş, kargo gönderisi, iade), `coupons`, `sap` (depo stoğu, SAP'a sipariş aktarım sırası), `support` (servis, garanti, yorum), `service` (teknik servis hesapları, teknisyenler, oturumlar; makine seri numaraları), `content`, `settings` (ayarlar, POS, banka, kargo firmaları), `forms` (bayilik, destek mesajları), `system` (e-postalar, numaralar, değişiklik kaydı) |
| `migrations/` | Geçiş betikleri (aşağıda) |
| `src/client.ts` | Bağlantı (`DATABASE_URL`) |
| `src/migrate.ts` | Betikleri çalıştırma ve sıfırlama |
| `src/seed.ts` | Örnek veriyi tablolara çevirme ve yazma (`npm run db:seed`) |
| `src/load.ts` | Bugünkü veriyi canlı ya da deneme veritabanına yükleme (`npm run db:yukle`) |
| `src/read.ts` | Okuma katmanı: tablolardaki kayıtları sitenin kayıt yapısına çevirir ([6](#6-okuma-ve-önbellek)) |
| `src/orders.ts`, `src/payment.ts` | Siparişler ve ödeme sağlayıcısı ([8](#8-siparişler-ve-ödeme)) |
| `src/forms.ts` | Formlar ([9](#9-formlar-ve-e-posta)) |
| `src/email-log.ts`, `src/emails.ts` | E-posta kaydı, türlerin adresleri, gelen e-postanın eşleştirilmesi ([9](#9-formlar-ve-e-posta)) |
| `src/mailbox.ts` | Posta kutusunu okuma ([Posta kutusu](#posta-kutusu)) |
| `src/admin-*.ts`, `src/audit.ts`, `src/panel.ts`, `src/panel-lists.ts`, `src/links.ts` | Panelin okuma ve yazma işlemleri ([10](#10-panel)) |
| `src/sap-stock.ts`, `src/sap-orders.ts` | SAP stok okuma ve sipariş aktarımı ([11](#11-sap)) |
| `src/serials.ts` | Makine seri numaraları: SAP'tan okuma işi ([11](#11-sap)) |
| `src/file-storage.ts` | Dosya deposu ([12](#12-görseller-ve-dosyalar)) |
| `src/codes.ts` | Kayıt numarası (`nextRecordCode`; sipariş, iade, teklif, servis) |
| `packages/auth/src/server/` | Şifre özeti, oturumlar, hesap verisi; teknik servis girişi (`service.ts`) (yalnızca sunucu, `@zenweld/auth/server`; [7](#7-üyelik)) |
| `packages/auth/scripts/create-admin.ts` | Yönetici hesabı açma (`npm run yonetici:olustur`) |
| `deneme/sap-stok.csv` | SAP yerine okunan örnek stok dosyası (50 kalem, 3'ü stoksuz) |
| `deneme/sap-seri.csv` | SAP yerine okunan örnek seri numarası dosyası (4 makine: ikisi Bayiler'deki bayiye, biri son kullanıcıya, biri Bayiler'de kayıtlı olmayan bir bayiye) |

### Geçiş betikleri

`packages/db/migrations/`. Sırayla ve bir kez çalışır; hangilerinin
çalıştığı veritabanında tutulur (`drizzle.__drizzle_migrations`). Aynı
betikler bilgisayarda, testte, deneme ve canlı sunucuda aynı sonucu verir.
Çalışmış bir betik değiştirilmez; şema değişince `npm run db:generate` yeni
betik üretir ve [VERITABANI.md](VERITABANI.md) aynı commit'te güncellenir.

| Betik | İçerik |
|---|---|
| `0000_kurulum.sql` | Tabloları kuran betik; şemadan üretilir |
| `0001_kurallar.sql` | Tablo tanımıyla ifade edilemeyen kurallar; elle yazılır (aşağıda) |
| `0002_kaldirilanlar.sql`, `0003_stok-kargo-kupon-formlar.sql` | 2026-11-02 eklemeleri: `form_submissions` ve siparişteki kargo kolonları kaldırıldı; SAP depo stoğu, kargo, kupon ve form tabloları eklendi. Kaldırma ve ekleme ayrı betiktedir (betik üretici, aynı betikte "ad mı değişti" diye sorar) |
| `0004_kupon-satir-payi.sql` | Sipariş satırına kupon payı (`order_items.coupon_discount`) |
| `0005_kisiye-ozel-kupon.sql` | Kişiye özel kupon: `coupons.audience` ve `coupon_customers` |
| `0006_giris-deneme-siniri.sql` | Yanlış şifre sınırı: `users.failed_login_count`, `failed_login_since`, `login_locked_until` (K-94) |
| `0007_e-posta-turu-sifre-sifirlama.sql` | `email_log.type` müşteriye giden şifre sıfırlama e-postasını da kabul eder (`sifre-sifirlama`) |
| `0008_welders-club-pasif.sql` | `welders_club_signups`'a `left_at` (pasife alınma) ve `updated_at` (panelde aynı kayıt koruması; K-100) |
| `0009_ayar-sirket-bilgileri.sql` | `settings.key` `company` değerini de kabul eder (Şirket ve İletişim, K-105) |
| `0010_sap-siparis-aktarimi.sql` | `sap_order_exports`: SAP'a sipariş aktarım sırası (K-108) |
| `0011_urun-yeni-isareti-kaldirildi.sql` | `products.is_new` kaldırıldı |
| `0012_ayar-anasayfa-tanitim.sql` | `settings.key` `home_hero` değerini de kabul eder (Ana Sayfa Tanıtım, K-45) |
| `0013_welders-club-kaldirildi.sql` | Welders Club kaldırıldı: `welders_club_signups` tablosu silinir; `email_recipients` ve `email_log`'daki `welders-club` satırları silinir ve tür listesinden çıkar |
| `0014_force-bayi.sql` | `dealers.force_dealer` (Force Bayi işareti; Force sayfasındaki harita, K-115). Var olan bayiler işaretsiz gelir |
| `0015_eposta-bolumu.sql` | Panel › E-posta (K-116): `email_settings` (türün göndericisi ve alıcıları; `email_recipients`'taki satırlar buraya taşınır ve tablo kaldırılır), `email_log`'a yön, gönderen, metin, Message-ID, yanıtlanan e-posta, ekler ve panelden gönderen yönetici; türlere `bulten`; `mailbox_state` |
| `0016_servis-talebi-akisi.sql` | Servis talebi akışı (K-117): `service_requests.service_dealer_id` (talebin yetkili servisi, → `dealers`), `user_id` dizini (Hesabım › Servis Taleplerim); durumlar `new` / `assigned` / `done` (eski `in_progress` kayıtları `assigned` olur) |
| `0017_anasayfa-videolari.sql` | `settings.key` `home_videos` değerini de kabul eder (ana sayfa video bölümü, K-125) |
| `0018_video-kutuphanesi.sql` | `videos`: video kütüphanesi (K-125). `settings` › `home_videos` satırındaki eski video listesi tabloya taşınır; satırda yalnızca bölüm başlığı kalır |
| `0019_video-dosyalari.sql` | `videos.file_original` (hazırlanacak orijinal) ve `videos.file_poster` (kapak karesi; K-125) |
| `0020_video-urun-sayfasi.sql` | `videos.show_on_product`: video bağlı ürünün sayfasında yalnızca işaretlenirse görünür (K-125). Var olan videolar işaretsiz gelir |
| `0021_mesajlar-uye.sql` | `support_messages.user_id` dizini (Hesabım › Mesajlarım; K-130) |
| `0022_teknik-servis-hesaplari.sql` | Teknik servis modülünün 1. aşaması (K-131): `service_accounts`, `service_technicians`, `service_sessions`, `service_password_reset_tokens` |
| `0023_seri-numaralari.sql` | Teknik servis modülü, adım 2.1 (K-132): `machine_serials` (satılmış makinelerin seri numaraları), `dealers.tax_number` (bayinin VKN'si); `sap_sync_runs.kind` `serials` değerini de kabul eder |
| `0024_seri-alici-turu.sql` | Alıcının türü SAP kaydından gelir (K-132): `machine_serials.buyer_kind` yalnızca `dealer` ya da `customer` ("belirsiz" kalktı, varsayılanı yok); `buyer_kind_manual` kaldırıldı. Türü belirsiz kalmış kayıt `dealer` olur; SAP kaydıysa bir sonraki okuma SAP'taki türü yazar |
| `0025_seri-kaynak-kaldirildi.sql` | Seri numaraları yalnızca SAP'tan gelir, panelden eklenmez (K-132): `machine_serials.source` kaldırıldı |
| `0026_garanti-fatura.sql` | Teknik servis modülü, adım 2.2 (K-133): `warranties`'e garantinin dayanağı (`proof`), kontrol durumu (`check_status`), alım tarihi, garanti başlangıcı, fatura numarası ve fatura dosyası kolonları. Eski kayıtlarda boş kalır ("Eski kayıt") |
| `0027_fatura-kontrol.sql` | Teknik servis modülü, adım 2.3 (K-142): `warranties.check_status` `rejected` ve `invoice-requested` değerlerini de kabul eder; kararın notu, anı ve sahibi (`check_note`, `checked_at`, `checked_by`) |
| `0028_servis-talep-akisi.sql` | Teknik servis modülü, 3. aşama (K-134, K-143): `service_requests`'e `serial_number`, `service_center`, `assigned_at`, `origin`; yeni durumlar (`received`, `assigned`, `accepted`, `inspecting`, `in-progress`, `done`, `cancelled`); `service_request_events` (değişiklik kaydı); `service_accounts`'a merkez servisin adresi ve konumu. Eski kayıtlar çevrilir: servisi seçilmiş `new` → `assigned`, seçilmemiş `new` → `received`, `assigned` → `accepted`; her talebe bir başlangıç ve (gerekirse) bir durum satırı; merkez servis hesabına İstanbul / Başakşehir adresi ve konumu |
| `0029_bayi-e-postasi-kaldirildi.sql` | `dealers.email` kaldırıldı (sahibinin kararı, K-145; servis e-postaları servis hesaplarının adresine gider) |
| `0030_yedek-parca-ve-sema.sql` | Yedek parça ve patlak şema (K-140, K-147): `spare_parts`, `spare_part_models`, `schematics`, `schematic_parts`; servis talebinin maliyet listesi `service_request_parts` |
| `0031_servis-fiyat-listeleri.sql` | Servis fiyat listeleri (K-146, K-150): `service_operations` (işçilik, işlem başına), `installation_prices` (kurulum, modele göre), `service_rates` (km ücreti) |
| `0032_sema-yukleme.sql` | Patlak şema yükleme (K-151): `schematics.image_url` boş olabilir (Excel'le açılan, görseli yüklenmemiş şema); `schematic_parts.x`, `y` boş olabilir (yeri işaretlenmemiş numara; ikisi birden); numara 1–999 |
| `0033_is-kaydi.sql` | İş kaydı (5.1; K-153): `service_requests`'e `work_technician`, `work_finding`, `work_labor_minutes` (0–6000), `work_coverage` (`warranty`, `paid`); maliyet listesindeki ücretler `service_request_charges` (işçilik, kurulum, yol) |
| `0034_ucret-onayi.sql` | Ücret onayı (5.2; K-153): yeni durum `price-pending` (`service_requests`, `service_request_events`), yeni olaylar (`price-sent`, `price-approved`, `price-rejected`, `closed-unrepaired`), onaya gönderilen listeler `service_request_approvals` |
| `0035_hakkimizda-yeni-yapi.sql` | Hakkımızda yeni yapıya geçer (K-160): bütün içerik tek `content` kolonunda (sabit bölümler); eski kolonlar kaldırılır. Eski kayıt yeni şekle çevrilemediği için silinir; ardından `npm run db:yukle` yeni içeriği ekler (o zamana kadar sitede Hakkımızda bölümleri gizli) |
| `0036_force-yetkilileri.sql` | `dealers.force_contacts` (Force yetkilileri; K-164). Var olan bayilerde boş gelir; yetkililer panelden girilir. `npm run db:yukle <canli\|deneme> guncelle` örnek bayilerle birlikte örnek (gerçek olmayan) yetkilileri de yazar |
| `0037_satistan-kalkti.sql` | `products.discontinued` ("Satıştan kalktı"; K-169). Var olan ürünlerde hayır gelir; eski makineler panelden işaretlenir |
| `0038_siparis-istek-kimligi.sql` | `orders.request_id` ve üye içinde benzersizliği: aynı sipariş isteği iki kez gelirse ikinci sipariş açılmaz. Var olan siparişlerde boş |
| `0039_basarisiz-panel-girisi.sql` | `audit_log.action` başarısız panel girişini de kabul eder (`login_failed`) |
| `0040_gonderen-kayitta-degil.sql` | `email_log.sender_mismatch`: yalnızca kayıt numarasıyla eşleşen gelen e-postanın göndereni kayıttaki adres değil (panelde uyarı) |
| `0041_giris-kilidi-adres-basina.sql` | Yanlış şifre sayacı hesap + adres başına: `login_attempts` tablosu; `users` ve `service_accounts`'taki `failed_login_count`, `failed_login_since`, `login_locked_until` kaldırıldı (K-183; içlerindeki en çok 15 dakikalık kilitler düşer) |
| `0042_eposta-dogrulama.sql` | E-posta doğrulaması: `users.email_verified_at` ve `email_verification_tokens` (K-184); o günkü hesaplar doğrulanmış sayılır |

**Veritabanındaki kurallar** (`0001_kurallar.sql`):

| Ad | Ne yapar |
|---|---|
| `products_sku`, `product_variants_sku` (tetikleyici) | Ürün ve varyant kodunu `sku_codes`'a yazar; kod kullanılıyorsa kaydı reddeder ("Ürün kodu başka bir üründe ya da seçenekte kullanılıyor") |
| `zw_normalize_sku()` | Kodu karşılaştırma biçimine çevirir (boşluksuz, büyük harf) |
| `*_redirects` (tetikleyici), `zw_delete_redirects` | Ürün, kategori, grup, blog, haber ya da etkinlik silinince eski linklerini siler; varyant silinince ona yönlenen eski ürün linkini siler |
| `product_filter_values_category`, `products_category_moved` (tetikleyici) | Ürüne yalnızca kendi kategorisinin filtre değeri işaretlenir; ürün başka kategoriye taşınınca eski değerler silinir |
| `audit_log_guard`, `audit_log_no_truncate` (tetikleyici) | Değişiklik kaydı değiştirilemez ve silinemez |
| `purge_audit_log()` | 2 yıldan eski değişiklik kayıtlarını siler; silinen sayıyı döndürür. Canlıda her gün çalıştırılmalı ([YAPILACAKLAR.md](YAPILACAKLAR.md) › Veriyi canlıya taşıma) |
| `next_record_number(önek)` | Kayıt numarasını tek işlemde artırıp döndürür (`next_record_number('TKL-2026-')` → 50). Bugün uygulama kullanmaz; numarayı `src/codes.ts` › `nextRecordCode` verir |

**Kayıt katmanının sağladıkları** (veritabanında değil, sunucu kodunda):
üyenin tam bir varsayılan adresi olması (`packages/auth/src/server/account-data.ts`),
son aktif yöneticinin silinememesi, ana sayfa yorum şeridinde en fazla 10
yorum, eski link yeni bir kaydın linki olunca yönlendirmenin silinmesi,
varyantın ürünün her seçeneğinden tam bir değer alması.

**Komutlar** (kurulum: [README](../README.md) › Veritabanı):

| Komut | Ne yapar |
|---|---|
| `npm run db:migrate` | Henüz çalışmamış betikleri çalıştırır |
| `npm run db:reset` | Bilgisayardaki veritabanını silip tabloları baştan kurar; yalnızca bilgisayardaki veritabanında çalışır ([5](#5-örnek-veri-ve-veri-yükleme)) |
| `npm run db:seed` | Sitenin örnek verisini boş veritabanına yükler; yalnızca bilgisayardaki veritabanında çalışır ([5](#5-örnek-veri-ve-veri-yükleme)) |
| `npm run db:yukle <canli\|deneme> [guncelle]` | Bugünkü veriyi canlı ya da deneme veritabanına yükler; içerik görsellerini önce dosya deposuna kopyalar (`DOSYA_KLASORU` gerekir); varsayılan yalnızca eksik kayıtları ekler; bilgisayar dışındaki veritabanında onay ister. Canlıya bir kez çalışır (K-170; [Veri yükleme](#veri-yükleme)) |
| `npm run db:generate` | Şema değişince yeni geçiş betiği üretir |
| `npm run db:studio` | Tabloları tarayıcıda gösterir (Drizzle Studio); veriler bilgisayardaki veritabanından gelir |
| `npm run test:db` | Veritabanı testleri (`tests/db`); test veritabanını her seferinde baştan kurar. Tablo listesinin ve kolonların VERITABANI.md ile aynı olduğunu da dener: belgeye yazılmayan bir tablo ya da kolon eklenirse test düşer |
| `npm run test:e2e:db` | Sitenin veritabanı modunda tarayıcı testleri (`tests/e2e-db`, `scripts/e2e-db.mts`): test veritabanını baştan kurup örnek veriyi yükler, siteyi `.next-db`'ye derler, testleri çalıştırır |
| `npm run yonetici:olustur` | Panel için yönetici hesabı açar ya da var olan yöneticinin şifresini değiştirir ([7](#7-üyelik)) |
| `npm run site:yenile [tür]` | Çalışan siteyi beklemeden yeniler (`REVALIDATE_SECRET`; türler: katalog, depo-stogu, stok, bayiler, yorumlar, icerik) |
| `npm run sap:stok [zorla]` | SAP depo stoğunu beklemeden bir kez okutur (sitenin `/api/sap/stok` ucunu çağırır). `zorla`: yarım okuma korumasına takılan okumayı uygular |
| `npm run sap:siparis` | Sıradaki siparişleri beklemeden SAP'a gönderir (sitenin `/api/sap/siparis` ucunu çağırır) |
| `npm run sap:seri` | SAP'taki makine seri numaralarını beklemeden bir kez okutur (sitenin `/api/sap/seri` ucunu çağırır) |
| `npm run posta:oku` | Posta kutusunu beklemeden bir kez okutur (sitenin `/api/posta/oku` ucunu çağırır; `CRON_SECRET`) |

`site:yenile`, `sap:*` ve `posta:oku` aynı iskeleti kullanır
(`scripts/site-ucu.mjs`): siteye ulaşılamadıysa "Siteye ulaşılamadı", site
hata kodu döndüyse nedeni, yanıt sitenin ucundan gelmediyse (JSON değil;
hata kodunda da) ya da beklenen biçimde değilse "Site beklenmeyen bir yanıt
verdi" yazar: 5xx'te site ya da önündeki sunucu hata vermiştir (sunucu
kayıtlarına bakılır), diğerlerinde adres başka bir siteyi gösteriyor
olabilir. Başarısızlıkta 1 ile çıkar, anahtarı ekrana yazmaz.

---

## 5. Örnek veri ve veri yükleme

### Örnek veri (`npm run db:seed`)

`src/seed.ts`. Sitenin demo modunda tarayıcıda kurduğu örnek verinin
tamamı (`packages/data` › `createSeedDatabase`; ürünler, kategoriler,
bayiler ve stokları, üyeler, siparişler, teklifler, kuponlar, içerik,
ayarlar) tablolara yazılır. Ne yazıldığı tablo tablo ekrana basılır.

- Yalnızca **boş** veritabanına yüklenir (`products` boş değilse durur:
  önce `npm run db:reset`) ve yalnızca bilgisayarda çalışır.
- **"Bilgisayarda" denetimi** (`db:reset`, `db:seed`; `db:yukle`'nin onay
  sorması da buna göre): `DATABASE_URL` bir PostgreSQL adresi olmalı,
  sunucusu `localhost`, `127.0.0.1` ya da `[::1]` olmalı ve adreste
  sunucuyu, portu ya da adı değiştiren ayar (`?host=`, `?hostaddr=`,
  `?port=`, `?dbname=`, `?database=`) olmamalı (`packages/db/src/local-database.ts`;
  testlerin veritabanı denetimi de bunu kullanır).
  Örnek üye ve siparişler içerdiği için canlı ya da deneme sunucusuna
  yüklenmez; onlar için `npm run db:yukle`.
- Tek işlemde yazılır; bir satır kurala takılırsa hiçbir şey yazılmaz.
- Eşleme [VERITABANI.md › 2](VERITABANI.md#2-tarayıcıdaki-veri-ile-tablolar-arasındaki-farklar)'ye göredir. Ayrıca:
  - Silinmiş bir ürüne ya da üyeye bağlı kopya kayıtlarda (teklif ve
    sipariş satırı, yorum, servis, garanti) bağ boş kalır; ad ve kod
    kopyası durur.
  - Kargo firmalarının kimliği adından üretilir (`Yurtiçi Kargo` →
    `yurtici-kargo`); siparişin kargo bilgisi `shipments`'a gider.
  - Zenweld depo stoğu tek bir başarılı SAP okuması (`sap_sync_runs`)
    olarak yazılır.
  - Örnek hesapların şifresi tabloya güçlü özetle (argon2id) yazılır:
    demodaki basit özetin (`zw1$…`) yerine örnek şifre
    (`packages/data` › `seed/sample-passwords.ts`) yeniden özetlenir
    ([Şifre ve oturum](#şifre-ve-oturum)). Şifresiz örnek üyenin özeti boş
    kalır (giriş yapamaz).
  - Örnek teknik servis hesapları ve teknisyenleri de yüklenir (şifre
    özeti aynı şekilde); bayisi örnek veride olmayan kayıt yazılmaz.
  - Örnek seri numaraları (65 makine) `machine_serials`'a SAP'tan okunmuş
    gibi yazılır (kaynak SAP); bir SAP okuması sayılmaz (`sap_sync_runs`'a
    satır yazılmaz, `sync_run_id` boş kalır).
- Test (`tests/db/ornek-veri.test.ts`): yükleme hatasız, tablolardaki satır
  sayıları veriyle aynı; başlıca bağlar (ürün → kategori → grup, varyant
  değerleri, sipariş ve kargo, kupon kapsamı, depo stoğu).

### Veri yükleme

`npm run db:yukle`, `src/load.ts`; KARARLAR K-90, K-91, K-170.

**Bir kez çalışır (K-170):** canlıya geçişte, tablolar kurulduktan sonra
boş veritabanına. Sonrasında bütün veri panelden girilir; komut canlıda
yeniden çalıştırılmaz, kullanıldıktan sonra kaldırılabilir. Yeniden
çalıştırılırsa panelde silinen ürün kombinasyonları ve filtre işaretleri
geri gelir; başka kategoriye taşınmış ürün varsa yükleme yarıda durur.

Sitenin bugünkü
verisi (`packages/data` › `createSeedDatabase`) canlı ya da deneme
veritabanına yazılır. Tablolar önce `npm run db:migrate` ile kurulur;
kurulmamışsa komut bunu söyler. Bağlantı `DATABASE_URL`'dir. Site bu iki
komutun arasında açılmaz: tablolar boşken ayarlar ve katalog boş okunur;
açıldıysa yüklemeden sonra `npm run site:yenile` ile önbellek yenilenir.

| Kayıtlar | `canli` | `deneme` |
|---|---|---|
| Katalog (gruplar, kategoriler, seçenekler, filtreler, ürünler, eski linkler), içerik (blog, haber, etkinlik, SSS, yasal metinler, Hakkımızda, Sayfa SEO, belge sayfaları, satış temsilcileri), mağaza ayarları (POS, havale hesapları, kargo firmaları, ayarlar), bayiler, satıcılar | Yüklenir | Yüklenir |
| Zenweld depo stoğu (canlıda yalnızca SAP okumasından gelir, K-122) | — | Yüklenir |
| Örnek yorumlar, kuponlar (kapsam ve kişiye özel e-postalarıyla), bayi ve satıcı stok listeleri ve yükleme geçmişi | — | Yüklenir |
| Demo hesaplar ve örnek üyeler, adresler, teknik servis hesapları ve teknisyenleri, örnek seri numaraları (gerçekleri SAP'tan okunur, K-132), teklifler, siparişler, iadeler, kupon kullanımları, servis talepleri, bayilik başvuruları, mesajlar, garantiler, kayıt numarası sayaçları | — | — |

- **Görseller dosya deposuna** (`src/site-images.ts`): Ürün, haber,
  etkinlik, ana sayfa tanıtım ve Hakkımızda görselleri (bugün 55 adres, 52
  farklı dosya; sitenin `public/images/products`, `news`, `events`, `hero`,
  `home`, `about` klasörleri)
  veritabanına yazılmadan önce dosya deposuna kopyalanır, kayıtlara depo
  adresi (`/dosya/gorsel/2026/11/<16 hane>.<uzantı>`) yazılır. Böylece
  canlıda bütün içerik görselleri panelden yüklenenlerle aynı yerde durur
  ve tarayıcıda 1 yıl önbellekte tutulur.
  - Dosya deposu tanımlı değilse (`DOSYA_KLASORU`) komut hiçbir şey
    yüklemeden durur. Göreli klasör sitenin klasörüne (`apps/zenweld-web`)
    göredir.
  - Anahtar dosyanın içeriğinden (SHA-256'nın ilk 16 hanesi) ve hep aynı
    klasörde: tekrar çalıştırmada depodaki dosya yeniden yazılmaz, aynı
    görsel aynı adresi alır; içeriği aynı iki dosya tek dosya olur. Tür
    dosyanın içeriğinden denetlenir (panelden yüklemedeki gibi).
  - Sitenin parçası olarak kalanlar (tasarım): logo ve marka görselleri,
    kategori ve grup çizimleri (gerçek fotoğrafı olmayan ürünlerin yer
    tutucusu da bunlar), Force sayfası görselleri.
  - Sitede olmayan bir dosya yüklemeyi başlamadan durdurur. Görseller
    veritabanından önce yazılır: veritabanı yüklemesi yarıda kalırsa
    depoda fazladan dosya kalabilir, kayıtlar değişmez.
- **Eşleme:** `db:seed` ile aynı (`seedTables`). Yorumlar üyeye bağlanmaz
  (üyeler yüklenmez). Depo stoğu bir SAP okuması sayılmaz:
  `sap_sync_runs`'a satır yazılmaz, `sync_run_id` boş kalır.
- **Tekrar çalıştırılabilir:** Kayıt birincil anahtarıyla eşleşir.
  Varsayılan olarak yalnızca olmayan kayıt eklenir; kimliği ya da benzersiz
  bir alanı (kod, ad, link) var olan satır atlanır ("zaten var"). Panel
  veritabanına yazdığı için paneldeki değişikliklerin üzerine
  yazılmasın diye varsayılan budur.
- **Hiçbir kayıt silinmez:** Veriden çıkarılmış ya da veritabanına başka
  yoldan eklenmiş kayıt (üye, sipariş, panelden eklenen içerik) olduğu gibi
  kalır. Ürün başka kategoriye taşınırsa eski kategorinin filtre değerlerini
  veritabanının kendi kuralı siler (`products_category_moved`).
- **`guncelle`:** Olan kayıt veriden farklıysa güncellenir, aynıysa
  yazılmaz ("değişmeyen"). Panelde yapılan değişiklikler kaybolur; komut
  bunu ekrana yazar. Veride bulunmayan bir "son değişiklik" kolonu
  (`updated_at`) güncellenen satırda o anın zamanını alır. Eski yazım
  `eksikler` artık kabul edilmez (varsayılan zaten odur).
- **Stok üzerine yazılmaz:** Depo stoğu, bayi ve satıcı stokları, yükleme
  geçmişi ve kod eşlemeleri her iki şekilde de yalnızca eksikse eklenir;
  depo stoğunu SAP okuma işi, bayi stoğunu bayinin dosyası günceller.
- **Tek işlem:** Bir satır kurala takılırsa (ör. aynı ürün kodu
  veritabanında başka bir üründe) hiçbir şey yazılmaz; hata ekrana basılır.
- **Onay:** Adres bilgisayardaki veritabanını göstermiyorsa (yukarıdaki
  "bilgisayarda" denetimi) veritabanının adı yazılarak onay
  verilir; terminal dışından (otomatik) çalıştırılırsa durur.
- Ne yapıldığı tablo tablo basılır (eklenen, güncellenen, değişmeyen).
  Deneme verisindeki kuponların tarihleri yükleme anına göre verildiği
  için her yüklemede güncellenir. Site değişikliği en geç bir dakikada
  gösterir; hemen görmek için `npm run site:yenile`.
- Test (`tests/db/yukleme.test.ts`): canlı yüklemede veritabanı okununca
  bugünkü veriyle (satış hareketleri, örnek yorum, kupon, bayi stoğu ve
  depo stoğu hariç) birebir aynı; deneme yüklemesi; tekrar çalıştırınca değişiklik
  olmaması; güncelleme ve ekleme, silmeme; `eksikler`; stoğun üzerine
  yazılmaması; çakışmada anlaşılır hata; görsellerin depoya kopyalanması
  (adresler, dosyanın kendisi, tasarım görsellerinin kalması, tekrar
  yüklemede aynı adres, olmayan dosyada durma).

---

## 6. Okuma ve önbellek

**Okuma katmanı (`src/read.ts`):** Tablolardaki kayıtları sitenin
kullandığı kayıt yapısına (`packages/data` › `types.ts`) çevirir; örnek
veriyi yazan `seed.ts`'in tersidir. Site ve panel böylece kendi kurallarını
(`packages/data`, `packages/store`) değiştirmeden veritabanındaki veriyle
çalışır.

- Her kayıt türü ayrı fonksiyonla okunur: katalog (gruplar, kategoriler,
  seçenekler, ürünler), bayiler, satıcılar, stok, depo stoğu, ayarlar,
  üyeler, teklifler, siparişler, iadeler, kuponlar, servis/garanti/yorum,
  içerik. Site ve panel yalnızca gerekenleri okur. Hepsini birleştiren
  okuma yalnızca gidiş-dönüş testlerindedir (`tests/db/butun-veri.ts`):
  örnek veri yazılıp geri okununca aynı kayıtlar dönmeli.
- Boş kolon alana yazılmaz; tarih-saatler ISO metin (UTC) olarak döner.
- Silinmiş ürüne ya da üyeye bağlı kopya kayıtlarda (sipariş ve teklif
  satırı, yorum, servis, garanti) kimlik boş metin (`""`) olur; ad ve kod
  kopyası durur.
- Kayıt verisinin bilerek farklı tutulduğu iki yer: eski blog yazısında
  "yayında" alanı yoksa yayında sayılır; kupon kullanımının kimliği
  veritabanında sıra numarasıdır.
- Sorgular sırayla çalışır (işlem içinde tek bağlantı kullanılır).
- Sitenin sayfaya özel okumaları: `readProductStock` (bir ürünün adedi
  0'dan büyük bayi ve satıcı stok satırları; `dealer_stock_product` ve
  `retailer_stock_product` dizinlerini kullanır; ürün sayfası ve Force
  sayfasındaki dört makinenin Bayi Bul'u; satıcının fiyatı tarayıcıya
  gönderilmez) ve `readPublishedReviews`
  (onaylı yorumlar: bir ürünün ya da ana sayfada öne çıkanlar; onay
  bekleyen siteye gitmez).
- `readOrders`, `readReturnRequests`, `readCoupons`, `readQuotes`,
  `readServiceRequests`, `readWarranties` isteğe bağlı bir koşulla yalnızca
  ilgili kayıtları okur (ör. bir üyenin siparişleri, bir kuponun
  kullanımları).
- Test (`tests/db/okuma.test.ts`): örnek veri yazılıp geri okununca, kayıt
  türü başına birebir aynı çıkar (gidiş-dönüş); katalog ve mağaza ayarları
  tek başına da okunur; ürün stoğu yalnızca o ürünün stoktaki satırlarını,
  yorumlar yalnızca onaylıları döndürür.

**Bağlantı sınırları** (`src/client.ts`, `apps/zenweld-web/src/lib/server/db.ts`):
Site veritabanına tek bir bağlantı havuzuyla (en çok 10 bağlantı)
bağlanır. Takılan bir sorgu ya da işlem açıkken yanıt vermeyen bir dış
servis, bağlantıyı ve kilitleri süresiz tutup havuzu bitirmesin, siteyi
durdurmasın diye üç sınır vardır (ortam değişkeniyle değişir, [2](#2-ortam-değişkenleri)):

- Havuzdan bağlantı beklemesi en çok 5 sn; dolunca istek hata verir.
- Tek sorgu en çok 30 sn; dolunca PostgreSQL sorguyu iptal eder.
- İşlem (transaction) açıkken iki sorgu arasında en çok 60 sn; dolunca
  PostgreSQL bağlantıyı kapatır, işlem geri alınır (yarım kayıt kalmaz).
- Veritabanının kapattığı bağlantı sunucu sürecini çökertmez: hata kayda
  yazılır, bozuk bağlantı havuzdan atılır, havuz yeni bağlantıyla devam
  eder.
- İşlem içinde dış servise gidilen yerler: kartla ödeme (sağlayıcının
  tahsilatı, [Siparişler](#siparişler)) ve SAP'a sipariş aktarımı
  ([11](#11-sap)). Gerçek sağlayıcı ve SAP aktarıcısı
  yazılırken kendi yanıt bekleme süreleri 60 sn'den kısa tutulur.
- Betikler (`db:migrate`, `db:yukle`, `db:seed`, `yonetici:olustur`)
  uzun sürebildiği için sınırsız çalışır.
- Veritabanı kapalıyken:
  - önceden hazırlanmış sayfalar açılmaya devam eder;
  - veritabanına giden uçlar beklemeden hata (500) döner; bağlantı
    bekleme sınırı en uzun bekleme süresidir;
  - sunucu çökmez;
  - formlar (ör. bayilik başvurusu) "iletilemedi" uyarısını gösterir.
- Test: `tests/db/baglanti.test.ts`; veritabanı kapalıyken:
  `tests/e2e-db/veritabani-kapali.spec.ts`.

**Sitede kullanımı** (`apps/zenweld-web/src/lib/server/catalog.ts`):

- Katalog, depo stoğu ve mağaza ayarları her sayfaya; bayiler, bayi ve
  satıcı stoğu ve yorumlar yalnızca gereken sayfaya (ürün sayfası, Bayi
  Bul, ana sayfa) gider. Pasif bayi ve satıcılar ile satıcıların fiyatı
  tarayıcıya gönderilmez. Sayfanın başlığı, yapısal verisi, site haritası
  ve derlemede hazırlanan sayfa listesi de katalogdan üretilir.
- İçerik (`readContent`; `apps/zenweld-web/src/lib/server/content.ts`):
  blog, haber, etkinlik, SSS, yasal metinler, Hakkımızda, satış
  temsilcileri, belge sayfaları ve `page_seo`. Her sayfada kullanılan
  kısım (alt bilgideki yasal linkler, aramadaki blog/haber/etkinlik, SSS,
  sayfa başlıkları) sayfa çerçevesiyle gider; yasal metnin ve blog
  yazısının gövdesi, Hakkımızda, temsilciler, belgeler ve sipariş
  sözleşmeleri yalnızca kendi sayfasına. Yayından kaldırılan kayıtlar ve
  pasif temsilciler tarayıcıya gitmez. Sabit sayfaların başlığı
  `lib/server/page-metadata.ts` ile `page_seo`'dan okunur.
- Teklif, garanti ve servis kayıtları sitede önbelleksiz okunur.

**Önbellek ve yenileme (K-88):** Okunan veri 30 saniye önbellekte tutulur ve
sayfalar 30 saniyede bir yeniden hazırlanır (değişiklik en geç bir dakikada
görünür). Tek önbellek kaydı en fazla 2 MB tutar; bugün katalogun tamamı
~110 KB. Okunan her veri bir önbellek etiketiyle saklanır
(`lib/server/tags.ts`: katalog, depo-stogu, stok, bayiler, yorumlar,
icerik). Bir kayıt değişince `lib/server/refresh.ts` › `refreshSite` ilgili
etiketi geçersiz kılar; o veriyi kullanan sayfalar bir sonraki ziyarette
veritabanından yeniden hazırlanır. Panelin kayıtları ve SAP stok okuma işi
bunu kendi içinden çağırır; dışarıdan `/api/yenile` ucu ve
`npm run site:yenile` (`REVALIDATE_SECRET`). Veritabanına ulaşılamazsa hata
mesajı hangi okumanın başarısız olduğunu söyler; yayındaki sayfalar son
hazırlanmış haliyle gösterilmeye devam eder.

**Kampanya fiyatı ve saat:** Sayfa sunucuda hazırlanırken kampanya fiyatı
sayfanın hazırlandığı ana göre hesaplanır; site layout'u bu anı
(`lib/server/db.ts` › `renderTime`) tarayıcıya verir, tarayıcının ilk
çizimi de aynı anı kullanır (`packages/store` › `useNow`), ardından
tarayıcı kendi saatine geçer. Böylece yayından sonra başlayan ya da biten
kampanya sayfanın HTML'inde de yapısal veride de o anın fiyatıyla görünür.
Demo modunda sayfalar derlemede bir kez hazırlandığı için derleme anı
kullanılır.

**Tarayıcıdaki kopya:** Veritabanı modunda tarayıcının veri
kopyası (`packages/store/src/database.ts`) boş başlar; bütün kayıtlar
sunucudan gelir. Kopya tarayıcı deposuna (`zenweld.db.v1`) yazılmaz, aynı
adreste daha önce çalışmış demodan kalan kopya silinir. Ayar derlemede
tarayıcı paketine de yazılır (`NEXT_PUBLIC_DATA_SOURCE`, `next.config.mjs`);
örnek veri (`packages/data/src/seed/`) pakete girmez. `@zenweld/data` paketi
yan etkisiz işaretlidir (`"sideEffects": false`): kullanılmayan örnek veri
dosyaları derlemede atılır.

---

## 7. Üyelik

### Şifre ve oturum

`packages/auth/src/server`; KARARLAR K-94.

- **Ortak kurallar:** Site üyesi ve teknik servis hesabı aynı kodu
  kullanır (`credentials.ts`): anahtar üretimi ve özeti, yanlış deneme
  sayacı ve kilit (giriş, şifre değiştirme, hesap silme), yeni şifrenin
  yazılması (sayaç ve kilit sıfırlanır), sıfırlama bağlantısının üretilmesi
  (15 dakikada bir, 1 saat geçerli).
- **Şifre özeti:** argon2id (`@node-rs/argon2`; 19 MB bellek, 2 tur, 1 iş
  parçacığı). Özet tuzu ve ayarları içinde taşır. Demo modunun basit
  özeti (`zw1$…`) kabul edilmez; bu özetle kayıtlı hesaba girilemez.
  Yeni şifre en az 8 karakter
  (`packages/auth/src/rules.ts`).
- **Oturum:** 32 rastgele baytlık anahtar tarayıcıya yalnızca sunucunun
  okuyabildiği çerezle verilir; `sessions.id` anahtarın sha256 özetidir
  (veritabanı okunsa da oturum çalınmaz). Site oturumu (`site`) yalnızca
  bireysel ve kurumsal üyeye, panel oturumu (`admin`) yalnızca yöneticiye
  açılır; askıdaki ya da rolü değişen üyenin oturumu geçersizdir
  (`readSession` her istekte rol ve durumu denetler).
- **Süre:** Site 30 gün; kullanıldıkça uzar (en fazla saatte bir yazılır).
  Panel girişten 8 saat sonra biter, uzamaz.
- **Kapatma:** Çıkışta oturum silinir; şifre değişince üyenin diğer
  oturumları silinir; yeni girişte üyenin süresi dolmuş oturumları
  temizlenir.
- **Site üyeliği:** Veritabanı modunda sitenin kayıt, giriş,
  çıkış, profil, şifre değiştirme ve hesap silme işlemleri
  `apps/zenweld-web/src/app/api/uyelik/[islem]/route.ts` ucundan,
  `packages/auth/src/server/accounts.ts` kurallarıyla yapılır; tarayıcı
  tarafı `AuthProvider`'ın sunucu modudur. Oturum çerezi `zw_oturum`:
  HttpOnly, SameSite=Lax, gerçek alan adında Secure; sayfa her açılışta
  `/api/uyelik/ben` ile üyeyi okur. Başka siteden gelen istek (Origin
  farklı) reddedilir.
- **Yanlış şifre sayacı (K-183; `packages/auth/src/server/credentials.ts`
  › `checkAttempt`):** `login_attempts` tablosunda giriş türü (`site`,
  `admin`, `service`), girilen e-posta ya da kullanıcı adı (küçük harf) ve
  ziyaretçinin adresi başına bir satır; ayrıca hesabın bütün adreslerdeki
  toplamı (`ip` = `*`). Adresin 10. ya da toplamın 50. yanlışında 15
  dakika kilit. Hesap yoksa da sayılır ve sahte bir özetle şifre denetimi
  yapılır (`checkPasswordWithoutAccount`): yanıt, kilit ve yanıt süresinden
  bir e-postanın üye olup olmadığı anlaşılmaz. Aynı anda gelen denemeler
  doğru sayılır: önce hesap satırı (varsa), sonra toplamın, sonra adresin
  kilidi alınır (`pg_advisory_xact_lock`). Başarılı giriş yalnızca o
  adresin satırını siler; şifre değişince hesabın bütün satırları silinir.
  Son yanlıştan 15 dakika sonra etkisi kalmayan satırlar her yanlış
  denemede silinir (en çok 100). Adres bilinmiyorsa boş adres tek sayaçtır.
  Teknik servis girişi de aynı.
  Tarayıcıya giden üye kaydında şifre özeti boştur.
- **Panel girişi:** Veritabanı modunda panelin girişi ve çıkışı
  `apps/zenweld-web/src/app/api/yonetim/oturum/[islem]/route.ts` ucundan
  (`ben`, `giris`, `cikis`); oturum çerezi `zw_panel` (sitenin çerezinden
  ayrı). Panel düzeni (`app/yonetim/(panel)/layout.tsx`) her istekte
  oturumu sunucuda okur; geçerli yönetici oturumu yoksa sayfa gönderilmez,
  giriş ekranına yönlendirilir. Çerez ve istek denetimi iki uçta ortak:
  `lib/server/session-cookie.ts`. Başarılı giriş ve çıkış işlem kaydına
  yazılır; başarısız giriş de (`writeFailedLogin`): deneyen bilinmez,
  yazılan e-posta, ziyaretçinin adresi ve sonuç (şifre hatalı, giriş
  kilitli, askıda). Aynı adresten 15 dakikada 10 başarısız girişten sonra
  o adres 15 dakika kapanır (`lib/server/attempts.ts` › `panelLoginBlocked`;
  KARARLAR K-94): kapalıyken gelen istek 429 alır, hesabına bakılmaz ve
  kayda yazılmaz (adresi kapatan denemenin sonucuna "bu adresten giriş 15
  dakika kapatıldı" eklenir). Sayaç sunucunun belleğindedir (birden çok
  sunucuda her biri ayrı sayar; sunucu yeniden başlayınca sıfırlanır);
  adres bilinmiyorsa sayılmaz ([3](#3-barındırma-zamanlanmış-işler-ve-güvenlik-başlıkları) › Ziyaretçinin adresi).
- **E-posta doğrulaması (K-184; `packages/auth/src/server/email-verification.ts`):**
  Kayıtta (`register`) üye doğrulanmamış açılır ve 32 baytlık anahtar
  üretilir; özeti `email_verification_tokens`'a (bağlantının gittiği
  adresle) yazılır. Bağlantı (`<NEXT_PUBLIC_SITE_URL>/eposta-dogrula?anahtar=…`)
  yanıttan sonra üyeye gider ("Zenweld e-posta doğrulama", tür `uye`);
  yazışmalara bağlantısız kaydedilir. `POST /api/uyelik/eposta-dogrula`
  anahtarı alır (oturum gerekmez): 24 saat içinde, kullanılmamışsa ve üyenin
  bugünkü e-postasına gitmişse `users.email_verified_at` yazılır.
  `POST /api/uyelik/dogrulama-gonder` (oturumla) yeni bağlantı üretir; 15
  dakikada bir (erken: 429), yenisi eskilerini siler; doğrulanmış üyede
  `{verified: true}`. Doğrulanana kadar `/api/formlar/garantiler` boş liste,
  `/api/garanti/fatura` 404 döner; kişiye özel kupon (`checkCartCoupon`,
  `placeOrder`) `unverified` sorunuyla uygulanmaz (`siteMember` ›
  `emailVerified`). Şifre sıfırlama bağlantısıyla yeni şifre belirlenince
  üye doğrulanmış sayılır. Kayıtlı e-postayla kayıt 409 ve genel mesaj alır;
  şifre yine özetlenir (yanıt süresi aynı); hesap aktif bir site üyesininse
  yanıttan sonra sahibine "Zenweld hesabınızla yeniden kayıt denendi"
  e-postası gider (aynı adrese 15 dakikada bir; sayaç sunucunun belleğinde,
  `lib/server/attempts.ts` › `registerNoticeDue`). Tarayıcıya giden üye
  kaydında doğrulanmamış üyede `emailVerified: false` vardır.
- **Şifre sıfırlama (K-95; `packages/auth/src/server/password-reset.ts`):**
  `POST /api/uyelik/sifre-unuttum` hesap olsa da olmasa da aynı yanıtı
  verir; hesap aktif bir üyeyse 32 baytlık anahtar üretilir, özeti
  `password_reset_tokens`'a yazılır (üyenin eski bağlantıları silinir) ve
  bağlantı (`<NEXT_PUBLIC_SITE_URL>/sifre-sifirla?anahtar=…`; adres isteğin
  Host başlığından alınmaz) üyeye e-postayla gider ("Zenweld şifre
  sıfırlama", düz metin). E-posta yanıttan sonra gönderilir: yanıt süresi
  de hesap varken ve yokken aynıdır. Aynı üye için 15 dakikada bir. E-postanın
  gitmemesi ziyaretçiye gösterilmez (hesabın olup olmadığı belli olmasın);
  sunucu kaydına "Şifre sıfırlama e-postası gönderilemedi" yazılır,
  bağlantı yazılmaz. `POST /api/uyelik/sifre-sifirla` anahtarı ve yeni
  şifreyi alır: 1 saat içinde ve kullanılmamışsa şifre değişir, bağlantı
  kullanılmış olur, üyenin bütün oturumları silinir, yanlış şifre
  sayaçları (her adreste) silinir, e-posta doğrulanmış sayılır (K-184).
  Demo modunda e-posta gitmez.
- **`npm run yonetici:olustur`:** `DATABASE_URL`'deki veritabanında e-posta,
  ad, soyad, telefon ve şifre (ekrana yazılmaz, iki kez) sorup yönetici
  hesabı açar. Canlıya hiç hesap yüklenmediği için (K-91) ilk yönetici
  bununla açılır. E-posta bir yöneticiye aitse şifresini değiştirir
  (`setAdminPassword`; yanlış deneme sayaçları ve kilit de her adreste silinir,
  yöneticinin açık oturumları kapanır; kilitlenen yönetici böylece hemen
  girer); bir üyeye aitse hesap açmaz. Terminal dışından
  çalışmaz.
- Test: `tests/db/oturum.test.ts` (özet, demo özetinin reddi, oturumun
  türü ve rolü, süreler, askı, çıkış ve diğer oturumların kapanması; kayıt,
  giriş, deneme sınırı, profil, şifre değiştirme, hesap silme, şifre
  sıfırlama); `tests/unit/uyelik.test.ts` (şifre kuralı, deneme sınırı);
  `tests/e2e-db/uyelik.spec.ts` (tarayıcıda: kayıt, çerez, çıkış, giriş,
  tek mesaj, deneme sınırı, diğer cihazın oturumu, profil, hesap silme,
  başka siteden istek, şifre sıfırlama); `tests/db/ornek-veri.test.ts`
  (örnek hesapların güçlü özetle yüklenmesi);
  `tests/e2e-db/panel.spec.ts` (oturumsuz panelin gönderilmemesi, 8 saatlik
  oturum, üyenin panele girememesi, çıkış, askı, süre dolması, deneme
  sınırı).

### Teknik servis girişi

`packages/auth/src/server/service.ts`; KARARLAR K-131, kurallar
[IS-KURALLARI.md › 28](IS-KURALLARI.md#28-teknik-servis-hesapları).

- Teknik servis hesapları üyelerden ayrı tablodadır (`service_accounts`);
  oturumları (`service_sessions`) ve şifre sıfırlama anahtarları
  (`service_password_reset_tokens`) da ayrıdır. Şifre özeti, anahtarların
  özetle saklanması, yanlış deneme sınırı ve sıfırlama süreleri üyelikle
  aynı kodu (`credentials.ts`) ve kuralları kullanır
  ([Şifre ve oturum](#şifre-ve-oturum)).
- **Uç:** `apps/zenweld-web/src/app/api/teknik-servis/oturum/[islem]/route.ts`
  (yalnızca veritabanı modunda): `ben`, `giris` (`{username, password}`),
  `cikis`, `sifre` (`{current, next}`), `sifre-unuttum` (`{username}`),
  `sifre-sifirla` (`{token, password}`). Başka siteden gelen istek
  reddedilir.
- **Çerez:** `zw_servis` (HttpOnly, SameSite=Lax, gerçek alan adında
  Secure); sitenin ve panelin çerezlerinden ayrıdır. Oturum girişten 12
  saat sonra biter, uzamaz.
- **Sayfaların korunması:** `app/teknik-servis/(panel)/layout.tsx` her
  istekte oturumu sunucuda okur; geçerli oturum yoksa (hiç yok, süresi
  dolmuş, hesap askıda ya da bayisi artık yetkili servis değil) sayfa
  gönderilmez, giriş sayfasına yönlendirilir. `readServiceSession` her
  istekte hesabın durumunu ve bayinin türünü denetler.
- **Tarayıcıya giden hesap:** kullanıcı adı, yetkili kişi, e-posta, servis
  noktasının adı ve yeri, aktif teknisyen adları; şifre özeti gitmez.
- **Şifre sıfırlama:** `sifre-unuttum` hesap olsa da olmasa da aynı yanıtı
  verir. Hesap giriş yapabilir durumdaysa bağlantı
  (`<NEXT_PUBLIC_SITE_URL>/teknik-servis/sifre-sifirla?anahtar=…`) hesabın
  kayıtlı e-postasına gider ("Zenweld Teknik Servis şifre sıfırlama");
  yazışmalara "Şifre Sıfırlama" türüyle ve bağlantısız kaydedilir.
  E-posta yanıttan sonra gönderilir (yanıt süresi hesabı ele vermez);
  gitmemesi ziyaretçiye gösterilmez.
- **Tarayıcı tarafı:** `ServiceAuthProvider` (`packages/auth/src/service-context.tsx`);
  demo modunda hesaplar ve oturum tarayıcıdadır.
- Test: `tests/db/teknik-servis.test.ts` (giriş, tek mesaj, deneme sınırı,
  kapalı hesap, 12 saatlik oturum, şifre değiştirme ve sıfırlama, panel
  kuralları, tablo kuralları, bayi silinince hesabın silinmesi);
  `tests/e2e-db/teknik-servis.spec.ts` (tarayıcıda: oturumsuz panelin
  gönderilmemesi, çerez, şifre özetinin gitmemesi, şifre değiştirme ve
  sıfırlama, panelden hesap açma ve askıya alma).

### Üyenin adresleri ve favorileri

KARARLAR K-96; `packages/auth/src/server/account-data.ts`.

- Veritabanı modunda giriş yapmış üye adreslerini ve favorilerini
  `/api/uyelik/[islem]` ucundan okur ve değiştirir; üye oturum çerezinden
  bulunur, istekte üye kimliği gönderilmez.
  - Okuma (GET): `adresler`, `favoriler`.
  - Değiştirme (POST): `adres-kaydet` (kimlik varsa düzenleme),
    `adres-sil`, `adres-varsayilan`, `favori-ekle` (`{ ids }`),
    `favori-cikar` (`{ id }`). Her yanıt listenin son halini döndürür.
- **Adres:** Yalnızca üyenin kendi adresi değişir; başkasınınki "Adres
  bulunamadı." İlk adres varsayılan olur; varsayılan silinince kalan ilk
  eklenen varsayılan olur; varsayılan yapılınca diğerleri kalkar. Liste
  varsayılan önce, sonra eklenme sırasıyla gelir. En fazla 20 adres.
- Ekleme, silme, varsayılan değişikliği ve favori ekleme tek işlemdedir ve
  önce üyenin `users` satırını kilitler: aynı üyeden aynı anda gelen iki
  istek (ör. iki sekme) sırayla çalışır; iki varsayılan adres oluşmaz,
  sınır aşılmaz.
- **Favori:** Aynı ürün iki kez eklenmez; olmayan ürün atlanır. Girişte
  tarayıcıdaki liste tek istekle eklenir (sığan kadarı); tek ürün
  eklenirken sınır doluysa hata döner. En fazla 500 favori. Ürün ya da üye
  silinince favori de silinir.
- Tarayıcı tarafı: `apps/zenweld-web/src/lib/addresses.ts` (Adreslerim ve
  ödeme) ve `apps/zenweld-web/src/lib/favourites.tsx`; demo modunda ikisi
  de tarayıcıdaki veriyi kullanır.
- Test: `tests/db/hesap-verisi.test.ts` (varsayılan kuralları, yalnızca
  sahibin değiştirmesi, zorunlu alanlar, 20 adres, aynı anda gelen
  istekler; favori ekleme, tekrar, çıkarma, ürün silinince gitmesi, 500
  sınırı ve girişteki birleştirme); `tests/e2e-db/hesap-verisi.spec.ts`
  (tarayıcıda: adres ekleme, varsayılan, silme, başka cihaz; misafir
  favorilerinin girişte hesaba geçmesi, başka cihaz, çıkışta boş kalpler).

---

## 8. Siparişler ve ödeme

### Siparişler

KARARLAR K-97; `src/orders.ts`.

- Veritabanı modunda site siparişi `apps/zenweld-web/src/app/api/siparis/[islem]/route.ts`
  ucundan verir ve okur; üye oturum çerezinden bulunur.
  - `POST /api/siparis/kupon` `{code, lines}`: sepete yazılan kuponun
    sonucu (`checkCartCoupon`). Ziyaretçi de çağırır; fiyatlar sayfanın
    önbellekteki katalogundan, kupon ve kullanımları veritabanından okunur.
    Tarayıcıya kuponun kendisi değil, yalnızca sonucu (`CouponView`) gider.
  - `POST /api/siparis/ver`: sipariş (`placeOrder`). Tarayıcı ürün, seçenek,
    adet, kupon kodu, adres, fatura, ödeme yöntemi, taksit sayısı, kartın
    ilk 6 ve son 4 hanesi ve gördüğü tutarı (`expectedTotal`) gönderir.
    Her istekle ödeme sayfasının istek kimliği (`requestId`) de gider:
    üyenin o kimlikli siparişi varsa yenisi açılmaz, onun numarası döner
    (tahsilat, SAP sırası, kupon kullanımı ve Zenweld'e bildirim bir kez).
    Aynı anda gelen iki kopya sırayla işlenir (`pg_advisory_xact_lock`).
  - `GET /api/siparis/liste`: üyenin siparişleri ve iade talepleri
    (`memberOrders`); önce süresi dolan havaleler iptal edilir
    (`cancelExpiredTransfers`). Siparişin ve iade talebinin iç notu
    dönmez.
  - `POST /api/siparis/iade`: iade talebi (`createReturnRequest`).
- **Hesap:** Fiyat, kupon, kargo ve vade farkı sepetle aynı kurallardan
  (`packages/data` › `cart.ts`, `checkout.ts`, `coupon.ts`), veritabanındaki
  güncel katalog, depo stoğu ve mağaza ayarlarıyla (`readPricingData`;
  önbelleksiz) yeniden hesaplanır. Tutar `expectedTotal`'la tutmazsa,
  ürün satıştan kalktıysa, stoğu bittiyse, adet depodaki satılabilecek
  adedi aşıyorsa (aynı SAP kalemindeki satırlar birlikte; K-181) ya da
  kupon uygulanamıyorsa sipariş yazılmaz. Havale siparişinde üyenin ödemesi beklenen, süresi
  dolmamış 2 havale siparişi varsa da yazılmaz (409; K-179).
- **Yazılanlar (tek işlem):** `orders`, `order_items` (seçenek kimliği
  `variant_id` dahil), `order_status_history` (ilk durum), kupon varsa
  `coupon_redemptions`; numara `record_counters` üzerinden
  (`nextRecordCode`). Kartlı siparişte kartın programını ve tahsilatı ödeme
  sağlayıcısı yapar (aşağıda): `paid_at` sağlayıcının verdiği ödeme anıdır
  (temsili sağlayıcıda sipariş anı), sonuç `payment_transactions`'a yazılır
  ve sipariş SAP aktarım sırasına girer (`sap_order_exports`, K-108);
  sağlayıcı reddederse (402) sipariş yazılmaz ve sipariş numarası
  harcanmaz. Havalede `due_at` = sipariş anı + mağaza ayarındaki gün.
- **Kilitler:** Kuponlu siparişte kupon satırı (`coupons`, FOR UPDATE)
  kilitlenir; aynı kuponla aynı anda gelen siparişler sırayla sayılır, sınır
  aşılmaz. Havale siparişinde üye başına bir kilit alınır
  (`pg_advisory_xact_lock`, `order-transfer:<üye>`): aynı üyenin aynı anda
  gelen havale siparişleri sırayla sayılır, 2 sınırı aşılmaz. İade
  talebinde sipariş satırı kilitlenir. Havale iptalinde süresi dolan
  siparişler kilitlenir.
- **Havale süresi:** Son ödeme gününün sonu Türkiye saatine göredir
  (`packages/data/src/orders.ts`). Süresi dolan sipariş `cancelled` olur,
  geçmişe "Ödeme süresi doldu" notuyla yazılır, `coupon_redemptions.released_at`
  dolar.
- Bildirim e-postası (`info@zenweld.com`) kayıttan sonra sunucudan gider
  (`apps/zenweld-web/src/lib/server/notify.ts`); yanıt onu beklemez.
- Panelin Siparişler, İade Talepleri ve Kuponlar ekranları: [Panel › Satış](#satış).
- Test: `tests/db/siparis.test.ts` (kartlı sipariş ve tutarlar, numaranın
  en büyük numaradan devam etmesi, fiyat değişince, stoksuz, satıştan kalkan
  ürün, eksik ve hatalı bilgi, taksit, POS yokluğu; havale ve süre dolunca
  iptal, kupon hakkının geri verilmesi; sepet kuponu ve kişiye özel kupon;
  iade talebi kuralları; aynı anda gelen siparişlerde kupon sınırı);
  `tests/e2e-db/siparis.spec.ts` (tarayıcıda: sepette kupon, kartla sipariş,
  başka cihaz, iade talebi; fiyat değişince; havale süresi dolunca iptal).

### Kartla ödeme

Kurallar (taksit, komisyon, kart programı):
[IS-KURALLARI.md › 5](IS-KURALLARI.md#5-kartla-ödeme-taksit-ve-banka-komisyonu).

**Bugün (para çekilmez):**

- Ödeme sayfasında kart bilgisi yalnızca **biçim** olarak kontrol edilir
  (Luhn, son kullanma, CVC); hiçbir yere gönderilmez. Veritabanı modunda
  sunucuya yalnızca kartın ilk 6 ve son 4 hanesi gider (kart programı ve
  taksit sunucuda bulunur).
- Kartın programı (Bonus, World …) kartın ilk 6 hanesinden sabit bir kuralla
  seçilir.
- 1,5 saniyelik "3D Secure doğrulanıyor…" beklemesinden sonra ödeme alınmış
  sayılır; **para çekilmez.**
- Siparişe yalnızca marka, program, son 4 hane, taksit sayısı, POS adı ve
  komisyon oranı yazılır.
- **Ödeme sağlayıcısı parçası (veritabanı modu, KARARLAR K-108):** Sunucuda
  kartın programını bulan ve tahsilatı yapan kısım ayrı, değiştirilebilir
  bir parçadır (`packages/db/src/payment.ts` › `PaymentProvider`). Hangisinin
  kullanılacağını sunucudaki `ODEME_SAGLAYICI` ayarı seçer
  (`apps/zenweld-web/src/lib/server/payment.ts`); bugün tek sağlayıcı
  `temsili`dir: para çekilmez, sipariş ödenmiş sayılır (K-97). Canlı
  adreste temsili sağlayıcıyla kart kapalıdır: ödeme sayfasının layout'u
  kararı sayfaya verir (`lib/card-payment.tsx`), sipariş ucu `placeOrder`'a
  `cardOpen: false` geçer ve kartlı sipariş 409 ile reddedilir (K-182).
  Her kartlı
  siparişte sağlayıcının sonucu `payment_transactions`'a yazılır (satış,
  başarılı, sağlayıcının işlem numarası). Sağlayıcı tahsilatı reddederse
  sipariş alınmaz ve sağlayıcının verdiği neden müşteriye gösterilir.
- Banka POS'ları, taksit ve komisyon oranları panelde Mağaza Ayarları ›
  Kargo ve Ödeme'de tanımlıdır; değerler **örnektir.**

**Canlı için gerekenler:**

1. **Ödeme kuruluşu seçimi:** iyzico, PayTR ya da bankaların sanal POS'ları
   (birden çok banka POS'u kullanılabilir; panel buna göre kuruldu).
2. **Kart bilgisi Zenweld sunucusuna gelmemeli:** Kuruluşun ödeme formu ya da
   3D Secure sayfası kullanılmalı.
3. **Kart programı ve taksitler:** Kartın programı kuruluşun kart (BIN)
   sorgusundan alınmalı: sunucuda yeni sağlayıcının `cardProgram`'ı bunu
   yapar. Ödeme sayfası taksitleri bugün tarayıcıda demodaki sabit kuralla
   (`packages/data/src/payment.ts` › `cardProgram`) hesaplıyor; sunucuya
   kartın programını soran bir uç eklenmeli.
4. **POS eşleştirmesi:** Paneldeki her POS gerçek bir sanal POS'a
   bağlanmalı. Mağaza no panelde kalabilir; **API anahtarı, şifre ve
   benzeri gizli bilgiler yalnızca sunucuda** ortam değişkeni olarak durmalı
   (ör. POS kimliğine göre adlandırılmış değişkenler). Bugün böyle bir
   değişken yoktur.
5. **Tutarlar sunucuda yeniden hesaplanır:** Veritabanı modunda yapıldı:
   ürün fiyatı, kampanya, kupon, kargo ve vade farkı sunucuda
   [IS-KURALLARI.md](IS-KURALLARI.md)'deki kurallarla hesaplanır, sipariş
   numarasını sunucu verir (`packages/db/src/orders.ts`). Sağlayıcıya
   çekilecek tutar bu hesaptan gider; sonuç `payment_transactions`'a
   yazılır (K-108).
6. **Ödeme sonucu (3D Secure):** Gerçek kuruluşta müşteri kuruluşun
   sayfasına gidip döner. Sipariş önce "ödeme bekleniyor" olarak kaydedilir;
   kuruluşun dönüş (callback) adresi ödemeyi kuruluşa doğrulatıp siparişi
   kesinleştirir. Bunun için sağlayıcının `pay`'i iki adıma ayrılır.
   Başarısız ödemede sipariş oluşmaz (bugün de öyle). Bugün tahsilat
   siparişin kaydından önce, aynı işlemde yapılır; kayıt o arada hata
   verirse (ör. ürün o anda silindiyse) çekilen paranın izi kalmaz. İki
   adımlı akış bunu da çözer.
7. **İade ve iptal:** Bugün panel iade yapmaz ("İadeyi ödeme kuruluşu /
   banka üzerinden ayrıca yapmanız gerekir"). Kuruluşun iade API'si
   bağlanabilir.
8. **Komisyon:** Paneldeki tahmini komisyon yerine istenirse kuruluşun
   bildirdiği gerçek kesinti yazılabilir.
9. **Güvenlik politikası:** Kuruluşun ödeme ya da 3D Secure sayfasının adresi
   sitenin güvenlik politikasına eklenmeli: sayfa çerçeve içinde açılıyorsa
   `frame-src`'ye, siteden form ile gönderiliyorsa `form-action`'a. Eklenmezse
   tarayıcı ödeme sayfasını engeller ([3](#3-barındırma-zamanlanmış-işler-ve-güvenlik-başlıkları)).

Kod: `apps/zenweld-web/src/app/(site)/odeme/page.tsx`,
`apps/zenweld-web/src/components/shop/CardPayment.tsx`,
`apps/zenweld-web/src/lib/payment.ts`, `packages/data/src/checkout.ts`;
sunucu: `packages/db/src/payment.ts`, `packages/db/src/orders.ts`,
`apps/zenweld-web/src/lib/server/payment.ts`.

### Havale / EFT

- Banka entegrasyonu yoktur. Müşteri siparişten sonra Mağaza Ayarları'ndaki
  hesaplardan birine ödeme yapar ve açıklamaya sipariş numarasını yazar.
- Ödeme hesaba geçince panelde **Ödeme Alındı** denir.
- Süresi dolan siparişi iptal eden işlem bugün sayfa açılınca çalışır
  (veritabanı modunda siparişler sunucudan okunurken); canlıda ayrıca
  **günlük zamanlanmış görev** olmalı
  ([IS-KURALLARI.md › 6](IS-KURALLARI.md#6-havale--eft)).
- İstenirse ileride bankanın hesap hareketleri servisiyle otomatik eşleştirme
  yapılabilir (sipariş numarası açıklamadan okunarak).

---

## 9. Formlar ve e-posta

### Formlar

KARARLAR K-81; `src/forms.ts`.

- Veritabanı modunda site formları `apps/zenweld-web/src/app/api/formlar/[tur]/route.ts`
  ucundan kaydeder ve okur; giriş yapmışsa üye oturum çerezinden bulunur.
  - `POST /api/formlar/teklif`: `quotes` + `quote_items` (`createQuote`);
    ürün adı, kodu ve seçenek adı katalogdan; numara `TKL-<yıl>-<4 hane>`.
  - `POST /api/formlar/servis`: `service_requests` + `service_request_events`
    (`createServiceRequest`; 3. aşama, K-134, K-143). Seri numarası
    zorunlu (büyük harfle); `machine_serials`'ta yayındaki bir ürünle
    eşleşirse model oradan, yoksa formdan; model adı katalogdan; numara
    `SRV-<yıl>-<4 hane>`; il 81 illik listeden (listedeki yazımıyla
    saklanır). Makinenin açık talebi (aynı seri numarası, durumu `done` ya
    da `cancelled` değil) varsa 409 (K-159); denetim garanti kaydından önce
    yapılır, aynı makine için aynı anda gelen iki istek seri numarasına göre
    kilitle sıraya girer (`pg_advisory_xact_lock`). İstekte `warranty` (posta kodu ve fatura) varsa ve makinenin
    garanti kaydı yoksa aynı işlemde garanti kaydı açılır (garanti kaydının
    kuralları ve dosya deposu; hata olursa talep de kaydedilmez). Talep en
    yakın servis noktasına atanır (`autoAssign`). Kayıttan sonra Zenweld'e
    bildirim (seri numarası dahil), müşteriye "Servis talebiniz alındı"
    (servis bilgisi yok) ve atanan noktaya "yeni talebiniz var"
    e-postası gider. Talepte açılan garanti kaydı için ayrıca "Yeni garanti
    kaydı" e-postası gitmez.
  - `POST /api/formlar/garanti`: `warranties` (`registerWarranty`). Kurallar
    tarayıcıdakiyle aynı ortak kuraldan (`packages/data` › `planWarranty`;
    [IS-KURALLARI.md › 10](IS-KURALLARI.md#10-garanti)): seri numarası
    `machine_serials`'ta aranır; Zenweld'in doğrudan satışında model ve
    satış tarihi oradan gelir, fatura istenmez (`proof` `sap`, `approved`).
    Satış kaydında site sipariş numarası (`order_code`) varsa o siparişin
    e-postası (`orders.email`) okunur; kaydı yapanın e-postası aynı değilse
    400, kayıt yazılmaz (K-152; servis talebindeki garanti kaydında talep de
    yazılmaz). Diğerlerinde fatura numarası, tarihi, satıcı VKN ve fatura dosyası
    zorunludur (`invoice`, `pending`). Fatura tarayıcıdan `data:` adresi
    olarak gelir; sunucu türünü (içerikten: JPG, PNG, WebP, PDF) ve
    boyutunu (en fazla 10 MB) denetler, dosya deposuna yazar
    (`fatura/<yıl>/<ay>/<16 hane>.<tür>`). Depo ayarlı değilse faturalı
    kayıt alınmaz (503). Aynı seri numarası (büyük harfe çevrilerek) ikinci
    kez yazılmaz (409; yazılan fatura silinir). Başlangıç ve bitiş Türkiye
    gününe göre. Yanıt `{ ok, serialNumber, startsAt, expiresAt, check }`.
  - `GET /api/formlar/seri?no=…`: garanti ve servis talebi formunun seri
    numarası araması (`warrantySerialBasis`). Yalnızca `{ serial: null }`
    ya da `{ serial: { direct, saleDate, productId, categorySlug,
    productName } }` ve makinenin garanti durumu `{ warranty: { state,
    expiresAt } }` (`valid`, `checking`, `expired`, `invalid`, `none`)
    döner; alıcının adı ve VKN'si, garanti sahibinin bilgileri dönmez. Ürün
    sitede yayında değilse model dönmez.
  - `POST /api/formlar/servis-onay`: müşterinin ücret onayı kararı (5.2;
    K-153; ayrıntı aşağıda Teknik servis › Ücret onayı).
  - `GET /api/formlar/servis-durum?kod=…&tel=…`: üye olmayanın servis
    talebi durumu (`findServiceRequestStatus`; K-134): talep numarası ve
    talepteki telefonlardan birinin son 4 hanesi. Müşterinin gördüğü alanlar
    döner (iç not, değişiklik kaydı, iletişim bilgileri yok; servis bilgisi
    servis üstlenince). Eşleşmezse 404; aynı adresten ya da aynı talep
    numarasına 15 dakikada 10 yanlış denemeden sonra 15 dakika 429 (talep
    numarası sayacı adres değiştirilerek 4 hanenin denenmesini önler; o
    talep doğru bilgiyle de sorgulanamaz). Adres: [3](#3-barındırma-zamanlanmış-işler-ve-güvenlik-başlıkları)
    › Ziyaretçinin adresi; adres bilinmiyorsa yalnızca talep numarası
    sayılır (bilinmeyenler tek sayaçta toplanıp herkesi kilitlemez). Sayaçlar sunucunun belleğindedir
    (`lib/server/attempts.ts`; her biri en çok 20.000 kayıt, dolunca en
    eskisi atılır): sunucu yeniden başlayınca sıfırlanır, birden çok
    sunucuda her biri ayrı sayar.
  - `POST /api/formlar/yorum`: `reviews` (`createReview`); onaysız.
    Fotoğraf ve videolar tarayıcıdan `data:` adresi olarak gelir; sunucu
    türünü (içerikten), boyutunu ve toplamını denetler, dosya deposuna
    yazar (`yorum/<yıl>/<ay>/<16 hane>.<tür>`), `media`'ya adreslerini
    yazar (K-128). Depo yoksa dosyalar alınmaz, yorum kaydedilir.
  - `GET /api/formlar/garanti?seri=…`: garanti sorgulama (`findWarranty`);
    yalnızca sorgulama kartındaki alanlar döner: kontrol durumu dahil; ret
    ve yeni fatura isteminde Zenweld'in notu (K-142).
  - `POST /api/formlar/garanti-fatura`: Fatura Kontrol'ün istediği yeni
    fatura (`submitWarrantyInvoice`; K-142): seri numarası ve kayıttaki
    e-posta tutmalı (404), kayıtta yeni fatura istenmiş olmalı (409);
    fatura kuralları ve dosya deposu kayıttakiyle aynı (400, 503). Kayıt
    `pending` olur, garanti tarihleri yeni fatura tarihine göre yeniden
    hesaplanır, karar notu silinir. Yanıt `{ ok, check, startsAt,
    expiresAt }`. Bot tuzağı garanti kaydındaki gibidir.
  - `GET /api/formlar/teklifler`, `GET /api/formlar/garantiler`: üyenin
    teklifleri (`user_id`; `memberQuotes`; iç not ve atanan temsilci
    dönmez) ve garantileri (e-posta).
  - `GET /api/formlar/servis-talepleri`: üyenin servis talepleri
    (`user_id`; `memberServiceRequests`). İç not, değişiklik kaydı, atama
    ayrıntısı ve iletişim alanları dönmez; servisin adı, adresi ve telefonu
    yalnızca servis üstlendikten sonra (K-134).
  - `GET /api/formlar/mesajlar`: üyenin mesajları (`user_id`;
    `memberSupportMessages`) ve her mesajın panelden yazılan yanıtları
    (mesaja bağlı, `actor_name` dolu, gönderilemedi olmayan giden e-postalar;
    eskiden yeniye). İç not, iletişim alanları, sayfa adresi, Zenweld'e
    giden bildirim ve yanıtı yazanın adı dönmez (K-130).
- E-posta formları da kendi tablolarına yazılır: `/api/bayilik` →
  `dealer_applications`, `/api/destek` → `support_messages`
  (`urun-destek`; ürün koduna göre `product_id`), `/api/bildirim` iletişim →
  `support_messages` (`iletisim`).
  Yanıtta `saved: true` döner; e-posta gitmese de form ulaşmış sayılır.
  Demo modunda bu kayıtları tarayıcı yazar (K-109).
- Bot tuzağı doluysa kayıt yapılmaz; `email_log`'a `skipped` yazılır.
- Panelin Teklifler, Servis Kayıtları, Garantiler, Yorumlar, Bayilik
  Başvuruları ve Mesajlar ekranları: [Panel › Talepler](#talepler).
- Test: `tests/db/formlar.test.ts` (teklif kuralları ve katalogdan alınan
  ürün bilgisi, servis talebi, garanti kaydı: fatura ve dosya deposu, geç
  kayıt, doğrudan satış, hatalar, depo yokken 503; tekrar eden seri no,
  Türkiye gününe göre bitiş, sorgulama, yorum, e-postaya giden formların
  kaydı, e-posta kaydı ve türleri); `tests/e2e-db/formlar.spec.ts`
  (tarayıcıda: ziyaretçi ve üye teklifi, Tekliflerim, servis, garanti,
  sorgulama, Garantilerim, yorum, iletişim, bot tuzağı);
  `tests/e2e-db/garanti-kaydi.spec.ts` (bayiden alınan makine faturayla,
  faturayı kimin açabildiği, doğrudan satış, seri numarası araması).

### E-posta (Resend)

**Ne yapar:** Sitedeki formlar gönderilince Zenweld'e (varsayılan
`info@zenweld.com`) e-posta gider. Formlar ve içerikleri:
[IS-KURALLARI.md › 18](IS-KURALLARI.md#18-e-postalar). Veritabanı modunda
müşteriye de e-posta gider: şifre sıfırlama bağlantısı
([Şifre ve oturum](#şifre-ve-oturum)) ve servis talebi alınınca "Servis
talebiniz alındı" (K-117). Panelden de e-posta yazılır ve
yanıtlanır (Panel › E-posta, Servis Kayıtları ve Mesajlar'daki E-posta
gönder; K-116).

**Bugün:** Kurulu değil; `RESEND_API_KEY` hiçbir yerde tanımlı olmadığı
için **hiçbir e-posta gitmiyor**. Demo adresinde form yine "gönderildi"
der. E-postanın gelmesi için: Resend hesabı açılır, `zenweld.com` alan
adına Resend'in verdiği DNS kayıtları eklenir (gönderici adresinin
doğrulanması), anahtar ve gönderici adresi sunucuya ortam değişkeni olarak
girilir ([2](#2-ortam-değişkenleri)).

**Nasıl çalışır:**

- E-posta yalnızca **sunucudan** gönderilir; tarayıcı servise doğrudan
  bağlanmaz. Formlar sitenin kendi uçlarına gönderir:
  - `POST /api/bildirim` — iletişim, teklif, servis, garanti, yorum, üye,
    sipariş, iade talebi (`type` alanıyla).
  - `POST /api/bayilik` — bayilik başvurusu.
  - `POST /api/destek` — ürün sayfasındaki destek sorusu.
  - Veritabanı modunda sipariş, iade talebi, teklif, servis talebi, garanti
    kaydı ve yorumun bildirimini, kaydı yapan sunucu kendisi gönderir
    (`/api/siparis`, `/api/formlar`); tarayıcı `/api/bildirim`'e
    bu türleri göndermez. Şablonlar tek yerde:
    `apps/zenweld-web/src/lib/server/notify.ts`.
- Sunucu e-postayı Resend'in API'sine (`https://api.resend.com/emails`)
  gönderir. Yanıt en çok 10 saniye beklenir (`MAIL_TIMEOUT_MS`); dolunca
  gönderim `failed` (bağlantı hatası, "E-posta servisi 10 saniye içinde
  yanıt vermedi.") olarak kaydedilir. Kaydı alınan bayilik başvurusu,
  ürün sorusu ve iletişim formunda (veritabanı modu) e-posta yanıttan
  sonra gönderilir (`after()`); ziyaretçi beklemez, e-posta servisi
  yavaşlasa da form takılmaz. Demo modunda (kayıt yok) sonuç beklenir.
  `/api/bildirim` alanları kaydetmeden önce denetler.
- **Gönderici ve alıcı** (`apps/zenweld-web/src/lib/server/mail.ts` ›
  `addressesFor`): veritabanı modunda her e-postada türün `email_settings`
  satırı okunur (`emailSettingFor`); gönderici yoksa `SUPPORT_FROM` (o da
  yoksa `SUPPORT_EMAIL`), alıcı yoksa `SUPPORT_EMAIL`. Satır okunamazsa
  varsayılanlar kullanılır. "Kimden": `Zenweld <gönderici>`.
- **Yazışmalar** (veritabanı modu, KARARLAR K-81, K-116): sunucunun
  gönderdiği her e-posta metniyle `email_log`'a yazılır (`logEmail`): tür,
  sayfa (`Referer`'dan, aynı siteden geliyorsa), bağlı kayıt, gönderen,
  alıcı, yanıt adresi, konu, düz metin, sonuç (`sent`; servis hatasında
  `failed`; anahtar yoksa ya da bot tuzağında `skipped`), servisin verdiği
  numara, e-postaya verilen Message-ID ve hata. Kayıt yazılamazsa e-posta
  yine gider.
- Form bildirimi HTML ve düz metindir: başlık, alan tablosu ve varsa uzun
  metin. Formdan gelen her metin HTML'e zararsız hale getirilerek yazılır;
  düz metin `packages/data` › `email.ts` › `notificationText` ile
  ("Alan: değer" satırları) üretilir ve saklanan metin odur.
- **Panelden yazılan e-posta** (`POST /api/yonetim/eposta/gonder`,
  `sendPanelMail`): turün göndericisinden düz metin olarak gider; yazan
  yönetici (`actor_user_id`, `actor_name`) ve varsa yanıtlanan e-posta
  (`parent_id`) kaydedilir; işlem kaydına `email_log` olarak yazılır.
  E-posta bir mesaja (`support_messages`) bağlıysa ve gönderilemedi
  (`failed`) değilse mesaj aynı işlemde `answered` olur ve bu da işlem
  kaydına yazılır (`markMessageAnswered`; K-130).
  Yanıtlanan e-postanın Message-ID'si varsa `In-Reply-To` ve `References`
  başlıkları eklenir (alıcının e-posta programı yazışmayı bir arada
  gösterir).
- **Message-ID:** Site her e-postaya kendi Message-ID'sini verir
  (`<rastgele@gönderici-alan-adı>`); gelen yanıt bu başlığı taşıyorsa
  yazışmaya bağlanır. Resend'in bu başlığı değiştirip değiştirmediği
  canlıda ilk e-postada denetlenir ([YAPILACAKLAR.md](YAPILACAKLAR.md) ›
  E-posta); değiştiriyorsa yanıtlar konu ve kayıt numarasıyla yine
  eşleşir.
- **Yanıtla** denince yanıt formu doldurana gider (geçerli e-posta varsa).

**Uçların yanıtı:** `{ ok, delivered, demo }`

- `delivered`: e-posta gerçekten gitti mi.
- `demo`: site gerçek alan adında değil (demo adresi, önizleme, yerel
  bilgisayar).
- Anahtar yoksa ya da servis hata verirse `delivered: false` döner, istek
  hata vermez.

**Ziyaretçi ne görür:**

- **Kaydı panelde olan formlar** (sipariş, teklif, servis, garanti, yorum,
  üyelik, iade talebi) e-postanın sonucunu beklemez; kayıt her durumda
  yapılır.
- **E-posta formları** (iletişim, bayilik, ürün destek sorusu):
  - E-posta gittiyse başarılı.
  - Veritabanı modunda kayıt yapıldıysa e-posta gitmese de başarılı.
  - Demo adresinde e-posta servisi tanımlı değilse yine başarılı görünür.
  - Canlıda e-posta gitmediyse ve kayıt da yoksa ziyaretçiye hata
    gösterilir; tekrar deneyebilir. Ürün destek sorusunda ziyaretçiye
    doğrudan yazabileceği adres gösterilir.

**Koruma:**

- Her formda görünmez bir **bot tuzağı** alanı (`website`) vardır. Doluysa
  e-posta gönderilmez ama bota başarılı gibi yanıt verilir.
- Yalnızca tanımlı alanlar kabul edilir; her alan en fazla 5.000 karakter,
  konu 200 karakter. Sitenin gönderdiği her e-postanın konusu tek satırdır:
  formdan gelen satır sonları ve art arda boşluklar tek boşluk olur
  (`packages/data` › `email.ts` › `emailSubject`).
- Canlıdan önce ([YAPILACAKLAR.md](YAPILACAKLAR.md) › Formlar — güvenlik):
  - Aynı adresten gelen form sayısına sınır (istek sınırı); sayaç paylaşılan
    bir depoda tutulmalı.
  - Bot koruması (Cloudflare Turnstile ya da görünmez reCAPTCHA), doğrulama
    sunucuda.
  - Kayıt tutan formlar sunucuda veritabanına yazılır ve e-posta bu
    kayıttan gider (veritabanı modunda böyle; demo modunda
    tarayıcı kaydı kendisi oluşturup e-posta ucuna haber veriyor). Sipariş
    e-postası ödeme kuruluşunun onayından sonra gitmeli.
  - Sepet kuponunu deneyen uç (`/api/siparis/kupon`), garanti sorgulama
    (`/api/formlar/garanti`), seri numarası araması (`/api/formlar/seri`) ve
    yeni fatura yükleme (`/api/formlar/garanti-fatura`; seri numarası ve
    e-posta denemesi, K-142) da istek sınırına alınmalı (kod ve seri numarası
    denemesini zorlaştırmak için). Servis talebi durum sorgusunun
    (`/api/formlar/servis-durum`) yanlış deneme sınırı var ama sayacı
    sunucunun belleğinde; canlıda paylaşılan depoya taşınmalı. Formlar veritabanına yazıldığı için
    istek sınırı ve bot koruması canlıdan önce şarttır; o zamana kadar
    yalnızca görünmez bot tuzağı vardır (KARARLAR K-98).

Kod: `apps/zenweld-web/src/lib/server/mail.ts`,
`apps/zenweld-web/src/app/api/`, `apps/zenweld-web/src/lib/notify.ts`,
`apps/zenweld-web/src/components/common/BotTrap.tsx`.

### Posta kutusu

KARARLAR K-108'deki gibi değiştirilebilir parça; K-116;
`packages/db/src/mailbox.ts`, `packages/db/src/emails.ts`.

- **Ne yapar:** Sitenin posta kutularını okur; sitenin e-postasına yanıt
  olan ya da kayıt numarası taşıyan yeni e-postaları Panel › E-posta'ya
  alır (`email_log`, `direction = 'in'`, `status = 'received'`). Gerisi
  posta kutusunda kalır. Okunan e-posta kutuda olduğu gibi kalır (okundu
  işaretlenmez, silinmez, taşınmaz); kutu salt okunur açılır.
- **Ne zaman:** Zamanlanmış iş 5 dakikada bir ([3](#3-barındırma-zamanlanmış-işler-ve-güvenlik-başlıkları));
  panelde **Şimdi oku** (`POST /api/yonetim/eposta/oku`, yönetici oturumu);
  elle `npm run posta:oku`.
- **Kaynaklar** (`mailboxSourcesFromEnv`): sunucudaki ortam
  değişkenlerinden kurulur; bağlantı bilgileri panelde, veride ve
  tarayıcıda durmaz.
  - **IMAP** (ilk parça; `imapflow`): `IMAP_HOST`, `IMAP_USER`,
    `IMAP_PASSWORD`, `IMAP_PORT` (993), `IMAP_KLASOR` (`INBOX`); ikinci ve
    sonraki kutular `_2`, `_3` … ekiyle. `IMAP_PORT` geçersizse o kutu
    okunmaz: her okuma nedeniyle hata verir (son okuma durumunda ve sunucu
    kaydında), öbür kutular okunur; düzeltilince kaldığı yerden okunur. Kullanıcı adı ve şifreyle girer.
    Microsoft 365 ve Google Workspace şifreyle IMAP'e çoğu zaman izin
    vermez (Google'da uygulama şifresi gerekir, Microsoft 365'te OAuth);
    sağlayıcı BT'den öğrenilince gerekirse o sağlayıcının parçası
    (Microsoft Graph ya da Gmail API) eklenir
    ([YAPILACAKLAR.md](YAPILACAKLAR.md) › Şirketten öğrenilecekler).
  - **Klasör** (deneme parçası): `POSTA_KLASORU`'ndeki `.eml` dosyaları ad
    sırasıyla.
- **Okuma yeri** (`mailbox_state`): kutu başına en son okunan e-postanın
  sıra numarası (IMAP UID) ve kutunun numaralama dönemi (UIDVALIDITY).
  İlk okumada ya da dönem değişince son 7 günün e-postası okunur; bir
  okumada kutu başına en fazla 200 e-posta (kalanı bir sonrakinde).
  E-postalar tek tek, akış olarak indirilip çözülür; eklerin içeriği
  belleğe alınmaz, yalnızca adları saklanır (çok sayıda büyük ekli
  e-posta sunucunun belleğini bitirmez). Okunan yer her e-postadan sonra
  saklanır: okuma yarıda kalırsa sonraki okuma kaldığı yerden devam eder. Kutu
  okunamazsa hatası `mailbox_state.last_error`'a yazılır, panelde görünür;
  diğer kutular okunmaya devam eder.
- **Hatalı e-posta** (kod incelemesi 3.7): veritabanının e-postanın
  kendisi yüzünden reddettiği e-posta (veri ya da kısıt hatası) atlanır,
  kutu durmaz; sayısı ve ilk hatası `last_error`'a yazılır ("N e-posta
  alınamadı ve atlandı (veritabanı kabul etmedi): …"), sonraki okumada
  yeniden denenmez. Bağlantı gibi geçici hatada e-posta atlanmaz, okuma
  durur ve sonraki okuma aynı e-postadan devam eder. Metindeki NUL
  karakteri (veritabanı kabul etmez) alınmadan önce atılır.
- **Aynı anda iki okuma** (zamanlanmış okuma ve paneldeki "Şimdi oku"):
  aynı e-posta (Message-ID) ikinci kez eklenmez, hata da vermez
  (`logIncomingEmail`; tekil dizinde çakışan satır yazılmaz). İki okuma
  aynı kutuyu birlikte okusa da her e-posta bir kez alınır ve okuma yeri
  sona gelir.
- **Çözme** (`parseRawEmail`; `mailparser`): konu, gönderen, Kime ve Bilgi,
  düz metin (yalnızca HTML varsa HTML'den çevrilir), `In-Reply-To`,
  `References`, Message-ID, eklerin adları (metnin içindeki görseller,
  ör. imza logosu, ek sayılmaz). Ekler kaydedilmez; posta kutusunda kalır.
  Metin en fazla 100.000 karakter saklanır; uzunsa kesilir ve sonuna
  "[… e-postanın devamı çok uzun olduğu için alınmadı]" eklenir. Konu en
  fazla 500 karakter (dışarıdan gelen e-posta veritabanını ve paneli
  yormasın).
- **Eşleştirme** (`importIncomingEmail`), sırayla:
  1. `In-Reply-To` / `References` sitenin gönderdiği bir e-postanın
     Message-ID'sini gösteriyorsa onun türü, kaydı ve `parent_id`'si;
  2. gönderen, sitenin son 180 günde e-posta gönderdiği bir adresse ve
     konu ("Re:", "YNT:", "Fwd:", "İlt:" gibi ekler ve boşluklar atılınca,
     küçük harfle) o e-postanın konusuyla aynıysa onun türü ve kaydı;
  3. konuda, yoksa metinde geçen kayıt numarası (`SIP-`, `IAD-`, `TKL-`,
     `SRV-`; IS-KURALLARI › Kayıt numaraları) var olan bir kaydınsa o
     kaydın türü ve kaydı. Önce konudaki, sonra metindeki numaralar
     sırayla; en fazla 20 farklı numaraya bakılır, kayıtlar tek sorguda
     (kayıt türü başına) aranır. Böylece içinde binlerce numara geçen bir
     e-posta siteyi yavaşlatamaz.
  Hiçbiri değilse e-posta alınmaz. Gönderen sitenin kendi adreslerinden
  biriyse (varsayılan gönderici ve alıcı, panelde yazılı göndericiler)
  alınmaz: sitenin info@'ya giden bildirimleri de aynı kutuya düşer. Aynı
  Message-ID ikinci kez alınmaz (`email_log_incoming` benzersiz dizini).
- Test: `tests/db/eposta.test.ts` (adresler, yazışmalar, eşleştirme
  kuralları, klasörden okuma ve okuma yeri, IMAP ayarlarının okunması);
  `tests/unit/eposta.test.ts` (adres, e-posta ve konu kuralları, kayıt
  numarası bulma); `tests/db/posta-kutusu.test.ts` (hatalı e-posta,
  geçici hata, aynı anda iki okuma); `tests/e2e-db/eposta.spec.ts` (tarayıcıda: adresler,
  yanıt, **Şimdi oku** ile gelen yanıt, talebin yazışmaları, oturumsuz
  istek ve anahtarsız zamanlanmış okuma).

---

## 10. Panel

Veritabanı modunda panelin bütün ekranları veritabanından okur ve yazar
(KARARLAR K-99). Demo modunda aynı işlemler tarayıcıdaki veriye
yazılır. Kuralların yöneticinin gördüğü hali:
[IS-KURALLARI.md › 22](IS-KURALLARI.md#22-panelde-kayıt-düzenleme).

### Ortak akış

- **Okuma:** Panelin her sayfası verisini kendi sunucu bileşeninde okur
  (`app/yonetim/(panel)/siparisler/page.tsx` vb.); sayfa her açılışta ve
  her kayıttan sonra (`router.refresh`) yeniden okunur. Önce geçerli
  yönetici oturumu denetlenir.
- **Yazma:** `POST /api/yonetim/<alan>/<işlem>`. Yalnızca geçerli panel
  oturumu olan yönetici yazar (yoksa 401); başka siteden gelen istek
  reddedilir (403). Her işlem tek işlemdir (transaction). Ortak kurallar:
  `src/panel.ts`; ortak uç akışı: `apps/zenweld-web/src/lib/server/admin.ts`
  (`runPanelAction`; dosya, video ve e-posta uçları da aynı kapıyı
  kullanır: `panelWriter`); tarayıcı: `apps/zenweld-web/src/lib/admin-panel.ts`.
  Uçlar istek gövdesini tek yardımcıyla okur (`readJsonObject`,
  `lib/server/session-cookie.ts`): nesne olmayan gövde boş istek sayılır.
  Reddedilen istek `{ ok: false, error }` döner; hata bir alana aitse
  `field` da gelir (`slug`, `images`, `options`, `filters`, `scope`,
  `audience`; `ErrorField`, `packages/data` › `types.ts`). Panel hatayı o
  alanın sekmesinde gösterir; sekme hata metninden tahmin edilmez.
  Ürün kaydı ile stok dosyası aynı anda çalışınca veritabanı birini
  kilitlenme (deadlock) yüzünden durdurabilir; bu iki işlem o durumda bir
  kez yeniden denenir (`retryOnDeadlock`; dışarıya etkisi olmayan, e-posta
  göndermeyen işlemler; kod incelemesi 3.10). Bayi kaydında bağlanan
  mağaza paylaşımlı kilitle okunur: mağaza aynı anda silinirse "mağaza
  bulunamadı" denir.
- **Aynı kaydı iki kişi düzenlerse:** İstek, ekranın gördüğü `updated_at`'i
  taşır. Kayıt satırı kilitlenir (FOR UPDATE); `updated_at` değişmişse
  kaydedilmez, 409 "Bu kayıt siz açtıktan sonra değişti; sayfayı
  yenileyin." Aynı anda gelen ikinci istek birincinin bitmesini bekler ve
  reddedilir. Başarılı yazma yeni `updated_at`'i döndürür; ekran sayfa
  yenilenmeden aynı kaydı yeniden kaydederse onu gönderir (yöneticinin
  kendi kaydı reddedilmez).
- **İşlem kaydı (`audit_log`):** Her değişiklik aynı işlemde yazılır
  (`writeAudit`, `src/audit.ts`): yönetici kimliği, adı ve IP adresi, işlem,
  tablo, kayıt kimliği, okunur ad (sipariş no, iade no, kupon kodu) ve
  `changes`. Güncellemede yalnızca değişen alanlar (`{ alan: [eski, yeni] }`;
  `changedFields`), oluşturmada kaydın ilk hali, silmede son hali.
  Değişiklik yoksa hiçbir şey yazılmaz. Panel girişi ve çıkışı da yazılır
  (`login`/`logout`, `users`, okunur ad yöneticinin e-postası); başarısız
  panel girişi de (`login_failed`; ayrıntı: [7](#7-üyelik) › Panel girişi). Sistemin
  yaptığı iptal (süresi dolan havale) yazılmaz.
- **Sıra okları** `position`'ı 1, 2, 3… yapar; `updated_at` değişmez (sıra
  kaydın içeriği sayılmaz). Değişen her satır işlem kaydına yazılır.
- **Site önbelleği:** Başarılı işlemden sonra `refreshSite` ilgili etiketle
  çağrılır (her alanda aşağıda).
- **Görsel:** Tarayıcıda tutulan dosya (`data:` adresi) içeren kayıt
  reddedilir. Dosya deposu ayarlıysa panel görseli önce depoya yükler,
  kayda `/dosya/gorsel/…` adresi gelir (K-108); değilse adres girilir
  (K-101).

### Satış

1. alan; `src/admin-sales.ts`.

- **Okuma:**
  - `readOrdersPage`: sipariş listesi; adresteki süzgeçle (durum, arama,
    sayfa) yalnızca bir sayfa (50) okunur, ayrıca toplam ve durum sayıları
    (`count`, `GROUP BY status`). Önce süresi dolan havaleler iptal edilir
    (bir işlem içinde).
  - `readOrdersPanel`: sipariş detayı (o sipariş, SAP aktarım durumu
    `sap_order_exports`, mağaza ayarları); önce süresi dolan havaleler
    iptal edilir.
  - `readReturnsPage`: iade taleplerinin bir sayfası, toplam ve yeni talep
    sayısı.
  - Ortak parçalar `src/panel-lists.ts`: `searchLike` aramayı
    `translate(lower(alan), 'ı' + U+0307, 'i') LIKE '%…%'` ile yapar
    (I / İ / ı / i aynı harf; veritabanının yerel ayarına bağlı değil;
    IS-KURALLARI › 24), `countRows` sayar. Sayfa hesabı
    `@zenweld/utils` › `paging.ts` (demo moduyla ortak). `readOrders` ve
    `readReturnRequests` sayfa için `limit`/`offset` alır; ürün, geçmiş ve
    gönderi satırları yalnızca o sayfanın kayıtları için okunur.
  - `readCouponsPanel`: kuponlar ve kullanımları; düzenlemede yalnızca o
    kupon, kullanıldığı siparişler ve üyeler (`readPanelMembers`: yönetici
    hariç, şifre özeti boş). Kupon formunun ürün ve kategorileri sitenin
    önbellekteki katalogundan.
- **Yazma:** `POST /api/yonetim/satis/<işlem>`
  (`apps/zenweld-web/src/app/api/yonetim/satis/[islem]/route.ts`):
  `odeme-alindi`, `kargo`, `teslim`, `iptal`, `siparis-notu`,
  `sap-yeniden` (başarısız SAP aktarımını yeniden sıraya alır),
  `iade-talebi`, `kupon` (oluşturma ve düzenleme), `kupon-durum`,
  `kupon-sil`.
- **Siparişte yazılanlar:** Durum değişince `order_status_history`'ye yeni
  satır, `changed_by` = yönetici. Ödeme alındı: `paid_at` ve SAP aktarım
  sırası (`sap_order_exports`); süresi dolmuşsa onaylanmaz, "Ödeme süresi
  doldu" notuyla iptal edilir. Kargo: `shipments` (giden gönderi; firma
  `carriers`'tan adla bulunur, listeden çıkarılmış kayıtlı firma korunur;
  takip no düzeltilince `shipped_at` değişmez). Teslim:
  `shipments.delivered_at`. İptal: kupon kullanımı geri verilir
  (`coupon_redemptions.released_at`).
- **Kupon:** Biçim ve kurallar demo moduyla aynı (`packages/data` ›
  `normalizeCouponDraft`, `validateCoupon`); `coupon_targets` ve
  `coupon_customers` baştan yazılır; seçilen ürün ve kategoriler var
  olmalı; kod tekrarı denetlenir (kupon kayıtları aynı anda iki aynı kodu
  yazmasın diye sırayla yapılır). Kullanılmış kupon silinmez.
- Tarayıcı tarafı: `apps/zenweld-web/src/lib/admin-sales.ts`
  (`useSalesActions`).
- Test: `tests/db/panel-satis.test.ts` (ödeme, kargo, takip no düzeltme,
  teslim, geçmişte yönetici, işlem kaydı; süresi dolan havale, iptal ve
  kupon hakkı, iç not; okurken iptal; iade talebi; kupon oluşturma, biçim,
  kod tekrarı, olmayan ürün, hatalı alan, düzenleme, aktif/pasif, silme,
  kullanılmış kupon; aynı anda iki yönetici); `tests/e2e-db/panel-satis.spec.ts`
  (tarayıcıda: oturumsuz ve başka siteden istek, kargoya verme ve teslim,
  "kayıt değişti" uyarısı, iade talebi, kupon oluşturma, kod tekrarı,
  pasife alma, silme, giriş ve çıkış kaydı).

### Talepler

2. alan; KARARLAR K-100; `src/admin-requests.ts`.

- **Okuma (sayfalı, 50; `panel-lists.ts`):** `readQuotesPage` (durum),
  `readServicePage` (atanmamış ve 24 saattir yanıtsız talep sayısıyla,
  K-143; ekran servis noktalarını `readServicePoints` ve sayfadaki
  makinelerin garanti kayıtlarını `readRequestWarranties` ile okur), `readWarrantiesPage` (arama,
  geçerli / süresi dolan / uzatılmış — Türkiye günüyle, son değişiklik anı,
  toplam ve geçerli sayısı, yalnızca sayfadaki kayıtların üye olan
  e-postaları; yöneticiler sayılmaz), `readReviewsPage` (arama, onay
  bekleyenler; onay bekleyen ve ana sayfa sayıları). CSV için süzgece uyan
  kayıtların tamamı: `readQuotesForExport`, `readWarrantiesForExport`.
  `readDealerApplicationsPage` (toplam ve yeni başvuru sayısı),
  `readMessagesPage` (tür; toplam ve yeni mesaj sayısı bütün mesajlardan).
  Ürün ve kategori adları sitenin önbellekteki
  katalogundan.
- **CSV:** `GET /api/yonetim/csv/teklifler?durum=…`,
  `GET /api/yonetim/csv/garantiler?ara=…&durum=…` ve
  `GET /api/yonetim/csv/uyeler?ara=…&rol=…&durum=…`
  (`apps/zenweld-web/src/app/api/yonetim/csv/[liste]/route.ts`): yönetici
  oturumu yoksa 401. Satırları JSON olarak verir, dosyayı tarayıcı
  oluşturur; sütunlar demo moduyla ortaktır (`lib/admin-csv.ts`).
- **Yazma:** `POST /api/yonetim/talepler/<işlem>`
  (`apps/zenweld-web/src/app/api/yonetim/talepler/[islem]/route.ts`):
  `teklif` (durum, atanan temsilci ya da iç not; istekte olmayan alan
  değişmez), `teklif-sil` (satırlarıyla), `servis`
  (`adminServiceRequestAct`; `{action: "assign", point}` herhangi bir
  servis noktasına atama, `{action: "status", status, note}` durum
  değişikliği ya da yalnızca `{adminNote}`; değişiklik kaydına "Yönetici ·
  <ad>"; olmayan nokta, aynı durum, servissiz talepte servisin işi olan
  durum 400; kapanmış talebi, makinenin başka açık talebi varken atama
  ya da açık duruma alma 409 (K-159; yeni talep açılışıyla aynı seri
  numarası kilidi); atanan noktaya "yeni talebiniz var" e-postası — K-134,
  K-143),
  `garanti` (bitiş tarihi
  ya da uzatılmış garanti; +12 ay kayıttaki güncel tarihten), `garanti-sil`,
  `yorum-onay` (kaldırılan yorumun `featured`'ı da kalkar), `yorum-anasayfa`,
  `yorum-sil`, `basvuru`, `mesaj`.
- **Ana sayfa yorum sınırı:** İşaretleme sırayla yapılır (kilit); onaylı,
  `featured` ve ürünü yayında yorumlar sayılır, 10'a ulaşınca reddedilir.
- **Site önbelleği:** Yorum işlemleri başarılı olunca `refreshSite(["yorumlar"])`
  çağrılır; ürün sayfası ve ana sayfa şeridi hemen yenilenir. Teklif,
  garanti ve servis kayıtları sitede önbelleksiz okunduğu için yenileme
  gerekmez.
- **Silinmeyen kayıtlar:** `dealer_applications` ve `support_messages` için
  silme işlemi yoktur (K-100).
- **İşlem kaydı:** Yorum silinirken fotoğraf ve videolar `changes`'e
  yazılmaz, yalnızca sayıları ("2 dosya").
- Test: `tests/db/panel-talepler.test.ts` (teklifin alan alan kaydı ve
  kendi kaydının ardından yeni anla ikinci kayıt, silme; servis; garanti
  tarihi, geçersiz tarih, +12 ay, silme; yorum onayı, onaysız yorumun
  ana sayfaya alınmaması, ana sayfa sınırı, silme; başvuru ve mesaj
  durumu); `tests/e2e-db/panel-talepler.spec.ts`
  (tarayıcıda: menüdeki ekranlar, teklif durumu ve hemen ardından not,
  onaylanan yorumun ürün sayfasında hemen görünmesi, sitedeki bayilik
  başvurusu ve ürün sorusunun panelde görünmesi, oturumsuz istek).

### Katalog

3. alan; KARARLAR K-101; `src/admin-catalog.ts`.

- **Okuma:** `readCatalogPanel` katalogu önbelleksiz okur (panel her zaman
  güncel kaydı görür): gruplar, kategoriler ve seçenek tanımları son
  değişiklik anıyla, ürünler. Seçenek Tanımları, Kategoriler (liste,
  kategori ve grup formları) ve Ürünler (liste, ürün formu) sayfaları bunu
  kendi sunucu bileşeninde okur; Ürünler listesi Zenweld depo stoğunu da
  (`readWarehouseStock`) okur.
- **Yazma:** `POST /api/yonetim/katalog/<işlem>`
  (`apps/zenweld-web/src/app/api/yonetim/katalog/[islem]/route.ts`):
  `secenek` (oluşturma ve düzenleme), `secenek-sil`, `kategori` (oluşturma
  ve düzenleme), `kategori-sil`, `kategori-sira`, `grup` (oluşturma ve
  düzenleme), `grup-sil`, `grup-sira`, `urun` (oluşturma ve düzenleme),
  `urun-yayin`, `urun-sil`. Başarılı her işlemden sonra
  `refreshSite(["katalog"])`; ürün işlemlerinde `stok` ve `yorumlar` da
  (kaldırılan kombinasyonun stok satırları silinir; ana sayfa yorum şeridi
  yalnızca yayındaki ürünlerin yorumlarını gösterir).
- **Kurallar demo moduyla aynı** (`packages/data` › `catalog-rules.ts`,
  `filters.ts`): tanım adı tekil, değer adları tanımda tekil; üründe
  kullanılan değer (`product_variant_values`) kaldırılamaz, tanım
  (`product_options`) silinemez. Kategori linki sitede, grup linki
  bölümünde tekil; ürünü olan kategori ve kategorisi olan grup silinemez.
  Tekillik denetimi gerektiren kayıtlar (tanım, kategori, grup) sırayla
  yapılır (`pg_advisory_xact_lock`). Ad ya da değerler yer değiştirirken
  tekil indekse takılmamak için önce geçici adlar yazılır.
- **Link değişince:** Kayıtlar kimlikle bağlı olduğu için yalnızca
  `redirects`'e eski adres yazılır; kategori grubu değişince de. Grubun
  linki değişince gruptaki her kategorinin eski adresi de yazılır. Yeni
  adres başka bir kaydın eski adresiyse o satır silinir. Silinen kategori
  ve grubun satırları da silinir.
- **Filtreler:** Kayıtlı halle yeni hal karşılaştırılır; yalnızca
  kaldırılan filtre ve değerler silinir (`product_filter_values` bağlantı
  kuralıyla ürünlerden de kalkar), diğerleri güncellenir. Değeri kalkan
  ürünlerin `updated_at`'i değişir. Eşleme tablosundan gelen ürünler
  kilitlenir ve her birinin `updated_at`'i denetlenir; değişen ürünün
  değerleri yazılır, işlem kaydına ayrı satır düşer. Değerlerin sırası
  karşılaştırmada önemsizdir.
- **Seçenek tanımı silinince** onu listeleyen kategorilerin `updated_at`'i
  değişir (açık kategori formu silinen tanımı geri yazamaz).
- **Ürün kaydı:** Kurallar `packages/data` › `catalog-rules.ts`
  (`productCodeError`, `optionsError`, `tidyOptions`) ve `discount.ts`
  (`validateDiscount`). Ürün kayıtları sırayla yapılır (kilit): kod
  (`sku_codes`) ve link tekilliği önce denetlenir. Düzenlemede ürünün
  kombinasyonları ve seçenekleri silinip yeniden yazılır; böylece ürün ve
  kombinasyon kodları yer değiştirebilir (tetikleyici kod havuzunu
  günceller). Kombinasyonun silinmesi onun eski ayrı ürün linklerini de
  sildiği için kalan kombinasyonlarınki kayıtlı halden geri yazılır. Link
  değişince `/urun/<eski>` yeni adrese yönlenir. Filtre değerleri ürünün
  (yeni) kategorisinin filtrelerine göre baştan yazılır. Kaldırılan
  kombinasyonların (seçenek listesi değiştiyse hepsinin) `dealer_stock`,
  `retailer_stock` ve `sku_aliases` satırları silinir; `variant_id` boş
  olanlar kalır. Yeni ürün kategorisinin sonuna eklenir (Sıra boşsa).
  Değişiklik yoksa hiçbir şey yazılmaz.
- **Ürün silme:** Bağlı satırlar tablo kurallarıyla temizlenir
  (`ON DELETE CASCADE` / `SET NULL`, yönlendirme tetikleyicisi). İşlem
  kaydına ürünün son hali yazılır.
- Tarayıcı tarafı: `apps/zenweld-web/src/lib/admin-catalog.ts`
  (`useCatalogActions`).
- Test: `tests/db/panel-katalog.test.ts` (tanım oluşturma, ad tekrarı,
  kullanılan değer, adların yer değiştirmesi, eski ekran; kullanılan tanımın
  silinmemesi, silinen tanımın kategorilerden kalkması; yeni kategori, link
  tekrarı, yüklenmiş görsel, olmayan grup ve tanım; link ve grup
  değişince yönlendirme, kaldırılan filtre değeri, eşleme tablosu ve eski
  ürün; değişmeyen ürünün kayıt anının korunması; silme engelleri, sıra;
  grup linki değişince kategorilerin yönlendirmesi, bölümün değişmemesi,
  grup silme ve sıra; yeni ürün, kod ve link tekrarı, yüklenmiş görsel,
  olmayan kategori, hatalı kampanya ve fiyat; link değişince yönlendirme,
  ürün ve kombinasyon kodlarının yer değiştirmesi, kaldırılan kombinasyonun
  stoğu, eski ekran, değişmeyen kayıt; seçenek listesi ve kategori
  değişince stok ve filtre değerleri; yayından kaldırma, silme ve bağlı
  kayıtlar); `tests/e2e-db/panel-katalog.spec.ts` (tarayıcıda: seçenek
  tanımı ekleme, hemen ardından düzenleme ve silme; kategori linki
  değişince sitede eski adresin yönlenmesi ve yeni adın görünmesi, görsel
  yükleme; grup ekleme ve silme, silme engeli, kategori silme; ürün
  oluşturma, hemen ardından fiyat ve link değişikliği, sitede yeni fiyat ve
  eski linkin yönlenmesi, yayından kaldırma, silme; oturumsuz istek).

### Bayi ağı

4. alan; KARARLAR K-103; `src/admin-network.ts`.

- **Okuma:** `readDealersPanel` (bayiler son değişiklik anıyla, mağaza
  seçimi için satıcılar), `readRetailersPanel` (satıcılar son değişiklik
  anıyla, bayiler, ayarlar ve "N ürün sayfasında" sayısı için yalnızca
  sitede görünebilecek stok satırları: adedi olan ve linkli; bayide yalnızca
  online mağazası olanlar), `readSalesRepsPanel` (pasifler dahil, sırasıyla).
- **Yazma:** `POST /api/yonetim/bayi-agi/<işlem>`
  (`apps/zenweld-web/src/app/api/yonetim/bayi-agi/[islem]/route.ts`):
  `bayi`, `bayi-sil`, `satici`, `satici-sil`, `temsilci`, `temsilci-durum`,
  `temsilci-sira`, `temsilci-sil`. Bayi ve satıcı işlemlerinden sonra
  `refreshSite(["bayiler", "stok"])`, temsilci işlemlerinden sonra
  `refreshSite(["icerik"])`.
- **Kurallar demo moduyla aynı** (`packages/data` › `network-rules.ts`):
  bayi adı, şehri ve türü zorunlu; satıcı adı ve site adresi zorunlu;
  temsilcide telefon en az 10 rakam, e-posta geçerli. Bayi kayıtları sırayla
  yapılır (kilit); `dealers.retailer_id` tekilliği önce denetlenir.
- **Silme:** Bayi ya da satıcı silinince stok satırları tablo kuralıyla,
  `stock_imports` (kaynağın geçmişi) ve `sku_aliases` (kaynağın kod
  eşleştirmeleri) sunucuda silinir. Satıcı silinince bağlı bayinin
  `retailer_id`'si boşalır ve `updated_at`'i değişir. Silinen bayinin
  `dealer_applications.dealer_id`'si ve `service_requests.service_dealer_id`'si
  tablo kuralıyla boşalır. İşlem kaydına
  kaydın son hali ve silinen stok satırı sayısı yazılır.
- **Temsilci:** Yeni temsilci listenin sonuna eklenir.
- Tarayıcı tarafı: `apps/zenweld-web/src/lib/admin-network.ts`
  (`useNetworkActions`).
- Test: `tests/db/panel-bayi-agi.test.ts` (bayi kuralları, mağaza
  tekilliği, olmayan mağaza, eski ekran, değişmeyen kayıt; bayi silinince
  stok, geçmiş, eşleştirme ve başvuru bağlantısı; satıcı ekleme ve
  düzenleme, ekranın okuduğu stok satırları ve ayar; satıcı silinince
  bağlı bayi; temsilci kuralları, yüklenmiş fotoğraf, sitede göster/gizle,
  sıra, silme); `tests/e2e-db/panel-bayi-agi.spec.ts` (tarayıcıda: bayi
  ekleme, Bayi Bul'da hemen görünmesi, ad değişikliği, silme; satıcı ekleme
  ve silme; temsilci fotoğrafı, sitede görünme ve gizlenme, silme;
  oturumsuz istek).

### Teknik Servis

`src/admin-service.ts`; uç `/api/yonetim/teknik-servis/<işlem>` (`hesap`,
`hesap-sil`, `teknisyen`, `teknisyen-sil`; fiyat listeleri için `islem`,
`islem-sil`, `kurulum`, `km`; yedek parça ve şemalar için `parca-yukle`,
`sema`, `sema-sil`, `sema-yukle`); KARARLAR K-131. Seri
numaraları için panel işlemi yoktur: kayıtları yalnızca SAP okuması yazar,
bu modda panelde ekranı yoktur ([SAP seri numarası okuma](#sap-seri-numarası-okuma);
K-132).

**Servis Hesapları**

- Servis Hesapları ekranı (`readServiceAccountsPanel`) hesapları şifre
  özeti olmadan, teknisyenleri ve servis seçimi için bayileri okur. Bayiler
  ekranı da (silme onayında söylemek için) hesapları özetsiz alır.
- Kurallar `packages/data/src/service-accounts.ts`'tedir ve sunucuda
  yeniden denetlenir: kullanıcı adının biçimi ve tekilliği, yetkili servis
  seçimi, e-posta, yeni hesapta şifre; teknisyen adının serviste tekilliği.
  Aynı anda gelen iki kayıt tekil kurala takılmasın diye kayıtlar sırayla
  yapılır (veritabanı kilidi).
- Şifreyi `packages/auth` özetler (`serviceAccountPassword`; uç bu parçayı
  `adminSaveServiceAccount`'a verir): `packages/db`, `packages/auth`'a bağlı
  değildir. Şifre değişince hesabın oturumları silinir, yanlış şifre
  sayaçları ve kilit her adreste silinir (kullanıcı adı değiştiyse eski ve
  yeni adın sayaçları).
- İşlem kaydı: `service_accounts` ve `service_technicians`; şifre ve özeti
  yazılmaz (şifre değişikliği "değiştirildi" olarak görünür).
- Sitenin önbelleği yenilenmez (bu kayıtlar sitede gösterilmez).
- Tarayıcı tarafı: `apps/zenweld-web/src/lib/admin-service.ts`
  (`useServiceAdminActions`).
- Test: `tests/db/teknik-servis.test.ts`, `tests/e2e-db/teknik-servis.spec.ts`.

**Fiyat Listeleri** (4. aşama; K-146, K-150; `src/admin-prices.ts`)

- Ekran `readServicePricesPanel` ile işlemleri, kurulum fiyatlarını ve km
  ücretini son değişiklik anlarıyla okur.
- `islem` (`adminSaveServiceOperation`; ekle ya da `{id, updatedAt}` ile
  düzenle), `islem-sil`, `kurulum` (`adminSaveInstallationPrice`;
  `{productId, customerPrice, servicePay}`; kayıtlıysa `updatedAt`), `km`
  (`adminSaveKmPrice`; `{price}`). Kurallar `packages/data` ›
  `service-prices.ts`; ekran açıldıktan sonra değişmiş kayıt 409; işlem
  kaydına `service_operations`, `installation_prices`, `service_rates`
  olarak yazılır. Aynı işlem adı tabloda da iki kez olamaz (Türkçe
  büyük/küçük harf duyarsız).
- Test: `tests/db/fiyat-listeleri.test.ts`, `tests/e2e-db/fiyat-listeleri.spec.ts`.

**Servis talepleri** (3. aşama; K-134, K-143; `src/service-flow.ts`,
`src/forms.ts`)

- Servis noktaları (`readServicePoints`): yayındaki yetkili servisler ve
  ilk aktif merkez servis hesabının adresi ve konumu.
- Teknik servis panelinin talepleri (`readServicePanel`): yetkili servise
  kendisine atanmış talepler, merkez servise bütün talepler; müşterinin
  iletişim bilgileri yalnızca talebi üstlenen servise, iç not hiçbir
  servise gönderilmez (`serviceView`). Makinelerin garanti kayıtları da
  okunur (garanti durumu, **Faturayı aç**); garanti sahibinin adı,
  e-postası, telefonu, adresi ve satıcı VKN'si boşaltılarak gönderilir
  (`serviceWarrantyView`).
- `POST /api/teknik-servis/talep/islem` (`serviceRequestAct`): `{id,
  action: accept | reject | status | cancel | transfer, status?, note?}`.
  Servis oturumu (401), aynı site (403); bu iki denetim talep uçlarında ve
  Fatura Kontrol kararında ortak (`lib/server/service-session.ts` ›
  `serviceWriter`; yanıtlar diğer uçlarla aynı). Talep kilitlenir; servis yalnızca
  kendisine atanmış talepte işlem yapar (400). Reddedilen talep sıradaki
  noktaya, devredilen talep merkeze atanır; talep, değişiklik kaydı ve
  işlem kaydı ("<nokta> · <yetkili kişi>", adres) yazılır; yeni atanan
  noktanın aktif hesaplarına "yeni talebiniz var" e-postası gider.
- `POST /api/teknik-servis/talep/yeni` (`createServiceWalkIn`): servisin
  elden gelen makine için açtığı kayıt; servis talebi formunun kuralları,
  `origin` `service`, durum `accepted`. Makinenin açık talebi varsa 409
  (K-159; aynı kilitle).
- **Maliyet listesi** (K-140, K-147; `src/spare-parts.ts`):
  `POST /api/teknik-servis/talep/parca` (`addServicePart`; `{id, partId,
  quantity, reason, note}`) ve `POST /api/teknik-servis/talep/parca-sil`
  (`removeServicePart`; `{id, lineId}`). Talep kilitlenir; yalnızca
  talebi üstlenen servis, bitmemiş talepte (400). Parça talepteki modelde
  kullanılmalı, değişim nedeni sabit listeden (400). Parçanın kodu, adı
  ve o anki fiyatı satıra kopyalanır; işlem kaydına
  `service_request_parts` olarak yazılır. Servis panelinin verisi
  (`readServicePanel`) taleplerdeki modellerin parçalarını ve şemalarını
  da okur.
- **İş kaydı ve ücretler** (5.1; K-153; `src/service-work.ts`):
  `POST /api/teknik-servis/talep/is-kaydi` (`saveServiceWork`; `{id,
  technician, finding, laborMinutes?, coverage?}`; iş kaydının tamamı gelir,
  kayıttakinin yerine yazılır), `POST /api/teknik-servis/talep/ucret`
  (`addServiceCharge`; `{id, kind: operation | installation | travel,
  operationId?, quantity?, km?}`) ve `POST /api/teknik-servis/talep/ucret-sil`
  (`removeServiceCharge`; `{id, lineId}`). Talep kilitlenir; yalnızca
  talebi üstlenen servis, bitmemiş talepte (400). Teknisyen oturumdaki
  noktanın listesinden; "Garantili" makinenin garanti durumu (garanti
  kaydı, Türkiye günü) ve parçaların nedenleriyle denetlenir. Ücretin
  birim tutarları o anki fiyat listesinden (`readServicePrices`)
  kopyalanır; yolda km gidiş-dönüş. Değişen alanlar işlem kaydına
  `service_requests`, satırlar `service_request_charges` olarak yazılır.
  Servis paneli verisi (`readServicePanel`) fiyat listelerini de okur.
  Garantili işte kapsam dışı nedenle parça eklenmez (`addServicePart`,
  400).
- **Ücret onayı** (5.2; K-153, K-154; `src/service-approval.ts`):
  `POST /api/teknik-servis/talep/onaya-gonder` (`sendServiceApproval`;
  `{id}`), `POST /api/teknik-servis/talep/musteri-karari`
  (`decideServiceApprovalForCustomer`; `{id, approvalId, decision, channel:
  phone | in-person}`) ve `POST /api/teknik-servis/talep/onarmadan-kapat`
  (`closeServiceUnrepaired`; `{id}`). Liste onaya gidince müşteriye
  "Servis ücreti onayınızı bekliyor", servis `islem` ile ya da yönetici
  panelden talebi tamamlayınca "Servis talebiniz tamamlandı" e-postası
  gider (`lib/server/service-mail.ts`; yanıttan sonra; "servis" türünün
  göndericisi, boşsa info@zenweld.com; K-155; `email_log`'a yazılır).
  Müşteri:
  `POST /api/formlar/servis-onay` (`decideServiceApprovalAsCustomer`;
  `{code, approvalId, decision, last4?}`): üye kendi talebinde (oturum),
  diğerinde talep no ve telefonun son 4 hanesi; eşleşmezse 404 ve durum
  sorgusunun yanlış deneme sayaçları (adres ve talep numarası) artar (15
  dakikada 10, 429). Talep
  kilitlenir; liste `service_request_approvals`'a, durum ve olay talebe,
  işlem kaydına `service_request_approvals` (müşteride kişi "Müşteri")
  yazılır. Müşteriye son liste yalnızca müşteri tutarlarıyla döner
  (hakediş yok). `serviceRequestAct` garanti dışı işi onaysız ya da
  onaydan sonra liste değiştiyse tamamlamaz (400).
- **Yedek Parça ve Şemalar** ekranı (`readSparePartsPanel`;
  `src/admin-schematics.ts`): bütün parçalar, modelleri ve şemalar
  (şemalar son değişiklik anlarıyla). Sembolik örnek `db:seed` ile
  yüklenir, `db:yukle` ile yüklenmez.
- **Patlak şema** (K-151; `src/admin-schematics.ts`): `POST
  /api/yonetim/teknik-servis/sema` (`adminSaveSchematic`; `{productId,
  title, imageUrl?, parts: [{number, partId, x?, y?}]}`, düzenlemede `id`
  ve `updatedAt`; numaraların tamamı gelir, kayıttakilerin yerine yazılır;
  model değişmez) ve `POST /api/yonetim/teknik-servis/sema-sil` (`{id,
  updatedAt}`; numaralarıyla silinir). Görsel önce panelin dosya
  yükleme ucuyla depoya yazılır (`/api/yonetim/dosya?tur=gorsel`);
  şemaya yalnızca `/dosya/gorsel/…` ya da `/images/sema/…` adresi
  yazılır (data: adresi ve dış adres 400). Kurallar `packages/data` ›
  `schematics.ts` (`schematicDraftError`): ad bir modelde tekrar edemez,
  numara 1–999 ve tekrar etmez, parçası modelin parça listesinde, yer
  0–100. Ekran açıldıktan sonra değişmiş şema 409. İşlem kaydına
  `schematics` olarak eklenen, silinen, parçası ya da yeri değişen
  numaralar yazılır. Değiştirilen eski görsel depoda kalır.
- **Şema numaralarını Excel'le yükleme** (`adminImportSchematicNumbers`;
  `POST /api/yonetim/teknik-servis/sema-yukle`, `{rows: [{productId,
  title, number, partId}]}`): dosyayı tarayıcı okur
  (`readSchematicTable`); sunucu satırları yeniden denetler
  (`schematicRowsError`; hata varsa 400, hiçbir satır yazılmaz). Modelde
  o adla şema yoksa görselsiz açılır; numara varsa parçası değişir
  (yeri korunur), yoksa yeri boş eklenir; dosyada olmayan şema ve numara
  silinmez. İşlem kaydına `schematics` / "Excel yüklemesi" ve sayılar.
  Şema işlemleri sırayla yapılır (veritabanı kilidi).
- **Excel'le yükleme** (`adminImportSpareParts`; `POST
  /api/yonetim/teknik-servis/parca-yukle`, `{rows: [{code, name, price,
  productIds}]}`): dosyayı tarayıcı okur (`lib/stock-file.ts`, kural
  `packages/data` › `spare-parts-import.ts`); sunucu satırları yeniden
  denetler (`importRowsError`; hata varsa 400, hiçbir satır yazılmaz).
  Yüklemeler sırayla yapılır (veritabanı kilidi). Parça koduyla
  (büyük/küçük harf duyarsız) eşleşen güncellenir ve modelleri
  yenilenir, yenisi eklenir; dosyada olmayan silinmez. İşlem kaydına
  `spare_parts` / "Excel yüklemesi" ve sayılar yazılır.
- Test: `tests/db/servis-akisi.test.ts`, `tests/db/formlar.test.ts`,
  `tests/db/yedek-parca.test.ts`, `tests/db/is-kaydi.test.ts`,
  `tests/db/ucret-onayi.test.ts`, `tests/e2e-db/servis-talebi.spec.ts`,
  `tests/e2e-db/yedek-parca.spec.ts`, `tests/e2e-db/is-kaydi.spec.ts`,
  `tests/e2e-db/ucret-onayi.spec.ts`.

**Fatura Kontrol** (adım 2.3; K-133, K-142; `src/invoice-check.ts`)

- Ekran (`readInvoiceChecks`) faturayla yapılmış garanti kayıtlarını (son
  değişiklik anlarıyla), makinelerinin satış kayıtlarını (`machine_serials`)
  ve açık servis talebi olan seri numaralarını (K-143: bunlar listede önce)
  okur; uyarılar ve sıra tarayıcıda ortak kuralla hesaplanır
  (`packages/data/src/invoice-check.ts`).
- Karar (`decideInvoiceCheck`): kayıt kilitlenir, ekran açıldıktan sonra
  değiştiyse 409; geçersiz karar 400; ret ve yeni fatura isteminde not
  zorunlu (400); faturasız kayıtta karar yok (400). `check_status`,
  `check_note`, `checked_at`, `checked_by` yazılır, işlem kaydına
  (`warranties`) düşer; aynı karar aynı notla yazılmaz.
- Yönetici: `POST /api/yonetim/talepler/fatura-karar` (`adminDecideInvoice`;
  karar sahibi "Yönetici · <ad>").
- Merkez servis: `POST /api/teknik-servis/fatura-kontrol`
  (`apps/zenweld-web/src/app/api/teknik-servis/fatura-kontrol/route.ts`):
  servis oturumu (401), merkez servis hesabı (yetkili servis 403), aynı
  siteden (403). Karar sahibi ve işlem kaydında kişi "Merkez servis ·
  <yetkili kişi>". Teknik servis panelindeki sayfa veriyi yalnızca merkez
  servis oturumuna gönderir.
- Fatura ekranda çerçevede açılır: fatura ucu yalnızca sitenin kendi
  sayfasında çerçeveye girer ([Güvenlik başlıkları](#3-barındırma-zamanlanmış-işler-ve-güvenlik-başlıkları)).
- Test: `tests/db/fatura-kontrol.test.ts`, `tests/e2e-db/fatura-kontrol.spec.ts`.

### Stok Matrisi

4. alan; KARARLAR K-103; `src/admin-stock.ts`. Stok dosyasının biçimi ve
eşleşme kuralları: [STOK.md](STOK.md).

- **Okuma:** `readStockPanel(db, görünüm)` — sayfanın sunucu bileşeni
  adresten görünümü seçer (`?kaynak=dealer:<id>`, `?sekme=urun`, liste).
  Her görünümde bayiler, satıcılar, ayarlar (stok ayarının `updated_at`'iyle),
  ürünler ve seçenek tanımları; ayrıca:
  - liste: kaynak başına `count(*)`, adedi 0'dan büyük satır sayısı ve
    `max(updated_at)` (satırların kendisi gönderilmez);
  - kaynak sayfası: o kaynağın satırları, son 30 `stock_imports` kaydı
    (geri alma kopyası `previous` gönderilmez, yalnızca var olduğu) ve
    `sku_aliases`'ı;
  - Ürün Bazında: aktif bayilerin ve bir bayiye bağlı olmayan aktif
    satıcıların adedi 0'dan büyük satırları.
- **Yazma:** `POST /api/yonetim/stok/<işlem>`
  (`apps/zenweld-web/src/app/api/yonetim/stok/[islem]/route.ts`): `satir`
  (elle düzeltme ya da satır ekleme), `satir-sil`, `ayar`, `dosya` (dosya
  uygulama), `geri-al` (son yüklemeyi geri alma), `eslestir` (kod
  eşleştirme). İşlem kaydında `entity_type` = `dealer_stock` /
  `retailer_stock`, `entity_id` = `<kaynak>/<ürün>|<seçenek>`; ayarda
  `settings` / `stock`; dosya ve geri almada `stock_imports` / kayıt no;
  eşleştirmede `sku_aliases` / `<kaynak>/<kod>`. Başarılı işlemden sonra
  `refreshSite(["stok"])`; ayarda `refreshSite(["katalog", "stok"])`.
- **Elle düzeltme:** Demo ile aynı (`packages/store` › `setStockLevel`,
  `deleteStockLevel`): adet tam sayı ve 0 ya da artı, fiyat 0 ya da artı
  (iki ondalık), link `http(s)://` ile başlar ya da boş. Yeni satırın kodu
  seçeneğin ya da ürünün kodudur. Her düzeltme `stock_imports`'a `manual`
  kaydı (not, özet, yönetici adı) yazar; değişiklik yoksa hiçbir şey
  yazılmaz. Bir bayiye bağlı online satıcı ayrı kaynak değildir; satırı
  bayinin listesindedir.
- **Ayar:** `settings` (`stock`) → `{ staleDays }`, 0–365.
- **Dosya (`dosya`):** Dosyayı tarayıcı okur (CSV/XLSX) ve önizler; sunucuya
  okunan tablo gider (satır × hücre; en fazla 20.000 satır, satırda 100
  hücre, hücre metin/sayı/boş). Sunucu tabloyu aynı kurallarla
  (`packages/data` › `readStockSheet`, `matchStockRows`, `diffStock`,
  `looksTruncated`) veritabanındaki ürün ve seçenek kodları ve kaynağın
  `sku_aliases`'ıyla yeniden eşleştirir. Dosyanın kendisi bugün saklanmaz
  (dosya deposuna yazılması sonraya).
  - Kaynak başına kilit (`pg_advisory_xact_lock`, `stock:<tür>:<id>`): aynı
    kaynağa iki dosya aynı anda uygulanmaz.
  - Eski ekran denetimi kaynak başınadır: tarayıcı önizlemenin dayandığı
    stoğun anahtarını gönderir (`stockVersion`: son `stock_imports` kaydı,
    satır sayısı, en yeni satırın `updated_at`'i); sunucu aynı anahtarı
    tablodan hesaplar, farklıysa 409.
  - Başlık yok, eşleşen ürün yok ya da `looksTruncated` ve onay yoksa 400
    (ekrandaki metinlerle).
  - Uygulama: `stock_imports`'a `file` kaydı (dosya adı, özet, yönetici
    adı, `previous` = önceki satırlar), kaynağın satırları silinip
    dosyadakiler yazılır (`import_id` = kayıt). Ardından son 5 dosya
    yüklemesi dışındakilerin `previous`'ı boşaltılır; kayıtlar silinmez
    (K-103).
- **Geri alma (`geri-al`):** Yalnızca kaynağın en son kaydı olan, geri
  alınmamış, `previous`'ı saklı `file` kaydı; değilse 409. Satırlar
  `previous`'tan ilk `updated_at`'leriyle geri yazılır (`import_id` boş),
  kayda `reverted_at` yazılır, `revert` kaydı ("<dosya> yüklemesi geri
  alındı") eklenir.
- **Kod eşleştirme (`eslestir`):** Kod boşluksuz ve büyük harfe çevrilir;
  ürün ve seçenek var olmalı (yoksa 404). `sku_aliases`'a yazılır ya da
  güncellenir; değişmediyse yazılmaz. Stok satırlarına dokunmaz.
  Eşleştirmeyi silen ekran bugün yok.
- Tarayıcı tarafı: `apps/zenweld-web/src/lib/admin-stock.ts`
  (`useStockActions`).
- **Kodun yeri** (demo ve veritabanı modu ortak):
  - Kurallar: `packages/data/src/stock.ts` — `readStockSheet` (tablo →
    satırlar), `matchStockRows` (kod → ürün), `diffStock` (fark),
    `looksTruncated`, `isInStock` / `isStockFresh`, `stockTemplateRows`.
    Tarayıcıya ya da veritabanına bağlı değildir; sunucu da aynısını
    kullanır.
  - Tipler: `packages/data/src/types.ts` — `DealerStock`, `RetailerStock`
    (ortak alanlar `StockRow`), `StockImport`, `SkuAlias`, `StockSettings`;
    bayinin online mağazası `Dealer.retailerId`.
  - Demo modunda okuma ve yazma: `packages/store/src/repo/stock.ts`
    (okuma: `listStockSources`, `stockOfSource`, `stockHistory`,
    `retailersInStockFor`, `dealersWithProduct`, `sourceStatus`,
    `onlineProductCount`; yazma: `applyStockImport`, `revertStockImport`,
    `setStockLevel`, `deleteStockLevel`, `saveSkuAlias`,
    `saveStockSettings`).
  - Dosya okuma (tarayıcıda): `apps/zenweld-web/src/lib/stock-file.ts`
    (`.csv` / `.xlsx` / `.txt` → satır × hücre tablosu; `read-excel-file`
    8.0.3; en fazla 5 MB; makro çalıştırılmaz). Excel sunucuda okunmaz.
  - Panel ekranları: `apps/zenweld-web/src/components/admin/stock/`.
  - Ürün sayfası (veritabanı modu): sunucu o ürünün stoktaki satırlarını
    okur (`readProductStock`, [6](#6-okuma-ve-önbellek)); satıcının fiyatı
    gönderilmez.
  - Örnek veri: `packages/data/src/seed/stock.seed.ts` — her kaynak için
    yakın tarihli liste (online mağazalı bayilerde linkli); bir bayi ve bir
    satıcı bilerek 5 gün eski.
- Test: `tests/db/panel-stok.test.ts` (görünümlerin okuduğu satırlar ve
  özet sayılar, geri alma kopyasının gönderilmemesi; satır ekleme,
  düzeltme, eski ekran, değişmeyen kayıt, geçersiz değer, bayiye bağlı
  satıcı, olmayan seçenek, geçmiş notları; satır silme; stok ayarı; dosya:
  sunucunun kendi eşleştirmesi, tam liste, önceki halin kaydı, işlem
  kaydı, aynı önizlemeyle ikinci uygulama, başlıksız, eşleşmeyen, eski
  ekran, geçersiz kaynak ve tablo, 20.000 satır sınırı, çok kısa dosya
  onaysız ve onaylı, son 5 kopya; geri alma: yalnızca son yükleme, ilk
  satır anları, geri alma kaydı, ikinci kez geri alma, kopyası olmayan ve
  bulunmayan kayıt; kod eşleştirme: biçim, değişmeyen, güncelleme,
  olmayan ürün/seçenek, sonraki dosyada tanınma);
  `tests/e2e-db/panel-stok.spec.ts` (tarayıcıda: listede özet sayılar,
  adet düzeltme ve hemen ardından geri alma, satır ekleme ve silme, stok
  geçerlilik süresi, Ürün Bazında, oturumsuz istek);
  `tests/e2e-db/panel-stok-dosya.spec.ts` (tarayıcıda: dosya önizleme,
  tanınmayan kodu eşleştirme, uygulama, geri alma ve stoğun ilk haline
  dönmesi; oturumsuz istek).

### Mağaza Ayarları

5. alan; KARARLAR K-105; `src/admin-settings.ts`.

- **Okuma:** `readShopPanel(db)`: ayarlar (`readSettings`; mağaza ve
  şirket ayarlarının `settings('shop'|'company').updated_at`'iyle; şirket
  satırı yoksa başlangıç değerleri).
- **Yazma:** `POST /api/yonetim/ayarlar/<işlem>`
  (`apps/zenweld-web/src/app/api/yonetim/ayarlar/[islem]/route.ts`):
  `magaza` (Kargo ve Ödeme sekmesi), `sirket` (Şirket ve İletişim
  sekmesi), `gorunum` (aşağıda › Sayfalar ve Görünüm), `tanitim`.
- **Kargo ve Ödeme:** Tek kayıt gibi kaydedilir; eski ekran denetimi
  `settings('shop').updated_at`'iyle (her kayıtta güncellenir), aynı anda
  iki kayıt `pg_advisory_xact_lock('settings:shop')` ile sıraya girer.
  Kurallar tarayıcıyla ortak (`packages/data` › `settings-rules.ts` ›
  `parseShopSettings`): tutarlar 0 ya da artı, ödeme süresi en az 1 tam
  gün, en az bir kargo firması, hesapta banka adı ve IBAN, POS'ta etiket
  ve ad, bilinen kart programı, taksit 2/3/6/9/12 (firma oranında ayrıca
  tek çekim), oranlar 0 ya da artı, tek varsayılan POS; her listede en
  fazla 50 kayıt. Değişmeyen hiçbir şey yazılmaz.
  - `settings('shop')`: kargo sınırı ve ücreti, taksit alt sınırı, ödeme
    süresi.
  - `payment_pos`, `bank_accounts`: kimliğe göre; değişen satır yazılır,
    listeden çıkan silinir (`orders.pos_id` boşalır, sipariş `pos_name` ve
    komisyon kopyasını tutar). Varsayılan POS değişirken önce eskisinin
    işareti kalkar (`payment_pos_one_default`).
  - `carriers`: ada göre; kalan firmanın kimliği korunur, sırası ve
    `tracking_url`'i ekrandaki gibi yazılır (K-105); yeni ad eklenir, çıkan
    silinir (`shipments.carrier_id` boşalır, `carrier_name` kopyası kalır).
  - `audit_log`: `settings` / `shop`; değişen alanlar (listelerde eski ve
    yeni liste). Ardından `refreshSite(["katalog"])` (ayarlar katalogla
    birlikte önbellektedir).
- **Şirket ve İletişim (K-105):** `settings('company')` tek satır; yoksa
  eklenir. Eski ekran denetimi satırın `updated_at`'iyle (satır yokken
  ekranın gördüğü an boş olmalı), sıra
  `pg_advisory_xact_lock('settings:company')` ile. Kurallar tarayıcıyla
  ortak (`parseCompanySettings`). Ofisler ve sosyal medya alan sırasından
  bağımsız karşılaştırılır; değişmeyen kayıt yazılmaz. `audit_log`:
  `settings` / `company`. Ardından `refreshSite(["katalog"])` (alt bilgi,
  İletişim, sözleşmeler ayarları katalogla birlikte okur).
- Tarayıcı tarafı: `apps/zenweld-web/src/lib/admin-settings.ts`
  (`useSettingsActions`).
- Test: `tests/db/panel-ayarlar.test.ts` (okuma; kaydetme: varsayılan
  POS'un silinen ve kalan POS'a geçmesi, hesap ekleme/çıkarma, kargo
  firmalarının ad eşleşmesi, takip adresinin korunması, girilmesi,
  silinmesi ve kuralı, işlem kaydı; eski ekran, değişmeyen kayıt, kural
  ihlalleri; şirket ve iletişim: satır yokken başlangıç değerleri, ilk kayıt,
  değişiklik, ofis sırası, eski ekran, değişmeyen kayıt, kural ihlali);
  `tests/unit/magaza-ayarlari.test.ts` (kurallar, takip bağlantısı);
  `tests/e2e-db/panel-ayarlar.spec.ts` (tarayıcıda: kargo ücretinin sitede
  hemen geçerli olması ve geri alınması, oturumsuz istek); `tests/e2e-db/panel-sirket.spec.ts`
  (MERSİS no sözleşmede ve telefon alt bilgide hemen görünür; kargo takip
  adresi girilince müşteri ve panel sipariş detayında bağlantı; oturumsuz
  istek).

### İçerik

5. alan; KARARLAR K-101; `src/admin-content.ts`.

- **Okuma:** `readContentPanel(db)`: blog, haber, etkinlik ve SSS
  (`updated_at`'leriyle) ve Hakkımızda. Haber, etkinlik ve blog
  sayfalarının (liste, yeni, düzenleme) ve SSS ile Hakkımızda'nın sunucu
  bileşeni okur (`apps/zenweld-web/src/components/admin/ContentPanelData.tsx`).
- **Yazma:** `POST /api/yonetim/icerik/<işlem>`
  (`apps/zenweld-web/src/app/api/yonetim/icerik/[islem]/route.ts`):
  `haber`, `haber-yayin`, `haber-sil`, `etkinlik`, `etkinlik-yayin`,
  `etkinlik-sil`, `blog`, `blog-yayin`, `blog-sil`, `sss`, `sss-sil`,
  `sss-sira`, `hakkimizda`, `video`, `video-sil`, `video-sira`,
  `video-yeniden`, `video-isleyici` (video
  kütüphanesi, K-125; kurallar `packages/data/src/video-rules.ts`, aynı
  YouTube videosu, yüklenen kapak ve katalogda olmayan ürün kaydedilmez).
  `audit_log`: `news`, `events`, `blog_posts`, `faqs`, `videos`,
  `about_page`. Başarılı işlemden sonra `refreshSite(["icerik"])`.
- **Haber, etkinlik, blog:** Kurallar tarayıcıyla ortak
  (`packages/data` › `content-rules.ts`): başlık zorunlu; link boşsa
  başlıktan (`slugify`), boş kalırsa kaydedilmez; aynı link aynı türde iki
  kayda verilmez (`pg_advisory_xact_lock('<tür>:slug')`); etkinlikte
  bitiş başlangıçtan önce olamaz, tarihler `YYYY-AA-GG`; blogda yazar
  boşsa "Zenweld". Link değişince `redirects`'e eski adres yazılır
  (`src/links.ts` › `movePath`; yeni adres başka kaydın eski adresiyse o
  yönlendirme kalkar); kayıt silinince yönlendirmelerini veritabanı siler
  (`zw_delete_redirects`). Değişmeyen kayıt yazılmaz (SEO alanları aynı
  biçimde karşılaştırılır).
- **SSS:** Yeni soru listenin sonuna (`max(position) + 1`); konu `genel`,
  `siparis`, `garanti`, `teknik`; sıra okları yalnızca `position`'ı
  değiştirir, `updated_at`'e dokunmaz (`pg_advisory_xact_lock('faqs')`).
- **Hakkımızda:** Tek satır (`about_page`, id 1); yoksa eklenir. Değeri
  boş rakam kutusu yazılmaz; bölüm kimlikleri tekrarsız. JSON alanları
  (`stats`, `sections`) formdaki alan sırasıyla karşılaştırılır.
- Ortak link ve SEO kuralları katalogla aynı dosyada: `src/links.ts`
  (`parseSeo`, `validSlug`, `movePath`, `releasePath`).
- Tarayıcı tarafı: `apps/zenweld-web/src/lib/admin-content.ts`
  (`useContentActions`).
- Test: `tests/db/panel-icerik.test.ts` (okuma; haber ekleme, link
  çakışması, boş link, başlıksız; link değişince yönlendirme ve eski
  adresin başka kayda verilmesi, eski ekran, değişmeyen kayıt; yüklenmiş
  görsel, yayından kaldırma, silme ve yönlendirmenin kalkması; etkinlik
  tarih kuralları ve boş site adresi; blog yazarı ve yönlendirme; SSS
  ekleme, düzeltme, eski ekran, konu, silme, sıra; Hakkımızda: eski ekran,
  başlıksız, yüklenmiş görsel, boş rakam kutusu, değişmeyen kayıt);
  `tests/e2e-db/panel-icerik.spec.ts` (tarayıcıda: haber ekleme ve sitede
  görünmesi, görsel yükleme, link değişince eski adresin yönlenmesi,
  silme; SSS ekleme, sitede görünme, sıra, silme; Hakkımızda kaydı ve
  hemen ardından geri alma; oturumsuz istek).

### Sayfalar ve Görünüm

Yasal Metinler, Belgeler, Sayfa SEO ve Görünüm; 5. alan; KARARLAR K-104;
`src/admin-pages.ts`, `src/admin-settings.ts`.

- **Okuma:** `readPagesPanel(db)`: yasal metinler, belge sayfaları,
  belgeler ve `page_seo` (`updated_at`'leriyle); Belgeler sayfası ürün
  seçimi için ürünleri de okur. Yasal Metinler (liste ve düzenleme),
  Belgeler ve Sayfa SEO'nun sunucu bileşeni okur
  (`apps/zenweld-web/src/components/admin/PagesPanelData.tsx`).
  `readAppearancePanel(db)`: ayarlar, `rich_text` satırının
  `updated_at`'iyle (Görünüm sayfası). `readHeroPanel(db)`: ayarlar,
  `home_hero` satırının `updated_at`'iyle (Ana Sayfa Tanıtım sayfası).
  `readVideosPanel(db)`: ayarlar, `home_videos` satırının `updated_at`'iyle
  (Videolar sayfası; videolar `readContentPanel`'den, ürün listesi sitenin
  katalogundan).
- **Yazma:** `POST /api/yonetim/icerik/<işlem>`: `yasal-metin`,
  `sayfa-seo`, `belge-sayfasi`, `belge`, `belge-yayin`, `belge-sil`,
  `belge-sira`; ardından `refreshSite(["icerik"])`.
  `POST /api/yonetim/ayarlar/gorunum` ve `POST /api/yonetim/ayarlar/tanitim`
  (`adminSaveHomeHero`; kurallar `packages/data/src/hero-rules.ts`, yüklenen
  dosya (data:) kaydedilmez) ve `POST /api/yonetim/ayarlar/videolar`
  (`adminSaveHomeVideos`; yalnızca ana sayfa video bölümünün başlığı); ardından `refreshSite(["katalog"])`
  (ayarlar katalogla birlikte önbellektedir). `audit_log`: `legal_pages`,
  `page_seo`, `document_pages`, `documents`, `settings` / `rich_text`,
  `settings` / `home_hero`, `settings` / `home_videos`.
- **Ana Sayfa Tanıtım önizlemesi:** Panel, `/yonetim/onizleme/tanitim`
  sayfasını bir çerçevede masaüstü (1440 px) ya da telefon (390 px)
  genişliğinde açar ve kaydedilmemiş taslağı ona mesajla (`postMessage`)
  gönderir; sayfa yalnızca aynı siteden ve kendisini açan pencereden gelen
  mesajı okur, hiçbir kaydı okumaz ya da yazmaz
  (`apps/zenweld-web/src/lib/hero-preview.ts`).
- **Yasal metin:** Yalnızca var olan satır güncellenir (liste sabit);
  başlık ve metin zorunlu (`content-rules.ts` › `legalDraftError`).
- **Sayfa SEO:** Yalnızca Sayfa SEO ekranındaki (aramaya açık) sabit
  sayfalar kaydedilir; liste sitenin sayfa tablosundan gelir
  (`apps/zenweld-web/src/lib/page-meta.ts` › `isIndexablePage`, uç verir).
  Satırı olmayan sayfada ekranın gördüğü an boş olmalı; iki alan da boşsa
  satır silinir. Başlık en çok 200, açıklama 500 karakter. Sıra
  `pg_advisory_xact_lock('page_seo:<yol>')` ile.
- **Belge sayfası:** Satırı yoksa eklenir; başlık zorunlu.
- **Belgeler:** Dosya deposu ayarlıysa panel dosyayı önce depoya yükler;
  `adminSaveDocument` adres depodaki bir dosyanınsa (`/dosya/belge/…`)
  boyutu depodan okur (`storedSize`); dosya yoksa kaydetmez. Depo ayarlı
  değilse adres girilir (K-104): adres `file_key`'e yazılır; `file_name` ve
  `mime_type` adresin son parçasından (`documentFileFromAddress`),
  `size_bytes` 0. Yeni belgede adres zorunlu; düzenlemede boşsa dosya
  alanları değişmez; bölüm değişmez. Seçilen ürün `products`'ta olmalı;
  `lot_number` yalnızca `parti-sertifikalari`'nda yazılır. Yeni belge
  `max(position) + 1`; sıra okları yalnızca aynı bölümdeki belgeler
  arasında `position`'ı değiştirir, `updated_at`'e dokunmaz
  (`pg_advisory_xact_lock('documents')`).
- **Görünüm:** `settings` / `rich_text`; yalnızca bilinen dokuz alan
  yazılır; renkler `#RRGGBB`, puntolar Görünüm ekranının aralığında
  (`content-rules.ts` › `richTextStyleError`). Değişmeyen kayıt yazılmaz.
- Tarayıcı tarafı: `apps/zenweld-web/src/lib/admin-pages.ts`
  (`usePagesActions`), `admin-settings.ts` (`saveRichText`).
- Test: `tests/db/panel-sayfalar.test.ts` (okuma; yasal metin: zorunlu
  alanlar, eski ekran, değişmeyen kayıt, olmayan metin; sayfa SEO: ekleme,
  değiştirme, boşalınca silinme, listede olmayan sayfa, silinmiş satıra
  eski ekran; belge sayfası; belge: adresle ekleme, yanlış adres, `data:`
  adresi, olmayan ürün, parti numarası, düzenleme, bölümün değişmemesi,
  yayından kaldırma, silme, eski ekran, bölüm içinde sıra, depodaki boyut;
  Görünüm: renk, punto, alan türleri, fazla alan, eski ekran);
  `tests/unit/icerik-ve-belgeler.test.ts` (kurallar);
  `tests/e2e-db/panel-sayfalar.spec.ts` (tarayıcıda: yasal metin ve sitede
  görünmesi, sayfa başlığı ve varsayılana dönme, depoya yüklenen belge,
  sitede görünme ve açılma, yayından kaldırma, silme; belge sayfası
  açıklaması; Görünüm; oturumsuz istek).

### Üyeler

6. alan; KARARLAR K-35, K-36; `src/admin-members.ts`.

- **Okuma (sayfalı, 50; `panel-lists.ts`):** `readMembersPage`: `users`
  (yöneticiler dahil); arama e-posta, ad soyad ve firmada, rol ve durum
  süzgeci; en yeni kayıt önce, aynı anda açılanlar e-postaya göre.
  `readMembersForExport` süzgece uyan hesapların tamamını CSV için okur
  (`GET /api/yonetim/csv/uyeler`, bkz. [Talepler](#talepler)).
  `password_hash` iki okumada da boş gönderilir, `updated_at` ekranın
  gördüğü son değişiklik anıdır.
- **Yazma:** `POST /api/yonetim/uyeler/<işlem>`
  (`apps/zenweld-web/src/app/api/yonetim/uyeler/[islem]/route.ts`): `uye`
  (`role`, `status`), `uye-sil`.
- **Kurallar:** Yönetici kendi rolünü ve durumunu değiştiremez (400). Son
  aktif yöneticinin rolü düşürülemez, askıya alınamaz (409). Yöneticiyle
  ilgili değişiklikler sırayla yapılır: satır kilidinden önce
  `pg_advisory_xact_lock(hashtext('users:admins'))` alınır; iki yönetici
  aynı anda birbirini askıya alamaz. Yönetici hesabı silinmez (400).
- **Silme:** `users` satırı silinir; `addresses`, `sessions`,
  `favourites`, `password_reset_tokens` tablo kurallarıyla silinir;
  `orders`, `quotes`, `service_requests`, `return_requests`, `reviews`,
  `coupon_redemptions`, `dealer_applications`, `support_messages`'taki
  `user_id` boşalır (garanti kaydı üyeye e-postayla bağlıdır, kimlik
  tutmaz). `audit_log`'a üyenin son hali yazılır
  (şifre özeti yazılmaz).
- Rol ya da durum değişince oturum bir sonraki istekte geçersiz olur.
- Test: `tests/db/panel-uyeler.test.ts` (okuma, rol ve durum, değişmeyen
  kayıt, eski ekran, kendi hesabı, son yönetici, silme ve kalan kayıtlar,
  aynı anda iki yönetici); `tests/e2e-db/panel-uyeler.spec.ts` (rol, askıya
  alma ve sitede giriş, aktifleştirme, silme, kendi satırı, oturumsuz
  istek).

### İşlem Kaydı ve E-posta

6. alan; KARARLAR K-81, K-98, K-116; `src/admin-logs.ts`, `src/emails.ts`.
Demo modunda İşlem Kaydı boştur (K-109); E-posta tarayıcıdaki
yazışmaları gösterir.

- İşlem Kaydı yalnızca okur: `readAuditLog` (`audit_log`),
  `auditLogFacets` (kayıtta geçen türler ve yöneticiler; yöneticinin son
  kayıttaki adı). E-posta › Yazışmalar: `readEmailLog` (`email_log`; tür,
  giden/gelen, durum, tarih, metin), E-posta › Adresler:
  `readEmailSettings`; posta kutularının son okuması: `readMailboxStates`.
  Sunucu sayfaları (`app/yonetim/(panel)/islem-kaydi/page.tsx`,
  `e-posta/page.tsx`) süzgeçleri adresten okur (`tur`, `yonetici`, `islem`,
  `durum`, `yon`, `sekme`, `baslangic`, `bitis`, `ara`, `once`); geçerli
  panel oturumu yoksa sayfa gönderilmez.
- E-posta yazma uçları: `POST /api/yonetim/eposta/<işlem>`
  (`apps/zenweld-web/src/app/api/yonetim/eposta/[islem]/route.ts`):
  `adresler` (`adminSaveEmailSettings`: gönderici tek adres, alıcılar en
  fazla 10; yalnızca müşteriye giden türde alıcı alınmaz; eski ekran
  denetimi listenin hali üzerinden — `emailSettingsVersion`: satır sayısı
  ve en son `updated_at` —, sıra
  `pg_advisory_xact_lock('email_settings')` ile; gönderici ve alıcı
  boşalınca satır silinir; `audit_log`: `email_settings` / `<tür>`),
  `gonder` (yukarıda › Panelden yazılan e-posta), `oku` (posta kutusu).
  `GET /api/yonetim/eposta/kayit?tur=<tablo>&id=<kimlik>&eposta=<tür>`:
  kaydın yazışmaları (`readEntityEmails`) ve türün göndericisi; Servis
  Talepleri ve Mesajlar ekranları kullanır. Her uç yönetici oturumu ister.
- En yeni önce (`id` azalan), sayfa başına 50; bir fazlası okunup "daha
  eski var mı" bulunur. Sonraki sayfa: `id < once`.
- Tarih süzgeci Türkiye günüdür (UTC+3): başlangıç gününün 00:00'ından
  bitiş gününün ertesi 00:00'ına kadar. Geçersiz tarih yok sayılır.
- Metin araması `ILIKE` ile; `%` ve `_` harfiyen aranır. İşlem kaydında
  kaydın adı, numarası ve yöneticinin adında; yazışmalarda alıcılar,
  gönderen, yanıt adresi, konu, kayıt numarası ve metinde.
- Dizinler: `audit_log_at`, `audit_log_entity`, `email_log_type`,
  `email_log_entity`, `email_log_message`.
- Test: `tests/db/panel-kayitlar.test.ts` (sıra, süzgeçler, Türkiye günü,
  `%`/`_`, sayfalama, süzgeç seçenekleri);
  `tests/e2e-db/panel-kayitlar.spec.ts` (menü, girişin kayıtta görünmesi,
  süzgeç adreste, oturumsuz açılmama); E-posta: [Posta kutusu](#posta-kutusu)
  › Test.

### Panel ana sayfası

6. alan ve teknik servis 7. aşama; `src/admin-dashboard.ts`. İki sekme
(K-157); sunucu yalnızca açık sekmenin verisini okur.

- **Ana site** (`readDashboardPanel`): önce süresi dolan havale
  siparişleri iptal edilir (`cancelExpiredTransfers`), sonra katalog
  (ürün, kategori, grup), online satış stoğu (`readRetailersPanel`:
  satıcılar, bağlı bayiler, sitede görünebilecek stok satırları, ayarlar),
  `orders`, `quotes`, `users` (şifre özeti boş; adresler gönderilmez),
  haber ve etkinlikler okunur. İade talebi, yorum, mesaj ve bayilik
  başvurusundan yalnızca "işlem bekleyen" sayısı için gereken alanlar
  okunur (`return_requests` durum ve tarih, `reviews.approved`,
  `support_messages.status`, `dealer_applications.status`).
  Hepsi tek işlemde çalışır (`loadDashboardPanel`): okumalardan biri
  başarısız olursa havale iptali de geri alınır, sipariş yarım kalmaz.
- **Teknik Servis** (`readServiceDashboard`): `service_requests` olayları,
  parçaları, ücretleri ve ücret onaylarıyla (`readServiceRequests`);
  `warranties`'ten yalnızca kayıt anı, Fatura Kontrol durumu ve karar anı;
  `machine_serials`'tan yalnızca ürün; `dealers`'tan kimlik ve ad.
- Bu kayıtlar tarayıcıya gitmez. Sunucu sayfası
  (`app/yonetim/(panel)/page.tsx`) sekmeyi adresten (`?sekme=teknik-servis`;
  yoksa Ana site), dönemi `zw_panel_aralik` çerezinden (yoksa Ay) okur ve
  sonucu sunucuda hesaplar: `siteDashboard`
  (`apps/zenweld-web/src/lib/admin-stats.ts`) ya da `serviceDashboard`
  (`apps/zenweld-web/src/lib/service-stats.ts`). Demo modunda aynı
  fonksiyonlar tarayıcıda çalışır. Günler Türkiye saatiyle başlar (sunucu
  UTC'de çalışsa da). Tarayıcıya yalnızca sonuç gider: sayılar, grafik
  noktaları, stoğu olmayan ilk 12 ürünün adı, son 6 sipariş (kod, müşteri
  adı, durum, tutar, tarih) ve son 6 teklif (kod, firma ya da yetkili,
  durum, tarih); Teknik Servis'te servis noktası, teknisyen, model ve
  parça adları. Servis talebindeki müşterinin adı, e-postası, telefonu ve
  adresi gitmez.
- Dönem değişince tarayıcı çerezi yazar ve sayfayı sunucuda yeniden
  hesaplatır (`router.refresh`); sekme değişince adres değişir
  (`router.replace`) ve sunucu o sekmeyi hesaplar.
- Test: `tests/unit/panel-ozeti.test.ts` (dönemler, Türkiye günü, Ana site
  hesapları, sonuçta e-posta, telefon, adres olmaması);
  `tests/unit/servis-analizi.test.ts` (Teknik Servis hesapları, K-148,
  K-156); `tests/db/panel-ana-sayfa.test.ts` (iki sekmenin okunan verisi,
  süresi dolan havale, şifre özeti); `tests/db/panel-ana-sayfa-islem.test.ts`
  (okuma başarısız olunca havale iptali geri alınır); `tests/e2e-db/panel-ana-sayfa.spec.ts`
  (işlem bekleyen ve katalog sayılarının veritabanıyla aynı olması, yeni
  teklifin sayılması, dönem ve sekme değişince sunucunun yeniden
  hesaplaması, sayfada sipariş, üye ve servis talebi bilgisinin olmaması);
  demo modunda `tests/e2e/panel-ana-sayfa.spec.ts`.

---

## 11. SAP

Sahibinin kararları: K-82 (depo stoğu SAP'tan), K-84 (15 dakikada bir;
siparişler SAP'a satış siparişi), K-93 (yarım okuma koruması), K-108
(değiştirilebilir parçalar), K-132 (makine seri numaraları SAP satış
kayıtlarından), K-136 (sipariş aktarımı kalır; açılıp açılmayacağı
canlıdan önce kararlaştırılır). Tablolar:
[VERITABANI.md › 4](VERITABANI.md#4-bayiler-online-satıcılar-ve-stok);
seri numaraları [8](VERITABANI.md#8-servis-talepleri-garantiler-yorumlar).

Üç iş var: depo stoğunu okuma, siparişi SAP'a aktarma, satılmış
makinelerin seri numaralarını okuma. Üçü de bugün SAP yerine deneme
dosyasıyla çalışır; siteden SAP'a henüz hiçbir şey gitmez, SAP'tan hiçbir
şey okunmaz.

### SAP stok okuma

`src/sap-stock.ts`. Zenweld depo stoğunu kaynaktan okuyup
`warehouse_stock`'a yazar. Kurallar (kodun sadeleşmesi, aynı kalemin
toplanması, eksi miktar, geçersiz okuma):
[IS-KURALLARI.md › 20](IS-KURALLARI.md#20-zenweld-depo-stoğu).

- Her çalışmada `sap_sync_runs`'a bir satır yazılır (`running`). Okuma
  başarılıysa `success` ve kalem sayısı; değilse `failed` ve hata metni.
  30 dakikadan uzun `running` kalan okuma bir sonraki çalışmada
  "Yarıda kaldı" diye kapatılır.
- Başarılı okuma `warehouse_stock`'u tek işlemde yeniler: okumada olmayan
  kalem silinir, olan eklenir ya da güncellenir; bütün satırların
  `synced_at`'i ve `sync_run_id`'si bu okumadır. Başarısız okumada tabloya
  dokunulmaz (son iyi stok kalır).
- Aynı anda iki okuma uygulanmaz: yazma, veritabanı kilidi
  (`pg_try_advisory_xact_lock(82084)`) alınarak yapılır; kilit başkasındaysa
  okuma "Başka bir stok okuması sürüyor" hatasıyla biter.
- Yarım okuma koruması (KARARLAR K-93): stoktaki kalem sayısı öncekinin
  yarısının altına düşerse okuma `failed` olur ve uygulanmaz; `force`
  (uçta `{"zorla": true}`, `npm run sap:stok zorla`) ile uygulanır.
- **Kaynak:** Bugün deneme dosyası (`SAP_STOK_DOSYASI`; başlık satırı
  `kod;ad;miktar`, ayraç noktalı virgül, virgül ya da sekme; Excel'in CSV'si
  okunur; miktar Türkçe yazılır: `12,5`, `1.250` bin iki yüz elli). SAP
  bağlantı bilgileri gelince SAP'tan okuyan kaynak eklenir (miktarı sayı ya
  da noktalı ondalıkla verir: `0.500` yarım; IS-KURALLARI › 20):
  SAP ekibinin hazırladığı "kullanılabilir stok" görünümü (`AVAILABLE_STOCK`,
  ad kesinleşmedi), Service Layer ya da veritabanına salt okunur kullanıcı
  ile; okuma kuralları ve yazma değişmez. Kaynak tanımlı değilse iş
  çalışmaz.
- **Çalıştırma:** Sitenin `/api/sap/stok` ucu (POST; yalnızca
  `CRON_SECRET` anahtarıyla, veritabanı modunda). Sunucunun zamanlayıcısı
  15 dakikada bir çağırır ([3](#3-barındırma-zamanlanmış-işler-ve-güvenlik-başlıkları));
  `npm run sap:stok` elle bir kez çağırır. Stok değiştiyse (eklenen, çıkan
  ya da miktarı değişen kalem) depo stoğunu kullanan sayfalar o anda
  yenilenir (`refreshSite(["depo-stogu"])`); değişmediyse yenilenmez.
- Test: `tests/db/sap-stok.test.ts` (okuma kaydı, tek işlemde yenileme,
  hatada son stoğun kalması, kilit, yarıda kalan okuma, yarım okuma
  koruması, deneme dosyası); `tests/e2e-db` (uç: anahtar, stok 0 gelince
  sayfanın hemen STOKTA YOK olması, hatalı ve yarım okuma, zorla).

### SAP seri numarası okuma

`src/serials.ts`. Satılmış makinelerin seri numarasını, Zenweld'den çıkış
tarihini ve alıcısını kaynaktan okuyup `machine_serials`'a yazar (KARARLAR
K-132; teknik servis modülü, [TEKNIK-SERVIS.md](TEKNIK-SERVIS.md)).
Kurallar (dosyanın biçimi, geçersiz okuma, ürün ve alıcı eşleşmesi):
[IS-KURALLARI.md › 29](IS-KURALLARI.md#29-makine-seri-numaraları).

- Her çalışmada `sap_sync_runs`'a `serials` türüyle bir satır yazılır
  (`running`). Okuma başarılıysa `success` ve satır sayısı; değilse
  `failed` ve hata metni. 30 dakikadan uzun `running` kalan okuma bir
  sonraki çalışmada "Yarıda kaldı" diye kapatılır.
- Başarılı okuma tek işlemde uygulanır: yeni seri numarası eklenir,
  bilgisi değişen kayıt güncellenir, değişmeyen yazılmaz. **Kayıt
  silinmez** (stok okumasından farkı): okumada olmayan seri numarası
  yerinde kalır. Eklenen ve güncellenen satırların `sync_run_id`'si bu
  okumadır.
- Aynı işlemde okumada gelmeyen eski kayıtların ürün ve bayi eşleşmesi
  yeniden hesaplanır (siteye sonradan eklenen ürün, Bayiler'e sonradan
  girilen VKN); değişen kayıt yazılır ve "güncellenen" sayısına eklenir.
- Geçersiz okumada (boş okuma, seri numarası ya da kodu boş satır,
  okunamayan tarih, alıcı türü boş ya da tanınmayan satır) ya da kaynağa
  ulaşılamazsa tabloya dokunulmaz.
- Aynı anda iki okuma uygulanmaz: yazma, veritabanı kilidi
  (`pg_try_advisory_xact_lock(82132)`) alınarak yapılır; kilit başkasındaysa
  okuma "Başka bir seri numarası okuması sürüyor" hatasıyla biter.
- Alıcının türü (bayi ya da son kullanıcı) kaynaktan gelir; site tahmin
  etmez. Eşleşme okuma sırasında yapılır: ürün sitenin kataloğundan, alıcı
  bayiyse bayisi `dealers.tax_number`'dan bulunur. Site sipariş numarası
  (varsa) kayıtta saklanır.
- **Kaynak:** Bugün deneme dosyası (`SAP_SERI_DOSYASI`; başlık satırı
  `seri;kod;ad;tarih;belge;alici;vkn;siparis;tur`, ayraç noktalı virgül,
  virgül ya da sekme; seri, kod ve tür zorunlu; Excel'in CSV'si okunur).
  SAP ekibi SAP'nin
  veritabanında satış kayıtlarını (online ve fiziki satışlar) içeren bir
  görünüm (view) hazırlayacak; bağlantı bilgileri gelince o görünümü salt
  okunur kullanıcıyla okuyan kaynak eklenir (sahibinin kararı, K-132).
  Alıcının türü SAP'ta kayıtlıdır ve görünümde gelecek; görünümün adı ve
  kolonları SAP ekibinden öğrenilecek
  ([YAPILACAKLAR.md](YAPILACAKLAR.md#2-şirketten-öğrenilecekler-kişiye-göre)
  › SAP danışmanı); okuma kuralları ve yazma değişmez. Kaynak tanımlı
  değilse iş çalışmaz.
- **Çalıştırma:** Sitenin `/api/sap/seri` ucu (POST; yalnızca `CRON_SECRET`
  anahtarıyla, veritabanı modunda). Sunucunun zamanlayıcısı saatte bir
  çağırır ([3](#3-barındırma-zamanlanmış-işler-ve-güvenlik-başlıkları));
  `npm run sap:seri` elle bir kez çağırır. Seri numaraları sitede
  gösterilmediği için sayfalar yenilenmez.
- Kayıtlar sistemin arka plan verisidir: bu modda (canlı) panelde ekranı
  yoktur; panelden eklenmez, düzenlenmez, silinmez (sahibinin kararı,
  K-132). Okumaların sonucu `sap_sync_runs`'tadır (tür `serials`; başarı,
  satır sayısı ya da hata metni).
- Test: `tests/db/seri-numaralari.test.ts` (okuma kaydı, ekleme ve
  güncelleme, kaydın silinmemesi, eşleşmenin yenilenmesi, geçersiz okumada
  tablonun kalması, yarıda kalan okuma, deneme dosyası);
  `tests/e2e-db/seri-numaralari.spec.ts` (uç: anahtar, okuma, bozuk okuma;
  panelde ekran ve işlem olmaması).

### SAP sipariş aktarımı

`src/sap-orders.ts`. Ödemesi kesinleşen siparişi SAP'a gönderir
(`sap_order_exports`).

- **Sıraya girme:** Kartla verilen sipariş, siparişle aynı işlemde
  (`orders.ts` › `placeOrder`); havale siparişi panelde **Ödeme Alındı**
  denince, aynı işlemde (`admin-sales.ts` › `adminMarkOrderPaid`). Sipariş
  sıraya bir kez girer.
- **Gönderme:** Her çalışmada zamanı gelmiş (`pending`, `next_attempt_at`
  geçmiş) en fazla 20 sipariş, en eskisinden başlayarak, her biri ayrı
  işlemde gönderilir. Satır `FOR UPDATE SKIP LOCKED` ile alınır: aynı anda
  iki çalışma aynı siparişi göndermez.
- **Aktarıcı:** Siparişi SAP'a yazan parça (`SapOrderExporter`). Siparişin
  bütün bilgisini alır (`SapOrderPayload`: sipariş no ve tarihleri, müşteri,
  fatura ve teslimat adresi, satırlar (kod, ad, seçenek, adet, KDV hariç
  ve KDV dahil birim fiyat, KDV oranı, kupon payı), ara toplam, KDV,
  kargo, vade farkı, kupon, toplam, ödeme, müşteri notu) ve SAP'ın
  istediği biçime kendisi çevirir. Tutarlar siparişte kayıtlı olanlardır:
  KDV dahil birim fiyat müşterinin ödediğidir (kuruşuyla, K-180; bu
  karardan önce verilen siparişlerde tam liraya yuvarlıdır, KDV hariç
  fiyattan yeniden hesaplanırsa kuruşlarca farklı çıkabilir); ara
  toplam − kupon + kargo + vade farkı = toplam. Bugün tek aktarıcı
  deneme dosyasıdır (`SAP_SIPARIS_DOSYASI`): her siparişi dosyaya bir satır
  JSON olarak ekler, belge numarası `DENEME-<sipariş no>`. SAP bilgileri
  gelince SAP'a yazan aktarıcı eklenir (`orderExporterFromEnv`); sıra,
  yeniden deneme ve panel değişmez. Gönderme sonucu yazılamazsa (sunucu o
  anda kapanırsa) sipariş yeniden gönderilebilir; SAP'a yazan aktarıcı
  siparişi sipariş numarasıyla yazar ve aynı numara SAP'ta varsa yeni
  sipariş açmaz, var olanın belge numarasını döndürür. Aktarıcı tanımlı
  değilse iş çalışmaz, siparişler sırada bekler.
- **Sonuç:** Başarılıysa `sent`, belge numarası ve an yazılır. Geçici
  hatada deneme sayısı artar, sıradaki deneme 5, 10, 20, 40… dakika sonra
  (en fazla 6 saat); 8. denemede de olmazsa `failed`. Aktarıcı hatanın
  geçici olmadığını söylerse (ör. SAP'ta cari yok) ilk denemede `failed`.
  Aktarıcı cevap vermek yerine hata fırlatırsa (ör. ağ bağlantısı koptu)
  geçici hata sayılır ("Aktarıcı hata verdi: …"); sıra durmaz, arkadaki
  siparişler gider. Gönderilmeden iptal edilen sipariş gönderilmez,
  `skipped` olur.
- **Panel:** Sipariş detayında **SAP Aktarımı** kutusu (yalnızca veritabanı
  modunda, sırada olan siparişte). `failed` sipariş **Yeniden sıraya al**
  ile `pending`'e döner (deneme sayısı sıfır, hemen); değişiklik kaydına
  (`audit_log`) yazılır (`admin-sales.ts` › `adminRequeueSapOrder`).
- **Çalıştırma:** Sitenin `/api/sap/siparis` ucu (POST; yalnızca
  `CRON_SECRET` anahtarıyla, veritabanı modunda). Sunucunun zamanlayıcısı
  birkaç dakikada bir çağırır ([3](#3-barındırma-zamanlanmış-işler-ve-güvenlik-başlıkları));
  `npm run sap:siparis` elle bir kez çağırır. Uç gönderilen, yeniden
  denenecek, başarısız ve atlanan siparişlerin numaralarını döndürür.
- Test: `tests/db/sap-siparis.test.ts` (gönderme ve aktarıcıya giden
  bilgi, zamanı gelmeyen sipariş, artan aralarla deneme ve başarısız,
  geçici olmayan hata, iptal edilen sipariş, panelden yeniden sıraya alma,
  aynı anda iki çalışma, deneme dosyası); `tests/db/siparis.test.ts` ve
  `panel-satis.test.ts` (sıraya girme); `tests/e2e-db/sap-siparis.spec.ts`
  (panel kutusu, uç, yeniden sıraya alma).

---

## 12. Görseller ve dosyalar

**Örnek ürün ve içerik fotoğrafları:**

- **Ürünler:** Ekipmanların fotoğrafları sahibinden gelir ve depodadır
  (`apps/zenweld-web/public/images/products/`); fotoğrafı henüz olmayan
  ekipman alt kategorisinin kart çizimini, Force serisinin 5 ürünü
  (ForceArc 250, 280; ForceMIG 125, 185 MP, 205 DP) ortak geçici bir
  fotoğrafı gösterir (KARARLAR K-77). Güvenlik, Aksesuarlar ve
  Dolgu Metalleri'nde bugün ürün yok; eklenen ürünün fotoğrafı panelden
  verilir.
- **Blog kapakları, etkinlik galerileri ve Hakkımızda görseli:** Örnek
  veride yok (Unsplash fotoğrafları kaldırıldı); gerçekleri panelden
  yüklenir. Haber görselleri ve etkinlik logoları sitenin kendi
  dosyalarındadır.
- Tarayıcının hangi adreslerden görsel yükleyebileceğini güvenlik politikası
  belirler; bugün her `https` adresine açıktır ([3](#3-barındırma-zamanlanmış-işler-ve-güvenlik-başlıkları)).
- Next.js'in görsel küçültme ucu (`/_next/image`) kullanılmıyor; bu yüzden
  `next.config.mjs`'te dış görsel sunucusu izni (`images.remotePatterns`)
  yok. Kullanılmaya başlanırsa izin verilecek sunucular orada tek tek
  yazılmalı.
- Görsel yüklenemezse markalı Zenweld yer tutucusu gösterilir.

**Kategori, grup ve etkinlik logoları:** Depoda durur
(`apps/zenweld-web/public/images/`). Derleme öncesinde
`scripts/prepare-images.mjs` çalışır ve etkinlik logolarının çevresindeki
boş beyaz kenarı kırpar (`sharp` kütüphanesiyle). Köşeleri renkli (markanın
kendi zemini olan) logolara dokunmaz. `sharp` bulunamazsa derleme durmaz,
adım atlanır.

**Panelden yüklenen görseller:** Tarayıcıda küçültülür (en fazla 1,5 MB,
gerekirse WebP). Demo modunda kaydın içine metin (`data:`) olarak yazılır;
veritabanı modunda dosya deposuna yüklenir, kayıtta yalnızca adresi
(`/dosya/gorsel/…`) kalır.

**Belgeler (MSDS, Kaynak Rehberi, Parti Sertifikaları):** Demo modunda
dosyanın kendisi tarayıcının dosya deposunda (IndexedDB, `zenweld.files.v1`)
durur; yalnızca yükleyen tarayıcıda görünür. Veritabanı modunda dosya
deposuna yüklenir; yükleme sunucuda tür (içeriğe bakılarak) ve boyut
(25 MB) kontrolünden geçer
([IS-KURALLARI.md › 23](IS-KURALLARI.md#23-yüklenen-dosyalar)).

**Yorum fotoğraf ve videoları:** Veritabanı modunda dosya deposuna
yazılır, kayıtta adresleri kalır (`/dosya/yorum/…`; video en fazla 10 MB,
bir yorumda toplam 30 MB; K-128). Demo modunda kaydın içinde (`data:`)
durur (video en fazla 2 MB).

- **Konum ve cihaz bilgisi silinir** (`packages/db/src/media-clean.ts`;
  KVKK): fotoğraf depoya yazılmadan önce yeniden kaydedilir (üst bilgi,
  GPS konumu ve cihaz bilgisi silinir, yönü düzeltilir, uzun kenarı en
  çok 2000 piksel, biçimi aynı); video yeniden kodlanmadan, üst bilgisiz
  paketlenir (ffmpeg `-c copy -map_metadata -1 -map_chapters -1 -sn
  -dn`, en çok 60 sn). Dosyanın ilk hali depoya ve kalıcı hiçbir yere
  yazılmaz (video işlenirken sunucunun geçici klasöründe durur, hemen
  silinir).
- Fotoğraf okunamazsa yorum alınmaz. Video işlenemezse (sunucuda ffmpeg
  yok ya da dosya bozuk) video alınmaz; yorumun yazısı ve fotoğrafları
  kaydedilir, yanıtta `videoDropped: true` döner ve müşteriye "Video
  alınamadı" denir.
- Dosyalar yorumun kaydından önce depoya yazılır; yorum yazılamazsa
  (veritabanı hatası) o sırada yazılan dosyalar silinir, depoda sahipsiz
  dosya kalmaz (`withFileRollback`). Video işlemesi uzun sürebildiği için
  kayıt uzun bir veritabanı işlemine alınmaz.

**Web sunucusunun istek sınırı (BT):** Sunucunun önündeki web sunucusu
(ör. nginx `client_max_body_size`) büyük istekleri baştan keser. Yorum
formu dosyaları metin olarak gönderdiği için bir istek ~40 MB'a,
panelden video yükleme 1 GB'a çıkabilir; sınır bunlara göre ayarlanmalı
(ör. yorum formu ve genel için 50 MB, `/api/yonetim/video-yukle` için
1100 MB). Büyük yüklemeler yavaş bağlantıda dakikalar sürer; web
sunucusunun zaman aşımları da buna göre uzatılır (nginx'te
`client_body_timeout`, `proxy_send_timeout`, `proxy_read_timeout`; video
yükleme ucu için birkaç dakika), yoksa yükleme yarıda kesilir.

**Stok dosyaları:** Panelde tarayıcıda okunur (en fazla 5 MB; CSV ya da
XLSX). Orijinal dosya bugün saklanmaz; denetim için dosya deposuna
yazılması sonraya ([YAPILACAKLAR.md](YAPILACAKLAR.md) › Bayi ve satıcı
stokları).

### Dosya deposu

`packages/db/src/file-storage.ts`; KARARLAR K-108. Panelde yüklenen görsel
ve belgeler veritabanına değil dosya deposuna yazılır. Kurallar (türler,
boyut, adres): [IS-KURALLARI.md › 23](IS-KURALLARI.md#23-yüklenen-dosyalar).

- **Depo parçası:** `FileStorage` (`put`, `get`, `size`; büyük dosyalar
  için akışla `write` ve `read`, video hazırlamada `toLocal`, `fromLocal`,
  `remove`). Hangisinin
  kullanılacağını sunucunun ayarı seçer (`fileStorageFromEnv`); bugün tek
  depo sunucunun diskidir (`diskStorage`, `DOSYA_KLASORU`). Dosya önce
  geçici adla yazılıp yerine konur (yarım dosya sunulmaz). Anahtar biçimi
  denetlenir; klasörün dışına çıkan yol okunmaz, yazılmaz. BT S3 uyumlu bir
  nesne deposu ya da ağ diski seçerse aynı arayüzle onun parçası eklenir;
  panel, yükleme ucu ve sunma adresi değişmez. Deponun anahtar ve şifreleri
  yalnızca sunucuda ortam değişkeni olur. `DOSYA_KLASORU` tanımlı değilse
  panelde dosya yüklenmez, adres girilir.
- **Yükleme:** `POST /api/yonetim/dosya?tur=gorsel|belge` (çok parçalı
  form, `dosya`): yalnızca veritabanı modunda ve geçerli panel oturumuyla
  (401), aynı siteden (403); depo ayarlı değilse 503. Tür dosyanın
  içeriğinden bulunur; kabul edilmeyen tür 400, büyük dosya 413. Yükleme
  `audit_log`'a (`files`) yazılır; yanıt `{ ok, address, fileName, size }`.
  Adres kayda panelin kendi kaydetme isteğinde yazılır.
- **Video yükleme:** `POST /api/yonetim/video-yukle`
  (`apps/zenweld-web/src/app/api/yonetim/video-yukle/route.ts`; K-125):
  gövde videonun kendisi, `X-Dosya-Adi` dosyanın adı. Video belleğe
  alınmadan depoya yazılır (en fazla 1 GB, aşılırsa silinir, 413); tür ilk
  baytlardan bulunur (MP4, MOV, M4V, WebM, MKV; başka tür silinir, 400).
  Boş gövde (0 bayt) de silinir, 400.
  Depo ya da ffmpeg yoksa 503: "Kendi videolarımız şu an yüklenemiyor;
  YouTube videosu ekleyin." (panelin Videolar ekranındaki mesaj). Yanıt `{ ok, upload, size }`; `upload`
  videonun kaydında gönderilir ([Video hazırlama](#video-hazırlama)).
- **Sunma:** `GET` ve `HEAD /dosya/<anahtar>`
  (`apps/zenweld-web/src/app/dosya/[...yol]/route.ts`): depodaki dosya
  akışla, türüyle gönderilir; bir yıl önbellekte tutulabilir
  (`immutable`). Parça parça istek (Range) 206 ile yalnızca o bölümü
  gönderir (iPhone ve Safari videoyu böyle oynatır); dosyanın dışını
  isteyen aralık 416. Geçersiz anahtar, ayarsız depo, olmayan dosya,
  videonun orijinali ve garanti faturaları (`fatura/…`) 404.
- **Garanti faturası** (K-133): `fatura/<yıl>/<ay>/<16 hane>.<tür>`
  anahtarıyla depoya yazılır; herkese açık adresi yoktur. Dosya kaydın
  işlemi (transaction) içinde yazılır; işlem geri alınırsa (kayıt
  yazılamadı) o sırada yazılan dosya silinir, depoda sahipsiz dosya kalmaz
  (`packages/db/src/file-storage.ts` › `withFileRollback`). Üç yolda da
  aynı: garanti formu, Fatura Kontrol'ün istediği yeni fatura ve servis
  talebi formunda açılan garanti kaydı. Yalnızca
  `GET /api/garanti/fatura/<garanti id>`
  (`apps/zenweld-web/src/app/api/garanti/fatura/[id]/route.ts`) gönderir:
  panel oturumu (yönetici), merkez servis oturumu, o seri numarasındaki
  talebi üstlenmiş yetkili servisin oturumu (K-133) ya da e-postası
  kayıttakiyle aynı üye. Başkasına, demo
  modunda ve faturasız kayıtta 404. Önbellekte tutulmaz
  (`private, no-store`); tarayıcıda açılır (`inline`).
- **Panel:** Panel kabuğu depo ayarlıysa yüklemeyi açar
  (`components/admin/PanelFeatures.tsx`); görsel tarayıcıda küçültülüp
  yüklenir (`lib/admin-files.ts`).
- **Yedek:** Disk deposunda dosyalar yalnızca bu klasördedir; veritabanı
  yedeğine girmez. Klasör sunucunun yedeğine eklenmeli. Birden fazla sunucu
  çalışacaksa klasör ortak olmalı (ağ diski) ya da nesne deposuna
  geçilmeli.
- Kayıttan kaldırılan görselin ya da silinen belgenin dosyası depoda kalır
  (temizlik sonraya, [YAPILACAKLAR.md](YAPILACAKLAR.md)).
- Test: `tests/unit/yuklenen-dosyalar.test.ts` (türler, boyut, adres,
  disk deposu), `tests/db/panel-sayfalar.test.ts` (belgenin depodaki
  boyutu), `tests/e2e-db/dosya-yukleme.spec.ts` (uç, sunma),
  `panel-katalog.spec.ts` (ürün görseli), `panel-sayfalar.spec.ts` (belge),
  `panel-videolar.spec.ts` (video yükleme, hazırlama, parça parça sunma).

### Video hazırlama

KARARLAR K-125. Kendi videolarımızın orijinali sunucuda web için hazırlanır
(`apps/zenweld-web/src/lib/server/video-worker.ts`; ayarlar
`packages/data/src/video-rules.ts` › `VIDEO_PRESETS`, `videoEncodeArgs`;
kurallar [IS-KURALLARI.md › 27](IS-KURALLARI.md#27-videolar)).

- **Araç:** ffmpeg ve ffprobe (`FFMPEG_PATH`, `FFPROBE_PATH`; tanımlı
  değilse komut adları). libx264 ve AAC gerekir; HDR dönüşümü için
  `zscale` ve `tonemap` süzgeçleri, kapak için libwebp (yoksa JPG).
  Ubuntu'daki `ffmpeg` paketinde hepsi var. Araç yoksa panelde kendi
  videomuz seçeneği kapalıdır. Hazırlanan videoya kaynağın üst bilgisi
  (konum, cihaz, bölümler) yazılmaz (`-map_metadata -1 -map_chapters -1`).
  Aynı araç yorum videolarının temizlenmesinde de kullanılır
  (`packages/db/src/media-clean.ts`).
- **Sıra:** `videos` tablosundaki `processing` satırları
  (`packages/db/src/video-jobs.ts` › `nextVideoJob`, `finishVideoJob`).
  İşleyici aynı anda bir video hazırlar; panelin istek ucundan başlatılır:
  video kaydedilince (`icerik/video`), **Yeniden hazırla** ile
  (`icerik/video-yeniden`) ve Videolar ekranı açılınca sırada video varsa
  (`icerik/video-isleyici`; sunucu yeniden başladıysa yarım kalanlar).
- **Adımlar:** orijinal depodan geçici klasöre kopyalanır, 1080p ve 720p
  sürüm ve kapak karesi hazırlanır, depoya yazılır, satır `ready` olur ve
  orijinal silinir; site yenileme ucuyla yenilenir (`REVALIDATE_SECRET`;
  `refreshSite` istek bittikten sonra çalışan işte etkisizdir; anahtar
  yoksa en geç bir dakika). Hata ya da 2 saati aşan komut
  (videonun incelenmesi, her sürüm ve kapak ayrı komuttur; sınır komut
  başınadır): `failed`.
  Satır bu arada değiştiyse (yeni dosya, silme) sonuç yazılmaz.
- **Kaynak ihtiyacı:** Hazırlama işlemciyi yoğun kullanır (1 dakikalık 4K
  video birkaç dakika sürebilir; site çalışmaya devam eder). Geçici klasöre
  (`/tmp`) en büyük videonun birkaç katı boş alan gerekir. Depoda her video
  için yalnızca 1080p ve 720p sürüm ve kapak kalır (dakikası yaklaşık
  60–90 MB).
- **Birden fazla sunucu** çalışırsa aynı video iki sunucuda birden
  hazırlanabilir (sonuç aynıdır); o zaman iş tek sunucuya verilmeli.

---

## 13. Haritalar ve bağlantılar

**Bayi ve servis haritası** (Yetkili Bayi ve Servis Ağı sayfası, ürün
sayfasındaki "Stoktaki Bayileri Gör" ve Force sayfasındaki "Bayi Bul"):

- **Leaflet** kütüphanesi ve **OpenStreetMap** harita döşemeleri
  (`https://{s}.tile.openstreetmap.org/…`). Anahtar gerekmez; haritada
  OpenStreetMap atfı yazar.
- Bayilerin konumu paneldeki enlem/boylamdan gelir.
- Her bayide **Yol tarifi** Google Haritalar'da açılır
  (`https://www.google.com/maps/dir/?api=1&destination=<enlem>,<boylam>`).
- **Not:** OpenStreetMap'in genel döşeme sunucusu yoğun ticari kullanım için
  önerilmez. Ziyaretçi sayısı artarsa ticari bir döşeme sağlayıcısına
  geçilmesi değerlendirilmeli; yalnızca döşeme adresi değişir.

**Ofis haritası** (İletişim sayfası):

- Google Haritalar **gömme** (iframe) ile gösterilir; adres metninden
  oluşturulur, anahtar gerekmez. Harita sayfa kaydırılınca yüklenir.
- **Yol Tarifi Al** Google Haritalar'da açılır.
- Ofis adresleri ve telefonları panelden girilir (Mağaza Ayarları › Şirket
  ve İletişim, K-105); yardımcılar `apps/zenweld-web/src/lib/contact.ts`.

Kod: `apps/zenweld-web/src/components/dealers/DealerMap.tsx`,
`apps/zenweld-web/src/components/dealers/DealerFinder.tsx`,
`apps/zenweld-web/src/lib/contact.ts`.

**Telefon, WhatsApp, e-posta ve sosyal medya:** Bunlar servis değil,
bağlantıdır; anahtar gerekmez.

| Bağlantı | Nerede | Biçim |
|---|---|---|
| Telefon | Bayiler, satış temsilcileri, İletişim | `tel:+90…` (boşluksuz) |
| WhatsApp | Bayiler (WhatsApp numarası varsa), satış temsilcileri | `https://wa.me/<ülke kodu dahil rakamlar>` |
| E-posta | Satış temsilcileri, İletişim | `mailto:` |
| Instagram, YouTube, LinkedIn, TikTok | Alt bilgi | Panelde Mağaza Ayarları › Şirket ve İletişim'de girilen adresler (K-105); boş olan gösterilmez |
| Kargo takip | Müşterinin ve panelin sipariş detayı | Firmanın takip adresi, `{takip}` yerine takip numarası (K-105) |

**Paylaşım önizlemesi:** WhatsApp, LinkedIn ve X'te paylaşılan sayfada
başlık, açıklama ve görsel çıkar (Open Graph ve Twitter Card etiketleri).
Görselin tam adresi site adresinden üretilir; bu yüzden
`NEXT_PUBLIC_SITE_URL` doğru olmalı, yoksa önizleme boş çıkar.

---

## 14. Kullanılan kütüphaneler

Dışarıya bağlanmayan, sitenin içinde çalışan başlıca kütüphaneler:

| Kütüphane | Ne için |
|---|---|
| Next.js 16, React 19 | Site ve panel |
| Tailwind CSS 4 | Biçim |
| lucide-react | Simgeler |
| Leaflet | Bayi haritası |
| MiniSearch | Site içi arama (tarayıcıda; Türkçe karakter sadeleştirme ve eş anlamlılarla) |
| read-excel-file | Stok dosyası (.xlsx) okuma; CSV kendi okuyucumuzla |
| @fontsource (Inter, Barlow Condensed) | Yazı tipleri sitenin kendi sunucusundan gelir; Google Fonts'a istek gitmez |
| sharp | Derleme öncesi logo kırpma |
| ESLint (eslint-config-next) | Kod denetimi; yalnızca geliştirirken ve derlemeden önce çalışır (`npm run build` önce bunu çalıştırır), siteye girmez |
| Vitest | İş kuralları testleri; yalnızca geliştirirken çalışır, siteye girmez |
| Playwright | Tarayıcı testleri; yalnızca geliştirirken çalışır, siteye girmez |
| @node-rs/argon2 | Şifre özeti (argon2id); yalnızca sunucuda (`packages/auth/src/server`) |
| imapflow, mailparser | Posta kutusunu okuma (IMAP) ve e-postayı çözme; yalnızca sunucuda (`packages/db/src/mailbox.ts`; K-116) |
| Drizzle ORM, pg | Veritabanı tabloları ve bağlantısı (`packages/db`); `npm run db:*` komutları, veritabanı testleri ve veritabanı modundaki site kullanır |
| drizzle-kit, tsx | Geçiş betiklerini üretme, tablo görüntüleyici (`npm run db:studio`) ve komutları çalıştırma; yalnızca geliştirirken çalışır, siteye girmez |

Sürümler: `apps/zenweld-web/package.json`, kök `package.json`.

---

## 15. Henüz bağlanmayanlar

Canlıya çıkmadan ya da ileride bağlanması gereken servisler. Ayrıntılı iş
listesi [YAPILACAKLAR.md](YAPILACAKLAR.md)'dedir.

| Konu | Bugün | Gereken |
|---|---|---|
| **Google Maps (yol ücretinin km'si)** | Yok; seçildi (KARARLAR K-150) | Teknik servisin yol ücreti için müşterinin adresi ile servis noktası arasındaki karayolu mesafesi (adres bulma + rota; kurallara uyan en kısa rota, gidiş-dönüş; K-146). Google Cloud hesabı ve ödeme bilgisi (ayda 10.000 adres bulma ve 10.000 rota ücretsiz); anahtar yalnızca sunucuda ortam değişkeni olur. Modülün 5. aşamasında ([TEKNIK-SERVIS.md](TEKNIK-SERVIS.md)) |
| **Canlı sunucu ve veritabanı** | Veritabanı modu hazır, yayındaki site demo modunda | Sunucunun ve PostgreSQL'in kurulması, tabloların (`db:migrate`) ve verinin (`db:yukle canli`) yüklenmesi, ilk yönetici (`yonetici:olustur`) |
| **SAP Business One (depo stoğu)** | Okuma işi hazır, SAP yerine deneme dosyasını okuyor (`/api/sap/stok`, `SAP_STOK_DOSYASI`) | SAP ekibinin hazırladığı "kullanılabilir stok" görünümünü (`AVAILABLE_STOCK`, ad kesinleşmedi) okuyan bağlantı parçası (KARARLAR K-82, K-84). Bağlantı yolu (Service Layer ya da veritabanına salt okunur kullanıcı) ve görünümün kolonları SAP ekibinden gelecek; bağlantı bilgileri yalnızca sunucuda ortam değişkeni olur. Zamanlayıcının seçilen sunucuda kurulması |
| **SAP Business One (seri numaraları)** | Okuma işi hazır, SAP yerine deneme dosyasını okuyor (`/api/sap/seri`, `SAP_SERI_DOSYASI`, `machine_serials`; K-132). Panelde Teknik Servis › Seri Numaraları | SAP ekibinin SAP veritabanında hazırlayacağı satış kayıtları görünümünü (view) okuyan bağlantı parçası (`packages/db/src/serials.ts` › `SerialReadSource`). Görünümde alıcının türü (bayi / son kullanıcı) de gelir. Görünümde site sipariş numarası da istenir (şart; K-158). Görünümün adı ve kolonları ve geçmiş satışların kapsamı SAP ekibinden öğrenilecek; bağlantı bilgileri yalnızca sunucuda ortam değişkeni olur. Zamanlayıcının seçilen sunucuda kurulması |
| **SAP Business One (satış siparişi)** | Aktarım sırası ve iş hazır, SAP yerine deneme dosyasına yazıyor (`/api/sap/siparis`, `SAP_SIPARIS_DOSYASI`, `sap_order_exports`; K-108). Panelde sipariş detayında SAP Aktarımı kutusu | Siparişi SAP'a satış siparişi olarak yazan aktarıcı parça (KARARLAR K-84; `packages/db/src/sap-orders.ts` › `SapOrderExporter`). SAP'ın sipariş API'si (ör. `SALES_ORDER`), cari, KDV, kargo, kupon ve vade farkının SAP'ta nasıl yazılacağı, site sipariş numarasının yazılacağı alan (K-158) ve bağlantı bilgileri SAP ekibinden gelecek ([YAPILACAKLAR.md › Şirketten öğrenilecekler](YAPILACAKLAR.md#2-şirketten-öğrenilecekler-kişiye-göre) › SAP danışmanı); bilgiler yalnızca sunucuda ortam değişkeni olur. Zamanlayıcının seçilen sunucuda kurulması. SAP'a geçmiş siparişin iptali ve iadesi ayrıca konuşulur |
| **Dosya deposu** | Demo modunda görseller kaydın içinde, belgeler tarayıcıda. Veritabanı modunda dosya deposu parçası hazır (K-108): `DOSYA_KLASORU` ayarlıysa panelde görsel ve belge sunucunun diskine yüklenir, `/dosya/…` adresinden sunulur; ayarlı değilse adres girilir (K-101, K-104) | Deponun yeri ve yedeği BT ile kesinleşir (sunucunun diski ya da S3 uyumlu nesne deposu). Nesne deposu seçilirse onun parçası eklenir (`packages/db/src/file-storage.ts` › `FileStorage`). Kullanılmayan dosyaların temizliği |
| **Ödeme kuruluşu** | Temsili (para çekilmez) | [Kartla ödeme](#kartla-ödeme) › Canlı için gerekenler |
| **E-posta servisi** | Kodu hazır; anahtar yok, hiçbir e-posta gitmiyor | Resend kurulumu ve `zenweld.com`'un doğrulanması ([9](#9-formlar-ve-e-posta)); şifre sıfırlama ve panelden yazılan e-postalar da buna bağlı |
| **Posta kutusu** | Okuma işi hazır (IMAP, deneme klasörü); bağlı kutu yok | info@zenweld.com'un sağlayıcısı (BT); IMAP bilgileri ya da sağlayıcının parçası (Microsoft Graph, Gmail API); zamanlayıcı ([Posta kutusu](#posta-kutusu)) |
| **Müşteriye e-posta** | Şifre sıfırlama ve servis talebi alındı (veritabanı modu) | Sipariş onayı ve sözleşme kopyası (zorunlu), havale hatırlatması, kargoya verildi, teslim edildi |
| **Bülten** | Kayıt kutusu var, hiçbir yere gitmez; Panel › E-posta'da Bülten sekmesi (adresler) var | Abone listesi (sıradaki adım), İYS kaydı ve abonelikten çıkma bağlantısı; kampanya e-postası |
| **Analitik** (ziyaret, dönüşüm, sepette bırakılan) | Yok | Google Analytics vb.; çerez onayına bağlı yüklenmeli ve adresleri güvenlik politikasına (CSP) eklenmeli. Çerez ayarları penceresine analiz/pazarlama kategorileri eklenmeli |
| **e-Arşiv / e-Fatura** | Yok | Muhasebe yazılımı ya da entegratör |
| **Kargo** | Takip numarası elle girilir; firmaya takip sayfasının adresi girilince müşteri ve panelde takip bağlantısı (`carriers.tracking_url`, KARARLAR K-105) | İsteğe bağlı, firma API verirse: etiket oluşturma, durum ve teslim bilgisinin firmadan okunması; firma başına sunucuda bağlantı parçası, anahtar ortam değişkeninde ([YAPILACAKLAR.md](YAPILACAKLAR.md) › Online satış 8) |
| **ETBİS ve MERSİS** | MERSİS no panelden girilir, sözleşmelere yazılır (K-105); ETBİS yok | Ticaret Bakanlığı kaydı; gerçek MERSİS no |
| **Zamanlanmış görevler** | SAP işleri ve posta kutusu okuma uçta hazır; havale iptali sayfa açılınca çalışıyor | Zamanlayıcının kurulması; havale süresi dolan siparişleri iptal; işlem kaydının 2 yıldan eskisini silme (`purge_audit_log()`); kampanya başlangıç/bitişinde ürün sayfasını yenileme |
| **Bayi B2B uygulaması** | Yok | Ayrı uygulama ([YAPILACAKLAR.md](YAPILACAKLAR.md)) |
| **Doğrulanmış alıcı** | Giriş yapmış her üye | Yorum, üyenin o ürünü satın almasıyla eşleşmeli |
