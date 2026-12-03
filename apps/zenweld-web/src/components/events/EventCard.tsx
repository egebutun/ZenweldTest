"use client";

import { MapPin } from "lucide-react";
import type { ZenweldEvent } from "@zenweld/data";
import { Badge } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { EventLogo } from "./EventLogo";
import { useNow } from "@zenweld/store";
import { useT } from "@/lib/i18n-client";
import { eventWindow } from "./event-dates";

/** Tarih bloğu: gün aralığı üstte, ay ortada, yıl altta. */
function DateBlock({ event }: { event: ZenweldEvent }) {
  const { start, end } = eventWindow(event);

  const month = new Intl.DateTimeFormat("tr-TR", {
    month: "long",
  }).format(start);

  const sameMonth = start.getMonth() === end.getMonth();
  const days = sameMonth
    ? `${start.getDate()} - ${end.getDate()}`
    : `${start.getDate()}.${start.getMonth() + 1} - ${end.getDate()}.${end.getMonth() + 1}`;

  return (
    <div className="flex h-[92px] w-[120px] shrink-0 flex-col items-center justify-center rounded-[4px] bg-zw-ink px-3 text-white">
      <span className="font-display text-xl font-bold leading-none">{days}</span>
      <span className="mt-1 text-[13px] capitalize leading-none text-zw-grey-300">
        {month}
      </span>
      <span className="mt-1 font-display text-lg font-bold leading-none">
        {start.getFullYear()}
      </span>
    </div>
  );
}

export function EventCard({ event }: { event: ZenweldEvent }) {
  const t = useT();

  // useNow: sunucu ciktisi ile tarayicinin ilk cizimi ayni an (derleme ani)
  // ile hesaplanir, sonra gercek saate gecer.
  const now = useNow();
  const { start, end } = eventWindow(event);
  const isNow = now >= start && now <= end;
  const daysLeft = Math.ceil((start.getTime() - now.getTime()) / 86_400_000);
  const isPast = now > end;

  return (
    <div className="flex h-full flex-col rounded-[4px] border border-zw-grey-200 bg-white p-5 transition-shadow hover:shadow-lg">
      {/* Üst şerit: tarih bloğu + etkinlik logosu */}
      <div className="flex items-start justify-between gap-4">
        <DateBlock event={event} />
        <div className="flex h-[92px] min-w-0 flex-1 items-center justify-end">
          {/* Sabit kutu + esit alan: her etkinligin logosu ayni gorsel
              agirlikta gorunur, hicbiri kirpilmaz. */}
          <EventLogo
            src={event.logoUrl}
            title={event.title}
            maxWidth={242}
            maxHeight={86}
            targetArea={11_600}
          />
        </div>
      </div>

      {isPast && (
        <div className="mt-4">
          <Badge tone="grey">{t.events.completed}</Badge>
        </div>
      )}

      {(isNow || daysLeft > 0) && (
        <div className="mt-4">
          <Badge tone={isNow ? "red" : "green"}>
            {isNow
              ? t.events.happeningNow
              : t.events.daysLeft.replace("{days}", String(daysLeft))}
          </Badge>
        </div>
      )}

      <h3 className="mt-4 font-display text-xl font-semibold leading-tight text-zw-ink">
        {event.title}
      </h3>

      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-zw-grey-600">
        {event.summary}
      </p>

      {/* Alt şerit: konum + Detaylar butonu.
          Mekan adlari farkli uzunlukta oldugu icin konum ustte, buton en altta
          duruyor; boylece butonlar tum kartlarda ayni hizada kaliyor. */}
      <div className="mt-auto pt-5">
        <span className="flex items-start gap-1.5 text-sm text-zw-grey-600">
          <MapPin size={15} className="mt-0.5 shrink-0 text-zw-grey-500" />
          {event.venue}
        </span>
        <Link
          href={`/etkinlikler/${event.slug}`}
          className="mt-3 inline-block rounded-[4px] bg-zw-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-zw-red-700"
        >
          {t.events.details}
        </Link>
      </div>
    </div>
  );
}
