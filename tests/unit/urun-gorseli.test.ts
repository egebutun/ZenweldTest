import { describe, expect, it } from "vitest";
import { placeholderDataUri } from "../../packages/ui/src/components/ProductImage";

/*
 * Urun gorselinin yer tutucusu (packages/ui › ProductImage): gorsel
 * yuklenemezse markali SVG'nin altina adin ilk 34 karakteri yazilir. Ad once
 * kisaltilir, sonra kacirilir; emoji ya da "&" ortadan kesilmez (kod
 * incelemesi 10.1).
 */
const PREFIX = "data:image/svg+xml;utf8,";

/** Yer tutucunun SVG'sindeki ad (ikinci text etiketi). */
function labelOf(uri: string): string {
  expect(uri.startsWith(PREFIX)).toBe(true);
  const svg = decodeURIComponent(uri.slice(PREFIX.length));
  const texts = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
  expect(texts[0]).toBe("ZENWELD");
  return texts[1];
}

describe("Ürün görselinin yer tutucusu", () => {
  it("kısa ad olduğu gibi yazılır", () => {
    expect(labelOf(placeholderDataUri("ForceArc 200 MMA"))).toBe("ForceArc 200 MMA");
  });

  it("uzun ad 34 karakterde kesilir", () => {
    expect(labelOf(placeholderDataUri("ForceArc 200 MMA Elektrot Kaynak Makinesi"))).toBe("ForceArc 200 MMA Elektrot Kaynak M");
  });

  it("34. karaktere denk gelen emoji ortadan kesilmez, yer tutucu hata vermez", () => {
    const name = "Kaynak Eldiveni ve Kaynak Önlüğü 😀 seti";
    expect(labelOf(placeholderDataUri(name))).toBe("Kaynak Eldiveni ve Kaynak Önlüğü 😀");
  });

  it("kesilen yere denk gelen & tam kaçırılır; SVG bozulmaz", () => {
    const label = labelOf(placeholderDataUri("Kaynak Maskesi ve Eldiveni Seti & Çanta"));
    expect(label).toBe("Kaynak Maskesi ve Eldiveni Seti &amp; ");
    expect(label).not.toMatch(/&(?!amp;|lt;|gt;|quot;|#39;)/);
  });

  it("< ve > kaçırılır; SVG'ye etiket girmez", () => {
    expect(labelOf(placeholderDataUri("Torç <3 m> seti"))).toBe("Torç &lt;3 m&gt; seti");
  });
});
