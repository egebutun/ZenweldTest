# CLAUDE.md — Bu projede çalışma kuralları

## Proje

Zenweld kaynak makineleri için kurumsal site, online mağaza ve yönetim paneli
(`/yonetim`). Next.js monorepo; iki modda çalışır: **demo modu**
(varsayılan; yayındaki vercel.app adresi, veriler tarayıcıda) ve
**veritabanı modu** (`DATA_SOURCE=database`; PostgreSQL, üyelik ve panelin
bütün işlemleri sunucuda; canlı sunucu gelince bu modda yayına alınır).
İki modun farkları: README › Demo ve veritabanı modu.

Siteye aşama aşama bir **teknik servis modülü** ekleniyor
(`/teknik-servis`; yetkili servisler ve merkez servis için ayrı giriş ve
panel; paneldeki karşılığı `/yonetim` › Teknik Servis). Kapsamı, kararları,
hangi aşamanın bittiği ve yapılacaklar listesi:
[docs/TEKNIK-SERVIS.md](docs/TEKNIK-SERVIS.md).

İşe başlamadan önce [docs/00-BASLA-BURADAN.md](docs/00-BASLA-BURADAN.md)
okunur; hangi bilginin hangi dosyada olduğu orada yazar.

## Çalışma şekli

- Yanıtlar **Türkçe** ve sade dille verilir.
- Büyük bir değişiklikten önce ne yapılacağı açıklanır ve **onay alınır**.
- İş madde madde ilerler; her adımdan sonra sonuç gösterilir, onay gelince
  sonrakine geçilir.
- Söylenmeyen şey kendiliğinden yapılmaz. Akla gelen bir iyileştirme varsa
  öneri olarak sorulur.
- Bir şey silinmeden önce söylenir. Gereksiz kod bırakılmaz.
- [docs/KARARLAR.md](docs/KARARLAR.md)'deki kararlar bilerek alınmıştır;
  sahibine sorulmadan değiştirilmez, "düzeltilmez".

## Belgeleri güncel tutma

Sitede ya da panelde bir şey eklendiğinde, değiştiğinde ya da kaldırıldığında
ilgili belge **aynı commit'te** güncellenir:

| Değişiklik | Güncellenecek dosya |
|---|---|
| Sitedeki davranış | `docs/WEBSITE-KULLANIM.md` |
| Panel ekranı | `docs/ADMIN-KULLANIM.md` |
| Veri alanı, kayıt türü, veritabanı tablosu ya da kolonu | `docs/VERITABANI.md` |
| Hesap ve kurallar (fiyat, taksit, stok, kod, link…) | `docs/IS-KURALLARI.md` |
| Sunucunun işleyişi, dış servisler ve ortam değişkenleri | `docs/SUNUCU.md` |
| Sahibin verdiği yeni karar | `docs/KARARLAR.md` (yeni K numarasıyla, tarihsiz, kısa maddeler) |
| Doğrulanabilir yeni davranış | `docs/KABUL-KONTROL-LISTESI.md` |
| Stok dosyası biçimi | `docs/STOK.md` |
| SEO: anahtar kelimeler, sayfa metni önerileri, SEO yol haritası, eski site yönlendirmeleri, yapılan SEO ve hız işlerinin kaydı | `docs/SEO.md` (yönetici özeti PDF'i: `docs/seo/analiz-…/05-Yonetici-ozeti/`) |
| Canlıya kadar kalan her iş (tek satır, sırasıyla), sahibinin kararını bekleyenler, kod incelemesinden kalan küçük işler | `docs/PLAN.md` |
| Kalan işin ayrıntısı | `docs/YAPILACAKLAR.md` (boşalınca silinir) |
| Teknik servis modülü: kapsam, aşamalar, yapılacaklar listesi, açık konular, servis panelinin ekranları; hangi durumda ne olur (garanti kaydı, servis talebi, servis paneli, yönetici) | `docs/TEKNIK-SERVIS.md` (durumlar: 11. bölüm; teknik servisle ilgili her şey bu tek dosyada) |
| Kurulum, komutlar, demo hesaplar | `README.md` |

- **Kalan işler: PLAN, YAPILACAKLAR, SEO.md ve TEKNIK-SERVIS.md birlikte
  (sahibinin kuralı; atlanmaz; KARARLAR K-175):**
  - `docs/PLAN.md` canlıya kadar kalan **bütün** işlerin sıralı
    listesidir. Her iş orada tek satırdır; ayrıntısı başka belgedeyse
    oraya bağlantı verir. Aynı bilgi iki yerde yazılmaz.
  - **Yeni iş** (bulgu, açık konu, ertelenen iş dahil): aynı commit'te
    PLAN'a sırasıyla tek satır yazılır; ayrıntısı YAPILACAKLAR'a gider.
    SEO ya da hız işiyse SEO.md'ye de yazılır; teknik servis işiyse
    ayrıntısı yalnızca TEKNIK-SERVIS.md'dedir.
  - **Biten iş:** aynı commit'te PLAN'dan ve YAPILACAKLAR'dan silinir,
    SEO.md'de yapıldı diye işaretlenir, TEKNIK-SERVIS.md'de `[x]` olur.
    Gerekli bilgisi kalıcı belgesine (yukarıdaki tablo) yazılır; ona
    bağlantı veren ya da adını anan yerler düzeltilir.
  - **Ölçüt:** PLAN'daki her satır ayrıntısına bağlıdır; YAPILACAKLAR,
    SEO.md ve TEKNIK-SERVIS.md'deki her açık iş PLAN'da bir satırdadır.
    Kırık bağlantıyı `npm test` yakalar
    (`tests/unit/belge-baglantilari.test.ts`).
  - **YAPILACAKLAR'ın sonu:** boşalınca silinir. Ona bağlantı veren ve
    adını anan her yer (belgeler, kod yorumları; `grep -rn YAPILACAKLAR`)
    aynı commit'te düzeltilir; bu dosyadaki satırları kaldırılır.

- **SEO ve hız işleri (sahibinin kuralı; atlanmaz):**
  - `docs/SEO.md` **tam kayıttır**, yapılan iş oradan silinmez. Her iş
    tarihi, ne yapıldığı, sonucu (ölçüm varsa öncesi → sonrası) ve
    sahibinin kararıyla yazılır: yol haritasında (16) işaretlenir, hız
    işi 18. bölümde kendi maddesine işlenir. Bulgular, denemeler ("denendi,
    açılmadı") ve sonraya kalanlar da yazılır.
  - Sıradaki SEO ve hız işleri PLAN › 6'da tek satırdır; ayrıntısı
    YAPILACAKLAR'dadır. Madde numaraları üç dosyada da SEO.md'dekiyle
    aynıdır. İş yapılınca PLAN'dan ve YAPILACAKLAR'dan silinir, SEO.md'de
    kalır.
  - Yeni bir SEO ya da hız işi, bulgusu ya da kararı aynı commit'te
    SEO.md'ye kayıt, PLAN'a sıradaki iş olarak yazılır.
  - Ölçüt: sahibi yalnızca SEO.md'ye bakarak neyin yapılıp neyin kaldığını
    eksiksiz görebilmeli. Her SEO ya da hız commit'inden önce bu kontrol
    edilir.

- **Teknik servis modülü (sahibinin kuralı; atlanmaz; KARARLAR K-137):**
  - `docs/TEKNIK-SERVIS.md` modülün özetidir; **kısa ve anlaşılır
    maddelerle** yazılır. Teknik servisle ilgili her şey bu tek dosyadadır;
    hangi durumda ne olduğu 11. bölümdedir (Durumlar); modül için ayrı
    dosya açılmaz (KARARLAR K-177). Bir davranış değişince Durumlar aynı
    commit'te güncellenir.
  - Modülle ilgili her değişiklikte aynı commit'te güncellenir: biten iş
    yapılacaklar listesinde işaretlenir (`[x]`), "Durum" satırı
    yenilenir; yeni iş, karar ve açık konu eklenir.
  - Modülün yapılacakları ve açık konuları yalnızca bu dosyada durur;
    PLAN'da yalnızca tek satır ve bağlantı olur, `YAPILACAKLAR.md` de
    yalnızca bağlantı verir.
  - Yukarıdaki tablo modül için de geçerlidir: sitede, panelde, kuralda,
    tabloda ya da sunucuda modül yüzünden değişen her şey kendi belgesine
    de yazılır. Eski bir kararı değiştiren aşama bitince KARARLAR'daki
    "Değişecek → K-xx" işareti "Değişti" yapılır.
  - Ölçüt: sahibi yalnızca TEKNIK-SERVIS.md'ye bakarak modülde neyin
    yapılıp neyin kaldığını görebilmeli.

- Belgeler hafızadan değil, **koda bakılarak** yazılır.
- Kodla belge arasında uyuşmazlık görülürse sahibine söylenir.
- Tasarım (renk, yerleşim, yazı tipi) belgelere yazılmaz; davranış yazılır.

## Teknik kurallar

- **Veri sürümü:** Örnek veri (`packages/data/src/seed/`) ya da kayıtların
  şekli değişince `packages/data/src/index.ts` içindeki `DB_VERSION` bir
  artırılır. Artırılmazsa tarayıcılardaki eski veri kalır; artırılınca demo
  tarayıcılarındaki panel değişiklikleri silinir.
- **Veritabanı şeması:** Tablolar `packages/db/src/schema/`'dadır. Şema
  değişince `npm run db:generate` ile yeni geçiş betiği üretilir (çalışmış
  betikler değiştirilmez), `docs/VERITABANI.md` aynı commit'te güncellenir ve
  `npm run test:db` çalıştırılır.
- **Metinler:** Sitenin metinleri `packages/i18n/src/tr.ts`'tedir; kuralların
  hata mesajları kuralın yanında (`packages/data/src/`), panelin ve servis
  panelinin metinleri kendi ekranındadır (KARARLAR K-196).
- **Dil:** Site ve panel yalnızca Türkçedir (anasayfadaki "Multiprocess" hariç; KARARLAR K-174).
- **"Demo" yazısı:** Sitede ve panelde sitenin demo olduğunu gösteren yazı
  geçmez (ürün tanıtımı anlamındaki "demo" kalır; KARARLAR K-02).
- **Komutlar:**
  - `npm run dev:web`: geliştirme sunucusu, http://localhost:3000.
  - `npm run build`: üretim derlemesi.
  - `npm run typecheck`: TypeScript kontrolü.
  - `npm run lint`: kod denetimi (ESLint). `npm run build` de çalıştırır;
    hata ya da uyarı varsa derleme durur (`--max-warnings 0`).
  - `npm test`: iş kuralları ve belge bağlantıları testleri (`tests/unit`).
  - `npm run test:e2e`: tarayıcı testleri (`tests/e2e`); önce `npm run build`.
  - `npm run test:db`: veritabanı testleri (`tests/db`); çalışan PostgreSQL,
    `TEST_DATABASE_URL`, ffmpeg ve ffprobe gerekir (README › Veritabanı).
  - `npm run test:e2e:db`: sitenin veritabanı modunda tarayıcı testleri
    (`tests/e2e-db`); test veritabanını kurar, siteyi `.next-db`'ye derler,
    testleri çalıştırır. `test:db` gibi PostgreSQL ve `TEST_DATABASE_URL`
    gerekir.
  - `npm run db:migrate` / `db:reset` / `db:seed` / `db:generate` / `db:studio`:
    tabloları kurar / bilgisayardaki veritabanını sıfırlar / örnek veriyi
    boş veritabanına yükler / şema değişince yeni geçiş betiği üretir /
    tabloları tarayıcıda gösterir. Hedef sürüm PostgreSQL 18.
  - `npm run db:yukle <canli|deneme> [guncelle]`: bugünkü veriyi canlı ya da
    deneme veritabanına yükler (KARARLAR K-91; varsayılan yalnızca eksik
    kayıtları ekler, `guncelle` paneldeki değişikliklerin üzerine yazar;
    satış hareketleri hiç yüklenmez, hiçbir kayıt silinmez).
  - `npm run yonetici:olustur`: veritabanında yönetici hesabı açar ya da
    yöneticinin şifresini değiştirir (şifre ekranda görünmez).
  - `npm run site:yenile` / `npm run sap:stok` / `npm run sap:siparis` /
    `npm run sap:seri` / `npm run posta:oku`: çalışan siteyi beklemeden
    yeniler / SAP depo stoğunu bir kez okutur / sıradaki siparişleri SAP'a
    gönderir / SAP'taki makine seri numaralarını bir kez okutur / posta
    kutusunu okutur (`REVALIDATE_SECRET` / `CRON_SECRET`).
- **Testler:** `tests/unit`, `docs/IS-KURALLARI.md`'deki kuralları ve
  örnekleri ve belgelerdeki bağlantıları dener; `tests/db` veritabanı
  katmanını dener; `tests/e2e` ve `tests/e2e-db` sitenin, panelin ve servis
  panelinin tarayıcıda (demo ve veritabanı modunda) çalıştığını dener. Bir
  kural ya da ekran değişince ilgili test de aynı commit'te güncellenir.
- **Doğrulama:** Her değişiklikten sonra typecheck, lint, test ve build
  çalıştırılır; davranış değiştiyse tarayıcı testleri de. Veritabanından
  okuma ya da yazma değiştiyse `test:db` ve `test:e2e:db` de.
  Davranış değiştiyse kontrol listesindeki ilgili maddeler denenir.
  Bir özellik iki modda da (demo ve veritabanı) denenir; yalnızca birinde
  görünen ekran, sekme ya da düğme sahibine söylenir (KARARLAR K-110).
- **Kod incelemesi (sahibinin kuralı; KARARLAR K-168; atlanmaz):** Bu
  repoda hangi sohbetten ve hangi daldan yapılırsa yapılsın, kodu
  (testler ve betikler dahil) değiştiren her iş gönderilmeden önce
  `code-reviewer` becerisiyle (`.claude/skills/code-reviewer`) taranır.
  - Beceri **araç olarak çalıştırılır** (Skill aracı, `code-reviewer`);
    adımlarını elle uygulamak taramanın yerine geçmez.
  - Değişikliğin farkı incelenir, her bulgu kodla doğrulanır, düzeltilir
    ve testler yeniden çalıştırılır. Bulgunun düzeltmesi de yeniden
    taranır.
  - `docs/PLAN.md`'deki bir kod incelemesi maddesi düzeltilip oradan
    silinirken o maddenin düzeltmesi (kodu ve testleri) taranır; sonuç
    madde madde yazılır.
  - Tarama PLAN'ı da denetler (becerideki repo adımı): değişiklik PLAN'daki
    bir işi bitiriyor ya da yeni iş getiriyorsa PLAN, YAPILACAKLAR, SEO.md
    ve TEKNIK-SERVIS.md aynı commit'te güncellenmiş mi; değişiklik PLAN › 2'de
    sahibinin kararını bekleyen bir şeyi kendiliğinden yapıyor mu.
  - Canlıya çıkmadan önce bütün kod bir kez baştan taranır (PLAN › 8 › 11).
  - Yardımcıya (alt ajan) yaptırılan işi de ana oturum beceriyle tarar;
    yardımcının kendi kontrolü taramanın yerine geçmez.
  - Sonuç, bulgu yoksa "bulgu yok" da, sahibine yazılır. Yalnızca
    belgeler (`.md`) değiştiyse tarama gerekmez.
- **Yayın:** Gönderimden (push) sonra Vercel yayınının başarılı olduğu
  kontrol edilir (GitHub'da commit'in yanındaki Vercel durumu). Başarısızsa
  iş bitmiş sayılmaz; neden bulunup düzeltilir. Yalnızca belgeler (`.md`)
  değiştiyse Vercel sonucu beklenmez; kod değişen ilk gönderimde kontrol
  edilir.

## Güvenlik

- POS API anahtarı ve şifresi ile e-posta servisinin anahtarı yalnızca
  sunucuda ortam değişkeni olarak durur. Panelde, veride, tarayıcıda ve
  GitHub'da yer almaz.
- Ekran görüntülerindeki gerçek üye işyeri (mağaza) numaraları kullanılmaz.
- Demo hesapların giriş bilgileri ve test kartı **yalnızca README'de** yazar;
  başka dosyaya eklenmez.
- Demo modunda panel ve üyelik girişi gerçek güvenlik sağlamaz. Veritabanı
  modunda giriş, oturum ve panelin bütün işlemleri sunucudadır: her işlem
  yönetici oturumuyla denetlenir ve işlem kaydına yazılır.
  Canlıya çıkmadan `docs/PLAN.md`'deki işler (özellikle 8. Canlı sunucu ve
  bağlantılar) yapılmalıdır.

## Git

- Yalnızca sahibin belirttiği dala gönderilir. İstenmedikçe PR açılmaz.
- **Ana dal (sahibinin kuralı; KARARLAR K-138):** Sitenin ana adresi
  GitHub'daki varsayılan daldan yayınlanır (bugün
  `claude/tender-knuth-9it4y3`); sahibi GitHub'da ve Vercel'de bu dala
  bakar.
  - Ana dala **hiçbir başka dal birleştirilmez**: merge, cherry-pick,
    başka daldan ana dala gönderim ya da PR yok. Aynı repoyu kullanıp başka
    dala yazan oturumların (ör. sahibinin deneme tasarımları:
    `design-iterations-zenweld-web`) işi kendi dalında kalır.
  - Ana dala yalnızca çalışma dalı ana dalın kendisi olan oturum gönderir.
    Oturuma başka bir çalışma dalı verildiyse iş yalnızca o dala
    gönderilir.
  - Ana dala zorla gönderilmez (force yok). Gönderimden önce ana dalın
    GitHub'daki hali alınır; oturumda olmayan commit varsa önce o alınır,
    çakışma çıkarsa sahibine sorulur.
  - Kod değiştiyse **ana dalın** Vercel yayını kontrol edilir (aşağıdaki
    Yayın kuralı ana dal için geçerlidir).
- Commit mesajı Türkçedir; ne yapıldığını ve nedenini anlatır.
