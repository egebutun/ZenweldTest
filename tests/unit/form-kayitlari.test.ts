import { describe, expect, it } from "vitest";
import {
  createSeedDatabase,
  dealerApplicationFields,
  dealerApplicationProblem,
  supportQuestionProblem,
  type ZenweldDatabase,
} from "@zenweld/data";
import { listDealerApplications, listSupportMessages } from "@zenweld/store";

/* docs/IS-KURALLARI.md › 18. Form e-postaları (bayilik başvurusunun kaydı; KARARLAR K-109) */
describe("Bayilik başvurusunun kaydı", () => {
  it("form alanları kayda çevrilir; boş alan kaydedilmez", () => {
    expect(
      dealerApplicationFields({
        company: "Demo Hırdavat",
        taxOffice: "",
        city: "Bursa",
        years: "6-10",
        hasShowroom: "evet",
        hasService: "hayir",
        contactName: "Mehmet",
        email: "bayi@ornek.com",
        phone: "",
        message: "",
      }),
    ).toEqual({
      companyName: "Demo Hırdavat",
      taxInfo: undefined,
      city: "Bursa",
      sector: undefined,
      yearsInSector: "6-10",
      brands: undefined,
      hasShowroom: true,
      hasService: false,
      contactName: "Mehmet",
      email: "bayi@ornek.com",
      phone: undefined,
      message: undefined,
    });
  });

  it("listede olmayan yıl alınmaz; seçilmeyen showroom/servis boş kalır", () => {
    const f = dealerApplicationFields({ company: "A", email: "a@ornek.com", years: "20", hasShowroom: "" });
    expect([f.yearsInSector, f.hasShowroom, f.hasService]).toEqual([undefined, undefined, undefined]);
  });
});

/* docs/IS-KURALLARI.md › 18. Form e-postaları: tarayıcı ve sunucu aynı kuralı denetler (kod incelemesi 5.8) */
describe("Bayilik başvurusu ve ürün sorusunun zorunlu alanları", () => {
  const dealer = { company: "Demo Hırdavat", city: "Bursa", contactName: "Mehmet", email: "bayi@ornek.com", phone: "05551112233" };

  it("bayilik: firma, şehir, yetkili, telefon ve geçerli e-posta zorunlu", () => {
    expect(dealerApplicationProblem(dealer)).toBeNull();
    for (const key of Object.keys(dealer)) expect(dealerApplicationProblem({ ...dealer, [key]: "" })).toBe("eksik-alan");
    for (const email of ["bayi@ornek", "bayi ornek@a.com", "bayi.ornek.com"]) {
      expect(dealerApplicationProblem({ ...dealer, email })).toBe("gecersiz-eposta");
    }
    // Vergi dairesi, sektör, not isteğe bağlı.
    expect(dealerApplicationProblem({ ...dealer, taxOffice: "", sector: "", message: "" })).toBeNull();
  });

  it("ürün sorusu: soru ve e-posta ya da telefondan biri zorunlu; e-posta yazıldıysa geçerli olmalı", () => {
    expect(supportQuestionProblem({ message: "Torç kaç metre?", email: "a@ornek.com", phone: "" })).toBeNull();
    expect(supportQuestionProblem({ message: "Torç kaç metre?", email: "", phone: "05551112233" })).toBeNull();
    expect(supportQuestionProblem({ message: "", email: "a@ornek.com", phone: "" })).toBe("mesaj-bos");
    expect(supportQuestionProblem({ message: "Soru", email: "", phone: "" })).toBe("iletisim-yok");
    expect(supportQuestionProblem({ message: "Soru", email: "a@ornek", phone: "05551112233" })).toBe("gecersiz-eposta");
  });
});

describe("Form kayıtları tarayıcı verisinde isteğe bağlıdır", () => {
  it("örnek veride her durumdan bir bayilik başvurusu (K-176) ve örnek mesajlar (K-130); alanı olmayan eski veri boş liste okunur", () => {
    const db: ZenweldDatabase = createSeedDatabase();
    expect((db.dealerApplications ?? []).map((a) => a.status).sort()).toEqual(["approved", "new", "rejected", "reviewing"]);
    // Kayitlar formun kuraliyla tutarli: zorunlu alanlar dolu, yil listedeki secenek.
    for (const a of db.dealerApplications ?? []) {
      expect([a.companyName, a.city, a.contactName, a.phone, a.email].every(Boolean), a.id).toBe(true);
      expect(["0-2", "3-5", "6-10", "10+"], a.id).toContain(a.yearsInSector);
    }
    // En yeni basvurunun Zenweld'e giden bildirimi ornek yazismalarda.
    const newest = listDealerApplications(db)[0]!;
    expect(db.emailMessages?.filter((m) => m.type === "bayilik").map((m) => [m.entityType, m.entityId, m.subject])).toEqual([
      ["dealer_applications", newest.id, `Bayilik başvurusu — ${newest.companyName}`],
    ]);
    expect(db.supportMessages).toHaveLength(6);
    const old: ZenweldDatabase = { ...db, dealerApplications: undefined, supportMessages: undefined };
    expect([listDealerApplications(old), listSupportMessages(old)]).toEqual([[], []]);
  });
});
