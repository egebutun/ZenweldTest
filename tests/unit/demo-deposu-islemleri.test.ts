import { beforeEach, describe, expect, it, vi } from "vitest";
import { PAYMENT_EXPIRED_NOTE, type Address, type Order, type ZenweldDatabase } from "@zenweld/data";
import { findMoved, nextCode, withPreviousSlugs } from "../../packages/store/src/repo/shared";

/*
 * DEMO DEPOSU: KURALI OLAN ISLEMLER (packages/store). Basit kaydet/sil/bul
 * islemleri demo tarayici testlerinde denenir; burada kayit numarasi, eski
 * adresin yonlendirmesi, demo havale iptali ve varsayilan adres denenir.
 * Depo bellekte calisir (tarayici yok); her test yeni bir kopyayla baslar.
 */

let store: typeof import("@zenweld/store");
beforeEach(async () => {
  vi.resetModules();
  store = await import("@zenweld/store");
});

describe("Kayıt numarası (nextCode)", () => {
  it("yılın en büyük numarasının bir fazlası; başka önek sayılmaz; hane sayısına tamamlanır", () => {
    const db = { recordCounters: {} } as unknown as ZenweldDatabase;
    expect(nextCode(db, ["TKL-2026-0003", "TKL-2026-0010", "TKL-2025-0099", "SRV-2026-0500"], "TKL-2026-", 4)).toBe("TKL-2026-0011");
    expect(db.recordCounters["TKL-2026-"]).toBe(11);
  });

  it("son kayıt silinse de numarası yeniden verilmez; yeni yıl 1'den başlar", () => {
    const db = { recordCounters: { "TKL-2026-": 11 } } as unknown as ZenweldDatabase;
    expect(nextCode(db, ["TKL-2026-0003"], "TKL-2026-", 4)).toBe("TKL-2026-0012");
    expect(nextCode(db, [], "TKL-2027-", 4)).toBe("TKL-2027-0001");
  });
});

describe("Link değişince eski adres (withPreviousSlugs, findMoved)", () => {
  const rows = () => [
    { id: "a", slug: "arc-200", previousSlugs: ["arc-eski"] },
    { id: "b", slug: "tig-200" },
  ];

  it("eski adres kayda eklenir, tekrar edilmez; eski adresle gelen kayıt bulunur", () => {
    const list = rows();
    const saved = withPreviousSlugs(list, { id: "a", slug: "arc-200-pro" });
    expect(saved.previousSlugs).toEqual(["arc-eski", "arc-200"]);
    // Ayni link yeniden kaydedilince liste degismez; eski adrese donulurse o adres listeden cikar.
    expect(withPreviousSlugs(list, { id: "a", slug: "arc-200" }).previousSlugs).toEqual(["arc-eski"]);
    expect(findMoved([saved, ...list.slice(1)], "arc-200")?.id).toBe("a");
  });

  it("başka bir kayıt eski adresi alırsa o yönlendirme kalkar", () => {
    const list = rows();
    withPreviousSlugs(list, { id: "b", slug: "arc-eski" });
    expect(list[0]?.previousSlugs).toEqual([]);
    expect(findMoved(list, "arc-eski")).toBeUndefined();
  });
});

describe("Demo: süresi dolan havale siparişi", () => {
  const order = (id: string, patch: Partial<Order>): Order =>
    ({
      id,
      code: `SIP-2026-${id}`,
      status: "awaiting_payment",
      history: [{ status: "awaiting_payment", at: "2026-03-16T12:00:00.000Z" }],
      payment: { method: "transfer", dueAt: "2026-03-19T12:00:00.000Z" },
      coupon: { couponId: "k1", code: "HAVALE", discount: 50 },
      createdAt: "2026-03-16T12:00:00.000Z",
      updatedAt: "2026-03-16T12:00:00.000Z",
      ...patch,
    }) as unknown as Order;

  it("son ödeme gününün sonu geçince iptal edilir, nota yazılır ve kupon hakkı geri verilir; ödenen ve süresi dolmayan dokunulmaz", () => {
    store.mutate((db) => {
      db.orders.push(order("t1", {}), order("t2", { status: "preparing" }), order("t3", { payment: { method: "transfer", dueAt: "2026-03-25T12:00:00.000Z" } }));
      for (const id of ["t1", "t2", "t3"]) db.couponRedemptions.push({ id: `r-${id}`, couponId: "k1", couponCode: "HAVALE", orderId: id, discountAmount: 50, createdAt: "2026-03-16T12:00:00.000Z" });
    });
    store.cancelExpiredTransfers(new Date("2026-03-20T00:30:00+03:00"));
    const db = store.getSnapshot();
    const byId = (id: string) => db.orders.find((o) => o.id === id)!;
    expect(byId("t1").status).toBe("cancelled");
    expect(byId("t1").history.at(-1)).toMatchObject({ status: "cancelled", note: PAYMENT_EXPIRED_NOTE });
    expect([byId("t2").status, byId("t3").status]).toEqual(["preparing", "awaiting_payment"]);
    const released = (id: string) => Boolean(db.couponRedemptions.find((r) => r.orderId === id)?.releasedAt);
    expect([released("t1"), released("t2"), released("t3")]).toEqual([true, false, false]);

    // Ikinci kez calisinca iptal edilecek sey kalmaz; gecmis cogalmaz.
    store.cancelExpiredTransfers(new Date("2026-03-21T00:30:00+03:00"));
    expect(store.getSnapshot().orders.find((o) => o.id === "t1")!.history).toHaveLength(2);
  });
});

describe("Demo: üyenin varsayılan adresi", () => {
  const address = (id: string, userId: string, isDefault: boolean) =>
    ({ id, userId, isDefault, title: id, fullName: "Ad", phone: "0555", city: "Konya", district: "Selçuklu", line: "Adres" }) as unknown as Address;

  it("varsayılan yalnızca kendi adreslerinde değişir; varsayılan silinince kalan ilk adres varsayılan olur; başkasının adresi silinmez", () => {
    store.mutate((db) => {
      db.addresses.push(address("t-a1", "t-u1", true), address("t-a2", "t-u1", false), address("t-b1", "t-u2", true));
    });
    store.setDefaultAddress("t-u1", "t-a2");
    store.setDefaultAddress("t-u1", "t-b1");
    const flags = () => Object.fromEntries(store.getSnapshot().addresses.filter((a) => ["t-a1", "t-a2", "t-b1"].includes(a.id)).map((a) => [a.id, a.isDefault]));
    expect(flags()).toEqual({ "t-a1": false, "t-a2": true, "t-b1": true });

    store.deleteAddress("t-u1", "t-b1");
    expect(flags()).toEqual({ "t-a1": false, "t-a2": true, "t-b1": true });
    store.deleteAddress("t-u1", "t-a2");
    expect(flags()).toEqual({ "t-a1": true, "t-b1": true });
    expect(store.addressesForUser("t-u1").map((a) => a.id)).toEqual(["t-a1"]);
  });
});
