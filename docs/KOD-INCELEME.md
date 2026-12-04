# Kod İncelemesi ve İyileştirme

Bütün kodun (site, panel, teknik servis, paketler, testler, betikler)
baştan incelenip iyileştirilmesi. Sahibinin isteği; bültenden önce yapılır.
Geçici dosyadır: iş bitince silinir; başka belgeler buna bağlantı vermez.

## Nasıl işler

- **Önce tarama, sonra düzeltme:** bütün parçalar (aşağıda 0–12) taranır,
  bulgular buraya yazılır ve sahibine gösterilir. Sonra düzeltmeler bütün
  liste üzerinden önem sırasıyla yapılır; her düzeltme için ayrıca onay
  istenmez.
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
- **Belgeler:** inceleme notları, plan ve bulgular yalnızca bu dosyaya
  yazılır; diğer belgelere dokunulmaz. Bir düzeltme sitenin ya da panelin
  davranışını, bir kuralı ya da veritabanını gerçekten değiştirirse
  yalnızca o değişikliğin belgesi güncellenir (hız düzeltmesinde SEO.md ›
  18'deki kayıt) ve değişiklik sahibine gösterilir (sahibinin kararı).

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

0. **Otomatik tarama:** testlerin bugünkü sonucu ve süresi (öncesi
   kaydı); `npm audit`, eskimiş paketler, kullanılmayan kod ve paket,
   tekrar eden kod, döngüsel bağımlılık (araçlar repoya eklenmeden
   çalıştırılır). Sayfa hızı ölçümü (Lighthouse) bu işte yapılmaz;
   tasarım bitince yapılır (sahibinin kararı).
1. **Ödeme ve sipariş:** POS, 3D, sipariş, stok, kupon, SAP'a aktarım.
2. **Giriş, oturum ve yetki;** 30 API yolunun hepsi.
3. **Veritabanı katmanı** (`packages/db`).
4. **İş kuralları** (`packages/data`).
5. **Formlar,** dosya yükleme, e-posta, posta okuma, cron işleri.
6. **Teknik servis modülü.**
7. **Yönetim paneli ekranları.**
8. **Site sayfaları ve bileşenleri.**
9. **Demo modu** (`packages/store`).
10. **Küçük paketler:** `ui`, `utils`, `i18n`, `auth`.
11. **Testler ve betikler** (`tests/unit`, `tests/db`, `tests/e2e`,
    `tests/e2e-db`, `scripts`).
12. **Yapılandırma, paketler ve güvenlik başlıkları.**

## Sahibinin kararını bekleyenler

Şu an yok.

## Bulgular

### Sahibinin kararıyla; düzeltme aşamasında ilk yapılacaklar

1. **Testlerde bugünün tarihi:** 10 test dosyası bugünü UTC'ye göre
   hesaplıyor; site İstanbul saatini kullanıyor. Türkiye saatiyle gece
   00:00–03:00 arasında çalışırsa tarih bir gün kayar, test yanlışlıkla
   başarısız olur (GitHub'ın makineleri de UTC'dedir). `tests/e2e/garanti-kaydi.spec.ts`'teki
   gibi İstanbul saatine geçirilir. Dosyalar: `tests/unit/` `fatura-kontrol`,
   `havale-ve-garanti`; `tests/e2e/` `servis-talebi`, `fatura-kontrol`,
   `ucret-onayi`, `is-kaydi`; `tests/e2e-db/` `servis-talebi`,
   `fatura-kontrol`, `formlar`, `garanti-kaydi`. CI'dan önce yapılır.
2. **GitHub'da otomatik kontrol (CI) kurulur** (K-67 değişir; sahibi "en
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

### Önceki incelemeden (ilgili parçada yeniden doğrulanacak)

1. **Görsellerde `width`/`height` yok** (sayfa kayması, CLS). Hız işi
   olarak da yazılı: YAPILACAKLAR › Hız › Görsel optimizasyonu ve SEO.md.
2. **10 dosyada "Lorem ipsum" yer tutucu metin:** anasayfa
   (`HomeSections.tsx`), ürün sayfası, blog yazısı, Teklif Al, Adreslerim
   ve örnek veriler (`content`, `products`, `orders`, `users`,
   `highlights`).
