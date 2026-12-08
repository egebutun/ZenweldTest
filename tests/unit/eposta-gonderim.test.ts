import { afterEach, describe, expect, it, vi } from "vitest";

/*
 * E-POSTA GONDERIMI (apps/zenweld-web › lib/server/mail.ts; ek not 9.6):
 * servisin hata yaniti, formdan gelen alanlarin okunmasi ve bildirimin
 * HTML'inde formdan gelen metnin zararsiz hale getirilmesi. E-posta
 * servisi (Resend) taklit edilir; gercek istek gitmez.
 */

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** Servise giden istekleri yakalayan sahte fetch. */
function fakeService(status: number, answer: object) {
  const calls: { url: string; body: Record<string, unknown> }[] = [];
  vi.stubEnv("RESEND_API_KEY", "deneme-anahtari");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, body: JSON.parse(String(init.body)) as Record<string, unknown> });
      return new Response(JSON.stringify(answer), { status });
    }),
  );
  return calls;
}

describe("e-posta servisinin yanıtı", () => {
  it("servis 4xx ya da 5xx dönerse e-posta gitmemiş sayılır (servis hatası); form yine yanıt alır", async () => {
    const { sendCustomerMail } = await import("@/lib/server/mail");
    for (const status of [400, 422, 500, 503]) {
      fakeService(status, { message: "Reddedildi" });
      expect(await sendCustomerMail({ to: "musteri@ornek.com", subject: "Konu", text: "Metin" })).toMatchObject({
        ok: true,
        delivered: false,
        reason: "servis-hatasi",
      });
    }
  });

  it("anahtar tanımlı değilse servise gidilmez", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    vi.stubEnv("RESEND_API_KEY", "");
    const { sendCustomerMail } = await import("@/lib/server/mail");
    expect(await sendCustomerMail({ to: "musteri@ornek.com", subject: "Konu", text: "Metin" })).toMatchObject({
      delivered: false,
      reason: "eposta-yapilandirilmadi",
    });
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("formdan gelen alanlar", () => {
  it("metin kırpılır; sayı ve evet/hayır metne çevrilir; metin listesi satır satır; boş alan boş metin", async () => {
    const { readFields } = await import("@/lib/server/mail");
    expect(readFields({ a: "  Firma  ", b: 12, c: true, d: ["MIG", "TIG"], e: null }, ["a", "b", "c", "d", "e", "f"])).toEqual({
      a: "Firma",
      b: "12",
      c: "true",
      d: "MIG\nTIG",
      e: "",
      f: "",
    });
  });

  it("nesne ya da karışık liste gelirse istek geçersiz (null); sınır verilen alan kesilir", async () => {
    const { readFields } = await import("@/lib/server/mail");
    expect(readFields({ a: { x: 1 } }, ["a"])).toBeNull();
    expect(readFields({ a: ["x", 1] }, ["a"])).toBeNull();
    expect(readFields({ a: "abcdef" }, ["a"], { a: 3 })).toEqual({ a: "abc" });
    expect(readFields({ a: "x".repeat(6000) }, ["a"])?.a).toHaveLength(5000);
  });
});

describe("bildirim e-postasının HTML'i", () => {
  it("formdan gelen metin HTML olarak çalışmaz; konu tek satır gider", async () => {
    const calls = fakeService(200, { id: "re_1" });
    const { sendMail } = await import("@/lib/server/mail");
    const result = await sendMail({
      subject: "Bayilik başvurusu —\nDemo <b>Firma</b>",
      title: "Yeni <i>başvuru</i>",
      rows: [
        ["Firma", '<script>alert("x")</script>'],
        ["Not & ek", "a < b > c"],
      ],
      note: ["Mesaj", '<img src=x onerror="alert(1)">'],
    });
    expect(result).toMatchObject({ delivered: true });
    const [call] = calls;
    const html = String(call?.body.html);
    // Sablonun kendi etiketleri (h2, table, b ...) disinda formdan gelen etiket yok.
    expect(html).not.toMatch(/<script|<img|<i>|onerror="/);
    expect(html).toContain("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
    expect(html).toContain("Not &amp; ek");
    expect(html).toContain("a &lt; b &gt; c");
    expect(html).toContain("Yeni &lt;i&gt;başvuru&lt;/i&gt;");
    // Duz metin surumu metni oldugu gibi tasir; konu tek satir.
    expect(call?.body.text).toContain('Firma: <script>alert("x")</script>');
    expect(call?.body.subject).toBe("Bayilik başvurusu — Demo <b>Firma</b>");
  });
});
