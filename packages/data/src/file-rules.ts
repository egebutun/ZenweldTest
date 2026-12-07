/**
 * PANELDEN YUKLENEN DOSYALAR (veritabani modu; KARARLAR K-108;
 * docs/IS-KURALLARI.md › 23. Yuklenen dosyalar)
 *
 * Panelde yuklenen gorsel, belge ve video sunucunun dosya deposuna yazilir
 * (packages/db › file-storage.ts) ve sitenin /dosya/<anahtar> adresinden
 * sunulur. Burada: hangi tur dosyanin ne buyuklukte kabul edildigi, turun
 * dosyanin icerigine bakilarak bulunmasi (adi ya da tarayicinin soyledigi
 * tur yetmez) ve dosyanin depodaki anahtari.
 */

/**
 * Yukleme turu: gorsel (urun, kategori, icerik, temsilci), belge (MSDS,
 * sertifika...) ya da video (kendi videolarimizin orijinali; sunucu web icin
 * hazirlar, KARARLAR K-125).
 */
export type UploadKind = "gorsel" | "belge" | "video";

const MB = 1024 * 1024;

/** Turlere gore kabul edilen dosyalar ve en buyuk boyut. */
export const UPLOAD_RULES: Record<UploadKind, { extensions: readonly string[]; maxBytes: number; label: string }> = {
  gorsel: { extensions: ["jpg", "png", "webp", "gif", "avif"], maxBytes: 5 * MB, label: "JPG, PNG, WebP, GIF ya da AVIF" },
  belge: {
    extensions: ["pdf", "doc", "docx", "xls", "xlsx", "jpg", "png", "zip"],
    maxBytes: 25 * MB,
    label: "PDF, Word, Excel, JPG, PNG ya da ZIP",
  },
  video: { extensions: ["mp4", "mov", "m4v", "webm", "mkv"], maxBytes: 1024 * MB, label: "MP4, MOV, M4V, WebM ya da MKV" },
};

export const MIME_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  zip: "application/zip",
  mp4: "video/mp4",
  mov: "video/quicktime",
  m4v: "video/x-m4v",
  webm: "video/webm",
  mkv: "video/x-matroska",
};

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  bytes.length >= offset + signature.length && signature.every((b, i) => bytes[offset + i] === b);
const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0));

/** Adin uzantisi (kucuk harf; "jpeg" -> "jpg"). */
export function fileExtension(name: string): string {
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  return ext === "jpeg" ? "jpg" : ext;
}

/**
 * Dosyanin icerigine bakarak gercek uzantisi; taninmazsa null. Word, Excel
 * ve ZIP ayni kabuktadir (docx/xlsx/zip ZIP, doc/xls eski Office): bu
 * durumda adin uzantisi kabugun uyduguysa o kullanilir.
 */
export function detectFileType(bytes: Uint8Array, name: string): string | null {
  const declared = fileExtension(name);
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "jpg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  if (startsWith(bytes, ascii("RIFF")) && startsWith(bytes, ascii("WEBP"), 8)) return "webp";
  if (startsWith(bytes, ascii("GIF87a")) || startsWith(bytes, ascii("GIF89a"))) return "gif";
  if (startsWith(bytes, ascii("ftyp"), 4) && (startsWith(bytes, ascii("avif"), 8) || startsWith(bytes, ascii("avis"), 8))) return "avif";
  // Video: ISO kabugu (MP4, iPhone MOV, M4V) ve Matroska kabugu (WebM, MKV).
  if (startsWith(bytes, ascii("ftyp"), 4)) {
    if (startsWith(bytes, ascii("qt  "), 8)) return "mov";
    if (startsWith(bytes, ascii("M4V"), 8)) return "m4v";
    return ["mov", "m4v"].includes(declared) ? declared : "mp4";
  }
  if (startsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3])) return declared === "mkv" ? "mkv" : "webm";
  if (startsWith(bytes, ascii("%PDF-"))) return "pdf";
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) return ["docx", "xlsx"].includes(declared) ? declared : "zip";
  if (startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) return ["doc", "xls"].includes(declared) ? declared : null;
  return null;
}

export const UPLOAD_EMPTY = "Dosya boş.";
export const uploadTypeError = (kind: UploadKind) => `Bu dosya türü yüklenemez. Yüklenebilenler: ${UPLOAD_RULES[kind].label}.`;
export const uploadSizeError = (kind: UploadKind) =>
  UPLOAD_RULES[kind].maxBytes >= 1024 * MB
    ? `Dosya çok büyük; en fazla ${UPLOAD_RULES[kind].maxBytes / (1024 * MB)} GB.`
    : `Dosya çok büyük; en fazla ${UPLOAD_RULES[kind].maxBytes / MB} MB.`;

/** Yuklenen dosyanin denetimi: bossa, buyukse ya da turu kabul edilmiyorsa hata; uygunsa gercek uzanti. */
export function checkUpload(kind: UploadKind, name: string, bytes: Uint8Array): { ok: true; ext: string } | { ok: false; error: string } {
  if (bytes.length === 0) return { ok: false, error: UPLOAD_EMPTY };
  if (bytes.length > UPLOAD_RULES[kind].maxBytes) return { ok: false, error: uploadSizeError(kind) };
  const ext = detectFileType(bytes, name);
  if (!ext || !UPLOAD_RULES[kind].extensions.includes(ext)) return { ok: false, error: uploadTypeError(kind) };
  return { ok: true, ext };
}

const TR_ASCII: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", Ç: "C", Ğ: "G", İ: "I", Ö: "O", Ş: "S", Ü: "U" };

/**
 * Belgenin adresindeki dosya adi: Turkce harfler sadelesir, harf, rakam,
 * nokta, tire ve alt cizgi disi tireye doner, en fazla 80 karakter; bos
 * kalirsa "dosya". Klasor parcalari atilir; uzanti dosyanin gercek turudur.
 * Ornek: "MSDS ER70S-6 (2026).PDF" -> "MSDS-ER70S-6-2026.pdf".
 */
export function uploadFileName(name: string, ext: string): string {
  // Klasor parcalari atilir; uzanti (son noktadan sonrasi) yerine gercek tur yazilir.
  const leaf = name.split(/[\\/]/).pop() ?? "";
  const base = leaf.includes(".") ? leaf.slice(0, leaf.lastIndexOf(".")) : leaf;
  const clean = [...base]
    .map((c) => TR_ASCII[c] ?? c)
    .join("")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/\.{2,}/g, ".")
    .replace(/^[-._]+|[-._]+$/g, "")
    .slice(0, 80)
    .replace(/[-._]+$/g, "");
  return `${clean || "dosya"}.${ext}`;
}

/**
 * Depodaki anahtar. Gorsel: "gorsel/2026/11/<16 hane>.webp"; belge:
 * "belge/2026/11/<16 hane>/<dosya adi>" (indirilen dosya adiyla gelir).
 * Video: "video/2026/11/<16 hane>/orijinal.<uzanti>"; sunucunun hazirladigi
 * dosyalar ayni klasorde (videoFileKey).
 * random: 16 kucuk onaltilik hane (sunucu uretir).
 */
export function uploadKey(kind: UploadKind, at: Date, random: string, name: string, ext: string): string {
  const month = `${at.getUTCFullYear()}/${String(at.getUTCMonth() + 1).padStart(2, "0")}`;
  if (kind === "video") return `video/${month}/${random}/orijinal.${ext}`;
  return kind === "gorsel" ? `gorsel/${month}/${random}.${ext}` : `belge/${month}/${random}/${uploadFileName(name, ext)}`;
}

/** Hazirlanan video dosyalari: 1080p, 720p ve kapak karesi. */
type VideoOutput = "1080.mp4" | "720.mp4" | "kapak.webp" | "kapak.jpg";

/** Orijinalin klasorundeki hazirlanan dosyanin anahtari. */
export const videoFileKey = (originalKey: string, output: VideoOutput) => `${originalKey.slice(0, originalKey.lastIndexOf("/"))}/${output}`;

/** Yuklenen video orijinalinin anahtari mi. */
export const isVideoOriginalKey = (key: string) => /^video\/\d{4}\/\d{2}\/[0-9a-f]{16}\/orijinal\.(mp4|mov|m4v|webm|mkv)$/.test(key);

const KEY_PATTERN =
  /^(gorsel\/\d{4}\/\d{2}\/[0-9a-f]{16}\.[a-z]{3,4}|belge\/\d{4}\/\d{2}\/[0-9a-f]{16}\/[A-Za-z0-9][A-Za-z0-9._-]{0,90}\.[a-z]{3,4}|video\/\d{4}\/\d{2}\/[0-9a-f]{16}\/(orijinal|1080|720|kapak)\.[a-z0-9]{3,4}|yorum\/\d{4}\/\d{2}\/[0-9a-f]{16}\.[a-z0-9]{3,4})$/;

/** Gecerli depo anahtari mi (sunma ucu baska bir yolu okumaz). */
export const isUploadKey = (key: string) => KEY_PATTERN.test(key) && !key.includes("..") && Boolean(MIME_TYPES[fileExtension(key)]);

/* ------------------------------------------------------------------ */
/* Yorum dosyalari (IS-KURALLARI › 23; KARARLAR K-128)                 */
/* ------------------------------------------------------------------ */

/**
 * Musterinin yorumla gonderdigi fotograf ve video. Fotograf tarayicida
 * kucultulur; video oldugu gibi gelir. Veritabani modunda sunucu dosyalari
 * depoya yazar ("yorum/2026/11/<16 hane>.<uzanti>"), kayitta adresleri
 * kalir. Demo modunda dosya kaydin icindedir (tarayici deposu kucuk:
 * video en fazla 2 MB).
 */
export const REVIEW_MEDIA = {
  image: { extensions: ["jpg", "png", "webp", "gif", "avif"], maxBytes: 5 * MB },
  video: { extensions: ["mp4", "mov", "m4v", "webm"], maxBytes: 10 * MB },
  /** Bir yorumdaki butun dosyalar en fazla */
  totalBytes: 30 * MB,
  /** Bir yorumda en fazla dosya */
  maxFiles: 10,
  /** Demo modunda video siniri (tarayici deposu) */
  demoVideoBytes: 2 * MB,
} as const;

type ReviewMediaKind = "image" | "video";

export const reviewMediaSizeError = (kind: ReviewMediaKind) =>
  `${kind === "video" ? "Video" : "Fotoğraf"} en fazla ${REVIEW_MEDIA[kind].maxBytes / MB} MB olabilir.`;

/** Yorum dosyasinin denetimi: bossa, buyukse ya da turu turuyle (fotograf / video) uyusmuyorsa hata; uygunsa gercek uzanti. */
export function checkReviewMedia(kind: ReviewMediaKind, bytes: Uint8Array): { ok: true; ext: string } | { ok: false; error: string } {
  const rule = REVIEW_MEDIA[kind];
  if (bytes.length === 0) return { ok: false, error: UPLOAD_EMPTY };
  if (bytes.length > rule.maxBytes) return { ok: false, error: reviewMediaSizeError(kind) };
  const ext = detectFileType(bytes, "");
  if (!ext || !(rule.extensions as readonly string[]).includes(ext)) {
    return { ok: false, error: kind === "video" ? "Video MP4, MOV, M4V ya da WebM olmalı." : "Fotoğraf JPG, PNG, WebP, GIF ya da AVIF olmalı." };
  }
  return { ok: true, ext };
}

/** Yorum dosyasinin depodaki anahtari. random: 16 kucuk onaltilik hane. */
export function reviewMediaKey(at: Date, random: string, ext: string): string {
  return `yorum/${at.getUTCFullYear()}/${String(at.getUTCMonth() + 1).padStart(2, "0")}/${random}.${ext}`;
}

/** Tarayicinin okudugu dosya (data:<tur>;base64,<icerik>): tur ve base64 icerik; degilse null. */
export function parseDataUrl(url: string): { mime: string; base64: string } | null {
  const [, mime, base64] = /^data:([a-z]+\/[a-z0-9.+-]+)(?:;[a-z0-9=.-]+)*;base64,([A-Za-z0-9+/]*={0,2})$/i.exec(url) ?? [];
  return mime !== undefined && base64 !== undefined ? { mime: mime.toLowerCase(), base64 } : null;
}

/* ------------------------------------------------------------------ */
/* Garanti kaydinin faturasi (IS-KURALLARI › 10; KARARLAR K-133)       */
/* ------------------------------------------------------------------ */

/**
 * Musterinin garanti kaydinda yukledigi fatura: fotograf ya da PDF.
 * Fotograf tarayicida kucultulur. Veritabani modunda depoya yazilir
 * ("fatura/2026/11/<16 hane>.<uzanti>"); herkese acik /dosya adresinden
 * sunulmaz, yalnizca yetkiyle acilir. Demo modunda dosya kaydin icindedir
 * (tarayici deposu kucuk).
 */
export const INVOICE_FILE = {
  extensions: ["jpg", "png", "webp", "pdf"],
  maxBytes: 10 * MB,
  /** Demo modunda sinir (tarayici deposu) */
  demoMaxBytes: 2 * MB,
} as const;

export const INVOICE_FILE_ERRORS = {
  type: "Fatura fotoğraf (JPG, PNG, WebP) ya da PDF olmalı.",
  size: `Fatura dosyası en fazla ${INVOICE_FILE.maxBytes / MB} MB olabilir.`,
  demoSize: `Fatura dosyası en fazla ${INVOICE_FILE.demoMaxBytes / MB} MB olabilir.`,
};

/** Fatura dosyasinin denetimi: bossa, buyukse ya da fotograf/PDF degilse hata; uygunsa gercek uzanti. */
export function checkInvoiceFile(bytes: Uint8Array, maxBytes: number = INVOICE_FILE.maxBytes): { ok: true; ext: string } | { ok: false; error: string } {
  if (bytes.length === 0) return { ok: false, error: UPLOAD_EMPTY };
  if (bytes.length > maxBytes) return { ok: false, error: maxBytes === INVOICE_FILE.demoMaxBytes ? INVOICE_FILE_ERRORS.demoSize : INVOICE_FILE_ERRORS.size };
  const ext = detectFileType(bytes, "");
  if (!ext || !(INVOICE_FILE.extensions as readonly string[]).includes(ext)) return { ok: false, error: INVOICE_FILE_ERRORS.type };
  return { ok: true, ext };
}

/** Faturanin depodaki anahtari. random: 16 kucuk onaltilik hane. */
export function invoiceFileKey(at: Date, random: string, ext: string): string {
  return `fatura/${at.getUTCFullYear()}/${String(at.getUTCMonth() + 1).padStart(2, "0")}/${random}.${ext}`;
}

/** Faturanin acildigi adres (veritabani modu): yetki denetlenir (yonetici, kaydin sahibi uye, servis hesaplari). */
export const warrantyInvoiceAddress = (warrantyId: string) => `/api/garanti/fatura/${encodeURIComponent(warrantyId)}`;

/** Gecerli fatura anahtari mi. Fatura anahtari isUploadKey degildir: /dosya adresinden sunulmaz. */
export const isInvoiceKey = (key: string) => /^fatura\/\d{4}\/\d{2}\/[0-9a-f]{16}\.(jpg|png|webp|pdf)$/.test(key);

/** Sitedeki adres on eki. */
const UPLOAD_PREFIX = "/dosya/";

export const uploadAddress = (key: string) => `${UPLOAD_PREFIX}${key}`;

/** Adres depodaki bir dosyanin adresiyse anahtari; degilse null. */
export function uploadKeyOf(address: string): string | null {
  if (!address.startsWith(UPLOAD_PREFIX)) return null;
  const key = address.slice(UPLOAD_PREFIX.length);
  return isUploadKey(key) ? key : null;
}

/**
 * Parca parca sunma (HTTP Range): "bytes=0-1023", "bytes=500-",
 * "bytes=-500" -> dahil
 * baslangic ve bitis. Baslik yoksa null; okunamaz ya da dosyanin
 * disindaysa "invalid" (416).
 */
export function byteRange(header: string | null, size: number): { start: number; end: number } | null | "invalid" {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || (!match[1] && !match[2])) return "invalid";
  let start: number;
  let end: number;
  if (!match[1]) {
    const suffix = Number(match[2]);
    start = Math.max(size - suffix, 0);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  }
  return start > end || start >= size ? "invalid" : { start, end };
}
