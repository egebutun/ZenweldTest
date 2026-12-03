import { describe, expect, it } from "vitest";
import { FORCE_CONTACT_LIMIT, createSeedDatabase, forceContactsError } from "@zenweld/data";

/* docs/IS-KURALLARI.md › 34. Force yetkilileri (KARARLAR K-164) */

const contact = (fields: Partial<{ name: string; phone: string; email: string }> = {}) => ({
  name: "Ayşe Demir",
  phone: "+90 532 000 00 01",
  ...fields,
});

describe("Force yetkilisi kuralları", () => {
  it("ad soyad ve telefon zorunlu; telefon en az 10 rakam; e-posta yazılırsa geçerli olmalı", () => {
    expect(forceContactsError([])).toBeNull();
    expect(forceContactsError([contact(), contact({ email: "ayse@ornek.com" })])).toBeNull();
    expect(forceContactsError([contact({ name: " " })])).toBe("1. Force yetkilisi: ad soyad ve telefon zorunludur.");
    expect(forceContactsError([contact(), contact({ phone: "" })])).toBe("2. Force yetkilisi: ad soyad ve telefon zorunludur.");
    expect(forceContactsError([contact({ phone: "0532 000" })])).toBe(
      "1. Force yetkilisi: telefon numarası eksik görünüyor (ör. +90 532 000 00 00).",
    );
    expect(forceContactsError([contact({ email: "ayse@ornek" })])).toBe("1. Force yetkilisi: e-posta adresi geçersiz görünüyor.");
  });

  it(`bir bayide en fazla ${FORCE_CONTACT_LIMIT} yetkili`, () => {
    expect(forceContactsError(Array.from({ length: FORCE_CONTACT_LIMIT }, () => contact()))).toBeNull();
    expect(forceContactsError(Array.from({ length: FORCE_CONTACT_LIMIT + 1 }, () => contact()))).toBe(
      `Bir bayide en fazla ${FORCE_CONTACT_LIMIT} Force yetkilisi olabilir.`,
    );
  });
});

describe("örnek veri", () => {
  const { dealers } = createSeedDatabase(Date.parse("2026-12-01T09:00:00Z"));

  it("her Force bayisinin fotoğrafsız örnek yetkilisi var; Force bayisi olmayanda yok; hepsi kurallara uygun", () => {
    const force = dealers.filter((d) => d.forceDealer);
    expect(force.length).toBeGreaterThan(0);
    for (const d of force) {
      expect(d.forceContacts?.length, d.name).toBeGreaterThan(0);
      expect(forceContactsError(d.forceContacts!), d.name).toBeNull();
      for (const c of d.forceContacts!) expect(c.photoUrl, c.name).toBeUndefined();
    }
    for (const d of dealers.filter((x) => !x.forceDealer)) expect(d.forceContacts, d.name).toBeUndefined();
    const ids = dealers.flatMap((d) => d.forceContacts ?? []).map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
