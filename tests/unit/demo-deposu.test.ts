import { afterEach, describe, expect, it, vi } from "vitest";
import { DB_VERSION, createSeedDatabase, type ZenweldDatabase } from "@zenweld/data";

/*
 * DEMO DEPOSU: TARAYICI YOLU (packages/store/src/database.ts; README › Demo
 * ve veritabani modu). Demo modunda veri tarayicinin localStorage'indadir.
 * Burada tarayici sahte bir depoyla taklit edilir; modul her testte yeniden
 * yuklenir (depo modul yuklenirken okunur, "storage" dinleyicisi o an kurulur).
 */

const KEY = "zenweld.db.v1";

class FakeStorage {
  map = new Map<string, string>();
  full = false;
  writes = 0;
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    if (this.full) throw Object.assign(new Error("QuotaExceededError"), { name: "QuotaExceededError" });
    this.writes++;
    this.map.set(key, value);
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
}

type StorageEventLike = { key: string | null };

/** Sahte tarayiciyla deponun modulunu yeniden yukler. blocked: depoya erisim hata firlatir (cerezler engelli). */
async function openStore(storage: FakeStorage | "blocked") {
  vi.resetModules();
  const listeners: ((event: StorageEventLike) => void)[] = [];
  const win: Record<string, unknown> = {
    addEventListener: (type: string, listener: (event: StorageEventLike) => void) => {
      if (type === "storage") listeners.push(listener);
    },
  };
  if (storage === "blocked") {
    Object.defineProperty(win, "localStorage", {
      get() {
        throw new Error("SecurityError: depo kapalı");
      },
    });
  } else win.localStorage = storage;
  vi.stubGlobal("window", win);
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const store = await import("../../packages/store/src/database");
  return { store, otherTab: (key: string | null) => listeners.forEach((l) => l({ key })) };
}

const stored = (storage: FakeStorage) => JSON.parse(storage.getItem(KEY) ?? "null") as ZenweldDatabase | null;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Demo deposu: tarayıcıdaki kopya", () => {
  it("depo boşsa örnek veri kurulur ve depoya yazılır", async () => {
    const storage = new FakeStorage();
    const { store } = await openStore(storage);
    const db = store.getSnapshot();
    expect(db.version).toBe(DB_VERSION);
    expect(db.products.length).toBeGreaterThan(0);
    expect(stored(storage)?.version).toBe(DB_VERSION);
  });

  it("aynı sürümdeki kayıt kullanılır (paneldeki değişiklik kalır)", async () => {
    const storage = new FakeStorage();
    const mine = { ...createSeedDatabase(), version: DB_VERSION, faqs: [] };
    storage.setItem(KEY, JSON.stringify(mine));
    const { store } = await openStore(storage);
    expect(store.getSnapshot().faqs).toEqual([]);
  });

  it("sürüm farkında eski kayıt bırakılır, örnek veri baştan kurulur", async () => {
    const storage = new FakeStorage();
    storage.setItem(KEY, JSON.stringify({ ...createSeedDatabase(), version: DB_VERSION - 1, faqs: [] }));
    const { store } = await openStore(storage);
    expect(store.getSnapshot().faqs.length).toBeGreaterThan(0);
    expect(stored(storage)).toMatchObject({ version: DB_VERSION });
    expect(stored(storage)?.faqs.length).toBeGreaterThan(0);
  });

  it("bozuk kayıt site'yi çökertmez: örnek veri baştan kurulur", async () => {
    const storage = new FakeStorage();
    storage.setItem(KEY, "{bozuk");
    const { store } = await openStore(storage);
    expect(store.getSnapshot().version).toBe(DB_VERSION);
    expect(stored(storage)?.version).toBe(DB_VERSION);
  });

  it("depo doluysa değişiklik uygulanmaz, uyarı açılır; sonraki başarılı kayıtta uyarı kalkar", async () => {
    const storage = new FakeStorage();
    const { store } = await openStore(storage);
    const before = store.getSnapshot().faqs.length;
    let notified = 0;
    store.subscribe(() => notified++);

    storage.full = true;
    expect(store.mutate((db) => void db.faqs.splice(0))).toBe(false);
    expect(store.getWriteFailed()).toBe(true);
    expect(store.getSnapshot().faqs.length).toBe(before);
    expect(stored(storage)?.faqs.length).toBe(before);
    expect(notified).toBe(0);

    storage.full = false;
    expect(store.mutate((db) => void db.faqs.splice(0))).toBe(true);
    expect(store.getWriteFailed()).toBe(false);
    expect(store.getSnapshot().faqs).toEqual([]);
    expect(stored(storage)?.faqs).toEqual([]);
    expect(notified).toBe(1);
  });

  it("başka sekmedeki kayıt bu sekmeye alınır; başka anahtardaki değişiklik yok sayılır", async () => {
    const storage = new FakeStorage();
    const { store, otherTab } = await openStore(storage);
    expect(store.getSnapshot().faqs.length).toBeGreaterThan(0);
    let notified = 0;
    store.subscribe(() => notified++);

    // Oteki sekme SSS'yi bosaltip depoya yazdi.
    storage.setItem(KEY, JSON.stringify({ ...stored(storage)!, faqs: [] }));
    otherTab("baska.anahtar");
    expect(notified).toBe(0);
    expect(store.getSnapshot().faqs.length).toBeGreaterThan(0);

    otherTab(KEY);
    expect(notified).toBe(1);
    expect(store.getSnapshot().faqs).toEqual([]);
    // Bu sekmenin sonraki kaydi oteki sekmenin degisikligini silmez.
    expect(store.mutate((db) => void db.news.splice(0))).toBe(true);
    expect(stored(storage)).toMatchObject({ faqs: [], news: [] });
  });

  it("tarayıcı deposu kapalıysa (çerezler engelli) site bellekteki kopyayla çalışır", async () => {
    const { store } = await openStore("blocked");
    expect(store.getSnapshot().version).toBe(DB_VERSION);
    expect(store.mutate((db) => void db.faqs.splice(0))).toBe(true);
    expect(store.getSnapshot().faqs).toEqual([]);
    expect(store.getWriteFailed()).toBe(false);
  });

  it("kayıttan dönen nesne bellektekiyle aynı nesne değildir (ek not 10.3)", async () => {
    const storage = new FakeStorage();
    const { store } = await openStore(storage);
    let added: { id: string } | undefined;
    store.mutate((db) => {
      added = { id: "yeni" } as never;
      db.faqs.push(added as never);
    });
    (added as { id: string }).id = "sonradan-degisti";
    expect(store.getSnapshot().faqs.some((f) => f.id === "sonradan-degisti")).toBe(false);
  });
});
