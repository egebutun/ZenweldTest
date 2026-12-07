import { afterEach, describe, expect, it } from "vitest";
import { getSnapshot, placeOrder } from "@zenweld/store";

/**
 * DEMO MODU: TARAYICI DEPOSU DOLUYKEN (kod incelemesi 1.7)
 *
 * Kayit tarayici deposuna yazilamazsa islem "oldu" demez: siparis yoktur,
 * cagiran hata gosterir ve sepeti silmez.
 */

/** Deposu dolu bir tarayici: okuma bos, yazma hata verir. */
function fullBrowserStorage() {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem: () => null,
        setItem: () => {
          throw new Error("QuotaExceededError");
        },
        removeItem: () => {},
      },
    },
  });
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
});

describe("tarayıcı deposu dolu", () => {
  it("sipariş kaydedilemezse null döner; sipariş listesine bir şey eklenmez", () => {
    // Ornek siparisten yeni siparis taslagi (numara, durum ve tarihler kayitta verilir).
    const recordFields = ["id", "code", "status", "history", "createdAt", "updatedAt"];
    const draft = Object.fromEntries(
      Object.entries(getSnapshot().orders[0]).filter(([key]) => !recordFields.includes(key)),
    ) as Parameters<typeof placeOrder>[0];
    const before = getSnapshot().orders.length;
    fullBrowserStorage();
    expect(placeOrder(draft)).toBeNull();
    expect(getSnapshot().orders.length).toBe(before);
  });
});
