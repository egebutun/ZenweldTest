"use client";

/**
 * Kayitta saklanan dosyayi (garanti faturasi) yeni sekmede acar. Demo
 * modunda dosya kaydin icindedir (data: adresi); tarayicilar data: adresini
 * dogrudan acmadigi icin tarayici icinde bir dosyaya (blob) cevrilir.
 * fetch kullanilmaz: sitenin guvenlik basligi (connect-src) data: adresini
 * okumaya izin vermez. Sekme tiklamanin hemen ardindan acilir; yoksa
 * tarayici acilir pencere engeline takilir (lib/documents.ts ile ayni).
 * Veritabani modunda adres yetki denetleyen uctur (/api/garanti/fatura/…).
 */
export function openStoredFile(url: string): void {
  if (!url.startsWith("data:")) {
    window.open(url, "_blank", "noopener,noreferrer");
    return;
  }
  const tab = window.open("", "_blank");
  if (!tab) return;
  const address = URL.createObjectURL(dataUrlBlob(url));
  tab.location.href = address;
  // Sekme dosyayi okuduktan sonra adres serbest birakilir.
  setTimeout(() => URL.revokeObjectURL(address), 60_000);
}

/** data:<tur>;base64,<icerik> → Blob */
export function dataUrlBlob(url: string): Blob {
  const comma = url.indexOf(",");
  const type = url.slice(5, comma).split(";")[0];
  const binary = atob(url.slice(comma + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type });
}

/** Secilen dosyayi okur: fotograf kucultulur (optimize), PDF oldugu gibi; data: adresi ve bayt boyutu. */
export async function readInvoiceFile(file: File, optimize: (file: File) => Promise<string>): Promise<{ dataUrl: string; size: number }> {
  const dataUrl = file.type.startsWith("image/")
    ? await optimize(file)
    : await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error ?? new Error("okunamadi"));
        reader.readAsDataURL(file);
      });
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  return { dataUrl, size: Math.floor((base64.length * 3) / 4) - (base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0) };
}
