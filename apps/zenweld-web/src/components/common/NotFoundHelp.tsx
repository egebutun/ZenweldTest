"use client";

import { Search } from "lucide-react";
import { useDatabase } from "@zenweld/store";
import { Button } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { LinkTiles } from "@/components/common/LinkTiles";
import { groupCategories, categoryHref, sectionGroups } from "@/lib/catalog";
import { useT } from "@/lib/i18n-client";

/**
 * 404 sayfasının içeriği: arama kutusu, ekipman kategorileri ve destek
 * kısayolları. Kategoriler sitenin verisinden okunur (panelde değişince
 * burada da değişir), bu yüzden istemci bileşenidir.
 */
export function NotFoundHelp() {
  const t = useT();
  const db = useDatabase();
  const categories = sectionGroups("ekipmanlar", db.categoryGroups)
    .flatMap((g) => groupCategories(g, db.categories))
    .map((c) => ({ href: categoryHref(c), label: c.name }));

  return (
    <div className="zw-container py-16 sm:py-24">
      <div className="text-center">
        <div className="font-display text-7xl font-bold text-zw-red-600">404</div>
        <h1 className="mt-4 font-display text-3xl font-bold uppercase">Sayfa bulunamadı</h1>
        <p className="mx-auto mt-2 max-w-xl text-zw-grey-600">{t.nextSteps.notFoundText}</p>

        {/* Düz GET formu: betik yüklenmeden de çalışır. */}
        <form action="/arama" method="get" role="search" className="mx-auto mt-8 flex max-w-xl gap-2 text-left">
          <label htmlFor="notfound-q" className="sr-only">
            {t.nextSteps.notFoundSearchLabel}
          </label>
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zw-grey-500" />
            <input
              id="notfound-q"
              name="q"
              type="search"
              placeholder={t.search.placeholder}
              className="h-12 w-full rounded-[4px] border border-zw-grey-500 pl-10 pr-4 text-base outline-none placeholder:text-zw-grey-500 focus:border-zw-ink focus:ring-1 focus:ring-zw-ink sm:text-sm"
            />
          </div>
          <Button type="submit" size="lg">
            {t.common.search}
          </Button>
        </form>
      </div>

      <div className="mx-auto mt-12 max-w-4xl">
        {categories.length > 0 && (
          <section>
            <h2 className="mb-4 font-display text-2xl font-bold uppercase">{t.nextSteps.notFoundCategories}</h2>
            <LinkTiles links={categories} className="lg:grid-cols-3" />
          </section>
        )}
        <section className="mt-10">
          <h2 className="mb-4 font-display text-2xl font-bold uppercase">{t.nextSteps.notFoundHelp}</h2>
          <LinkTiles
            className="lg:grid-cols-3"
            links={[
              { href: "/garanti/kayit", label: "Garanti Kaydı" },
              { href: "/servis-talebi", label: t.nextSteps.faqService },
              { href: "/yetkili-bayi-ve-servis-agi", label: t.nextSteps.faqDealers },
              { href: "/sss", label: t.support.faqTitle },
              { href: "/iletisim", label: t.nextSteps.faqContact },
            ]}
          />
        </section>
        <div className="mt-10 text-center">
          <Link href="/">
            <Button variant="outline" size="lg">
              {t.nextSteps.notFoundHome}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
