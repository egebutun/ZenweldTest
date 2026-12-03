"use client";

import { useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import { POSTS_PER_PAGE, pageCount, pageItems } from "@zenweld/data";
import { listEvents, useDatabase, useNow } from "@zenweld/store";
import { Button, EmptyState, FormRow, Select } from "@zenweld/ui";
import { EmptyPage, Pager } from "@/components/common/Pager";
import { EventCard } from "./EventCard";
import { eventWindow } from "./event-dates";
import { useT } from "@/lib/i18n-client";

type StatusFilter = "" | "upcoming" | "past";

/**
 * Etkinlik listesi.
 *
 * Tum etkinlikler tek bir izgarada listelenir; yaklasan/gecmis ayrimi
 * baslik yerine filtre olarak sunulur. Varsayilan siralama tarihe gore
 * yeniden eskiye dogrudur.
 *
 * Sayfa basina 12 etkinlik; sonraki sayfalar /etkinlikler/sayfa/<n>
 * (K-124). Filtre ya da siralama secilince eslesen etkinliklerin hepsi tek
 * listede gosterilir.
 */
export function EventList({ page = 1 }: { page?: number }) {
  const t = useT();
  const db = useDatabase();

  const [status, setStatus] = useState<StatusFilter>("");
  const [country, setCountry] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");

  const all = useMemo(() => listEvents(db), [db]);

  const countries = useMemo(
    () =>
      Array.from(new Set(all.map((e) => e.country))).sort((a, b) =>
        a.localeCompare(b, "tr"),
      ),
    [all],
  );

  const now = useNow();
  const events = useMemo(() => {
    // Son gunu bitene kadar (23:59) etkinlik yaklasan/devam eden sayilir.
    return all
      .filter((e) => {
        if (country && e.country !== country) return false;
        if (status === "upcoming") return eventWindow(e).end >= now;
        if (status === "past") return eventWindow(e).end < now;
        return true;
      })
      .sort((a, b) =>
        sort === "newest"
          ? b.startDate.localeCompare(a.startDate)
          : a.startDate.localeCompare(b.startDate),
      );
  }, [all, country, status, sort, now]);

  const hasFilter = Boolean(status || country);
  // Hiç yaklaşan etkinlik yokken liste geçmiş etkinliklerle dolu: bunu söyle.
  const noUpcoming = all.length > 0 && all.every((e) => eventWindow(e).end < now);
  // Varsayilan gorunum sayfalanir; filtre ya da siralama secilince hepsi.
  const paged = !hasFilter && sort === "newest";
  const shown = paged ? pageItems(events, page, POSTS_PER_PAGE) : events;
  const clearFilters = () => {
    setStatus("");
    setCountry("");
  };

  return (
    <div className="zw-container py-10">
      <h1 className="font-display text-4xl font-bold uppercase sm:text-5xl">
        {t.events.title}
      </h1>
      <p className="mt-3 max-w-3xl text-zw-grey-600">{t.events.subtitle}</p>

      {/* Filtreler */}
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <FormRow label={t.events.status}>
          <Select value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}>
            <option value="">{t.events.allStatus}</option>
            <option value="upcoming">{t.events.upcoming}</option>
            <option value="past">{t.events.past}</option>
          </Select>
        </FormRow>
        <FormRow label={t.events.country}>
          <Select value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="">{t.events.allCountries}</option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </FormRow>
        <FormRow label={t.events.sort}>
          <Select value={sort} onChange={(e) => setSort(e.target.value as "newest" | "oldest")}>
            <option value="newest">{t.events.sortNewest}</option>
            <option value="oldest">{t.events.sortOldest}</option>
          </Select>
        </FormRow>
      </div>

      {noUpcoming && status !== "upcoming" && (
        <p className="mt-6 text-zw-grey-700" data-etkinlik-yaklasan-yok>
          {t.events.noUpcomingNote}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="rounded-[4px] bg-zw-grey-100 px-3 py-1.5 text-sm text-zw-grey-600">
          {t.events.count.replace("{count}", String(events.length))}
        </span>
        {hasFilter && (
          <button
            onClick={clearFilters}
            className="text-sm font-semibold uppercase text-zw-red-600 hover:underline"
          >
            {t.events.clear}
          </button>
        )}
      </div>

      {paged && page > 1 && shown.length === 0 ? (
        <EmptyPage basePath="/etkinlikler" />
      ) : events.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            icon={<CalendarDays size={40} />}
            title={status === "upcoming" ? t.events.emptyUpcoming : t.events.empty}
            text={status === "upcoming" ? t.events.emptyUpcomingText : undefined}
            action={hasFilter ? <Button onClick={clearFilters}>{t.events.clear}</Button> : undefined}
          />
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </div>
      )}
      {paged && <Pager page={page} pageCount={pageCount(events.length, POSTS_PER_PAGE)} basePath="/etkinlikler" />}
    </div>
  );
}
