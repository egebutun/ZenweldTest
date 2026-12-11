import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { entityHref } from "../../apps/zenweld-web/src/lib/admin-log-labels";

/*
 * ISLEM KAYDI BAGLANTILARI (docs/ADMIN-KULLANIM.md › İşlem Kaydı): kaydin
 * bagi, degisikligin yapildigi panel ekranini acar.
 */

const PANEL = fileURLToPath(new URL("../../apps/zenweld-web/src/app/yonetim/(panel)/", import.meta.url));
const screenExists = (href: string) => existsSync(join(PANEL, href.replace(/^\/yonetim\//, "").replace(/\?.*$/, ""), "page.tsx"));

describe("İşlem Kaydı: ayar kayıtlarının bağlantısı", () => {
  it("kendi ekranı olan ayar kendi ekranını açar; öteki ayarlar Mağaza Ayarları'nı", () => {
    expect(entityHref("settings", "rich_text")).toBe("/yonetim/gorunum");
    expect(entityHref("settings", "stock")).toBe("/yonetim/stok");
    expect(entityHref("settings", "home_hero")).toBe("/yonetim/tanitim");
    expect(entityHref("settings", "home_videos")).toBe("/yonetim/videolar");
    expect(entityHref("settings", "shop")).toBe("/yonetim/magaza");
    expect(entityHref("settings", "company")).toBe("/yonetim/magaza");
  });

  it("bağlantıların ekranı panelde var", () => {
    for (const id of ["rich_text", "stock", "home_hero", "home_videos", "shop", "company"]) {
      const href = entityHref("settings", id);
      expect(href && screenExists(href), `${id} → ${href}`).toBe(true);
    }
  });
});
