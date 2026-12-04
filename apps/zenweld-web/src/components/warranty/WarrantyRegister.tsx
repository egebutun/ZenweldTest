"use client";

import { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { useAuth } from "@zenweld/auth";
import {
  DEFAULT_WARRANTY_MONTHS,
  INVOICE_FILE,
  INVOICE_FILE_ERRORS,
  isForceSeries,
  normalizeSerial,
  turkeyDateKey,
  warrantyBasis,
  warrantyTerms,
  type User,
  type WarrantyInvoiceFile,
  type WarrantyProblem,
  isServiceableProduct,
} from "@zenweld/data";
import { registerWarranty, useDatabase } from "@zenweld/store";
import { Alert, Button, FormRow, Input, Select, Textarea } from "@zenweld/ui";
import { formatDate, optimizeImageFile } from "@zenweld/utils";
import Link from "@/components/common/Link";
import { useT } from "@/lib/i18n-client";
import { KvkkNotice } from "@/components/legal/LegalLink";
import { useBotTrap } from "@/components/common/BotTrap";
import { accountRequest } from "@/lib/account-api";
import { warrantyNotice } from "@/lib/form-text";
import { notifyZenweld } from "@/lib/notify";
import { useMemberPrefill } from "@/lib/member-prefill";
import { readInvoiceFile } from "@/lib/stored-file";

/** Uye girisliyse forma gelen bilgiler (ilk cizimde ve uye sonradan gelince). */
const memberValues = (u: User) => ({
  ownerName: `${u.firstName} ${u.lastName}`.trim(),
  email: u.email,
  phone: u.phone ?? "",
  city: u.city ?? "",
});

/** Seri numarasinin satis kaydi: bulunduysa dogrudan satis mi, urun (sitede yayindaysa) ve satis tarihi. */
interface SerialLookup {
  found: boolean;
  direct: boolean;
  productId?: string;
  categorySlug?: string;
  productName?: string;
  saleDate?: string;
}

/** Kaydin sonucu (basari ekraninda). */
interface Outcome {
  startsAt?: string;
  expiresAt: string;
  pending: boolean;
  /** Force serisine +1 yil eklendi (K-166) */
  extended: boolean;
}

/**
 * GARANTI KAYDI (/garanti/kayit; KARARLAR K-133, K-139; IS-KURALLARI › 10)
 *
 * Once seri numarasi yazilir: makine SAP satis kayitlarindaysa model
 * kendiliginden gelir. Zenweld'in dogrudan sattigi makinede fatura
 * istenmez; digerinde fatura (dosya, tarih, numara, satici VKN) zorunludur
 * ve kayit Zenweld tarafindan kontrol edilir. Fatura tarihinden 30 gunden
 * sonraki kayitta garanti fatura tarihinden baslar. Musteri +1 yil secmez:
 * Force serisine Force bayisinin faturasiyla ya da Zenweld'den alimda 30 gun
 * icinde kendiliginden eklenir (K-166); formda kosullari yazar.
 * Kurallar packages/data › warranty.ts; veritabani modunda kaydi sunucu
 * yapar (ayni kural).
 */
export function WarrantyRegister({ onCheck }: { onCheck: () => void }) {
  const t = useT();
  const db = useDatabase();
  const { user, api } = useAuth();
  // Veritabani modu: kaydi sunucu yapar (Asama 5.3).
  const server = api !== null;
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [sending, setSending] = useState(false);

  const [form, setForm] = useState({
    ownerName: "",
    email: "",
    phone: "",
    city: "",
    ...(user ? memberValues(user) : {}),
    postalCode: "",
    address: "",
    categorySlug: "",
    productId: "",
    serialNumber: "",
    invoiceNo: "",
    invoiceDate: "",
    sellerTaxNumber: "",
  });
  useMemberPrefill(user, memberValues, setForm);
  const [invoice, setInvoice] = useState<(WarrantyInvoiceFile & { dataUrl: string }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bot = useBotTrap();

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  /* ---------------- Seri numarasinin satis kaydi ---------------- */

  const serial = normalizeSerial(form.serialNumber);
  // Demo modu: satis kayitlari tarayicida (ornek veri).
  const localLookup = useMemo<SerialLookup | null>(() => {
    if (server || serial.length < 3) return null;
    const found = db.machineSerials.find((m) => m.serialNumber === serial);
    const basis = warrantyBasis(found);
    const product = basis.productId ? db.products.find((p) => p.id === basis.productId && isServiceableProduct(p)) : undefined;
    return { ...basis, productId: product?.id, categorySlug: product?.categorySlug, productName: product?.name };
  }, [server, serial, db.machineSerials, db.products]);
  // Veritabani modu: sunucuya sorulur (alici bilgisi gelmez).
  const [remote, setRemote] = useState<{ serial: string; lookup: SerialLookup } | null>(null);
  useEffect(() => {
    if (!server || serial.length < 3) return;
    const timer = setTimeout(async () => {
      const answer = await accountRequest<{ serial: Omit<SerialLookup, "found"> | null }>("/api/formlar", `seri?no=${encodeURIComponent(serial)}`);
      if (!answer.ok) return;
      setRemote({ serial, lookup: answer.serial ? { found: true, ...answer.serial } : { found: false, direct: false } });
    }, 300);
    return () => clearTimeout(timer);
  }, [server, serial]);
  const lookup = server ? (remote?.serial === serial ? remote.lookup : null) : localLookup;
  const modelFromSale = Boolean(lookup?.productId);
  const needsInvoice = !lookup?.direct;

  /* ---------------- Garanti baslangici (30 gun) ve Force +1 yil (K-166) ---------------- */

  const today = turkeyDateKey(new Date());
  const purchaseDate = lookup?.direct ? lookup.saleDate : form.invoiceDate || undefined;
  // Yalnizca 30 gun kurali icin; +1 yil faturadaki satici VKN'ye gore kayitta hesaplanir
  // (bayilerin VKN'si sitede gorunmez), sonucu kayittan sonra yazar.
  const preview = warrantyTerms({ registeredDay: today, purchaseDate, months: DEFAULT_WARRANTY_MONTHS, forceBonus: false });
  const forceMachine = isForceSeries(db.products.find((p) => p.id === (lookup?.productId ?? form.productId)));

  // Garanti kaydi makineler icindir: Ekipmanlar altindaki kategoriler, gruplariyla.
  const groups = db.categoryGroups
    .filter((g) => g.section === "ekipmanlar")
    .sort((a, b) => a.order - b.order)
    .map((g) => ({
      group: g,
      categories: db.categories.filter((c) => c.group === g.slug).sort((a, b) => a.order - b.order),
    }));
  // Yayindaki ve satistan kalkmis makineler; taslak yok (KARARLAR K-169).
  const models = db.products
    .filter((p) => isServiceableProduct(p) && p.categorySlug === form.categorySlug)
    .sort((a, b) => a.name.localeCompare(b.name, "tr"));

  if (outcome) {
    return (
      <div className="py-12 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <Check size={32} />
        </div>
        <h2 className="mt-6 font-display text-3xl font-bold uppercase">{t.warranty.success}</h2>
        <p className="mt-3 text-zw-grey-700" data-garanti-sonuc>
          {t.warranty.successTerms
            .replace("{start}", formatDate(outcome.startsAt ?? today))
            .replace("{end}", formatDate(outcome.expiresAt))}
          {outcome.extended && ` ${t.warranty.successForceBonus}`}
          {outcome.pending && ` ${t.warranty.successPending}`}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button variant="outline" onClick={onCheck}>
            {t.explore.checkWarranty}
          </Button>
          {user && (
            <Link href="/hesabim/garantilerim">
              <Button>{t.account.warranties}</Button>
            </Link>
          )}
        </div>
      </div>
    );
  }

  const pickInvoice = async (file: File | undefined) => {
    setError(null);
    if (!file) return setInvoice(null);
    if (!file.type.startsWith("image/") && file.type !== "application/pdf") return setError(INVOICE_FILE_ERRORS.type);
    const read = await readInvoiceFile(file, (f) => optimizeImageFile(f));
    const max = server ? INVOICE_FILE.maxBytes : INVOICE_FILE.demoMaxBytes;
    if (read.size > max) return setError(server ? INVOICE_FILE_ERRORS.size : INVOICE_FILE_ERRORS.demoSize);
    setInvoice({ url: read.dataUrl, dataUrl: read.dataUrl, name: file.name, size: read.size });
  };

  const problemText = (problem: WarrantyProblem | "duplicate") => (problem === "duplicate" ? t.warranty.duplicateSerial : t.warranty[problem]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    // Satis kaydindan gelen model formdakinin yerine gecer (sunucu da boyle yapar).
    const sent = form;
    if (server) {
      setSending(true);
      const answer = await accountRequest<{ startsAt?: string; expiresAt: string; check?: string; extended?: boolean }>("/api/formlar", "garanti", {
        ...sent,
        invoiceFile: needsInvoice && invoice ? { dataUrl: invoice.dataUrl, name: invoice.name } : undefined,
        website: bot.website,
      });
      setSending(false);
      if (!answer.ok) return setError(answer.error);
      setOutcome({ startsAt: answer.startsAt, expiresAt: answer.expiresAt, pending: answer.check === "pending", extended: answer.extended === true });
      return;
    }
    const saved = registerWarranty(sent, needsInvoice && invoice ? { url: invoice.dataUrl, name: invoice.name, size: invoice.size } : undefined);
    if (saved === null) return setError(t.common.storageFull);
    if (typeof saved === "string") return setError(problemText(saved));
    // Kayit panelde Garantiler'e duser; info@zenweld.com'a da haber verilir.
    const productName = db.products.find((p) => p.id === saved.productId)?.name ?? "";
    void notifyZenweld("garanti", warrantyNotice(saved, productName), bot.website);
    setOutcome({ startsAt: saved.startsAt, expiresAt: saved.expiresAt, pending: saved.check === "pending", extended: saved.extended });
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="max-w-xl space-y-4">
      <FormRow label={t.warranty.serialNumber} required hint={t.warranty.serialHint}>
        <Input required value={form.serialNumber} onChange={(e) => set("serialNumber", e.target.value)} />
      </FormRow>

      {lookup && (
        <Alert tone={lookup.found ? "success" : "warning"}>
          <span data-seri-sonuc={lookup.found ? (lookup.direct ? "dogrudan" : "bayi") : "yok"}>
            {!lookup.found
              ? t.warranty.serialNotFound
              : lookup.productName
                ? t.warranty.serialFound.replace("{model}", lookup.productName)
                : t.warranty.serialFoundNoModel}
            {lookup.direct && ` ${t.warranty.directSale}`}
            {lookup.direct && lookup.saleDate && ` ${t.warranty.directSaleDate.replace("{date}", formatDate(lookup.saleDate))}`}
          </span>
        </Alert>
      )}

      {!modelFromSale && (
        <>
          <FormRow label={t.warranty.category} required>
            <Select
              required
              value={form.categorySlug}
              onChange={(e) => setForm((f) => ({ ...f, categorySlug: e.target.value, productId: "" }))}
            >
              <option value="">{t.warranty.categoryPlaceholder}</option>
              {groups.map(({ group, categories }) => (
                <optgroup key={group.slug} label={group.name}>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>
          </FormRow>

          <FormRow label={t.warranty.model} required>
            <Select required disabled={!form.categorySlug} value={form.productId} onChange={(e) => set("productId", e.target.value)}>
              <option value="">{form.categorySlug ? t.warranty.modelPlaceholder : t.warranty.modelFirst}</option>
              {models.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </FormRow>
        </>
      )}

      <FormRow label={t.warranty.ownerName} required>
        <Input required value={form.ownerName} onChange={(e) => set("ownerName", e.target.value)} />
      </FormRow>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormRow label={t.auth.email} required>
          <Input type="email" required value={form.email} onChange={(e) => set("email", e.target.value)} />
        </FormRow>
        <FormRow label={t.auth.phone} required>
          <Input type="tel" required value={form.phone} onChange={(e) => set("phone", e.target.value)} />
        </FormRow>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormRow label={t.warranty.city} required>
          <Input required value={form.city} onChange={(e) => set("city", e.target.value)} />
        </FormRow>
        <FormRow label={t.warranty.postalCode} required>
          <Input
            required
            inputMode="numeric"
            maxLength={5}
            value={form.postalCode}
            onChange={(e) => set("postalCode", e.target.value.replace(/\D/g, ""))}
          />
        </FormRow>
      </div>

      <FormRow label={t.warranty.address} required>
        <Textarea required className="min-h-20" value={form.address} onChange={(e) => set("address", e.target.value)} />
      </FormRow>

      {needsInvoice && (
        <fieldset className="space-y-4 rounded-[4px] border border-zw-grey-200 p-4" data-fatura>
          <legend className="px-1 text-sm font-semibold">{t.warranty.invoiceTitle}</legend>
          <p className="text-sm text-zw-grey-600">{t.warranty.invoiceIntro}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormRow label={t.warranty.invoiceNo} required>
              <Input required maxLength={40} value={form.invoiceNo} onChange={(e) => set("invoiceNo", e.target.value)} />
            </FormRow>
            <FormRow label={t.warranty.invoiceDate} required>
              <Input type="date" required max={today} value={form.invoiceDate} onChange={(e) => set("invoiceDate", e.target.value)} />
            </FormRow>
          </div>
          <FormRow label={t.warranty.sellerTaxNumber} required hint={t.warranty.sellerTaxNumberHint}>
            <Input
              required
              inputMode="numeric"
              maxLength={11}
              value={form.sellerTaxNumber}
              onChange={(e) => set("sellerTaxNumber", e.target.value.replace(/\D/g, ""))}
            />
          </FormRow>
          <FormRow
            label={t.warranty.invoiceFile}
            required
            hint={t.warranty.invoiceFileHint.replace("{max}", String((server ? INVOICE_FILE.maxBytes : INVOICE_FILE.demoMaxBytes) / (1024 * 1024)))}
          >
            <Input type="file" accept="image/*,application/pdf" onChange={(e) => void pickInvoice(e.target.files?.[0])} />
          </FormRow>
          {invoice && <p className="text-xs text-zw-grey-600">{t.warranty.invoiceFileChosen.replace("{name}", invoice.name)}</p>}
        </fieldset>
      )}

      {preview.late && preview.daysSincePurchase !== undefined && (
        <Alert tone="warning">
          <span data-gec-kayit>
            {t.warranty.lateNotice.replace("{days}", String(preview.daysSincePurchase))}
            {forceMachine && ` ${t.warranty.forceBonusLate}`}
          </span>
        </Alert>
      )}

      {/* Force serisi: +1 yilin kosullari (K-166); musteri bir sey secmez. */}
      {forceMachine && !preview.late && (
        <Alert tone="info">
          <span data-force-garanti>{t.warranty.forceBonusNote}</span>
        </Alert>
      )}

      {bot.field}
      <KvkkNotice />

      {error && <Alert tone="danger">{error}</Alert>}

      <Button type="submit" size="lg" fullWidth disabled={sending}>
        {t.warranty.submit}
      </Button>
    </form>
  );
}
