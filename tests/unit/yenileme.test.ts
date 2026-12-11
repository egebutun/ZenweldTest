import { describe, expect, it } from "vitest";
import { parseRefreshRequest } from "@/lib/server/refresh-request";
import { CACHE_KINDS } from "@/lib/server/tags";

/*
 * Siteyi yenileme ucu (app/api/yenile; KARARLAR K-88, Asama 3.6): yalnizca
 * sunucudaki gizli anahtarla calisir; hangi kayit turlerinin yenilenecegi
 * istekte verilir.
 */
const SECRET = "deneme-anahtari-deneme-anahtari-123";
const ask = (authorization: string | null, body?: unknown) =>
  parseRefreshRequest({ secret: SECRET, authorization, readBody: async () => body });

describe("Siteyi yenileme ucu", () => {
  it("anahtar sunucuda tanımlı değilse uç kapalıdır (404)", async () => {
    for (const secret of [undefined, ""]) {
      await expect(parseRefreshRequest({ secret, authorization: `Bearer ${SECRET}`, readBody: async () => ({}) })).resolves.toMatchObject({
        ok: false,
        status: 404,
      });
    }
  });

  it("anahtar 32 karakterden kısaysa tanımlı değil sayılır, uç kapalıdır (404)", async () => {
    const short = SECRET.slice(0, 31);
    expect(await parseRefreshRequest({ secret: short, authorization: `Bearer ${short}`, readBody: async () => ({}) })).toMatchObject({
      ok: false,
      status: 404,
    });
  });

  it("anahtarsız ya da yanlış anahtarlı istek reddedilir (401)", async () => {
    expect(await ask(null)).toMatchObject({ ok: false, status: 401 });
    expect(await ask("Bearer yanlis")).toMatchObject({ ok: false, status: 401 });
    expect(await ask(SECRET)).toMatchObject({ ok: false, status: 401 });
  });

  it("doğru anahtarla tür verilmezse bütün türler yenilenir", async () => {
    expect(await ask(`Bearer ${SECRET}`)).toEqual({ ok: true, kinds: CACHE_KINDS });
    expect(await ask(`Bearer ${SECRET}`, { kayitlar: [] })).toEqual({ ok: true, kinds: CACHE_KINDS });
  });

  it("yalnızca istenen türler yenilenir; tekrar eden bir kez", async () => {
    expect(await ask(`Bearer ${SECRET}`, { kayitlar: ["katalog", "icerik", "katalog"] })).toEqual({
      ok: true,
      kinds: ["katalog", "icerik"],
    });
  });

  it("bilinmeyen tür reddedilir (400)", async () => {
    expect(await ask(`Bearer ${SECRET}`, { kayitlar: ["siparisler"] })).toMatchObject({ ok: false, status: 400 });
    expect(await ask(`Bearer ${SECRET}`, { kayitlar: "katalog" })).toMatchObject({ ok: false, status: 400 });
  });

  it("gövde yalnızca anahtar doğruysa okunur", async () => {
    let read = 0;
    const readBody = async () => ((read += 1), { kayitlar: ["katalog"] });
    expect(await parseRefreshRequest({ secret: SECRET, authorization: "Bearer yanlis", readBody })).toMatchObject({ status: 401 });
    expect(await parseRefreshRequest({ secret: undefined, authorization: `Bearer ${SECRET}`, readBody })).toMatchObject({ status: 404 });
    expect(read).toBe(0);
    expect(await parseRefreshRequest({ secret: SECRET, authorization: `Bearer ${SECRET}`, readBody })).toEqual({ ok: true, kinds: ["katalog"] });
    expect(read).toBe(1);
  });
});
