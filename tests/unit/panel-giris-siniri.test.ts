import { describe, expect, it } from "vitest";
import { panelLoginBlocked, countPanelLogin, panelLoginSucceeded } from "../../apps/zenweld-web/src/lib/server/attempts";

/*
 * PANEL GIRISI: AYNI ADRESTEN YANLIS DENEME SINIRI (KARARLAR K-94;
 * apps/zenweld-web › lib/server/attempts.ts): ayni adresten 15 dakikada 10
 * basarisiz giristen sonra o adresten panele 15 dakika giris denenemez.
 * Her test kendi adresini kullanir (sayac sunucunun belleginde).
 */
const MINUTE = 60_000;

describe("panel girişi: aynı adresten yanlış deneme sınırı", () => {
  const start = Date.UTC(2026, 11, 6, 9, 0);

  it("10. başarısız denemede adres kapanır; başka adres açık kalır", () => {
    for (let i = 1; i <= 9; i++) expect(countPanelLogin("203.0.113.10", start + i)).toBe(false);
    expect(panelLoginBlocked("203.0.113.10", start + 10)).toBe(false);
    expect(countPanelLogin("203.0.113.10", start + 10)).toBe(true);
    expect(panelLoginBlocked("203.0.113.10", start + 11)).toBe(true);
    expect(panelLoginBlocked("203.0.113.11", start + 11)).toBe(false);
  });

  it("ilk yanlıştan 15 dakika sonra adres yeniden açılır", () => {
    for (let i = 0; i < 10; i++) countPanelLogin("203.0.113.20", start + i * MINUTE);
    expect(panelLoginBlocked("203.0.113.20", start + 15 * MINUTE)).toBe(true);
    expect(panelLoginBlocked("203.0.113.20", start + 15 * MINUTE + 1)).toBe(false);
  });

  it("15 dakikaya yayılan yanlışlar sayılmaz: süre ilk yanlıştan başlar", () => {
    for (let i = 0; i < 9; i++) countPanelLogin("203.0.113.30", start + i * MINUTE);
    // 16. dakikada yeni bir sayim baslar.
    expect(countPanelLogin("203.0.113.30", start + 16 * MINUTE)).toBe(false);
  });

  it("deneme hemen sayılır: aynı anda gelen 11. istek, öncekilerin sonucunu beklemeden kapalı bulur", () => {
    // Route: once panelLoginBlocked, sonra hemen countPanelLogin (araya bekleme girmez).
    const answers = Array.from({ length: 11 }, () => !panelLoginBlocked("203.0.113.50", start) && (countPanelLogin("203.0.113.50", start), true));
    expect(answers.filter(Boolean)).toHaveLength(10);
  });

  it("başarılı giriş adresin sayacını sıfırlar", () => {
    for (let i = 0; i < 9; i++) countPanelLogin("203.0.113.40", start);
    panelLoginSucceeded("203.0.113.40");
    expect(countPanelLogin("203.0.113.40", start)).toBe(false);
  });

  it("adres bilinmiyorsa sayılmaz: bilinmeyenler tek sayaçta toplanıp herkesi kilitlemez", () => {
    for (let i = 0; i < 20; i++) expect(countPanelLogin(undefined, start)).toBe(false);
    expect(panelLoginBlocked(undefined, start)).toBe(false);
  });
});
