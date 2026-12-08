"use client";

import { useSyncExternalStore } from "react";
import { useAuth } from "@zenweld/auth";
import type { UploadKind } from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { readImageFiles } from "@zenweld/utils/images";
import { usePanelFeatures } from "@/components/admin/PanelFeatures";
import { toPanelLogin } from "./admin-panel";

/**
 * "Dosya yükle" etiketinin odak cizgisi: dosya kutusu gorunmez (sr-only) ama
 * Tab ile secilir; klavyeyle gelinince etiketin cevresi cizilir (kalan
 * notlar 6.10). Etiket metni kutunun adi olarak okunur.
 */
export const FILE_PICKER_FOCUS =
  "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-zw-red-600";

/**
 * PANELDE DOSYA YUKLEME (KARARLAR K-101, K-104, K-108)
 *
 * Demo modunda gorsel tarayicida kucultulup tarayici deposuna yazilir
 * (data: adresi); belge tarayicida tutulur.
 *
 * Veritabani modunda:
 * - Dosya deposu ayarliysa gorsel yine tarayicida kucultulur, sonra
 *   sunucuya yuklenir (/api/yonetim/dosya) ve kayda sitedeki adresi
 *   (/dosya/…) yazilir. Belge de ayni yolla yuklenir.
 * - Depo ayarli degilse yukleme kapalidir; adres girilir (imageNote).
 */

type UploadAnswer = { ok: true; address: string; fileName: string; size: number } | { ok: false; error: string };

/** Dosyayi sunucunun deposuna yukler. */
async function uploadFile(kind: UploadKind, file: Blob, name: string): Promise<UploadAnswer> {
  const form = new FormData();
  form.append("dosya", file, name);
  try {
    const response = await fetch(`/api/yonetim/dosya?tur=${kind}`, { method: "POST", body: form });
    // Oturum bittiyse giris ekranina (kod incelemesi 7.2).
    if (response.status === 401) {
      toPanelLogin();
      return { ok: false, error: tr.panel.sessionEnded };
    }
    const answer = (await response.json().catch(() => null)) as UploadAnswer | null;
    return answer && typeof answer.ok === "boolean" ? answer : { ok: false, error: tr.panel.failed };
  } catch {
    return { ok: false, error: tr.panel.failed };
  }
}

/*
 * Suren gorsel yuklemeleri (kucultme ve sunucuya yukleme; kod incelemesi
 * 7.5): ekran yukleme bitene kadar Kaydet'i kapatir, yarim kayit gitmesin.
 */
let pendingImages = 0;
const pendingListeners = new Set<() => void>();
function addPendingImages(delta: number) {
  pendingImages = Math.max(0, pendingImages + delta);
  for (const listener of pendingListeners) listener();
}

/** Bir gorsel kucultuluyor ya da yukleniyor mu. */
export function useImagesUploading(): boolean {
  return useSyncExternalStore(
    (listener) => {
      pendingListeners.add(listener);
      return () => pendingListeners.delete(listener);
    },
    () => pendingImages > 0,
    () => false,
  );
}

/** data: adresindeki dosya (tarayicida kucultulmus gorsel). */
function dataUrlFile(dataUrl: string): { blob: Blob; name: string } {
  const [head = "", data = ""] = dataUrl.split(",", 2);
  const mime = /^data:([^;,]+)/.exec(head)?.[1] ?? "application/octet-stream";
  const text = head.endsWith(";base64") ? atob(data) : decodeURIComponent(data);
  const bytes = Uint8Array.from(text, (c) => c.charCodeAt(0));
  return { blob: new Blob([bytes], { type: mime }), name: `gorsel.${mime.split("/")[1]?.replace("jpeg", "jpg") ?? "bin"}` };
}

export function useUploads() {
  const { api } = useAuth();
  const { uploads } = usePanelFeatures();
  const server = api !== null;

  return {
    /** Veritabani modunda depo ayarli degilse gorsel alanlarinin notu (yukleme kapali). */
    imageNote: server && !uploads ? tr.panel.uploadDisabled : undefined,
    /** Belge dosyasi secilebilir mi (demo modu ya da depo ayarli). */
    documentFiles: !server || uploads,
    /** Belgeyi depoya yukler (yalnizca veritabani modunda). */
    uploadDocument: (file: File) => uploadFile("belge", file, file.name),

    /**
     * Secilen gorseller: tarayicida kucultulur; veritabani modunda sirayla
     * yuklenir ve onImage'e sitedeki adres gelir (secilme sirasi korunur).
     */
    readImages: (
      files: FileList | null,
      onImage: (url: string) => void,
      onError: (message: string) => void,
      options?: { trimEdges?: boolean },
    ) => {
      // Her dosya bir kez sonuclanir (gorsel ya da hata); o ana kadar "yukleniyor".
      const count = files?.length ?? 0;
      if (!count) return;
      addPendingImages(count);
      const settled =
        <T,>(callback: (value: T) => void) =>
        (value: T) => {
          addPendingImages(-1);
          callback(value);
        };
      if (!server) return readImageFiles(files, settled(onImage), settled(onError), options);
      let queue = Promise.resolve();
      readImageFiles(
        files,
        (dataUrl) => {
          queue = queue.then(async () => {
            let answer: UploadAnswer;
            try {
              const { blob, name } = dataUrlFile(dataUrl);
              answer = await uploadFile("gorsel", blob, name);
            } catch {
              answer = { ok: false, error: tr.panel.failed };
            }
            if (answer.ok) settled(onImage)(answer.address);
            else settled(onError)(answer.error);
          });
        },
        settled(onError),
        options,
      );
    },
  };
}

/** Kendi videomuzun yuklenmesinin sonucu: depodaki orijinalin anahtari. */
type VideoUploadAnswer = { ok: true; upload: string; size: number } | { ok: false; error: string };

/**
 * Kendi videomuzun orijinalini sunucuya yukler (veritabani modu; en fazla
 * 1 GB; KARARLAR K-125). Dosya oldugu gibi gonderilir (bellege alinmaz);
 * onProgress 0-100 arasi yuzde. Sunucu cevabi: /api/yonetim/video-yukle.
 */
export function uploadVideoFile(file: File, onProgress: (percent: number) => void): Promise<VideoUploadAnswer> {
  return new Promise((resolve) => {
    const request = new XMLHttpRequest();
    request.open("POST", "/api/yonetim/video-yukle");
    request.setRequestHeader("x-dosya-adi", encodeURIComponent(file.name));
    request.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    request.onload = () => {
      // Oturum bittiyse giris ekranina (kod incelemesi 7.2).
      if (request.status === 401) {
        toPanelLogin();
        return resolve({ ok: false, error: tr.panel.sessionEnded });
      }
      try {
        const answer = JSON.parse(request.responseText) as VideoUploadAnswer;
        resolve(typeof answer.ok === "boolean" ? answer : { ok: false, error: tr.panel.failed });
      } catch {
        resolve({ ok: false, error: tr.panel.failed });
      }
    };
    request.onerror = () => resolve({ ok: false, error: tr.panel.failed });
    request.send(file);
  });
}
