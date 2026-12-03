"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check } from "lucide-react";
import { isValidEmail, useAuth } from "@zenweld/auth";
import {
  DEFAULT_WARRANTY_MONTHS,
  INVOICE_FILE,
  INVOICE_FILE_ERRORS,
  isValidPostalCode,
  isValidSellerTaxNumber,
  normalizeSerial,
  turkeyDateKey,
  warrantyBasis,
  warrantyTerms,
  type User,
  type WarrantyInvoiceFile,
  type WarrantyProblem,
} from "@zenweld/data";
import { listProducts, registerWarranty, useDatabase } from "@zenweld/store";
import { Alert, Button, Checkbox, FormErrorSummary, FormRow, Input, Select, Textarea, useFormErrors } from "@zenweld/ui";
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
import { useSettled } from "@/lib/use-settled";
import { FormSection, SerialHelp } from "./SerialField";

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
}

/**
 * GARANTI KAYDI (/garanti/kayit; KARARLAR K-133, K-139; IS-KURALLARI › 10)
 *
 * Ustte teklif: 24 ay garanti, 30 gun icinde online kayitta +12 ay = 36 ay.
 * Once seri numarasi yazilir: makine SAP satis kayitlarindaysa model
 * kendiliginden gelir. Fatura, model ve uzatma bolumleri seri numarasinin
 * sonucu gelince (yazma durunca) acilir; sonuc beklenirken gonderilmez. Zenweld'in dogrudan sattigi makinede fatura
 * istenmez; digerinde fatura (dosya, tarih, numara, satici VKN) zorunludur
 * ve kayit Zenweld tarafindan kontrol edilir. Fatura tarihinden 30 gunden
 * sonraki kayitta garanti fatura tarihinden baslar, uzatma kutusu kapanir.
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
    extended: false,
  });
  useMemberPrefill(user, memberValues, setForm);
  const [invoice, setInvoice] = useState<(WarrantyInvoiceFile & { dataUrl: string }) | null>(null);
  // Secilen fatura dosyasi uygun degilse (tur, boyut) hemen dosya alaninin altinda yazar.
  const [fileError, setFileError] = useState<string | null>(null);
  const bot = useBotTrap();
  // Kayit tamamlaninca form kisalir; onay mesaji gorunur ve odakli olsun (telefonda altbilgiye dusmesin).
  const successBox = useRef<HTMLDivElement>(null);
  const successTitle = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!outcome) return;
    successBox.current?.scrollIntoView({ block: "start" });
    successTitle.current?.focus({ preventScroll: true });
  }, [outcome]);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  /* ---------------- Seri numarasinin satis kaydi ---------------- */

  const serial = normalizeSerial(form.serialNumber);
  // Seri numarasi yazma durunca aranir; bagli bolumler her tusta acilip kapanmaz.
  const settledSerial = useSettled(serial);
  // Demo modu: satis kayitlari tarayicida (ornek veri).
  const localLookup = useMemo<SerialLookup | null>(() => {
    if (server || !settledSerial) return null;
    const found = db.machineSerials.find((m) => m.serialNumber === settledSerial);
    const basis = warrantyBasis(found);
    const product = basis.productId ? db.products.find((p) => p.id === basis.productId && p.active) : undefined;
    return { ...basis, productId: product?.id, categorySlug: product?.categorySlug, productName: product?.name };
  }, [server, settledSerial, db.machineSerials, db.products]);
  // Veritabani modu: sunucuya sorulur (alici bilgisi gelmez). Sunucuya
  // ulasilamazsa sonuc "bilinmiyor" olur: model ve fatura sorulur (eskisi gibi).
  const [remote, setRemote] = useState<{ serial: string; lookup: SerialLookup | null } | null>(null);
  useEffect(() => {
    if (!server || !settledSerial) return;
    let live = true;
    void accountRequest<{ serial: Omit<SerialLookup, "found"> | null }>("/api/formlar", `seri?no=${encodeURIComponent(settledSerial)}`).then((answer) => {
      if (!live) return;
      setRemote({
        serial: settledSerial,
        lookup: !answer.ok ? null : answer.serial ? { found: true, ...answer.serial } : { found: false, direct: false },
      });
    });
    return () => {
      live = false;
    };
  }, [server, settledSerial]);
  // Sonuc geldi mi (yazilan seri numarasi icin); gelmediyse bagli bolumler kapali.
  const answered = Boolean(serial) && (server ? remote?.serial === serial : settledSerial === serial);
  const pending = Boolean(serial) && !answered;
  const lookup = answered ? (server ? remote!.lookup : localLookup) : null;
  const modelFromSale = Boolean(lookup?.productId);
  const askModel = answered && !modelFromSale;
  const needsInvoice = answered && !lookup?.direct;

  /* ---------------- Garanti baslangici (30 gun) ---------------- */

  const today = turkeyDateKey(new Date());
  const purchaseDate = lookup?.direct ? lookup.saleDate : form.invoiceDate || undefined;
  const preview = warrantyTerms({ registeredDay: today, purchaseDate, months: DEFAULT_WARRANTY_MONTHS, extended: form.extended });

  // Garanti kaydi makineler icindir: Ekipmanlar altindaki kategoriler, gruplariyla.
  const groups = db.categoryGroups
    .filter((g) => g.section === "ekipmanlar")
    .sort((a, b) => a.order - b.order)
    .map((g) => ({
      group: g,
      categories: db.categories.filter((c) => c.group === g.slug).sort((a, b) => a.order - b.order),
    }));
  const models = listProducts(db)
    .filter((p) => p.categorySlug === form.categorySlug)
    .sort((a, b) => a.name.localeCompare(b.name, "tr"));

  // Kaydin kurallari (planWarranty, checkInvoiceFields) alan alan; gonderimde
  // hepsi birden gosterilir. Siparisteki e-postayla eslesme gibi kayit
  // aninda denetlenen kurallar ozette yazar.
  const filled = (key: "ownerName" | "email" | "phone" | "city" | "postalCode" | "address") => Boolean(form[key].trim());
  const v = useFormErrors({
    serialNumber: !serial && t.form.required,
    categorySlug: askModel && !form.categorySlug && t.form.choose,
    // Model listesi kategori secilince acilir; o zamana kadar yalnizca kategori isaretlenir.
    productId: askModel && Boolean(form.categorySlug) && !form.productId && t.form.choose,
    ownerName: !filled("ownerName") && t.form.required,
    email: !filled("email") ? t.form.required : !isValidEmail(form.email.trim()) && t.form.invalidEmail,
    phone: !filled("phone") && t.form.required,
    city: !filled("city") && t.form.required,
    postalCode: !filled("postalCode") ? t.form.required : !isValidPostalCode(form.postalCode.trim()) && t.warranty.invalidPostalCode,
    address: !filled("address") && t.form.required,
    invoiceNo: needsInvoice && !form.invoiceNo.trim() && t.warranty.invoiceNoRequired,
    invoiceDate: needsInvoice && (!form.invoiceDate ? t.warranty.invoiceDateInvalid : form.invoiceDate > today && t.warranty.invoiceDateFuture),
    sellerTaxNumber: needsInvoice && (!form.sellerTaxNumber ? t.form.required : !isValidSellerTaxNumber(form.sellerTaxNumber) && t.warranty.invalidSellerTaxNumber),
    invoiceFile: needsInvoice && !invoice && t.warranty.invoiceFileRequired,
  });

  if (outcome) {
    return (
      <div ref={successBox} className="scroll-mt-4 py-12 text-center" role="status">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <Check size={32} />
        </div>
        <h2 ref={successTitle} tabIndex={-1} className="mt-6 font-display text-3xl font-bold uppercase">{t.warranty.success}</h2>
        <p className="mt-3 text-zw-grey-700" data-garanti-sonuc>
          {t.warranty.successTerms
            .replace("{start}", formatDate(outcome.startsAt ?? today))
            .replace("{end}", formatDate(outcome.expiresAt))}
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
    setFileError(null);
    if (!file) return setInvoice(null);
    if (!file.type.startsWith("image/") && file.type !== "application/pdf") return setFileError(INVOICE_FILE_ERRORS.type);
    const read = await readInvoiceFile(file, (f) => optimizeImageFile(f));
    const max = server ? INVOICE_FILE.maxBytes : INVOICE_FILE.demoMaxBytes;
    if (read.size > max) return setFileError(server ? INVOICE_FILE_ERRORS.size : INVOICE_FILE_ERRORS.demoSize);
    setInvoice({ url: read.dataUrl, dataUrl: read.dataUrl, name: file.name, size: read.size });
  };

  const problemText = (problem: WarrantyProblem | "duplicate") => (problem === "duplicate" ? t.warranty.duplicateSerial : t.warranty[problem]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!v.check()) return;
    // Seri numarasinin sonucu gelmeden fatura ve model gerekip gerekmedigi bilinmez.
    if (pending) return v.fail(t.warranty.serialChecking);
    // Satis kaydindan gelen model formdakinin yerine gecer (sunucu da boyle yapar).
    const sent = { ...form, extended: form.extended && preview.extensionAllowed };
    if (server) {
      setSending(true);
      const answer = await accountRequest<{ startsAt?: string; expiresAt: string; check?: string }>("/api/formlar", "garanti", {
        ...sent,
        invoiceFile: needsInvoice && invoice ? { dataUrl: invoice.dataUrl, name: invoice.name } : undefined,
        website: bot.website,
      });
      setSending(false);
      if (!answer.ok) return v.fail(answer.error);
      setOutcome({ startsAt: answer.startsAt, expiresAt: answer.expiresAt, pending: answer.check === "pending" });
      return;
    }
    const saved = registerWarranty(sent, needsInvoice && invoice ? { url: invoice.dataUrl, name: invoice.name, size: invoice.size } : undefined);
    if (saved === null) return v.fail(t.common.storageFull);
    if (typeof saved === "string") return v.fail(problemText(saved));
    // Kayit panelde Garantiler'e duser; info@zenweld.com'a da haber verilir.
    const productName = db.products.find((p) => p.id === saved.productId)?.name ?? "";
    void notifyZenweld("garanti", warrantyNotice(saved, productName), bot.website);
    setOutcome({ startsAt: saved.startsAt, expiresAt: saved.expiresAt, pending: saved.check === "pending" });
  };

  return (
    <div className="max-w-xl space-y-8">
      <WarrantyOffer />
      <form onSubmit={(e) => void submit(e)} noValidate className="space-y-8">
        <FormErrorSummary form={v} text={t.form.summary} />

        <FormSection first title={t.warranty.sectionMachine} intro={t.warranty.sectionMachineIntro}>
          <FormRow label={t.warranty.serialNumber} required hint={t.warranty.serialHint} error={v.errors.serialNumber}>
            <Input
              required
              autoCapitalize="characters"
              spellCheck={false}
              placeholder={t.warranty.serialPlaceholder}
              value={form.serialNumber}
              onChange={(e) => set("serialNumber", e.target.value)}
            />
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
          <SerialHelp />

          {askModel && (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormRow label={t.warranty.category} required error={v.errors.categorySlug}>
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

              <FormRow label={t.warranty.model} required error={v.errors.productId}>
                <Select required disabled={!form.categorySlug} value={form.productId} onChange={(e) => set("productId", e.target.value)}>
                  <option value="">{form.categorySlug ? t.warranty.modelPlaceholder : t.warranty.modelFirst}</option>
                  {models.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </FormRow>
            </div>
          )}
        </FormSection>

        {needsInvoice && (
          <FormSection title={t.warranty.invoiceTitle} intro={t.warranty.invoiceIntro} data-fatura="">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormRow label={t.warranty.invoiceNo} required error={v.errors.invoiceNo}>
                <Input required maxLength={40} value={form.invoiceNo} onChange={(e) => set("invoiceNo", e.target.value)} />
              </FormRow>
              <FormRow label={t.warranty.invoiceDate} required error={v.errors.invoiceDate}>
                <Input type="date" required max={today} value={form.invoiceDate} onChange={(e) => set("invoiceDate", e.target.value)} />
              </FormRow>
            </div>
            <FormRow label={t.warranty.sellerTaxNumber} required hint={t.warranty.sellerTaxNumberHint} error={v.errors.sellerTaxNumber}>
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
              error={fileError ?? v.errors.invoiceFile}
            >
              <Input type="file" accept="image/*,application/pdf" onChange={(e) => void pickInvoice(e.target.files?.[0])} />
            </FormRow>
            {invoice && <p className="text-xs text-zw-grey-600">{t.warranty.invoiceFileChosen.replace("{name}", invoice.name)}</p>}
          </FormSection>
        )}

        {answered && (
          <FormSection title={t.warranty.sectionExtension}>
            {preview.late && preview.daysSincePurchase !== undefined && (
              <Alert tone="warning">
                <span data-gec-kayit>{t.warranty.lateNotice.replace("{days}", String(preview.daysSincePurchase))}</span>
              </Alert>
            )}
            {/* Uzatma bos gelir (KARARLAR K-48); secilince kart isaretlenir. */}
            <div
              data-uzatma
              className={`rounded-[4px] border-2 p-4 transition-colors ${
                !preview.extensionAllowed
                  ? "border-zw-grey-200 bg-zw-grey-50"
                  : form.extended
                    ? "border-zw-red-600 bg-zw-red-50"
                    : "border-zw-grey-200 hover:border-zw-grey-400"
              }`}
            >
              <Checkbox
                className="font-semibold"
                label={t.warranty.extendOption}
                aria-describedby="garanti-uzatma-notu"
                checked={form.extended && preview.extensionAllowed}
                disabled={!preview.extensionAllowed}
                onChange={(e) => set("extended", e.target.checked)}
              />
              <p id="garanti-uzatma-notu" className="mt-1 pl-6.5 text-sm text-zw-grey-600">
                {t.warranty.extendOptionNote}
              </p>
            </div>
          </FormSection>
        )}

        <FormSection title={t.warranty.sectionOwner}>
          <FormRow label={t.warranty.ownerName} required error={v.errors.ownerName}>
            <Input required autoComplete="name" value={form.ownerName} onChange={(e) => set("ownerName", e.target.value)} />
          </FormRow>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormRow label={t.auth.email} required error={v.errors.email}>
              <Input type="email" required autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
            </FormRow>
            <FormRow label={t.auth.phone} required error={v.errors.phone}>
              <Input type="tel" required autoComplete="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
            </FormRow>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormRow label={t.warranty.city} required error={v.errors.city}>
              <Input required autoComplete="address-level1" value={form.city} onChange={(e) => set("city", e.target.value)} />
            </FormRow>
            <FormRow label={t.warranty.postalCode} required error={v.errors.postalCode}>
              <Input
                required
                autoComplete="postal-code"
                inputMode="numeric"
                maxLength={5}
                value={form.postalCode}
                onChange={(e) => set("postalCode", e.target.value.replace(/\D/g, ""))}
              />
            </FormRow>
          </div>

          <FormRow label={t.warranty.address} required error={v.errors.address}>
            <Textarea required autoComplete="street-address" className="min-h-20" value={form.address} onChange={(e) => set("address", e.target.value)} />
          </FormRow>
        </FormSection>

        <div className="space-y-4">
          {bot.field}
          <KvkkNotice />
          <Button type="submit" size="lg" fullWidth disabled={sending}>
            {t.warranty.submit}
          </Button>
        </div>
      </form>
    </div>
  );
}

/**
 * Garanti kaydinin teklifi (KARARLAR K-133, K-139): 24 ay garanti, fatura
 * tarihinden sonraki 30 gun icinde online kayitta istenirse +12 ay.
 */
function WarrantyOffer() {
  const t = useT();
  const w = t.warranty;
  const figures = [
    { value: w.offerBase, label: w.offerBaseLabel, accent: false },
    { value: w.offerExtra, label: w.offerExtraLabel, accent: true },
    { value: w.offerTotal, label: w.offerTotalLabel, accent: false },
  ];
  return (
    <section aria-labelledby="garanti-teklifi" className="rounded-[4px] border border-zw-grey-200 bg-zw-grey-50 p-5 sm:p-6" data-garanti-teklifi>
      <h2 id="garanti-teklifi" className="font-display text-2xl font-bold uppercase leading-tight text-zw-ink">
        {w.offerTitle}
      </h2>
      <dl className="mt-4 grid grid-cols-3 divide-x divide-zw-grey-200 border-y border-zw-grey-200">
        {figures.map((f) => (
          <div key={f.label} className="flex flex-col-reverse justify-end px-2 py-3 first:pl-0 sm:px-4">
            <dt className="mt-1 text-xs leading-snug text-zw-grey-600">{f.label}</dt>
            <dd className={`font-display text-3xl font-bold uppercase leading-none sm:text-4xl ${f.accent ? "text-zw-red-600" : "text-zw-ink"}`}>{f.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-zw-grey-700">{w.offerNote}</p>
    </section>
  );
}
