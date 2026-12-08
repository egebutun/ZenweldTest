import { describe, expect, it } from "vitest";
import {
  CENTER_SERVICE_NAME,
  SERVICE_ACCOUNT_ERRORS,
  canServiceAccountSignIn,
  createSeedDatabase,
  isServiceDealer,
  normalizeUsername,
  serviceAccountDraftError,
  servicePointOf,
  serviceSessionAccount,
  technicianDraftError,
  type Dealer,
  type ServiceAccount,
  type ServiceAccountDraft,
} from "@zenweld/data";
import { SERVICE_AUTH_ERRORS } from "../../packages/auth/src/rules";

/* docs/IS-KURALLARI.md › 28. Teknik servis hesapları (KARARLAR K-131) */

const serviceDealer: Pick<Dealer, "badges"> = { badges: ["yetkili-satici", "yetkili-servis"] };
const plainDealer: Pick<Dealer, "badges"> = { badges: ["yetkili-satici"] };

const draft = (patch: Partial<ServiceAccountDraft> = {}): ServiceAccountDraft => ({
  username: "ostim",
  kind: "authorized",
  dealerId: "d1",
  contactName: "Hakan Aydın",
  email: "servis@ornek.com",
  status: "active",
  ...patch,
});
const ok = { usernameTaken: false, dealer: serviceDealer };

describe("kullanıcı adı", () => {
  it("kırpılıp küçük harfe çevrilir", () => {
    expect(normalizeUsername("  Ostim.Servis ")).toBe("ostim.servis");
  });

  it("3–32 karakter; küçük harf, rakam, nokta, tire, alt çizgi; harf ya da rakamla başlar", () => {
    for (const username of ["ost", "ostim-servis", "ege_2", "merkez.servis", "a".repeat(32)]) {
      expect(serviceAccountDraftError(draft({ username }), ok), username).toBeNull();
    }
    for (const username of ["os", "-ostim", "ostim servis", "şahin", "ostim@servis", "a".repeat(33)]) {
      expect(serviceAccountDraftError(draft({ username }), ok), username).toBe(SERVICE_ACCOUNT_ERRORS.username);
    }
  });

  it("başka bir hesapta varsa kaydedilmez", () => {
    expect(serviceAccountDraftError(draft(), { ...ok, usernameTaken: true })).toBe(SERVICE_ACCOUNT_ERRORS.usernameTaken);
  });
});

describe("hesap formu", () => {
  it("kullanıcı adı, yetkili kişi ve e-posta zorunlu; e-posta geçerli olmalı", () => {
    expect(serviceAccountDraftError(draft({ contactName: " " }), ok)).toBe(SERVICE_ACCOUNT_ERRORS.required);
    expect(serviceAccountDraftError(draft({ email: "" }), ok)).toBe(SERVICE_ACCOUNT_ERRORS.required);
    expect(serviceAccountDraftError(draft({ username: "" }), ok)).toBe(SERVICE_ACCOUNT_ERRORS.required);
    expect(serviceAccountDraftError(draft({ email: "servis@ornek" }), ok)).toBe(SERVICE_ACCOUNT_ERRORS.email);
  });

  it("yetkili servis hesabı Bayiler'deki bir yetkili servise bağlanır", () => {
    expect(serviceAccountDraftError(draft({ dealerId: undefined }), ok)).toBe(SERVICE_ACCOUNT_ERRORS.dealerRequired);
    expect(serviceAccountDraftError(draft(), { usernameTaken: false, dealer: plainDealer })).toBe(SERVICE_ACCOUNT_ERRORS.dealerInvalid);
    expect(serviceAccountDraftError(draft(), { usernameTaken: false, dealer: undefined })).toBe(SERVICE_ACCOUNT_ERRORS.dealerInvalid);
  });

  it("merkez servis hesabı bayiye bağlanmaz", () => {
    expect(serviceAccountDraftError(draft({ kind: "center", dealerId: undefined }), { usernameTaken: false })).toBeNull();
  });
});

describe("kim giriş yapabilir", () => {
  it("hesap aktif olmalı; yetkili serviste bayi hâlâ yetkili servis olmalı", () => {
    expect(canServiceAccountSignIn({ status: "active", kind: "center" }, undefined)).toBe(true);
    expect(canServiceAccountSignIn({ status: "suspended", kind: "center" }, undefined)).toBe(false);
    expect(canServiceAccountSignIn({ status: "active", kind: "authorized" }, serviceDealer)).toBe(true);
    expect(canServiceAccountSignIn({ status: "active", kind: "authorized" }, plainDealer)).toBe(false);
    expect(canServiceAccountSignIn({ status: "active", kind: "authorized" }, undefined)).toBe(false);
    expect(canServiceAccountSignIn({ status: "suspended", kind: "authorized" }, serviceDealer)).toBe(false);
    expect(isServiceDealer(serviceDealer)).toBe(true);
  });

  it("giriş hatasında hesap olup olmadığı belli olmaz: tek mesaj", () => {
    expect(SERVICE_AUTH_ERRORS.invalidLogin).toBe("Kullanıcı adı ya da şifre hatalı.");
    expect(SERVICE_AUTH_ERRORS.closed).toBe("Hesabınız kapalı. Lütfen Zenweld ile iletişime geçin.");
  });
});

describe("teknisyenler", () => {
  it("ad zorunlu; aynı serviste aynı ad iki kez olmaz (büyük/küçük harf farkı gözetilmez)", () => {
    expect(technicianDraftError(" ", [])).toBe(SERVICE_ACCOUNT_ERRORS.technicianRequired);
    expect(technicianDraftError("Işık Şahin", [{ name: "IŞIK ŞAHİN" }])).toBe(SERVICE_ACCOUNT_ERRORS.technicianTaken);
    expect(technicianDraftError("Işık Şahin", [{ name: "Okan Demirtaş" }])).toBeNull();
  });

  it("servis noktasına bağlıdır: yetkili serviste bayi, merkez serviste hiçbiri", () => {
    expect(servicePointOf({ kind: "authorized", dealerId: "d1" })).toBe("d1");
    expect(servicePointOf({ kind: "center", dealerId: undefined })).toBeUndefined();
  });
});

describe("giriş yapmış hesabın bilgisi", () => {
  const account: ServiceAccount = {
    id: "sa1",
    username: "ostim",
    passwordHash: "ozet",
    kind: "authorized",
    dealerId: "d1",
    contactName: "Hakan Aydın",
    email: "servis@ornek.com",
    status: "active",
    createdAt: "2026-11-02T09:00:00+03:00",
  };
  const technicians = [
    { id: "t1", dealerId: "d1", name: "Tolga Polat", active: true },
    { id: "t2", dealerId: "d1", name: "Okan Demirtaş", active: true },
    { id: "t3", dealerId: "d1", name: "Eski Usta", active: false },
    { id: "t4", dealerId: "d2", name: "Başka Servis", active: true },
    { id: "t5", name: "Merkez Usta", active: true },
  ];

  it("şifre özeti yok; servisin adı, yeri ve aktif teknisyenleri ada göre", () => {
    const session = serviceSessionAccount(account, { name: "Ostim Kaynak", city: "Ankara", district: "Yenimahalle" }, technicians);
    expect(session).toEqual({
      id: "sa1",
      username: "ostim",
      kind: "authorized",
      dealerId: "d1",
      contactName: "Hakan Aydın",
      email: "servis@ornek.com",
      serviceName: "Ostim Kaynak",
      serviceLocation: "Yenimahalle / Ankara",
      technicians: ["Okan Demirtaş", "Tolga Polat"],
    });
    expect(JSON.stringify(session)).not.toContain("ozet");
  });

  it("merkez servis: adı sabit, yeri yok, kendi teknisyenleri", () => {
    const session = serviceSessionAccount({ ...account, kind: "center", dealerId: undefined }, undefined, technicians);
    expect([session.serviceName, session.serviceLocation, session.technicians]).toEqual([CENTER_SERVICE_NAME, undefined, ["Merkez Usta"]]);
  });
});

describe("örnek veri", () => {
  const db = createSeedDatabase(Date.parse("2026-11-02T09:00:00Z"));

  it("örnek hesaplar kurallara uyar: bir merkez servis, yetkili servisler gerçek yetkili servislere bağlı; askıdaki hesap giremez", () => {
    expect(db.serviceAccounts.filter((a) => a.kind === "center")).toHaveLength(1);
    expect(db.serviceAccounts.filter((a) => a.kind === "authorized").length).toBeGreaterThanOrEqual(2);
    expect(db.serviceAccounts.filter((a) => a.status === "suspended").map((a) => a.username)).toEqual(["kayseri"]);
    for (const account of db.serviceAccounts) {
      const dealer = db.dealers.find((d) => d.id === account.dealerId);
      const usernameTaken = db.serviceAccounts.some((a) => a.id !== account.id && a.username === account.username);
      expect(serviceAccountDraftError(account, { usernameTaken, dealer }), account.username).toBeNull();
      expect(canServiceAccountSignIn(account, dealer), account.username).toBe(account.status === "active");
    }
  });

  it("örnek teknisyenler var olan servis noktalarına bağlı", () => {
    for (const technician of db.serviceTechnicians) {
      if (technician.dealerId) expect(isServiceDealer(db.dealers.find((d) => d.id === technician.dealerId)), technician.name).toBe(true);
    }
    expect(db.serviceTechnicians.some((t) => !t.dealerId)).toBe(true);
    // Isten ayrilmis (pasif) teknisyen ornegi.
    expect(db.serviceTechnicians.filter((t) => !t.active).map((t) => t.name)).toEqual(["Tolga Polat"]);
  });
});
