import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * BELGE BAGLANTILARI (CLAUDE.md › Belgeleri güncel tutma)
 *
 * README, CLAUDE.md ve docs/ altindaki .md dosyalarindaki goreli
 * baglantilar var olan bir dosyayi, # ile baslik veriliyorsa o dosyadaki
 * bir basligi gostermeli. Bir bolum ya da dosya (or. YAPILACAKLAR'dan biten
 * bir madde, en sonunda dosyanin kendisi) silinince kirik kalan baglanti
 * burada yakalanir. Kod bloklari ve satir ici kod denetlenmez; dis adresler
 * (http, mailto, tel) denetlenmez.
 */
const root = fileURLToPath(new URL("../..", import.meta.url));
const docs = resolve(root, "docs");
const files = [
  resolve(root, "README.md"),
  resolve(root, "CLAUDE.md"),
  ...readdirSync(docs)
    .filter((f) => f.endsWith(".md"))
    .map((f) => resolve(docs, f)),
];

const withoutCode = (text: string) => text.replace(/^```[\s\S]*?^```/gm, "").replace(/`[^`\n]*`/g, "");

/** GitHub'in basliktan urettigi adres (kucuk harf; harf, rakam, bosluk, - ve _ disindakiler silinir; bosluk -). */
function headingAnchor(heading: string): string {
  return heading
    .replace(/`/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, "")
    .replace(/ /g, "-");
}

const anchorCache = new Map<string, Set<string>>();
function anchorsOf(file: string): Set<string> {
  let anchors = anchorCache.get(file);
  if (!anchors) {
    anchors = new Set();
    const seen = new Map<string, number>();
    for (const line of readFileSync(file, "utf8").replace(/^```[\s\S]*?^```/gm, "").split("\n")) {
      const match = line.match(/^#{1,6}\s+(.*?)\s*#*\s*$/);
      if (!match) continue;
      const base = headingAnchor(match[1]);
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      anchors.add(count === 0 ? base : `${base}-${count}`);
    }
    anchorCache.set(file, anchors);
  }
  return anchors;
}

function brokenLinks(file: string): string[] {
  const broken: string[] = [];
  for (const match of withoutCode(readFileSync(file, "utf8")).matchAll(/\]\((<[^>]*>|[^)\s]+)\)/g)) {
    const target = match[1].replace(/^<|>$/g, "");
    if (/^(https?:|mailto:|tel:)/.test(target)) continue;
    const [path, anchor] = target.split("#");
    const dest = path ? resolve(dirname(file), decodeURI(path)) : file;
    if (!existsSync(dest)) broken.push(`${target} (dosya yok)`);
    else if (anchor && dest.endsWith(".md") && !anchorsOf(dest).has(decodeURIComponent(anchor))) {
      broken.push(`${target} (başlık yok)`);
    }
  }
  return broken;
}

describe("belgelerdeki bağlantılar", () => {
  it("GitHub başlık adresi: Türkçe harfler kalır, noktalama silinir, İ küçülünce noktalı i olur", () => {
    expect(headingAnchor("1. Canlıya giden yol")).toBe("1-canlıya-giden-yol");
    expect(headingAnchor("Ürün seçenekleri (3 m / 5 m gibi)")).toBe("ürün-seçenekleri-3-m--5-m-gibi");
    expect(headingAnchor("İade talebi")).toBe("i̇ade-talebi");
    expect(headingAnchor("`db:yukle` ve [bağlantı](x.md)")).toBe("dbyukle-ve-bağlantı");
  });

  it.each(files.map((f) => [relative(root, f), f]))("%s: göreli bağlantılar var olan dosya ve başlığı gösterir", (_name, file) => {
    expect(brokenLinks(file)).toEqual([]);
  });
});
