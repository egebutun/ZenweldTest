"use client";

import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Plus, Trash2 } from "lucide-react";
import { ABOUT_LIMITS, aboutDraftError, type AboutContent, type AboutHeading, type AboutItem } from "@zenweld/data";
import { uid, useDatabase } from "@zenweld/store";
import { Alert, Button, FormRow, Input, Textarea } from "@zenweld/ui";
import { formatDateTime } from "@zenweld/utils";
import { AdminCard, AdminPageHeader } from "@/components/admin/AdminShell";
import { ImageField } from "@/components/admin/ImageField";
import { useImagesUploading } from "@/lib/admin-files";
import { siteUrl } from "@/lib/admin-links";
import { useContentActions } from "@/lib/admin-content";

/**
 * HAKKIMIZDA SAYFASI DUZENLEYICI (KARARLAR K-45, K-160)
 *
 * Sitedeki sayfanin bolumleri sabit sirayla: ust bolum, rakamlar, biz
 * kimiz, ne sunuyoruz, yolculugumuz, cozum ortakligi, tesislerimiz, vizyon
 * ve misyon, degerlerimiz, soru-cevap. Her yazi, liste ve gorsel buradan
 * degisir; bos birakilan bolum sitede gosterilmez. "Kaydet" denince sitedeki
 * /hakkimizda sayfasi guncellenir. Veritabani modunda kayit sunucuya
 * yazilir (lib/admin-content.ts).
 */

/** Tek satirlik ya da cok satirlik metin alani. */
function Field({
  label,
  value,
  onChange,
  multiline = false,
  rows = 4,
  required = false,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  rows?: number;
  required?: boolean;
  placeholder?: string;
  hint?: ReactNode;
}) {
  return (
    <FormRow label={label} required={required} hint={hint}>
      {multiline ? (
        <Textarea value={value} rows={rows} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </FormRow>
  );
}

const ALT_HINT = "Fotoğrafta ne olduğunu kısaca yazın; Google ve ekran okuyucular bu yazıyı okur.";
const LINK_HINT = "Sitenin içindeki bir adres, “/” ile başlar (ör. /ekipmanlar).";

/** Bolum karti: baslik ve aciklama. */
function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <AdminCard>
      <h2 className="font-display text-xl font-bold uppercase">{title}</h2>
      {note && <p className="mt-1 text-xs text-zw-grey-500">{note}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </AdminCard>
  );
}

/** Bolumun ustundeki kucuk etiket ve baslik. */
function HeadingFields({ value, onChange, titleLabel = "Başlık" }: { value: AboutHeading; onChange: (v: AboutHeading) => void; titleLabel?: string }) {
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_2fr]">
      <Field label="Etiket" hint="Başlığın üstündeki küçük yazı; sitede büyük harfle görünür." value={value.eyebrow} onChange={(eyebrow) => onChange({ ...value, eyebrow })} />
      <Field label={titleLabel} value={value.title} onChange={(title) => onChange({ ...value, title })} />
    </div>
  );
}

/** Gorsel ve aciklamasi (alt metin). */
function ImageFields({
  label,
  image,
  alt,
  onChange,
  onError,
  uploadNote,
}: {
  label: string;
  image?: string;
  alt: string;
  /** Yalnizca degisen alan gelir: gorsel gec gelince bu sirada yazilan aciklama ezilmesin (kod incelemesi 7.5). */
  onChange: (v: { image?: string } | { imageAlt: string }) => void;
  onError: (message: string) => void;
  uploadNote?: string;
}) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <FormRow label={label}>
        <ImageField value={image} onChange={(next) => onChange({ image: next })} onError={onError} uploadNote={uploadNote} />
      </FormRow>
      <Field label="Görselin açıklaması" hint={ALT_HINT} value={alt} onChange={(imageAlt) => onChange({ imageAlt })} />
    </div>
  );
}

/** Sirali liste: ekle, yukari/asagi tasi, sil. */
function ListEditor<T extends { id: string }>({
  title,
  items,
  onChange,
  make,
  max,
  itemLabel,
  render,
}: {
  title: string;
  items: T[];
  /** Listeye uygulanacak degisiklik; o anki taslagin listesiyle cagrilir (kod incelemesi 7.5). */
  onChange: (change: (items: T[]) => T[]) => void;
  make: () => T;
  max: number;
  itemLabel: string;
  render: (item: T, patch: (p: Partial<T>) => void) => ReactNode;
}) {
  const move = (index: number, dir: -1 | 1) =>
    onChange((list) => {
      const next = [...list];
      const [item] = next.splice(index, 1);
      next.splice(index + dir, 0, item);
      return next;
    });
  return (
    <div data-liste={title}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold">
          {title} <span className="font-normal text-zw-grey-500">({items.length} / {max})</span>
        </h3>
        <Button size="sm" variant="outline" leftIcon={<Plus size={14} />} disabled={items.length >= max} onClick={() => onChange((list) => [...list, make()])}>
          {itemLabel} ekle
        </Button>
      </div>
      <div className="space-y-3">
        {items.map((item, i) => (
          <div key={item.id} data-liste-ogesi className="rounded-[4px] border border-zw-grey-200 bg-zw-grey-50 p-3">
            <div className="mb-2 flex items-center gap-1">
              <span className="text-xs font-bold uppercase tracking-wide text-zw-grey-500">
                {itemLabel} {i + 1}
              </span>
              <div className="ml-auto flex gap-1">
                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="rounded-[3px] p-1.5 text-zw-grey-600 hover:bg-white disabled:opacity-30" aria-label="Yukarı taşı">
                  <ArrowUp size={15} />
                </button>
                <button type="button" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="rounded-[3px] p-1.5 text-zw-grey-600 hover:bg-white disabled:opacity-30" aria-label="Aşağı taşı">
                  <ArrowDown size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => onChange((list) => list.filter((x) => x.id !== item.id))}
                  className="rounded-[3px] p-1.5 text-zw-grey-600 hover:bg-white hover:text-zw-red-600"
                  aria-label={`${itemLabel} ${i + 1} sil`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
            {render(item, (p) => onChange((list) => list.map((x) => (x.id === item.id ? { ...x, ...p } : x))))}
          </div>
        ))}
        {items.length === 0 && <p className="text-sm text-zw-grey-500">Liste boş; sitede bu kısım gösterilmez.</p>}
      </div>
    </div>
  );
}

/** Baslikli madde (cozum ortakligi, degerler). */
const ItemFields = ({ item, patch }: { item: AboutItem; patch: (p: Partial<AboutItem>) => void }) => (
  <div className="grid gap-3 md:grid-cols-[1fr_2fr]">
    <Field label="Başlık" value={item.title} onChange={(title) => patch({ title })} />
    <Field label="Metin" multiline rows={2} value={item.text} onChange={(text) => patch({ text })} />
  </div>
);
const newItem = (prefix: string): AboutItem => ({ id: uid(prefix), title: "", text: "" });

export function AboutClient() {
  const db = useDatabase();
  const actions = useContentActions();
  const [draft, setDraft] = useState<AboutContent>(() => db.about);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Gorsel kucultulup yuklenirken Kaydet kapali (kod incelemesi 7.5).
  const imagesUploading = useImagesUploading();

  // Guncel taslak uzerinden: gorsel kucultulurken yapilan baska bir degisiklik ezilmez.
  // Listeler de o anki taslak uzerinden degisir (ListEditor; kod incelemesi 7.5).
  const change = (next: (d: AboutContent) => AboutContent) => {
    setDraft(next);
    setDirty(true);
    setSaved(false);
  };
  const patch = <K extends "hero" | "story" | "offer" | "journey" | "partnership" | "facilities" | "vision" | "mission" | "values" | "faq">(
    key: K,
    value: Partial<AboutContent[K]>,
  ) => {
    setDraft((d) => ({ ...d, [key]: { ...d[key], ...value } }));
    setDirty(true);
    setSaved(false);
  };

  const save = async () => {
    setError(null);
    const problem = aboutDraftError(draft);
    if (problem) return setError(problem);
    // Degeri bos rakam ve gorseli olmayan fotograf kaydedilmez (sunucuyla ayni).
    const next: AboutContent = {
      ...draft,
      stats: draft.stats.filter((s) => s.value.trim()),
      facilities: { ...draft.facilities, photos: draft.facilities.photos.filter((p) => p.url) },
    };
    const answer = await actions.saveAbout(next, db.about);
    if (!answer.ok) return setError(answer.error);
    setDraft(next);
    setDirty(false);
    setSaved(true);
  };

  const { hero, story, offer, journey, partnership, facilities, vision, mission, values, faq } = draft;
  const images = { onError: setError, uploadNote: actions.uploadNote };

  return (
    <>
      <AdminPageHeader
        title="Hakkımızda"
        description={`Son kayıt: ${formatDateTime(db.about.updatedAt)}`}
        action={
          <div className="flex items-center gap-3">
            <a
              href={siteUrl("/hakkimizda")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-zw-red-600 hover:underline"
            >
              Sayfayı gör <ExternalLink size={14} />
            </a>
            <Button onClick={() => void save()} disabled={!dirty || actions.pending || imagesUploading}>
              Kaydet
            </Button>
          </div>
        }
      />

      {error && (
        <div className="mb-4">
          <Alert tone="danger">{error}</Alert>
        </div>
      )}
      {saved && (
        <div className="mb-4">
          <Alert tone="success">Kaydedildi. Hakkımızda sayfası güncellendi.</Alert>
        </div>
      )}
      {dirty && (
        <div className="mb-4">
          <Alert tone="warning">Kaydedilmemiş değişiklikler var.</Alert>
        </div>
      )}

      <p className="mb-4 text-sm text-zw-grey-600">
        Bölümler sitede bu sırayla görünür; sıraları değişmez. Boş bırakılan bölüm sitede gösterilmez.
      </p>

      <div className="space-y-6">
        <Section title="1. Üst bölüm" note="Sayfanın en üstü. Başlık sayfanın ana başlığıdır (Google bu başlığı okur).">
          <Field label="Etiket" value={hero.eyebrow} onChange={(eyebrow) => patch("hero", { eyebrow })} />
          <Field label="Başlık" required value={hero.title} onChange={(title) => patch("hero", { title })} />
          <Field label="Metin" multiline value={hero.text} onChange={(text) => patch("hero", { text })} />
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Birinci düğmenin yazısı" value={hero.primary.label} onChange={(label) => patch("hero", { primary: { ...hero.primary, label } })} />
            <Field label="Birinci düğmenin adresi" hint={LINK_HINT} value={hero.primary.href} onChange={(href) => patch("hero", { primary: { ...hero.primary, href } })} />
            <Field label="İkinci düğmenin yazısı" value={hero.secondary.label} onChange={(label) => patch("hero", { secondary: { ...hero.secondary, label } })} />
            <Field label="İkinci düğmenin adresi" hint={LINK_HINT} value={hero.secondary.href} onChange={(href) => patch("hero", { secondary: { ...hero.secondary, href } })} />
          </div>
          <ImageFields label="Görsel" image={hero.image} alt={hero.imageAlt} onChange={(v) => patch("hero", v)} {...images} />
        </Section>

        <Section title="2. Rakamlar">
          <ListEditor
            title="Rakamlar"
            itemLabel="Rakam"
            max={ABOUT_LIMITS.stats}
            items={draft.stats}
            onChange={(list) => change((d) => ({ ...d, stats: list(d.stats) }))}
            make={() => ({ id: uid("st"), value: "", label: "" })}
            render={(s, p) => (
              <div className="grid gap-3 md:grid-cols-[160px_1fr]">
                <Field label="Değer" placeholder="25+" value={s.value} onChange={(value) => p({ value })} />
                <Field label="Açıklama" value={s.label} onChange={(label) => p({ label })} />
              </div>
            )}
          />
        </Section>

        <Section title="3. Biz kimiz">
          <HeadingFields value={story} onChange={(v) => patch("story", v)} />
          <Field
            label="Metin"
            multiline
            rows={9}
            hint={
              <>
                Boş satır yeni paragraf başlatır; <code>**kalın**</code> kullanılabilir.
              </>
            }
            value={story.body}
            onChange={(body) => patch("story", { body })}
          />
          <ImageFields label="Görsel" image={story.image} alt={story.imageAlt} onChange={(v) => patch("story", v)} {...images} />
          <div className="rounded-[4px] border border-zw-grey-200 p-4">
            <h3 className="mb-3 text-sm font-bold">Vurgu kutusu</h3>
            <div className="space-y-4">
              <HeadingFields value={story.highlight} onChange={(v) => patch("story", { highlight: { ...story.highlight, ...v } })} />
              <Field label="Metin" multiline rows={3} value={story.highlight.text} onChange={(text) => patch("story", { highlight: { ...story.highlight, text } })} />
            </div>
          </div>
        </Section>

        <Section title="4. Ne sunuyoruz">
          <HeadingFields value={offer} onChange={(v) => patch("offer", v)} />
          <Field label="Giriş metni" multiline value={offer.intro} onChange={(intro) => patch("offer", { intro })} />
          <ImageFields label="Geniş görsel" image={offer.image} alt={offer.imageAlt} onChange={(v) => patch("offer", v)} {...images} />
          <ListEditor
            title="Kartlar"
            itemLabel="Kart"
            max={ABOUT_LIMITS.cards}
            items={offer.cards}
            onChange={(list) => change((d) => ({ ...d, offer: { ...d.offer, cards: list(d.offer.cards) } }))}
            make={() => ({ id: uid("of"), title: "", text: "", href: "" })}
            render={(card, p) => (
              <div className="grid gap-3 md:grid-cols-3">
                <Field label="Başlık" value={card.title} onChange={(title) => p({ title })} />
                <Field label="Metin" multiline rows={2} value={card.text} onChange={(text) => p({ text })} />
                <Field label="Bağlantı adresi" hint={LINK_HINT} value={card.href ?? ""} onChange={(href) => p({ href })} />
              </div>
            )}
          />
        </Section>

        <Section title="5. Yolculuğumuz">
          <HeadingFields value={journey} onChange={(v) => patch("journey", v)} />
          <ListEditor
            title="Yıllar"
            itemLabel="Yıl"
            max={ABOUT_LIMITS.journey}
            items={journey.items}
            onChange={(list) => change((d) => ({ ...d, journey: { ...d.journey, items: list(d.journey.items) } }))}
            make={() => ({ id: uid("yl"), year: "", text: "" })}
            render={(m, p) => (
              <div className="grid gap-3 md:grid-cols-[120px_1fr]">
                <Field label="Yıl" value={m.year} onChange={(year) => p({ year })} />
                <Field label="Metin" value={m.text} onChange={(text) => p({ text })} />
              </div>
            )}
          />
        </Section>

        <Section title="6. Çözüm ortaklığı">
          <HeadingFields value={partnership} onChange={(v) => patch("partnership", v)} />
          <Field label="Giriş metni" multiline rows={3} value={partnership.intro} onChange={(intro) => patch("partnership", { intro })} />
          <ListEditor
            title="Maddeler"
            itemLabel="Madde"
            max={ABOUT_LIMITS.partnership}
            items={partnership.items}
            onChange={(list) => change((d) => ({ ...d, partnership: { ...d.partnership, items: list(d.partnership.items) } }))}
            make={() => newItem("co")}
            render={(item, p) => <ItemFields item={item} patch={p} />}
          />
        </Section>

        <Section title="7. Tesislerimiz">
          <HeadingFields value={facilities} onChange={(v) => patch("facilities", v)} />
          <ImageFields label="Görsel" image={facilities.image} alt={facilities.imageAlt} onChange={(v) => patch("facilities", v)} {...images} />
          <ListEditor
            title="Tesisler"
            itemLabel="Tesis"
            max={ABOUT_LIMITS.sites}
            items={facilities.sites}
            onChange={(list) => change((d) => ({ ...d, facilities: { ...d.facilities, sites: list(d.facilities.sites) } }))}
            make={() => ({ id: uid("ts"), label: "", title: "", text: "", address: "" })}
            render={(site, p) => (
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Etiket" placeholder="İstanbul · Merkez" value={site.label} onChange={(label) => p({ label })} />
                <Field label="Başlık" value={site.title} onChange={(title) => p({ title })} />
                <Field label="Metin" multiline rows={2} value={site.text} onChange={(text) => p({ text })} />
                <Field label="Adres" multiline rows={2} value={site.address} onChange={(address) => p({ address })} />
              </div>
            )}
          />
          <ListEditor
            title="Açıklamalı fotoğraflar"
            itemLabel="Fotoğraf"
            max={ABOUT_LIMITS.photos}
            items={facilities.photos}
            onChange={(list) => change((d) => ({ ...d, facilities: { ...d.facilities, photos: list(d.facilities.photos) } }))}
            make={() => ({ id: uid("tf"), url: "", caption: "" })}
            render={(photo, p) => (
              <div className="grid gap-3 md:grid-cols-2">
                <FormRow label="Fotoğraf">
                  <ImageField value={photo.url || undefined} onChange={(url) => p({ url: url ?? "" })} {...images} />
                </FormRow>
                <Field label="Açıklama" hint="Fotoğrafın altında görünür; Google da okur." value={photo.caption} onChange={(caption) => p({ caption })} />
              </div>
            )}
          />
        </Section>

        <Section title="8. Vizyon ve misyon">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-4">
              <Field label="Vizyon: etiket" value={vision.eyebrow} onChange={(eyebrow) => patch("vision", { eyebrow })} />
              <Field label="Vizyon: metin" multiline rows={6} value={vision.text} onChange={(text) => patch("vision", { text })} />
            </div>
            <div className="space-y-4">
              <Field label="Misyon: etiket" value={mission.eyebrow} onChange={(eyebrow) => patch("mission", { eyebrow })} />
              <Field label="Misyon: metin" multiline rows={6} value={mission.text} onChange={(text) => patch("mission", { text })} />
            </div>
          </div>
        </Section>

        <Section title="9. Değerlerimiz">
          <HeadingFields value={values} onChange={(v) => patch("values", v)} />
          <ListEditor
            title="Değerler"
            itemLabel="Değer"
            max={ABOUT_LIMITS.values}
            items={values.items}
            onChange={(list) => change((d) => ({ ...d, values: { ...d.values, items: list(d.values.items) } }))}
            make={() => newItem("dg")}
            render={(item, p) => <ItemFields item={item} patch={p} />}
          />
        </Section>

        <Section title="10. Soru-cevap" note="Sayfanın sonunda görünür ve Google'a soru-cevap olarak bildirilir.">
          <HeadingFields value={faq} titleLabel="Başlık (isteğe bağlı)" onChange={(v) => patch("faq", v)} />
          <ListEditor
            title="Sorular"
            itemLabel="Soru"
            max={ABOUT_LIMITS.faq}
            items={faq.items}
            onChange={(list) => change((d) => ({ ...d, faq: { ...d.faq, items: list(d.faq.items) } }))}
            make={() => ({ id: uid("sss"), question: "", answer: "" })}
            render={(q, p) => (
              <div className="grid gap-3">
                <Field label="Soru" value={q.question} onChange={(question) => p({ question })} />
                <Field label="Cevap" multiline rows={3} value={q.answer} onChange={(answer) => p({ answer })} />
              </div>
            )}
          />
        </Section>

        <div className="flex justify-end">
          <Button onClick={() => void save()} disabled={!dirty || actions.pending || imagesUploading} size="lg">
            Kaydet
          </Button>
        </div>
      </div>
    </>
  );
}
