import type { AboutContent, SalesRep } from "../types";

/**
 * "Zenweld hangi ulkenin markasi?" (docs/SEO.md › 11): Hakkimizda'nin sonunda
 * ve Sik Sorulan Sorular'da ayni metin.
 */
export const ABOUT_FAQ_QUESTION = "Zenweld hangi ülkenin markası?";
export const ABOUT_FAQ_ANSWER =
  "Zenweld, İstanbul merkezli bir Türk markasıdır. 2012’den bu yana Shenzhen Jasic’in Türkiye’deki yetkili distribütörü ve OEM çözüm ortağıyız; 2016’da İstanbul İkitelli OSB’de ilk üretim hattımızı kurduk, 2026’da resmî açılışını yaptığımız İzmir fabrikamızla küresel teknolojiyi Türkiye’de üretiyoruz.";

/**
 * HAKKIMIZDA SAYFASI — baslangic icerigi (KARARLAR K-160)
 *
 * Yonetim panelinden (/yonetim/hakkimizda) duzenlenir. Metinler sahibinin
 * gonderdigi Hakkimizda taslagindan (Aralik 2026) harfi harfine alindi;
 * kucuk etiketler sitede buyuk harfle gosterilir. "Ne sunuyoruz"un giris
 * paragrafi ve sondaki soru-cevap docs/SEO.md › 11'deki SEO onerisidir
 * (sahibinin onayiyla; soru-cevap taslaga gore duzeltildi).
 */
export const about: AboutContent = {
  hero: {
    eyebrow: "Hakkımızda",
    title: "Küresel kaynak teknolojisini Türkiye’de üreten çözüm ortağınız",
    text: "Zenweld, 2000 yılında teknik hırdavat alanında başladığı yolculuğunu kaynak ve kesme teknolojilerine odaklayarak bugün Türkiye’nin önde gelen kaynak çözümleri sağlayıcılarından biri oldu. İstanbul’daki merkezimiz ve İzmir’deki fabrikamızla sanayinin kalite, hız ve verimlilik beklentilerine güncel teknolojiyle yanıt veriyoruz.",
    primary: { label: "Çözümlerimizi inceleyin", href: "/ekipmanlar" },
    secondary: { label: "Bize ulaşın", href: "/iletisim" },
    image: "/images/about/zenweld-bina.webp",
    imageAlt: "Zenweld ve Jasic bayraklarının dalgalandığı Zenweld binası",
  },
  stats: [
    { id: "st1", value: "25+", label: "yıllık sektör deneyimi" },
    { id: "st2", value: "2.500+", label: "sanayiye kazandırılan lazer kaynak makinesi" },
    { id: "st3", value: "150+", label: "bayi ve satış noktası" },
    { id: "st4", value: "~65", label: "yetkili servis noktası" },
    { id: "st5", value: "6.000 m²", label: "İzmir’de üretim ve servis alanı" },
  ],
  story: {
    eyebrow: "Biz kimiz",
    title: "Distribütörlükten üreticiliğe",
    body: "2004’te kaynak sektörüne odaklandık. İlk makine ithalatımızın ardından bayi ağımızı ve bölgesel satış ekiplerimizi adım adım kurduk; 2009’da ZENWELD markasını tescil ettirdik.\n\n2012’den bu yana dünyanın önde gelen kaynak teknolojisi üreticilerinden Shenzhen Jasic’in Türkiye’deki yetkili distribütörü ve OEM çözüm ortağıyız. 2016’da İstanbul İkitelli OSB’de ilk üretim hattımızı kurarak imalatçı kimliği kazandık. 2026’da resmî açılışını yaptığımız İzmir fabrikamızla küresel teknolojiyi Türkiye’de üretiyor, yerli sanayinin gelişimine doğrudan katkı sağlıyoruz.\n\nBu yapı sayesinde müşterilerimize küresel kalite standardını, yerel üretimin esnekliği, hızı ve maliyet avantajıyla bir arada sunuyoruz.",
    image: "/images/about/uretim-alani.webp",
    imageAlt: "Zenweld üretim alanı",
    highlight: {
      eyebrow: "2023’ten bu yana",
      title: "Lazer kaynakta öncü",
      text: "Lazer kaynak teknolojisini Türkiye sanayisiyle buluşturan öncü firmalardan biriyiz. Bugüne kadar 2.500’ün üzerinde lazer kaynak makinesini sanayiye kazandırdık; hassas kaynak gerektiren üretimlerde yüksek kalite ve verimliliği bir arada mümkün kılıyoruz.",
    },
  },
  offer: {
    eyebrow: "Ne sunuyoruz",
    title: "Kaynak ve kesmede kapsamlı teknoloji portföyü",
    intro: "Ürün gamımızda atölyeden ağır sanayiye her işe uygun bir makine var: gazaltı (MIG/MAG) ve argon (TIG) kaynak makineleri, elektrot (MMA) kaynak makineleri, çanta tipi ve çok fonksiyonlu kaynak makineleri ile plazma kesim makineleri. Lazer tarafta el tipi lazer kaynak, lazer temizleme ve lazer markalama makineleri sunuyoruz. Makinelerimizi torç, sarf malzemesi, kaynak teli ve iş güvenliği ürünleriyle tamamlıyor; Türkiye genelindeki yetkili bayi ve servis ağımızla yerinde destek veriyoruz.",
    image: "/images/about/kaynak-makineleri.webp",
    imageAlt: "Zenweld Ultimate gazaltı kaynak makineleri ve Jasic el tipi lazer kaynak makineleri",
    cards: [
      { id: "of1", title: "Ark kaynak makineleri", text: "MMA, MIG/MAG, TIG ve çok prosesli inverter kaynak makineleri.", href: "/ekipmanlar/kaynak-makineleri" },
      { id: "of2", title: "Lazer kaynak", text: "El tipi lazer kaynak sistemleri; yerel servis ve yedek parça desteğiyle.", href: "/ekipmanlar/lazer-makineleri/lazer-kaynak-makineleri" },
      { id: "of3", title: "Plazma kesim", text: "Plazma kesim sistemleri, torçlar ve sarf malzemeleri.", href: "/ekipmanlar/kaynak-makineleri/plazma-kesim-makineleri" },
      { id: "of4", title: "Cobot otomasyon", text: "Cobot MIG ve Cobot Lazer çözümleriyle esnek, hassas ve verimli üretim.", href: "/iletisim" },
      { id: "of5", title: "Torç ve aksesuarlar", text: "MIG, TIG ve plazma torçları, sarf parçaları ve tamamlayıcı aksesuarlar.", href: "/aksesuarlar" },
      { id: "of6", title: "Kişisel koruyucu ekipman", text: "Otomatik kararan kaynak maskeleri: SHIELD 250, GUARD 505, TIGER 707.", href: "/guvenlik" },
    ],
  },
  journey: {
    eyebrow: "Yolculuğumuz",
    title: "2000’den bugüne",
    items: [
      { id: "yl1", year: "2000", text: "İnşaat malzemeleri ve teknik hırdavat alanında kuruluş" },
      { id: "yl2", year: "2004", text: "Kaynak sektörüne odaklanma ve ilk makine ithalatı" },
      { id: "yl3", year: "2009", text: "ZENWELD markasının tescili" },
      { id: "yl4", year: "2012", text: "Shenzhen Jasic ile distribütörlük ve OEM çözüm ortaklığı" },
      { id: "yl5", year: "2016", text: "İkitelli OSB’de ilk üretim hattı ve imalatçı statüsü" },
      { id: "yl6", year: "2021", text: "İzmir fabrikasının inşaatına başlanması" },
      { id: "yl7", year: "2023", text: "Lazer kaynak teknolojisine giriş" },
      { id: "yl8", year: "2026", text: "İzmir fabrikasının 29 Ekim’de resmî açılışı" },
    ],
  },
  partnership: {
    eyebrow: "Çözüm ortaklığı",
    title: "Yalnızca tedarikçi değil, çözüm ortağı",
    intro: "Ürünün tedarikinden devreye alınmasına ve ömür boyu desteğine kadar tüm süreçte müşterilerimizin yanındayız.",
    items: [
      { id: "co1", title: "Merkezî satış sonrası hizmet", text: "İzmir’deki merkez teknik servisimiz ve yaklaşık 65 yetkili servisle ülke genelinde destek." },
      { id: "co2", title: "Sahada demo ve uygulama desteği", text: "Beş bölge ekibimiz ve Ankara bölge distribütörümüzle yerinde demo, danışmanlık ve devreye alma." },
      { id: "co3", title: "Yedek parça sürekliliği", text: "Güçlü yedek parça altyapısıyla ürünlerimizin ömür boyu performansını güvence altına alıyoruz." },
      { id: "co4", title: "Güncel teknoloji", text: "Ar-Ge yatırımlarımızı artırarak en güncel sistemleri Türkiye pazarına kazandırıyoruz." },
    ],
  },
  facilities: {
    eyebrow: "Tesislerimiz",
    title: "İki tesis, tek entegre yapı",
    image: "/images/about/depo.webp",
    imageAlt: "Zenweld deposunda Türk bayrağı ve sıralanmış kaynak makineleri",
    sites: [
      {
        id: "ts1",
        label: "İstanbul · Merkez",
        title: "Yönetim ve satış organizasyonu",
        text: "Yönetim, finans, satın alma ve satış yönetimi.",
        address: "İkitelli OSB, Demirciler Sitesi A1 Blok No:7, 34490 Başakşehir / İstanbul",
      },
      {
        id: "ts2",
        label: "İzmir · Fabrika",
        title: "Üretim, lojistik ve merkez servis",
        text: "6.000 m² alanda üretim, depo ve lojistik, merkez teknik servis ve uygulama merkezi.",
        address: "İTOB OSB, Tekeli Mh. 10026 Sk. No:7, Menderes / İzmir",
      },
    ],
    photos: [
      { id: "tf1", url: "/images/about/izmir-fabrikasi-ofis.webp", caption: "İzmir fabrikası · Ofis alanı" },
      { id: "tf2", url: "/images/about/izmir-fabrikasi-toplanti-odasi.webp", caption: "İzmir fabrikası · Toplantı odası" },
    ],
  },
  vision: {
    eyebrow: "Vizyonumuz",
    text: "Kaynak teknolojilerinde Türkiye’nin lider markası olmak ve küresel pazarda söz sahibi bir oyuncu hâline gelmek. Başta lazer kaynak olmak üzere yeni nesil kaynak ve otomasyon çözümlerini sanayide yaygınlaştırarak işletmelere daha yüksek kalite, verimlilik ve sürdürülebilir rekabet gücü kazandırmak.",
  },
  mission: {
    eyebrow: "Misyonumuz",
    text: "Sanayicilere en güncel kaynak ve kesme sistemlerini sunarak üretim süreçlerini daha verimli, hızlı ve ekonomik hâle getirmek. Yerel üretim gücümüz, güçlü teknoloji ortaklıklarımız ve uzman teknik kadromuzla ileri kaynak çözümlerini erişilebilir kılarak Türkiye’nin sanayi gücüne katkı sağlamak.",
  },
  values: {
    eyebrow: "Değerlerimiz",
    title: "Bizi biz yapan beş ilke",
    items: [
      { id: "dg1", title: "Öncülük", text: "Teknolojik gelişmeleri yakından izler, yeni nesil çözümleri Türkiye sanayisiyle ilk buluşturanlar arasında yer alırız." },
      { id: "dg2", title: "Kalite", text: "Küresel standartları yerel üretim disipliniyle birleştirir, her üründe yüksek kalite ve güvenilirliği esas alırız." },
      { id: "dg3", title: "Çözüm ortaklığı", text: "Müşterilerimizi uzun vadeli iş ortağı olarak görür; danışmanlık ve teknik destekle her aşamada yanlarında oluruz." },
      { id: "dg4", title: "Güven", text: "Verdiğimiz sözün arkasında durur; şeffaflık, dürüstlük ve uzun vadeli iş birliği anlayışıyla güveni esas alırız." },
      { id: "dg5", title: "Süreklilik", text: "Güçlü satış sonrası hizmet ağımız ve yedek parça altyapımızla ürünlerimizin ömür boyu performansını güvence altına alırız." },
    ],
  },
  faq: {
    eyebrow: "Sık sorulan sorular",
    title: "",
    items: [{ id: "sss1", question: ABOUT_FAQ_QUESTION, answer: ABOUT_FAQ_ANSWER }],
  },
  updatedAt: "2026-12-02T09:00:00+03:00",
};

/**
 * SATIS TEMSILCILERIMIZ
 *
 * Zenweld'in verdigi liste (Ekim 2026). Yonetim panelinden
 * (/yonetim/satis-temsilcileri) eklenir, duzenlenir, silinir.
 */
const reps: [string, string, string, string][] = [
  ["Murat Kapucu", "İstanbul Avrupa Yakası", "+90 542 829 29 88", "murat.kapucu@zentek.com.tr"],
  ["Ümit Kapucu", "İstanbul Avrupa Yakası", "+90 533 370 94 63", "umit.kapucu@zentek.com.tr"],
  ["Murat Ulubaba", "İstanbul Anadolu Yakası", "+90 533 898 13 87", "murat.ulubaba@zenweld.com"],
  ["Emre Subaşı", "İstanbul Anadolu Yakası", "+90 535 677 55 78", "emre.subasi@zenweld.com"],
  ["Hüseyin Sevim", "Bursa Bölge", "+90 535 883 46 88", "huseyin.sevim@zenweld.com"],
  ["Hüseyin Açıkel", "Ege Bölge", "+90 535 883 50 95", "huseyin.acikel@zenweld.com"],
  ["Emrah Akyıldız", "Ege Bölge", "+90 530 955 41 12", "emrah.akyildiz@zenweld.com"],
  ["Hasan Kurtoğlu", "Akdeniz Bölge", "+90 553 379 33 36", "hasan.kurtoglu@zenweld.com"],
  ["Mehmet Yıldırım", "Akdeniz Bölge", "+90 535 883 50 97", "mehmet.yildirim@zenweld.com"],
  ["Harun Yaşın", "İç Anadolu Bölgesi", "+90 533 409 12 49", "harun.yasin@zenweld.com"],
  ["Tuncay Sülün", "Demo ve Satış Sonrası Hizmetler Uzmanı", "+90 507 837 55 56", "tuncay.sulun@zenweld.com"],
];

export const salesReps: SalesRep[] = reps.map(([name, region, phone, email], i) => ({
  id: `sr${i + 1}`,
  name,
  region,
  phone,
  email,
  order: i + 1,
  active: true,
}));
