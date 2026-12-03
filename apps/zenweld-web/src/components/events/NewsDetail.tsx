"use client";

import { useMemo } from "react";
import { notFound } from "next/navigation";
import { findMovedNews, findNewsBySlug, listNews, useDatabase } from "@zenweld/store";
import Link from "@/components/common/Link";
import { PageHero } from "@/components/common/PageShell";
import { ProductImage, RichText } from "@zenweld/ui";
import { useT } from "@/lib/i18n-client";
import { formatDate } from "@zenweld/utils";
import { newsSeo } from "@/lib/seo";
import { useMovedRedirect, useSeoTitle } from "@/lib/page-seo-client";

export function NewsDetail({ slug }: { slug: string }) {
  const t = useT();
  const db = useDatabase();

  const item = useMemo(() => findNewsBySlug(slug, db), [db, slug]);
  const others = useMemo(
    () => listNews(db).filter((n) => n.id !== item?.id).slice(0, 3),
    [db, item],
  );
  const moved = useMemo(() => (item ? undefined : findMovedNews(slug, db)), [item, slug, db]);
  useMovedRedirect(moved && `/haberler/${moved.slug}`);
  useSeoTitle(item && newsSeo(item).title);

  if (!item) {
    if (moved) return null;
    notFound();
  }

  return (
    <article>
      <PageHero
        title={item.title}
        subtitle={item.summary}
        back={{ href: "/haberler", label: t.news.backToList }}
        meta={<time dateTime={item.publishedAt}>{formatDate(item.publishedAt)}</time>}
      />
      <div className="zw-container py-10">

      {/* Sabit en-boy orani yok: afis, yatay fotograf, dikey fotograf —
          hepsi kendi oraninda tam gorunur. Onceden 21/9 kutuya object-cover
          ile basiliyordu ve afislerin alt/ust kismi (tarih, telefon, adres)
          kirpiliyordu. */}
      <div className="max-w-4xl overflow-hidden rounded-zw bg-zw-grey-100">
        <ProductImage
          src={item.coverUrl}
          alt={item.title}
          label={item.title}
          priority
          className="h-auto w-full"
        />
      </div>

      <RichText source={item.body} className="mt-8" />

      {/* Fotograf galerisi — etkinlik detay sayfasindakiyle ayni duzen. */}
      {item.images.length > 0 && (
        <div className="mt-10 max-w-4xl">
          <h2 className="mb-4 font-display text-2xl font-bold uppercase">
            {t.events.gallery}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {item.images.map((img, i) => (
              <div
                key={i}
                className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-zw bg-zw-grey-100"
              >
                <ProductImage
                  src={img}
                  alt={`${item.title} — ${i + 1}`}
                  label={item.title}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {others.length > 0 && (
        <div className="mt-14">
          <h2 className="mb-6 font-display text-2xl font-bold uppercase">{t.news.related}</h2>
          <div className="grid gap-6 sm:grid-cols-3">
            {others.map((n) => (
              <Link
                key={n.id}
                href={`/haberler/${n.slug}`}
                className="group overflow-hidden rounded-zw border border-zw-grey-200"
              >
                <div className="flex aspect-[16/9] items-center justify-center overflow-hidden bg-zw-grey-100">
                  <ProductImage
                    src={n.coverUrl}
                    alt={n.title}
                    label={n.title}
                    className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-display text-lg font-semibold leading-tight group-hover:text-zw-red-600">
                    {n.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
      </div>
    </article>
  );
}
