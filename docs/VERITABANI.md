# Veritabanı — Kayıtlar, Tablolar ve Alanlar

Bu dosya sitenin ve panelin sakladığı bütün kayıtları tek yerde anlatır: hangi
kayıt türleri var, her birinin tablosu ve kolonları, kolonların anlamı ve
kuralları, kayıtların birbirine nasıl bağlandığı, hangi alanların benzersiz
olduğu ve bir kayıt silinince ne olduğu.

**İki modda nerede durur:**

- **Veritabanı modunda** (`DATA_SOURCE=database`, KARARLAR K-88) bütün
  kayıtlar sunucudaki PostgreSQL tablolarındadır. Site, üyelik, formlar ve
  panelin bütün ekranları bu tablolardan okur ve yazar.
  Tarayıcıya örnek veri gönderilmez; verinin tarayıcı kopyası
  (`zenweld.db.v1`) yazılmaz (tarayıcıda kalanlar:
  [17](#17-tarayıcıda-tutulanlar)).
- **Demo modunda** bütün veri tarayıcıda tek bir JSON nesnesidir
  (`zenweld.db.v1`). Şekli `packages/data/src/types.ts` › `ZenweldDatabase`
  tipidir; her dizisi bir tabloya karşılık gelir. Tablolardan farkları:
  [2](#2-tarayıcıdaki-veri-ile-tablolar-arasındaki-farklar).

Tabloların asıl tanımı koddadır (`packages/db/src/schema/`); bu dosya her
şema değişikliğinde aynı commit'te güncellenir. Tablo listesi ve kolonlar
`npm run test:db` ile bu dosyaya karşı denetlenir.

İlgili dosyalar:

- Sunucunun bu tablolardan nasıl okuyup yazdığı, betikler ve komutlar:
  [SUNUCU.md](SUNUCU.md)
- Fiyat, KDV, kampanya, taksit, sipariş ve garanti hesapları:
  [IS-KURALLARI.md](IS-KURALLARI.md)
- Kayıtların ekranlarda nasıl girildiği: [ADMIN-KULLANIM.md](ADMIN-KULLANIM.md),
  [WEBSITE-KULLANIM.md](WEBSITE-KULLANIM.md)
- Stok dosyasının biçimi: [STOK.md](STOK.md)

---

## İçindekiler

1. [Genel kurallar](#1-genel-kurallar)
2. [Tarayıcıdaki veri ile tablolar arasındaki farklar](#2-tarayıcıdaki-veri-ile-tablolar-arasındaki-farklar)
3. [Katalog](#3-katalog)
4. [Bayiler, online satıcılar ve stok](#4-bayiler-online-satıcılar-ve-stok)
5. [Üyeler ve oturumlar](#5-üyeler-ve-oturumlar)
6. [Teklifler](#6-teklifler)
7. [Siparişler, iadeler ve kuponlar](#7-siparişler-iadeler-ve-kuponlar)
8. [Servis talepleri, garantiler, yorumlar](#8-servis-talepleri-garantiler-yorumlar)
9. [İçerik](#9-i̇çerik)
10. [Ayarlar ve ödeme](#10-ayarlar-ve-ödeme)
11. [Formlar, e-postalar, kayıt numaraları ve değişiklik kaydı](#11-formlar-e-postalar-kayıt-numaraları-ve-değişiklik-kaydı)
12. [Tablo listesi](#12-tablo-listesi)
13. [Açık sorular](#13-açık-sorular)
14. [İlişkiler](#14-i̇lişkiler)
15. [Benzersiz alanlar](#15-benzersiz-alanlar)
16. [Silme kuralları](#16-silme-kuralları)
17. [Tarayıcıda tutulanlar](#17-tarayıcıda-tutulanlar)
18. [Örnek veri ve veri sürümü](#18-örnek-veri-ve-veri-sürümü)
19. [Kullanılmayan alanlar](#19-kullanılmayan-alanlar)

---

## 1. Genel kurallar

**Adlar:** Tablo ve kolon adları küçük harf ve alt çizgiyle yazılır
(`category_id`). Koddaki alan adı kolonun birleşik yazılışıdır
(`first_name` → `firstName`); farklı olanlar tablonun altındaki "Koddaki"
satırında ya da Açıklama sütununda yazar (`position` → `order`).

**(yeni):** Tarayıcıdaki veride (demo modu) olmayan, yalnızca tabloda
bulunan kolon ya da tablo.

**Türler:**

| Ne | Tür | Not |
|---|---|---|
| Kimlik | `text` | Tarayıcıdaki kimlikler aynen taşınır (`p-ultimate-250-mtc`) |
| Tarih ve saat | `timestamptz` | Saat dilimiyle saklanır |
| Yalnızca tarih | `date` | `YYYY-AA-GG`: etkinlik başlangıç/bitişi, garanti bitişi |
| Para | `numeric(12,2)` | Türk lirası; kuruş kayması olmaz. Hangi tutarın KDV dahil, hangisinin hariç olduğu kolon adında yazar (`_ex_vat` = KDV hariç) |
| Oran (%) | `numeric(5,2)` | KDV, komisyon, vade farkı |
| Sabit değer listesi | `text` + `CHECK` | Durum, rol, bölüm gibi. Yeni değer eklemek bir betikle yapılır |
| Ekranda hep birlikte okunan liste | `jsonb` | Teknik özellik satırları, kutu içeriği, öne çıkanlar, görsel listesi, SEO alanları, ayarlar. İçindeki alan adları uygulamadaki gibidir (`fullName`, `ratePercent`); kayıt katmanı dönüştürmeden okur |
| Kimliği ya da kuralı olan her şey | ayrı tablo | Varyantlar, ürün kodları, filtre eşlemeleri, sipariş satırları |

**Zorunlu:** "Kural" sütununda **zorunlu** yazmayan kolon boş bırakılabilir.

**Kimlik (id):**

- Panelde ya da sitede yeni oluşan kayıtta kimliği uygulama verir. Demo
  modunda `<önek>-<zaman><rastgele>` (ör. `p-mvjccq8u1zic2`); veritabanı
  modunda `<önek>-<16 haneli rastgele onaltılık>` (üye `u-<12 hane>`).
  Önekler: ürün `p`, kategori `c`, grup `g`, seçenek tanımı `opt`, haber
  `n`, blog `b`, etkinlik `e`, SSS `f`, yorum `rv`, adres `adr`, teklif `q`,
  sipariş `o`, servis talebi `srv`, garanti `w`, iade talebi `iad`, belge
  `doc`, stok işlemi `si`, kupon `cpn`, kupon kullanımı `cpr`, bayilik
  başvurusu `bas`, mesaj `msg`, yazışma `eml`, ofis `ofis`, banka hesabı
  `ba`, POS `pos`, Hakkımızda listelerinin öğeleri (rakam `st`, kart `of`,
  yıl `yl`, madde `co`, tesis `ts`, fotoğraf `tf`, değer `dg`, soru `sss`),
  üye `u`, bayi
  `d`, online satıcı `r`; satış temsilcisi demoda `sr`, veritabanında
  `rep`. Veritabanında ayrıca ödeme `pay`, kargo kaydı `shp`, kargo firması
  `kargo`.
- Örnek veride kimlikler okunabilir yazılmıştır (`p-ultimate-250-mtc`,
  `d-basak-hirdavat`, `u-admin`).
- Kimlik yalnızca bağlantı içindir, ekranda gösterilmez.

**Tarih ve saat:**

- Tarih-saat alanları ISO 8601'dir (`2026-10-09T09:15:00+03:00`). Sistemin
  oluşturduğu kayıtlar UTC yazar (`…Z`); örnek veri Türkiye saatiyle
  (+03:00) yazılmıştır.
- Gün hesapları Türkiye saatine (Europe/Istanbul) göredir: havalenin son
  ödeme günü, iade süresi, garantinin bitişi ve kayıt numarasının yılı
  (`packages/data/src/orders.ts` › `turkeyDayEnd`, `turkeyYear`; iki modda
  da aynı kod).
- Ekranda tarih ve saat her zaman Türkiye saatiyle yazılır
  (`packages/utils/src/format.ts`); sayfayı önceden hazırlayan sunucu ile
  tarayıcı aynı günü gösterir.

**Para:** Bütün tutarlar Türk lirasıdır (TRY). Hesaplar:
[IS-KURALLARI.md](IS-KURALLARI.md).

**Link (slug) ve eski linkler:**

- Sayfası olan kayıtlarda (ürün, kategori, grup, blog yazısı, haber,
  etkinlik) `slug` adresin son parçasıdır. Yalnızca küçük Latin harf, rakam
  ve tire içerir.
- Link değişince eski adres yeni linke yönlenir. Tabloda eski adresler
  `redirects`'tedir. Tarayıcıdaki veride ürün, blog, haber ve etkinlikte
  `previousSlugs` (yalnızca son parça), kategori ve grupta `previousPaths`
  (tam yol; kategori adresi grubun linkine bağlı olduğu için), seçeneğe
  dönüştürülmüş eski üründe seçeneğin `previousSlugs` alanıdır.
- Yeni link başka bir kaydın eski linkiyse o eski yönlendirme silinir.

**SEO alanları:** Ürün, kategori, grup, blog yazısı, haber ve etkinlikte
`seo` (jsonb): `title` (sayfa başlığı; boşsa otomatik), `description`
(arama sonucu açıklaması; boşsa kısa açıklama ya da özet), `keywords[]`
(site içi arama ve `keywords` etiketi). Bütün alanlar boşsa `seo` hiç
yazılmaz. Sabit sayfaların SEO'su: [`page_seo`](#page_seo--sabit-sayfaların-arama-bilgileri).

**Kopya (anlık görüntü) alanlar:** Sipariş, teklif, iade ve servis
satırlarındaki ürün adı, kodu, seçenek adı ve fiyatı o anın kopyasıdır;
ürün sonradan değişse ya da silinse de değişmez. Siparişin adresleri, fatura
bilgileri ve ödeme bilgileri (POS adı, komisyon oranı) de sipariş anındaki
kopyadır.

**Yayında (`active`):** `active` kapalı olan ürün, blog yazısı, haber,
etkinlik, belge, bayi, online satıcı ve satış temsilcisi sitede görünmez ama
silinmez. Tarayıcıdaki eski blog kayıtlarında alan olmayabilir; yoksa
yayında sayılır.

**Son değişiklik (`updated_at`):** Değiştirilebilen her tabloda
`created_at` ve `updated_at` vardır. Panel bir kaydı açarken `updated_at`'i
de alır; kaydı iki yönetici düzenlerse sonra kaydeden "sayfayı yenileyin"
uyarısı alır, kayıt değişmez (KARARLAR K-99;
[IS-KURALLARI.md › 22](IS-KURALLARI.md#22-panelde-kayıt-düzenleme)).
Tarayıcıdaki veride bu alan yalnızca veritabanı modunda panelin okuduğu
kayıtta doludur.

**Görseller ve dosyalar:**

- Görsel ve belge kolonlarında yalnızca adres durur; dosyanın kendisi
  veritabanına yazılmaz.
- Veritabanı modunda panelde yüklenen görsel ve belge sunucunun dosya
  deposuna yazılır, kolona sitedeki adresi (`/dosya/…`) girer (K-108;
  [SUNUCU.md › Dosya deposu](SUNUCU.md#dosya-deposu)). Depo ayarlı değilse
  yükleme kapalıdır ve adres girilir (`https://…` ya da `/images/…`); sunucu
  yüklenmiş dosya (`data:` adresi) içeren kaydı kabul etmez (K-101, K-104).
- Demo modunda panelden yüklenen görsel kaydın içine `data:` adresi olarak
  yazılır; belgelerin dosyaları tarayıcının dosya deposunda (IndexedDB)
  durur. Bu görseller canlı veri yüklemesiyle taşınmaz. Örnek verideki
  görseller sitenin dosyalarındadır (`/images/…`); canlı ve deneme
  yüklemesinde ürün, haber, etkinlik ve ana sayfa görselleri dosya deposuna
  kopyalanır, kolonlara `/dosya/…` adresi girer (K-91;
  [SUNUCU.md › Veri yükleme](SUNUCU.md#veri-yükleme)).
- Kurallar: [IS-KURALLARI.md › 23](IS-KURALLARI.md#23-yüklenen-dosyalar).

**Gizli bilgiler:** POS API anahtarı ve şifresi ile e-posta servisinin
anahtarı hiçbir tabloda tutulmaz; yalnızca sunucuda ortam değişkenidir.
Kart numarası hiç saklanmaz; siparişte yalnızca son 4 hane durur.

**Silme:** Bağlantılarda silinince ne olacağı kolonun yanında yazar; bütün
liste: [16](#16-silme-kuralları).

- **zincir:** bağlı kayıt da silinir (ör. ürün silinince stok satırları).
- **boşalır:** bağlantı kolonu boşalır, kayıt kalır (ör. ürün silinince
  siparişteki ürün bağı; satırdaki ad ve kod kopyası durur).
- **engeller:** bağlı kayıt varken silinmez (ör. içinde ürün olan kategori).

**Sürüm:** PostgreSQL 18 (KARARLAR K-81). 18'de "engeller" kuralına
takılan silme 23001 (`restrict_violation`) hata koduyla döner; 17 ve
öncesinde 23503 dönerdi. Kayıt katmanı hatayı Türkçe mesaja çevirirken
ikisini de tanır.

**Türkçe büyük/küçük harf:** "Benzersiz (harf duyarsız)" yazan kolonlar
Türkçe kurallarla karşılaştırılır (I/ı, İ/i; "Işık" = "IŞIK", "Isık"
farklı). Veritabanında Türkçe küçük harfe çevrilmiş hali üzerinden benzersiz
dizinle sağlanır (`lower(ad COLLATE "tr-x-icu")`); PostgreSQL'in ICU desteği
gerekir (AWS ve Google Cloud'un PostgreSQL servislerinde vardır).

**Veritabanının yerel ayarı (locale):** Canlı ve deneme veritabanı `C.UTF-8`
ya da `en_US.UTF-8` ile kurulur (testler `C.UTF-8`'de, Docker görüntüsünün
varsayılanı `en_US.UTF-8`); **`tr_TR` ile kurulmaz.** Kupon kodu, seri
numarası, e-posta ve yedek parça kodu dizinleri ve karşılaştırmaları
`upper()` / `lower()` kullanır ve kod bunu `i` → `I` sayar; `tr_TR`'de
`upper('i')` `İ` olur, aynı kod iki farklı kayıt sanılır (kod incelemesi
3.11). Türkçe kural gereken yerler yukarıdaki gibi açıkça `tr-x-icu` ister.

---

## 2. Tarayıcıdaki veri ile tablolar arasındaki farklar

Demo modunda veri tarayıcıda tek bir nesnedir (`ZenweldDatabase`) ve
çoğunlukla tabloya birebir gider. Farklı olanlar:

| Tarayıcıdaki veride | Veritabanında | Neden |
|---|---|---|
| Kategori gruba linkle bağlı (`group`) | `categories.group_id` | Grubun linki değişince bağ bozulmasın |
| Ürün kategoriye linkle bağlı (`categorySlug`); servis talebi ve garanti de | `category_id` | Aynı neden |
| Üründe, kategoride ve grupta `section` | Yalnızca grupta; kategori ve ürün grubundan alır | Tek yerde dursun, çelişmesin |
| `previousSlugs`, `previousPaths` (ürün, varyant, kategori, grup, blog, haber, etkinlik) | `redirects` tablosu | Eski adresler tek tabloda; "yeni link başka kaydın eski linkiyse o yönlendirme silinir" kuralı kendiliğinden sağlanır |
| Ürün kodu ve varyant kodlarının tek havuzda benzersizliği (panel denetler) | `sku_codes` tablosu | İki tabloya yayılan kural veritabanında da sağlansın |
| Ürünün `options` nesnesi | `product_options`, `product_variants`, `product_variant_values` | Varyant kodu, stok ve sepet varyanta bağlanıyor |
| Ürünün `filterValues` nesnesi | `product_filter_values` | Filtre ya da değer silinince ürünlerdeki işaret de kalksın |
| Kategorinin `optionIds` ve `filters` listeleri | `category_option_definitions`, `category_filters`, `category_filter_values` | Aynı neden |
| Ürünün `discount` nesnesi | `products.discount_*` kolonları | Ana sayfadaki kampanya listesi sorgulanabilsin |
| Siparişin `payment`, `shipment` nesneleri | `orders` kolonları, `shipments` | Havale süresi, ödeme ve kargo tarihleri sorgulanabilsin; iade gönderisi de tutulabilsin |
| Siparişin `history` listesi | `order_status_history` | Kimin değiştirdiği de yazılsın |
| `settings.shop.pos`, `settings.shop.bankAccounts`, `settings.shop.carriers` (metin listesi) | `payment_pos`, `bank_accounts`, `carriers` | Siparişler POS'a bağlanıyor; takip bağlantısı verilebilsin |
| `about` nesnesi | `about_page` (tek satır) | — |
| `recordCounters` | `record_counters` | Aynı anda gelen iki kayıt aynı numarayı almasın |
| Kuponun `productIds`, `categoryIds`, `customerEmails` listeleri | `coupon_targets`, `coupon_customers` | Silinen ürün ve kategori kupondan da çıksın; e-postayla arama yapılabilsin (K-85, K-86) |
| Favoriler ve oturum tarayıcıda | `favourites`, `sessions` | Üye başka cihazda da görsün; oturum sunucuda tutulur (K-94, K-96) |
| İletişim, bayilik ve ürün destek formları: isteğe bağlı `dealerApplications`, `supportMessages` listeleri (K-109; eski kayıtlarda yok; örnek veride dört bayilik başvurusu, her durumdan bir, K-176, ve altı örnek mesaj, K-130; formdan gelen kayıt yalnızca formu gönderen tarayıcıda) | `dealer_applications`, `support_messages` | Sahibinin kararı (K-81); panelde bütün yöneticiler görsün (K-100) |
| `warehouseStock` (örnek depo stoğu) | `warehouse_stock`, `sap_sync_runs` | Depo stoğu SAP'tan okunur, okumaların kaydı tutulur (K-82) |
| `emailSettings` (tarayıcıda saklanır ama e-postayı sunucu gönderdiği için gönderimde kullanılmaz) | `email_settings` | Gönderici ve alıcı türe göre panelden değişir (K-116); satırı olmayan tür varsayılan adresi kullanır |
| `emailMessages` (örnek yazışmalar ve panelden yazılan, gönderilmeyen e-postalar) | `email_log`, `mailbox_state` | E-postalar metniyle saklanır, posta kutusundan gelen yanıtlar da girer (K-116) |
| Panel değişikliklerinin kaydı yok | `audit_log` | Sahibinin kararı (K-81) |
| Teknik servis hesapları ve teknisyenler (`serviceAccounts`, `serviceTechnicians`); servis oturumu tarayıcıda | `service_accounts`, `service_technicians`, `service_sessions`, `service_password_reset_tokens` | Giriş, oturum ve şifre sıfırlama sunucuda; şifre özeti tarayıcıya gitmez (K-131) |
| Seri numaraları (`machineSerials`; örnek kayıtlar) | `machine_serials`; okumaların kaydı `sap_sync_runs` | Seri numaraları SAP satış kayıtlarından zamanlanmış işle okunur (K-132). Kaydı en son yazan okuma (`sync_run_id`) ve son değişiklik anı yalnızca tabloda |
| Bayi silinince servis taleplerindeki yetkili servis bağı ve bayilik başvurusundaki bayi bağı **kalır** (talep silinmiş noktada görünür; [PLAN.md](PLAN.md) › Kararlar, demo modu farkı bekliyor) | Bağ boşalır ([16](#16-silme-kuralları) › Bayi) | Demo ile veritabanı modu arasında bilinen silme farkı (K-110); ürün silmedeki fark giderildi (9.4) |

Tarayıcıda kalacaklar (sepet, teklif listesi, çerez tercihi):
[17](#17-tarayıcıda-tutulanlar).

---

## 3. Katalog

### `category_groups` — gruplar

Menüde bölümün altında sol kolondaki gruplar (ör. Kaynak Makineleri).
Koddaki: `categoryGroups`.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `section` | text | zorunlu; `ekipmanlar`, `guvenlik`, `aksesuarlar`, `dolgu-metalleri` | Bölüm; kayıttan sonra değişmez |
| `slug` | text | zorunlu; bölüm içinde benzersiz | Adres: `/<bölüm>/<slug>` |
| `name` | text | zorunlu | |
| `description` | text | | Grup sayfasındaki kısa açıklama; boşsa kategori adlarından üretilir |
| `about_text` | text | | Sayfa altındaki tanıtım metni (biçimli) |
| `image` | text | | Kart görseli |
| `position` | int | zorunlu | Bölüm içindeki sıra (`order`) |
| `code` | text | | Kategori tablosundaki numara ("1.2"); kullanılmıyor ([19](#19-kullanılmayan-alanlar)) |
| `seo` | jsonb | | `{ title, description, keywords[] }` |
| `created_at`, `updated_at` | timestamptz | zorunlu (yeni) | |

Silme: içinde kategori varsa silinmez.

### `categories` — kategoriler

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `group_id` | text | zorunlu; → `category_groups` (engeller) | Tarayıcıdaki veride `group` (grubun linki) ve `section` |
| `slug` | text | zorunlu; bütün sitede benzersiz | Adres: `/<bölüm>/<grup>/<slug>` |
| `name` | text | zorunlu | |
| `description` | text | zorunlu | Kısa açıklama |
| `about_text` | text | | Tanıtım metni (biçimli) |
| `image` | text | | Kart görseli; yoksa kategorinin ilk ürününün fotoğrafı |
| `icon` | text | | Kullanılmıyor |
| `code` | text | | "1.2.3"; kullanılmıyor |
| `position` | int | zorunlu | Grup içindeki sıra (`order`) |
| `seo` | jsonb | | |
| `created_at`, `updated_at` | timestamptz | zorunlu (yeni) | |

Silme: içinde ürün varsa silinmez.

### `category_option_definitions` — kategoride listelenen seçenek tanımları

Bu kategoride ürüne seçenek eklenirken listelenen tanımlar. Koddaki:
`categories.optionIds`.

| Kolon | Tür | Kural |
|---|---|---|
| `category_id` | text | → `categories` (zincir) |
| `option_definition_id` | text | → `option_definitions` (zincir: tanım silinince bağ kalkar) |
| `position` | int | zorunlu |

Anahtar: (`category_id`, `option_definition_id`).

### `category_filters` ve `category_filter_values` — kategori filtreleri

Kategori sayfasındaki filtreler, sırasıyla. Filtreler kategoriye özeldir;
aynı adlı filtrenin değerleri kategoriye göre değişebilir (TIG'de Çalışma
Modu: DC, AC/DC; MIG'de Standart, Puls). Koddaki: `categories.filters`
(KARARLAR K-76).

`category_filters`:

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `category_id` | text | → `categories` (zincir) | |
| `id` | text | zorunlu; kategori içinde benzersiz | Filtrenin ilk adından üretilir (`model-serisi`) ve hiç değişmez; sayfa adresinde kullanılır (`?model-serisi=force`) |
| `name` | text | zorunlu; kategori içinde benzersiz (harf duyarsız) | Ör. "Model Serisi" |
| `position` | int | zorunlu | |

Anahtar: (`category_id`, `id`). Değeri olmayan filtre sitede görünmez.

`category_filter_values`:

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `category_id`, `filter_id` | text | → `category_filters` (zincir) | |
| `id` | text | zorunlu | Değerin ilk adından üretilir (`kompakt`) ve hiç değişmez; aynısı varsa sonuna `-2` eklenir |
| `label` | text | zorunlu; filtre içinde benzersiz (harf duyarsız) | Ör. "Kompakt"; ad düzeltilebilir |
| `position` | int | zorunlu | |

Anahtar: (`category_id`, `filter_id`, `id`).

### `option_definitions` ve `option_values` — seçenek tanımları

Ortak seçenek adları ve değerleri (KARARLAR K-14). Koddaki:
`optionDefinitions`.

`option_definitions`:

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `name` | text | zorunlu; benzersiz (harf duyarsız) | Ör. "Torç Uzunluğu" |
| `position` | int | zorunlu (yeni) | Paneldeki sıra |
| `created_at`, `updated_at` | timestamptz | zorunlu (yeni) | |

Silme: bir üründe kullanılıyorsa silinmez.

`option_values` (koddaki: `values[]`):

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `option_definition_id` | text | → `option_definitions` (zincir) | |
| `id` | text | zorunlu | Değerin ilk adından üretilir (`4-m`) ve **hiç değişmez**; aynısı varsa sonuna `-2`, `-3` eklenir |
| `label` | text | zorunlu; tanım içinde benzersiz (harf duyarsız) | Ör. "4 m"; ad düzeltilebilir |
| `position` | int | zorunlu | Sitede bu sırayla görünür |

Anahtar: (`option_definition_id`, `id`). Silme: bir üründe kullanılıyorsa
silinmez.

### `products` — ürünler

Ürün sayfası: ad, link, marka, kategori, açıklama, fiyat, garanti.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `slug` | text | zorunlu; benzersiz | Adres: `/urun/<slug>` |
| `sku` | text | zorunlu; `sku_codes` ile tek havuzda benzersiz | Ürün kodu (SAP kodu, K-72) |
| `name` | text | zorunlu | Markasız ("Zenweld" yazılmaz) |
| `category_id` | text | zorunlu; → `categories` (engeller) | Tarayıcıdaki veride `categorySlug` (+ `section`) |
| `model_code` | text | | Model kodu (ör. "Z03.01.15"); bugün boş kalır (K-72) |
| `brand` | text | | Marka (ör. "Jasic"); boşsa Zenweld. Arama motorlarına giden ürün bilgisinde kullanılır |
| `short_description` | text | zorunlu (boş olabilir) | |
| `description` | text | zorunlu (boş olabilir) | |
| `price_ex_vat` | numeric(12,2) | zorunlu; ≥ 0 | KDV hariç **normal** (indirimsiz) fiyat |
| `vat_rate` | numeric(5,2) | zorunlu | KDV oranı (%), ör. 20 |
| `currency` | text | zorunlu; yalnızca `TRY` | |
| `discount_percent` | int | 1–90 | Kampanya oranı (`discount.percent`) |
| `discount_starts_at` | timestamptz | | Boşsa hemen (kayıt anında) başlar |
| `discount_ends_at` | timestamptz | başlangıçtan sonra | Boşsa süresiz |
| `images` | jsonb | zorunlu | `[{ url, alt }]`, sırayla; ilki kapak |
| `specs` | jsonb | zorunlu | Teknik özellikler `[{ label, value }]` |
| `in_the_box` | jsonb | zorunlu | Kutu içeriği (metin listesi) |
| `highlights` | jsonb | zorunlu | Öne çıkanlar (metin listesi); ilk 3'ü menü kartında |
| `processes` | text[] | | Kaynak yöntemleri: `MIG`, `MAG`, `TIG`, `MMA`, `PULSE`, `PLAZMA`, `MULTI`. Yalnızca eski Ürün Seçici ve arama kullanır, panelde girilmez; Ürün Seçici yeniden kurulunca kalkar (K-69) |
| `position` | int | | Kategori içindeki sıra (`order`); boş olan sona, eşitler ada göre |
| `manual_url` | text | | Kullanım kılavuzu (PDF) |
| `warranty_months` | int | zorunlu | Garanti süresi (ay) |
| `active` | boolean | zorunlu | Yayında |
| `discontinued` | boolean | zorunlu (varsayılan hayır) | Satıştan kalktı: yayında değilken garanti kaydı, servis talebi ve servis panelindeki elden kayıtta seçilir (KARARLAR K-169; tarayıcıdaki kayıtta `discontinued`) |
| `seo` | jsonb | | |
| `created_at`, `updated_at` | timestamptz | zorunlu | |

- Bölüm (`section`) kategoriden gelir. Teklife açık olup olmadığı da
  bölümden çıkar (K-79).
- Seçeneksiz ürünün kodu ve fiyatı ürün satırındadır; sepet, sipariş ve
  stok satırında `variant_id` boş kalır. Seçenekli üründe her satılan
  kombinasyonun kendi kodu ve fiyat farkı vardır (aşağıda). Seçeneksiz
  ürünün de tek varyantla tutulması önerisi:
  [YAPILACAKLAR.md](YAPILACAKLAR.md) › Ürün seçenekleri.
- **SAP ile eşleşme:** SAP Business One'da standart olarak "ana ürün +
  varyant" yapısı yoktur; her satılabilir kalem ayrı bir kalemdir
  (ItemCode). Eşleşme "varyantın ürün kodu = SAP kalem kodu"dur. Sitede
  türetilen ve SAP'ta olmayan kodlar:
  [YAPILACAKLAR.md](YAPILACAKLAR.md) › Ürün seçenekleri.

Silme: stok satırları, kod eşleştirmeleri, varyantlar, favoriler ve
yönlendirmeleri silinir. Sipariş, teklif, iade, servis, garanti, yorum ve
belgelerdeki bağ boşalır; o kayıtlar kalır.

### Seçenekli ürün: `product_options`, `product_variants`, `product_variant_values`

Bir ürün en fazla 3 seçenek kullanır (ör. Soğutma ve Torç Uzunluğu). Satılan
her kombinasyon (ör. Su Soğutmalı · 8 m) bir **varyanttır**; satılmayan
kombinasyonun varyantı yoktur (KARARLAR K-70). Koddaki: ürünün `options`
nesnesi.

- Seçeneklerin ve değerlerin adı ve sırası tanımdan okunur; ürün yalnızca
  kendine özel olanları tutar.
- Varyantlar ekranda önce birinci seçeneğin, sonra ikincisinin tanımdaki
  değer sırasıyla dizilir.
- Kombinasyonu olmayan seçenek kaydedilmez; aynı kombinasyon bir üründe iki
  kez olamaz.
- Seçenek listesi (tanımlar) değişince varyant kimlikleri yeniden üretilir;
  sıra değişince değişmez.

`product_options` — ürünün kullandığı seçenekler (koddaki:
`options.optionIds`, sayfadaki sırasıyla):

| Kolon | Tür | Kural |
|---|---|---|
| `product_id` | text | → `products` (zincir) |
| `option_definition_id` | text | → `option_definitions` (engeller) |
| `position` | int | zorunlu; 0, 1 ya da 2 (en fazla 3 seçenek); ürün içinde benzersiz |

Anahtar: (`product_id`, `option_definition_id`).

`product_variants` — satılan kombinasyonlar (koddaki: `options.variants`):

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `product_id` | text | → `products` (zincir) | |
| `id` | text | zorunlu | Ürün içindeki kimlik; oluşturulduğu andaki değer kimliklerinden üretilir (`su_8-m`; tek seçenekte değerin kimliği, `4-m`) ve sonra değişmez. Stok, sepet, teklif listesi ve `?secenek=` linki bunu kullanır |
| `combination_key` | text | zorunlu; ürün içinde benzersiz (yeni) | Değerlerin sıralı yazımı: ürünün seçenek sırasıyla `tanım=değer`, `\|` ile (`sogutma=su\|torc-uzunlugu=8-m`); bir kombinasyon bir üründe bir kez |
| `sku` | text | zorunlu; `sku_codes` ile tek havuzda benzersiz | Varyantın ürün kodu |
| `price_delta_ex_vat` | numeric(12,2) | zorunlu; eksi olabilir | Ana fiyata eklenen fark (KDV hariç); toplam eksiye düşemez |
| `spec_overrides` | jsonb | | Yalnızca farklı teknik özellikler; aynı adlı satırın yerine geçer |
| `in_the_box` | jsonb | | Boşsa ürünün kutu içeriği |
| `image` | text | | Ürünün görsellerinden biri; boşsa ürünün fotoğrafları |
| `position` | int | zorunlu (yeni) | |

Anahtar: (`product_id`, `id`). Varyant önceden ayrı bir ürünken kullanılan
linkler `redirects`'te (`variant_id` ile; koddaki
`variants[].previousSlugs`).

`product_variant_values` — kombinasyonun değerleri (koddaki:
`options.variants[].values`, `{ <tanım kimliği>: <değer kimliği> }`):

| Kolon | Tür | Kural |
|---|---|---|
| `product_id`, `variant_id` | text | → `product_variants` (zincir) |
| `option_definition_id` | text | → `product_options` (tanım üründe seçili olmalı) |
| `option_value_id` | text | → `option_values` (engeller: kullanılan değer silinmez) |

Anahtar: (`product_id`, `variant_id`, `option_definition_id`). Varyant
ürünün her seçeneğinden tam bir değer alır; değer o tanımdan olmalıdır.

### `product_filter_values` — ürünün filtre değerleri

Koddaki: `filterValues` (`{ <filtre kimliği>: [<değer kimliği>, …] }`).

| Kolon | Tür | Kural |
|---|---|---|
| `product_id` | text | → `products` (zincir) |
| `category_id`, `filter_id`, `value_id` | text | → `category_filter_values` (zincir: filtre ya da değer silinince işaret kalkar) |

Anahtar: (`product_id`, `filter_id`, `value_id`).

- Bir filtrede birden çok değer olabilir; seçenekli üründe değer ürünün
  tamamı içindir.
- Yalnızca ürünün kendi kategorisinin filtreleri; kayıtta kategoride
  olmayan filtre ve değer silinir. Ürün başka kategoriye taşınınca eski
  kategorinin değerleri silinir.

### `sku_codes` — ürün ve varyant kodlarının tek havuzu (yeni)

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `code` | text | anahtar | Boşlukları atılmış, büyük harfe çevrilmiş kod (tire kalır: `zw-trc mb25` → `ZW-TRCMB25`) |
| `product_id` | text | → `products` (zincir) | |
| `variant_id` | text | zorunlu; boş metin = ürünün kendi kodu | |

Benzersiz: (`product_id`, `variant_id`). Ürün ve varyant kodu kaydedilince
veritabanı bu tabloyu kendisi günceller (tetikleyici); aynı kod ikinci kez
girilemez ([IS-KURALLARI.md › 12](IS-KURALLARI.md#12-ürün-kodları)).

### `redirects` — eski linkler (yeni)

Koddaki: ürün, varyant, blog, haber ve etkinlikteki `previousSlugs`;
kategori ve gruptaki `previousPaths`.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `old_path` | text | anahtar | Eski adres (`/urun/eski-link`, `/ekipmanlar/eski-grup/eski-kategori`) |
| `target_type` | text | zorunlu; `product`, `category`, `group`, `blog`, `news`, `event` | |
| `target_id` | text | zorunlu | |
| `variant_id` | text | | Seçeneğe dönüştürülmüş eski ürün: o seçenekle açılır |
| `created_at` | timestamptz | zorunlu | |

Eski adres yeni bir kaydın linki olunca satır silinir; hedef kayıt
silinince satırları da silinir. Sitede eski adres istenince sunucu bu
tablodan 301 ile bugünkü adrese yönlendirir (`readMovedPaths`; yayında
olmayan ürün, blog, haber ve etkinliğin satırı yönlendirmede kullanılmaz;
KARARLAR K-120).

---

## 4. Bayiler, online satıcılar ve stok

### `dealers` — bayiler

Bayiler sitenin üyesi değildir; sitede bayi girişi yoktur (K-03).

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `name`, `city`, `district`, `address`, `phone`, `working_hours` | text | zorunlu | |
| `whatsapp` | text | | |
| `tax_number` | text | | Bayinin vergi kimlik numarası (VKN; 10 hane, şahıs firmasında 11; sağlaması tutmalı). Panelde girilir; sitede gösterilmez. Seri numarası kaydındaki alıcıyı bayiyle eşler (K-132). Koddaki adı `taxNumber` |
| `lat`, `lng` | numeric(9,6) | zorunlu | Harita konumu |
| `badges` | text[] | zorunlu; `yetkili-satici` (Yetkili Bayi), `yetkili-servis` (Yetkili Servis); en az biri | |
| `retailer_id` | text | benzersiz; → `retailers` (boşalır) | Bayinin online mağazası; bir mağaza en fazla bir bayiye bağlı |
| `force_dealer` | boolean | zorunlu; varsayılan `false` | Force Bayi: Force sayfasındaki haritada görünür; bayi haritalarında "F" harfli işaretle ve listede "Force Bayi" rozetiyle (K-115, K-163) |
| `force_contacts` | jsonb | zorunlu; varsayılan `[]`; en fazla 5 | Force yetkilileri, paneldeki sırayla (K-164): her biri `{ id, name, title, phone, whatsapp?, email?, photoUrl? }`. Ad soyad ve telefon zorunlu. Yalnızca `force_dealer` işaretliyken sitede görünür; işaret kalkınca liste silinmez. Koddaki adı `forceContacts` (`ForceContact`) |
| `active` | boolean | zorunlu | |
| `created_at`, `updated_at` | timestamptz | zorunlu (yeni) | |

### `retailers` — online satıcılar

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `name`, `website_url`, `logo_text` | text | zorunlu | `website_url`: satıcının ana sayfası. `logo_text`: ürün sayfasındaki kutuda görünen yazı; boşsa adın büyük harfi |
| `logo_url` | text | | Kullanılmıyor; logo yerine `logo_text` |
| `is_own_store` | boolean | zorunlu | Zenweld'in kendi mağazası (kırmızı rozetle en başta) |
| `city` | text | | |
| `active` | boolean | zorunlu | |
| `created_at`, `updated_at` | timestamptz | zorunlu (yeni) | |

### Stok tabloları — `dealer_stock`, `retailer_stock`, `stock_imports`, `sku_aliases`

Bayilerin ve online satıcıların panelden yüklenen stok listeleri. Stok
dosyasının biçimi ve kuralları: [STOK.md](STOK.md); panelin bu tabloları
nasıl okuyup yazdığı: [SUNUCU.md › Stok Matrisi](SUNUCU.md#stok-matrisi).

`dealer_stock` — bayinin ürün/varyant başına stoğu. Anahtar: (`dealer_id`,
`product_id`, `variant_id`).

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `dealer_id` | text | zorunlu; → `dealers` (silinince satır da silinir) | |
| `product_id` | text | zorunlu; → `products` (silinince satır da silinir) | |
| `variant_id` | text | zorunlu; varsayılan boş metin | Boşsa satır ürünün bütün varyantları içindir (dosyada ürünün ana kodu geçti) |
| `sku` | text | zorunlu | Dosyadaki kod |
| `quantity` | integer | zorunlu; ≥ 0 | |
| `price` | numeric(12,2) | | KDV dahil; sitede gösterilmez |
| `url` | text | | Yalnızca online mağazası olan bayide: ürünün o mağazadaki sayfası |
| `updated_at` | timestamptz | zorunlu | Stok geçerlilik süresi buna bakar |
| `import_id` | text | → `stock_imports` (boşalır) | Satırı yazan yükleme |

Dizin: adedi 0'dan büyük satırlarda (`product_id`, `updated_at`); ürün
sayfası yalnızca bu satırları okur.

`retailer_stock` — bir bayiye bağlı **olmayan** online satıcının stoğu.
`dealer_id` yerine `retailer_id` (zorunlu; → `retailers`, silinince satır
da silinir); diğer kolonlar, anahtar ve dizin `dealer_stock` ile aynı.
`url` boşsa ürün online satıcı kartında görünmez. Online mağazası olan
bayinin satırları `dealer_stock`'ta durur (`url` dolu); aynı veri iki
tabloya yazılmaz.

`stock_imports` — her dosya yükleme, elle düzeltme ve geri alma. Anahtar:
`id`.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `source_type` | text | zorunlu; `dealer` / `retailer` | |
| `source_id` | text | zorunlu | Bayi ya da satıcı |
| `kind` | text | zorunlu; `file` (dosya) / `manual` (elle) / `revert` (geri alma) | |
| `file_name` | text | | Yüklenen dosyanın adı |
| `file_key` | text | | Orijinal dosyanın depodaki yeri (denetim için); bugün dosya saklanmadığı için boş |
| `note` | text | | Elle düzeltmenin açıklaması |
| `created_at` | timestamptz | zorunlu | |
| `created_by` | text | | İşlemi yapan yönetici |
| `rows`, `matched`, `unmatched`, `invalid` | integer | zorunlu | Okunan, eşleşen, tanınmayan ve hatalı satır sayısı |
| `added`, `changed`, `zeroed` | integer | zorunlu | Stoğa giren, değişen ve stoktan çıkan ürün sayısı |
| `previous` | jsonb | | Geri alma için işlemden önceki stok satırları; yalnızca son 5 dosya yüklemesinde tutulur (K-103) |
| `reverted_at` | timestamptz | | Geri alındığı an |

Dizin: (`source_type`, `source_id`, `created_at` yeniden eskiye).

`sku_aliases` — bayinin kendi ürün kodu → bizim ürün/varyant. Anahtar:
(`source_id`, `code`).

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `source_id` | text | zorunlu | Bayi ya da satıcı |
| `code` | text | zorunlu | Büyük harf, boşluksuz |
| `product_id` | text | zorunlu; → `products` (silinince satır da silinir) | |
| `variant_id` | text | zorunlu; varsayılan boş metin | Boşsa ürünün bütün varyantları |

- Bir kaynakta aynı ürün ve varyant için tek satır olur.
- Sitede "stokta" sayılmak için: adet > 0 ve satır, stok geçerlilik
  süresinden eski değil ([`settings` › `stock`](#settings--ayarlar)).
- Bayinin online mağazası `dealers.retailer_id`'dir (yukarıda).

Silme: bayi ya da satıcı silinince stok satırları, stok işlemleri ve kod
eşleştirmeleri de silinir.

### `warehouse_stock` ve `sap_sync_runs` — Zenweld depo stoğu (SAP) (yeni)

Sahibinin kararı (K-82, K-84): Zenweld deposunun stoğu SAP'tan okunur. SAP
ekibi model başına "kullanılabilir stok" görünümü (view) hazırlıyor (adı
`AVAILABLE_STOCK`, kesinleşmedi). Sunucu bu görünümü 15 dakikada bir okuyup
`warehouse_stock`'a yazar; site ve panel stoğu buradan okur, sayfa açılırken
SAP'a gidilmez (hız, K-83). Okuma işi:
[SUNUCU.md › SAP stok okuma](SUNUCU.md#sap-stok-okuma).

- Ürüne ve seçeneğe SAP kodu üzerinden bağlanır; kimlikle bağlı değildir.
  Eşleşme ve "stokta yok" kuralı:
  [IS-KURALLARI.md › 20](IS-KURALLARI.md#20-zenweld-depo-stoğu).
- Panelden değiştirilmez.
- Demoda örnek veridir (koddaki `warehouseStock`): her SAP kalemine örnek
  adet; ForceArc 280 MMA ve UV-5 ile Ultimate 405 MTS'nin su soğutmalı
  kalemi stoksuzdur (`packages/data/src/seed/warehouse.seed.ts`).
- `npm run db:yukle canli` depo stoğunu yüklemez; canlıda ilk SAP okumasına
  kadar tablo boştur ve ürünler STOKTA YOK görünür (K-122). Deneme
  yüklemesine örnek stok girer.

`warehouse_stock`:

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `sap_item_code` | text | anahtar | SAP kalem kodu (boşluksuz, büyük harf) |
| `item_name` | text | | SAP'taki kalem adı; eşleşmeyen kodu panelde tanımak için |
| `quantity` | numeric(14,3) | zorunlu; ≥ 0 | Kullanılabilir stok (kg ile satılanlar için ondalıklı) |
| `synced_at` | timestamptz | zorunlu | SAP'tan okunduğu an |
| `sync_run_id` | bigint | → `sap_sync_runs` (boşalır) | |

Her başarılı okumada tablo tek işlemde yenilenir: SAP görünümünde artık
olmayan kalem silinir.

`sap_sync_runs`:

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | bigint | anahtar; sırayla artar | |
| `kind` | text | zorunlu; `stock` (depo stoğu), `serials` (makine seri numaraları) | Ne okundu |
| `started_at` | timestamptz | zorunlu | |
| `finished_at` | timestamptz | | |
| `status` | text | zorunlu; `running`, `success`, `failed` | |
| `rows_read` | int | | Okunup yazılan kalem sayısı (aynı kalemin satırları birleşmiş); seri numarası okumasında okunan makine sayısı |
| `error` | text | | Başarısızsa hata |

Okuma başarısız olursa son başarılı stok kullanılmaya devam eder; panel son
başarılı okumanın zamanını gösterir.

### `sap_order_exports` — SAP'a sipariş aktarım sırası (yeni)

Sahibinin kararı (K-84, K-108): site siparişleri SAP'a satış siparişi olarak
yazılır. Ödemesi kesinleşen sipariş buraya `pending` olarak girer: kartla
verilen sipariş verildiği anda, havale siparişi panelde **Ödeme Alındı**
denince. Zamanlanmış iş siparişi SAP'a gönderir; başarısızsa artan
aralarla yeniden dener ([SUNUCU.md › SAP sipariş
aktarımı](SUNUCU.md#sap-sipariş-aktarımı)). Bu tablodan önce ödenmiş
siparişlerin (örnek veri) satırı yoktur; aktarılmazlar.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `order_id` | text | anahtar; → `orders` (silinemez) | |
| `status` | text | zorunlu; `pending`, `sent`, `failed`, `skipped` | Sırada, aktarıldı, aktarılamadı (deneme hakkı bitti), aktarılmadı (gönderilmeden iptal) |
| `attempts` | int | zorunlu; ≥ 0 | Yapılan gönderme denemesi |
| `next_attempt_at` | timestamptz | zorunlu | Sıradaki siparişin en erken gönderileceği an |
| `sap_doc_no` | text | | SAP'ın verdiği belge numarası (deneme aktarıcısında `DENEME-<sipariş no>`) |
| `last_error` | text | | Son hata; atlanan siparişte nedeni |
| `sent_at` | timestamptz | | Aktarıldığı an |
| `created_at`, `updated_at` | timestamptz | zorunlu | |

Dizin: `sap_order_exports_due` (`status`, `next_attempt_at`): işin sıradaki
siparişleri bulması için.

---

## 5. Üyeler ve oturumlar

### `users` — üyeler ve yöneticiler

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `role` | text | zorunlu; `individual` (Bireysel), `business` (Kurumsal), `admin` (Yönetici) | |
| `status` | text | zorunlu; `active` (Aktif), `suspended` (Askıda) | Yeni üye Aktif başlar; onay durumu yoktur (K-34) |
| `email` | text | zorunlu; benzersiz (harf duyarsız) | Küçük harfle saklanır |
| `password_hash` | text | zorunlu | Güçlü özet (argon2id). Demo modunda tarayıcıda basit bir özet (`zw1$…`); veritabanında bu özet kabul edilmez, örnek veri (`db:seed`) argon2id ile yazılır ([SUNUCU.md › Şifre ve oturum](SUNUCU.md#şifre-ve-oturum)) |
| `first_name`, `last_name`, `phone` | text | zorunlu | |
| `company_name`, `tax_office`, `tax_number`, `sector`, `city` | text | | Kurumsal üyede firma bilgileri |
| `newsletter` | boolean | zorunlu | Kayıtta "haber ve kampanya e-postaları" izni |
| `created_at`, `updated_at` | timestamptz | zorunlu (`updated_at` yeni) | |
| `last_login_at` | timestamptz | | Her girişte yazılır |
| `password_changed_at` | timestamptz | (yeni) | Son şifre değişikliği. Şifre değişince üyenin diğer oturumları silinir |
| `email_verified_at` | timestamptz | (yeni) | E-postanın doğrulandığı an (KARARLAR K-184). Boşsa doğrulanmamış: Garantilerim, garanti faturası ve kişiye özel kupon kapalı. `0042` betiği o günkü hesapları doğrulanmış saydı (`created_at`) |

- Yönetici hesapları sitede giriş yapamaz; site hesapları panele giremez.
- En az bir aktif yönetici her zaman kalmalıdır.
- Yanlış şifre sayacı ve kilit hesapta değil, `login_attempts`'tadır
  (K-183; `0041` betiği eski `failed_login_count`, `failed_login_since`,
  `login_locked_until` kolonlarını kaldırdı).

Silme: adresleri, oturumları ve favorileri silinir; sipariş, teklif, servis,
iade, yorum, kupon kullanımı, bayilik başvurusu ve mesajlardaki bağ boşalır;
garanti kayıtları üyeye e-postayla bağlı olduğu için olduğu gibi kalır. Son aktif yönetici silinemez.

### `addresses` — üye adresleri

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `user_id` | text | zorunlu; → `users` (zincir) | Sahibi |
| `title`, `full_name`, `phone`, `city`, `district`, `line` | text | zorunlu | `title`: "Ev", "Atölye" gibi |
| `is_default` | boolean | zorunlu; üye başına tam bir varsayılan | Ödeme sayfasında seçili gelir |
| `created_at`, `updated_at` | timestamptz | zorunlu (yeni) | |

- Üyenin ilk adresi varsayılan olur; varsayılan adres silinirse kalan ilk
  adres varsayılan olur.
- Adresi yalnızca sahibi değiştirebilir.
- Üye başına en fazla 20 adres (K-96). Veritabanı modunda adresler
  sunucudadır.

### `sessions` — oturumlar (yeni)

Demo modunda oturum tarayıcıda; veritabanı modunda site ve panel oturumu
burada ([SUNUCU.md › Şifre ve oturum](SUNUCU.md#şifre-ve-oturum)).

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | Oturum belirtecinin özeti; belirtecin kendisi yalnızca tarayıcının çerezinde durur |
| `user_id` | text | zorunlu; → `users` (zincir) | |
| `scope` | text | zorunlu; `site`, `admin` | Site ve panel oturumu ayrıdır |
| `created_at`, `expires_at`, `last_seen_at` | timestamptz | zorunlu | |
| `ip` | inet | | |
| `user_agent` | text | | |

### `password_reset_tokens` — şifre sıfırlama (yeni)

Veritabanı modunda kullanılır (KARARLAR K-95): `token_hash`
bağlantıdaki anahtarın sha256 özetidir; anahtarın kendisi yalnızca
e-postadadır. Üye başına en fazla bir geçerli bağlantı durur.

| Kolon | Tür | Kural |
|---|---|---|
| `token_hash` | text | anahtar |
| `user_id` | text | zorunlu; → `users` (zincir) |
| `created_at`, `expires_at` | timestamptz | zorunlu |
| `used_at` | timestamptz | Tek kullanımlık |

### `email_verification_tokens` — e-posta doğrulama (yeni)

Veritabanı modunda kullanılır (KARARLAR K-184): `token_hash`
bağlantıdaki anahtarın sha256 özetidir; anahtarın kendisi yalnızca
e-postadadır. Üye başına en fazla bir geçerli bağlantı durur (yenisi
eskilerini siler); 24 saat geçerli, 15 dakikada bir üretilir.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `token_hash` | text | anahtar | |
| `user_id` | text | zorunlu; → `users` (zincir); sıralı | |
| `email` | text | zorunlu | Bağlantının gittiği adres; üyenin bugünkü e-postası değilse bağlantı doğrulamaz |
| `created_at`, `expires_at` | timestamptz | zorunlu | |
| `used_at` | timestamptz | | Tek kullanımlık |

- Şifre sıfırlama bağlantısıyla yeni şifre belirlenince üye doğrulanmış
  sayılır ve bekleyen bağlantıları silinir.

### `login_attempts` — yanlış şifre sayacı (yeni)

Veritabanı modunda site, panel ve teknik servis paneli girişinin yanlış
şifre sayacı ve kilidi (KARARLAR K-94, K-183). Satır hesaba değil, girilen
e-postaya ya da kullanıcı adına bağlıdır: olmayan hesap da aynı sayılır.
Satır başına bir sayaç: hesap + ziyaretçinin adresi; ayrıca hesabın bütün
adreslerdeki toplamı (`ip` = `*`). Kural: [IS-KURALLARI.md](IS-KURALLARI.md)
› 16.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `scope` | text | anahtar; `site`, `admin` (panel), `service` (teknik servis paneli) | Hangi giriş |
| `login` | text | anahtar | Girilen e-posta ya da kullanıcı adı; boşluksuz, küçük harf |
| `ip` | text | anahtar | Ziyaretçinin adresi; bilinmiyorsa boş; `*` hesabın bütün adreslerdeki toplamı |
| `failed_count` | integer | zorunlu; varsayılan 0 | Penceredeki yanlış deneme sayısı (adreste 10., toplamda 50. yanlışta kilit; sayaç sıfırlanır) |
| `failed_since` | timestamptz | | Sayılan ilk yanlış denemenin anı; 15 dakikalık pencere buradan başlar |
| `locked_until` | timestamptz | | Bu ana kadar giriş yapılamaz (bu adresten ya da, `*` satırında, hiçbir adresten) |
| `updated_at` | timestamptz | zorunlu; sıralı | Son yanlış deneme |

- Başarılı giriş yalnızca o adresin satırını siler; toplam (`*`) kalır.
- Şifre değişince (değiştirme, sıfırlama, `yonetici:olustur`, panelde
  servis hesabının şifresi) hesabın bütün satırları silinir.
- Son yanlıştan 15 dakika sonra etkisi kalmayan satırlar her yanlış
  denemede silinir (en çok 100).

### `favourites` — favoriler (yeni)

Veritabanı modunda giriş yapmış üyenin favorileri burada (KARARLAR K-96); giriş yapmamış ziyaretçinin ve demo modunun favorileri
tarayıcıda (`zenweld.favourites.v1`).

| Kolon | Tür | Kural |
|---|---|---|
| `user_id` | text | → `users` (zincir) |
| `product_id` | text | → `products` (zincir) |
| `created_at` | timestamptz | zorunlu |

Anahtar: (`user_id`, `product_id`).

---

## 6. Teklifler

### `quotes` — teklifler

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `code` | text | zorunlu; benzersiz | `TKL-<yıl>-<4 hane>` ([11](#record_counters--kayıt-numaraları)) |
| `user_id` | text | → `users` (boşalır) | Üye gönderdiyse; ziyaretçide boş |
| `status` | text | zorunlu; `new` (Yeni), `reviewing` (İnceleniyor), `sent` (Teklif Gönderildi), `won` (Kazanıldı), `lost` (Kapandı) | |
| `company_name`, `contact_name`, `email`, `phone`, `city` | text | zorunlu | Firma ziyaretçi ve kurumsal üyede zorunlu, bireysel üyede boş olabilir |
| `tax_number` | text | | |
| `payment_preference` | text | zorunlu; `vadeli` (Vadeli), `cek` (Çek), `havale` (Havale/EFT), `belirsiz` (Görüşülecek) | |
| `term_days` | int | | Vadeli ödemede gün: 30, 45, 60, 90 ya da 120 |
| `message` | text | | Müşteri notu |
| `assigned_to` | text | | Panelde atanan satış temsilcisi (serbest metin) |
| `admin_note` | text | | İç not |
| `created_at`, `updated_at` | timestamptz | zorunlu | |

Silme: satırları da silinir; numarası yeniden verilmez.

### `quote_items` — teklif satırları

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `quote_id` | text | → `quotes` (zincir) | |
| `line` | int | zorunlu | Satırın sırası |
| `product_id` | text | → `products` (boşalır) | |
| `variant_id` | text | (yeni) | Seçilen kombinasyon |
| `product_name` | text | zorunlu | Kopya |
| `sku`, `variant_label` | text | | Kopya: teklif anındaki kod (seçenekli üründe seçeneğin kodu) ve seçenek yazısı (ör. "Soğutma: Su Soğutmalı · Torç Uzunluğu: 8 m") |
| `quantity` | int | zorunlu; ≥ 1 | |
| `note` | text | | Kullanılmıyor |

Anahtar: (`quote_id`, `line`).

---

## 7. Siparişler, iadeler ve kuponlar

Siparişi yalnızca üye verir (K-21). Durum akışı ve tutar hesapları:
[IS-KURALLARI.md › 7](IS-KURALLARI.md#7-sipariş-durumları).

### `orders` — siparişler

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `code` | text | zorunlu; benzersiz | `SIP-<yıl>-<5 hane>` |
| `user_id` | text | → `users` (boşalır) | Siparişi veren üye; üye silinse de sipariş kalır |
| `status` | text | zorunlu; `awaiting_payment` (Ödeme Bekleniyor), `preparing` (Hazırlanıyor), `shipped` (Kargoda), `delivered` (Teslim Edildi), `cancelled` (İptal) | |
| `customer_name`, `email`, `phone` | text | zorunlu | Sipariş anındaki kopya |
| `shipping_address` | jsonb | zorunlu | Kopya: `{ fullName, phone, city, district, line }` |
| `invoice` | jsonb | zorunlu | Kopya: `type` `individual` (bireysel: `fullName`, `tcKimlikNo` 11 hane) ya da `corporate` (kurumsal: `companyName`, `taxOffice`, `taxNumber` 10 hane); `address` (teslimat adresiyle aynı biçim) |
| `subtotal` | numeric(12,2) | zorunlu | Ürünler toplamı (KDV dahil, kupon öncesi) |
| `vat` | numeric(12,2) | zorunlu | Ürünlere ödenen tutarın (ürünler toplamı − kupon) içindeki KDV (bilgi; kuruşlu) |
| `shipping` | numeric(12,2) | zorunlu | Kargo (KDV dahil); ücretsizse 0 |
| `installment_fee` | numeric(12,2) | zorunlu | Taksitli ödemede vade farkı |
| `coupon_code` | text | (yeni) | Kopya: kullanılan kupon (koddaki `coupon: { couponId, code, discount }`) |
| `coupon_discount` | numeric(12,2) | zorunlu (yeni) | Kupon indirimi (KDV dahil); kupon yoksa 0 |
| `total` | numeric(12,2) | zorunlu | Müşterinin ödediği toplam: `subtotal − kupon + shipping + installmentFee` |
| `payment_method` | text | zorunlu; `card` (kart), `transfer` (havale/EFT) | |
| `installments` | int | | Kartta taksit sayısı (1 = tek çekim) |
| `card_brand`, `card_program` | text | | "Visa", "Mastercard", "Troy"; Bonus, World… |
| `card_last4` | text | 4 rakam | Kart numarası hiç saklanmaz |
| `pos_id` | text | → `payment_pos` (boşalır) | Çekimin yapıldığı POS |
| `pos_name` | text | | Kopya |
| `commission_percent` | numeric(5,2) | | Kopya: sipariş anında bankanın kestiği oran |
| `paid_at` | timestamptz | | Ödemenin alındığı an |
| `due_at` | timestamptz | | Havalede son ödeme anı; geçerse sipariş iptal |
| `customer_note`, `admin_note` | text | | Müşterinin notu; iç not (yalnızca panelde) |
| `terms_accepted_at` | timestamptz | zorunlu | Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi onayı |
| `request_id` | text | üye içinde benzersiz | Ödeme sayfasının istek kimliği: aynı istek yeniden gelirse (yanıt tarayıcıya ulaşmadı) ikinci sipariş açılmaz, bu sipariş döner (IS-KURALLARI › 4). Kimliksiz gelen istekte boş |
| `created_at`, `updated_at` | timestamptz | zorunlu | |

Koddaki `payment` nesnesi bu kolonlara yazılır. Nesne ya kart ya
havaledir (`OrderPayment` = `CardPayment` | `TransferPayment`): kartta
`method: "card"`, `installments`, `cardBrand`, `cardProgram`, `cardLast4`,
`posId`, `posName`, `commissionPercent`, `paidAt`; havalede
`method: "transfer"`, `dueAt`, `paidAt`. İki yöntemin alanları birlikte
taşınamaz; veritabanından okunurken de yalnızca o yöntemin alanları
alınır. Kargo bilgisi `shipments`'tadır.
Silme: panelde silinmez.

### `shipments` — kargo gönderileri (yeni)

Koddaki: `orders.shipment` (`carrier`, `trackingNumber`, `shippedAt`,
`deliveredAt?`). Siparişin gönderisi ve iadede müşterinin geri gönderisi.
Bugün siparişte en fazla bir gönderi vardır.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `order_id` | text | zorunlu; → `orders` | |
| `kind` | text | zorunlu; `outbound`, `return` | Gönderi ya da iade gönderisi |
| `return_request_id` | text | → `return_requests` (boşalır) | İade gönderisinde |
| `carrier_id` | text | → `carriers` (boşalır) | |
| `carrier_name` | text | zorunlu | Kopya |
| `tracking_number` | text | zorunlu | |
| `shipped_at` | timestamptz | zorunlu | İlk kargoya verilme; takip no düzeltilince değişmez |
| `delivered_at` | timestamptz | gönderiden önce olamaz | |
| `created_at`, `updated_at` | timestamptz | zorunlu | |

### `order_items` — sipariş satırları

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `order_id` | text | → `orders` (zincir) | |
| `line` | int | zorunlu | Sıra; iade satırları buna bağlanır |
| `product_id` | text | → `products` (boşalır) | |
| `variant_id` | text | (yeni) | |
| `product_name`, `sku` | text | zorunlu | Kopya (seçenekli üründe seçeneğin kodu) |
| `variant_label` | text | | Kopya |
| `quantity` | int | zorunlu; ≥ 1 | |
| `unit_price_ex_vat` | numeric(12,2) | zorunlu | Birim fiyat, indirim uygulanmış, KDV hariç |
| `vat_rate` | numeric(5,2) | zorunlu | |
| `unit_price` | numeric(12,2) | zorunlu | Birim fiyat, KDV dahil |
| `coupon_discount` | numeric(12,2) | zorunlu; ≥ 0; varsayılan 0 | Kupon indiriminin bu satıra düşen payı (satırın tamamı, KDV dahil, kuruşlu); iadede ödenecek tutar bundan bulunur (yeni) |

Anahtar: (`order_id`, `line`).

### `order_status_history` — sipariş zaman çizelgesi

Koddaki: `orders.history` (her durum değişikliği: `{ status, at, note? }`).

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `order_id` | text | → `orders` (zincir) | |
| `seq` | int | zorunlu | Sıra |
| `status` | text | zorunlu | |
| `at` | timestamptz | zorunlu | |
| `note` | text | | |
| `changed_by` | text | → `users` (boşalır) (yeni) | Yönetici ya da sistem (boş) |

Anahtar: (`order_id`, `seq`).

### `payment_transactions` — banka POS işlemleri (yeni)

Kartla ödemenin sağlayıcıdan dönen sonucu (KARARLAR K-108). Veritabanı
modunda her kartlı siparişte ödeme sağlayıcısının sonucu buraya yazılır
(`packages/db/src/payment.ts`, `orders.ts` › `placeOrder`): `kind` `sale`,
`status` `success`, `provider_ref` sağlayıcının işlem numarası, `raw`
`{ saglayici }`. Bugünkü sağlayıcı temsilidir (`provider_ref`
`TEMSILI-<sipariş kimliği>`; para çekilmez, K-97). İade ve iptal
(`refund`, `cancel`) ödeme kuruluşu bağlanınca yazılır.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `order_id` | text | zorunlu; → `orders` | |
| `pos_id` | text | → `payment_pos` (boşalır) | |
| `kind` | text | zorunlu; `sale`, `refund`, `cancel` | |
| `amount` | numeric(12,2) | zorunlu | |
| `installments` | int | | |
| `status` | text | zorunlu; `pending`, `success`, `failed` | |
| `provider_ref` | text | | Bankanın işlem numarası |
| `error_code`, `error_message` | text | | |
| `raw` | jsonb | | Bankanın yanıtı (kart bilgisi çıkarılmış) |
| `created_at` | timestamptz | zorunlu | |

### `return_requests` ve `return_request_items` — iade talepleri

Üyenin (bireysel ya da kurumsal) teslim edilen siparişi için açtığı iade (cayma) talebi
(kurallar: [IS-KURALLARI.md › 7](IS-KURALLARI.md#7-sipariş-durumları)).

`return_requests`:

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `code` | text | zorunlu; benzersiz | `IAD-<yıl>-<4 hane>` |
| `order_id` | text | zorunlu; → `orders` | |
| `order_code` | text | zorunlu | Kopya |
| `user_id` | text | → `users` (boşalır) | Talebi açan üye |
| `customer_name`, `email`, `phone` | text | zorunlu | Siparişteki müşteri bilgilerinin kopyası |
| `reason` | text | zorunlu; `changed_mind` (Vazgeçtim), `defective` (Kusurlu ürün), `wrong_item` (Yanlış ürün gönderildi), `other` (Diğer) | |
| `note` | text | | Müşterinin açıklaması |
| `status` | text | zorunlu; `new` (Yeni), `reviewing` (İnceleniyor), `approved` (Onaylandı), `rejected` (Reddedildi) | |
| `admin_note` | text | | Yalnızca panelde |
| `created_at`, `updated_at` | timestamptz | zorunlu | |

`return_request_items` (koddaki: `items` › `{ line, productId, productName,
sku, variantLabel?, quantity }`):

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `return_request_id` | text | → `return_requests` (zincir) | |
| `order_line` | int | zorunlu | Siparişin satır sırası (`line`, 0'dan) |
| `product_id` | text | → `products` (boşalır) | |
| `product_name`, `sku` | text | zorunlu | Kopya (sipariş anındaki) |
| `variant_label` | text | | Kopya |
| `quantity` | int | zorunlu; ≥ 1 | |

Anahtar: (`return_request_id`, `order_line`). Silme: panelde silinmez.

### `coupons`, `coupon_targets`, `coupon_customers`, `coupon_redemptions` — kuponlar (yeni)

Müşterinin sepette yazdığı indirim kodu (sahibinin isteği 2026-11-02,
KARARLAR K-85). Sitede sepette ve panelde Satış › Kuponlar'da; tarayıcıdaki
veride `coupons`, `couponRedemptions`. Kurallar:
[IS-KURALLARI.md › 21](IS-KURALLARI.md#21-kuponlar). Kuponun `productIds`
ve `categoryIds` listeleri `coupon_targets`, kişiye özel kuponun
`customerEmails` listesi `coupon_customers` satırlarına yazılır.

`coupons`:

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `code` | text | zorunlu; benzersiz (büyük/küçük harf duyarsız) | Müşterinin yazdığı kod: büyük harf; harf, rakam, tire (3–30) |
| `name` | text | | Panelde tanımak için ad ya da not |
| `discount_type` | text | zorunlu; `percent`, `amount` | Yüzde ya da sabit TL |
| `discount_value` | numeric(12,2) | zorunlu; > 0; yüzdede en fazla 100 | Yüzde (1–100) ya da TL (KDV dahil); tam sayı |
| `min_cart_total` | numeric(12,2) | | En az sepet tutarı (ürünlerin KDV dahil toplamı) |
| `starts_at`, `ends_at` | timestamptz | bitiş başlangıçtan sonra | Boşsa hemen geçerli / süresiz |
| `total_usage_limit` | int | ≥ 1 | Toplam kullanım sınırı; boşsa sınırsız |
| `per_user_limit` | int | ≥ 1 | Kişi başı kullanım sınırı; boşsa sınırsız |
| `scope` | text | zorunlu; `all`, `targets` | Bütün ürünler ya da yalnızca `coupon_targets` |
| `audience` | text | zorunlu; `all`, `customers`; varsayılan `all` | Herkes ya da yalnızca `coupon_customers`'taki e-postalar (kişiye özel, K-86) (yeni) |
| `active` | boolean | zorunlu | Pasif kupon sepette kabul edilmez |
| `created_at`, `updated_at` | timestamptz | zorunlu | |

`coupon_targets` (kupon belirli ürün ya da kategorilere özelse):

| Kolon | Tür | Kural |
|---|---|---|
| `id` | bigint | anahtar; sırayla artar |
| `coupon_id` | text | zorunlu; → `coupons` (zincir) |
| `product_id` | text | → `products` (zincir) |
| `category_id` | text | → `categories` (zincir) |

Her satırda ya ürün ya kategori dolu olur; aynı ürün ya da kategori bir
kuponda bir kez.

`coupon_customers` (kişiye özel kuponun e-posta adresleri, K-86; yeni):

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | bigint | anahtar; sırayla artar | |
| `coupon_id` | text | zorunlu; → `coupons` (zincir) | |
| `email` | text | zorunlu; kuponda bir kez (büyük/küçük harf duyarsız) | Küçük harf. Üyeye değil e-postaya bağlıdır: kişi henüz üye olmasa da eklenir; o e-postayla giriş yapan üye kullanır |

E-postaya göre arama için dizin vardır (ileride Hesabım'da "Kuponlarım").

`coupon_redemptions` (kim, hangi siparişte, ne kadar indirim aldı; koddaki
`couponRedemptions`):

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | bigint | anahtar; sırayla artar | |
| `coupon_id` | text | zorunlu; → `coupons` (engeller) | Kullanılmış kupon silinmez, pasife alınır |
| `coupon_code` | text | zorunlu | Kopya |
| `user_id` | text | → `users` (boşalır) | Siparişi veren üye |
| `order_id` | text | zorunlu; benzersiz; → `orders` | Siparişte en fazla bir kupon |
| `discount_amount` | numeric(12,2) | zorunlu; > 0 | Uygulanan indirim (KDV dahil) |
| `created_at` | timestamptz | zorunlu | Sipariş anı |
| `released_at` | timestamptz | | Sipariş iptal edilince (havale süresinin dolması dahil) dolar; kullanım sınırlarında sayılmaz |

Kullanım sipariş kaydıyla aynı anda yazılır.

---

## 8. Servis talepleri, garantiler, yorumlar

Teknik servis modülü bu bölüme aşama aşama tablo ve kolon ekler (KARARLAR
K-131–K-135; plan: [TEKNIK-SERVIS.md](TEKNIK-SERVIS.md)). Bugün olanlar:
[servis hesapları, teknisyenler ve servis oturumları](#teknik-servis-hesapları-service_accounts-service_technicians-service_sessions-service_password_reset_tokens-yeni)
ve [seri numaraları](#machine_serials--satılmış-makinelerin-seri-numaraları-yeni),
garanti kaydında dayanak, fatura ve Fatura Kontrol kararı (`warranties`),
servis talebinde seri numarası, servis noktası, yeni durumlar ve
değişiklik kaydı (`service_requests`, `service_request_events`; 3. aşama).
Sıradakiler: yedek parça listesi ve parçanın kullanıldığı modeller, patlatılmış şemalar ve
şemadaki parçalar; iş kaydı ve parça değişim kaydı (değişim nedeni sabit
listeden; K-140, K-141). Tabloları, kodu yazıldığı adımda bu belgeye
eklenir.

### `service_requests` — servis talepleri

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `code` | text | zorunlu; benzersiz | `SRV-<yıl>-<4 hane>` |
| `status` | text | zorunlu; varsayılan `received`; `received` (Talep alındı), `assigned` (Servise atandı), `accepted` (Servis üstlendi), `inspecting` (İnceleniyor), `price-pending` (Ücret onayı bekleniyor; 5.2), `in-progress` (İşlemde), `done` (Tamamlandı), `cancelled` (İptal) | K-134, K-153. Eski durumlar `0028` betiğiyle çevrildi: servisi seçilmiş `new` → `assigned`, seçilmemiş `new` → `received`, `assigned` (Yetkili servis atandı) → `accepted`. Daha eski `in_progress` kayıtları `0016` betiğiyle `assigned` olmuştu |
| `category_id` | text | → `categories` (boşalır) | Makine türü; tarayıcıdaki veride `categorySlug` |
| `product_id` | text | → `products` (boşalır) | Model |
| `product_name` | text | zorunlu | Kopya |
| `reasons` | text[] | zorunlu; `kurulum`, `bakim`, `onarim`, `egitim` (Kullanım/Bakım Eğitimi); en az biri | |
| `complaint` | text | zorunlu | Müşteri şikayeti |
| `company_name`, `address`, `city`, `district`, `email`, `phone`, `contact_name`, `contact_gsm` | text | zorunlu | `contact_name`, `contact_gsm`: yetkili kişi. `city`: 81 ilden biri, listedeki yazımıyla (K-117; eski kayıtlarda serbest yazı olabilir) |
| `user_id` | text | → `users` (boşalır); dizinli | Üye giriş yapmışsa; Hesabım › Servis Taleplerim bununla okunur |
| `serial_number` | text | dizinli (büyük harfe çevrilerek) (yeni) | Makinenin seri numarası: boşluksuz, büyük harf (İ ve ı da I; K-178). 3. aşamadan beri zorunlu (sunucu denetler); eski taleplerde boş |
| `service_dealer_id` | text | → `dealers` (boşalır); dizinli | Talebin servis noktası yetkili servisse bayi (K-134). Müşteriye yalnızca servis üstlendikten sonra gösterilir |
| `service_center` | boolean | zorunlu; varsayılan `false` (yeni) | Talep merkez servisteyse `true`. Tablo kuralı `service_requests_point`: ikisi birden dolu olamaz (talep ya yetkili serviste ya merkezde); ikisi de boşsa servis noktası yok (`received`) |
| `assigned_at` | timestamptz | (yeni) | Talebin şu anki noktaya atandığı an; 24 saattir yanıtsız uyarısı buna bakar (K-143) |
| `origin` | text | zorunlu; varsayılan `site`; `site`, `service` (yeni) | Talebi açan: sitedeki form ya da servis (elden gelen makine) |
| `admin_note` | text | | İç not; müşteriye gösterilmez |
| `work_technician` | text | (yeni) | İş kaydı (K-153): işi yapan teknisyenin adı (noktanın listesinden; kopya) |
| `work_finding` | text | (yeni) | İş kaydı: tespit (en çok 1.000 karakter) |
| `work_labor_minutes` | integer | 0–6000 (yeni) | İş kaydı: teknisyenin girdiği işçilik süresi, dakika |
| `work_coverage` | text | `warranty` (Garantili), `paid` (Garanti dışı) ya da boş (yeni) | İş kaydı: garanti kararı (işin tamamı için; servis seçer) |
| `created_at`, `updated_at` | timestamptz | zorunlu | |

Silme: panelde silinmez. Tarayıcıdaki veride (demo) iş kaydı talebin
`work` alanında (`technician`, `finding`, `laborMinutes`, `coverage`)
durur.

### `service_request_events` — servis talebinin değişiklik kaydı (yeni)

Talebin her değişikliği bir satırdır; satırlar değişmez, yalnızca eklenir
(K-134). Panel ve servis paneli kaydı tam görür; müşteri yalnızca durum
değişimlerini görür.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | bigint | anahtar; kendiliğinden artar | |
| `request_id` | text | zorunlu; → `service_requests` (talep silinince silinir) | Dizin: (`request_id`, `at`, `id`) |
| `at` | timestamptz | zorunlu | |
| `actor` | text | zorunlu | "Müşteri", "Sistem" (kendiliğinden atama), "Yönetici · <ad>", "<servis noktası> · <yetkili kişi>" |
| `action` | text | zorunlu; `created`, `assigned`, `accepted`, `rejected`, `status`, `transferred`, `cancelled`, `price-sent`, `price-approved`, `price-rejected`, `closed-unrepaired` | Kayıt açıldı, atandı, üstlendi, reddetti, durum değişti, merkez servise devretti, iptal etti; ücreti onaya gönderdi, ücret onaylandı, ücret reddedildi, onarmadan kapattı (5.2; K-153) |
| `status` | text | zorunlu; talebin durumlarından biri | Değişiklikten sonraki durum |
| `point` | text | | İlgili servis noktası: bayinin kimliği ya da `merkez` |
| `note` | text | | Ret, iptal, devir ya da yöneticinin durum nedeni (en çok 500 karakter); müşteriye gösterilmez |

Tarayıcıdaki veride (demo) aynı satırlar talebin `events` alanında durur.
`0028` betiği eski her talebe bir `created` satırı ve `received` olmayan
talebe bir `status` satırı ("Sistem") ekledi.

### `warranties` — garanti kayıtları

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `serial_number` | text | zorunlu; benzersiz (büyük harfe çevrilerek) | Boşlukları atılıp büyük harfe çevrilerek saklanır (İ ve ı da I; K-178) |
| `category_id` | text | → `categories` (boşalır) | Ürün kategorisi; tarayıcıdaki veride `categorySlug` |
| `product_id` | text | → `products` (boşalır) | Model |
| `product_name` | text | (yeni) | Kopya; ürün silinse de model okunur |
| `owner_name`, `email`, `phone`, `city`, `postal_code`, `address` | text | zorunlu | E-posta küçük harfle saklanır; posta kodu 5 hane |
| `seller_tax_number` | text | zorunlu | Satan firmanın vergi no (10 hane, şahıs firmasında 11; sağlaması tutmalı); Zenweld'in doğrudan satışında boş |
| `registered_at` | timestamptz | zorunlu | Kaydın yapıldığı an |
| `expires_at` | date | zorunlu | Başlangıç + ürünün garanti süresi (24 ay) + `extended` ise 12 ay; panelde elle değişebilir |
| `extended` | boolean | zorunlu | +12 ay: Force serisi Force bayisinin faturasıyla ya da Zenweld'in doğrudan satışıyla, 30 gün içinde kayıtta kendiliğinden (K-166); panelde elle de verilebilir (K-40). Müşteri seçmez |
| `proof` | text | `sap`, `invoice` ya da boş (yeni) | Garantinin dayanağı: `sap` Zenweld'in doğrudan satışı (satış kaydı), `invoice` bayiden alınan makinenin faturası; boşsa eski kayıt (K-133) |
| `check_status` | text | `approved`, `pending`, `rejected`, `invoice-requested` ya da boş (yeni) | Kontrol durumu: doğrudan satış `approved` ("Onaylı"); faturalı kayıt `pending` ("Kontrol bekliyor"), Fatura Kontrol'ün kararıyla `approved`, `rejected` ("Reddedildi"; garanti geçersiz, K-142) ya da `invoice-requested` ("Yeni fatura bekleniyor"); boşsa "Eski kayıt" |
| `check_note` | text | (yeni) | Kararın notu (ret nedeni ya da müşteriden istenen; en çok 500 karakter). Sorgulamada yalnızca `rejected` ve `invoice-requested` kayıtta döner |
| `checked_at` | timestamptz | (yeni) | Kararın anı |
| `checked_by` | text | (yeni) | Kararın sahibi: "Yönetici · <ad>" ya da "Merkez servis · <yetkili kişi>" |
| `purchase_date` | date | (yeni) | Fatura tarihi ya da SAP'taki satış tarihi |
| `starts_at` | date | (yeni) | Garanti başlangıcı: alımdan sonraki 30 gün içinde kayıtta kayıt günü, daha geç kayıtta fatura tarihi |
| `invoice_no` | text | (yeni) | Fatura numarası (en çok 40 karakter) |
| `invoice_file_key` | text | (yeni) | Faturanın dosya deposundaki anahtarı (`fatura/YYYY/AA/<16 hane>.<uzantı>`); herkese açık adresi yoktur |
| `invoice_file_name`, `invoice_file_size` | text, int | (yeni) | Yüklenen dosyanın adı ve boyutu (bayt) |
| `updated_at` | timestamptz | zorunlu (yeni) | |

Garanti kaydında üye kimliği tutulmaz; üyeyle e-posta üzerinden eşleşir
(Hesabım › Garantilerim bu e-postayla bulur).

- 2.2'den önceki kayıtlarda (örnek veri dahil) `proof`, `check_status`,
  `purchase_date`, `starts_at` boştur; panelde "Eski kayıt" yazar ve
  garantileri geçerli kalır. Başlangıç olarak kayıt günü okunur.
- Müşterinin yeni faturası (K-142) kaydın fatura kolonlarını, `purchase_date`,
  `starts_at`, `expires_at`, `extended`'i yeniler; `check_status`
  `pending` olur, `check_note`, `checked_at`, `checked_by` boşalır.
- Fatura dosyası yalnızca `/api/garanti/fatura/<id>` ucundan açılır:
  yönetici, merkez ve yetkili servisler ile e-postası kayıttakiyle aynı
  olan üye görür (K-133; [SUNUCU.md](SUNUCU.md)). Kayıt silinince dosya
  depoda kalır.
- Tarayıcıdaki veride (demo) faturanın kendisi kaydın `invoiceFile`
  alanında durur (`url` data adresi, `name`, `size`; en fazla 2 MB);
  veritabanı modunda `invoiceFile.url` yetkili uçtur.

### Teknik servis hesapları: `service_accounts`, `service_technicians`, `service_sessions`, `service_password_reset_tokens` (yeni)

Teknik servis panelinin (`/teknik-servis`) hesapları. Site üyeliğinden
(`users`, `sessions`) tamamen ayrıdır (KARARLAR K-131). Kurallar:
[IS-KURALLARI.md › 28](IS-KURALLARI.md#28-teknik-servis-hesapları).

**`service_accounts`** — servis panelinin giriş hesabı

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `username` | text | zorunlu; benzersiz (küçük harfe çevrilerek) | Giriş adı: 3–32 karakter; küçük harf, rakam, nokta, tire, alt çizgi |
| `password_hash` | text | zorunlu | argon2id özeti; tarayıcıya ve işlem kaydına gitmez |
| `kind` | text | zorunlu; `center` (Merkez Servis), `authorized` (Yetkili Servis) | |
| `dealer_id` | text | → `dealers` (bayi silinince hesap da silinir); dizinli | Yetkili servis hesabında zorunlu, merkez servis hesabında boş (tablo kuralı `service_accounts_dealer_kind`). Bayi "Yetkili Servis" türünde olmalı (sunucu denetler) |
| `contact_name` | text | zorunlu | Hesabı kullanan kişi |
| `email` | text | zorunlu | Şifre sıfırlama bağlantısı bu adrese gider; girişte sorulmaz. Benzersiz değildir (bir üyenin e-postasıyla aynı olabilir) |
| `status` | text | zorunlu; `active`, `suspended` (Askıda) | Askıdaki hesap giremez, açık oturumu geçersiz olur |
| `address`, `city`, `district`, `phone` | text | (yeni) | Yalnızca merkez servis hesabında: merkez servisin adresi (servis noktası; K-143). Müşteri servis üstlenince görür |
| `lat`, `lng` | numeric(9,6) | (yeni) | Merkez servisin konumu (en yakın servis sıralaması). İkisi birlikte girilir (sunucu denetler). `0028` betiği merkez hesaplarına İstanbul / Başakşehir (İkitelli O.S.B.) yazdı |
| `created_at`, `updated_at` | timestamptz | zorunlu | |
| `last_login_at`, `password_changed_at` | timestamptz | | |

Yanlış şifre sayacı ve kilit hesapta değil, [`login_attempts`](#login_attempts--yanlış-şifre-sayacı-yeni)'tadır (`scope` = `service`).

**`service_technicians`** — teknisyen isimleri (giriş yapmazlar)

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `dealer_id` | text | → `dealers` (bayi silinince silinir) | Servis noktası: yetkili serviste bayi; boşsa merkez servisin teknisyeni |
| `name` | text | zorunlu; servis noktası içinde benzersiz (Türkçe büyük/küçük harf duyarsız) | |
| `active` | boolean | zorunlu | Pasif teknisyen yeni kayıtta seçilemez |
| `created_at`, `updated_at` | timestamptz | zorunlu | |

**`service_sessions`** — servis panelinin oturumları

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | Oturum anahtarının özeti (sha256); anahtarın kendisi yalnızca `zw_servis` çerezinde |
| `account_id` | text | → `service_accounts` (hesap silinince silinir); dizinli | |
| `created_at`, `expires_at` | timestamptz | zorunlu | Girişten 12 saat sonra biter, uzamaz |
| `ip`, `user_agent` | inet, text | | |

**`service_password_reset_tokens`** — şifre sıfırlama anahtarları

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `token_hash` | text | anahtar | Anahtarın özeti; anahtarın kendisi yalnızca e-postadaki bağlantıda |
| `account_id` | text | → `service_accounts` (hesap silinince silinir) | |
| `created_at`, `expires_at` | timestamptz | zorunlu | 1 saat geçerli |
| `used_at` | timestamptz | | Tek kullanımlık |

Silme: hesap ve teknisyen panelden silinir (işlem kaydına yazılır). Demo
hesaplar `db:seed` ile yüklenir, `db:yukle` ile yüklenmez (K-91).

### `machine_serials` — satılmış makinelerin seri numaraları (yeni)

Makinenin Zenweld'den ne zaman, kime çıktığı (KARARLAR K-132). SAP satış
kayıtlarından okunur; sistemin arka plan verisidir, panelden eklenmez,
düzenlenmez, silinmez (canlıda panelde ekranı yoktur). Kurallar:
[IS-KURALLARI.md › 29](IS-KURALLARI.md#29-makine-seri-numaraları); okuma
işi: [SUNUCU.md › SAP seri numarası okuma](SUNUCU.md#sap-seri-numarası-okuma).
Koddaki adı `machineSerials`. Garanti kaydı ve servis talebi sonraki
adımlarda seri numarasıyla bu kayda bağlanacak; bugün tablolar arasında
bağ yoktur.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `serial_number` | text | zorunlu; benzersiz (büyük harfe çevrilerek) | Boşluksuz, büyük harf (İ ve ı da I; K-178) |
| `sap_item_code` | text | zorunlu | SAP kalem kodu: boşluksuz, büyük harf. Sitedeki ürün bu koddan bulunur (K-72) |
| `item_name` | text | | SAP'taki kalem adı (ürün eşleşmediğinde tanımak için) |
| `product_id` | text | → `products` (ürün silinince boşalır); dizinli | Boşsa kayıt eşleşmeyendir |
| `variant_id` | text | | Kod tek bir seçeneği gösteriyorsa o seçenek; ürünle birlikte anlamlıdır (ürün bağı boşsa okunmaz) |
| `sold_at` | date | | Zenweld'den çıkış: SAP belge tarihi |
| `sap_doc_no` | text | | SAP belge numarası |
| `buyer_name`, `buyer_tax_number` | text | | Alıcının adı ve vergi numarası (yalnızca rakam) |
| `buyer_kind` | text | zorunlu; `dealer` (Bayi), `customer` (Son kullanıcı) | SAP kaydından gelir; Zenweld'in doğrudan satışı (online ya da fiziki) `customer`'dır |
| `dealer_id` | text | → `dealers` (bayi silinince boşalır) | Alıcı bayiyse Bayiler'deki kaydı: VKN'si eşleşen bayi, yoksa yöneticinin seçtiği |
| `order_code` | text | | Site sipariş numarası (SAP kaydında varsa; büyük harf). `orders`'a bağ değildir, numarayla eşleşir. Garanti kaydında siparişin e-postasını bulmak için kullanılır (K-152) |
| `sync_run_id` | bigint | → `sap_sync_runs` (boşalır) | Kaydı okumayla en son yazan SAP okuması; örnek veride boş |
| `created_at`, `updated_at` | timestamptz | zorunlu; `created_at` dizinli (yeniden eskiye) | |

Okuma kayıt silmez: SAP okumasında olmayan seri numarası tabloda kalır.
Her okumada bütün kayıtların ürün ve bayi eşleşmesi yeniden hesaplanır
(`product_id`, `variant_id`, `dealer_id`); değişen kayıt yazılır.
Örnek seri numaraları `db:seed` ile yüklenir, `db:yukle` ile yüklenmez
(K-91); canlıda kayıtlar SAP okumasından gelir.

### Yedek parça ve patlak şema: `spare_parts`, `spare_part_models`, `schematics`, `schematic_parts` (yeni)

Yedek parça listesi ve modellerin patlak şemaları (KARARLAR K-140, K-147,
K-151; kurallar [IS-KURALLARI.md › 30](IS-KURALLARI.md#30-yedek-parça-ve-maliyet-listesi)).
Bugün sembolik örnek: tek parça ("Dijital panel", bütün makinelerde) ve
tek şema (ForceMIG 200; K-176). Gerçek liste sahibinin Excel dosyasıyla panelden yüklenir; dosya
yüklenince satırlar bu tablolara yazılır, parça koduyla eşleşir. Şema
numaraları da Excel'le (`schematics` ve `schematic_parts`), şema görseli
panelden dosyayla (dosya deposu; adresi `image_url`), numaranın yeri
panelde görsele tıklanarak (`x`, `y`) yazılır.

**`spare_parts`** — yedek parça

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `code` | text | zorunlu; benzersiz (büyük harfe çevrilerek) | Parça kodu; Excel yüklemesinde parça bununla bulunur |
| `name` | text | zorunlu | |
| `price` | numeric(12,2) | zorunlu; ≥ 0 | TL, KDV dahil |
| `created_at`, `updated_at` | timestamptz | zorunlu | |

**`spare_part_models`** — parçanın kullanıldığı modeller (çoka çok)

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `part_id` | text | → `spare_parts` (parça silinince silinir); anahtarın parçası | |
| `product_id` | text | → `products` (ürün silinince silinir); anahtarın parçası; dizinli | Model: sitedeki makine ürünü |

**`schematics`** — modelin patlak şeması (bir modelin birden çok şeması olabilir)

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `product_id` | text | zorunlu; → `products` (ürün silinince silinir); dizinli (`product_id`, `position`) | |
| `title` | text | zorunlu | Ör. "Gövde", "Güç kartı" |
| `image_url` | text | boş olabilir | Görselin adresi: panelden yüklenen görsel (`/dosya/gorsel/…`) ya da sitenin sabit görseli (sembolik örnek `/images/sema/ornek-patlak-sema.svg`). Excel'le açılıp görseli henüz yüklenmemiş şemada boş; böyle şema servise gösterilmez |
| `position` | integer | zorunlu; varsayılan 0 | Modelin şemaları arasındaki sıra |
| `created_at`, `updated_at` | timestamptz | zorunlu | |

**`schematic_parts`** — şemadaki numaralar

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `schematic_id` | text | → `schematics` (şema silinince silinir); anahtarın parçası | |
| `number` | integer | 1–999; anahtarın parçası | Şemadaki numara |
| `part_id` | text | zorunlu; → `spare_parts` (parça silinince numara da silinir) | |
| `x`, `y` | numeric(5,2) | ikisi birden boş ya da ikisi birden 0–100 | Numaranın yeri: görselin genişliğinin ve yüksekliğinin yüzdesi. Panelde işaretlenene kadar boş (yeri işaretlenmemiş numara şemada gösterilmez) |

Tarayıcıdaki veride (demo) `spareParts` (`productIds` listesiyle) ve
`schematics` (`parts` listesiyle) olarak durur; görselsiz şemada
`imageUrl`, yeri işaretlenmemiş numarada `x` ve `y` yoktur. Demo modunda
yüklenen görsel kaydın içindedir (data: adresi).

Panelde şema eklenir, adı, görseli ve numaraları değişir, silinir; her
değişiklik işlem kaydına (`audit_log`, `schematics`) yazılır: eklenen,
silinen, parçası ya da yeri değişen numaralar. Excel yüklemesi tek kayıt
("Excel yüklemesi": yeni şema, eklenen, güncellenen, değişmeyen sayısı).
Geçiş betiği: `0032_sema-yukleme.sql`.

### `service_request_parts` — servis talebinin maliyet listesi (yeni)

Servisin değiştirdiği parçalar ve parça değişim kaydı (K-140, K-141).
Satırlar eklenir ve silinir; değiştirilmez.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `request_id` | text | zorunlu; → `service_requests` (talep silinince silinir); dizinli (`request_id`, `at`) | |
| `part_id` | text | → `spare_parts` (boşalır) | Parça listeden silinse de satır kod ve adla okunur |
| `code`, `name` | text | zorunlu | Parçanın kopyası |
| `unit_price` | numeric(12,2) | zorunlu | Eklendiği andaki fiyat, TL, KDV dahil |
| `quantity` | integer | zorunlu; 1–99 | |
| `reason` | text | zorunlu; `uretim-hatasi`, `asinma`, `asiri-yuk`, `sebeke`, `hatali-kullanim`, `darbe`, `nem`, `toz`, `yetkisiz-mudahale`, `baska-parca`, `onleyici`, `diger` | Değişim nedeni (sabit liste, K-141); adı ekranda |
| `note` | text | | Açıklama ("Diğer"de zorunlu; en çok 300 karakter) |
| `at` | timestamptz | zorunlu | |
| `actor` | text | zorunlu | "<servis noktası> · <yetkili kişi>" |

Tarayıcıdaki veride (demo) talebin `parts` alanında durur.

### `service_request_charges` — maliyet listesindeki ücretler (yeni)

İşçilik işlemi, kurulum ve yol ücreti (K-146, K-153; kurallar
[IS-KURALLARI.md › 32](IS-KURALLARI.md#32-i̇ş-kaydı-ve-tutarlar)). Birim
tutarlar eklendiği andaki fiyat listesinin kopyasıdır; satırlar eklenir ve
silinir, değiştirilmez. Geçiş betiği `0033_is-kaydi.sql`.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `request_id` | text | zorunlu; → `service_requests` (talep silinince silinir); dizinli (`request_id`, `at`) | |
| `kind` | text | zorunlu; `operation` (işçilik), `installation` (kurulum), `travel` (yol) | |
| `operation_id` | text | | İşçilik işleminin kimliği (`service_operations`; bağ değildir, işlem silinse de satır kalır) |
| `name` | text | zorunlu | İşlemin adı; "Kurulum"; "Yol ücreti" |
| `customer_unit`, `service_unit` | numeric(12,2) | zorunlu; ≥ 0 | Birim: müşteriye yansıyan ve servis hakedişi (TL, KDV dahil). Yolda ikisi de km ücreti |
| `quantity` | numeric(8,1) | zorunlu; 0'dan büyük, en çok 4000 | Adet; yolda gidiş-dönüş km |
| `at` | timestamptz | zorunlu | |
| `actor` | text | zorunlu | "<servis noktası> · <yetkili kişi>" |

Tarayıcıdaki veride (demo) talebin `charges` alanında durur.

### `service_request_approvals` — ücret onayları (yeni)

Garanti dışı işte müşteriye onaya gönderilen maliyet listeleri (5.2;
K-153; kurallar [IS-KURALLARI.md › 32](IS-KURALLARI.md#32-i̇ş-kaydı-ve-tutarlar)).
Satırlar gönderildiği anki listenin kopyasıdır; karar verilince değişmez.
Reddedilen liste de kalır. Geçiş betiği `0034_ucret-onayi.sql`.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `request_id` | text | zorunlu; → `service_requests` (talep silinince silinir); dizinli (`request_id`, `sent_at`) | |
| `sent_at` | timestamptz | zorunlu | |
| `sent_by` | text | zorunlu | "<servis noktası> · <yetkili kişi>" |
| `lines` | jsonb | zorunlu | `[{ref, kind, name, quantity, amount}]`: maliyet listesindeki satırın kimliği, türü (`part`, `operation`, `installation`, `travel`), adı, adedi (yolda km) ve müşteri tutarı. Hakediş yok |
| `total` | numeric(12,2) | zorunlu; ≥ 0 | Müşteriden alınacak toplam (TL, KDV dahil) |
| `decision` | text | `approved`, `rejected` ya da boş | Boşsa karar bekleniyor |
| `decided_at` | timestamptz | | |
| `decided_by` | text | | "Müşteri" ya da müşteri adına işleyen servis |
| `channel` | text | `site`, `phone`, `in-person` | Müşteri sitede; servis müşteri adına telefonla ya da yüz yüze |

Tablo kuralı: karar, an, kim ve kanal ya dördü birden dolu ya da hiçbiri.
Tarayıcıdaki veride (demo) talebin `approvals` alanında durur.

### Servis fiyat listeleri: `service_operations`, `installation_prices`, `service_rates` (yeni)

Teknik servisin ücretleri (KARARLAR K-146, K-150; kurallar
[IS-KURALLARI.md › 31](IS-KURALLARI.md#31-servis-fiyat-listeleri)).
Tutarlar TL, KDV dahil. Örnek değerler `db:seed` ile yüklenir, `db:yukle`
ile yüklenmez.

**`service_operations`** — işçilik, işlem başına

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `name` | text | zorunlu; benzersiz (Türkçe büyük/küçük harf duyarsız) | Ör. "Arıza tespiti" |
| `customer_price` | numeric(12,2) | zorunlu; ≥ 0 | Garanti dışı işte müşteriye yansıyan |
| `service_pay` | numeric(12,2) | zorunlu; ≥ 0 | Servisin hakedişi |
| `active` | boolean | zorunlu; varsayılan `true` | Pasif işlem yeni işte seçilemez |
| `created_at`, `updated_at` | timestamptz | zorunlu | Liste eklenme sırasıyla okunur |

**`installation_prices`** — kurulum, modele göre

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `product_id` | text | anahtar; → `products` (ürün silinince silinir) | Model |
| `customer_price` | numeric(12,2) | zorunlu; ≥ 0 | |
| `service_pay` | numeric(12,2) | zorunlu; ≥ 0 | |
| `updated_at` | timestamptz | zorunlu | |

**`service_rates`** — tek değerli ücretler

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `key` | text | anahtar; `km` | Bugün yalnızca km ücreti |
| `price` | numeric(12,2) | zorunlu; ≥ 0 | TL/km (gidiş-dönüş km; bütün servislerde aynı) |
| `updated_at` | timestamptz | zorunlu | |

Tarayıcıdaki veride (demo) `servicePrices` (`operations`, `installations`,
`kmPrice`) olarak durur.

### `reviews` — ürün yorumları

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `product_id` | text | → `products` (boşalır) | Ürüne bağlı (seçeneğe değil); bütün seçenekler aynı yorumları görür (K-17) |
| `user_id` | text | → `users` (boşalır) | Üye yazdıysa |
| `author_name` | text | zorunlu | |
| `rating` | smallint | zorunlu; 1–5 | |
| `title` | text | | |
| `body` | text | zorunlu | |
| `media` | jsonb | zorunlu | `[{ url, kind: image|video }]`; `url` dosya deposundaki adres (`/dosya/yorum/…`; en fazla 10 dosya, video 10 MB, toplam 30 MB; K-128). Örnek veride boş |
| `verified_purchase` | boolean | | "Doğrulanmış alıcı" rozeti. Bugün giriş yapmış her üyede işaretlenir; gerçekte üyenin o ürünü satın almasıyla eşleşmeli |
| `approved` | boolean | zorunlu | Yalnızca onaylılar yayında; yeni yorum onaysız gelir |
| `featured` | boolean | zorunlu | Ana sayfa şeridi; en fazla 10, yalnızca onaylı yorumda |
| `created_at` | timestamptz | zorunlu | |
| `updated_at` | timestamptz | zorunlu (yeni) | |

---

## 9. İçerik

Haber, blog, etkinlik, SSS, Hakkımızda, yasal metin, belge, belge sayfası ve
Görünüm formlarının kuralları tarayıcı ve sunucuda ortaktır:
`packages/data/src/content-rules.ts`.

### `blog_posts`, `news`, `events` — blog, haberler, etkinlikler

Ortak kolonlar: `id` (anahtar), `slug` (zorunlu; kendi türü içinde
benzersiz), `title` (zorunlu), `active` (zorunlu), `seo` (jsonb),
`created_at` ve `updated_at` (zorunlu, yeni). Eski linkler `redirects`'te.

| Tablo | Adres | Diğer kolonlar |
|---|---|---|
| `blog_posts` | `/blog/<slug>` | `excerpt` (özet), `body` (biçimli), `cover_url`, `category` (serbest metin; ayrı bir kategori tablosu yoktur), `author` (boşsa "Zenweld") (text, zorunlu); `published_at` (timestamptz, zorunlu) |
| `news` | `/haberler/<slug>` | `summary`, `body` (biçimli), `cover_url` (text, zorunlu); `images` (jsonb, galeri adres listesi); `published_at` (timestamptz, zorunlu) |
| `events` | `/etkinlikler/<slug>` | `summary` (kart), `description` (detaylı, biçimli), `venue`, `city`, `country` (sitedeki süzgeçte kullanılır), `logo_url` (text, zorunlu); `start_date`, `end_date` (date, zorunlu; bitiş başlangıçtan önce olamaz; bitişi bugün ya da sonra olan "yaklaşan"); `images` (jsonb, galeri); `website_url` (text) |

Blog ve haberde `published_at` yalnızca sıralama ve gösterim içindir; kayıt
yayında işaretliyse hemen görünür (zamanlanmış yayın yoktur, K-42).

### `faqs` — sık sorulan sorular

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `question`, `answer` | text | zorunlu | |
| `topic` | text | zorunlu; `genel`, `garanti`, `siparis` (Sipariş & Teklif), `teknik` | |
| `position` | int | zorunlu (yeni) | Tarayıcıdaki veride listedeki sıra; sıra değişikliği `updated_at`'i değiştirmez |
| `created_at`, `updated_at` | timestamptz | zorunlu (yeni) | |

### `videos` — video kütüphanesi

KARARLAR K-125; geçiş betikleri `0018_video-kutuphanesi`,
`0019_video-dosyalari` (`file_original`, `file_poster`),
`0020_video-urun-sayfasi` (`show_on_product`). Her video bir kez
eklenir: Videolar sayfasında görünür; `show_on_product` ise bağlı ürünün
sayfasında, `show_on_home` ise ana sayfada da görünür.
Kurallar: `packages/data/src/video-rules.ts`
([IS-KURALLARI.md › 27](IS-KURALLARI.md#27-videolar)).

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `source` | text | zorunlu; `youtube`, `file` | YouTube videosu ya da kendi videomuz (`file`) |
| `youtube_id` | text | tekil; `youtube` ise zorunlu, `file` ise boş | YouTube video kimliği (11 karakter; link değil) |
| `title` | text | | Videonun başlığı; boşsa ürünün adı kullanılır |
| `product_id` | text | → `products`, silinince boşalır | Video bu ürünün sayfasında görünür; altındaki ad ürün sayfasına gider |
| `cover_url` | text | | Kapak görseli; boşsa YouTube'un (ya da videonun) kapağı |
| `show_on_home` | bool | zorunlu (varsayılan evet) | Ana sayfadaki video şeridinde görünür |
| `show_on_product` | bool | zorunlu (varsayılan hayır) | Bağlı ürünün sayfasında (galeride) görünür; ürün yoksa hayır |
| `active` | bool | zorunlu (varsayılan evet) | Yayında |
| `position` | int | zorunlu | Sitedeki sıra; sıra değişikliği `updated_at`'i değiştirmez |
| `file_status` | text | `processing`, `ready`, `failed`; `file` ise zorunlu, `youtube` ise boş | Kendi videomuzun hazırlanma durumu; `processing` satırları sunucunun hazırlama sırasıdır |
| `file_original` | text | | Yüklenen orijinalin depo anahtarı (`video/…/orijinal.<tür>`); hazırlanınca silinir (boş) |
| `file_hd`, `file_sd`, `file_poster` | text | | Hazırlanan 1080p, 720p sürümün ve kapak karesinin adresi (`/dosya/video/…`) |
| `duration_seconds`, `width`, `height` | int, smallint | | Kendi videomuzun süresi ve 1080p sürümün boyutu |
| `created_at`, `updated_at` | timestamptz | zorunlu | `created_at` videonun siteye eklendiği an |

### `sales_reps` — satış temsilcileri

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `name`, `region`, `phone`, `email` | text | zorunlu | `region`: bölge ya da görev; sitedeki bölge düğmeleri bundan oluşur. `phone`: en az 10 rakam; Ara ve WhatsApp |
| `photo_url` | text | | |
| `position` | int | zorunlu | `order` |
| `active` | boolean | zorunlu | |
| `created_at`, `updated_at` | timestamptz | zorunlu (yeni) | |

### `legal_pages` — yasal metinler

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | Sabit kimlik; sayfanın adresi koddaki eşlemeden gelir |
| `title`, `body` | text | zorunlu | `body` biçimli |
| `updated_at` | timestamptz | zorunlu | |

- 11 sabit kayıt vardır; kimlik ve adres eşlemesi
  `packages/data/src/legal.ts`'tedir (ör. `kvkk` → `/yasal/kvkk`,
  `garanti-kosullari` → `/garanti/kosullar`).
- Eklenmez, silinmez; yalnızca başlık ve metin değişir.

### `about_page` — Hakkımızda (tek satır)

Koddaki: `about`.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | smallint | anahtar; yalnızca 1 | |
| `content` | jsonb | zorunlu | Sayfanın bütün bölümleri (aşağıda); `AboutContent`'in `updatedAt` dışındaki alanları |
| `updated_at` | timestamptz | zorunlu | |

`content`'in bölümleri sabit sıradadır (KARARLAR K-160; geçiş betiği
`0035_hakkimizda-yeni-yapi`). Her bölümde `eyebrow` başlığın üstündeki küçük
etiket, `title` başlıktır; görsel alanlarının yanında `imageAlt` (görselin
açıklaması) durur. Bağlantı adresleri sitenin içindedir (`/` ile başlar).

| Alan | İçerik | En fazla |
|---|---|---|
| `hero` | `eyebrow`, `title` (zorunlu; sayfanın H1'i), `text`, `primary` ve `secondary` düğme (`{ label, href }`), `image`, `imageAlt` | — |
| `stats` | Rakamlar `[{ id, value, label }]` (ör. "25+", "yıllık sektör deneyimi"); değeri boş olan kaydedilmez | 8 |
| `story` | Biz kimiz: `eyebrow`, `title`, `body` (boş satır yeni paragraf; `**kalın**`), `image`, `imageAlt`, vurgu kutusu `highlight { eyebrow, title, text }` | — |
| `offer` | Ne sunuyoruz: `eyebrow`, `title`, `intro`, `image`, `imageAlt`, kartlar `cards [{ id, title, text, href? }]` | 12 kart |
| `journey` | Yolculuğumuz: `eyebrow`, `title`, `items [{ id, year, text }]` | 20 |
| `partnership` | Çözüm ortaklığı: `eyebrow`, `title`, `intro`, `items [{ id, title, text }]` | 8 |
| `facilities` | Tesislerimiz: `eyebrow`, `title`, `image`, `imageAlt`, `sites [{ id, label, title, text, address }]`, `photos [{ id, url, caption }]` (görseli olmayan fotoğraf kaydedilmez) | 4 tesis, 6 fotoğraf |
| `vision`, `mission` | `eyebrow`, `text` | — |
| `values` | Değerlerimiz: `eyebrow`, `title`, `items [{ id, title, text }]` | 8 |

Kayıt yoksa (0035 geçişinden sonra, `db:yukle` çalışmadan) site boş
içerik okur ve Hakkımızda'nın bölümleri gösterilmez. Soru-cevap (`faq`)
alanı yoktur (KARARLAR K-160); eski bir kayıtta kalmışsa sitede
kullanılmaz ve panelden ilk kayıtta silinir.

### `page_seo` — sabit sayfaların arama bilgileri

Sabit sayfaların panelden değiştirilen başlık ve açıklaması. Koddaki:
`pageSeo[<sayfa adresi>] = { title?, description?, updatedAt? }`.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `path` | text | anahtar | `/hakkimizda`, `/sss` |
| `title`, `description` | text | | |
| `updated_at` | timestamptz | zorunlu | |

Değiştirilmemiş sayfanın satırı yoktur; varsayılan metinler
`apps/zenweld-web/src/lib/page-meta.ts`'tedir.

### `document_pages` ve `documents` — belgeler

`document_pages` (üç belge sayfasının başlığı; sayfa başına bir kayıt):

| Kolon | Tür | Kural |
|---|---|---|
| `section` | text | anahtar; `msds`, `kaynak-rehberi`, `parti-sertifikalari` |
| `title`, `subtitle` | text | zorunlu |
| `updated_at` | timestamptz | zorunlu (yeni) |

`documents`:

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `section` | text | zorunlu; yukarıdaki üç değer | |
| `title` | text | zorunlu | |
| `product_id` | text | → `products` (boşalır) | İsteğe bağlı ürün |
| `lot_number` | text | | Yalnızca parti sertifikalarında |
| `file_name`, `mime_type` | text | zorunlu | |
| `size_bytes` | bigint | zorunlu | Bayt; en fazla 25 MB. Koddaki `size` |
| `file_key` | text | zorunlu | Dosyanın yeri. Veritabanı modunda adres: depoya yüklenen dosyada `/dosya/belge/…` (K-108; `size_bytes` depodaki boyut), dosya deposu ayarlı değilse panelde girilen adres (`https://…` ya da `/…`; KARARLAR K-104; `size_bytes` 0; dosya adı ve türü bu adresten çıkarılır). Demo modunda tarayıcının dosya deposundaki anahtar |
| `active` | boolean | zorunlu | |
| `position` | int | zorunlu (yeni) | Sitedeki sıra (tarayıcıdaki veride listedeki sıra) |
| `created_at`, `updated_at` | timestamptz | zorunlu | |

Kabul edilen uzantılar: pdf, doc, docx, xls, xlsx, jpg, jpeg, png, zip.
Silme: dosyası da silinir (adresi girilen belgede yalnızca satır silinir).

---

## 10. Ayarlar ve ödeme

### `settings` — ayarlar

Tek bir ayar kaydının bölümleri; her bölüm bir satır.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `key` | text | anahtar; `shop`, `stock`, `rich_text`, `company`, `home_hero`, `home_videos` | |
| `value` | jsonb | zorunlu | Aşağıda |
| `updated_at` | timestamptz | zorunlu | |
| `updated_by` | text | → `users` (boşalır) (yeni) | |

**`shop` — mağaza ayarları** (koddaki `settings.shop`; POS, havale
hesapları ve kargo firmaları ayrı tablolarda, aşağıda):

| Alan | Açıklama | Örnek değer |
|---|---|---|
| `freeShippingThreshold` | Bu tutar ve üzeri (KDV dahil sepet) kargo ücretsiz | 5.000 |
| `shippingFee` | Sınırın altında kargo ücreti (KDV dahil) | 250 |
| `minInstallmentAmount` | Bu tutarın altında taksit gösterilmez | 1.000 |
| `transferDueDays` | Havale ödeme süresi (gün, en az 1) | 3 |

- Kayıt kuralları tarayıcı ve sunucuda ortaktır
  (`packages/data/src/settings-rules.ts` › `parseShopSettings`): tutarlar 0
  ya da artı; `transferDueDays` tam sayı, en az 1; her listede en fazla 50
  kayıt; aynı kargo firması (büyük/küçük harf fark etmez) bir kez; IBAN
  büyük harf; takip adresi boş ya da `https://` ile başlar, `{takip}`
  içerir, boşluk içermez.
- Kargo, POS ve IBAN değerleri örnektir; canlıya çıkmadan gerçekleri
  girilmeli.

**`company` — şirket ve iletişim** (koddaki `settings.company`; Mağaza
Ayarları › Şirket ve İletişim, KARARLAR K-105; geçiş betiği
`0009_ayar-sirket-bilgileri`):

| Alan | Açıklama | Örnek değer |
|---|---|---|
| `legalName` | Ticari unvan; zorunlu | Zenweld Kaynak ve Kesme Ekip İnş San Tic A.Ş. |
| `mersisNo` | MERSİS no: 16 rakam ya da boş (sözleşmede "[—]") | boş |
| `phone` | Ana telefon (alt bilgi, sözleşmeler); zorunlu | +90 212 549 61 86 |
| `email` | Sitede görünen e-posta; geçerli adres, küçük harf | info@zenweld.com |
| `offices[]` | `{ id, city, addressLines[], phones[] }`; en az bir, en fazla 10; ilki merkez (alt bilgi ve sözleşmedeki adres) | İstanbul, İzmir |
| `social` | `instagram`, `youtube`, `linkedin`, `tiktok`: `https://` adresi ya da boş (gösterilmez) | 4 hesap |

- Satır yoksa (eski veri) site başlangıç değerlerini kullanır
  (`defaultSettings.company`).
- Kurallar tarayıcı ve sunucuda ortak (`settings-rules.ts` ›
  `parseCompanySettings`): metinler kırpılır, MERSİS boşlukları atılır, boş
  adres ve telefon satırları atlanır; ofiste şehir ve en az bir adres
  satırı zorunlu, en fazla 5 satır ve 5 telefon.

**`stock` — stok ayarı** (koddaki `settings.stock`): `staleDays`: bu kadar
günden eski stok satırları sitede gösterilmez (0 = sınır yok; 0–365).
Örnek değer 3.

**`rich_text` — Görünüm** (koddaki `settings.richText`): biçimli metinlerin
görünümü: `headingSize` (14–32, 18), `headingColor` (#141619),
`headingUppercase` (evet), `accentColor` (#b82429), `accentWidth` (0–160,
40), `leadSize` (14–26, 18), `bodySize` (12–22, 15), `bodyColor`
(#3d4348), `strongColor` (#141619). Parantez içinde aralık ve başlangıç
değeri. Renkler `#RRGGBB` biçimindedir.

**`home_hero` — ana sayfa tanıtım alanı** (koddaki `settings.homeHero`;
Panel › Ana Sayfa Tanıtım, KARARLAR K-45; geçiş betiği
`0012_ayar-anasayfa-tanitim`):

| Alan | Açıklama | Örnek değer |
|---|---|---|
| `intervalSeconds` | Her sayfanın ekranda kalma süresi (4–12 sn) | 7 |
| `slides[]` | Sayfalar, sitedeki sırayla (1–5) | Zenweld, Force Serisi, Jasic Lazer |
| `slides[].id` | Sayfanın kimliği | `zenweld`, `force`, `jasic-lazer` |
| `slides[].active` | Yayında mı | evet |
| `slides[].tab` | Sekme adı (telefonda başlığın üstünde) | Force Serisi |
| `slides[].title`, `text` | Başlık ve metin | Kompakt gövde, tam güç |
| `slides[].points[]` | Onay işaretli maddeler (en fazla 3) | Yerinde yetkili servis… |
| `slides[].chips[]` | Kutucuk etiketler (en fazla 4) | Lazer Kaynak, Lazer Temizleme, Lazer Markalama |
| `slides[].look` | `photo` (fotoğraf arka planlı), `product-dark` (ürün · koyu atölye), `product-blueprint` (ürün · teknik çizim) | `product-dark` |
| `slides[].image` | Görselin adresi | `/images/home/force-mig-200-2.webp` |
| `slides[].bigWord` | Arka plandaki büyük yazı; boş: yok | FORCE |
| `slides[].primary` | 1. düğme `{ label, href }` | Force Serisini İncele, `/force` |
| `slides[].secondary` | 2. düğme `{ label, href }`; yoksa alan yok | Teklif Al, `/teklif-al` |
| `slides[].startsOn`, `endsOn` | Yayın tarihi (YYYY-AA-GG, Türkiye günü); yoksa alan yok | yok |

- Satır yoksa site başlangıç değerlerini kullanır
  (`defaultSettings.homeHero`).
- Kurallar tarayıcı ve sunucuda ortak (`packages/data/src/hero-rules.ts` ›
  `parseHomeHero`; [IS-KURALLARI.md › 25](IS-KURALLARI.md#25-ana-sayfa-tanıtım-alanı));
  sunucu yüklenen dosyayı (data:) kaydetmez.

**`home_videos` — ana sayfa video bölümü** (koddaki `settings.homeVideos`;
Panel › Videolar, KARARLAR K-125; geçiş betikleri `0017_anasayfa-videolari`,
`0018_video-kutuphanesi`):

| Alan | Açıklama | Örnek değer |
|---|---|---|
| `title` | Ana sayfadaki bölümün başlığı (en fazla 60 karakter) | Gerçek İşler, Gerçek Kaynak |

- Satır yoksa site başlangıç değerini kullanır (`defaultSettings.homeVideos`).
- Videoların kendisi `videos` tablosundadır
  ([`videos`](#videos--video-kütüphanesi)). `0018` geçiş betiği bu satırdaki
  eski video listesini (`videos[]`) tabloya taşıdı ve satırda yalnızca
  başlığı bıraktı.

### `payment_pos` — banka sanal POS'ları

Koddaki: `settings.shop.pos` (örnek veride 9 POS).

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `bank_short_name`, `name`, `pos_name` | text | zorunlu | Listede görünen kısa ad; banka adı; POS adı |
| `program` | text | | Kart programı: Bonus, World, Maximum, Axess, CardFinans, Paraf, Advantage, BankkartCombo. Boşsa yalnızca tek çekim |
| `merchant_no` | text | zorunlu | Bankanın verdiği üye işyeri numarası. API anahtarı ve şifre burada **yok**, yalnızca sunucuda ortam değişkeni ([SUNUCU.md](SUNUCU.md)) |
| `active` | boolean | zorunlu | |
| `is_default` | boolean | zorunlu; en fazla bir POS | Programı eşleşmeyen kartlar buradan tek çekim |
| `position` | int | zorunlu | Listedeki sıra önemlidir: aynı programda üstteki geçerli |
| `installments` | jsonb | zorunlu | Müşteriye sunulan taksitler `[{ count (2, 3, 6, 9, 12), ratePercent (vade farkı), enabled }]` |
| `commissions` | jsonb | zorunlu | Bankanın kestiği oranlar `[{ count (1 = tek çekim, 2…12), ratePercent }]` |
| `created_at`, `updated_at` | timestamptz | zorunlu (yeni) | |

### `carriers` — kargo firmaları (yeni)

Koddaki: `settings.shop.carriers` (`{ name, trackingUrl? }`; en az biri;
örnek veride Yurtiçi, Aras, MNG, PTT, Sürat, UPS, takip adresleri boş).
Panelde Mağaza Ayarları › Kargo ve Ödeme'den girilir (K-105).

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `name` | text | zorunlu; benzersiz | |
| `tracking_url` | text | | Takip sayfasının adresi; `{takip}` yerine takip numarası yazılır. Boşsa bağlantı verilmez |
| `active` | boolean | zorunlu | |
| `position` | int | zorunlu | |
| `created_at`, `updated_at` | timestamptz | zorunlu | |

Gönderinin takip bağlantısı (`packages/data/src/shipping.ts` ›
`trackingLink`): gönderideki firma adıyla listedeki firma bulunur
(büyük/küçük harf fark etmez), `{takip}` yerine boşlukları atılmış takip
numarası yazılır. Firmanın API'si ileride bağlanırsa bağlantı bilgisi bu
kayda eklenir; anahtar ve şifre yalnızca sunucuda ortam değişkeni olur.

### `bank_accounts` — havale hesapları

Koddaki: `settings.shop.bankAccounts` (`{ id, bankName, accountHolder,
iban }`; örnek veride 2 hesap).

| Kolon | Tür | Kural |
|---|---|---|
| `id` | text | anahtar |
| `bank_name`, `account_holder`, `iban` | text | zorunlu |
| `position` | int | zorunlu (yeni) |
| `created_at`, `updated_at` | timestamptz | zorunlu (yeni) |

Panelde banka adı ve IBAN zorunludur; hesap sahibi boş kalabilir (boş metin).

---

## 11. Formlar, e-postalar, kayıt numaraları ve değişiklik kaydı

### E-posta formlarının kayıtları (yeni)

Sahibinin kararı (K-81): iletişim formu, ürün destek sorusu ve bayilik
başvurusu e-postayla birlikte kayıt olarak da saklanır.

- **Veritabanı modunda** kayıt bu tablolara yazılır; e-posta gitmese de
  kayıt alınır, gidip gitmediği ve metni `email_log`'dadır
  ([SUNUCU.md › Formlar](SUNUCU.md#formlar)).
- **Demo modunda** kayıt, e-posta gidince tarayıcıdaki verinin isteğe bağlı
  listelerine yazılır (`dealerApplications`, `supportMessages`; K-109) ve
  yalnızca formu gönderen tarayıcıda görünür.
  Alanlar tablolarla aynıdır. Örnek veride altı mesaj vardır (K-130;
  [18](#18-örnek-veri-ve-veri-sürümü)).
- Mesaja panelden e-posta yazılınca mesaj `answered` olur; üyenin mesajları
  ve yanıtları (mesaja bağlı, panelden yazılmış giden e-postalar,
  `email_log.actor_name` dolu) Hesabım › Mesajlarım'da okunur (K-130;
  [IS-KURALLARI.md](IS-KURALLARI.md) › 18).
- Panelde Bayilik Başvuruları ve Mesajlar ekranlarında görünür; kayıtlar
  panelden silinmez (K-100). Panelin kullandığı kayıt türleri
  `packages/db/src/admin-requests.ts`'tedir (`DealerApplicationRecord`,
  `SupportMessageRecord`).
- Bülten kaydı bunlara girmez; bülten servisi kararını bekliyor
  ([YAPILACAKLAR.md](YAPILACAKLAR.md) › Bülten ve İYS).

`dealer_applications` — Bayilik Başvurusu:

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `status` | text | zorunlu; `new`, `reviewing`, `approved`, `rejected` | |
| `company_name` | text | zorunlu | Firma ünvanı |
| `tax_info` | text | | "Vergi dairesi / no" (formda tek alan) |
| `city`, `sector`, `brands` | text | | Şehir, faaliyet alanı, çalıştığı markalar |
| `years_in_sector` | text | `0-2`, `3-5`, `6-10`, `10+` | |
| `has_showroom`, `has_service` | boolean | | Showroom / teknik servis var mı |
| `contact_name`, `phone` | text | | |
| `email` | text | zorunlu | |
| `message` | text | | Not |
| `user_id` | text | → `users` (boşalır) | Giriş yapmışsa |
| `dealer_id` | text | → `dealers` (boşalır) | Başvuru onaylanıp bayi kaydı açılınca |
| `admin_note` | text | | |
| `created_at`, `updated_at` | timestamptz | zorunlu | |

`support_messages` — İletişim formu ve ürün sayfasındaki destek sorusu:

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | text | anahtar | |
| `type` | text | zorunlu; `iletisim`, `urun-destek` | |
| `status` | text | zorunlu; `new`, `read`, `answered` | |
| `name`, `email`, `phone` | text | | |
| `subject` | text | | İletişim formunda konu |
| `message` | text | zorunlu | |
| `product_id` | text | → `products` (boşalır) | Ürün sorusunda |
| `product_name`, `product_sku` | text | | Kopya |
| `page_url` | text | | Formun gönderildiği sayfa |
| `user_id` | text | → `users` (boşalır); dizinli | Giriş yapmışsa; Hesabım › Mesajlarım bununla okunur (K-130; geçiş betiği `0021_mesajlar-uye`) |
| `admin_note` | text | | |
| `created_at`, `updated_at` | timestamptz | zorunlu | |

### `email_settings` — e-posta türlerinin adresleri (yeni)

Sahibinin kararı (K-116): sitenin her e-posta türünün gönderici adresi ve
Zenweld'e giden e-postanın alıcıları tür başına tutulur; başlangıçta hepsi
info@zenweld.com'dur. Panelde E-posta › (tür) › Adresler'den değişir.
Önceki `email_recipients` tablosu (yalnızca alıcılar) geçiş betiği
`0015_eposta-bolumu` ile buraya taşındı ve kaldırıldı.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `type` | text | anahtar; aşağıdaki türlerden biri | E-posta türü (koddaki `EMAIL_KINDS`) |
| `sender` | text | | Gönderici adres; boşsa varsayılan |
| `recipients` | text[] | zorunlu (boş olabilir) | Zenweld'e giden e-postanın alıcıları: en fazla 10 geçerli adres, küçük harf, tekrarsız; boşsa varsayılan |
| `updated_at` | timestamptz | zorunlu | |
| `updated_by` | text | → `users` (boşalır) | |

- Gönderici ya da alıcıdan en az biri yazılıdır; ikisi de boşaltılınca
  satır silinir. Satırı olmayan tür sunucudaki varsayılan adresleri kullanır:
  alıcı `SUPPORT_EMAIL` (yoksa info@zenweld.com), gönderici `SUPPORT_FROM`
  (yoksa `SUPPORT_EMAIL`).
- Yalnızca müşteriye giden türlerde (şifre sıfırlama, bülten) alıcı
  yazılmaz.
- Demo modunda liste tarayıcıda (`emailSettings[]`) saklanır; e-postaları
  sunucu gönderdiği için gönderimde kullanılmaz.

**E-posta türleri** (paneldeki sekme sırasıyla;
[IS-KURALLARI.md › 18](IS-KURALLARI.md#18-e-postalar)):

| `type` | Sekme | Sitenin bugün gönderdiği |
|---|---|---|
| `siparis` | Sipariş | Yeni sipariş (Zenweld'e) |
| `iade` | İade | İade talebi (Zenweld'e) |
| `teklif` | Teklif | Teklif Al (Zenweld'e) |
| `servis` | Servis | Servis Talebi (Zenweld'e; müşteriye "talebiniz alındı"); yetkili servise panelden yazılır (K-117) |
| `garanti` | Garanti | Garanti Kaydı (Zenweld'e) |
| `yorum` | Yorum | Ürün değerlendirmesi (Zenweld'e) |
| `uye` | Üyelik | Üye Ol (Zenweld'e); e-posta doğrulama bağlantısı ve kayıtlı e-postayla kayıt denemesinin bilgisi (üyeye; K-184; bağlantı yazışmalarda saklanmaz) |
| `iletisim` | İletişim | İletişim formu (Zenweld'e) |
| `urun-destek` | Ürün Sorusu | Ürün sayfasındaki destek sorusu (Zenweld'e) |
| `bayilik` | Bayilik | Bayilik Başvurusu (Zenweld'e) |
| `sifre-sifirlama` | Şifre Sıfırlama | Şifremi Unuttum (müşteriye; K-95) |
| `bulten` | Bülten | Henüz e-posta yok (İYS kaydı bekleniyor) |

Her türde panelden müşteriye ya da başka bir adrese e-posta da yazılır;
o e-posta türün göndericisinden gider.

### `email_log` — yazışmalar (yeni)

Sahibinin kararı (K-81, K-116): sitenin gönderdiği her e-posta (form
bildirimi, müşteriye giden, panelden yazılan) ve posta kutusundan panele
alınan yanıtlar metniyle tutulur. Panelde E-posta › (tür) › Yazışmalar'da ve
kaydın kendi ekranında (servis talebi, mesaj) listelenir.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | bigint | anahtar; sırayla artar | |
| `type` | text | zorunlu; e-posta türlerinden biri | Hangi özellik için gönderildiği ya da geldiği |
| `direction` | text | zorunlu; `out`, `in` | `out`: siteden giden; `in`: posta kutusundan gelen |
| `source_path` | text | | Formun gönderildiği sayfa (`/iletisim`, `/urun/ultimate-250-mtc`) |
| `entity_type`, `entity_id` | text | | Bağlı kayıt (ör. `quotes` + teklifin kimliği, `service_requests` + talebin kimliği) |
| `from_address` | text | | Gönderen adres |
| `recipients` | text[] | zorunlu | Gönderildiği adresler (gelen e-postada Kime ve Bilgi) |
| `reply_to` | text | | Yanıtla denince gidilecek adres (formu dolduran) |
| `subject` | text | zorunlu | Konu satırı |
| `body` | text | | Düz metin (en fazla 50.000 karakter); K-116'dan önce gönderilenlerde boş |
| `status` | text | zorunlu; `sent`, `failed`, `skipped`, `received` | `skipped`: e-posta servisinin anahtarı tanımlı değil ya da bot tuzağı; `received` yalnızca gelen e-postada |
| `provider_message_id` | text | | E-posta servisinin verdiği numara |
| `message_id` | text | gelen e-postada tekrarsız | E-postanın Message-ID başlığı: yanıtı eşleştirmek ve aynı e-postayı iki kez almamak için |
| `parent_id` | bigint | → `email_log` (boşalır) | Yanıtlanan e-posta |
| `attachments` | text[] | zorunlu (boş olabilir) | Gelen e-postanın eklerinin adları; dosyalar posta kutusunda kalır |
| `actor_user_id` | text | → `users` (boşalır) | Panelden gönderen yönetici |
| `actor_name` | text | | Yöneticinin adı (kopya; hesap silinse de okunur) |
| `error` | text | | Hata mesajı |
| `sender_mismatch` | boolean | zorunlu; varsayılan `false` | Gelen e-posta yalnızca kayıt numarasıyla eşleşti ve gönderen kayıttaki e-posta değil; panelde "Gönderen farklı" uyarısı (geçiş betiği `0040`) |
| `created_at` | timestamptz | zorunlu | Gönderilme anı; gelen e-postada e-postanın kendi tarihi (`Date` başlığı; yoksa ya da okuma anından ileriyse okuma anı) |

Aranır: türe, bağlı kayda, Message-ID'ye ve tarihe göre. Metin kişisel veri
içerir; saklama süresi açık sorudur ([13](#13-açık-sorular)). Demo modunda
yazışmalar tarayıcıda (`emailMessages[]`) durur: örnek yazışmalar ve panelden
yazılan, gönderilmeyen e-postalar.

### `mailbox_state` — posta kutusu okuması (yeni)

K-116: sunucunun okuduğu her posta kutusunda en son okunan e-postanın yeri.
Bir sonraki okuma oradan devam eder; okunan e-posta kutuda olduğu gibi kalır.

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `mailbox` | text | anahtar | `imap:info@zenweld.com/INBOX` ya da `klasor:/yol` (deneme) |
| `uid_validity` | bigint | | Kutunun numaralama dönemi (IMAP UIDVALIDITY); değişirse son 7 gün yeniden okunur |
| `last_uid` | bigint | zorunlu; varsayılan 0 | En son okunan e-postanın kutudaki sıra numarası (IMAP UID) |
| `checked_at` | timestamptz | | Son okuma |
| `last_error` | text | | Son okumanın hatası; başarılıysa boş |

### `record_counters` — kayıt numaraları

Koddaki: `recordCounters` (ön ek → sayı, ör. `"TKL-2026-": 49`).

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `prefix` | text | anahtar | `TKL-2026-` |
| `last_number` | int | zorunlu | Son verilen numara |

**Numara biçimleri** (yıl Türkiye saatine göre):

| Kayıt | Biçim | Örnek |
|---|---|---|
| Sipariş | `SIP-<yıl>-<5 hane>` | SIP-2026-00003 |
| Teklif | `TKL-<yıl>-<4 hane>` | TKL-2026-0004 |
| Servis talebi | `SRV-<yıl>-<4 hane>` | SRV-2026-0034 |
| İade talebi | `IAD-<yıl>-<4 hane>` | IAD-2026-0001 |

- Numara o yıl şimdiye kadar verilmiş en büyük numaranın bir fazlasıdır;
  her yıl 1'den başlar.
- Silinen kaydın numarası yeniden verilmez, en son kayıt silinse de
  (K-64; [IS-KURALLARI.md › 17](IS-KURALLARI.md#17-kayıt-numaraları)).
- Numara kayıt anında, tek bir işlemde artırılıp okunur; aynı anda gelen
  iki kayıt aynı numarayı alamaz.
- Sipariş, iade, teklif ve servis talebi numarasını veren sunucu
  (`nextRecordCode`), sayaç yoksa ya da tablodaki en büyük numaranın
  gerisindeyse o numaradan devam eder
  (örnek veriyle yüklenen siparişlerde sayaç boştur).

### `audit_log` — panel değişiklik kaydı (yeni)

Sahibinin kararı (K-81): panelde yapılan her değişiklik kaydedilir. Panelde
Ayarlar › İşlem Kaydı'nda listelenir; demo modunda kayıt tutulmaz (K-109).

| Kolon | Tür | Kural | Açıklama |
|---|---|---|---|
| `id` | bigint | anahtar; sırayla artar | |
| `at` | timestamptz | zorunlu | |
| `actor_user_id` | text | bağlantısız | İşlemi yapan yönetici; kayıt değiştirilemediği için yönetici silinse de kimlik kalır. Başarısız panel girişinde boş (deneyen bilinmez) |
| `actor_name` | text | zorunlu | Kopya; yönetici silinse de okunur. Başarısız girişte "Bilinmiyor" |
| `action` | text | zorunlu; `create`, `update`, `delete`, `login`, `logout`, `login_failed` | Panele giriş ve çıkışlar da yazılır; başarısız panel girişi `login_failed` |
| `entity_type` | text | zorunlu | Tablo adı (`products`, `orders`…); giriş/çıkışta `users`; başarısız girişte `admin_login` (`entity_id` ve `entity_label` yazılan e-posta, `changes` `{ Sonuç }`: şifre hatalı, giriş kilitli ya da askıda); panelden dosya yüklemede `files` (`entity_id` depodaki anahtar, `entity_label` dosyanın yüklenirkenki adı) |
| `entity_id` | text | zorunlu | Girişte yöneticinin kendi kimliği |
| `entity_label` | text | | Okunur ad (ürün adı, sipariş no) |
| `changes` | jsonb | | Değişen alanlar: `{ alan: [eski, yeni] }`; oluşturmada kaydın ilk hali, silmede son hali |
| `ip` | inet | | |

- Kayıt, değişiklikle aynı işlemde yazılır; değişiklik yapılıp kaydı
  düşmemesi olamaz.
- Kayıtlar sonradan değiştirilemez ve elle silinemez (yalnızca eklenir).
- **2 yıl** saklanır (sahibinin kararı, K-81). Daha eski kayıtları
  `purge_audit_log()` siler; bunun her gün çalışması için zamanlayıcı henüz
  kurulmadı ([SUNUCU.md › 3](SUNUCU.md#3-barındırma-zamanlanmış-işler-ve-güvenlik-başlıkları)).
- Şifre özeti ve oturum bilgisi `changes`'e yazılmaz.
- Aranır: kayda göre (`entity_type`, `entity_id`) ve tarihe göre.

---

## 12. Tablo listesi

| Bölüm | Tablolar | Sayı |
|---|---|---|
| Katalog | `category_groups`, `categories`, `category_option_definitions`, `category_filters`, `category_filter_values`, `option_definitions`, `option_values`, `products`, `product_options`, `product_variants`, `product_variant_values`, `product_filter_values`, `sku_codes`, `redirects` | 14 |
| Bayi ve stok | `dealers`, `retailers`, `dealer_stock`, `retailer_stock`, `stock_imports`, `sku_aliases` | 6 |
| Zenweld depo stoğu ve sipariş aktarımı (SAP) | `warehouse_stock`, `sap_sync_runs`, `sap_order_exports` | 3 |
| Üyeler | `users`, `addresses`, `sessions`, `password_reset_tokens`, `email_verification_tokens`, `login_attempts`, `favourites` | 7 |
| Teklif | `quotes`, `quote_items` | 2 |
| Sipariş, kargo ve iade | `orders`, `order_items`, `order_status_history`, `payment_transactions`, `shipments`, `return_requests`, `return_request_items` | 7 |
| Kuponlar | `coupons`, `coupon_targets`, `coupon_customers`, `coupon_redemptions` | 4 |
| Servis, garanti, yorum | `service_requests`, `service_request_events`, `service_request_parts`, `service_request_charges`, `service_request_approvals`, `warranties`, `reviews` | 7 |
| Teknik servis | `service_accounts`, `service_technicians`, `service_sessions`, `service_password_reset_tokens`, `machine_serials`, `spare_parts`, `spare_part_models`, `schematics`, `schematic_parts`, `service_operations`, `installation_prices`, `service_rates` | 12 |
| İçerik | `blog_posts`, `news`, `events`, `faqs`, `videos`, `sales_reps`, `legal_pages`, `about_page`, `page_seo`, `document_pages`, `documents` | 11 |
| Ayarlar, ödeme ve kargo | `settings`, `payment_pos`, `bank_accounts`, `carriers` | 4 |
| Formlar | `dealer_applications`, `support_messages` | 2 |
| Sistem | `email_settings`, `email_log`, `mailbox_state`, `record_counters`, `audit_log` | 5 |
| **Toplam** | | **84** |

---

## 13. Açık sorular

1. **Kişisel verilerin saklama süresi (KVKK):** Sipariş faturasındaki T.C.
   kimlik no, form kayıtları, metniyle saklanan yazışmalar (K-116) ve silinen
   üyenin geçmiş kayıtları ne kadar tutulacak? Sahibi avukata soracak
   ([YAPILACAKLAR.md](YAPILACAKLAR.md) › Hesap silme). Cevaba göre bu
   dosyaya saklama süreleri ve kendiliğinden silme eklenir.
2. **SAP stok görünümü (SAP ekibi):** Adı `AVAILABLE_STOCK` olacak
   (kesinleşmedi), 15 dakikada bir okunacak (K-84). Kolonları (kalem kodu,
   kullanılabilir miktar, kalem adı) ve sunucunun bağlanma yolu (SAP
   Business One Service Layer ya da veritabanına salt okunur kullanıcı)
   bekleniyor. Cevaba göre `warehouse_stock`'a kolon eklenebilir.
3. **Site siparişlerinin SAP'a aktarılması:** Aktarım sırası
   (`sap_order_exports`) ve SAP belge numarası kolonu hazır (K-84, K-108).
   SAP'ın sipariş API'sinin (ör. `SALES_ORDER`) bilgileri gelince siparişi
   SAP'a yazan parça eklenir; gerekirse siparişe yeni kolonlar eklenir.
   Aktarımın açılıp açılmayacağı canlıdan önce kararlaştırılır (K-136).
4. **SAP'tan seri numarası (SAP ekibi):** Makinelerin seri numarası, çıkış
   tarihi ve alıcısı SAP satış kayıtlarından okunacak (K-132). Görünümün
   adı ve kolonları bekleniyor ([YAPILACAKLAR.md](YAPILACAKLAR.md) ›
   Şirketten öğrenilecekler › SAP danışmanı › Seri numaraları). Tablosu
   teknik servis modülünün 2. aşamasında eklenir
   ([TEKNIK-SERVIS.md](TEKNIK-SERVIS.md)).

---

## 14. İlişkiler

Koddaki alan adlarıyla; tablodaki bağlar her tablonun "Kural" sütununda
yazar.

| Kayıt | Bağlı olduğu | Alan | Not |
|---|---|---|---|
| Kategori | Grup | `section` + `group` (grubun linki) | Tabloda grup kimliğiyle (`group_id`) |
| Kategori | Seçenek tanımları | `optionIds[]` | Çoka çok; yalnızca "listelensin" bağı |
| Kategori | Filtreler | `filters[]` | Filtreler kategorinin içindedir (kategoriye özel, ortak değil) |
| Ürün | Kategori | `categorySlug` (+ `section`) | Tabloda kategori kimliğiyle (`category_id`); bölüm kategoriden gelir |
| Ürün | Seçenek tanımları | `options.optionIds[]` | Ürün başına en fazla 3 tanım, sayfadaki sırasıyla |
| Varyant (kombinasyon) | Seçenek değerleri | `options.variants[].values` | Ürünün her seçeneğinden bir değer; değer o tanımdan olmalı |
| Ürün | Kategorisinin filtre değerleri | `filterValues` | Filtre başına bir ya da birden çok değer; yalnızca kendi kategorisinin filtreleri |
| Bayi | Online satıcı | `retailerId` | Bire bir: bir mağaza en fazla bir bayiye bağlı |
| Bayi stok satırı | Bayi, ürün, varyant | `dealerId`, `productId`, `variantId` | [Stok tabloları](#stok-tabloları--dealer_stock-retailer_stock-stock_imports-sku_aliases) |
| Satıcı stok satırı | Satıcı, ürün, varyant | `retailerId`, `productId`, `variantId` | |
| Stok işlemi | Bayi ya da satıcı | `sourceType` + `sourceId` | |
| Kod eşleştirmesi | Bayi/satıcı, ürün, varyant | `sourceId`, `productId`, `variantId` | |
| Depo stoğu | Ürün ya da varyant | `sapItemCode` | Kimlikle değil SAP koduyla eşleşir |
| Adres | Üye | `userId` | |
| Teklif | Üye (isteğe bağlı) | `userId` | Ziyaretçi de teklif ister |
| Teklif satırı | Ürün | `productId` | Ad, kod ve seçenek kopya |
| Sipariş | Üye (zorunlu) | `userId` | Sipariş yalnızca üyeden |
| İade talebi | Sipariş, üye | `orderId`, `userId` | Satırları siparişin satırlarına sırayla (`line`) bağlı |
| Sipariş satırı | Ürün | `productId` | Ad, kod, seçenek ve fiyat kopya |
| Sipariş | Kupon (isteğe bağlı) | `coupon.couponId` | Kod ve indirim kopya |
| Kupon | Ürünler, kategoriler | `productIds[]`, `categoryIds[]` | Kapsam "seçilenler" ise; kategori kimlikle bağlı |
| Kişiye özel kupon | Üye (e-postayla) | `customerEmails[]` | Kimlikle değil e-postayla eşleşir; kişi henüz üye olmayabilir |
| Kupon kullanımı | Kupon, sipariş, üye | `couponId`, `orderId`, `userId` | Siparişte en fazla bir |
| Servis talebi | Kategori, ürün, üye (isteğe bağlı) | `categorySlug`, `productId`, `userId` | Tabloda kategori kimliğiyle |
| Servis talebi | Servis noktası: bayi ya da merkez (isteğe bağlı) | `serviceDealerId`, `serviceCenter` | İkisi birden olmaz (kodda da tip buna izin vermez: `ServiceRequestPoint`); merkez servisin yeri ilk aktif merkez servis hesabından okunur |
| Servis talebi | Seri numarası, garanti kaydı | `serialNumber` | Kimlikle değil seri numarasıyla (boşluksuz, büyük harf; K-178) eşleşir |
| Maliyet satırı | Servis talebi, yedek parça | `parts[]`, `partId` | Kod, ad ve fiyat kopya |
| Yedek parça | Modeller (ürünler) | `productIds[]` | Çoka çok |
| Patlak şema | Model (ürün); numaraları yedek parçaya | `productId`, `parts[].partId` | |
| Değişiklik kaydı satırı | Servis talebi | `events[]` | Tabloda `service_request_events.request_id` |
| Garanti kaydı | Kategori, ürün | `categorySlug`, `productId` | Tabloda kategori kimliğiyle. Üyeye e-postayla eşleşir (kimlikle değil) |
| Teknik servis hesabı | Bayi (yetkili servis hesabında) | `dealerId` | Merkez servis hesabında yok. Üyelerle bağı yoktur |
| Teknisyen | Bayi (yetkili serviste) | `dealerId` | Boşsa merkez servisin teknisyeni; hesaba değil servis noktasına bağlı |
| Seri numarası | Ürün, varyant, bayi (hepsi isteğe bağlı) | `productId`, `variantId`, `dealerId` | Ürün SAP kalem koduyla, bayi alıcının VKN'siyle bulunur. Site siparişine kimlikle değil numarayla (`orderCode`) eşleşir |
| Yorum | Ürün, üye (isteğe bağlı) | `productId`, `userId` | Seçenekten bağımsız; bütün seçenekler aynı yorumları görür |
| Belge | Ürün (isteğe bağlı) | `productId` | |
| Form kayıtları | Üye, ürün, bayi (isteğe bağlı) | `userId`, `productId`, `dealerId` | Başvurudan bayi açılınca `dealerId` |

---

## 15. Benzersiz alanlar

| Ne | Kapsam | Not |
|---|---|---|
| Ürün kodu ve varyant kodları | Tek havuz | Ürün kodu, başka ürünün kodu ya da herhangi bir varyantın koduyla aynı olamaz. Boşluksuz ve büyük harfe çevrilerek karşılaştırılır. Veritabanında `sku_codes` ve tetikleyiciyle |
| Ürün linki | Ürünler | |
| Kategori linki | Bütün site | |
| Grup linki | Bölüm içinde | |
| Blog, haber, etkinlik linki | Kendi türü içinde | |
| Seçenek tanımı adı | Tanımlar | Türkçe büyük/küçük harf duyarsız |
| Seçenek değeri adı | Tanım içinde | Türkçe büyük/küçük harf duyarsız |
| Filtre adı / filtre değeri adı | Kategori içinde / filtre içinde | Türkçe büyük/küçük harf duyarsız |
| Ürünün varyantı | Ürün + kombinasyon | Bir kombinasyon bir üründe bir kez |
| Üye e-postası | Üyeler | Büyük/küçük harf duyarsız |
| Teknik servis kullanıcı adı | Servis hesapları | Küçük harfe çevrilerek |
| Teknisyen adı | Servis noktası içinde | Türkçe büyük/küçük harf duyarsız |
| Garanti seri numarası | Garantiler | Büyük harfe çevrilerek |
| Makine seri numarası | Seri numaraları | Büyük harfe çevrilerek. Garantilerdeki seri numarasından ayrı bir listedir |
| Bayinin online mağazası | Bayiler | Bir mağaza en fazla bir bayiye |
| Stok satırı | Kaynak + ürün + varyant | |
| Kod eşleştirmesi | Kaynak + kod | |
| Kupon kodu | Kuponlar | Büyük harfe çevrilerek |
| Siparişin kupon kullanımı | Siparişler | Siparişte en fazla bir kupon |
| Sipariş, teklif, servis, iade numarası | Kendi türü içinde | |
| Aynı sipariş isteği | Üyenin siparişleri | Aynı istek (`request_id`) iki kez gelirse tek sipariş açılır |
| Yedek parça kodu | Yedek parçalar | Büyük harfe çevrilerek (i ve I aynı sayılır) |
| İşçilik işlemi adı | İşçilik işlemleri | Türkçe büyük/küçük harf duyarsız |
| YouTube videosu | Videolar | Aynı YouTube videosu (kimliği) iki kez eklenmez |
| Kargo firması adı | Kargo firmaları | |
| Gelen e-posta | Gelen e-postalar | Aynı e-posta (Message-ID) iki kez kaydedilmez |
| Varsayılan POS | POS'lar | En fazla bir |
| Varsayılan adres | Üyenin adresleri | Tam olarak bir (adresi varsa) |

Demo modunda bu kuralları panel ve site denetler; veritabanında ayrıca
tabloların benzersiz dizinleri ve kurallarıyla sağlanır (her tablonun
"Kural" sütunu).

---

## 16. Silme kuralları

| Silinen | Engel | Birlikte silinen / değişen |
|---|---|---|
| Ürün | — | Bayi ve satıcı stok satırları, kod eşleştirmeleri, varyantlar, favoriler, yönlendirmeler, kuponların kapsamındaki ürün. Belgelerdeki ve videolardaki ürün bağı kalkar (belge ve video kalır). Sipariş, teklif, iade, garanti, servis ve yorum kayıtları kalır (bağ boşalır). Seri numaraları kalır, ürün bağı boşalır (panelde "Eşleşmeyen" olur). Yedek parçanın bu modelle bağı, modelin patlak şemaları ve kurulum fiyatı silinir |
| Ürünün bir varyantı (kombinasyonu) | — | O varyantın stok satırları ve kod eşleştirmeleri; eski ürün linki yönlendirmesi. Ürünün seçenek listesi (tanımları) değişirse bütün varyantlı stok satırları |
| Kategori | İçinde ürün varsa silinmez | Kuponların kapsamındaki kategori; servis talebi ve garantideki kategori bağı boşalır |
| Kupon | Siparişte kullanıldıysa silinmez (pasife alınır) | — |
| Kategori filtresi ya da filtre değeri | — (kaç üründe işaretli olduğu söylenip onay istenir) | Kategorinin ürünlerindeki o filtre ya da değer |
| Grup | İçinde kategori varsa silinmez | — |
| Seçenek tanımı | Bir üründe kullanılıyorsa silinmez | Kategorilerdeki bağı |
| Seçenek değeri | Bir üründe kullanılıyorsa silinmez | — |
| Bayi | — (teknik servis hesabı varsa onayda söylenir) | Stok satırları, stok işlemleri, kod eşleştirmeleri; teknik servis hesapları (oturumlarıyla) ve teknisyenleri; servis taleplerindeki yetkili servis bağı (`service_dealer_id`), başvurudaki bayi bağı ve seri numaralarındaki bayi bağı boşalır (seri numarası kalır). Demo modunda talepteki ve başvurudaki bağ boşalmaz ([2](#2-tarayıcıdaki-veri-ile-tablolar-arasındaki-farklar)) |
| Teknik servis hesabı | — | Oturumları ve şifre sıfırlama anahtarları |
| Yedek parça | — | Modellerle bağı ve şemalardaki numaraları silinir; maliyet listesindeki satırlar kalır (kod, ad ve fiyat kopyadır) |
| Seri numarası | Panelden silinmez (yalnızca SAP okuması yazar; K-132) | — |
| Online satıcı | — | Stok satırları, stok işlemleri, kod eşleştirmeleri; bağlı bayinin `retailer_id`'si boşalır |
| Üye (panelden ya da üyenin kendisi Hesabım'dan) | Son aktif yönetici silinemez; panelde yönetici satırı silinemez | Kayıtlı adresleri, oturumları ve favorileri. Siparişleri, teklifleri, servis talepleri, iade talepleri, yorumları, kupon kullanımları, bayilik başvuruları ve mesajları kalır (geçmiş kayıt; bağ boşalır); garanti kayıtları üyeye e-postayla bağlı olduğu için olduğu gibi kalır |
| Teklif | — | Satırları; numarası boşta kalır (yeniden verilmez) |
| Garanti, yorum, SSS, temsilci, teknisyen, haber, blog, etkinlik | — | Blog, haber ve etkinliğin yönlendirmeleri |
| Belge | — | Dosyası (adresi girilen belgede yalnızca kayıt) |
| Yasal metin | Silinemez | — |
| Sipariş, servis talebi, iade talebi | Panelde silinmez | — |
| Bayilik başvurusu, mesaj | Panelde silinmez (K-100) | — |
| Yazışma (`email_log`) | Panelde silinmez (K-116) | Yanıtlanan e-posta silinirse yanıtın bağı boşalır |
| İşlem kaydı (`audit_log`) | Elle silinmez | 2 yıldan eskisi her gün kendiliğinden silinir |

---

## 17. Tarayıcıda tutulanlar

| Anahtar | Yer | İçerik | Veritabanı modunda |
|---|---|---|---|
| `zenweld.db.v1` | localStorage | Bütün veri (`ZenweldDatabase`, `version` alanıyla) | Yazılmaz; demodan kalan silinir |
| `zenweld.session.v1` | localStorage | Site oturumu: üyenin kimliği | Sunucu oturumu (`sessions`, çerez) |
| `zenweld.admin.session.v1` | localStorage | Panel oturumu: yöneticinin kimliği | Sunucu oturumu (`sessions`, çerez) |
| `zenweld.service.session.v1` | localStorage | Teknik servis oturumu: servis hesabının kimliği | Sunucu oturumu (`service_sessions`, çerez `zw_servis`) |
| `zenweld.cart.v1` | localStorage | Sepet: `[{ productId, variantId?, quantity }]` (eski `selection` biçimli satırlar tek seçenekte okunur) | Tarayıcıda kalır; fiyat her açılışta üründen hesaplanır |
| `zenweld.cart.coupon.v1` | localStorage | Sepete uygulanan kupon kodu (büyük harf); sipariş verilince silinir | Tarayıcıda kalır; indirim sunucuda yeniden hesaplanır |
| `zenweld.quotelist.v1` | localStorage | Teklif listesi: `[{ productId, variantId?, productName, quantity }]` | Tarayıcıda kalır |
| `zenweld.favourites.v1` | localStorage | Favori ürün kimlikleri (giriş yapmamış ziyaretçi ve demo modu) | Giriş yapmış üyenin favorileri `favourites` tablosunda; girişte bu liste hesaba eklenir ve boşaltılır (K-96) |
| `zenweld.cookie-consent.v1` | localStorage | Çerez tercihi: `{ choice: "all" | "necessary", at }` | Tarayıcıda kalır |
| `zw_panel_aralik` | çerez (`/yonetim`) | Panel ana sayfasındaki dönem seçimi (`day`, `week`, `month`, `year`; eski değerler `month` sayılır) | Sunucu da okur: özet sunucuda hesaplanır |
| `zenweld.welcome.seen` | sessionStorage | Karşılama penceresi bu oturumda kapatıldı (yalnızca ana sayfada çıkar; K-187) | Tarayıcıda kalır |
| `zenweld.files.v1` | IndexedDB (`files`) | Belgelerin dosyaları (demo modu) | Dosya deposu |

- Sepet ve teklif listesindeki ürün yayından kalkarsa ya da seçeneği artık
  yoksa o satır gösterilmez.
- Sepette fiyat saklanmaz; her açılışta ürünün güncel fiyatından hesaplanır.

---

## 18. Örnek veri ve veri sürümü

**Veri sürümü (`DB_VERSION`, yalnızca demo modu):**

- `packages/data/src/index.ts`'tedir (bugün 126).
- Tarayıcıdaki kaydın `version` alanı bu sayıyla tutmazsa veri silinir ve
  örnek veriyle yeniden kurulur. Tutarsa kayıt sonraki açılışlarda da
  kullanılır; yalnızca panelde dokunulmamış örnek bayi ve satıcıların stok
  tarihleri her açılışta bugüne kaydırılır (yoksa siteyi 3 gün sonra
  yeniden açan ziyaretçi stok geçerlilik süresi yüzünden hiç bayi ve satıcı stoğu
  görmezdi; [STOK.md](STOK.md) › Kurallar). Kaydırılan tarihler depoya
  hemen yazılmaz, bir sonraki kayıtla yazılır.
- Tarayıcının deposu kapalıysa (ör. bütün çerezler engellenmiş) veri
  yalnızca bellekte tutulur ve örnek veri sitenin açıldığı ana göre kurulur.
- Kayıt bozuksa (okunamıyorsa) örnek veriyle yeniden kurulur.
- Depo doluysa (yazılamıyorsa) değişiklik hiç uygulanmaz, ekrandaki veri
  eski halinde kalır; panelde uyarı çıkar.
- Başka sekmede yapılan değişiklik bu sekmeye de alınır; bu sekmenin
  sonraki kaydı onu silmez.
- Test: `tests/unit/demo-deposu.test.ts` (boş depo, aynı ve farklı sürüm,
  bozuk kayıt, depo dolu, başka sekme, depo kapalı).
- Örnek veri ya da kayıtların şekli her değiştiğinde artırılır. **Dikkat:**
  Artırınca demo tarayıcılarındaki panel değişiklikleri kaybolur.
- Veritabanı modunda veri sürümü kullanılmaz; tablo değişiklikleri geçiş
  betikleriyle yapılır, veri silinmez ([SUNUCU.md](SUNUCU.md) › Geçiş
  betikleri).
- Aynı örnek veri `npm run db:seed` ile bilgisayardaki PostgreSQL'e de
  yüklenir; canlıya ve denemeye `npm run db:yukle` ne yüklendiğini seçer
  (K-91; [SUNUCU.md › Veri yükleme](SUNUCU.md#veri-yükleme)).

**Örnek veri** (`packages/data/src/seed/`):

| Kayıt | Sayı | Not |
|---|---|---|
| Ürün | 40 | Hepsi Ekipmanlar'da (sahibinin listeleri; fiyat temsili, Force serisi dışında içerik örnek, KARARLAR K-73, K-75). Güvenlik, Aksesuarlar ve Dolgu Metalleri'ndeki 48 örnek ürün sahibinin isteğiyle silindi; bu bölümlerin kategorileri boş (KARARLAR K-78). 17'si seçenekli (makineler). Ekipmanların 25'inde sahibinin fotoğrafı var, Force serisinin 5'inde geçici ortak fotoğraf, 10'unda kategori çizimi; soğutmalı makinede her kombinasyon kendi soğutma halinin fotoğrafını gösterir (K-77) |
| Grup / kategori | 12 / 50 | Aksesuarlar'daki Lazer Aksesuarları grubunun 5 kategorisinde henüz ürün yok (KARARLAR K-05 eki). Ekipmanların 8 alt kategorisinde filtre var (KARARLAR K-76); ürünlere yalnızca Model Serisi eşli |
| Seçenek tanımı | 4 | Soğutma, Torç Uzunluğu, Ara Paket Uzunluğu (temsili), Tepe Güç |
| Bayi / online satıcı | 29 / 9 | 9 bayi yetkili servis. Bayilerin VKN'si temsili (`3900000015`–`3900000290`) |
| Stok satırı (bayi / satıcı) | ~380 / ~205 | Her durumdan bir örnek (K-176): 4 bayinin listesi (online mağazası olan iki Force bayisi, satırlarında ürün linki; Force bayisi olmayan ve dosyasında 2 kodu tanınmayan bayi; 5 gün önce güncellenmiş, online mağazası olmayan Force bayisi) ve kendi listesi olan 2 online satıcının listesi (biri güncel, biri 5 gün önce). Diğer bayilerin listesi yok. Veri ilk kurulduğunda o günün tarihiyle üretilir (son yükleme 0–29 saat önce). Demo modunda panelde dokunulmamış kaynakların tarihleri her açılışta bugüne kaydırılır (yukarıda) |
| Zenweld depo stoğu (SAP kalemi) | 50 | 3'ü stoksuz ([4](#warehouse_stock-ve-sap_sync_runs--zenweld-depo-stoğu-sap-yeni)) |
| Üye | 4 | 1 yönetici, demo bireysel ve kurumsal üye (giriş bilgileri README'de), 1 askıya alınmış bireysel üye |
| Teknik servis hesabı / teknisyen | 4 / 4 | 1 merkez servis (İstanbul / Başakşehir, İkitelli O.S.B.; konumuyla, K-143), 2 yetkili servis (Ostim Kaynak Ekipmanları, Ege Kaynak Sanayi), 1 askıya alınmış yetkili servis (Kayseri Metal; giremez); her hesaba bir teknisyen, Ostim'de ayrıca pasif bir teknisyen. `db:seed` yükler, `db:yukle` yüklemez (K-131) |
| Servis fiyat listeleri | 4 işlem, 40 kurulum, km | Örnek (K-150): Arıza tespiti 750 / 600 ₺, Kart değişimi işçiliği 1.500 / 1.200 ₺, Periyodik bakım 1.250 / 1.000 ₺, Kullanım eğitimi 1.000 / 800 ₺ (müşteri / hakediş); her makineye kurulum 2.000 / 1.600 ₺; km 15 ₺. `db:seed` yükler, `db:yukle` yüklemez |
| Yedek parça / patlak şema | 1 / 1 | Sembolik (K-147, K-176): "Dijital panel" (YP-0001, 1.000 ₺ KDV dahil) bütün makinelerde; şema yalnızca ForceMIG 200'de (merkez servisin süren örnek taleplerinin makinesi), "1" numarası bu parça. `db:seed` yükler, `db:yukle` yüklemez |
| Seri numarası | 28 | SAP'tan okunmuş gibi: 17'si örnek garanti kayıtlarının ve servis taleplerinin makineleri, 10'u henüz garanti kaydı yapılmamış makine, 1'i ürünü sitede olmayan kalem (eşleşmeyen). Alıcı: bayi, Bayiler'de kayıtlı olmayan bayi, son kullanıcı (fiziki satış ve site siparişi). `db:seed` yükler, `db:yukle` yüklemez (K-132) |
| Sipariş / teklif | 8 / 5 | Sipariş: ödeme bekleniyor (havale), hazırlanıyor (havale; kart, kurumsal fatura), kargoda (6 taksit), teslim edildi (kart; havale; kuponlu, 3 taksitli Force), iptal (havale süresi doldu); demo bireysel ve kurumsal üyenin. Teklif: yeni, inceleniyor (demo kurumsal üyenin), teklif gönderildi, kazanıldı, kaybedildi |
| Servis talebi / garanti | 12 / 7 | Her durumdan bir talep (K-176): talep alındı (yönetici servisten geri almış), servise atandı (merkez servise yeni atanmış, en yeni talep, demo bireysel üyenin; yetkili serviste 24 saati geçmiş, yanıtsız), servis üstlendi (merkez; biri demo bireysel üyenin, biri ziyaretçinin; garanti kaydı yok), inceleniyor (merkez, garantisi geçerli), ücret onayı bekleniyor, işlemde (servisin kendi açtığı talep, ücret telefonla onaylı), tamamlandı (garantili, parça değişmiş; garanti dışı, ücret sitede onaylı), iptal (müşteri vazgeçmiş; ücret reddedilmiş, onarılmadan iade). Birinde servis reddetmiş, talep sıradaki noktaya geçmiş, yönetici yeniden atamış. Garanti: eski kayıt (dayanaksız), Force bayisinin faturasıyla +1 yıl, SAP'tan doğrudan satış, Fatura Kontrol'de bekliyor (30 günden geç kayıt: garanti fatura tarihinden), reddedildi, yeni fatura istendi, sitedeki siparişten (Force, +1 yıl) |
| İade talebi | 4 | Her durumdan biri (yeni, inceleniyor, onaylandı, reddedildi); iki teslim edilmiş siparişte |
| Bayilik başvurusu | 4 | Her durumdan bir (K-176): yeni, inceleniyor, onaylandı, reddedildi; ziyaretçilerin. `db:seed` yükler, `db:yukle` yüklemez |
| Mesaj | 6 | İletişim formu 3, ürün sorusu 3; durum: 2 yeni, 1 okundu, 3 yanıtlandı. İkisi demo bireysel üyenin (biri yanıtlanmış), biri demo kurumsal üyenin (yanıtlanmış), üçü ziyaretçinin (Hesabım › Mesajlarım; K-130). `db:seed` yükler, `db:yukle` yüklemez |
| Yazışma | 27 | Örnek kayıtlara bağlı, her türden bir örnek: servis (en yeni iki talepte Zenweld'e bildirim, müşteriye "talebiniz alındı", servise "yeni talebiniz var"; ikincisinde müşteriye soru ve müşterinin yanıtı), teklif (bildirim, teklif, müşterinin yanıtı), sipariş, iade, yorum, bayilik başvurusu, üyelik, şifre sıfırlama, garanti; mesajların 9 e-postası (her mesajın Zenweld'e bildirimi ve yanıtlanan üç mesajın panelden yazılan yanıtı). `db:seed` yükler, `db:yukle` yüklemez (K-116, K-117, K-130) |
| Kupon / kupon kullanımı | 5 / 1 | HOSGELDIN5 (%5, bütün ürünler, kişi başı 1; bir siparişte kullanıldı), LAZER25000 (25.000 ₺, Lazer Kaynak Makineleri, en az 500.000 ₺, 20 kullanım, 60 gün), YAZ10 (%10, süresi dolmuş), KIS15 (%15, henüz başlamadı: 10 gün sonra, 30 gün), OZEL15 (%15, kişiye özel: demo kurumsal üyenin ve henüz üye olmayan bir kişinin e-postası, kişi başı 1, 30 gün); tarihler kurulum anına göre |
| Yorum | 4 | Ana sayfa şeridinde (doğrulanmış alıcı), yalnızca ürün sayfasında, fotoğraflı ve doğrulanmış alıcı olmayan (şeritte), onay bekleyen |
| Video | 5 | Sahibinin YouTube Shorts videoları; hepsi Y300 QCW'ye bağlı, ana sayfada; ürün sayfasında değil (K-125) |
| Blog / haber / etkinlik | 6 / 4 / 9 | Eski sitenin İzmir tesisi ve Hırdavat Fuarı 2026 haberleri ile WIN EURASIA 2026 etkinliği dahil (K-121) |
| SSS / temsilci / yasal metin | 9 / 11 / 11 | SSS'nin sonuncusu "Zenweld hangi ülkenin markası?" (SEO.md › 11; Hakkımızda'da soru-cevap yok, K-160) |
| Belge | 0 | Panelden yüklenir |
| Mağaza ayarları | — | 9 POS, 2 havale hesabı, 6 kargo firması; kargo ücretsiz sınırı 5.000 ₺, kargo 250 ₺, stok geçerlilik süresi 3 gün |

- Örnek kayıtlarda her kayıt türünün her durumundan bir örnek vardır
  (sahibinin kararı, K-176): siteyi ve paneli anlatırken listeler kısa
  kalır. Sipariş, iade, kupon kullanımı, garanti ve servis talebi
  örnekleri `sample-records.seed.ts`'te sitenin kendi kurallarıyla
  kurulur (sepet, kupon, taksit, garanti süresi, servis ataması);
  tarihler kurulum anına göre. Canlıya ve denemeye yüklenmez (`db:yukle`,
  K-91). Panel ana sayfasının grafikleri bu yüzden seyrektir. Servis
  işlerinde iş kaydı (teknisyen, tespit, işçilik süresi, garanti kararı),
  maliyet listesi (sembolik dijital panel, işçilik, yol) ve garanti dışı
  işte ücret listesi vardır; garantisi geçerli olmayan makinenin işi
  "Garanti dışı" kapanır (K-153).
- Panel listelerinin 50'şer sayfalama testleri 50'den fazla kaydı kendisi
  ekler (`tests/liste-hacmi.ts`: demo modunda tarayıcıya, veritabanı
  modunda `test:e2e:db`'nin test veritabanına); bu kayıtlar örnek veriye
  girmez.
- Mağaza ayarları (kargo, POS, IBAN), bayiler, satıcılar, yasal metinler ve
  örnek blog yazıları örnektir; gerçekleriyle değiştirilmelidir.
- Demo hesaplarının giriş bilgileri yalnızca [README](../README.md)'dedir.

---

## 19. Kullanılmayan alanlar

Kayıtta ve tabloda bulunan ama bugün sitede de panelde de kullanılmayan
alanlar.

**Karar (2026-10-22, KARARLAR K-60):** Bu alanlar ileride kullanılmak üzere
bırakıldı; silinmez.

| Alan | Durum |
|---|---|
| `categories.code`, `category_groups.code` | Örnek veride kategori tablosundaki numara ("1.2.3"); ekranda yok |
| `categories.icon` | Hiçbir kayıtta dolu değil |
| `retailers.logo_url` | Logo yerine `logo_text` kullanılıyor |
| `quote_items.note` | Satır notu; ekranda yok |
| `products.processes` | Kullanılıyor (Ürün Seçici, arama) ama panelde girilemiyor; bkz. [WEBSITE-KULLANIM.md › Bilinen durumlar](WEBSITE-KULLANIM.md#25-bilinen-durumlar) |
