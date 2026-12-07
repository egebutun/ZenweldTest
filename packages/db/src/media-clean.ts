import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * MEDYA ARACLARI VE YORUM DOSYALARININ TEMIZLENMESI (kod incelemesi 5.5;
 * KVKK; docs/SUNUCU.md › Dosya deposu)
 *
 * Musterinin yorumla gonderdigi fotograf ve videoda telefonun yazdigi konum
 * (GPS), cihaz ve cekim bilgisi olabilir; yorum onaylaninca dosya herkese
 * acik olur. Dosya depoya yazilmadan once temizlenir; ilk hali depoya
 * yazilmaz (video islenirken gecici klasorde durur, hemen silinir):
 * - Fotograf sharp ile yeniden kaydedilir: ust bilgi (EXIF, GPS, XMP)
 *   silinir, yonu EXIF'e gore duzeltilir, uzun kenar en fazla
 *   REVIEW_IMAGE_MAX_EDGE piksel; bicim ayni kalir.
 * - Video ffmpeg ile yeniden paketlenir (yeniden kodlanmaz): goruntu ve ses
 *   kalir, ust bilgi, bolumler, altyazi ve veri akislari atilir. Sunucuda
 *   ffmpeg yoksa video alinmaz.
 *
 * ffmpeg ve ffprobe yollari: FFMPEG_PATH, FFPROBE_PATH (yoksa komut adi);
 * panelin video hazirlama isi (apps/zenweld-web › video-worker.ts) da
 * buradaki araclari kullanir.
 */

export const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";
export const FFPROBE = process.env.FFPROBE_PATH || "ffprobe";

/** Yorum fotografinin uzun kenari en fazla (piksel). */
export const REVIEW_IMAGE_MAX_EDGE = 2000;
/** Yorum videosunun yeniden paketlenmesi en fazla bu kadar surer. */
const REVIEW_VIDEO_TIME_LIMIT_MS = 60_000;

/** Komutu calistirir; ciktisini dondurur, hata verirse ya da sure dolarsa firlatir. */
export function runTool(command: string, args: string[], timeLimitMs: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err = (err + d).slice(-4000)));
    const timer = setTimeout(() => child.kill("SIGKILL"), timeLimitMs);
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(out);
      else reject(new Error(`${command} ${code}: ${err}`));
    });
  });
}

const available = new Map<string, Promise<boolean>>();

/** Komut sunucuda var mi (komut basina bir kez denetlenir). */
function toolAvailable(command: string): Promise<boolean> {
  let answer = available.get(command);
  if (!answer) {
    answer = runTool(command, ["-version"], 10_000).then(
      () => true,
      () => false,
    );
    available.set(command, answer);
  }
  return answer;
}

/** Sunucuda ffmpeg ve ffprobe var mi (panelde kendi videomuzun hazirlanmasi icin ikisi de gerekir). */
export async function videoToolsAvailable(): Promise<boolean> {
  const [ffmpeg, ffprobe] = await Promise.all([toolAvailable(FFMPEG), toolAvailable(FFPROBE)]);
  return ffmpeg && ffprobe;
}

/**
 * Yorum fotografi: ust bilgisiz, yonu duzeltilmis, en fazla
 * REVIEW_IMAGE_MAX_EDGE piksel; ayni bicimde. Okunamazsa null.
 */
export async function cleanReviewImage(bytes: Uint8Array, ext: string): Promise<Buffer | null> {
  try {
    // Yalnizca fotograf islenirken yuklenir (@zenweld/db'yi iceren her yer sharp'i yuklemesin).
    const { default: sharp } = await import("sharp");
    // GIF ve WebP hareketli olabilir: butun kareler korunur.
    const animated = ext === "gif" || ext === "webp";
    const image = sharp(bytes, { animated })
      .rotate()
      .resize({ width: REVIEW_IMAGE_MAX_EDGE, height: REVIEW_IMAGE_MAX_EDGE, fit: "inside", withoutEnlargement: true });
    // sharp ust bilgiyi (EXIF, GPS, XMP) varsayilan olarak yazmaz.
    switch (ext) {
      case "jpg":
        return await image.jpeg({ quality: 85, mozjpeg: true }).toBuffer();
      case "png":
        return await image.png().toBuffer();
      case "webp":
        return await image.webp({ quality: 85 }).toBuffer();
      case "gif":
        return await image.gif().toBuffer();
      case "avif":
        return await image.avif({ quality: 60 }).toBuffer();
      default:
        return null;
    }
  } catch (error) {
    console.error("Yorum fotoğrafı okunamadı:", error instanceof Error ? error.message : error);
    return null;
  }
}

/** ffmpeg'in cikti bicimi (uzantiya gore). */
const VIDEO_FORMATS: Record<string, string> = { mp4: "mp4", m4v: "mp4", mov: "mov", webm: "webm" };

/** Yorum videosunu ust bilgisiz yeniden paketleyen ffmpeg secenekleri (yeniden kodlamaz). */
export function reviewVideoArgs(input: string, output: string, ext: string): string[] {
  const format = VIDEO_FORMATS[ext];
  if (!format) throw new Error(`Bilinmeyen video biçimi: ${ext}`);
  return [
    "-y",
    "-v", "error",
    "-i", input,
    "-map", "0:v",
    "-map", "0:a?",
    "-c", "copy",
    // Konum, cihaz, cekim zamani ve bolumler yazilmaz; altyazi ve veri akislari atilir.
    "-map_metadata", "-1",
    "-map_chapters", "-1",
    "-sn",
    "-dn",
    ...(ext === "webm" ? [] : ["-movflags", "+faststart"]),
    "-f", format,
    output,
  ];
}

/**
 * Yorum videosu: ust bilgisiz yeniden paketlenmis hali. ffmpeg yoksa ya da
 * video islenemezse null (video alinmaz). ffmpeg: denemelerde baska yol.
 */
export async function cleanReviewVideo(bytes: Uint8Array, ext: string, ffmpeg = FFMPEG): Promise<Buffer | null> {
  if (!VIDEO_FORMATS[ext] || !(await toolAvailable(ffmpeg))) return null;
  const dir = await mkdtemp(join(tmpdir(), "zenweld-yorum-video-"));
  try {
    const input = join(dir, `girdi.${ext}`);
    const output = join(dir, `cikti.${ext}`);
    await writeFile(input, bytes);
    await runTool(ffmpeg, reviewVideoArgs(input, output, ext), REVIEW_VIDEO_TIME_LIMIT_MS);
    return await readFile(output);
  } catch (error) {
    console.error("Yorum videosu işlenemedi:", error instanceof Error ? error.message : error);
    return null;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
