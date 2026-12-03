"use client";

import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { ProductImage } from "@zenweld/ui";
import type { Crumb } from "@/lib/catalog";
import { Breadcrumbs } from "./Breadcrumbs";
import Link from "./Link";

/**
 * SAYFA BASLIGI: sitenin tek sayfa basi kalibi.
 *
 * Gri bant; icinde sirasiyla (varsa) konum satiri ya da geri baglantisi,
 * ust bilgi (tarih, durum), baslik, bir satirlik aciklama. Katalog, destek,
 * kurumsal ve icerik sayfalari (liste ve detay) bunu kullanir; sepet, odeme,
 * giris ve Hesabim gibi islem sayfalari bantsiz, ayni boyda bir baslikla
 * acilir. Fotografli surum (image) blog yazisinin basidir.
 *
 * Baslik altindaki metin sutunuyla ayni hizada durur: sayfanin govdesi dar
 * ve ortaliysa (yasal metinler, formlar) ayni siniflar container / inner
 * ile banda da verilir.
 */
export function PageHero({
  title,
  subtitle,
  image,
  breadcrumbs,
  back,
  meta,
  aside,
  keepCase,
  container = "",
  inner = "",
}: {
  title: string;
  subtitle?: ReactNode;
  image?: string;
  /** Katalogdaki konum satiri (Zenweld › Ekipmanlar › …) */
  breadcrumbs?: { trail: Crumb[]; current: string };
  /** Detay sayfasinda listeye donus (← Haberlere Dön) */
  back?: { href: string; label: string };
  /** Basligin ustunde kisa bilgi: tarih, "Tamamlandı" rozeti */
  meta?: ReactNode;
  /** Sagda duran kutu (etkinlik logosu) */
  aside?: ReactNode;
  /** Ozel adlar kendi yazilisiyla (CSS uppercase Turkcede i'yi İ yapar) */
  keepCase?: boolean;
  /** Govdeyle hizalamak icin zw-container'a eklenen sinif (or. "max-w-4xl") */
  container?: string;
  /** Govdeyle hizalamak icin icerigi saran sinif (or. "mx-auto max-w-3xl") */
  inner?: string;
}) {
  if (image) {
    return (
      <section className="relative overflow-hidden bg-zw-ink">
        <ProductImage
          src={image}
          alt={title}
          label={title}
          priority
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-zw-ink via-zw-ink/80 to-transparent" />
        <div className={`zw-container relative py-16 text-white lg:py-24 ${container}`}>
          <div className={inner}>
            <h1 className="max-w-3xl font-display text-4xl font-bold uppercase leading-tight sm:text-5xl">
              {title}
            </h1>
            {subtitle && <p className="mt-4 max-w-2xl text-zw-grey-300">{subtitle}</p>}
          </div>
        </div>
      </section>
    );
  }

  const heading = (
    <>
      {meta && <div className="mb-3 flex flex-wrap items-center gap-3 text-sm text-zw-grey-600">{meta}</div>}
      <h1
        className={`font-display text-4xl font-bold sm:text-5xl ${keepCase ? "" : "uppercase"} ${
          back ? "leading-tight" : ""
        } ${breadcrumbs ? "mt-6" : ""}`}
      >
        {title}
      </h1>
      {subtitle && <p className="mt-3 max-w-2xl text-zw-grey-600">{subtitle}</p>}
    </>
  );

  return (
    <section className="border-b border-zw-grey-200 bg-zw-grey-50">
      {/* Telefonda bant dar: ilk ekranda forma ya da listeye yer kalsin. */}
      <div className={`zw-container ${breadcrumbs ? "pb-10 pt-4" : "py-8 sm:py-12"} ${container}`}>
        <div className={inner}>
          {breadcrumbs && <Breadcrumbs trail={breadcrumbs.trail} current={breadcrumbs.current} />}
          {back && (
            <Link
              href={back.href}
              className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-zw-grey-600 hover:text-zw-red-600"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              {back.label}
            </Link>
          )}
          {aside ? (
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div className="max-w-2xl">{heading}</div>
              {aside}
            </div>
          ) : (
            heading
          )}
        </div>
      </div>
    </section>
  );
}
