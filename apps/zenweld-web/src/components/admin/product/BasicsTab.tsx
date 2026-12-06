"use client";

import { DEFAULT_BRAND, productNumbersError, type TopLevelSection } from "@zenweld/data";
import { useDatabase } from "@zenweld/store";
import { Checkbox, FormRow, Input, Select } from "@zenweld/ui";
import { priceWithVat, slugify } from "@zenweld/utils";
import { FormPanel } from "../content-form";
import { DiscountFields } from "./DiscountFields";
import type { ProductTabProps } from "./types";

/**
 * Sayi kutusu: bos kutu 0 sayilmaz, NaN olarak kalir; kaydederken alan
 * adiyla uyari (kod incelemesi 7.7). Kutularda tarayicinin kendi denetimi
 * (required, min, adim) yok: kutu baska sekmedeyken form sessizce durmasin,
 * kurus yazilabilsin; karar ortak kuralda (productNumbersError).
 */
const numberOf = (text: string) => (text.trim() === "" ? Number.NaN : Number(text));
const numberText = (value: number) => (Number.isNaN(value) ? "" : value);

const SECTIONS: { id: TopLevelSection; label: string }[] = [
  { id: "ekipmanlar", label: "Ekipmanlar" },
  { id: "guvenlik", label: "Güvenlik" },
  { id: "aksesuarlar", label: "Aksesuarlar" },
  { id: "dolgu-metalleri", label: "Dolgu Metalleri" },
];

/** Temel Bilgiler sekmesi: ad, kodlar, marka, bolum/kategori, fiyat, kampanya, durum. */
export function BasicsTab({ creating, ...props }: ProductTabProps & { creating: boolean }) {
  const { draft, set, setDraft } = props;
  const db = useDatabase();
  const categories = db.categories.filter((c) => c.section === draft.section);

  return (
    <FormPanel>
      {/* Urun linki SEO sekmesinde; yeni urunde addan otomatik olusur. */}
      <FormRow label="Ürün Adı" required>
        <Input
          required
          value={draft.name}
          onChange={(e) => {
            set("name", e.target.value);
            if (creating) set("slug", slugify(e.target.value));
          }}
        />
      </FormRow>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <FormRow label="Ürün Kodu (SKU)" required>
          <Input required value={draft.sku} onChange={(e) => set("sku", e.target.value)} />
        </FormRow>
        <FormRow label="Model Kodu">
          <Input
            value={draft.modelCode ?? ""}
            onChange={(e) => set("modelCode", e.target.value)}
          />
        </FormRow>
        <FormRow label="Marka" hint={`Boşsa ${DEFAULT_BRAND}; arama motorlarına bu marka gider`}>
          <Input
            value={draft.brand ?? ""}
            placeholder={DEFAULT_BRAND}
            onChange={(e) => set("brand", e.target.value)}
          />
        </FormRow>
        <FormRow label="Garanti (ay)">
          <Input
            type="number"
            step="any"
            value={numberText(draft.warrantyMonths)}
            onChange={(e) => set("warrantyMonths", numberOf(e.target.value))}
          />
        </FormRow>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormRow label="Bölüm">
          <Select
            value={draft.section}
            onChange={(e) => {
              const section = e.target.value as TopLevelSection;
              const first = db.categories.find((c) => c.section === section);
              setDraft((d) => ({
                ...d,
                section,
                categorySlug: first?.slug ?? d.categorySlug,
              }));
            }}
          >
            {SECTIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </Select>
        </FormRow>
        <FormRow label="Kategori">
          <Select
            value={draft.categorySlug}
            onChange={(e) => set("categorySlug", e.target.value)}
          >
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
        </FormRow>
        <FormRow
          label="Sıra"
          hint="Kategori sayfasında kaçıncı görünür (1 en başta). Boşsa kategorinin sonuna eklenir."
        >
          <Input
            type="number"
            min={1}
            value={draft.order ?? ""}
            onChange={(e) =>
              set("order", e.target.value === "" ? undefined : Math.max(1, Math.floor(Number(e.target.value)) || 1))
            }
          />
        </FormRow>
      </div>


      <div className="grid gap-4 sm:grid-cols-3">
        <FormRow label="Normal fiyat (KDV hariç, ₺)" required hint="İndirimsiz fiyat">

          <Input
            type="number"
            step="any"
            value={numberText(draft.priceExVat)}
            onChange={(e) => set("priceExVat", numberOf(e.target.value))}
          />
        </FormRow>
        <FormRow label="KDV (%)">
          <Input
            type="number"
            step="any"
            value={numberText(draft.vatRate)}
            onChange={(e) => set("vatRate", numberOf(e.target.value))}
          />
        </FormRow>
        <FormRow label="KDV dahil">
          <Input
            disabled
            value={productNumbersError(draft) ? "" : priceWithVat(draft.priceExVat, draft.vatRate).toLocaleString("tr-TR")}
          />
        </FormRow>
      </div>

      <DiscountFields {...props} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Checkbox
          label="Yayında (aktif)"
          checked={draft.active}
          onChange={(e) => set("active", e.target.checked)}
        />
        <Checkbox
          label="Satıştan kalktı"
          checked={draft.discontinued ?? false}
          onChange={(e) => set("discontinued", e.target.checked)}
        />
      </div>
      <p className="-mt-3 text-xs text-zw-grey-500">
        Yayında olmayan ürün &quot;Satıştan kalktı&quot; işaretliyse garanti kaydında, servis talebinde ve servis panelindeki
        elden kayıtta yine seçilebilir. Hiç satılmamış taslak işaretlenmez.
      </p>

      <FormRow label="Kullanım Kılavuzu (PDF bağlantısı)">
        <Input
          value={draft.manualUrl ?? ""}
          onChange={(e) => set("manualUrl", e.target.value)}
          placeholder="https://…"
        />
      </FormRow>
    </FormPanel>
  );
}
