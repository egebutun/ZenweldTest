"use client";

import { useId, useState } from "react";
import { RotateCcw } from "lucide-react";
import { RICH_TEXT_LIMITS, defaultSettings, richTextStyleError, type RichTextStyle } from "@zenweld/data";
import { getRichTextStyle, useDatabase } from "@zenweld/store";
import { Alert, Button, Checkbox, FormRow, Input, RichText } from "@zenweld/ui";
import { AdminCard, AdminPageHeader } from "@/components/admin/AdminShell";
import { useSettingsActions } from "@/lib/admin-settings";
import { FormError, useFormError } from "@/components/admin/content-form";

/** Ayarların etkisini canlı göstermek için kullanılan örnek metin. */
const PREVIEW = `Zenweld olarak, sektörün en prestijli etkinliklerinden birinde yerimizi alıyoruz. Bu giriş paragrafıdır ve metnin ilk paragrafı her zaman biraz daha büyük gösterilir.

## Standımızda Sizleri Neler Bekliyor?

- **Yüksek Performanslı Kaynak Makineleri:** Enerji verimli ve zorlu projelerde üstün performans sunan makinelerimizi inceleyin.
- **Uygulamalı Demo Gösterileri:** Uzman ekibimizin canlı demolarıyla ürünlerimizi iş başında görün.

## Zenweld ile Geleceği Şekillendirin!

Bu bir gövde paragrafıdır. Punto ve renk ayarlarını soldaki alanlardan değiştirdiğinizde bu önizleme anında güncellenir.`;

/** Ayarin degerleri; kayit ani (updatedAt) karsilastirmaya girmez. */
const RICH_TEXT_KEYS = (Object.keys(defaultSettings.richText) as (keyof RichTextStyle)[]).filter((key) => key !== "updatedAt");
const styleKey = (style: RichTextStyle) => JSON.stringify(RICH_TEXT_KEYS.map((key) => style[key]));

/**
 * GÖRÜNÜM — bicimli metinlerin (haber, blog, yasal metin...) punto ve
 * renkleri. Veritabani modunda kayit sunucuya yazilir (lib/admin-settings.ts).
 */
export function AppearanceClient() {
  const db = useDatabase();
  const actions = useSettingsActions();
  const stored = getRichTextStyle(db);
  const [draft, setDraft] = useState<RichTextStyle>(stored);
  const [saved, setSaved] = useState(false);
  // Yeni hatada ekran hataya kayar (Kaydet altta, hata ustte; kalan notlar 6.10).
  const { error, attempt, setError } = useFormError();

  // Ayar baska yerde (baska sekmede) kaydedilirse form yenilenir; kaydedilmemis
  // degisiklik varsa korunur. Baska verinin degismesi formu etkilemez. Kayit
  // ani karsilastirilmaz: bu sekmedeki kayittan sonra form eski ani tasir ve
  // sonraki degisiklikler hic gelmezdi (kalan notlar 6.7).
  const storedKey = styleKey(stored);
  const [syncedKey, setSyncedKey] = useState(storedKey);
  if (syncedKey !== storedKey) {
    setSyncedKey(storedKey);
    if (styleKey(draft) === syncedKey) setDraft(stored);
  }

  const set = <K extends keyof RichTextStyle>(key: K, value: RichTextStyle[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const save = async () => {
    setError(null);
    const problem = richTextStyleError(draft);
    if (problem) return setError(problem);
    const answer = await actions.saveRichText(draft, stored);
    if (!answer.ok) return setError(answer.error);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <>
      <AdminPageHeader
        title="Görünüm"
        description="Haber, etkinlik ve blog yazılarındaki, Hakkımızda sayfasındaki, yasal metinlerdeki ve kategori tanıtım metinlerindeki yazıların punto ve renklerini buradan ayarlayın."
        action={
          <Button
            variant="outline"
            leftIcon={<RotateCcw size={16} />}
            onClick={() => setDraft({ ...defaultSettings.richText, updatedAt: draft.updatedAt })}
          >
            Varsayılana Dön
          </Button>
        }
      />

      {saved && (
        <div className="mb-4">
          <Alert tone="success">Görünüm ayarları kaydedildi.</Alert>
        </div>
      )}
      <FormError error={error} attempt={attempt} />

      <div className="mb-4">
        <Alert tone="info">
          Bu ayarlar haber, etkinlik ve blog yazılarındaki, Hakkımızda sayfasındaki, yasal
          metinlerdeki (sipariş sözleşmeleri dahil) ve kategori/grup tanıtım metinlerindeki ara
          başlık, madde ve kalın vurguları etkiler. Sayfa başlıkları, menüler ve ürün sayfaları
          marka tasarımına bağlı olduğu için buradan değişmez.
        </Alert>
      </div>

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <AdminCard className="h-fit space-y-5">
          <Section title="Ara Başlık">
            <SizeRow
              label="Punto"
              value={draft.headingSize}
              min={RICH_TEXT_LIMITS.headingSize[0]}
              max={RICH_TEXT_LIMITS.headingSize[1]}
              onChange={(v) => set("headingSize", v)}
            />
            <ColorRow
              label="Renk"
              value={draft.headingColor}
              onChange={(v) => set("headingColor", v)}
            />
            <Checkbox
              label="BÜYÜK HARF göster"
              checked={draft.headingUppercase}
              onChange={(e) => set("headingUppercase", e.target.checked)}
            />
          </Section>

          <Section title="Vurgu Rengi">
            <ColorRow
              label="Çizgi ve madde noktası"
              value={draft.accentColor}
              onChange={(v) => set("accentColor", v)}
            />
            <SizeRow
              label="Başlık altı çizgi genişliği"
              value={draft.accentWidth}
              min={RICH_TEXT_LIMITS.accentWidth[0]}
              max={RICH_TEXT_LIMITS.accentWidth[1]}
              step={4}
              suffix="px"
              onChange={(v) => set("accentWidth", v)}
            />
            <p className="text-xs text-zw-grey-500">0 yaparsanız çizgi gizlenir.</p>
          </Section>

          <Section title="Metin">
            <SizeRow
              label="Giriş paragrafı puntosu"
              value={draft.leadSize}
              min={RICH_TEXT_LIMITS.leadSize[0]}
              max={RICH_TEXT_LIMITS.leadSize[1]}
              onChange={(v) => set("leadSize", v)}
            />
            <SizeRow
              label="Gövde puntosu"
              value={draft.bodySize}
              min={RICH_TEXT_LIMITS.bodySize[0]}
              max={RICH_TEXT_LIMITS.bodySize[1]}
              onChange={(v) => set("bodySize", v)}
            />
            <ColorRow
              label="Gövde rengi"
              value={draft.bodyColor}
              onChange={(v) => set("bodyColor", v)}
            />
            <ColorRow
              label="Kalın vurgu rengi"
              value={draft.strongColor}
              onChange={(v) => set("strongColor", v)}
            />
          </Section>

          <Button size="lg" className="w-full" disabled={actions.pending} onClick={() => void save()}>
            Ayarları Kaydet
          </Button>
        </AdminCard>

        <AdminCard>
          <div className="mb-4 border-b border-zw-grey-200 pb-3 text-xs font-semibold uppercase tracking-wide text-zw-grey-500">
            Canlı önizleme
          </div>
          {/* Kaydedilmemiş taslağı göstermek için ayarlar doğrudan geçilir. */}
          <RichText source={PREVIEW} className="max-w-2xl" overrides={draft} />
        </AdminCard>
      </div>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <div className="text-xs font-semibold uppercase tracking-wide text-zw-grey-600">
        {title}
      </div>
      {children}
    </div>
  );
}

function SizeRow({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = "px",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <FormRow label={`${label} — ${value}${suffix}`} htmlFor={id}>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-zw-red-600"
      />
    </FormRow>
  );
}

function ColorRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <FormRow label={label}>
      <div className="flex gap-2">
        <input
          type="color"
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-[4px] border border-zw-grey-300 bg-white p-1"
        />
        <Input value={value} onChange={(e) => onChange(e.target.value)} className="flex-1" />
      </div>
    </FormRow>
  );
}
