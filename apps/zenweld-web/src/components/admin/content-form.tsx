"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { EMPTY_SLUG_ERROR, type ErrorField } from "@zenweld/data";
import { useWriteFailed } from "@zenweld/store";
import { Alert, Button, FormRow, Input, ProductImage, Tabs, Textarea } from "@zenweld/ui";
import { fromDateTimeLocal, slugify, toDateTimeLocal } from "@zenweld/utils";
import { FILE_PICKER_FOCUS, useUploads } from "@/lib/admin-files";
import { siteUrl } from "@/lib/admin-links";
import { errorTabOf } from "@/lib/admin-panel";
import { AdminPageHeader } from "./AdminShell";

/**
 * ICERIK FORMLARININ ORTAK PARCALARI
 *
 * Haber, blog ve etkinlik formlari ayni iskeleti kullanir: sekmeler,
 * hata/kaydedildi uyarilari, metin alanlari, kapak/logo secici, fotograf
 * galerisi ve alttaki Kaydet/Vazgec cubugu. Link ve SEO alanlari SeoPanel'de.
 * Her form yalnizca kendine ozgu alanlari ekler.
 */

/** T icindeki metin alanlarinin adlari. */
type TextKeys<T> = { [K in keyof T]-?: T[K] extends string ? K : never }[keyof T];

/* ------------------------------------------------------------------ */
/* Durum                                                               */
/* ------------------------------------------------------------------ */

/**
 * Formun hatasi. Her yeni hatada (ayni metin yeniden ciksa da) attempt
 * artar; FormError kutuyu yeniden kurar ve ekrani hataya kaydirir: uzun
 * formda hata ustte, Kaydet altta kalir (sahibinin karari; kalan notlar 6.10).
 */
export function useFormError() {
  const [state, setState] = useState<{ error: string | null; attempt: number }>({ error: null, attempt: 0 });
  return {
    error: state.error,
    attempt: state.attempt,
    setError: (error: string | null) => setState((s) => ({ error, attempt: error ? s.attempt + 1 : s.attempt })),
  };
}

/**
 * Ayar formunun dayandigi kayit (Görünüm, Anasayfa Tanıtım, Mağaza
 * Ayarları, Şirket ve İletişim; kalan notlar 6.7). Anahtarlar kaydin
 * degerleridir (son degisiklik ani girmez).
 * - Kayit baska yerde (baska sekmede) degisirse: formda kaydedilmemis
 *   degisiklik yoksa form yeni kaydi alir (adopt); varsa form korunur.
 * - Bu ekranin kendi kaydi ekran yenilenince gelir; o gelene kadar yapilan
 *   duzeltme (or. kayittan hemen sonra eski degere donus) ezilmez.
 * Donen islev kayit basarili olunca kaydedilen degerin anahtariyla cagrilir.
 */
export function useFormBase(storedKey: string, formKey: string, adopt: () => void): (savedKey: string) => void {
  // base: formun dayandigi kayit; seen: en son gorulen kayit.
  const [base, setBase] = useState(storedKey);
  const [seen, setSeen] = useState(storedKey);
  if (seen !== storedKey) {
    setSeen(storedKey);
    if (storedKey !== base) {
      if (formKey === base) adopt();
      setBase(storedKey);
    }
  }
  return setBase;
}

/** Hata kutusu gorununce ekranin ortasina getirilir. */
const showError = (node: HTMLDivElement | null) => {
  node?.scrollIntoView({ block: "center" });
};

/** Formun hata kutusu (useFormError ile); yeni hatada ekran hataya kayar. */
export function FormError({ error, attempt }: { error: string | null; attempt: number }) {
  if (!error) return null;
  return (
    <div key={attempt} ref={showError} className="mb-4">
      <Alert tone="danger">{error}</Alert>
    </div>
  );
}

/** Formun taslagi, sekmesi ve uyarilari. */
export function useContentForm<T extends object>(initial: T, firstTab = "temel") {
  const [draft, setDraft] = useState<T>(initial);
  const [tab, setTab] = useState(firstTab);
  const { error, attempt, setError } = useFormError();
  const [saved, setSaved] = useState(false);
  // Kayit tarayici deposuna yazilamadiysa "kaydedildi" gosterilmez (panel uyarisi: AdminShell).
  const writeFailed = useWriteFailed();

  return {
    draft,
    setDraft,
    tab,
    setTab,
    error,
    /** Kacinci hata (FormError kutuyu yeniden kurar, ekran hataya kayar). */
    attempt,
    setError,
    saved: saved && !writeFailed,
    set: <K extends keyof T>(key: K, value: T[K]) => setDraft((d) => ({ ...d, [key]: value })),
    /** Hatayi gosterir ve ilgili sekmeye gecer. */
    fail: (message: string, onTab = firstTab) => {
      setError(message);
      setTab(onTab);
    },
    /** "Kaydedildi" uyarisini kisa sure gosterir. */
    flashSaved: () => {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    },
  };
}

/* ------------------------------------------------------------------ */
/* Kayit oncesi yardimcilar                                            */
/* ------------------------------------------------------------------ */

/** Adres bos birakildiysa basliktan uretilir; yazarken kalan sondaki tire temizlenir. */
export const resolveSlug = (slug: string, title: string) => slugify(slug) || slugify(title);

/**
 * resolveSlug bos dondururse (adda Latin harf ya da rakam yok, orn. Rusca
 * bir etkinlik adi) kayit yapilmaz; bos linkli sayfa acilamazdi. Metin
 * sunucuyla ortak (packages/data › content-rules.ts).
 */
export { EMPTY_SLUG_ERROR };

/**
 * Sunucunun reddettigi kaydin hatasinin gosterilecegi sekme (haber, blog,
 * etkinlik): link hatasi SEO sekmesinde, gorsel yukleme hatasi gorsel
 * sekmesinde, digerleri ilk sekmede. Sekme sunucunun soyledigi hatali
 * alandan bulunur, hata metninden tahmin edilmez (kalan notlar 6.3).
 */
export function errorTab(answer: { field?: ErrorField }, imageTab: string, firstTab = "temel"): string {
  return errorTabOf(answer, { slug: "seo", images: imageTab }, firstTab);
}

/** Ayni adresi kullanan baska kayit varsa onu dondurur. */
export function findSlugClash<R extends { id: string; slug: string }>(
  rows: R[],
  selfId: string,
  slug: string,
): R | undefined {
  return rows.find((r) => r.id !== selfId && r.slug === slug);
}

/* ------------------------------------------------------------------ */
/* Iskelet                                                             */
/* ------------------------------------------------------------------ */

export function ContentFormShell({
  form,
  tabs,
  savedText,
  submitLabel,
  onSubmit,
  pending = false,
  children,
}: {
  form: { tab: string; setTab: (tab: string) => void; error: string | null; attempt: number; saved: boolean };
  tabs: { id: string; label: string; badge?: number }[];
  savedText: string;
  submitLabel: string;
  onSubmit: () => void;
  /** Kayit sunucuya gidiyorsa true: Kaydet dugmesi kapanir (veritabani modu). */
  pending?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <FormError error={form.error} attempt={form.attempt} />
      {form.saved && (
        <div className="mb-4">
          <Alert tone="success">{savedText}</Alert>
        </div>
      )}

      <Tabs className="mb-6" active={form.tab} onChange={form.setTab} tabs={tabs} />

      {children}

      <div className="sticky bottom-0 mt-6 flex gap-3 border-t border-zw-grey-200 bg-zw-grey-50 py-4">
        <Button type="submit" size="lg" disabled={pending}>
          {submitLabel}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Vazgeç
        </Button>
      </div>
    </form>
  );
}

/** Sekme iceriginin beyaz kutusu. */
export function FormPanel({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-4 rounded-[4px] border border-zw-grey-200 bg-white p-5">{children}</div>
  );
}

/* ------------------------------------------------------------------ */
/* Alanlar                                                             */
/* ------------------------------------------------------------------ */

export function PublishedAtField({
  value,
  onChange,
}: {
  value: string;
  onChange: (iso: string) => void;
}) {
  return (
    <FormRow label="Yayın Tarihi">
      <Input
        type="datetime-local"
        value={toDateTimeLocal(value)}
        onChange={(e) => {
          const iso = fromDateTimeLocal(e.target.value);
          if (iso) onChange(iso);
        }}
      />
    </FormRow>
  );
}

/**
 * Icerik sekmesi: ozet ve uzun metin. Bicimlendirme aciklamasi tum
 * formlarda aynidir; `intro` yalnizca ilk cumleyi verir.
 */
export function ContentTextFields<T>({
  intro,
  fields,
  values,
  onChange,
}: {
  intro: string;
  fields: { key: TextKeys<T>; label: string; tall?: boolean }[];
  values: T;
  onChange: (key: TextKeys<T>, value: string) => void;
}) {
  return (
    <div className="space-y-4 rounded-[4px] border border-zw-grey-200 bg-white p-5">
      <Alert tone="info">
        {intro} Metinde boş satır bırakarak paragraf oluşturabilirsiniz. Biçimlendirme için: satır
        başına <code>## </code> koyarsanız ara başlık, <code>- </code> koyarsanız madde olur;{" "}
        <code>**kelime**</code> yazarsanız kalın görünür.
      </Alert>
      {fields.map((f) => (
        <FormRow key={String(f.key)} label={f.label}>
          <Textarea
            className={f.tall ? "min-h-56" : "min-h-20"}
            value={values[f.key] as string}
            onChange={(e) => onChange(f.key, e.target.value)}
          />
        </FormRow>
      ))}
    </div>
  );
}

const UPLOAD_LABEL = `inline-flex h-11 cursor-pointer items-center gap-2 rounded-[4px] border border-zw-grey-300 px-4 text-sm font-semibold hover:border-zw-ink ${FILE_PICKER_FOCUS}`;

/** Tek gorsel (kapak veya logo): URL ile ya da dosya yukleyerek. */
export function SingleImageField({
  value,
  onChange,
  onError,
  alt,
  placeholder,
  previewClassName,
  imageClassName = "h-full w-full object-cover",
  alternates,
  trimEdges,
  removeLabel = "Görseli kaldır",
  uploadNote,
}: {
  value: string;
  onChange: (url: string) => void;
  onError: (message: string) => void;
  alt: string;
  placeholder: string;
  /** Onizleme kutusunun boyutu, ornegin "aspect-[4/3] w-56". */
  previewClassName: string;
  imageClassName?: string;
  alternates?: string[];
  /** Logolarda cevredeki bos beyaz kenari kirpar. */
  trimEdges?: boolean;
  removeLabel?: string;
  /** Verilirse dosya yukleme kapalidir ve bu not gosterilir (veritabani modu, dosya deposu ayarli degil; K-108). */
  uploadNote?: string;
}) {
  const [input, setInput] = useState("");
  const uploads = useUploads();

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <div
        className={`shrink-0 overflow-hidden rounded-[4px] border border-zw-grey-200 bg-zw-grey-50 ${previewClassName}`}
      >
        <ProductImage
          src={value}
          alternates={alternates}
          alt={alt}
          label={alt || "Görsel"}
          className={imageClassName}
        />
      </div>
      <div className="flex-1 space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            placeholder={placeholder}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1"
          />
          <Button
            type="button"
            variant="outline"
            leftIcon={<ImagePlus size={16} />}
            onClick={() => {
              if (!input.trim()) return;
              onChange(input.trim());
              setInput("");
            }}
          >
            URL Kullan
          </Button>
          {!uploadNote && (
            <label className={UPLOAD_LABEL}>
              <Upload size={16} />
              Dosya Yükle
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  uploads.readImages(e.target.files, onChange, onError, { trimEdges });
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
        {uploadNote && <p className="text-xs text-zw-grey-500">{uploadNote}</p>}
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="text-sm font-semibold text-zw-red-600 hover:underline"
          >
            {removeLabel}
          </button>
        )}
      </div>
    </div>
  );
}

/** Fotograf galerisi: URL ekleme, coklu dosya yukleme, silme. */
export function GalleryField({
  images,
  onChange,
  onError,
  alt,
  placeholder,
  description,
  uploadNote,
}: {
  images: string[];
  onChange: (update: (images: string[]) => string[]) => void;
  onError: (message: string) => void;
  alt: string;
  placeholder: string;
  description?: string;
  /** Verilirse dosya yukleme kapalidir (veritabani modu, dosya deposu ayarli degil; KARARLAR K-101, K-108). */
  uploadNote?: string;
}) {
  const [input, setInput] = useState("");
  const uploads = useUploads();

  return (
    <div>
      <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zw-grey-600">
        Fotoğraf Galerisi
      </div>
      {description && <p className="mb-3 text-sm text-zw-grey-500">{description}</p>}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          placeholder={placeholder}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1"
        />
        <Button
          type="button"
          variant="outline"
          leftIcon={<ImagePlus size={16} />}
          onClick={() => {
            if (!input.trim()) return;
            const url = input.trim();
            onChange((list) => [...list, url]);
            setInput("");
          }}
        >
          URL Ekle
        </Button>
        {!uploadNote && (
          <label className={UPLOAD_LABEL}>
            <Upload size={16} />
            Dosya Yükle
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => {
                uploads.readImages(e.target.files, (url) => onChange((list) => [...list, url]), onError);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>
      {uploadNote && <p className="mt-2 text-xs text-zw-grey-500">{uploadNote}</p>}

      <div className="mt-4 grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {images.map((img, i) => (
          <div key={i} className="rounded-[4px] border border-zw-grey-200 p-2">
            <div className="aspect-[4/3] overflow-hidden rounded-[3px] bg-zw-grey-50">
              <ProductImage
                src={img}
                alt={`${alt} — ${i + 1}`}
                label={alt || "Fotoğraf"}
                className="h-full w-full object-cover"
              />
            </div>
            <button
              type="button"
              aria-label={`${i + 1}. fotoğrafı sil`}
              title="Sil"
              onClick={() => onChange((list) => list.filter((_, x) => x !== i))}
              className="mt-2 w-full rounded-[3px] border border-zw-grey-300 py-1 text-xs text-zw-red-600 hover:border-zw-red-600"
            >
              <Trash2 size={13} className="mx-auto" />
            </button>
          </div>
        ))}
        {images.length === 0 && (
          <p className="col-span-full py-6 text-center text-sm text-zw-grey-500">
            Henüz fotoğraf eklenmedi.
          </p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Duzenleme sayfasi                                                   */
/* ------------------------------------------------------------------ */

/**
 * Haber, blog ve etkinlik duzenleme sayfalarinin ortak cercevesi: baslik,
 * "sitede gor" baglantisi ve form.
 */
export function EditPageFrame({
  title,
  description,
  sitePath,
  siteLinkLabel,
  children,
}: {
  title: string;
  description: string;
  /** Sitedeki sayfanin yolu, ornegin "/haberler/slug". */
  sitePath: string;
  siteLinkLabel: string;
  children: ReactNode;
}) {
  return (
    <>
      <AdminPageHeader
        title={title}
        description={description}
        action={
          <a
            href={siteUrl(sitePath)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-semibold text-zw-red-600 hover:underline"
          >
            {siteLinkLabel} ↗
          </a>
        }
      />
      {children}
    </>
  );
}
