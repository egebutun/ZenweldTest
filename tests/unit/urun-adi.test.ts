import { describe, expect, it } from "vitest";
import { productNameParts } from "@zenweld/data";

/* Urun adi "model + tur"dur (KARARLAR K-71); urun sayfasi ve kartta model buyuk, tur altinda kucuk yazar (ad ayni kalir). */
describe("Ürün adı: model ve tür", () => {
  it("türün ilk kelimesinden ayrılır", () => {
    expect(productNameParts("Evomig 405 P MIG Gazaltı Kaynak Makinesi")).toEqual({ model: "Evomig 405 P", type: "MIG Gazaltı Kaynak Makinesi" });
    expect(productNameParts("Ultimate 205 AC/DC TIG Argon Kaynak Makinesi")).toEqual({ model: "Ultimate 205 AC/DC", type: "TIG Argon Kaynak Makinesi" });
    expect(productNameParts("ForceMIG 200 Çok Fonksiyonlu Kaynak Makinesi")).toEqual({ model: "ForceMIG 200", type: "Çok Fonksiyonlu Kaynak Makinesi" });
    expect(productNameParts("Multicut 105 CNC Plazma Kesim Makinesi")).toEqual({ model: "Multicut 105 CNC", type: "Plazma Kesim Makinesi" });
    expect(productNameParts("Jasic 300 W Portatif Puls Lazer Temizleme Makinesi")).toEqual({ model: "Jasic 300 W", type: "Portatif Puls Lazer Temizleme Makinesi" });
    expect(productNameParts("Y300 QCW Lazer Kaynak Makinesi")).toEqual({ model: "Y300 QCW", type: "Lazer Kaynak Makinesi" });
  });

  it("tür bulunmazsa adın tamamı modeldir", () => {
    expect(productNameParts("Kaynak Maskesi")).toEqual({ model: "Kaynak Maskesi", type: "" });
    expect(productNameParts("MIG Torcu 3 m")).toEqual({ model: "MIG Torcu 3 m", type: "" });
  });
});
