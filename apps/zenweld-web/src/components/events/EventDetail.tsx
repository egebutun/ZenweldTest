"use client";

import { useMemo } from "react";
import { notFound } from "next/navigation";
import { CalendarDays, ExternalLink, MapPin } from "lucide-react";
import { findEventBySlug, findMovedEvent, useDatabase, useNow } from "@zenweld/store";
import { PageHero } from "@/components/common/PageShell";
import { Badge, ProductImage, RichText } from "@zenweld/ui";
import { eventWindow } from "./event-dates";
import { EventLogo } from "./EventLogo";
import { useT } from "@/lib/i18n-client";
import { formatDate } from "@zenweld/utils";
import { eventSeo } from "@/lib/seo";
import { useMovedRedirect, useSeoTitle } from "@/lib/page-seo-client";

export function EventDetail({ slug }: { slug: string }) {
  const t = useT();
  const db = useDatabase();
  const now = useNow();

  const event = useMemo(() => findEventBySlug(slug, db), [db, slug]);
  const moved = useMemo(() => (event ? undefined : findMovedEvent(slug, db)), [event, slug, db]);
  useMovedRedirect(moved && `/etkinlikler/${moved.slug}`);
  useSeoTitle(event && eventSeo(event).title);

  if (!event) {
    if (moved) return null;
    notFound();
  }

  return (
    <>
      {/* Ozel isim: CSS uppercase Turkce yerelde i harfini İ'ye cevirdigi
          icin (RIYADH -> RİYADH) baslik oldugu gibi gosterilir (keepCase). */}
      <PageHero
        title={event.title}
        subtitle={event.summary}
        keepCase
        back={{ href: "/etkinlikler", label: t.events.backToList }}
        meta={
          eventWindow(event).end < now && (
            <>
              <Badge tone="grey">{t.events.completed}</Badge>
              <span data-etkinlik-bitti>{t.events.endedOn.replace("{date}", formatDate(event.endDate))}</span>
            </>
          )
        }
        aside={
          /* Kutu logonun etrafini sarar (fit="hug"): yanlarda artik
             bos beyaz alan kalmiyor. Yukseklik sabit oldugu icin butun
             etkinliklerde ayni cizgide duruyor. */
          <EventLogo
            src={event.logoUrl}
            title={event.title}
            maxWidth={320}
            maxHeight={120}
            targetArea={20_000}
            fit="hug"
            className="rounded-zw border border-zw-grey-200 bg-white"
          />
        }
      />

      <div className="zw-container py-10">
        <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
          <div>
            <RichText source={event.description} />

            {event.images.length > 0 && (
              <div className="mt-10">
                <h2 className="mb-4 font-display text-2xl font-bold uppercase">
                  {t.events.gallery}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {event.images.map((img, i) => (
                    <div
                      key={i}
                      className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-zw bg-zw-grey-100"
                    >
                      <ProductImage
                        src={img}
                        alt={`${event.title} — ${i + 1}`}
                        label={event.title}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <aside className="h-fit rounded-zw border border-zw-grey-200 p-5">
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-zw-grey-500">
                  <CalendarDays size={14} />
                  {t.events.dates}
                </dt>
                <dd className="mt-1 font-semibold">
                  {formatDate(event.startDate)} — {formatDate(event.endDate)}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-zw-grey-500">
                  <MapPin size={14} />
                  {t.events.venue}
                </dt>
                <dd className="mt-1 font-semibold">{event.venue}</dd>
                <dd className="text-zw-grey-500">
                  {event.city} · {event.country}
                </dd>
              </div>
              {event.websiteUrl && (
                <a
                  href={event.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-zw-red-600 hover:underline"
                >
                  <ExternalLink size={15} />
                  {t.events.website}
                </a>
              )}
            </dl>
          </aside>
        </div>
      </div>
    </>
  );
}
