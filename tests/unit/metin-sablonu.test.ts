import { describe, expect, it } from "vitest";
import { tr } from "@zenweld/i18n";
import { fill } from "@zenweld/utils";

/**
 * METIN SABLONLARI (packages/i18n › tr.ts; kod incelemesi 10.4)
 *
 * Yer tutucular ({ad}) tek geciste doldurulur: degerdeki "$" dizileri ve
 * "{...}" metni bozmaz.
 */

describe("fill", () => {
  it("yer tutucuları doldurur; sayılar da yazılır", () => {
    expect(fill(tr.search.resultsFor, { query: "kaynak", count: 3 })).toBe(
      tr.search.resultsFor.replace("{query}", "kaynak").replace("{count}", "3"),
    );
    expect(fill("{a}-{b}-{a}", { a: 1, b: "x" })).toBe("1-x-1");
  });

  it("değerdeki $ dizileri olduğu gibi yazılır (aramaya $' abc yazılınca başlık bozulmaz)", () => {
    expect(fill("“{query}” için sonuçlar", { query: "$' abc" })).toBe("“$' abc” için sonuçlar");
    expect(fill("{x}", { x: "$&$$$1" })).toBe("$&$$$1");
  });

  it("değerdeki {…} sonraki yer tutucu sanılmaz (adı “Ali {link}” olan üyenin e-postası)", () => {
    expect(fill("Merhaba {name},\n{link}", { name: "Ali {link}", link: "https://ornek.com" })).toBe(
      "Merhaba Ali {link},\nhttps://ornek.com",
    );
  });

  it("değeri verilmeyen yer tutucu yerinde kalır", () => {
    expect(fill("{a} {b}", { a: "1" })).toBe("1 {b}");
  });
});
