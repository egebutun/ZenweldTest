# ZENWELD — Kurumsal Site ve Online Mağaza

Zenweld kaynak makineleri ve ekipmanları için kurumsal site, online mağaza ve
yönetim paneli (`/yonetim`). Next.js ile yazılmış tek bir uygulamadır
(`apps/zenweld-web`); ortak kod `packages/` altındadır.

Site iki modda çalışır; ekranlar ve kurallar ikisinde de aynıdır:

- **Demo modu** (varsayılan; yayındaki `vercel.app` adresi bu moddadır):
  veriler tarayıcıda tutulur ve yalnızca o tarayıcıda görünür. Üyelik ve panel
  girişi gerçek güvenlik sağlamaz.
- **Veritabanı modu** (`DATA_SOURCE=database`): bütün veri sunucudaki
  PostgreSQL'dedir; üyelik, sipariş, formlar ve panelin bütün işlemleri
  sunucudadır. Kod hazırdır; canlı sunucu kurulunca site bu modda yayına
  alınır (KARARLAR K-92).

Farkların listesi: [Demo ve veritabanı modu](#demo-ve-veritabanı-modu).

## Yayındaki adresler

| Site | Adres |
|---|---|
| Site | https://zenweld-test-zenweld-web.vercel.app |
| Yönetim paneli | https://zenweld-test-zenweld-web.vercel.app/yonetim |

Her gönderimde (push) Vercel siteyi yeniden derleyip yayınlar; sonuç
GitHub'da commit'in yanında görünür (Vercel ✓ ya da ✗). ✗ ise site önceki
başarılı halinde kalır. Vercel paketleri uygulama klasöründen
(`apps/zenweld-web`) kurar ve kod denetimini (ESLint) çalıştırmaz; denetim
bilgisayarda `npm run build` ile yapılır.

## Belgeler

Sitenin ve panelin bütün özellikleri, kuralları, kararları ve kalan işler
`docs/` klasöründedir. Başlangıç noktası ve belge haritası:
[docs/00-BASLA-BURADAN.md](docs/00-BASLA-BURADAN.md). Bu projede çalışan
Claude oturumlarının kuralları: [CLAUDE.md](CLAUDE.md).

Canlıya kadar kalan bütün işler (sırasıyla, kimi beklediği) ve kararınızı
bekleyenler: [docs/PLAN.md](docs/PLAN.md). Ayrıntıları:
[docs/YAPILACAKLAR.md](docs/YAPILACAKLAR.md) (işler bittikçe boşalır,
sonunda silinir).

---

## Hızlı başlangıç

```bash
# Gereksinim: Node.js 22.12+ (proje Node 22 ile geliştirildi)
# Sunucuda da kurulum geliştirme paketleriyle yapılır (npm ci; --omit=dev değil):
# derleme ve db:migrate, db:yukle, yonetici:olustur komutları onları kullanır.
npm install

# İsteğe bağlı ayarlar (boşken de çalışır); değişkenler .env.example'da anlatılır
cp apps/zenweld-web/.env.example apps/zenweld-web/.env.local

# Site → http://localhost:3000, panel → http://localhost:3000/yonetim
npm run dev:web
```

Panelin ayrı bir adresi yoktur; kendi giriş ekranı ve siteden ayrı oturumu
vardır. Ortam değişkenlerinin tamamı:
[docs/SUNUCU.md](docs/SUNUCU.md) › 2.

## Komutlar

```bash
npm run dev:web     # geliştirme sunucusu (http://localhost:3000)
npm run build       # üretim derlemesi (kod denetimini de çalıştırır; uyarı da durdurur)
npm run typecheck   # TypeScript kontrolü (site, paketler, testler, betikler;
                    # .mjs betikleri başındaki "// @ts-check" ile; sitenin
                    # sunucu kodu (src/lib/server) tarayıcı tipleri olmadan:
                    # apps/zenweld-web/tsconfig.server.json)
npm run lint        # kod denetimi (ESLint; uyarı da hata sayılır)
npm test            # iş kuralları ve belge bağlantıları testleri (tests/unit)
npm run test:e2e    # tarayıcı testleri (tests/e2e; önce npm run build)
                    # ilk kez ya da Playwright sürümü değişince: npx playwright install chromium
npm run test:db     # veritabanı testleri (tests/db; PostgreSQL, ffmpeg ve ffprobe gerekir)
npm run test:e2e:db # sitenin veritabanı modunda tarayıcı testleri (tests/e2e-db)
npm run db:migrate  # tabloları kurar / günceller
npm run db:reset    # bilgisayardaki veritabanını silip tabloları baştan kurar
npm run db:seed     # örnek veriyi boş veritabanına yükler (yalnızca bilgisayarda)
npm run db:yukle    # bugünkü veriyi canlı ya da deneme veritabanına yükler
npm run db:generate # şema değişince yeni geçiş betiği üretir
npm run db:studio   # tabloları tarayıcıda gösterir
npm run yonetici:olustur # veritabanında yönetici hesabı açar / şifresini değiştirir
npm run site:yenile # veritabanındaki değişikliği sitede o anda gösterir
npm run sap:stok    # SAP depo stoğunu beklemeden bir kez okutur
npm run sap:siparis # sıradaki siparişleri beklemeden SAP'a gönderir
npm run sap:seri    # SAP'taki makine seri numaralarını beklemeden bir kez okutur
npm run posta:oku   # posta kutusunu beklemeden okutur; yanıtlar Panel › E-posta'ya girer
```

Veritabanı gerektiren komutların kurulumu aşağıda
[Veritabanı](#veritabanı) bölümündedir.

---

## Demo Hesaplar

| Rol | E-posta / kullanıcı adı | Şifre | Neler görebilir |
|---|---|---|---|
| **Yönetici** | `admin@zenweld.com` | `admin123` | Yalnızca yönetim paneli (`/yonetim`) |
| **Bireysel** | `bireysel@demo.com` | `demo123` | Site: online alışveriş, sipariş takibi, teklif talepleri, favoriler, garanti kayıtları |
| **Kurumsal** | `kurumsal@demo.com` | `demo123` | Bireysel ile aynı; ödemede kurumsal fatura önceden seçili gelir |
| **Merkez Servis** | `merkez` | `servis123` | Yalnızca teknik servis paneli (`/teknik-servis`; Talepler ve Fatura Kontrol dahil); kullanıcı adıyla girilir |
| **Yetkili Servis** | `ostim` | `servis123` | Yalnızca teknik servis paneli (Talepler); Ostim Kaynak Ekipmanları'nın hesabı (ikinci örnek hesap `ege`, aynı şifre; askıya alınmış örnek hesap `kayseri` giremez). Ankara'dan açılan servis talebi bu hesaba düşer |

- Tarayıcı testleri giriş bilgilerini bu tablodan okur; bilgiler başka
  dosyada tutulmaz. Tablonun biçimi değişirse `tests/e2e/yardimci.ts` ›
  `demoAccount` da güncellenmelidir.
- **Test kartı (ödeme ekranı):** `4111 1111 1111 1111`. Son kullanma
  gelecekte bir ay (ör. `12/30`), CVC herhangi 3 hane, kart üzerindeki isim
  herhangi bir ad. Para çekilmez; gerçek kart bilgisi girmeyin.
- Bu hesaplar canlı veritabanına hiç yüklenmez (KARARLAR K-91); canlıda ilk
  yönetici `npm run yonetici:olustur` ile açılır.

---

## Demo ve veritabanı modu

**Demo modunda** uygulama açılınca `packages/data` içindeki örnek veri
tarayıcıya (`localStorage`, belgeler için IndexedDB) yüklenir; panelde ve
sitede yapılan her değişiklik oraya yazılır ve yalnızca o tarayıcıda görünür.
Herkesin göreceği bir değişiklik için örnek veri dosyaları
(`packages/data/src/seed/`) değiştirilir. Örnek veri ya da kayıtların şekli
değişince `packages/data/src/index.ts` › `DB_VERSION` bir artırılır;
artırılınca tarayıcılardaki veri (paneldeki değişiklikler dahil) silinip
yeniden kurulur.

**Veritabanı modunda** kayıtlar sunucudadır; panelde kaydedilen değişikliği
herkes görür, tarayıcıya örnek veri gönderilmez. Tablolar:
[docs/VERITABANI.md](docs/VERITABANI.md); sunucunun işleyişi:
[docs/SUNUCU.md](docs/SUNUCU.md).

| Konu | Demo modu | Veritabanı modu |
|---|---|---|
| Veri | Her tarayıcı örnek veriyle başlar; değişiklik yalnızca o tarayıcıda görünür | Herkes aynı veriyi görür; panelde kaydedilen değişiklik sitede de görünür |
| Üyelik ve panel girişi | Şifre tarayıcıda karşılaştırılır; gerçek güvenlik değildir | Sunucuda: şifre argon2id ile özetlenir, oturum güvenli çerezde (panel 8 saat) |
| Teknik servis paneli (`/teknik-servis`) | Hesaplar ve oturum tarayıcıda; panelde açılan servis hesabı yalnızca o tarayıcıda girer | Sunucuda: ayrı hesap tablosu ve çerez (12 saat); panelde açılan hesap her yerden girer |
| Makine seri numaraları | Örnek kayıtlar; panelde Teknik Servis › Seri Numaraları'nda salt okunur liste. SAP okuması yoktur | Zamanlanmış SAP okumasıyla gelir (bugün deneme dosyası); arka plan verisidir, panelde ekranı yoktur |
| Şifremi unuttum | Aynı mesaj çıkar, e-posta gitmez | Hesap varsa 1 saat geçerli bağlantı e-postayla gider |
| Kartla ödeme | Para çekilmez | Para çekilmez (ödeme kuruluşu bağlanana kadar); tutar, stok ve kupon sunucuda yeniden hesaplanır |
| İşlem Kaydı | Ekran menüdedir, tablo boştur ("Burada listelenecek işlem kaydı yok.") | Paneldeki her işlem listelenir |
| E-posta (yazışmalar, adresler) | Örnek yazışmalar görünür; panelden yazılan e-posta gönderilmez, "Gönderilmedi" olarak bu tarayıcıda kaydedilir. Posta kutusu satırı ve **Şimdi oku** yoktur | Sitenin gönderdiği ve panelden yazılan her e-posta metniyle kaydedilir; posta kutusundan gelen yanıtlar panele alınır (K-116) |
| Mesajlar, Bayilik Başvuruları | Formu gönderen tarayıcının panelinde görünür (K-109) | Sunucudadır; bütün yöneticiler görür |
| Sipariş detayındaki SAP Aktarımı kutusu | Yoktur | Ödemesi kesinleşen siparişte görünür |
| Aynı kaydı iki yönetici düzenlerse | Her tarayıcının kendi kopyası vardır | Sonra kaydeden uyarı alır ("sayfayı yenileyin"), kayıt değişmez |
| Görsel ve belge yükleme | Görsel kaydın içine, belge tarayıcının dosya deposuna yazılır | `DOSYA_KLASORU` ayarlıysa sunucuya yüklenir (`/dosya/…`); değilse adres girilir |
| Favoriler, adresler | Yalnızca o tarayıcıda (favoriler üyeye değil tarayıcıya bağlı) | Üyeye bağlı; başka cihazda da aynısı görünür |
| SAP depo stoğu okuma | Yoktur; depo stoğu örnek veridir | Zamanlayıcıyla okunur (bugün deneme dosyasından) |
| Linki değişen sayfanın eski adresi | Tarayıcı yeni adrese götürür (sunucu bilmez) | Sunucu 301 ile yönlendirir (K-120) |

---

## Veritabanı

Bilgisayarda PostgreSQL 18 kurup siteyi veritabanı modunda açmak için:

```bash
# 1. PostgreSQL 18'i başlatın. Docker ile (yalnızca bu bilgisayardan
#    bağlanılır; ağdaki başka cihazlara açık değildir):
docker compose up -d
#    PostgreSQL 18 bilgisayarda zaten kuruluysa (Postgres.app, Homebrew)
#    Docker yerine bir kez:
#    psql -d postgres -c "CREATE ROLE zenweld LOGIN PASSWORD 'zenweld' CREATEDB"
#    psql -d postgres -c "CREATE DATABASE zenweld OWNER zenweld"
#    psql -d postgres -c "CREATE DATABASE zenweld_test OWNER zenweld"

# 2. Bağlantı adreslerini apps/zenweld-web/.env.local'a yazın:
#    DATABASE_URL=postgres://zenweld:zenweld@localhost:5432/zenweld
#    TEST_DATABASE_URL=postgres://zenweld:zenweld@localhost:5432/zenweld_test
#    (testler bu veritabanını siler; yalnızca bilgisayardaki, adında "test"
#    geçen ve DATABASE_URL'den farklı bir veritabanı kabul edilir)

# 3. Tabloları kurun, örnek veriyi yükleyin, testleri çalıştırın
npm run db:migrate
npm run db:seed
npm run test:db

# 4. Siteyi veritabanıyla açmak için .env.local'a şunları ekleyin
#    (derleme sırasında veritabanı çalışıyor olmalı; adres yoksa derleme durur):
#    DATA_SOURCE=database
#    NEXT_PUBLIC_SITE_URL=http://localhost:3000
npm run build
npm run start --workspace apps/zenweld-web
```

- **Giriş:** `db:seed` demo hesaplarını da yükler (şifreler güçlü özetle);
  yukarıdaki tablodaki bilgilerle girilir. Örnek veri bu sürümden önce
  yüklendiyse demo hesaplara girilemez; veritabanı baştan yüklenir
  (aşağıda: Baştan yüklemek).
- **Tablolara bakmak:** `npm run db:studio` tabloları tarayıcıda Excel gibi
  gösterir (https://local.drizzle.studio; veri bilgisayardan çıkmaz).
  TablePlus, Postico ya da DBeaver ile de bağlanılabilir (`DATABASE_URL`'deki
  bilgilerle).
- **Değişikliği beklemeden görmek:** Panel kaydı sayfaları kendisi yeniler.
  Veritabanında elle (ör. `db:studio`'da) yapılan değişiklik en geç bir
  dakikada görünür. Beklemeden görmek için `.env.local`'a
  `REVALIDATE_SECRET=<en az 32 karakterlik bir değer>` yazıp siteyi başlatın, değişiklikten
  sonra `npm run site:yenile` çalıştırın. Yalnızca bir türü yenilemek için:
  `npm run site:yenile -- katalog` (türler: katalog, depo-stogu, stok,
  bayiler, yorumlar, icerik).
- **Baştan yüklemek:** `npm run db:reset`, sonra `npm run db:seed`.
- **Veritabanı modunun tarayıcı testleri:** `npm run test:e2e:db` kendi
  test veritabanını sıfırlayıp örnek veriyi yükler, siteyi ayrı bir
  klasöre (`.next-db`) derler, 3100 portunda açıp sayfaları, satın almayı ve
  panelin ekranlarını dener. Demo derlemesi (`.next`) etkilenmez. Veritabanı
  `test:db`'ninkinden ayrıdır (`TEST_E2E_DATABASE_URL`; boşsa
  `TEST_DATABASE_URL`'deki adın sonuna `_e2e` eklenir, ör. `zenweld_test_e2e`;
  yoksa oluşturulur); ikisi aynı anda çalışabilir.
- **Testler gerçek servislere dokunmaz:** iki tarayıcı testi de açtığı
  siteye `.env.local`'daki e-posta, posta kutusu ve ödeme anahtarlarını ve
  site adresini boş verir. Demo testleri veritabanı moduyla yapılmış
  derlemede başlamaz (`DATA_SOURCE= npm run build` ile yeniden derlenir).
- **Tek teste daraltma unutulursa:** `it.only`, `test.only` gibi bir işaret
  kalırsa test turu "geçti" demez, hata verir.
- **Şema değişince:** tablolar `packages/db/src/schema/`'dadır;
  `npm run db:generate` yeni geçiş betiği üretir
  (`packages/db/migrations/`). Çalışmış betik değiştirilmez.
- **Sürüm:** Hedef PostgreSQL 18 (testler 18'de); 16 ve 17'de de çalışması
  beklenir (KARARLAR K-81).
- `docker-compose.yml`'deki kullanıcı adı ve şifre yalnızca bilgisayardaki
  veritabanı içindir; sunucunun bağlantı adresi yalnızca sunucuda ortam
  değişkeni olarak durur.

### Canlı ve deneme veritabanına veri yükleme

`DATABASE_URL` o veritabanını gösterirken önce `npm run db:migrate`, sonra
`npm run db:yukle canli` (ya da `deneme`). Site bu iki komutun arasında
açılmaz: tablolar boşken ayarlar ve katalog boş okunur; açıldıysa
yüklemeden sonra `npm run site:yenile` ile yenilenir. Canlıya bir kez, boş veritabanına
çalıştırılır; sonrasında veri panelden girilir (KARARLAR K-170). Varsayılan
olarak yalnızca eksik kayıtlar eklenir; `guncelle` eklenirse paneldeki değişikliklerin üzerine
yazılır. Üyeler ve satış hareketleri hiç yüklenmez, hiçbir kayıt silinmez;
bilgisayar dışındaki veritabanına yüklemeden önce adı yazılarak onay verilir.
Canlıya depo stoğu da yüklenmez; ilk SAP okumasıyla gelir (K-122).
Ürün, haber, etkinlik ve ana sayfa görselleri önce dosya deposuna kopyalanır,
kayıtlara depo adresi yazılır; bu yüzden dosya deposu tanımlı olmalıdır
(`DOSYA_KLASORU`), değilse komut hiçbir şey yüklemeden durur.
Neyin nereye yüklendiği: KARARLAR K-91, K-122 ve
[docs/SUNUCU.md](docs/SUNUCU.md) › 5.

### Yönetici hesabı

`npm run yonetici:olustur` veritabanında yönetici hesabı açar: e-posta, ad,
soyad, telefon ve şifre sorar (şifre ekranda görünmez, en az 8 karakter).
Aynı komut var olan yöneticinin şifresini değiştirir; çok fazla yanlış
denemeyle kilitlenen yöneticinin kilidini de (her adreste) açar ve açık
oturumlarını kapatır.

### SAP stok okuma

SAP bağlanana kadar depo stoğu bir CSV dosyasından okunur. `.env.local`'a
`CRON_SECRET=<en az 32 karakterlik bir değer>` ve
`SAP_STOK_DOSYASI=../../packages/db/deneme/sap-stok.csv` yazıp siteyi
başlatın; `npm run sap:stok` dosyayı okutur ve kaç kalemin değiştiğini yazar.
Dosyada bir kalemin miktarını 0 yapıp komutu tekrar çalıştırın: o ürün
sayfada hemen STOKTA YOK olur. Dosyada olmayan kalem stoktan çıkar; hatalı
dosyada son stok kalır. Sunucuda bu iş 15 dakikada bir zamanlayıcıyla
çalışır ([docs/SUNUCU.md](docs/SUNUCU.md) › 3).

### SAP sipariş aktarımı

SAP bağlanana kadar SAP'a aktarılan siparişler bir dosyaya yazılır.
`.env.local`'a `CRON_SECRET=<en az 32 karakterlik bir değer>` ve
`SAP_SIPARIS_DOSYASI=/tmp/zenweld-sap-siparisler.jsonl` (depo dışında bir
yol) yazıp siteyi başlatın. Kartla bir sipariş verin ya da panelde havale
siparişine **Ödeme Alındı** deyin; `npm run sap:siparis` siparişi dosyaya bir
satır olarak yazar ve panelde sipariş detayındaki SAP Aktarımı kutusu
"Aktarıldı" olur. Sunucuda bu iş birkaç dakikada bir çalışır.

### SAP seri numarası okuma

Satılmış makinelerin seri numaraları SAP satış kayıtlarından okunur
(KARARLAR K-132; [docs/TEKNIK-SERVIS.md](docs/TEKNIK-SERVIS.md)). SAP
ekibi SAP'nin veritabanında satış kayıtlarının görünümünü (view)
hazırlayana kadar okuma işi bir deneme dosyasını okur. `.env.local`'a
`CRON_SECRET=<en az 32 karakterlik bir değer>` ve
`SAP_SERI_DOSYASI=../../packages/db/deneme/sap-seri.csv` yazıp siteyi
başlatın; `npm run sap:seri` dosyayı okutur ve kaç kaydın eklendiğini
yazar. Kayıtlar sistemin arka plan verisidir; veritabanı modunda panelde
ekranı yoktur, `npm run db:studio`'da `machine_serials` tablosunda görünür.
Okuma kayıt silmez; hatalı dosyada kayıtlara dokunulmaz. Sunucuda bu iş saatte bir zamanlayıcıyla çalışır
([docs/SUNUCU.md](docs/SUNUCU.md) › 3).

### Posta kutusu

Panel › E-posta'ya gelen yanıtlar sitenin posta kutusundan okunur
(KARARLAR K-116). Posta kutusu bağlanana kadar `.eml` dosyalarının durduğu
bir klasörle denenir: `.env.local`'a `CRON_SECRET=<en az 32 karakterlik bir değer>` ve
`POSTA_KLASORU=/tmp/zenweld-posta` (depo dışında bir klasör) yazıp siteyi
başlatın. Klasöre konusunda bir kayıt numarası (ör. `SRV-2026-0001`) geçen
bir `.eml` dosyası koyup `npm run posta:oku` çalıştırın ya da panelde
E-posta › Yazışmalar'da **Şimdi oku**'ya basın: e-posta o talebin
yazışmalarına girer. Gerçek posta kutusu `IMAP_HOST`, `IMAP_USER`,
`IMAP_PASSWORD` ile bağlanır ([docs/SUNUCU.md](docs/SUNUCU.md) › Posta
kutusu). Sunucuda bu iş 5 dakikada bir çalışır.

### Panelden dosya yükleme

Veritabanı modunda panelde görsel ve belge yüklemek için `.env.local`'a
`DOSYA_KLASORU=/tmp/zenweld-dosyalar` (depo dışında bir klasör) yazıp siteyi
başlatın. Yüklenen dosyalar o klasöre yazılır ve sitede `/dosya/…`
adresinden açılır. Tanımlı değilse panelde dosya yerine adres girilir
([docs/IS-KURALLARI.md](docs/IS-KURALLARI.md) › 23).

---

## Proje yapısı

```
ZenweldTest/
├── apps/zenweld-web/      Site ve panel (Next.js)
│   ├── src/app/(site)/    Sitenin sayfaları
│   ├── src/app/yonetim/   Yönetim paneli
│   ├── src/app/teknik-servis/  Teknik servis paneli (yetkili servisler ve merkez servis; docs/TEKNIK-SERVIS.md)
│   ├── src/app/api/       Sunucu uçları (formlar, sipariş, panel işlemleri, SAP)
│   ├── src/components/    Ekran parçaları
│   ├── src/lib/           Sayfa kodları; lib/server/ yalnızca sunucuda çalışır
│   ├── src/proxy.ts       İstek kontrolü (eski linklerin 301'i)
│   └── public/images/     Ürün fotoğrafları (products/), kategori ve grup kartları (categories/), ana sayfa (home/, hero/), Force (force/), haber ve etkinlik (news/, events/), logo (brand/)
├── packages/
│   ├── data/              Kayıt tipleri, ortak kurallar (fiyat, kupon, stok…), örnek veri (seed/)
│   ├── db/                Veritabanı: şema, geçiş betikleri, sunucu işlemleri, komutlar
│   ├── store/             Demo modunda tarayıcıdaki veri (localStorage)
│   ├── auth/              Üyelik, panel ve teknik servis girişi (demo: tarayıcı; veritabanı modu: sunucu)
│   ├── i18n/              Sitenin metinleri (tr.ts; K-196)
│   ├── utils/             Biçimlendirme, link üretimi, görsel küçültme
│   └── ui/                Ortak düğme, pencere, form parçaları ve tema
├── tests/                 unit · e2e · db · e2e-db
├── scripts/               Komutların betikleri, sayfa ölçümü, ikon üretimi
├── docs/                  Belgeler
└── docker-compose.yml     Bilgisayarda PostgreSQL 18
```

## Diğer araçlar

- **Sayfa hızı ölçümü:** site açıkken
  `node scripts/sayfa-olcumu.mjs http://localhost:3000` (birden fazla adres
  yan yana ölçülür; `--telefon` ya da `--masaustu` yalnızca birini,
  `--sayfa /yol` yalnızca o sayfayı ölçer). Google'ın üç ölçüsü (en büyük
  içerik, sayfa kayması, kilitlenme) ve sayfa ağırlığı, 12 sayfa türünde,
  telefon ve masaüstünde. Bütün ölçümler ve sonuçlar: [docs/SEO.md](docs/SEO.md)
  › 18.
- **Lighthouse denetimi:** site açıkken
  `node scripts/lighthouse-denetimi.mjs http://localhost:3000` (aynı
  seçenekler). Aynı sayfa türlerini performans, erişilebilirlik, en iyi
  uygulamalar ve SEO başlıklarında puanlar, geçemeyen denetimleri ve hangi
  sayfalarda geçemediklerini yazar. Lighthouse'u `npx` ile indirir;
  tarayıcı `CHROME_PATH` (yoksa Playwright'in Chromium'u). Ölçülen sayfalar
  iki betikte ortak: `scripts/olcum-sayfalari.mjs`.
- **Marka varlıkları:** logo `apps/zenweld-web/public/images/brand/`;
  favicon ve uygulama ikonları
  `apps/zenweld-web/src/app/` (`favicon.ico`, `icon.png`, `apple-icon.png`)
  ve `public/icons/` (`icon-192.png`, `icon-512.png`); manifest
  `src/app/manifest.ts`; Android tarayıcı çubuğu rengi `viewport.themeColor`
  (`src/app/(site)/layout.tsx`, `src/app/yonetim/layout.tsx`). Marka rengi `#B82429`
  (`packages/ui/src/theme.css` › `--color-zw-red-600`). İkonlar hazır
  dosyalardır; değişecekse yeni dosyalar aynı adlarla konur.

## Teknoloji

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind CSS v4 ·
PostgreSQL 18 + Drizzle ORM · MiniSearch · Leaflet + OpenStreetMap ·
lucide-react · ESLint · Vitest · Playwright · npm workspaces.

Bilerek eski sürümde kalanlar (KARARLAR K-87; bekleyenler
[docs/YAPILACAKLAR.md](docs/YAPILACAKLAR.md) › Next.js 16):

- **TypeScript 5.9:** kod denetimi araçları (`typescript-eslint`,
  `eslint-config-next`) TypeScript 7'yi desteklemiyor.
- **ESLint 9:** `eslint-config-next`'in içindeki `eslint-plugin-react`
  ESLint 10'u desteklemiyor.
- **read-excel-file 8.0.3** (sabit): 9.x Excel'i ayrı iş parçacığında
  okuyor, güvenlik başlıkları buna göre değişmeli (docs/SUNUCU.md › Stok Matrisi).
- **Playwright 1.63.0** (sabit): 1.65 bu çalışma ortamında hazır olmayan
  yeni bir Chromium istiyor; başka bilgisayarda
  `npx playwright install chromium` ile kurulur.
- **`@types/node` 22:** sunucu Node 22 kullanıyor.
- lucide-react 1.x'te kaldırılan Instagram, YouTube ve LinkedIn simgeleri
  aynı şekilleriyle `apps/zenweld-web/src/components/common/SocialIcons.tsx`'te.
