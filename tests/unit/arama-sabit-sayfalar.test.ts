import { describe, expect, it } from "vitest";
import { createSeedDatabase } from "@zenweld/data";
import { INDEXABLE_PAGES } from "@/lib/page-meta";
import { STATIC_PAGES, buildDocuments, createIndex, search } from "@/lib/search/search-client";

/**
 * SITE ICI ARAMA: SABIT SAYFALAR (kod incelemesi 8.8)
 *
 * Sonuc listesinde sabit sayfanin basligi sayfanin adidir (Sayfa SEO
 * ekranindaki ad); anahtar kelime dizisinin ilk uc sozcugu degil.
 */
describe("Aramada sabit sayfalar", () => {
  it("her sabit sayfanın başlığı sayfanın adıyla aynı (lib/page-meta.ts)", () => {
    for (const page of STATIC_PAGES) {
      const meta = INDEXABLE_PAGES.find((p) => p.path === page.href);
      expect(meta, page.href).toBeTruthy();
      expect(page.title, page.href).toBe(meta!.name);
    }
  });

  it('"teklif" araması "Teklif Al" sayfasını adıyla bulur; anahtar kelimeyle de bulunur', () => {
    const index = createIndex(buildDocuments(createSeedDatabase(Date.now())));
    const page = (q: string) => search(index, q).find((hit) => hit.type === "page" && hit.href === "/teklif-al");
    expect(page("teklif")?.title).toBe("Teklif Al");
    expect(page("vadeli")?.title).toBe("Teklif Al");
    expect(search(index, "nereden alabilirim").find((hit) => hit.href === "/yetkili-bayi-ve-servis-agi")?.title).toBe("Yetkili Bayi ve Servis Ağı");
  });
});
