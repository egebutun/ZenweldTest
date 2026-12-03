"use client";

import { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { useAuth } from "@zenweld/auth";
import {
  DEFAULT_EMAIL_ADDRESS,
  INVOICE_FILE,
  INVOICE_FILE_ERRORS,
  SERVICE_WARRANTY_LABELS,
  emailSettingOf,
  isValidPostalCode,
  isValidSellerTaxNumber,
  normalizeSerial,
  openRequestFor,
  PROVINCE_NAMES,
  provinceName,
  serialWarranty,
  serviceCreatedMail,
  type ServiceReason,
  type ServiceWarrantyState,
  type User,
} from "@zenweld/data";
import { tr } from "@zenweld/i18n";
import { addEmailMessage, createServiceRequest, getEmailSettings, listProducts, registerWarranty, useDatabase } from "@zenweld/store";
import { Button, Checkbox, FormErrorSummary, FormRow, Input, Select, Textarea, useFormErrors } from "@zenweld/ui";
import Link from "@/components/common/Link";
import { PageHero } from "@/components/common/PageShell";
import { KvkkNotice } from "@/components/legal/LegalLink";
import { useBotTrap } from "@/components/common/BotTrap";
import { accountRequest } from "@/lib/account-api";
import { serviceNotice } from "@/lib/form-text";
import { useT } from "@/lib/i18n-client";
import { notifyZenweld } from "@/lib/notify";
import { useMemberPrefill } from "@/lib/member-prefill";
import { readInvoiceFile } from "@/lib/stored-file";
import { useSettled } from "@/lib/use-settled";
import { FormSection, SerialHelp } from "@/components/warranty/SerialField";
import { formatDate, localDateKey, optimizeImageFile } from "@zenweld/utils";

/** Makine turu bu gruplardaki kategorilerden secilir (Kaynak, Lazer). */
const MACHINE_GROUPS = ["kaynak-makineleri", "lazer-makineleri"];
const REASONS: ServiceReason[] = ["kurulum", "bakim", "onarim", "egitim"];
const COMPLAINT_MAX = 400;

const EMPTY = {
  serialNumber: "",
  categorySlug: "",
  productId: "",
  complaint: "",
  companyName: "",
  address: "",
  city: "",
  district: "",
  email: "",
  phone: "",
  contactName: "",
  contactGsm: "",
};

/**
 * SERVIS TALEBI (Destek ve Garanti > Destek)
 *
 * Form uc baslikli bolumdur: Makine (seri numarasi; sonucu gelince garanti
 * durumu, gerekirse makine turu ve model), Talep (neden, sikayet), Iletisim.
 * Seri numarasi ilk sorulur; talep en yakin servis noktasina kendiliginden
 * atanir ve panelde Servis Kayitlari'na duser; musteriye "talebiniz alindi"
 * e-postasi gider (servis bilgisi yok). Il 81 illik listeden secilir; KVKK
 * metni bilgilerin yetkili servisle paylasildigini soyler (KARARLAR K-117,
 * K-134, K-143). Durum sorgusu: /servis-talebi/durum. Formdaki baglantilar (garanti kosullari, gizlilik
 * sozlesmesi) yeni sekmede acilir; boylece doldurulan form kaybolmaz.
 */
/** Seri numarasinin sonucu: satis kaydi (model), dogrudan satis, garanti durumu. */
type SerialLookup = { productId?: string; productName?: string; categorySlug?: string; direct: boolean; state: ServiceWarrantyState; expiresAt?: string };

const memberValues = (user: User) => ({
  companyName: user.companyName || `${user.firstName} ${user.lastName}`.trim(),
  email: user.email,
  phone: user.phone ?? "",
  city: provinceName(user.city) ?? "",
  contactName: `${user.firstName} ${user.lastName}`.trim(),
});

export default function ServiceRequestPage() {
  const t = useT();
  const db = useDatabase();
  const { user, api } = useAuth();
  // Veritabani modu: talebi sunucu kaydeder (Asama 5.3).
  const server = api !== null;
  const [sending, setSending] = useState(false);

  const [form, setForm] = useState(() => ({ ...EMPTY, ...(user ? memberValues(user) : {}) }));
  useMemberPrefill(user, memberValues, setForm);
  const [reasons, setReasons] = useState<ServiceReason[]>([]);
  const [consent, setConsent] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const bot = useBotTrap();

  const set = (key: keyof typeof EMPTY, value: string) => setForm((f) => ({ ...f, [key]: value }));

  // Seri numarasi (K-134): satis kayitlarinda varsa model oradan gelir; garanti durumu gosterilir.
  // Garanti kaydi yoksa musteri faturasini ekleyebilir; garanti kaydi da acilir (K-143).
  // Seri numarasi yazma durunca aranir; bagli bolumler her tusta acilip kapanmaz.
  // Sunucuya ulasilamazsa sonuc "bilinmiyor" olur: makine turu ve model sorulur.
  const serial = normalizeSerial(form.serialNumber);
  const settledSerial = useSettled(serial);
  const [found, setFound] = useState<{ serial: string; lookup: SerialLookup | null } | null>(null);
  useEffect(() => {
    if (!settledSerial) return;
    if (!server) {
      const sold = db.machineSerials.find((m) => normalizeSerial(m.serialNumber) === settledSerial);
      const product = sold?.productId ? db.products.find((p) => p.id === sold.productId && p.active) : undefined;
      const { state, warranty } = serialWarranty(settledSerial, db.warranties, localDateKey());
      return setFound({
        serial: settledSerial,
        lookup: { productId: product?.id, productName: product?.name, categorySlug: product?.categorySlug, direct: sold?.buyerKind === "customer", state, expiresAt: warranty?.expiresAt },
      });
    }
    let live = true;
    void accountRequest<{ serial: { productId?: string; productName?: string; categorySlug?: string; direct: boolean } | null; warranty: { state: ServiceWarrantyState; expiresAt?: string } }>(
      "/api/formlar",
      `seri?no=${encodeURIComponent(settledSerial)}`,
    ).then((answer) => {
      if (!live) return;
      setFound({
        serial: settledSerial,
        lookup: answer.ok ? { ...(answer.serial ?? { direct: false }), state: answer.warranty.state, expiresAt: answer.warranty.expiresAt } : null,
      });
    });
    return () => {
      live = false;
    };
  }, [settledSerial, server, db]);
  // Sonuc yazilan seri numarasi icin geldi mi; gelmediyse bagli alanlar kapali.
  const answered = Boolean(serial) && found?.serial === serial;
  const pending = Boolean(serial) && !answered;
  const lookup = answered ? found!.lookup : null;
  const fromSale = Boolean(lookup?.productId);
  const askMachine = answered && !fromSale;
  const [addWarranty, setAddWarranty] = useState(false);
  const [invoice, setInvoice] = useState({ postalCode: "", invoiceNo: "", invoiceDate: "", sellerTaxNumber: "" });
  const [invoiceFile, setInvoiceFile] = useState<{ dataUrl: string; name: string; size: number } | null>(null);
  // Secilen dosya uygun degilse (tur, boyut) hemen dosya alaninin altinda yazar.
  const [fileError, setFileError] = useState<string | null>(null);
  const withWarranty = addWarranty && lookup?.state === "none";
  const needsInvoice = withWarranty && !lookup.direct;
  const pickInvoice = async (file: File | undefined) => {
    setFileError(null);
    if (!file) return setInvoiceFile(null);
    if (!file.type.startsWith("image/") && file.type !== "application/pdf") return setFileError(INVOICE_FILE_ERRORS.type);
    const read = await readInvoiceFile(file, (f) => optimizeImageFile(f));
    if (read.size > (server ? INVOICE_FILE.maxBytes : INVOICE_FILE.demoMaxBytes)) return setFileError(server ? INVOICE_FILE_ERRORS.size : INVOICE_FILE_ERRORS.demoSize);
    setInvoiceFile({ dataUrl: read.dataUrl, name: file.name, size: read.size });
  };

  // Alanlarin sorunlari; gonderimde hepsi birden gosterilir. Model satis
  // kaydindan geldiyse kategori ve model sorulmaz. Fatura eklenince garanti
  // kaydinin kurallari (planWarranty, checkInvoiceFields) alan alan gosterilir;
  // kaydin kendisi yine gonderimde denetlenir.
  const filled = (key: keyof typeof EMPTY) => Boolean(form[key].trim());
  const today = localDateKey();
  const v = useFormErrors({
    serialNumber: !serial && t.service.serialRequired,
    postalCode: withWarranty && !isValidPostalCode(invoice.postalCode.trim()) && t.warranty.invalidPostalCode,
    invoiceNo: needsInvoice && !invoice.invoiceNo.trim() && t.warranty.invoiceNoRequired,
    invoiceDate: needsInvoice && (!invoice.invoiceDate ? t.warranty.invoiceDateInvalid : invoice.invoiceDate > today && t.warranty.invoiceDateFuture),
    sellerTaxNumber: needsInvoice && !isValidSellerTaxNumber(invoice.sellerTaxNumber) && t.warranty.invalidSellerTaxNumber,
    invoiceFile: needsInvoice && !invoiceFile && t.warranty.invoiceFileRequired,
    categorySlug: askMachine && !filled("categorySlug") && t.form.choose,
    // Model listesi kategori secilince acilir; o zamana kadar yalnizca kategori isaretlenir.
    productId: askMachine && filled("categorySlug") && !filled("productId") && t.form.choose,
    reasons: reasons.length === 0 && t.service.reasonRequired,
    complaint: !filled("complaint") && t.form.required,
    companyName: !filled("companyName") && t.form.required,
    address: !filled("address") && t.form.required,
    city: !filled("city") ? t.form.choose : !provinceName(form.city) && t.service.cityInvalid,
    district: !filled("district") && t.form.required,
    email: !filled("email") && t.form.required,
    phone: !filled("phone") && t.form.required,
    contactName: !filled("contactName") && t.form.required,
    contactGsm: !filled("contactGsm") && t.form.required,
    consent: !consent && t.service.consentRequired,
  });

  const groups = useMemo(
    () =>
      MACHINE_GROUPS.map((slug) => db.categoryGroups.find((g) => g.slug === slug))
        .filter((g) => g !== undefined)
        .map((g) => ({
          group: g,
          categories: db.categories
            .filter((c) => c.group === g.slug)
            .sort((a, b) => a.order - b.order),
        })),
    [db],
  );

  const models = useMemo(
    () =>
      listProducts(db)
        .filter((p) => p.categorySlug === form.categorySlug)
        .sort((a, b) => a.name.localeCompare(b.name, "tr")),
    [db, form.categorySlug],
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!v.check()) return;
    // Seri numarasinin sonucu gelmeden model ve garanti durumu bilinmez.
    if (pending) return v.fail(t.warranty.serialChecking);
    const machine = fromSale ? { categorySlug: lookup!.categorySlug!, productId: lookup!.productId! } : { categorySlug: form.categorySlug, productId: form.productId };
    const warrantyForm = withWarranty ? { ...invoice, ...(needsInvoice && invoiceFile ? { invoiceFile: { dataUrl: invoiceFile.dataUrl, name: invoiceFile.name } } : {}) } : undefined;

    if (server) {
      setSending(true);
      const answer = await accountRequest<{ code: string }>("/api/formlar", "servis", {
        ...form,
        ...machine,
        reasons,
        consent,
        warranty: warrantyForm,
        website: bot.website,
      });
      setSending(false);
      if (!answer.ok) return v.fail(answer.error);
      setCode(answer.code);
      window.scrollTo({ top: 0 });
      return;
    }

    // Ayni makinede acik talep varken yeni talep acilmaz (K-159); garanti kaydindan once.
    if (openRequestFor(serial, db.serviceRequests)) return v.fail(t.service.openRequest);
    // Garanti kaydi (demo; sunucu da ayni kurali uygular): kayit formun bilgileriyle.
    if (warrantyForm) {
      const saved = registerWarranty(
        {
          ...warrantyForm,
          ownerName: form.contactName,
          email: form.email,
          phone: form.contactGsm,
          city: form.city,
          address: `${form.address}, ${form.district}`,
          serialNumber: serial,
          categorySlug: machine.categorySlug,
          productId: machine.productId,
          extended: false,
        },
        needsInvoice && invoiceFile ? { url: invoiceFile.dataUrl, name: invoiceFile.name, size: invoiceFile.size } : undefined,
      );
      if (saved === null) return v.fail(t.common.storageFull);
      if (saved === "duplicate") return v.fail(t.warranty.duplicateSerial);
      if (typeof saved === "string") return v.fail(t.warranty[saved]);
    }
    const product = db.products.find((p) => p.id === machine.productId);
    const record = createServiceRequest({
      ...form,
      ...machine,
      serialNumber: serial,
      productName: product?.name ?? "",
      reasons,
      userId: user?.id,
    });
    if (record === "open") return v.fail(t.service.openRequest);
    if (!record) return v.fail(t.common.storageFull);
    // Talep panelde Servis Kayitlari'na duser; info@zenweld.com'a da haber verilir.
    void notifyZenweld("servis", serviceNotice(record, t), bot.website);
    // Musteriye "talebiniz alindi" e-postasi: demo modunda gonderilmez, talebin
    // yazismalarina "Gonderilmedi" olarak yazilir (KARARLAR K-116, K-117).
    const mail = serviceCreatedMail(record, db.categories.find((c) => c.slug === record.categorySlug)?.name);
    addEmailMessage({
      type: "servis",
      direction: "out",
      from: emailSettingOf(getEmailSettings(db), "servis").sender ?? DEFAULT_EMAIL_ADDRESS,
      to: [record.email],
      subject: mail.subject,
      body: mail.body,
      status: "skipped",
      error: tr.panel.emailNotSent,
      entityType: "service_requests",
      entityId: record.id,
      sourcePath: "/servis-talebi",
    });
    setCode(record.code);
    window.scrollTo({ top: 0 });
  };

  // Uye talebini Hesabim › Servis Taleplerim'de izler (yonetici hesabinda bu sayfa yok).
  const member = Boolean(user) && user?.role !== "admin";

  if (code) {
    return (
      <div className="zw-container py-20">
        <div className="mx-auto max-w-lg text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <Check size={32} />
          </div>
          <h1 className="mt-6 font-display text-3xl font-bold uppercase">{t.service.successTitle}</h1>
          <p className="mt-3 text-zw-grey-600">{t.service.successText.replace("{code}", code)}</p>
          <p className="mt-2 text-sm text-zw-grey-600">{t.service.successAssigned}</p>
          {member ? (
            <p className="mt-2 text-sm text-zw-grey-600">{t.service.successMember}</p>
          ) : (
            <p className="mt-2 text-sm text-zw-grey-600">
              {t.service.successStatus}{" "}
              <Link href="/servis-talebi/durum" className="font-semibold text-zw-red-600 hover:underline">
                {t.service.statusLink}
              </Link>
            </p>
          )}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {member && (
              <Link href="/hesabim/servis-taleplerim">
                <Button>{t.account.myServiceRequests}</Button>
              </Link>
            )}
            <Button
              variant="outline"
              onClick={() => {
                setCode(null);
                setReasons([]);
                setConsent(false);
                setForm((f) => ({ ...f, serialNumber: "", categorySlug: "", productId: "", complaint: "" }));
                setAddWarranty(false);
                setInvoiceFile(null);
                v.reset();
              }}
            >
              {t.service.newRequest}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHero title={t.service.title} />

      <div className="zw-container max-w-3xl py-10">
        <h2 className="font-display text-3xl font-bold uppercase">{t.service.formTitle}</h2>
        <p className="mt-2 text-zw-grey-700">
          {t.service.warrantyNoteBefore}
          <Link
            href="/garanti/kosullar"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-zw-ink underline underline-offset-2 hover:text-zw-red-600"
          >
            {t.service.warrantyNoteLink}
          </Link>
          {t.service.warrantyNoteAfter}
        </p>
        <p className="mt-1 text-sm text-zw-grey-600">
          {t.service.statusAsk}{" "}
          <Link href="/servis-talebi/durum" className="font-semibold text-zw-red-600 hover:underline">
            {t.service.statusLink}
          </Link>
        </p>

        <form onSubmit={(e) => void submit(e)} className="mt-8 space-y-8" noValidate>
          <FormErrorSummary form={v} text={t.form.summary} />

          <FormSection first title={t.service.sectionMachine} intro={t.service.sectionMachineIntro}>
            <FormRow label={t.service.serial} required hint={t.service.serialHint} error={v.errors.serialNumber}>
              <Input
                autoCapitalize="characters"
                spellCheck={false}
                placeholder={t.warranty.serialPlaceholder}
                value={form.serialNumber}
                onChange={(e) => set("serialNumber", e.target.value)}
              />
            </FormRow>
            {lookup && (
              <div className="space-y-2 rounded-[4px] border border-zw-grey-200 p-3 text-sm" data-servis-seri={lookup.state}>
                {lookup.productName && <p>{t.service.serialFound.replace("{model}", lookup.productName)}</p>}
                <p>
                  {t.service.warrantyStatus}: <b>{SERVICE_WARRANTY_LABELS[lookup.state]}</b>
                  {lookup.expiresAt && lookup.state !== "none" ? ` (bitiş ${formatDate(lookup.expiresAt)})` : ""}
                </p>
                {lookup.state === "none" && (
                  <>
                    <p className="text-zw-grey-600">{t.service.warrantyNone}</p>
                    <Checkbox label={t.service.addInvoice} checked={addWarranty} onChange={(e) => setAddWarranty(e.target.checked)} />
                  </>
                )}
                {addWarranty && lookup.state === "none" && (
                  <div className="grid gap-3 sm:grid-cols-2" data-servis-fatura>
                    <FormRow label={t.service.postalCode} required error={v.errors.postalCode}>
                      <Input inputMode="numeric" maxLength={5} value={invoice.postalCode} onChange={(e) => setInvoice((v) => ({ ...v, postalCode: e.target.value.replace(/\D/g, "") }))} />
                    </FormRow>
                    {!lookup.direct && (
                      <>
                        <FormRow label={t.warranty.invoiceNo} required error={v.errors.invoiceNo}>
                          <Input maxLength={40} value={invoice.invoiceNo} onChange={(e) => setInvoice((v) => ({ ...v, invoiceNo: e.target.value }))} />
                        </FormRow>
                        <FormRow label={t.warranty.invoiceDate} required error={v.errors.invoiceDate}>
                          <Input type="date" max={localDateKey()} value={invoice.invoiceDate} onChange={(e) => setInvoice((v) => ({ ...v, invoiceDate: e.target.value }))} />
                        </FormRow>
                        <FormRow label={t.warranty.sellerTaxNumber} required error={v.errors.sellerTaxNumber}>
                          <Input inputMode="numeric" maxLength={11} value={invoice.sellerTaxNumber} onChange={(e) => setInvoice((v) => ({ ...v, sellerTaxNumber: e.target.value.replace(/\D/g, "") }))} />
                        </FormRow>
                        <div className="sm:col-span-2">
                          <FormRow label={t.warranty.invoiceFile} required error={fileError ?? v.errors.invoiceFile}>
                            <Input type="file" accept="image/*,application/pdf" onChange={(e) => void pickInvoice(e.target.files?.[0])} />
                          </FormRow>
                          {invoiceFile && <p className="mt-1 text-xs text-zw-grey-600">{t.warranty.invoiceFileChosen.replace("{name}", invoiceFile.name)}</p>}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
            <SerialHelp />
            {askMachine && (
              <div className="grid gap-4 sm:grid-cols-2">
                <FormRow label={t.service.machine} required error={v.errors.categorySlug}>
                  <Select
                    value={form.categorySlug}
                    onChange={(e) => setForm((f) => ({ ...f, categorySlug: e.target.value, productId: "" }))}
                  >
                    <option value="">{t.service.machinePlaceholder}</option>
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
                <FormRow label={t.service.model} required error={v.errors.productId}>
                  <Select
                    value={form.productId}
                    disabled={!form.categorySlug}
                    onChange={(e) => set("productId", e.target.value)}
                  >
                    <option value="">{form.categorySlug ? t.service.modelPlaceholder : t.service.modelFirst}</option>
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

          <FormSection title={t.service.sectionRequest} intro={t.service.sectionRequestIntro}>
            <FormRow label={t.service.reason} required group error={v.errors.reasons}>
              <div className="mt-1 grid gap-2 sm:grid-cols-2">
                {REASONS.map((r) => (
                  <Checkbox
                    key={r}
                    label={t.service.reasons[r]}
                    checked={reasons.includes(r)}
                    onChange={(e) =>
                      setReasons((list) => (e.target.checked ? [...list, r] : list.filter((x) => x !== r)))
                    }
                  />
                ))}
              </div>
            </FormRow>

            <FormRow
              label={t.service.complaint}
              required
              error={v.errors.complaint}
              hint={`${form.complaint.length}/${COMPLAINT_MAX}`}
            >
              <Textarea
                maxLength={COMPLAINT_MAX}
                value={form.complaint}
                onChange={(e) => set("complaint", e.target.value.slice(0, COMPLAINT_MAX))}
              />
            </FormRow>
          </FormSection>

          <FormSection title={t.service.customer} intro={t.service.sectionContactIntro}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <FormRow label={t.service.companyName} required error={v.errors.companyName}>
                  <Input autoComplete="organization" value={form.companyName} onChange={(e) => set("companyName", e.target.value)} />
                </FormRow>
              </div>
              <div className="sm:col-span-2">
                <FormRow label={t.service.address} required error={v.errors.address}>
                  <Textarea
                    className="min-h-20"
                    autoComplete="street-address"
                    value={form.address}
                    onChange={(e) => set("address", e.target.value)}
                  />
                </FormRow>
              </div>
              <FormRow label={t.service.city} required error={v.errors.city}>
                <Select autoComplete="address-level1" value={form.city} onChange={(e) => set("city", e.target.value)}>
                  <option value="">{t.service.cityPlaceholder}</option>
                  {PROVINCE_NAMES.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </Select>
              </FormRow>
              <FormRow label={t.service.district} required error={v.errors.district}>
                <Input autoComplete="address-level2" value={form.district} onChange={(e) => set("district", e.target.value)} />
              </FormRow>
              <FormRow label={t.service.email} required error={v.errors.email}>
                <Input type="email" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
              </FormRow>
              <FormRow label={t.service.phone} required error={v.errors.phone}>
                <Input type="tel" autoComplete="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
              </FormRow>
              <FormRow label={t.service.contactName} required error={v.errors.contactName}>
                <Input autoComplete="name" value={form.contactName} onChange={(e) => set("contactName", e.target.value)} />
              </FormRow>
              <FormRow label={t.service.contactGsm} required error={v.errors.contactGsm}>
                <Input type="tel" autoComplete="tel" value={form.contactGsm} onChange={(e) => set("contactGsm", e.target.value)} />
              </FormRow>
            </div>
          </FormSection>

          <div className="space-y-3 border-t border-zw-grey-200 pt-8">
            <p data-paylasim className="text-sm text-zw-grey-700">
              {t.service.sharingNotice}
            </p>
            <Checkbox
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              error={v.errors.consent}
              label={
                <>
                  {t.service.consentBefore}
                  <Link
                    href="/yasal/gizlilik"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-zw-ink underline underline-offset-2 hover:text-zw-red-600"
                  >
                    {t.service.consentLink}
                  </Link>
                  {t.service.consentAfter}
                </>
              }
            />
            <KvkkNotice className="ml-6.5" />
          </div>

          {bot.field}

          <Button type="submit" size="lg" disabled={sending}>
            {t.service.submit}
          </Button>
        </form>
      </div>
    </>
  );
}
