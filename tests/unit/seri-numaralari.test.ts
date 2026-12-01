import { describe, expect, it } from "vitest";
import {
  DEALER_TAX_NUMBER_INVALID,
  SERIAL_ERRORS,
  applySerialRead,
  classifyBuyer,
  createSeedDatabase,
  dealerDraftError,
  isUnmatchedSerial,
  mergeSerial,
  parseSerialCsv,
  parseSerialDate,
  productOfSapCode,
  readSapSerials,
  rematchSerial,
  serialDealerLock,
  serialFormError,
  serialFromForm,
  serialProductLock,
  type MachineSerial,
  type Product,
  type SerialDraft,
  type SerialForm,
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
    { id: "d1", taxNumber: "3900000001" },
    { id: "d2", taxNumber: "3900000002" },
    { id: "d3", taxNumber: "3900000002" },
    { id: "d4" },
  ],
  orderCodes: new Set(["SIP-2026-00012"]),
};
const NOW = "2026-11-30T09:00:00.000Z";
const LATER = "2026-12-01T09:00:00.000Z";
let counter = 0;
const newId = () => `ms-${++counter}`;
const draft = (patch: Partial<SerialDraft> = {}): SerialDraft => ({ serialNumber: "ZW-1", sapItemCode: "ZW30100000001", ...patch });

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

  it("başlık satırı sütunları bulur; ayraç noktalı virgül, virgül ya da sekme; yalnızca seri ve kod zorunlu", () => {
    const lines = parseSerialCsv("﻿Seri No;Kalem Kodu;Ad;Tarih;Belge No;Alıcı;VKN;Sipariş;Tür\nzw-1;zw 301;Makine;30.11.2026;SF-1;\"Bayi; A.Ş.\";39 0000 0001;sip-2026-00012;Bayi\n\n");
    expect(lines).toEqual([
      { serial: "zw-1", code: "zw 301", name: "Makine", date: "30.11.2026", docNo: "SF-1", buyerName: "Bayi; A.Ş.", buyerTaxNumber: "39 0000 0001", orderCode: "sip-2026-00012", buyerKind: "Bayi" },
    ]);
    expect(parseSerialCsv("seri,kod\nA,B")).toEqual([expect.objectContaining({ serial: "A", code: "B", date: undefined })]);
    expect(parseSerialCsv("kod\tseri\nB\tA")[0]).toMatchObject({ serial: "A", code: "B" });
    expect(() => parseSerialCsv("ad;tarih\nx;y")).toThrow(SERIAL_ERRORS.header);
    expect(parseSerialCsv("")).toEqual([]);
  });

  it("satırlar düzeltilir: seri no büyük harf, kod boşluksuz, VKN yalnızca rakam, sipariş no büyük harf", () => {
    expect(readSapSerials(parseSerialCsv("seri;kod;ad;tarih;belge;alici;vkn;siparis;tur\n zw-1 ;zw 301;Makine;30.11.2026;SF-1;Bayi A.Ş.;39 0000 0001;sip-2026-00012;son kullanıcı"))).toEqual([
      {
        serialNumber: "ZW-1",
        sapItemCode: "ZW301",
        itemName: "Makine",
        soldAt: "2026-11-30",
        sapDocNo: "SF-1",
        buyerName: "Bayi A.Ş.",
        buyerTaxNumber: "3900000001",
        orderCode: "SIP-2026-00012",
        buyerKind: "customer",
      },
    ]);
  });

  it("okuma bütün olarak kabul ya da reddedilir", () => {
    expect(() => readSapSerials([])).toThrow(SERIAL_ERRORS.empty);
    expect(() => readSapSerials([{ serial: " ", code: "ZW301" }])).toThrow("1. satırda seri numarası boş.");
    expect(() => readSapSerials([{ serial: "ZW-1", code: "" }])).toThrow("ZW-1: kalem kodu boş.");
    expect(() => readSapSerials([{ serial: "ZW-1", code: "ZW301", date: "31.02.2026" }])).toThrow("ZW-1: tarih okunamadı (31.02.2026).");
  });

  it("aynı seri numarası iki satırda gelirse tarihi en yeni olan geçerlidir", () => {
    const rows = readSapSerials([
      { serial: "ZW-1", code: "ZW301", date: "01.10.2026", buyerName: "İlk Alıcı" },
      { serial: "zw-1", code: "ZW301", date: "15.11.2026", buyerName: "Son Alıcı" },
      { serial: "ZW-1", code: "ZW301", date: "05.10.2026", buyerName: "Aradaki" },
    ]);
    expect(rows.map((r) => [r.serialNumber, r.soldAt, r.buyerName])).toEqual([["ZW-1", "2026-11-15", "Son Alıcı"]]);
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

describe("alıcının türü", () => {
  it("VKN bir bayinin VKN'siyse bayi; aynı VKN tek bir bayideyse o bayi bağlanır", () => {
    expect(classifyBuyer({ buyerTaxNumber: "3900000001" }, context)).toEqual({ buyerKind: "dealer", dealerId: "d1" });
    expect(classifyBuyer({ buyerTaxNumber: "3900000002" }, context)).toEqual({ buyerKind: "dealer", dealerId: undefined });
  });

  it("site sipariş numarası sitede varsa son kullanıcı; hiçbiri değilse belirsiz", () => {
    expect(classifyBuyer({ buyerTaxNumber: "4800000011", orderCode: "SIP-2026-00012" }, context)).toEqual({ buyerKind: "customer" });
    expect(classifyBuyer({ buyerTaxNumber: "4800000011", orderCode: "SIP-2026-99999" }, context)).toEqual({ buyerKind: "unknown" });
    expect(classifyBuyer({}, context)).toEqual({ buyerKind: "unknown" });
  });

  it("kaynak türü verdiyse o geçerlidir", () => {
    expect(classifyBuyer({ buyerTaxNumber: "3900000001", buyerKind: "customer" }, context)).toEqual({ buyerKind: "customer" });
    expect(classifyBuyer({ buyerTaxNumber: "4800000011", buyerKind: "dealer" }, context)).toEqual({ buyerKind: "dealer", dealerId: undefined });
  });

  it("ürünü ya da alıcısı belli olmayan kayıt eşleşmeyendir", () => {
    expect(isUnmatchedSerial({ productId: "p1", buyerKind: "dealer" })).toBe(false);
    expect(isUnmatchedSerial({ productId: undefined, buyerKind: "dealer" })).toBe(true);
    expect(isUnmatchedSerial({ productId: "p1", buyerKind: "unknown" })).toBe(true);
  });
});

describe("okunan satırın kayda uygulanması", () => {
  const stored = (patch: Partial<MachineSerial> = {}): MachineSerial => ({
    id: "ms-x",
    serialNumber: "ZW-1",
    sapItemCode: "ZW30100000001",
    productId: "p-mma",
    buyerTaxNumber: "3900000001",
    buyerKind: "dealer",
    dealerId: "d1",
    source: "sap",
    createdAt: NOW,
    ...patch,
  });

  it("yeni seri numarası eklenir; değişen güncellenir; değişmeyen yazılmaz; kayıt silinmez", () => {
    const current = [stored(), stored({ id: "ms-y", serialNumber: "ZW-2" })];
    const result = applySerialRead(
      current,
      [draft({ buyerTaxNumber: "3900000001" }), draft({ serialNumber: "ZW-2", buyerTaxNumber: "3900000001", soldAt: "2026-11-20" }), draft({ serialNumber: "ZW-3" })],
      context,
      LATER,
      newId,
    );
    expect([result.added, result.updated, result.unchanged]).toEqual([1, 1, 1]);
    expect(result.rows.map((r) => [r.serialNumber, r.soldAt, r.buyerKind, r.createdAt, r.updatedAt])).toEqual([
      ["ZW-2", "2026-11-20", "dealer", NOW, LATER],
      ["ZW-3", undefined, "unknown", LATER, LATER],
    ]);
  });

  it("yöneticinin elle belirlediği alıcı türü ve kodu eşleşmeyen kayıtta elle seçilen ürün korunur", () => {
    const manual = stored({ sapItemCode: "ZW399", productId: "p-mig", buyerKind: "customer", dealerId: undefined, buyerKindManual: true });
    const merged = mergeSerial(manual, draft({ sapItemCode: "ZW399", buyerTaxNumber: "3900000001", soldAt: "2026-11-21" }), context, LATER, newId)!;
    expect([merged.productId, merged.buyerKind, merged.dealerId, merged.buyerKindManual, merged.soldAt]).toEqual(["p-mig", "customer", undefined, true, "2026-11-21"]);
    // Kod sitede bir urunle eslesiyorsa o gecerlidir.
    expect(mergeSerial(manual, draft({ buyerTaxNumber: "3900000001" }), context, LATER, newId)!.productId).toBe("p-mma");
  });

  it("okunan kayıt SAP kaydıdır: panelden elle eklenmiş seri numarası SAP'tan da gelince SAP kaydı olur", () => {
    expect(mergeSerial(undefined, draft(), context, LATER, newId)!.source).toBe("sap");
    const manual = stored({ source: "panel" });
    const merged = mergeSerial(manual, draft({ buyerTaxNumber: "3900000001" }), context, LATER, newId)!;
    expect([merged.id, merged.source, merged.createdAt]).toEqual(["ms-x", "sap", NOW]);
  });

  it("eşleşmeleri yenile: eksik eşleşme tamamlanır, var olan bozulmaz", () => {
    // Bayinin VKN'si sonradan girildi: belirsiz alici bayi olur.
    expect(rematchSerial(stored({ buyerKind: "unknown", dealerId: undefined }), context, LATER)).toMatchObject({ buyerKind: "dealer", dealerId: "d1", updatedAt: LATER });
    // Urun sonradan eklendi.
    expect(rematchSerial(stored({ productId: undefined }), context, LATER)).toMatchObject({ productId: "p-mma" });
    // Eslesmis kayit ve elle belirlenen tur degismez.
    expect(rematchSerial(stored(), context, LATER)).toBeNull();
    expect(rematchSerial(stored({ buyerKind: "unknown", dealerId: undefined, buyerKindManual: true }), context, LATER)).toBeNull();
    // Turu son kullanici olan kayit VKN'si bir bayiyle eslesse de degismez.
    expect(rematchSerial(stored({ buyerKind: "customer", dealerId: undefined }), context, LATER)).toBeNull();
  });
});

describe("panel formu", () => {
  const form = (patch: Partial<SerialForm> = {}): SerialForm => ({ serialNumber: " zw-9 ", productId: "p-mma", buyerKind: "customer", ...patch });
  const ok = { serialTaken: false, productExists: true, dealerExists: true };

  it("seri numarası ve ürün zorunlu; numara tekil; tarih ve VKN geçerli olmalı", () => {
    expect(serialFormError(form(), ok)).toBeNull();
    expect(serialFormError(form({ serialNumber: " " }), ok)).toBe(SERIAL_ERRORS.serialRequired);
    expect(serialFormError(form(), { ...ok, serialTaken: true })).toBe(SERIAL_ERRORS.serialTaken);
    expect(serialFormError(form({ productId: undefined }), ok)).toBe(SERIAL_ERRORS.productRequired);
    expect(serialFormError(form(), { ...ok, productExists: false })).toBe(SERIAL_ERRORS.productRequired);
    expect(serialFormError(form({ soldAt: "2026-02-31" }), ok)).toBe(SERIAL_ERRORS.date);
    expect(serialFormError(form({ buyerTaxNumber: "12345" }), ok)).toBe(SERIAL_ERRORS.taxNumber);
    expect(serialFormError(form({ buyerTaxNumber: "390 000 0001" }), ok)).toBeNull();
    expect(serialFormError(form({ buyerKind: "dealer", dealerId: "yok" }), { ...ok, dealerExists: false })).toBe(SERIAL_ERRORS.dealerRequired);
    // Bayisi Bayiler'de kayitli olmayan bayi satisi olabilir.
    expect(serialFormError(form({ buyerKind: "dealer", dealerId: undefined }), ok)).toBeNull();
  });

  it("elle eklenen kayıt: ürünün SAP kodu, düzeltilmiş alanlar; alıcı türü elle belirlenmiş sayılır", () => {
    const record = serialFromForm(form({ buyerKind: "dealer", dealerId: "d1", buyerTaxNumber: "39 0000 0001", orderCode: " sip-1 " }), plain, undefined, NOW, () => "ms-yeni");
    expect(record).toMatchObject({
      id: "ms-yeni",
      serialNumber: "ZW-9",
      sapItemCode: "ZW30100000001",
      productId: "p-mma",
      buyerTaxNumber: "3900000001",
      buyerKind: "dealer",
      buyerKindManual: true,
      dealerId: "d1",
      orderCode: "SIP-1",
      source: "panel",
    });
    // Son kullaniciya satista bayi baglanmaz.
    expect(serialFromForm(form({ dealerId: "d1" }), plain, undefined, NOW, newId).dealerId).toBeUndefined();
  });

  it("SAP'tan gelen kayıtta ürün eşlenince SAP kalem kodu değişmez", () => {
    const fromSap: MachineSerial = { id: "ms-s", serialNumber: "ZW-9", sapItemCode: "ZW399", buyerKind: "unknown", source: "sap", createdAt: NOW };
    const record = serialFromForm(form({ buyerKind: "dealer" }), plain, fromSap, LATER, newId);
    expect([record.sapItemCode, record.productId, record.source, record.id]).toEqual(["ZW399", "p-mma", "sap", "ms-s"]);
  });

  it("SAP kaydında kod sitede bir ürünle eşleşiyorsa ürün koddan gelir, panelde değiştirilemez", () => {
    const sap = (code: string): MachineSerial => ({ id: "ms-s", serialNumber: "ZW-9", sapItemCode: code, buyerKind: "unknown", source: "sap", createdAt: NOW });
    expect(serialProductLock(sap("ZW30100000001"), [plain])).toBe("p-mma");
    // Kod eslesmiyorsa, kayit panelden eklendiyse ya da yeni kayitta urunu yonetici secer.
    expect(serialProductLock(sap("ZW399"), [plain])).toBeUndefined();
    expect(serialProductLock({ ...sap("ZW30100000001"), source: "panel" }, [plain])).toBeUndefined();
    expect(serialProductLock(undefined, [plain])).toBeUndefined();
  });

  it("SAP kaydında alıcının VKN'si tek bir bayideyse bayi VKN'den gelir, panelde değiştirilemez", () => {
    const sap = (buyerTaxNumber?: string): MachineSerial => ({ id: "ms-s", serialNumber: "ZW-9", sapItemCode: "ZW399", buyerTaxNumber, buyerKind: "dealer", source: "sap", createdAt: NOW });
    const dealers = [{ id: "d1", taxNumber: "3900000001" }, { id: "d2", taxNumber: "3900000002" }, { id: "d3", taxNumber: "3900000002" }, { id: "d4" }];
    expect(serialDealerLock(sap("3900000001"), dealers)).toBe("d1");
    // VKN birden cok bayide (subeler), hicbir bayide degil ya da bos: bayiyi yonetici secer.
    expect(serialDealerLock(sap("3900000002"), dealers)).toBeUndefined();
    expect(serialDealerLock(sap("4800000011"), dealers)).toBeUndefined();
    expect(serialDealerLock(sap(), dealers)).toBeUndefined();
    // Panelden eklenen kayitta ve yeni kayitta kilit yoktur.
    expect(serialDealerLock({ ...sap("3900000001"), source: "panel" }, dealers)).toBeUndefined();
    expect(serialDealerLock(undefined, dealers)).toBeUndefined();
  });
});

describe("bayilerde VKN", () => {
  const dealer = { name: "Bayi", city: "Konya", badges: ["yetkili-satici" as const] };

  it("isteğe bağlı; yazılırsa 10 ya da 11 hane olmalı", () => {
    expect(dealerDraftError({ ...dealer })).toBeNull();
    expect(dealerDraftError({ ...dealer, taxNumber: "3900000001" })).toBeNull();
    expect(dealerDraftError({ ...dealer, taxNumber: "12345678901" })).toBeNull();
    expect(dealerDraftError({ ...dealer, taxNumber: "39000" })).toBe(DEALER_TAX_NUMBER_INVALID);
    expect(dealerDraftError({ ...dealer, taxNumber: "39000000AB" })).toBe(DEALER_TAX_NUMBER_INVALID);
  });
});

describe("örnek veri", () => {
  const db = createSeedDatabase(Date.parse("2026-11-30T09:00:00Z"));

  it("her örnek garanti kaydının makinesi seri numarası listesinde; seri numaraları tekil", () => {
    const serials = new Set(db.machineSerials.map((m) => m.serialNumber));
    expect(serials.size).toBe(db.machineSerials.length);
    for (const warranty of db.warranties) expect(serials.has(warranty.serialNumber), warranty.serialNumber).toBe(true);
    expect(db.machineSerials.length).toBe(db.warranties.length + 11);
  });

  it("örnek kayıtlar kurallarla tutarlı: ürün koddan bulunur; bayi VKN'den; eşleşmeyenler var", () => {
    const seedContext: SerialMatchContext = { products: db.products, dealers: db.dealers, orderCodes: new Set() };
    for (const serial of db.machineSerials) {
      const match = productOfSapCode(serial.sapItemCode, db.products);
      expect([match?.productId, match?.variantId], serial.serialNumber).toEqual([serial.productId, serial.variantId]);
      // "Eşleşmeleri yenile" ornek kayitlarda degisiklik bulmaz.
      expect(rematchSerial(serial, seedContext, "2026-12-01T00:00:00.000Z"), serial.serialNumber).toBeNull();
      if (serial.buyerKind === "dealer") {
        const draft = { buyerTaxNumber: serial.buyerTaxNumber, orderCode: serial.orderCode };
        expect(classifyBuyer(draft, seedContext), serial.serialNumber).toEqual({ buyerKind: "dealer", dealerId: serial.dealerId });
      }
    }
    expect(db.machineSerials.filter(isUnmatchedSerial).map((m) => m.serialNumber).sort()).toEqual(["ZW-2026-900009", "ZW-2026-900010", "ZW-2026-900011"]);
    expect(db.dealers.every((d) => dealerDraftError(d) === null && d.taxNumber)).toBe(true);
  });
});
