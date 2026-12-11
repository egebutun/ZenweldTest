import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { demoHash } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { RichText } from "@zenweld/ui";
import { escapeHtml, formatDate, formatDateTime, formatPrice } from "@zenweld/utils";
import { checkBearer } from "@/lib/server/bearer";

/*
 * KUCUK PAKETLER (ek not 10.8; kod incelemesi 10. parca test bosluklari):
 * fiyat ve tarih bicimi, HTML kacisi, demo sifre ozeti, RichText, gizli
 * anahtar denetimi (bearer.ts) ve arayuz metinleri (tr.ts).
 */

/** Intl para ve sayi bicimindeki bolunmez bosluklar duz bosluga cevrilir (karsilastirma icin). */
const plain = (text: string) => text.replace(/[  ]/g, " ");

describe("fiyat ve tutar biçimi (K-180)", () => {
  it("tam sayıda kuruşsuz, binlik noktayla", () => {
    expect(plain(formatPrice(1250))).toBe("₺1.250");
    expect(plain(formatPrice(0))).toBe("₺0");
    expect(plain(formatPrice(1_234_567))).toBe("₺1.234.567");
  });

  it("kuruşluda iki hane virgülle; tam liraya yuvarlanmaz", () => {
    expect(plain(formatPrice(1250.6))).toBe("₺1.250,60");
    expect(plain(formatPrice(1250.5))).toBe("₺1.250,50");
    expect(plain(formatPrice(0.05))).toBe("₺0,05");
    expect(plain(formatPrice(1_199_998.8))).toBe("₺1.199.998,80");
  });

  it("toplamadaki kesir hatası yazıda görünmez", () => {
    expect(plain(formatPrice(0.1 + 0.2))).toBe("₺0,30");
    expect(plain(formatPrice(2399.9999999999995))).toBe("₺2.400");
  });
});

describe("tarih biçimi: her zaman Türkiye saati", () => {
  it("UTC'de önceki gün olan kayıt Türkiye gününe göre yazılır", () => {
    // 2026-03-09 22:30 UTC = 10.03.2026 01:30 Turkiye
    expect(formatDate("2026-03-09T22:30:00.000Z")).toBe("10.03.2026");
    expect(formatDateTime("2026-03-09T22:30:00.000Z")).toBe("10.03.2026 01:30");
    expect(formatDate("2026-11-13T00:33:00+03:00")).toBe("13.11.2026");
  });

  it("okunamayan tarih olduğu gibi döner", () => {
    expect(formatDate("tarih değil")).toBe("tarih değil");
    expect(formatDateTime("")).toBe("");
  });
});

describe("HTML kaçışı", () => {
  it("beş özel karakter zararsız hale gelir; & önce", () => {
    expect(escapeHtml(`<a href="x" title='y'>A & B</a>`)).toBe("&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;A &amp; B&lt;/a&gt;");
    expect(escapeHtml("&lt;")).toBe("&amp;lt;");
    expect(escapeHtml("düz metin")).toBe("düz metin");
  });
});

describe("demo şifre özeti", () => {
  it("çıktısı sabittir (örnek verinin hesapları bu özetle yazılı; değişirse demo girişleri bozulur)", () => {
    expect(demoHash("")).toBe("zw1$811c9dc50");
    expect(demoHash("Zenweld2026!")).toBe(demoHash("Zenweld2026!"));
    expect(demoHash("abc")).toMatch(/^zw1\$[0-9a-f]+$/);
    expect(demoHash("abc")).not.toBe(demoHash("acb"));
    // Bilinen deger: ozet fonksiyonu degisirse bu satir duser.
    expect(demoHash("sifre")).toBe("zw1$3a7ad260312e7ee7");
  });
});

describe("RichText", () => {
  const render = (source: string) => renderToStaticMarkup(createElement(RichText, { source }));

  it("ara başlık, madde listesi, kalın etiket ve paragraf; boş satırlar atlanır", () => {
    const html = render("## Özellikler\n\nGiriş paragrafı.\n- **Güç:** 5 kW\n- Taşınabilir\n\nSon paragraf.");
    expect(html.match(/<h2/g)).toHaveLength(1);
    expect(html).toContain("Özellikler");
    expect(html.match(/<ul/g)).toHaveLength(1);
    expect(html.match(/<li/g)).toHaveLength(2);
    expect(html).toMatch(/<strong[^>]*>Güç:<\/strong> 5 kW/);
    expect(html.match(/<p/g)).toHaveLength(2);
  });

  it("metindeki HTML çalışmaz, yazı olarak görünür", () => {
    const html = render('<script>alert("x")</script>\n- <img src=x onerror=1>');
    expect(html).not.toMatch(/<script|<img/);
    expect(html).toContain("&lt;script&gt;");
  });
});

describe("gizli anahtarla açılan uçlar (bearer.ts)", () => {
  it("anahtar tanımlı değilse uç kapalı (404)", () => {
    expect(checkBearer(undefined, "Bearer x")).toEqual({ ok: false, status: 404, error: "kapali" });
    expect(checkBearer("", "Bearer x")).toMatchObject({ status: 404 });
  });

  it("yalnızca 'Bearer <anahtar>' kabul edilir; eksik, yanlış, farklı uzunlukta ya da önek olmadan 401", () => {
    const secret = "uzun-gizli-anahtar";
    expect(checkBearer(secret, `Bearer ${secret}`)).toEqual({ ok: true });
    for (const header of [null, "", "Bearer ", secret, `bearer ${secret}`, `Bearer ${secret}x`, `Bearer ${secret.slice(0, -1)}`, `Basic ${secret}`]) {
      expect(checkBearer(secret, header), String(header)).toEqual({ ok: false, status: 401, error: "yetkisiz" });
    }
  });
});

/** tr.ts'teki butun metinler, yoluyla birlikte. */
const texts: [string, string][] = [];
const walk = (value: unknown, path: string) => {
  if (typeof value === "string") texts.push([path, value]);
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) walk(v, path ? `${path}.${k}` : k);
};
walk(tr, "");

describe("arayüz metinleri (tr.ts)", () => {

  it("boş metin yalnızca bağlantının çevresindeki cümle parçalarında (…Before / …After: Türkçede bağlantı başa gelebilir)", () => {
    expect(texts.length).toBeGreaterThan(500);
    expect(texts.filter(([p, t]) => t.trim() === "" && !/(Before|After)$/.test(p)).map(([p]) => p)).toEqual([]);
  });

  it("yer tutucular kapalı ve adları sade ({ad}); süslü parantez yanlış yazılmamış", () => {
    const broken = texts.filter(([, t]) => {
      const opens = (t.match(/\{/g) ?? []).length;
      const closes = (t.match(/\}/g) ?? []).length;
      const names = [...t.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1] ?? "");
      return opens !== closes || names.some((n) => !/^[a-zA-Z][a-zA-Z0-9]*$/.test(n));
    });
    expect(broken.map(([p]) => p)).toEqual([]);
  });
});
