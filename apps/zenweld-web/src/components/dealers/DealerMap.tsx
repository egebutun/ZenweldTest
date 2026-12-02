"use client";

import { useEffect, useRef } from "react";
import type { Dealer } from "@zenweld/data";
import { escapeHtml } from "@zenweld/utils";
import "leaflet/dist/leaflet.css";
import { TURKEY_CENTER } from "@/lib/geo";
import { useT } from "@/lib/i18n-client";

/** Igne bicimi (24x32 izgara) ve Force isaretindeki italik F. */
const PIN = "M12 0C5.4 0 0 5.4 0 12c0 8.4 12 20 12 20s12-11.6 12-20c0-6.6-5.4-12-12-12z";
const F_LETTER = "M10.24 7.3 15.7 7.3 15.27 9.23 11.91 9.23 11.58 10.74 14.01 10.74 13.63 12.51 11.19 12.51 10.49 15.7 8.39 15.7Z";

/**
 * Bayi isaretinin SVG'si (KARARLAR K-163): bayi kucuk kirmizi igne, Force
 * bayisi beyaz halkada F'li biraz buyuk igne; secili olan siyah ve buyuk.
 * Genislik (px) verilirse o boyda (haritanin aciklama kutusu).
 */
export function dealerPinSvg(force: boolean, active = false, width?: number): string {
  const color = active ? "#141619" : "#b82429";
  const w = width ?? (force ? (active ? 28 : 24) : active ? 24 : 20);
  const h = Math.round((w * 32) / 24);
  const body = force
    ? `<path d="${PIN}" fill="${color}" stroke="#fff" stroke-width="1.2"/><circle cx="12" cy="11.5" r="7.4" fill="#fff"/><path d="${F_LETTER}" fill="${color}"/>`
    : `<path d="${PIN}" fill="${color}"/><circle cx="12" cy="12" r="4.5" fill="#fff"/>`;
  return `<svg width="${w}" height="${h}" viewBox="0 0 24 32" aria-hidden="true">${body}</svg>`;
}

/**
 * Leaflet + OpenStreetMap haritasi.
 *
 * API anahtari gerektirmez. Leaflet yalnizca tarayicida yuklenir (dinamik
 * import), varsayilan isaretci gorselleri yerine SVG divIcon kullanilir —
 * boylece bundler'da kirik ikon sorunu olusmaz. Force bayileri kendi
 * isaretiyle; listede Force bayisi varsa sol altta kucuk aciklama kutusu.
 */
export function DealerMap({
  dealers,
  selectedId,
  onSelect,
  userPosition,
  className = "",
}: {
  dealers: Dealer[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  userPosition?: { lat: number; lng: number } | null;
  className?: string;
}) {
  const t = useT();
  const containerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const layerRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const LRef = useRef<any>(null);
  /** Haritanin en son cercevelendigi bayi listesi ve konum */
  const fittedRef = useRef("");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current || mapRef.current) return;
      LRef.current = L;

      const map = L.map(containerRef.current, {
        center: [TURKEY_CENTER.lat, TURKEY_CENTER.lng],
        zoom: 5,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 18,
      }).addTo(map);

      layerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      // Ilk cizim
      draw();
    })();

    return () => {
      cancelled = true;
      const map = mapRef.current;
      if (map) {
        // Yakinlasma animasyonu suruyorsa bitmis sayilir: Leaflet (1.9.4)
        // animasyonu 250 ms sonra bitirmeye calisir ve harita kaldirildiysa
        // "_leaflet_pos" hatasi verir (sayfadan hizla cikilinca). Bayrak
        // kapaliyken o adim hicbir sey yapmaz.
        map._animatingZoom = false;
        map.remove();
        mapRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function draw() {
    const L = LRef.current;
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!L || !map || !layer) return;

    layer.clearLayers();

    const pin = (force: boolean, active: boolean) =>
      L.divIcon({
        className: "",
        // Kutu ignenin genisliginde (inline-block): ignenin ucu tam bayinin konumunda.
        html: `<div data-bayi-isaret="${force ? "force" : "bayi"}" style="display:inline-block;transform:translate(-50%,-100%);line-height:0">${dealerPinSvg(force, active)}</div>`,
        iconSize: [0, 0],
      });

    const bounds: [number, number][] = [];

    dealers.forEach((d) => {
      const active = d.id === selectedId;
      const marker = L.marker([d.lat, d.lng], {
        icon: pin(d.forceDealer, active),
        // Ekran okuyucu ve klavye icin isaretin adi (Lighthouse: komutun adi yok).
        title: d.name,
        zIndexOffset: active ? 1000 : 0,
      });
      // Panelde girilen metin HTML olarak yorumlanmasin (kod calistirma).
      marker.bindTooltip(`<strong>${escapeHtml(d.name)}</strong><br/>${escapeHtml(`${d.district} / ${d.city}`)}`, {
        direction: "top",
        offset: [0, d.forceDealer ? -32 : -27],
      });
      marker.on("click", () => onSelect?.(d.id));
      marker.addTo(layer);
      bounds.push([d.lat, d.lng]);
    });

    if (userPosition) {
      L.circleMarker([userPosition.lat, userPosition.lng], {
        radius: 8,
        color: "#1d4ed8",
        fillColor: "#3b82f6",
        fillOpacity: 0.9,
        weight: 3,
      })
        .bindTooltip("Konumunuz", { direction: "top" })
        .addTo(layer);
      bounds.push([userPosition.lat, userPosition.lng]);
    }

    // Harita yalnizca gosterilen bayiler ya da konum degisince yeniden
    // cercevelenir. Secim degisince ya da ayni liste yeniden cizilince
    // ziyaretcinin yakinlastirdigi gorunum korunur.
    const key = `${dealers.map((d) => d.id).join(",")}|${userPosition ? `${userPosition.lat},${userPosition.lng}` : ""}`;
    if (key === fittedRef.current) return;
    fittedRef.current = key;
    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 11 });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 11);
    }
  }

  useEffect(() => {
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dealers, selectedId, userPosition]);

  useEffect(() => {
    if (!selectedId || !mapRef.current) return;
    const dealer = dealers.find((d) => d.id === selectedId);
    if (dealer) mapRef.current.setView([dealer.lat, dealer.lng], 12, { animate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const hasForce = dealers.some((d) => d.forceDealer);
  return (
    <div className={`relative ${className}`}>
      <div ref={containerRef} className="h-full w-full" />
      {hasForce && (
        <div
          data-harita-aciklama
          className="pointer-events-none absolute bottom-2.5 left-2.5 z-[1000] flex items-center gap-3 rounded-[4px] bg-white/95 px-2.5 py-1.5 text-xs font-medium text-zw-ink shadow-sm"
        >
          <span className="flex items-center gap-1.5">
            <span className="leading-none" dangerouslySetInnerHTML={{ __html: dealerPinSvg(true, false, 14) }} />
            {t.dealers.legendForce}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="leading-none" dangerouslySetInnerHTML={{ __html: dealerPinSvg(false, false, 12) }} />
            {t.dealers.legendDealer}
          </span>
        </div>
      )}
    </div>
  );
}
