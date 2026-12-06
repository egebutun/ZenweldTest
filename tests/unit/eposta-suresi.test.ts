import { afterEach, describe, expect, it, vi } from "vitest";

/*
 * E-POSTA SERVISININ SURE SINIRI (apps/zenweld-web › lib/server/mail.ts;
 * kod incelemesi 5.4): e-posta servisi (Resend) yavaslarsa yanit en fazla
 * MAIL_TIMEOUT_MS beklenir; dolunca istek iptal edilir, gonderim "baglanti
 * hatasi" sayilir. Servisin kendisi taklit edilir.
 */

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("e-posta servisinin süre sınırı", () => {
  it("10 saniyede yanıt gelmezse istek iptal edilir, gönderim bağlantı hatası sayılır", async () => {
    vi.useFakeTimers();
    vi.stubEnv("RESEND_API_KEY", "deneme-anahtari");
    let signal: AbortSignal | undefined;
    // Hic yanit vermeyen servis: yalnizca iptal edilince biter.
    const slow = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          signal = init.signal ?? undefined;
          signal?.addEventListener("abort", () => reject(signal?.reason));
        }),
    );
    vi.stubGlobal("fetch", slow);
    const { MAIL_TIMEOUT_MS, sendCustomerMail } = await import("@/lib/server/mail");
    expect(MAIL_TIMEOUT_MS).toBe(10_000);

    let settled = false;
    const pending = sendCustomerMail({ to: "musteri@ornek.com", subject: "Konu", text: "Metin" }).finally(() => (settled = true));
    await vi.advanceTimersByTimeAsync(MAIL_TIMEOUT_MS - 1);
    expect([slow.mock.calls.length, signal?.aborted, settled]).toEqual([1, false, false]);

    await vi.advanceTimersByTimeAsync(1);
    expect(await pending).toMatchObject({ ok: true, delivered: false, reason: "baglanti-hatasi" });
    expect(signal?.aborted).toBe(true);
  });

  it("servis zamanında yanıt verirse e-posta gider", async () => {
    vi.stubEnv("RESEND_API_KEY", "deneme-anahtari");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ id: "re_1" }), { status: 200 })));
    const { sendCustomerMail } = await import("@/lib/server/mail");
    expect(await sendCustomerMail({ to: "musteri@ornek.com", subject: "Konu", text: "Metin" })).toMatchObject({ delivered: true });
  });
});
