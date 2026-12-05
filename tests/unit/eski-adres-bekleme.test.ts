import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * ESKI ADRESLERIN YONLENDIRMESI — BEKLEME SINIRI (apps/zenweld-web ›
 * lib/server/moved.ts; KARARLAR K-120; docs/SUNUCU.md › 6)
 *
 * Eski adres listesi veritabanindan okunurken istek en cok 1,5 sn bekler;
 * dolunca sayfa yonlendirmesiz acilir, liste arkada okunmaya devam eder ve
 * sonraki istekte kullanilir. Veritabani burada taklit edilir.
 */

const db = vi.hoisted(() => ({ read: vi.fn<() => Promise<Map<string, string>>>() }));
vi.mock("@zenweld/db", () => ({ readMovedPaths: () => db.read() }));
vi.mock("@/lib/server/db", () => ({ database: () => ({}), usesDatabase: () => true }));

const { forgetMovedPaths, movedPathFor } = await import("@/lib/server/moved");

const LIST = new Map([["/urun/eski-link", "/urun/yeni-link"]]);

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => {});
  forgetMovedPaths();
  db.read.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("eski adres listesi", () => {
  it("liste hemen okunursa eski adres yeni adrese yönlenir", async () => {
    db.read.mockResolvedValue(LIST);
    expect(await movedPathFor("/urun/eski-link")).toBe("/urun/yeni-link");
    expect(await movedPathFor("/urun/baska")).toBeUndefined();
  });

  it("liste 1,5 sn'de okunamazsa yönlendirmesiz devam; okuma bitince sonraki istek yönlenir", async () => {
    let finish: (list: Map<string, string>) => void = () => {};
    db.read.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const first = movedPathFor("/urun/eski-link");
    await vi.advanceTimersByTimeAsync(1_499);
    let settled = false;
    void first.then(() => (settled = true));
    await Promise.resolve();
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(await first).toBeUndefined();

    finish(LIST);
    expect(await movedPathFor("/urun/eski-link")).toBe("/urun/yeni-link");
    // Liste bir kez okundu (arkadaki okuma kullanildi).
    expect(db.read).toHaveBeenCalledTimes(1);
  });

  it("liste okunamazsa yönlendirmesiz devam; sonraki istek yeniden dener", async () => {
    db.read.mockRejectedValueOnce(new Error("bağlantı yok")).mockResolvedValueOnce(LIST);
    expect(await movedPathFor("/urun/eski-link")).toBeUndefined();
    expect(await movedPathFor("/urun/eski-link")).toBe("/urun/yeni-link");
  });
});
