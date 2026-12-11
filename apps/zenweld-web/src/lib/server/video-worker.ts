import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileExtension, uploadAddress, videoEncodeArgs, videoFileKey } from "@zenweld/data";
import { FFMPEG, FFPROBE, finishVideoJob, nextVideoJob, runTool, videoToolsAvailable, type VideoJob, type VideoJobResult } from "@zenweld/db";
import { secretFromEnv } from "./bearer";
import { database, usesDatabase } from "./db";
import { fileStorage } from "./files";

/**
 * KENDI VIDEOLARIMIZIN HAZIRLANMASI (veritabani modu; KARARLAR K-125;
 * docs/SUNUCU.md › Video hazirlama)
 *
 * Panelde yuklenen orijinal video (en fazla 1 GB) sunucuda ffmpeg ile web
 * icin hazirlanir: 1080p ve 720p surum (H.264, hizli baslama; ayarlar
 * packages/data › video-rules.ts › VIDEO_PRESETS) ve videonun 1. saniyesinden
 * kapak karesi (WebP; ffmpeg'de WebP yoksa JPG). HDR (iPhone) videolarin
 * renkleri SDR'ye donusturulur. Hazirlaninca orijinal silinir.
 *
 * Isleyici sunucuda tek tek calisir (ayni anda bir video): sira
 * veritabanindaki "processing" satirlaridir (packages/db › video-jobs.ts).
 * Panel video kaydedince ve Videolar ekrani acilinca (siradaki video
 * varsa) panelin istek ucundan baslatilir; sunucu yeniden baslarsa yarim
 * kalan video bir sonraki baslatmada yeniden hazirlanir. Her komut (inceleme,
 * her surum, kapak) en fazla 2 saat surebilir; asilirsa video hazirlanamadi.
 *
 * Arac: FFMPEG_PATH ve FFPROBE_PATH (tanimli degilse "ffmpeg", "ffprobe").
 */

const TIME_LIMIT_MS = 2 * 60 * 60 * 1000;

/** Komutu calistirir (en fazla 2 saat); ciktisini dondurur, hata verirse firlatir. */
const run = (command: string, args: string[]) => runTool(command, args, TIME_LIMIT_MS);

/** Sunucuda ffmpeg ve ffprobe var mi (packages/db › media-clean.ts; bir kez denetlenir). */
export { videoToolsAvailable };

type Probe = { width: number; height: number; duration: number; hdr: boolean };

async function probe(path: string): Promise<Probe> {
  const out = await run(FFPROBE, [
    "-v", "error",
    "-select_streams", "v:0",
    "-show_entries", "stream=width,height,color_transfer:stream_side_data=rotation:format=duration",
    "-of", "json",
    path,
  ]);
  const data = JSON.parse(out) as {
    streams?: { width?: number; height?: number; color_transfer?: string; side_data_list?: { rotation?: number }[] }[];
    format?: { duration?: string };
  };
  const stream = data.streams?.[0] ?? {};
  const rotated = Math.abs(stream.side_data_list?.find((d) => d.rotation !== undefined)?.rotation ?? 0) % 180 === 90;
  return {
    width: (rotated ? stream.height : stream.width) ?? 0,
    height: (rotated ? stream.width : stream.height) ?? 0,
    duration: Number(data.format?.duration ?? 0),
    hdr: ["arib-std-b67", "smpte2084"].includes(stream.color_transfer ?? ""),
  };
}

/** Bir videoyu hazirlar ve dosyalari depoya yazar. */
async function prepare(job: VideoJob): Promise<VideoJobResult> {
  const storage = fileStorage();
  if (!storage || !job.original) return { ok: false };
  const dir = await mkdtemp(join(tmpdir(), "zenweld-video-"));
  try {
    const input = join(dir, `orijinal.${fileExtension(job.original)}`);
    await storage.toLocal(job.original, input);
    const source = await probe(input);
    if (!source.width || !source.height) return { ok: false };

    const hd = join(dir, "1080.mp4");
    const sd = join(dir, "720.mp4");
    await run(FFMPEG, videoEncodeArgs(input, hd, "hd", source.hdr));
    await run(FFMPEG, videoEncodeArgs(input, sd, "sd", source.hdr));

    // Kapak: 1. saniye (kisa videoda ortasi), 1080p surumden.
    const at = String(Math.min(1, source.duration / 2).toFixed(2));
    let poster = join(dir, "kapak.webp");
    try {
      await run(FFMPEG, ["-y", "-ss", at, "-i", hd, "-frames:v", "1", "-c:v", "libwebp", "-quality", "85", poster]);
    } catch {
      poster = join(dir, "kapak.jpg");
      await run(FFMPEG, ["-y", "-ss", at, "-i", hd, "-frames:v", "1", "-q:v", "2", poster]);
    }
    const result = await probe(hd);

    const keys = {
      hd: videoFileKey(job.original, "1080.mp4"),
      sd: videoFileKey(job.original, "720.mp4"),
      poster: videoFileKey(job.original, poster.endsWith(".webp") ? "kapak.webp" : "kapak.jpg"),
    };
    await storage.fromLocal(keys.hd, hd);
    await storage.fromLocal(keys.sd, sd);
    await storage.fromLocal(keys.poster, poster);
    return {
      ok: true,
      hd: uploadAddress(keys.hd),
      sd: uploadAddress(keys.sd),
      poster: uploadAddress(keys.poster),
      durationSeconds: Math.round(result.duration),
      width: result.width,
      height: result.height,
    };
  } catch (error) {
    console.error("Video hazırlanamadı:", job.id, error);
    return { ok: false };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

let running: Promise<void> | null = null;

/**
 * Hazirlanan video sitede hemen gorunsun diye sitenin yenileme ucu cagrilir
 * (app/api/yenile; REVALIDATE_SECRET; ayni sunucu, PORT). refreshSite burada
 * ise yaramaz: isleyici panelin isteginden sonra calisir; Next 16 etiketi
 * istegin kaydina ekler ve o kayit istek bitince islenmis olur (ek not 9.1).
 * Anahtar tanimli degilse (ya da 32 karakterden kisaysa; bearer.ts) ya da
 * uc yanit vermezse sayfalar en gec bir dakikada kendiliginden yenilenir.
 */
async function refreshContent(): Promise<void> {
  const secret = secretFromEnv("REVALIDATE_SECRET");
  if (!secret) return;
  const response = await fetch(`http://127.0.0.1:${process.env.PORT || 3000}/api/yenile`, {
    method: "POST",
    headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
    body: JSON.stringify({ kayitlar: ["icerik"] }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`yenileme ucu ${response.status} döndü`);
}

/**
 * Siradaki videolari tek tek hazirlar; zaten calisiyorsa bir sey yapmaz.
 * Beklenmez (panelin istegi hemen doner); hazirlanan her video sonrasi site
 * yenilenir.
 */
export function startVideoWorker(): void {
  if (running || !usesDatabase() || !fileStorage()) return;
  running = (async () => {
    if (!(await videoToolsAvailable())) return;
    const db = database();
    for (;;) {
      const job = await nextVideoJob(db);
      if (!job) break;
      const result = await prepare(job);
      const written = await finishVideoJob(db, job, result, new Date());
      // Hazirlanan orijinal silinir; satir bu arada degistiyse orijinale dokunulmaz.
      if (written && result.ok) await fileStorage()?.remove(job.original);
      // Site hemen yenilenir; olmazsa sayfalar en gec bir dakikada kendiliginden yenilenir.
      await refreshContent().catch((error) => console.error("Video hazırlandı, site yenilenemedi:", error));
    }
  })()
    .catch((error) => console.error("Video işleyici durdu:", error))
    .finally(() => {
      running = null;
    });
}
