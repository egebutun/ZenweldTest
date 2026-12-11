import { describe, expect, it } from "vitest";
import type { StockRow } from "@zenweld/data";
import { baseOf, fieldChange, saveQueue, syncRow, textsOf, type StockBase } from "@/lib/stock-row";

/*
 * PANEL › STOK › KAYNAK SAYFASINDA SATIRIN ELLE DUZELTILMESI (ADMIN-KULLANIM › Stok listesi;
 * apps/zenweld-web/src/lib/stock-row.ts): degisiklik satirin dayandigi
 * degere gore aranir, ayni satirin kayitlari sirayla gider, gec gelen
 * yenileme yeni degeri ezmez. Tarayicida: tests/e2e-db/panel-stok.spec.ts.
 */

const T0 = "2026-12-01T10:00:00.000Z";
const TA = "2026-12-01T10:00:05.000Z";
const TB = "2026-12-01T10:00:06.000Z";
const TX = "2026-12-01T10:00:09.000Z";

const level = (patch: Partial<StockRow> = {}): StockRow => ({
  productId: "p1",
  sku: "ZW-1",
  quantity: 5,
  price: 1250,
  url: "https://ornek.com/urun",
  updatedAt: T0,
  ...patch,
});
const row = (base: StockBase) => ({ base, texts: textsOf(base) });
const idle = { focused: null, busy: false, ownAt: "" };

describe("alandan çıkınca gönderilecek değişiklik", () => {
  const base = baseOf(level());

  it("kayıttan hemen sonra eski değere dönmek de değişikliktir (satırın dayandığı değer kaydedilen değerdir)", () => {
    const saved = { ...base, quantity: 0 };
    expect(fieldChange("qty", "5", saved)).toEqual({ patch: { quantity: 5 } });
    expect(fieldChange("qty", "0", saved)).toBeNull();
  });

  it("adet: boş 0 sayılmaz; tam sayı ve sınır içinde olmalı", () => {
    expect(fieldChange("qty", " ", base)).toEqual({ error: "empty" });
    expect(fieldChange("qty", "2,5", base)).toEqual({ error: "invalid" });
    expect(fieldChange("qty", "-1", base)).toEqual({ error: "invalid" });
    expect(fieldChange("qty", "2000000", base)).toEqual({ error: "invalid" });
    expect(fieldChange("qty", "7", base)).toEqual({ patch: { quantity: 7 } });
  });

  it("fiyat dosyadaki gibi okunur; aynı değer farklı yazılsa da değişiklik değildir; boş fiyat silinir", () => {
    expect(fieldChange("price", "1.250", base)).toBeNull();
    expect(fieldChange("price", "1.250,50", base)).toEqual({ patch: { price: 1250.5 } });
    expect(fieldChange("price", "bin", base)).toEqual({ error: "invalid" });
    const cleared = fieldChange("price", "", base);
    expect(cleared).toEqual({ patch: { price: undefined } });
    // Bos fiyat sunucuya "sil" diye gider: alan yamada bulunur.
    expect(cleared && "patch" in cleared && "price" in cleared.patch).toBe(true);
    expect(fieldChange("price", "", { ...base, price: undefined })).toBeNull();
  });

  it("link http(s) ile başlamalı; kırpılır; boş link silinir", () => {
    expect(fieldChange("url", "ornek.com", base)).toEqual({ error: "invalid" });
    expect(fieldChange("url", " https://ornek.com/urun ", base)).toBeNull();
    expect(fieldChange("url", "", base)).toEqual({ patch: { url: undefined } });
  });

  it("kayıtta boş link ve fiyat yok sayılır (boş kutu değişiklik değildir)", () => {
    const empty = baseOf(level({ url: "", price: undefined }));
    expect(fieldChange("url", "", empty)).toBeNull();
    expect(fieldChange("price", "", empty)).toBeNull();
  });
});

describe("gelen kaydın satıra alınması", () => {
  it("aynı kayıt yeniden alınmaz", () => {
    expect(syncRow(row(baseOf(level())), level(), idle)).toBeNull();
  });

  it("satırın kaydı sürerken gelen kayıt beklenir", () => {
    expect(syncRow(row(baseOf(level())), level({ quantity: 9, updatedAt: TX }), { ...idle, busy: true })).toBeNull();
  });

  it("geç gelen yenileme: bu sekmenin son kaydından eski kayıt alınmaz, eski değere dönüş ezilmez", () => {
    // 5 -> 0 kaydedildi (TA), hemen ardindan 0 -> 5 kaydedildi (TB).
    const current = row({ ...baseOf(level()), quantity: 5 });
    expect(syncRow(current, level({ quantity: 0, updatedAt: TA }), { ...idle, ownAt: TB })).toBeNull();
    // Son kayittan sonra okunan yenileme alinir; kutu ayni kalir.
    const synced = syncRow(current, level({ quantity: 5, updatedAt: TB }), { ...idle, ownAt: TB });
    expect(synced).toEqual({ base: { ...baseOf(level()), at: TB }, texts: current.texts });
  });

  it("başka sekmenin değişikliği: odakta olmayan ve değiştirilmemiş kutuya yazılır", () => {
    const synced = syncRow(row(baseOf(level())), level({ quantity: 9, price: 1300, updatedAt: TX }), { ...idle, ownAt: TA });
    expect(synced?.texts).toEqual({ qty: "9", price: "1300", url: "https://ornek.com/urun" });
    expect(synced?.base).toEqual(baseOf(level({ quantity: 9, price: 1300, updatedAt: TX })));
  });

  it("odaktaki ya da yöneticinin değiştirdiği kutu korunur; satır yine yeni kayda dayanır", () => {
    const current = { base: baseOf(level()), texts: { qty: "7", price: "1250", url: "https://ornek.com/urun" } };
    const synced = syncRow(current, level({ quantity: 9, price: 1300, updatedAt: TX }), { ...idle, focused: "price" });
    expect(synced?.texts).toEqual({ qty: "7", price: "1250", url: "https://ornek.com/urun" });
    expect(synced?.base.at).toBe(TX);
  });

  it("değeri değişmeyen alanın yazısı değişmez (\"1.250\" kalır); sunucunun yuvarladığı fiyat alınır", () => {
    const current = { base: { ...baseOf(level()), price: 12.345 }, texts: { qty: "5", price: "12,345", url: "https://ornek.com/urun" } };
    const synced = syncRow(current, level({ price: 12.35, updatedAt: TA }), { ...idle, ownAt: TA });
    expect(synced?.texts.price).toBe("12.35");
    const kept = syncRow({ base: baseOf(level()), texts: { qty: "5", price: "1.250", url: "https://ornek.com/urun" } }, level({ quantity: 6, updatedAt: TX }), idle);
    expect(kept?.texts).toEqual({ qty: "6", price: "1.250", url: "https://ornek.com/urun" });
  });
});

describe("satırın kayıt sırası", () => {
  /** Elle bitirilen kayit: done(true) basarili, done(false) reddedildi. */
  function step(log: string[], name: string) {
    let done: (ok: boolean) => void = () => {};
    const task = () => {
      log.push(`${name} gitti`);
      return new Promise<boolean>((resolve) => (done = resolve)).then((ok) => {
        log.push(`${name} ${ok ? "kaydedildi" : "reddedildi"}`);
        return ok;
      });
    };
    return { task, finish: (ok: boolean) => done(ok) };
  }
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  it("ikinci kayıt birincinin yanıtı gelmeden gönderilmez", async () => {
    const queue = saveQueue();
    const log: string[] = [];
    const a = step(log, "A");
    const b = step(log, "B");
    const ran = [queue.push(a.task), queue.push(b.task)];
    await flush();
    expect(log).toEqual(["A gitti"]);
    a.finish(true);
    await flush();
    expect(log).toEqual(["A gitti", "A kaydedildi", "B gitti"]);
    b.finish(true);
    await Promise.all(ran);
    expect(log).toEqual(["A gitti", "A kaydedildi", "B gitti", "B kaydedildi"]);
  });

  it("reddedilen kayıttan sonra sırada bekleyenler gönderilmez; sonra eklenen gider", async () => {
    const queue = saveQueue();
    const log: string[] = [];
    const a = step(log, "A");
    const b = step(log, "B");
    const ran = [queue.push(a.task), queue.push(b.task)];
    await flush();
    a.finish(false);
    await Promise.all(ran);
    expect(log).toEqual(["A gitti", "A reddedildi"]);

    const c = step(log, "C");
    const later = queue.push(c.task);
    await flush();
    c.finish(true);
    await later;
    expect(log).toEqual(["A gitti", "A reddedildi", "C gitti", "C kaydedildi"]);
  });

  it("hata atan kayıt sırayı durdurmaz; bekleyenler atlanır", async () => {
    const queue = saveQueue();
    const log: string[] = [];
    const failing = queue.push(() => Promise.reject(new Error("ağ")));
    const skipped = queue.push(async () => {
      log.push("B gitti");
      return true;
    });
    await expect(failing).rejects.toThrow("ağ");
    await skipped;
    expect(log).toEqual([]);
    await queue.push(async () => {
      log.push("C gitti");
      return true;
    });
    expect(log).toEqual(["C gitti"]);
  });
});
