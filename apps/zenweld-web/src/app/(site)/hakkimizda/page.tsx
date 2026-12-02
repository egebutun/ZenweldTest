"use client";

import type { ReactNode } from "react";
import { ArrowRight, Check, MapPin } from "lucide-react";
import type { AboutContent, AboutHeading } from "@zenweld/data";
import { useDatabase } from "@zenweld/store";
import { ProductImage, RichText } from "@zenweld/ui";
import Link from "@/components/common/Link";

/**
 * HAKKIMIZDA (KARARLAR K-45, K-160)
 *
 * Icerik yonetim panelinden (/yonetim/hakkimizda) gelir. Bolumler ve
 * sirasi sabittir: ust bolum, rakamlar, biz kimiz (vurgu kutusuyla), ne
 * sunuyoruz (kartlar ilgili sayfaya gider), yolculugumuz, cozum ortakligi,
 * tesislerimiz, vizyon ve misyon, degerlerimiz, soru-cevap. Bos birakilan
 * bolum gosterilmez. Sayfanin tek H1'i ust bolumun basligidir; her bolumun
 * basligi H2. Ilk ekrandaki fotograf hemen, digerleri ekrana yaklasinca
 * yuklenir (docs/SEO.md › 18, madde 16); kutular olculu oldugu icin sayfa
 * kaymaz.
 */

const pad = (n: number) => String(n).padStart(2, "0");

function Eyebrow({ children, className = "text-zw-red-600" }: { children: ReactNode; className?: string }) {
  return <p className={`text-xs font-bold uppercase tracking-[0.22em] ${className}`}>{children}</p>;
}

function SectionHeading({ heading, light = false }: { heading: AboutHeading; light?: boolean }) {
  if (!heading.eyebrow && !heading.title) return null;
  return (
    <div className="max-w-3xl">
      {heading.eyebrow && <Eyebrow className={light ? "text-zw-red-400" : "text-zw-red-600"}>{heading.eyebrow}</Eyebrow>}
      {heading.title && (
        <h2 className="mt-3 font-display text-3xl font-bold uppercase leading-[1.05] sm:text-4xl lg:text-[2.75rem]">
          {heading.title}
        </h2>
      )}
    </div>
  );
}

/** Olculu kutuda fotograf: yuklenirken sayfa kaymaz. */
function Photo({ src, alt, className, priority }: { src: string; alt: string; className: string; priority?: boolean }) {
  return (
    <div className={`overflow-hidden rounded-[4px] bg-zw-grey-200 ${className}`}>
      <ProductImage src={src} alt={alt} label={alt} priority={priority} className="h-full w-full object-cover" />
    </div>
  );
}

function Hero({ hero }: { hero: AboutContent["hero"] }) {
  const buttons = [hero.primary, hero.secondary].filter((b) => b.label && b.href);
  return (
    <section className="border-b border-zw-grey-200 bg-zw-grey-50">
      <div
        className={`zw-container grid items-center gap-10 py-12 sm:py-16 lg:gap-16 lg:py-20 ${hero.image ? "lg:grid-cols-[1.1fr_1fr]" : ""}`}
      >
        <div>
          {hero.eyebrow && <Eyebrow>{hero.eyebrow}</Eyebrow>}
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold uppercase leading-[1.02] sm:text-5xl xl:text-6xl">
            {hero.title}
          </h1>
          {hero.text && <p className="mt-6 max-w-xl text-base leading-relaxed text-zw-grey-700 sm:text-lg">{hero.text}</p>}
          {buttons.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-3">
              {buttons.map((b, i) => (
                <Link
                  key={b.href + i}
                  href={b.href}
                  className={`group inline-flex items-center gap-2 rounded-[4px] px-6 py-3.5 text-sm font-bold uppercase tracking-wide transition-colors zw-focus ${
                    i === 0
                      ? "bg-zw-red-600 text-white hover:bg-zw-red-700"
                      : "border border-zw-ink text-zw-ink hover:bg-zw-ink hover:text-white"
                  }`}
                >
                  {b.label}
                  {i === 0 && <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />}
                </Link>
              ))}
            </div>
          )}
        </div>
        {hero.image && <Photo src={hero.image} alt={hero.imageAlt} priority className="aspect-[4/3] lg:aspect-square" />}
      </div>
    </section>
  );
}

function Stats({ stats }: { stats: AboutContent["stats"] }) {
  if (stats.length === 0) return null;
  return (
    <section className="bg-zw-ink text-white">
      <dl className="zw-container grid grid-cols-2 gap-x-6 gap-y-10 py-12 sm:grid-cols-3 lg:grid-cols-5 lg:py-14">
        {stats.map((s) => (
          <div key={s.id} className="flex flex-col border-l-2 border-zw-red-600 pl-4">
            <dt className="order-2 mt-3 text-sm leading-snug text-zw-grey-300">{s.label}</dt>
            <dd className="order-1 font-display text-4xl font-bold leading-none sm:text-5xl">{s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Story({ story }: { story: AboutContent["story"] }) {
  const { highlight } = story;
  if (!story.title && !story.body && !highlight.title) return null;
  return (
    <section className="bg-white py-16 lg:py-24">
      <div className="zw-container">
        <SectionHeading heading={story} />
        {(story.body || story.image) && (
          <div className={`mt-10 grid items-start gap-10 ${story.image ? "lg:grid-cols-2 lg:items-center lg:gap-14" : ""}`}>
            {story.image && <Photo src={story.image} alt={story.imageAlt} className="aspect-[5/4]" />}
            {story.body && <RichText source={story.body} lead={false} className="max-w-2xl" />}
          </div>
        )}
        {(highlight.title || highlight.text) && (
          <div className="mt-12 grid gap-4 rounded-[4px] border border-zw-grey-200 border-l-4 border-l-zw-red-600 bg-zw-grey-50 p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_2fr] md:gap-10">
            <div>
              {highlight.eyebrow && <Eyebrow>{highlight.eyebrow}</Eyebrow>}
              {highlight.title && (
                <h3 className="mt-2 font-display text-2xl font-bold uppercase leading-tight sm:text-3xl">{highlight.title}</h3>
              )}
            </div>
            {highlight.text && <p className="leading-relaxed text-zw-grey-700">{highlight.text}</p>}
          </div>
        )}
      </div>
    </section>
  );
}

function Offer({ offer }: { offer: AboutContent["offer"] }) {
  if (!offer.title && offer.cards.length === 0) return null;
  return (
    <section className="border-y border-zw-grey-200 bg-zw-grey-50 py-16 lg:py-24">
      <div className="zw-container">
        <SectionHeading heading={offer} />
        {offer.intro && <p className="mt-5 max-w-3xl leading-relaxed text-zw-grey-700">{offer.intro}</p>}
        {offer.image && <Photo src={offer.image} alt={offer.imageAlt} className="mt-10 aspect-[4/3] sm:aspect-[16/9] lg:aspect-[21/9]" />}
        {offer.cards.length > 0 && (
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {offer.cards.map((card, i) => {
              const body = (
                <>
                  <span className="font-display text-sm font-bold tracking-[0.2em] text-zw-red-600">{pad(i + 1)}</span>
                  <h3 className="mt-3 font-display text-2xl font-bold uppercase leading-tight">{card.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-zw-grey-600">{card.text}</p>
                  {card.href && (
                    <ArrowRight
                      size={18}
                      aria-hidden
                      className="mt-5 text-zw-red-600 transition-transform group-hover:translate-x-1"
                    />
                  )}
                </>
              );
              const box = "flex h-full flex-col rounded-[4px] border border-zw-grey-200 bg-white p-6";
              return (
                <li key={card.id}>
                  {card.href ? (
                    <Link href={card.href} className={`group ${box} transition-colors hover:border-zw-ink zw-focus`}>
                      {body}
                    </Link>
                  ) : (
                    <div className={box}>{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

function Journey({ journey }: { journey: AboutContent["journey"] }) {
  if (journey.items.length === 0) return null;
  const last = journey.items.length - 1;
  return (
    <section className="bg-zw-ink py-16 text-white lg:py-24">
      <div className="zw-container">
        <SectionHeading heading={journey} light />
        <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {journey.items.map((item, i) => (
            <li key={item.id} className={`border-t-2 pt-5 ${i === last ? "border-zw-red-600" : "border-white/15"}`}>
              <span className="block font-display text-4xl font-bold leading-none">{item.year}</span>
              <p className="mt-3 text-sm leading-relaxed text-zw-grey-300">{item.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Partnership({ partnership }: { partnership: AboutContent["partnership"] }) {
  if (!partnership.title && partnership.items.length === 0) return null;
  return (
    <section className="bg-white py-16 lg:py-24">
      <div className="zw-container grid gap-10 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading heading={partnership} />
          {partnership.intro && <p className="mt-5 max-w-xl leading-relaxed text-zw-grey-700">{partnership.intro}</p>}
        </div>
        {partnership.items.length > 0 && (
          <ul className="divide-y divide-zw-grey-200 border-y border-zw-grey-200">
            {partnership.items.map((item) => (
              <li key={item.id} className="flex gap-4 py-6">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-zw-red-600 text-white">
                  <Check size={16} aria-hidden />
                </span>
                <div>
                  <h3 className="leading-snug">
                    <span className="font-sans text-lg font-semibold tracking-normal">{item.title}</span>
                  </h3>
                  <p className="mt-1 leading-relaxed text-zw-grey-600">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Facilities({ facilities }: { facilities: AboutContent["facilities"] }) {
  if (!facilities.title && facilities.sites.length === 0 && facilities.photos.length === 0) return null;
  return (
    <section className="border-y border-zw-grey-200 bg-zw-grey-50 py-16 lg:py-24">
      <div className="zw-container">
        <SectionHeading heading={facilities} />
        {(facilities.image || facilities.sites.length > 0) && (
          <div className={`mt-10 grid items-stretch gap-6 ${facilities.image ? "lg:grid-cols-[1.15fr_1fr] lg:gap-8" : ""}`}>
            {facilities.image && <Photo src={facilities.image} alt={facilities.imageAlt} className="aspect-[3/2] lg:aspect-auto" />}
            <div className="grid gap-4">
              {facilities.sites.map((site) => (
                <div key={site.id} className="rounded-[4px] border border-zw-grey-200 bg-white p-6">
                  {site.label && <Eyebrow>{site.label}</Eyebrow>}
                  <h3 className="mt-2 font-display text-2xl font-bold uppercase leading-tight">{site.title}</h3>
                  {site.text && <p className="mt-2 leading-relaxed text-zw-grey-700">{site.text}</p>}
                  {site.address && (
                    <address className="mt-4 flex gap-2 text-sm not-italic text-zw-grey-600">
                      <MapPin size={16} aria-hidden className="mt-0.5 shrink-0 text-zw-red-600" />
                      {site.address}
                    </address>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        {facilities.photos.length > 0 && (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:gap-8">
            {facilities.photos.map((photo) => (
              <figure key={photo.id}>
                <Photo src={photo.url} alt={photo.caption} className="aspect-[16/9]" />
                {photo.caption && <figcaption className="mt-3 text-sm text-zw-grey-600">{photo.caption}</figcaption>}
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function VisionMission({ vision, mission }: Pick<AboutContent, "vision" | "mission">) {
  const boxes = [
    { key: "vision", box: vision, className: "bg-zw-red-600" },
    { key: "mission", box: mission, className: "bg-zw-ink" },
  ].filter((b) => b.box.text);
  if (boxes.length === 0) return null;
  return (
    <section className="bg-white py-16 lg:py-24">
      <div className={`zw-container grid gap-6 ${boxes.length > 1 ? "md:grid-cols-2" : ""}`}>
        {boxes.map(({ key, box, className }) => (
          <div key={key} className={`rounded-[4px] p-8 text-white sm:p-10 ${className}`}>
            {/* Etiket bolumun basligidir (H2); gorunumu diger etiketlerle ayni. */}
            {box.eyebrow && (
              <h2>
                <span className="font-sans text-xs font-bold uppercase tracking-[0.22em] text-white/75">{box.eyebrow}</span>
              </h2>
            )}
            <p className="mt-5 text-lg font-medium leading-relaxed sm:text-xl">{box.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Values({ values }: { values: AboutContent["values"] }) {
  if (values.items.length === 0) return null;
  return (
    <section className="border-t border-zw-grey-200 bg-zw-grey-50 py-16 lg:py-24">
      <div className="zw-container">
        <SectionHeading heading={values} />
        <ol className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-5">
          {values.items.map((item, i) => (
            <li key={item.id} className="border-t-2 border-zw-ink pt-5">
              <span className="font-display text-sm font-bold tracking-[0.2em] text-zw-red-600">{pad(i + 1)}</span>
              <h3 className="mt-2 font-display text-2xl font-bold uppercase leading-tight">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zw-grey-600">{item.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Faq({ faq }: { faq: AboutContent["faq"] }) {
  const items = faq.items.filter((q) => q.question && q.answer);
  if (items.length === 0) return null;
  // Bolum basligi varsa sorular H3, yoksa her soru kendi H2'si.
  const Question = faq.title ? "h3" : "h2";
  return (
    <section className="bg-white py-16 lg:py-20">
      <div className="zw-container">
        <div className="max-w-4xl">
          <SectionHeading heading={faq} />
          <div className="mt-6 divide-y divide-zw-grey-200 border-y border-zw-grey-200">
            {items.map((q) => (
              <div key={q.id} className="py-6">
                <Question className="font-display text-2xl font-bold uppercase leading-tight">{q.question}</Question>
                <p className="mt-3 leading-relaxed text-zw-grey-700">{q.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function AboutPage() {
  const { about } = useDatabase();
  return (
    <>
      <Hero hero={about.hero} />
      <Stats stats={about.stats} />
      <Story story={about.story} />
      <Offer offer={about.offer} />
      <Journey journey={about.journey} />
      <Partnership partnership={about.partnership} />
      <Facilities facilities={about.facilities} />
      <VisionMission vision={about.vision} mission={about.mission} />
      <Values values={about.values} />
      <Faq faq={about.faq} />
    </>
  );
}
