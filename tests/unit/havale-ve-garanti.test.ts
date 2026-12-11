import { describe, expect, it } from "vitest";
import { createSeedDatabase, DEFAULT_WARRANTY_MONTHS, forceBonusEligible, forceDealerTaxNumbers, isOpenTransfer, isValidDateKey, MAX_OPEN_TRANSFERS, toggledWarrantyExpiry, transferLimitReached, turkeyDateKey, warrantyTerms, type Order } from "@zenweld/data";
import { isTransferExpired, registerWarranty, warrantiesForEmail } from "@zenweld/store";

/* docs/IS-KURALLARI.md › 6. Havale / EFT */
describe("Havale / EFT ödeme süresi", () => {
  // Pazartesi 16.03.2026 15:00'te verilen siparis, sure 3 gun: son odeme Persembe
  // (saatler Turkiye saati).
  const order = (overrides: Partial<Order> = {}) =>
    ({
      status: "awaiting_payment",
      payment: { method: "transfer", dueAt: new Date("2026-03-19T15:00:00+03:00").toISOString() },
      ...overrides,
    }) as Order;

  it("süre son ödeme gününün sonunda dolar (Perşembe 23:59'a kadar onaylanabilir)", () => {
    expect(isTransferExpired(order(), new Date("2026-03-19T15:01:00+03:00"))).toBe(false);
    expect(isTransferExpired(order(), new Date("2026-03-19T23:59:59+03:00"))).toBe(false);
    expect(isTransferExpired(order(), new Date("2026-03-20T00:00:01+03:00"))).toBe(true);
  });

  it("gün sonunun son anında (23:59:59,999) hâlâ onaylanabilir; bir an sonra süre dolmuştur", () => {
    expect(isTransferExpired(order(), new Date("2026-03-19T23:59:59.999+03:00"))).toBe(false);
    expect(isTransferExpired(order(), new Date("2026-03-20T00:00:00.000+03:00"))).toBe(true);
  });

  it("gün sonu Türkiye saatine göredir (sunucu UTC'de çalışır)", () => {
    expect(isTransferExpired(order(), new Date("2026-03-19T20:59:59Z"))).toBe(false);
    expect(isTransferExpired(order(), new Date("2026-03-19T21:00:01Z"))).toBe(true);
  });

  it("yalnızca ödeme bekleyen sipariş için geçerlidir", () => {
    const late = new Date(2026, 3, 1);
    expect(isTransferExpired(order({ status: "preparing" }), late)).toBe(false);
    expect(isTransferExpired(order({ status: "cancelled" }), late)).toBe(false);
  });

  it("üyenin ödemesi beklenen en çok 2 havale siparişi olur (K-179); ödenen, iptal edilen, süresi dolan ve kartla sipariş sayılmaz", () => {
    const now = new Date("2026-03-18T12:00:00+03:00");
    const open = order();
    expect(MAX_OPEN_TRANSFERS).toBe(2);
    expect(isOpenTransfer(open, now)).toBe(true);
    expect(transferLimitReached([], now)).toBe(false);
    expect(transferLimitReached([open], now)).toBe(false);
    expect(transferLimitReached([open, open], now)).toBe(true);
    const notCounted = [
      order({ status: "preparing" }),
      order({ status: "cancelled" }),
      order({ payment: { method: "transfer", dueAt: new Date("2026-03-16T15:00:00+03:00").toISOString() } }),
      order({ payment: { method: "card" } }),
    ];
    for (const other of notCounted) expect(isOpenTransfer(other, now)).toBe(false);
    expect(transferLimitReached([open, ...notCounted], now)).toBe(false);
    // Son odeme gunu bitince (Persembe 23:59'dan sonra) yeni havale siparisi verilebilir.
    expect(transferLimitReached([open, open], new Date("2026-03-20T00:00:01+03:00"))).toBe(false);
  });
});

/* docs/IS-KURALLARI.md › 10. Garanti */
describe("Garanti bitiş tarihi", () => {
  // Kayit gunu Turkiye saatine gore; fatura 30 gun icinde (garanti kayit gununden baslar).
  const expiry = (registeredAt: string, months: number, forceBonus: boolean) =>
    warrantyTerms({ registeredDay: turkeyDateKey(new Date(registeredAt)), months, forceBonus }).expiresAt;
  const registered = "2026-03-15T10:00:00+03:00";

  it("örnek: 15.03.2026'da kayıt, garanti 24 ay, Force +1 yıl → 15.03.2029", () => {
    expect(expiry(registered, 24, true)).toBe("2029-03-15");
  });

  it("bitiş = kayıt tarihi + ürünün garanti süresi; varsayılan süre 24 ay (K-139)", () => {
    expect(DEFAULT_WARRANTY_MONTHS).toBe(24);
    expect(expiry(registered, 12, false)).toBe("2027-03-15");
    expect(expiry(registered, 24, false)).toBe("2028-03-15");
  });

  it("örnek verideki bütün ürünlerin garantisi 24 ay; örnek garanti kayıtları buna göre (uzatmalıda 36 ay)", () => {
    const seed = createSeedDatabase(Date.parse("2026-11-30T09:00:00Z"));
    expect(new Set(seed.products.map((p) => p.warrantyMonths))).toEqual(new Set([24]));
    for (const w of seed.warranties) {
      const label = `${w.ownerName} (${w.serialNumber})`;
      if (!w.proof) {
        // Eski kayit (dayanaksiz): garanti kayit gununden baslar.
        const months = seed.products.find((p) => p.id === w.productId)?.warrantyMonths ?? DEFAULT_WARRANTY_MONTHS;
        expect(w.expiresAt, label).toBe(expiry(w.registeredAt, months, w.extended));
        continue;
      }
      // Faturali ya da SAP'li kayit: sitedeki kayit kuraliyla (30 gunden gec kayitta fatura tarihinden).
      const terms = warrantyTerms({ registeredDay: turkeyDateKey(new Date(w.registeredAt)), purchaseDate: w.purchaseDate, months: DEFAULT_WARRANTY_MONTHS, forceBonus: w.extended });
      expect([w.startsAt, w.expiresAt, w.extended], label).toEqual([terms.startsAt, terms.expiresAt, terms.extended]);
    }
    // Her dayanak ve Fatura Kontrol durumundan bir ornek; biri 30 gunden gec kaydedilmis.
    expect(new Set(seed.warranties.map((w) => `${w.proof ?? "eski"}:${w.check ?? "-"}`))).toEqual(
      new Set(["eski:-", "invoice:approved", "invoice:pending", "invoice:rejected", "invoice:invoice-requested", "sap:approved"]),
    );
    expect(seed.warranties.some((w) => w.purchaseDate && w.startsAt === w.purchaseDate && w.startsAt !== turkeyDateKey(new Date(w.registeredAt)))).toBe(true);
    // Demo bireysel uyenin kaydi (Ultimate, Force serisi degil): 20.04.2026 + 24 ay.
    expect(seed.warranties.find((w) => w.id === "w1")).toMatchObject({ ownerName: "Ahmet Yılmaz", extended: false, expiresAt: "2028-04-20" });
    // Hobi uyenin ForceArc 200'u Force bayisinin faturasiyla, 30 gun icinde kayit: 05.12.2025 + 24 + 12 ay (K-166).
    expect(seed.warranties.find((w) => w.id === "w2")).toMatchObject({ extended: true, sellerTaxNumber: "3900000031", proof: "invoice", check: "approved", expiresAt: "2028-12-05" });
  });

  it("örnek veride +1 yıl yalnızca Force serisinde; Force bayisinin faturasıyla ya da Zenweld'in doğrudan (site dahil) satışıyla (K-166)", () => {
    const seed = createSeedDatabase(Date.parse("2026-11-30T09:00:00Z"));
    const forceTaxNumbers = forceDealerTaxNumbers(seed.dealers);
    const extended = seed.warranties.filter((w) => w.extended);
    // Iki yol da ornekte var: Force bayisinin faturasi (w2) ve sitedeki siparis (w7).
    expect(extended.map((w) => w.proof ?? "eski").sort()).toEqual(["invoice", "invoice", "sap"]);
    for (const w of extended) {
      const product = seed.products.find((p) => p.id === w.productId);
      expect(forceBonusEligible({ product, sellerTaxNumber: w.sellerTaxNumber, directSale: w.proof === "sap", forceTaxNumbers }), w.serialNumber).toBe(true);
    }
  });

  it("bitiş Türkiye saatine göre hesaplanır (gece yarısından sonraki kayıtta gün kaymaz)", () => {
    // 15.03 00:30 Türkiye = 14.03 21:30 UTC (sunucu UTC'de çalışır).
    expect(expiry(new Date("2026-03-15T00:30:00+03:00").toISOString(), 12, false)).toBe("2027-03-15");
  });

  it("panelde +12 ay eklenir ve kaldırılınca 12 ay çıkarılır", () => {
    expect(toggledWarrantyExpiry("2029-03-15", true)).toBe("2030-03-15");
    expect(toggledWarrantyExpiry("2030-03-15", false)).toBe("2029-03-15");
  });

  it("29 Şubat + 12 ay → 28 Şubat (ayın son günü); geri alınca 28 Şubat'tan çıkar (K-40, K-192)", () => {
    expect(toggledWarrantyExpiry("2028-02-29", true)).toBe("2029-02-28");
    expect(toggledWarrantyExpiry("2029-02-28", false)).toBe("2028-02-28");
    // Artık yıla giderken 28 Şubat 29'a çekilmez; 1 Mart 1 Mart kalır.
    expect(toggledWarrantyExpiry("2027-02-28", true)).toBe("2028-02-28");
    expect(toggledWarrantyExpiry("2029-03-01", false)).toBe("2028-03-01");
  });

  it("bitiş ayında başlangıç günü yoksa ayın son günü alınır (K-192)", () => {
    // 29.02.2028 kayıt: 24 ay → 28.02.2030 (eskiden 01.03.2030); Force +1 yılla 28.02.2031.
    expect(expiry("2028-02-29T10:00:00+03:00", 24, false)).toBe("2030-02-28");
    expect(expiry("2028-02-29T10:00:00+03:00", 24, true)).toBe("2031-02-28");
    // Garantisi 6 ay olan ürün: 31.08.2026 → 28.02.2027; 31.03.2026 → 30.09.2026; 15.05.2026 → 15.11.2026.
    expect(expiry("2026-08-31T10:00:00+03:00", 6, false)).toBe("2027-02-28");
    expect(expiry("2026-03-31T10:00:00+03:00", 6, false)).toBe("2026-09-30");
    expect(expiry("2026-05-15T10:00:00+03:00", 6, false)).toBe("2026-11-15");
    // Gün Türkiye saatine göre: 31.08 00:30 Türkiye = 30.08 21:30 UTC; yine 31.08'den sayılır.
    expect(expiry(new Date("2026-08-31T00:30:00+03:00").toISOString(), 6, false)).toBe("2027-02-28");
  });

  it("panelde elle girilen bitiş tarihi geçerli bir gün olmalı", () => {
    expect(isValidDateKey("2028-02-29")).toBe(true);
    expect(isValidDateKey("2027-02-29")).toBe(false);
    expect(isValidDateKey("2028-13-01")).toBe(false);
    expect(isValidDateKey("1.3.2028")).toBe(false);
  });
});

describe("Garanti kaydı (demo deposu)", () => {
  const form = {
    serialNumber: "  zw-test-0001 ",
    categorySlug: "mig-gazalti-kaynak-makineleri",
    productId: "p-ultimate-250-mtc",
    ownerName: "Test",
    email: "Ali.Veli@Ornek.COM ",
    phone: "0555",
    city: "Konya",
    postalCode: "42000",
    address: "Adres",
    invoiceNo: "A-1",
    invoiceDate: turkeyDateKey(new Date()),
    sellerTaxNumber: "1234567890",
    extended: false,
  };
  const file = { url: "data:application/pdf;base64,JVBERi0xLjQKJSVFT0YK", name: "fatura.pdf", size: 15 };

  it("seri numarası büyük harfe çevrilir ve boşlukları silinir; e-posta küçük harfle saklanır; fatura kayıtta durur", () => {
    const saved = registerWarranty(form, file);
    expect(typeof saved).toBe("object");
    if (!saved || typeof saved !== "object") return;
    expect([saved.serialNumber, saved.email, saved.check, saved.proof, saved.invoiceFile?.name]).toEqual([
      "ZW-TEST-0001",
      "ali.veli@ornek.com",
      "pending",
      "invoice",
      "fatura.pdf",
    ]);
  });

  it("aynı seri numarası ikinci kez kaydedilemez; faturasız kayıt alınmaz", () => {
    expect(registerWarranty({ ...form, serialNumber: "ZW-TEST-0001" }, file)).toBe("duplicate");
    expect(registerWarranty({ ...form, serialNumber: "ZW-TEST-0002" })).toBe("invoiceFileRequired");
  });

  it("Garantilerim kayıtlara e-postayla eşleşir (büyük/küçük harf farkı gözetilmez)", () => {
    expect(warrantiesForEmail("ALI.VELI@ornek.com").map((w) => w.serialNumber)).toContain("ZW-TEST-0001");
  });
});
