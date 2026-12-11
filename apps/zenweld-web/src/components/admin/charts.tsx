"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AlertCircle, ArrowDownRight, ArrowUpRight, ChevronRight, Minus } from "lucide-react";
import Link from "@/components/common/Link";
import type { Bin } from "@/lib/admin-stats";

/**
 * PANEL GRAFIKLERI (yonetim paneli ana sayfasi)
 *
 * Kutuphane kullanmadan, duz SVG/HTML. Kurallar:
 * - Tek serili grafik tek renk (VIZ.s1); 2-3 seri sabit sirayla s1, s2, s3.
 *   Renkler renk korlugu testinden gecirildi; s3 (aqua) acik zeminde dusuk
 *   kontrastli oldugu icin kullanildigi yerde degerler yaziyla da gorunur.
 * - Onceki donem gri cizgidir (VIZ.prev); lejantta adiyla yazar.
 * - Ince cubuklar (en fazla 24px), uc kismi 4px yuvarlak, taban duz.
 * - Ustune gelince / klavyeyle odaklaninca ipucu kutusu acilir.
 * - Yazilar seri rengini almaz; renk yanindaki isarette durur. Yesil ve
 *   kirmizi yalnizca iyi / kotu degisimi gosterir (okla birlikte).
 */

export const VIZ = {
  s1: "#2a78d6",
  s2: "#eb6834",
  s3: "#1baf7a",
  /** Onceki donem */
  prev: "#949aa1",
  /** Vurgulanmayan cubuklar */
  muted: "#c9cdd2",
  grid: "#e2e5e8",
  tick: "#6b7178",
  surface: "#ffffff",
  hover: "#f1f2f4",
};

const compact = new Intl.NumberFormat("tr-TR", { notation: "compact", maximumFractionDigits: 1 });
const formatCompact = (n: number) => compact.format(n);
export const formatMoneyCompact = (n: number) => `₺${compact.format(n)}`;
const percent = new Intl.NumberFormat("tr-TR", { style: "percent", maximumFractionDigits: 0 });
export const formatPercent = (n: number) => percent.format(n);
const decimal = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
export const formatNumber = (n: number) => decimal.format(n);

/** Dakika: "45 dk", "4 sa 40 dk", "3,5 gün". */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)} dk`;
  if (minutes < 24 * 60) {
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes % 60);
    return m ? `${h} sa ${m} dk` : `${h} sa`;
  }
  return `${decimal.format(minutes / (24 * 60))} gün`;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => entry && setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** 0'dan baslayan, yuvarlak degerli eksen cizgileri. Adet verisinde adim en az 1. */
function niceTicks(max: number, integer: boolean, count = 4): number[] {
  if (max <= 0) return [0, 1];
  const raw = integer ? Math.max(1, max / count) : max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = (integer ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10]).map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let v = 0; v < max + step * 0.999; v += step) ticks.push(Math.round(v * 100) / 100);
  return ticks;
}

/** Ustu 4px yuvarlak, tabani duz cubuk */
function columnPath(x: number, y: number, w: number, h: number, round: boolean) {
  if (h <= 0) return "";
  const r = round ? Math.min(4, h, w / 2) : 0;
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

const tabular = { fontVariantNumeric: "tabular-nums" } as const;

/** Serinin bir kutudaki degeri: seriler kutu (gun, hafta...) sayisi kadar deger tasir. */
const valueAt = (values: readonly number[], i: number) => values[i] ?? 0;

/* ------------------------------------------------------------------ */
/* Ipucu                                                               */
/* ------------------------------------------------------------------ */

interface TipRow {
  value: string;
  label: string;
  color?: string;
  /** Renk isareti: cizgi (cizgi grafik) veya kare (cubuk) */
  mark?: "line" | "box";
}

function Tooltip({ title, rows, x, y, containerWidth }: { title: string; rows: TipRow[]; x: number; y: number; containerWidth: number }) {
  // Sag kenara yakinsa kutu imlecin soluna acilir.
  const flip = x > containerWidth - 200;
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-10 min-w-40 rounded-[4px] border border-zw-grey-200 bg-white px-3 py-2 text-xs shadow-lg"
      style={{ left: x, top: y, transform: `translate(${flip ? "calc(-100% - 12px)" : "12px"}, -50%)` }}
    >
      <div className="mb-1 text-zw-grey-500">{title}</div>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2 py-0.5">
          {r.color && (
            <span className={r.mark === "box" ? "h-2.5 w-2.5 rounded-[2px]" : "h-0.5 w-3 rounded-full"} style={{ background: r.color }} />
          )}
          <span className="font-semibold text-zw-ink" style={tabular}>
            {r.value}
          </span>
          <span className="text-zw-grey-500">{r.label}</span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Kart ve lejant                                                      */
/* ------------------------------------------------------------------ */

/** Panonun bir bolumu: baslik (cumle duzeninde), kisa aciklama, sagda baglanti. */
export function ChartCard({
  title,
  subtitle,
  action,
  children,
  className = "",
  id,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Testler ve baglantilar icin (data-pano-karti) */
  id?: string;
}) {
  return (
    <section data-pano-karti={id} className={`min-w-0 rounded-[4px] border border-zw-grey-200 bg-white p-5 ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-semibold leading-tight text-zw-ink">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[13px] text-zw-grey-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Kartin sagindaki "Tümü" baglantisi. */
export function CardLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex shrink-0 items-center gap-0.5 text-[13px] font-semibold text-zw-grey-600 hover:text-zw-ink">
      {children}
      <ChevronRight size={14} />
    </Link>
  );
}

export function Legend({ items }: { items: { label: string; color: string; value?: string; mark?: "line" | "box" }[] }) {
  return (
    <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-zw-grey-600">
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-1.5">
          <span className={i.mark === "line" ? "h-0.5 w-3.5 rounded-full" : "h-2.5 w-2.5 rounded-[2px]"} style={{ background: i.color }} />
          {i.label}
          {i.value && (
            <span className="font-semibold text-zw-ink" style={tabular}>
              {i.value}
            </span>
          )}
        </span>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Ozet seridi: deger, onceki doneme gore degisim, kucuk cizgi          */
/* ------------------------------------------------------------------ */

/** Kucuk cizgi: donem dilimlerindeki degerler; son nokta isaretli. */
function Sparkline({ values, width = 84, height = 26 }: { values: number[]; width?: number; height?: number }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 0);
  const pad = 3;
  const x = (i: number) => pad + (i / (values.length - 1)) * (width - pad * 2);
  const y = (v: number) => height - pad - (max > 0 ? (v / max) * (height - pad * 2) : 0);
  const last = values.length - 1;
  return (
    <svg width={width} height={height} aria-hidden className="shrink-0 overflow-visible">
      <polyline
        points={values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
        fill="none"
        stroke={VIZ.s1}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={x(last)} cy={y(valueAt(values, last))} r={2.5} fill={VIZ.s1} />
    </svg>
  );
}

type DeltaMode = "percent" | "points";

/**
 * Onceki doneme gore degisim. percent: yuzde degisim (onceki 0 ya da yoksa
 * gosterilmez); points: iki oranin farki (yuzde puan). better: artis iyi
 * mi kotu mu (sure, iade orani gibi degerlerde artis kotudur; maliyet gibi
 * degerlerde ikisi de degil).
 */
function Delta({
  value,
  prev,
  mode = "percent",
  better = "up",
  format,
}: {
  value: number | null;
  prev: number | null;
  mode?: DeltaMode;
  /** none: degisim iyi ya da kotu sayilmaz (gri) */
  better?: "up" | "down" | "none";
  /** Onceki degerin yazilisi */
  format: (n: number) => string;
}) {
  if (value === null || prev === null || (mode === "percent" && prev === 0)) {
    return <span className="text-xs text-zw-grey-500">Önceki dönemde kayıt yok</span>;
  }
  const change = mode === "percent" ? (value - prev) / prev : value - prev;
  const flat = Math.abs(change) < 0.005;
  const up = !flat && change > 0;
  const good = flat || better === "none" ? null : (better === "up") === up;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  const text = mode === "percent" ? formatPercent(Math.abs(change)) : `${formatNumber(Math.abs(change) * 100)} puan`;
  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs" data-degisim={flat ? "ayni" : up ? "artti" : "azaldi"}>
      <span
        className={`inline-flex items-center gap-0.5 font-semibold ${
          good === null ? "text-zw-grey-600" : good ? "text-zw-success" : "text-zw-red-600"
        }`}
        style={tabular}
      >
        <Icon size={14} aria-hidden />
        <span className="sr-only">{flat ? "Değişmedi" : up ? "Arttı" : "Azaldı"}: </span>
        {flat ? "Aynı" : text}
      </span>
      <span className="text-zw-grey-500" style={tabular}>
        önceki {format(prev)}
      </span>
    </span>
  );
}

interface KpiProps {
  /** Testler icin (data-kpi) */
  id: string;
  label: string;
  value: string;
  /** Aciklama: etiketin uzerine gelince */
  hint?: string;
  delta?: Omit<Parameters<typeof Delta>[0], "format"> & { format: (n: number) => string };
  spark?: number[];
  /** Tarihten bagimsiz, su anki durum (degisim yerine yazar) */
  now?: string;
  /** Islem bekleyen: deger sifirdan buyukse uyari isareti */
  alert?: boolean;
  href?: string;
}

function KpiBody({ label, value, hint, delta, spark, now, alert }: KpiProps) {
  return (
    <>
      <div className="flex items-start gap-1.5 text-[13px] leading-tight text-zw-grey-600" title={hint}>
        <span className="line-clamp-2">{label}</span>
        {alert && <AlertCircle size={14} className="shrink-0 text-amber-600" aria-label="İşlem bekliyor" />}
      </div>
      <div className="mt-1.5 flex items-end justify-between gap-3">
        <span data-kpi-degeri className="font-display text-[26px] font-bold leading-none text-zw-ink sm:text-[32px]">
          {value}
        </span>
        {spark && (
          <span className="hidden sm:block">
            <Sparkline values={spark} />
          </span>
        )}
      </div>
      <div className="mt-2 min-h-4">
        {delta ? <Delta {...delta} /> : now ? <span className="text-xs text-zw-grey-500">{now}</span> : null}
      </div>
    </>
  );
}

/** Ozet kutusu; seridin bir hucresi. */
export function Kpi(props: KpiProps) {
  const cls = "block min-w-0 bg-white px-3 py-3.5 sm:px-5 sm:py-4";
  return props.href ? (
    <Link href={props.href} data-kpi={props.id} className={`${cls} transition-colors hover:bg-zw-grey-50`}>
      <KpiBody {...props} />
    </Link>
  ) : (
    <div data-kpi={props.id} className={cls}>
      <KpiBody {...props} />
    </div>
  );
}

/**
 * Ozet seridi: kutular tek bir cerceve icinde, aralarinda ince cizgi
 * (gap-px + gri zemin). columns: genis ekrandaki sutun sayisi.
 */
export function KpiStrip({ children, columns }: { children: ReactNode; columns: 3 | 4 | 6 }) {
  const lg = { 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 6: "lg:grid-cols-3 2xl:grid-cols-6" }[columns];
  return <div className={`grid grid-cols-2 gap-px overflow-hidden rounded-[4px] border border-zw-grey-200 bg-zw-grey-200 ${lg}`}>{children}</div>;
}

/* ------------------------------------------------------------------ */
/* Zaman grafigi: sutun (yigilmis olabilir) veya cizgi; onceki donem    */
/* ------------------------------------------------------------------ */

interface TimeSeries {
  key: string;
  label: string;
  color: string;
  values: number[];
}

export function TimeChart({
  kind,
  bins,
  series,
  compare,
  format,
  axisFormat = formatCompact,
  extraTip,
  integer = false,
  height = 240,
  label,
}: {
  kind: "columns" | "lines";
  bins: Bin[];
  series: TimeSeries[];
  /** Onceki donem: gri cizgi (ayni eksende, ayni birimde) */
  compare?: { label: string; values: number[] };
  format: (n: number) => string;
  axisFormat?: (n: number) => string;
  /** Ipucuna eklenecek satirlar (orn. siparis sayisi) */
  extraTip?: (i: number) => TipRow[];
  /** Adet verisi: eksende kusurat yok */
  integer?: boolean;
  height?: number;
  /** Ekran okuyucu icin grafigin adi */
  label: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const n = bins.length;
  const totals = bins.map((_, i) =>
    kind === "columns" ? series.reduce((s, x) => s + valueAt(x.values, i), 0) : Math.max(...series.map((x) => valueAt(x.values, i))),
  );
  const ticks = niceTicks(Math.max(...totals, ...(compare?.values ?? []), 0), integer);
  const max = ticks[ticks.length - 1] || 1;

  // Sol bosluk en uzun eksen etiketine gore
  const left = Math.max(28, Math.max(...ticks.map((t) => axisFormat(t).length)) * 6.6 + 14);
  const right = 8;
  const top = 12;
  const bottom = 24;
  const plotW = Math.max(0, width - left - right);
  const plotH = height - top - bottom;
  const band = n ? plotW / n : 0;
  const barW = Math.max(2, Math.min(24, band * 0.62));
  const y = (v: number) => top + plotH - (v / max) * plotH;
  const cx = (i: number) => left + band * i + band / 2;
  const labelEvery = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(plotW / 52))));

  const tipRows = (i: number): TipRow[] => [
    ...series.map((s) => ({
      value: format(valueAt(s.values, i)),
      label: s.label,
      color: s.color,
      mark: kind === "lines" ? ("line" as const) : ("box" as const),
    })),
    ...(compare ? [{ value: format(valueAt(compare.values, i)), label: compare.label, color: VIZ.prev, mark: "line" as const }] : []),
    ...(extraTip ? extraTip(i) : []),
  ];
  const line = (values: number[]) => values.map((v, i) => `${cx(i)},${y(v)}`).join(" ");

  return (
    <div ref={ref} className="relative" onPointerLeave={() => setHover(null)}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={label}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={left} x2={width - right} y1={y(t)} y2={y(t)} stroke={VIZ.grid} strokeWidth={1} />
              <text x={left - 8} y={y(t)} textAnchor="end" dominantBaseline="middle" fontSize={11} fill={VIZ.tick} style={tabular}>
                {axisFormat(t)}
              </text>
            </g>
          ))}

          {hover !== null &&
            (kind === "columns" ? (
              <rect x={left + band * hover} y={top} width={band} height={plotH} fill={VIZ.hover} />
            ) : (
              <line x1={cx(hover)} x2={cx(hover)} y1={top} y2={top + plotH} stroke={VIZ.muted} strokeWidth={1} />
            ))}

          {kind === "columns" &&
            bins.map((_, i) => {
              let acc = 0;
              const visible = series.filter((s) => valueAt(s.values, i) > 0);
              return (
                <g key={i}>
                  {visible.map((s, k) => {
                    const v = valueAt(s.values, i);
                    const y0 = y(acc);
                    acc += v;
                    const y1 = y(acc);
                    // Ust uste binen dilimler arasinda 2px bosluk
                    const gap = k > 0 ? 2 : 0;
                    return <path key={s.key} d={columnPath(cx(i) - barW / 2, y1, barW, Math.max(0, y0 - y1 - gap), k === visible.length - 1)} fill={s.color} />;
                  })}
                </g>
              );
            })}

          {compare && (
            <g>
              <polyline points={line(compare.values)} fill="none" stroke={VIZ.prev} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              {hover !== null && <circle cx={cx(hover)} cy={y(valueAt(compare.values, hover))} r={4} fill={VIZ.prev} stroke={VIZ.surface} strokeWidth={2} />}
            </g>
          )}

          {kind === "lines" &&
            series.map((s) => (
              <g key={s.key}>
                <polyline points={line(s.values)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                {[hover ?? n - 1].map((i) => (
                  <circle key={i} cx={cx(i)} cy={y(valueAt(s.values, i))} r={4} fill={s.color} stroke={VIZ.surface} strokeWidth={2} />
                ))}
              </g>
            ))}

          {bins.map((b, i) =>
            i % labelEvery === 0 ? (
              <text key={i} x={cx(i)} y={height - 6} textAnchor="middle" fontSize={11} fill={VIZ.tick}>
                {b.label}
              </text>
            ) : null,
          )}

          {/* Isaretleme alanlari: tum dilim, cubuktan genis */}
          {bins.map((b, i) => (
            <rect
              key={i}
              x={left + band * i}
              y={top}
              width={band}
              height={plotH}
              fill="transparent"
              tabIndex={0}
              aria-label={`${b.longLabel}: ${tipRows(i)
                .map((r) => `${r.label} ${r.value}`)
                .join(", ")}`}
              onPointerEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              // Odak cubugun vurgusuyla gorunur; genel odak cercevesi almaz (theme.css).
              data-own-focus=""
              className="outline-none"
            />
          ))}
        </svg>
      )}
      {hover !== null && <Tooltip title={bins[hover]?.longLabel ?? ""} rows={tipRows(hover)} x={cx(hover)} y={top + plotH / 2} containerWidth={width} />}
    </div>
  );
}

/** Zaman grafiginin tablo hali (ipucuna bakmadan tum degerler). */
export function TimeTable({ bins, columns }: { bins: Bin[]; columns: { label: string; values: string[] }[] }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-xs font-semibold text-zw-grey-600 hover:text-zw-ink">Tablo olarak göster</summary>
      <div className="mt-2 max-h-64 overflow-auto rounded-[4px] border border-zw-grey-200">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-zw-grey-50 text-left text-zw-grey-600">
            <tr>
              <th className="px-3 py-2 font-semibold">Dönem</th>
              {columns.map((c) => (
                <th key={c.label} className="px-3 py-2 text-right font-semibold">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zw-grey-100" style={tabular}>
            {bins.map((b, i) => (
              <tr key={i}>
                <td className="px-3 py-1.5">{b.longLabel}</td>
                {columns.map((c) => (
                  <td key={c.label} className="px-3 py-1.5 text-right">
                    {c.values[i]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/* ------------------------------------------------------------------ */
/* Yatay cubuk listesi                                                 */
/* ------------------------------------------------------------------ */

interface BarRow {
  key: string;
  label: string;
  value: number;
  /** Cubugun sagindaki yazi */
  display: string;
  /** Etiketin altindaki ek bilgi (orn. "12 adet") */
  detail?: string;
  /** false ise gri (vurgulanmaz) */
  emphasis?: boolean;
  /** Etiketin yanindaki rozet */
  badge?: ReactNode;
}

export function BarList({ rows, empty = "Bu dönemde kayıt yok.", id }: { rows: BarRow[]; empty?: string; id?: string }) {
  const max = Math.max(...rows.map((r) => r.value), 0);
  if (rows.length === 0 || max === 0) return <Empty text={empty} />;

  return (
    <ul className="space-y-2.5" data-cubuk-listesi={id}>
      {rows.map((r) => (
        <li key={r.key} data-satir={r.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate text-zw-grey-700" title={r.label}>
                {r.label}
              </span>
              {r.badge}
            </span>
            <span className="shrink-0 text-right">
              <span className="font-semibold text-zw-ink" style={tabular}>
                {r.display}
              </span>
              {r.detail && (
                <span className="ml-2 text-xs text-zw-grey-500" style={tabular}>
                  {r.detail}
                </span>
              )}
            </span>
          </div>
          <div className="mt-1 h-2 rounded-r-[4px] bg-zw-grey-100">
            {r.value > 0 && (
              <div
                className="h-full rounded-r-[4px]"
                style={{ width: `${Math.max(1.5, (r.value / max) * 100)}%`, background: r.emphasis === false ? VIZ.muted : VIZ.s1 }}
              />
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="py-6 text-center text-sm text-zw-grey-500">{text}</p>;
}

/* ------------------------------------------------------------------ */
/* Oran cubugu (butunun parcalari)                                     */
/* ------------------------------------------------------------------ */

export function ShareBar({
  parts,
  empty = "Bu dönemde kayıt yok.",
}: {
  parts: { key: string; label: string; value: number; color: string; detail: string }[];
  empty?: string;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const total = parts.reduce((s, p) => s + p.value, 0);
  if (total === 0) return <Empty text={empty} />;
  const visible = parts.filter((p) => p.value > 0);

  return (
    <div>
      <div className="relative flex h-4 gap-[2px]">
        {visible.map((p, i) => (
          <div
            key={p.key}
            tabIndex={0}
            aria-label={`${p.label}: ${p.detail}`}
            onPointerEnter={() => setHover(p.key)}
            onPointerLeave={() => setHover(null)}
            onFocus={() => setHover(p.key)}
            onBlur={() => setHover(null)}
            // Odak dilimin vurgusuyla gorunur; genel odak cercevesi almaz (theme.css).
            data-own-focus=""
            className={`h-full outline-none transition-opacity ${i === 0 ? "rounded-l-[4px]" : ""} ${i === visible.length - 1 ? "rounded-r-[4px]" : ""} ${
              hover && hover !== p.key ? "opacity-60" : ""
            }`}
            style={{ width: `${(p.value / total) * 100}%`, background: p.color }}
          />
        ))}
      </div>
      <ul className="mt-4 space-y-2.5 text-sm">
        {parts.map((p) => (
          <li key={p.key} className={`flex items-start gap-2 rounded-[4px] px-1 ${hover === p.key ? "bg-zw-grey-50" : ""}`}>
            <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ background: p.color }} />
            <span className="min-w-0 flex-1">
              <span className="block text-zw-grey-700">{p.label}</span>
              <span className="block text-xs text-zw-grey-500" style={tabular}>
                {p.detail}
              </span>
            </span>
            <span className="font-semibold text-zw-ink" style={tabular}>
              {formatPercent(p.value / total)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tablo                                                               */
/* ------------------------------------------------------------------ */

interface Column<T> {
  key: string;
  label: string;
  align?: "left" | "right";
  render: (row: T) => ReactNode;
  /** Dar ekranda gizlenir */
  wide?: boolean;
}

/** Kucuk veri tablosu; limit verilirse fazlasi "Tümünü göster" ile acilir. */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  empty = "Bu dönemde kayıt yok.",
  limit,
  id,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  empty?: string;
  limit?: number;
  id?: string;
}) {
  const [all, setAll] = useState(false);
  if (rows.length === 0) return <Empty text={empty} />;
  const shown = limit && !all ? rows.slice(0, limit) : rows;
  const cell = (c: Column<T>) => `px-3 py-2 ${c.align === "right" ? "text-right" : "text-left"} ${c.wide ? "hidden md:table-cell" : ""}`;
  return (
    <div data-tablo={id}>
      <div className="-mx-5 overflow-x-auto px-5">
        <table className="w-full min-w-[28rem] text-sm">
          <thead>
            <tr className="border-b border-zw-grey-200 text-xs text-zw-grey-500">
              {columns.map((c) => (
                <th key={c.key} scope="col" className={`${cell(c)} font-semibold first:pl-0 last:pr-0`}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zw-grey-100" style={tabular}>
            {shown.map((r) => (
              <tr key={rowKey(r)} data-satir={rowKey(r)}>
                {columns.map((c) => (
                  <td key={c.key} className={`${cell(c)} first:pl-0 last:pr-0`}>
                    {c.render(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {limit && rows.length > limit && (
        <button type="button" onClick={() => setAll(!all)} className="mt-3 text-xs font-semibold text-zw-grey-600 hover:text-zw-ink">
          {all ? "Daha az göster" : `Tümünü göster (${rows.length})`}
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Islem bekleyenler                                                   */
/* ------------------------------------------------------------------ */

export function ActionList({ items }: { items: { key: string; label: string; count: number; href: string }[] }) {
  return (
    <ul className="divide-y divide-zw-grey-100" data-islem-bekleyenler>
      {items.map((i) => (
        <li key={i.key}>
          <Link
            href={i.href}
            data-bekleyen={i.key}
            className="group flex items-center gap-3 py-2.5 text-sm"
          >
            <span className={`h-2 w-2 shrink-0 rounded-full ${i.count > 0 ? "bg-amber-500" : "bg-zw-grey-200"}`} aria-hidden />
            <span className={`min-w-0 flex-1 truncate ${i.count > 0 ? "text-zw-ink" : "text-zw-grey-500"} group-hover:underline`}>{i.label}</span>
            <span className={`font-semibold ${i.count > 0 ? "text-zw-ink" : "text-zw-grey-400"}`} style={tabular} data-sayi>
              {i.count}
            </span>
            <ChevronRight size={14} className="shrink-0 text-zw-grey-400" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Kucuk sayi kutusu (kart icinde): etiket ve deger. */
export function MiniStat({ label, value, hint, id }: { label: string; value: string; hint?: string; id?: string }) {
  return (
    <div className="min-w-0" data-mini={id}>
      <div className="text-xs leading-tight text-zw-grey-500" title={hint}>
        {label}
      </div>
      <div className="mt-0.5 font-display text-2xl font-bold leading-tight text-zw-ink" data-deger>
        {value}
      </div>
    </div>
  );
}
