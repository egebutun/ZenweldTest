import { describe, expect, it } from "vitest";
import {
  DEALER_TAX_NUMBER_INVALID,
  SERIAL_ERRORS,
  applySerialRead,
  createSeedDatabase,
  dealerDraftError,
  dealerOfBuyer,
  isUnmatchedSerial,
  mergeSerial,
  parseSerialCsv,
  parseSerialDate,
  productOfSapCode,
  readSapSerials,
  rematchSerial,
  type MachineSerial,
  type Product,
  type SerialDraft,
  type SerialMatchContext,
} from "@zenweld/data";

/* docs/IS-KURALLARI.md › 29. Makine seri numaraları (KARARLAR K-132) */

type CatalogProduct = Pick<Product, "id" | "sku" | "options">;
const variant = (id: string, sku: string) => ({ id, sku }) as NonNullable<Product["options"]>["variants"][number];
const plain: CatalogProduct = { id: "p-mma", sku: "ZW30100000001" };
/** Sogutma ayri SAP kalemi; torc uzunlugu ayni kalemi paylasir (K-72). */
const withOptions: CatalogProduct = {
  id: "p-mig",
  sku: "ZW30100000027",
  options: {
    optionIds: ["sogutma", "torc"],
    variants: [variant("hava_3m", "ZW30100000027-3M"), variant("hava_5m", "ZW30100000027-5M"), variant("su_3m", "ZW30100000028-3M")],
  } as Product["options"],
};
const singleVariantCode: CatalogProduct = {
  id: "p-tig",
  sku: "ZW30100000040",
  options: { optionIds: ["sogutma"], variants: [variant("hava", "ZW30100000040"), variant("su", "ZW30100000041")] } as Product["options"],
};
const context: SerialMatchContext = {
  products: [plain, withOptions, singleVariantCode],
  dealers: [
    { id: "d1", taxNumber: "3900000015" },
    { id: "d2", taxNumber: "3900000023" },
    { id: "d3", taxNumber: "3900000023" },
    { id: "d4" },
  ],
};
const NOW = "2026-11-30T09:00:00.000Z";
const LATER = "2026-12-01T09:00:00.000Z";
let counter = 0;
const newId = () => `ms-${++counter}`;
const draft = (patch: Partial<SerialDraft> = {}): SerialDraft => ({ serialNumber: "ZW-1", sapItemCode: "ZW30100000001", buyerKind: "dealer", ...patch });

describe("dosyanın okunması", () => {
  it("tarih: 2026-11-30, 30.11.2026 ve 30/11/2026 okunur; boş olabilir; geçersiz tarih okunmaz", () => {
    expect(parseSerialDate("2026-11-30")).toBe("2026-11-30");
    expect(parseSerialDate("30.11.2026")).toBe("2026-11-30");
    expect(parseSerialDate("5/3/2026")).toBe("2026-03-05");
    expect(parseSerialDate("2026-11-30T10:00:00")).toBe("2026-11-30");
    expect(parseSerialDate("")).toBeUndefined();
    expect(parseSerialDate("31.02.2026")).toBeNull();
    expect(parseSerialDate("dün")).toBeNull();
  });

  it("başlık satırı sütunları bulur; ayraç noktalı virgül, virgül ya da sekme; seri, kod ve tür zorunlu", () => {
    const lines = parseSerialCsv("﻿Seri No;Kalem Kodu;Ad;Tarih;Belge No;Alıcı;VKN;Sipariş;Tür\nzw-1;zw 301;Makine;30.11.2026;SF-1;\"Bayi; A.Ş.\";39 0000 0001;sip-2026-00012;Bayi\n\n");
    expect(lines).toEqual([
      { serial: "zw-1", code: "zw 301", name: "Makine", date: "30.11.2026", docNo: "SF-1", buyerName: "Bayi; A.Ş.", buyerTaxNumber: "39 0000 0001", orderCode: "sip-2026-00012", buyerKind: "Bayi" },
    ]);
    expect(parseSerialCsv("seri,kod,tur\nA,B,bayi")).toEqual([expect.objectContaining({ serial: "A", code: "B", buyerKind: "bayi", date: undefined })]);
    expect(parseSerialCsv("tur\tkod\tseri\nbayi\tB\tA")[0]).toMatchObject({ serial: "A", code: "B", buyerKind: "bayi" });
    expect(() => parseSerialCsv("ad;tarih\nx;y")).toThrow(SERIAL_ERRORS.header);
    // Alici turu sutunu olmayan dosya okunmaz.
    expect(() => parseSerialCsv("seri;kod\nA;B")).toThrow(SERIAL_ERRORS.header);
    expect(parseSerialCsv("")).toEqual([]);
  });

  it("satırlar düzeltilir: seri no büyük harf, kod boşluksuz, VKN yalnızca rakam, sipariş no büyük harf", () => {
    expect(readSapSerials(parseSerialCsv("seri;kod;ad;tarih;belge;alici;vkn;siparis;tur\n zw-1 ;zw 301;Makine;30.11.2026;SF-1;Bayi A.Ş.;39 0000 0015;sip-2026-00012;son kullanıcı"))).toEqual([
      {
        serialNumber: "ZW-1",
        sapItemCode: "ZW301",
        itemName: "Makine",
        soldAt: "2026-11-30",
        sapDocNo: "SF-1",
        buyerName: "Bayi A.Ş.",
        buyerTaxNumber: "3900000015",
        orderCode: "SIP-2026-00012",
        buyerKind: "customer",
      },
    ]);
  });

  it("okuma bütün olarak kabul ya da reddedilir", () => {
    expect(() => readSapSerials([])).toThrow(SERIAL_ERRORS.empty);
    expect(() => readSapSerials([{ serial: " ", code: "ZW301", buyerKind: "bayi" }])).toThrow("1. satırda seri numarası boş.");
    expect(() => readSapSerials([{ serial: "ZW-1", code: "", buyerKind: "bayi" }])).toThrow("ZW-1: kalem kodu boş.");
    expect(() => readSapSerials([{ serial: "ZW-1", code: "ZW301", date: "31.02.2026", buyerKind: "bayi" }])).toThrow("ZW-1: tarih okunamadı (31.02.2026).");
    // Bir satiri bozuk olan okumanin hicbir satiri kabul edilmez.
    expect(() => readSapSerials([{ serial: "ZW-1", code: "ZW301", buyerKind: "bayi" }, { serial: "ZW-2", code: "ZW301" }])).toThrow("ZW-2: alıcı türü boş (bayi ya da son kullanıcı).");
  });

  it("alıcının türü SAP kaydında yazar: bayi ya da son kullanıcı; boş ya da tanınmayan tür okunmaz", () => {
    const kindOf = (buyerKind: string) => readSapSerials([{ serial: "ZW-1", code: "ZW301", buyerKind }])[0].buyerKind;
    expect(["bayi", "Bayi", " BAYİ ", "dealer"].map(kindOf)).toEqual(["dealer", "dealer", "dealer", "dealer"]);
    expect(["son kullanıcı", "Son Kullanıcı", "SON KULLANICI", "müşteri", "customer"].map(kindOf)).toEqual(Array(5).fill("customer"));
    expect(() => kindOf("")).toThrow("ZW-1: alıcı türü boş (bayi ya da son kullanıcı).");
    expect(() => kindOf("ihracat")).toThrow("ZW-1: alıcı türü okunamadı (ihracat).");
  });

  it("aynı seri numarası iki satırda gelirse tarihi en yeni olan geçerlidir", () => {
    const rows = readSapSerials([
      { serial: "ZW-1", code: "ZW301", date: "01.10.2026", buyerName: "İlk Alıcı", buyerKind: "bayi" },
      { serial: "zw-1", code: "ZW301", date: "15.11.2026", buyerName: "Son Alıcı", buyerKind: "son kullanıcı" },
      { serial: "ZW-1", code: "ZW301", date: "05.10.2026", buyerName: "Aradaki", buyerKind: "bayi" },
    ]);
    expect(rows.map((r) => [r.serialNumber, r.soldAt, r.buyerName, r.buyerKind])).toEqual([["ZW-1", "2026-11-15", "Son Alıcı", "customer"]]);
  });
});

describe("ürün eşleşmesi (kalem kodu, K-72)", () => {
  it("seçeneksiz üründe ürün kodu; seçenekli üründe seçeneğin SAP kodu", () => {
    expect(productOfSapCode("zw 30100000001", context.products)).toEqual({ productId: "p-mma" });
    // Ayni SAP kalemini paylasan secenekler (torc uzunlugu): secenek belli degil.
    expect(productOfSapCode("ZW30100000027", context.products)).toEqual({ productId: "p-mig", variantId: undefined });
    // Kod tek bir secenegi gosteriyorsa secenek de bulunur.
    expect(productOfSapCode("ZW30100000028", context.products)).toEqual({ productId: "p-mig", variantId: "su_3m" });
    expect(productOfSapCode("ZW30100000041", context.products)).toEqual({ productId: "p-tig", variantId: "su" });
    expect(productOfSapCode("ZW39900000001", context.products)).toBeUndefined();
  });
});

describe("alıcının bayisi", () => {
  it("alıcı bayiyse ve VKN'si tek bir bayideyse o bayi bağlanır; aynı VKN birden çok bayideyse bağlanmaz", () => {
    expect(dealerOfBuyer({ buyerKind: "dealer", buyerTaxNumber: "3900000015" }, context.dealers)).toBe("d1");
    expect(dealerOfBuyer({ buyerKind: "dealer", buyerTaxNumber: "3900000023" }, context.dealers)).toBeUndefined();
    expect(dealerOfBuyer({ buyerKind: "dealer", buyerTaxNumber: "4800000116" }, context.dealers)).toBeUndefined();
    expect(dealerOfBuyer({ buyerKind: "dealer" }, context.dealers)).toBeUndefined();
  });

  it("son kullanıcıya satışta (online ya da fiziki) bayi yoktur; VKN bir bayininkiyle aynı olsa da", () => {
    expect(dealerOfBuyer({ buyerKind: "customer", buyerTaxNumber: "3900000015" }, context.dealers)).toBeUndefined();
    expect(dealerOfBuyer({ buyerKind: "customer" }, context.dealers)).toBeUndefined();
  });

  it("ürünü sitede bulunamayan kayıt eşleşmeyendir", () => {
    expect(isUnmatchedSerial({ productId: "p1" })).toBe(false);
    expect(isUnmatchedSerial({ productId: undefined })).toBe(true);
  });
});

describe("okunan satırın kayda uygulanması", () => {
  const stored = (patch: Partial<MachineSerial> = {}): MachineSerial => ({
    id: "ms-x",
    serialNumber: "ZW-1",
    sapItemCode: "ZW30100000001",
    productId: "p-mma",
    buyerTaxNumber: "3900000015",
    buyerKind: "dealer",
    dealerId: "d1",
    createdAt: NOW,
    ...patch,
  });

  it("yeni seri numarası eklenir; değişen güncellenir; değişmeyen yazılmaz; kayıt silinmez", () => {
    const current = [stored(), stored({ id: "ms-y", serialNumber: "ZW-2" })];
    const result = applySerialRead(
      current,
      [draft({ buyerTaxNumber: "3900000015" }), draft({ serialNumber: "ZW-2", buyerTaxNumber: "3900000015", soldAt: "2026-11-20" }), draft({ serialNumber: "ZW-3", buyerKind: "customer" })],
      context,
      LATER,
      newId,
    );
    expect([result.added, result.updated, result.unchanged]).toEqual([1, 1, 1]);
    expect(result.rows.map((r) => [r.serialNumber, r.soldAt, r.buyerKind, r.createdAt])).toEqual([
      ["ZW-2", "2026-11-20", "dealer", NOW],
      ["ZW-3", undefined, "customer", LATER],
    ]);
  });

  it("alıcının türü okunandır; ürün koddan, bayi VKN'den bulunur; SAP'ta tür değişirse kayıt da değişir", () => {
    // Kod sitede bir urunle eslesmiyor: urun yok ("Eşleşmeyen"); VKN hicbir bayide degil: bayi yok.
    const unmatched = mergeSerial(undefined, draft({ sapItemCode: "ZW399", buyerTaxNumber: "4800000116" }), context, LATER, newId)!;
    expect([unmatched.productId, unmatched.buyerKind, unmatched.dealerId]).toEqual([undefined, "dealer", undefined]);
    const matched = mergeSerial(stored({ productId: undefined, dealerId: undefined }), draft({ buyerTaxNumber: "3900000015" }), context, LATER, newId)!;
    expect([matched.productId, matched.dealerId]).toEqual(["p-mma", "d1"]);
    // SAP'ta alici son kullanici oldu: bayi kalmaz.
    const toCustomer = mergeSerial(stored(), draft({ buyerTaxNumber: "3900000015", buyerKind: "customer" }), context, LATER, newId)!;
    expect([toCustomer.buyerKind, toCustomer.dealerId]).toEqual(["customer", undefined]);
  });

  it("okumada gelmeyen kaydın eşleşmesi yenilenir: siteye sonradan eklenen ürün, Bayiler'e sonradan girilen VKN", () => {
    // Bayinin VKN'si Bayiler'e sonradan girildi: bayi baglanir.
    expect(rematchSerial(stored({ dealerId: undefined }), context)).toMatchObject({ buyerKind: "dealer", dealerId: "d1" });
    // Urun sonradan eklendi.
    expect(rematchSerial(stored({ productId: undefined }), context)).toMatchObject({ productId: "p-mma" });
    // Degisiklik yoksa yazilmaz.
    expect(rematchSerial(stored(), context)).toBeNull();
    // Alicisi son kullanici olan kayit VKN'si bir bayiyle eslesse de bayiye baglanmaz.
    expect(rematchSerial(stored({ buyerKind: "customer", dealerId: undefined }), context)).toBeNull();
  });
});

describe("bayilerde VKN", () => {
  const dealer = { name: "Bayi", city: "Konya", badges: ["yetkili-satici" as const], lat: 37.87, lng: 32.48 };

  it("isteğe bağlı; yazılırsa sağlaması tutan 10 haneli VKN ya da 11 haneli T.C. kimlik no (kod incelemesi 4.1)", () => {
    expect(dealerDraftError({ ...dealer })).toBeNull();
    expect(dealerDraftError({ ...dealer, taxNumber: "3900000015" })).toBeNull();
    // Sahis firmasi: T.C. kimlik no.
    expect(dealerDraftError({ ...dealer, taxNumber: "10000000146" })).toBeNull();
    expect(dealerDraftError({ ...dealer, taxNumber: "39000" })).toBe(DEALER_TAX_NUMBER_INVALID);
    expect(dealerDraftError({ ...dealer, taxNumber: "39000000AB" })).toBe(DEALER_TAX_NUMBER_INVALID);
    // Bir hanesi yanlis: saglama tutmaz.
    expect(dealerDraftError({ ...dealer, taxNumber: "3900000016" })).toBe(DEALER_TAX_NUMBER_INVALID);
    expect(dealerDraftError({ ...dealer, taxNumber: "12345678901" })).toBe(DEALER_TAX_NUMBER_INVALID);
  });
});

describe("örnek veri", () => {
  const db = createSeedDatabase(Date.parse("2026-11-30T09:00:00Z"));

  it("her örnek garanti kaydının ve servis talebinin makinesi seri numarası listesinde; seri numaraları tekil", () => {
    const serials = new Set(db.machineSerials.map((m) => m.serialNumber));
    expect(serials.size).toBe(db.machineSerials.length);
    const machines = new Set([...db.warranties.map((w) => w.serialNumber), ...db.serviceRequests.map((r) => r.serialNumber!)]);
    for (const serial of machines) expect(serials.has(serial), serial).toBe(true);
    // Kayitli makinelere ek olarak satilmis ama kaydi olmayan 10 makine ve sitede olmayan bir urun (11).
    expect(db.machineSerials.length).toBe(machines.size + 11);
  });

  it("örnek kayıtlar kurallarla tutarlı: ürün koddan, bayi VKN'den bulunur; türü belli olmayan kayıt yok", () => {
    const seedContext: SerialMatchContext = { products: db.products, dealers: db.dealers };
    for (const serial of db.machineSerials) {
      const match = productOfSapCode(serial.sapItemCode, db.products);
      expect([match?.productId, match?.variantId], serial.serialNumber).toEqual([serial.productId, serial.variantId]);
      // Eslesme yenilense de ornek kayitlar degismez.
      expect(rematchSerial(serial, seedContext), serial.serialNumber).toBeNull();
      expect(["dealer", "customer"], serial.serialNumber).toContain(serial.buyerKind);
      expect(dealerOfBuyer(serial, db.dealers), serial.serialNumber).toBe(serial.dealerId);
    }
    expect(db.machineSerials.filter(isUnmatchedSerial).map((m) => m.serialNumber)).toEqual(["ZW-2026-900011"]);
    // Fiziki satisla son kullaniciya (site siparisi yok) ve Bayiler'de kayitli olmayan bayiye satis ornegi.
    const bySerial = new Map(db.machineSerials.map((m) => [m.serialNumber, m]));
    const kindOf = (serial: string) => [bySerial.get(serial)?.buyerKind, bySerial.get(serial)?.orderCode, bySerial.get(serial)?.dealerId];
    expect(kindOf("ZW-2026-900009")).toEqual(["customer", undefined, undefined]);
    expect(kindOf("ZW-2026-900010")).toEqual(["dealer", undefined, undefined]);
    expect(db.dealers.every((d) => dealerDraftError(d) === null && d.taxNumber)).toBe(true);
  });
});
