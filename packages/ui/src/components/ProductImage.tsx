"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { escapeHtml } from "@zenweld/utils";

/**
 * Urun gorseli.
 *
 * Uzak gorsel (Unsplash vb.) yuklenemezse markali SVG placeholder'a duser —
 * boylece sitede hicbir zaman kirik gorsel gorunmez.
 */

/** Yer tutucuda adin en fazla bu kadar karakteri yazilir. */
const PLACEHOLDER_LABEL_LENGTH = 34;

function placeholderDataUri(label: string): string {
  // Once harf harf kisaltilir, sonra kacirilir: emoji ya da "&amp;" ortadan
  // kesilmez (kesik emoji encodeURIComponent'te hata verir, kesik "&amp;"
  // SVG'yi bozar).
  const safe = escapeHtml(Array.from(label).slice(0, PLACEHOLDER_LABEL_LENGTH).join(""));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f1f2f4"/>
        <stop offset="100%" stop-color="#c9cdd2"/>
      </linearGradient>
    </defs>
    <rect width="800" height="800" fill="url(#g)"/>
    <path d="M300 300 h120 l-84 112 h84 v40 H276 l84-112 h-60 z" fill="#b82429" opacity="0.9"/>
    <text x="400" y="520" text-anchor="middle" font-family="Arial Narrow, Arial, sans-serif" font-size="34" font-weight="700" fill="#2b2f33" letter-spacing="1">ZENWELD</text>
    <text x="400" y="560" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" fill="#6b7178">${safe}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function ProductImage({
  src,
  alt,
  className = "",
  label,
  priority,
  alternates,
  style,
  onReady,
}: {
  src?: string;
  alt: string;
  className?: string;
  label?: string;
  /**
   * Sayfanin en buyuk icerigi olabilecek gorsel (ilk ekranda): hemen ve
   * "once bunu indir" isaretiyle istenir (fetchpriority=high). Digerleri
   * ekrana yaklasinca yuklenir (docs/SEO.md › 18, madde 16).
   */
  priority?: boolean;
  /** src yuklenemezse sirayla denenecek adresler (orn. ayni dosyanin .svg hali). */
  alternates?: string[];
  style?: CSSProperties;
  /** Gorsel yuklendiginde gercek olculeriyle cagrilir (logo olceklemesi icin). */
  onReady?: (size: { width: number; height: number }) => void;
}) {
  const fallback = placeholderDataUri(label ?? alt);
  // .webp desteklemeyen eski tarayicilar icin ayni adin .png/.jpg hali denenir.
  const webpFallbacks =
    src && /\.webp$/i.test(src) ? [src.replace(/\.webp$/i, ".png"), src.replace(/\.webp$/i, ".jpg")] : [];
  const chain = [
    ...(src && src.length > 0 ? [src] : []),
    ...(alternates ?? []),
    ...webpFallbacks,
    fallback,
  ];
  const [index, setIndex] = useState(0);
  const current = chain[Math.min(index, chain.length - 1)];
  const ref = useRef<HTMLImageElement>(null);

  const next = () => setIndex((i) => Math.min(i + 1, chain.length - 1));

  useEffect(() => {
    setIndex(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, alternates?.join("|")]);

  // Gorsel, React hydration tamamlanmadan once hata verdiyse onError tetiklenmez;
  // bu yuzden mount sonrasi durumu elle kontrol ediyoruz.
  useEffect(() => {
    const img = ref.current;
    if (!img) return;
    if (img.complete && img.naturalWidth === 0) next();
    // Onbellekten gelen gorselde onLoad tetiklenmeyebilir; olculeri burada bildir.
    else if (img.complete && img.naturalWidth > 0) {
      onReady?.({ width: img.naturalWidth, height: img.naturalHeight });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={current}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      onError={next}
      onLoad={(e) => {
        const img = e.currentTarget;
        if (img.naturalWidth > 0) {
          onReady?.({ width: img.naturalWidth, height: img.naturalHeight });
        }
      }}
      className={className}
      style={style}
    />
  );
}

export { placeholderDataUri };
