import { describe, expect, it } from "vitest";
import { csvRows, parseCsv, parseSerialCsv, simplifyCell } from "@zenweld/data";

/**
 * CSV OKUYUCU (kod incelemesi 0.5): bayi stok dosyasi, SAP seri numarasi ve
 * depo stogu deneme dosyalari ayni okuyucuyla okunur.
 */
describe("CSV okuyucu", () => {
  it("ayırıcı ilk satırda en çok geçen: noktalı virgül, virgül ya da sekme", () => {
    expect(parseCsv("a;b;c\n1;2;3")).toEqual([["a", "b", "c"], ["1", "2", "3"]]);
    expect(parseCsv("a,b,c\n1,2,3")).toEqual([["a", "b", "c"], ["1", "2", "3"]]);
    expect(parseCsv("a\tb\n1\t2")).toEqual([["a", "b"], ["1", "2"]]);
    // Basliktaki adda virgul var ama ayirac noktali virgul.
    expect(parseCsv("kod;ad, açıklama;miktar")[0]).toEqual(["kod", "ad, açıklama", "miktar"]);
  });

  it("tırnaklı hücrede ayırıcı, satır sonu ve çift tırnak hücreye ait; BOM atılır", () => {
    expect(parseCsv('﻿kod;ad\nA1;"Torç; 3 m"\nA2;"iki\nsatır"\nA3;"5"" ekran"')).toEqual([
      ["kod", "ad"],
      ["A1", "Torç; 3 m"],
      ["A2", "iki\nsatır"],
      ["A3", '5" ekran'],
    ]);
  });

  it("csvRows hücreleri kırpar, boş satırları atar; Windows satır sonu", () => {
    expect(csvRows(" kod ; ad \r\n\r\n A1 ; Makine \r\n;\r\n")).toEqual([["kod", "ad"], ["A1", "Makine"]]);
  });

  it("SAP seri numarası deneme dosyası da aynı okuyucuyla: tırnaklı alıcı adında ayırıcı", () => {
    const rows = parseSerialCsv('seri;kod;tur;alici\nZW-1;ZW30100000001;bayi;"Ege; Kaynak"\n');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ serial: "ZW-1", code: "ZW30100000001", buyerName: "Ege; Kaynak" });
    // Ayiractan sonra bosluk birakilmis dosya da (elle yazilan deneme dosyasi).
    expect(parseSerialCsv('seri; kod; tur; alici\nZW-2; ZW3; bayi; "Ege; Kaynak"\n')[0]).toMatchObject({ serial: "ZW-2", buyerName: "Ege; Kaynak" });
  });

  it("başlık sadeleştirme: Türkçe harfler ve işaretler", () => {
    expect(simplifyCell(" Parça Kodu: ")).toBe("parca kodu");
    expect(simplifyCell("ÜRÜN-ADI")).toBe("urun adi");
    expect(simplifyCell("İŞÇİLİK Ücreti")).toBe("iscilik ucreti");
    // Ayrik yazilmis noktali i (Mac'ten kopyalanan metin) tek "i" sayilir.
    expect(simplifyCell("Parça Adi\u0307")).toBe("parca adi");
    // Seri dosyasinin basliklari da ayni sadelestirmeyle, bosluksuz okunur.
    expect(parseSerialCsv("Seri No;Kalem Kodu;Alıcı Türü\nZW-3;ZW3;Son Kullanıcı\n")[0]).toMatchObject({ serial: "ZW-3", code: "ZW3", buyerKind: "Son Kullanıcı" });
  });
});
