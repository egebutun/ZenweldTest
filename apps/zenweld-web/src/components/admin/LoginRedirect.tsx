"use client";

import { useEffect } from "react";
import { toPanelLogin } from "@/lib/admin-panel";

/**
 * Oturum yoksa panelin giris ekranina; donuste ayni sayfaya gelinir.
 *
 * Panel kabugu (tam yukleme) ve panel sayfalari (menuden gecis; oturum
 * 8 saatte biter ya da hesap askiya alinir) kullanir (kod incelemesi 7.2).
 * Yonlendirme tam sayfa yuklemesiyle yapilir: tarayicidaki oturum bilgisi
 * yeniden okunur; yoksa giris ekrani eski bilgiyle "girisli" sanip panele
 * geri gonderirdi.
 */
export function LoginRedirect() {
  useEffect(() => {
    toPanelLogin();
  }, []);
  return <div className="py-20 text-center text-zw-grey-500">Giriş sayfasına yönlendiriliyor…</div>;
}
