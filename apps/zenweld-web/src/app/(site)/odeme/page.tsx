"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, CreditCard, Landmark, User as UserIcon } from "lucide-react";
import { useAuth } from "@zenweld/auth";
import {
  cardInstallments,
  posCommission,
  installmentQuote,
  MAX_OPEN_TRANSFERS,
  orderItemsFromLines,
  type OrderAddress,
  type OrderInvoice,
  type PaymentMethod,
  transferDueAt,
  transferLimitReached,
} from "@zenweld/data";
import {
  getShopSettings,
  placeOrder,
  useDatabase,
  type NewOrder,
} from "@zenweld/store";
import { Alert, Button, EmptyState, FormRow, Input, Modal, Textarea } from "@zenweld/ui";
import { fill, formatPrice } from "@zenweld/utils";
import Link from "@/components/common/Link";
import { ButtonLink } from "@/components/common/ButtonLink";
import { KvkkNotice } from "@/components/legal/LegalLink";
import { useBotTrap } from "@/components/common/BotTrap";
import { accountRequest } from "@/lib/account-api";
import { useAddresses } from "@/lib/addresses";
import { useCardPaymentOpen } from "@/lib/card-payment";
import { AddressFields, EMPTY_ADDRESS, addressComplete } from "@/components/shop/AddressFields";
import { BankAccounts } from "@/components/shop/BankAccounts";
import { CardPayment, EMPTY_CARD, type CardDraft } from "@/components/shop/CardPayment";
import {
  useDocumentTitle,
  LegalDocument,
  orderLegalContext,
  type LegalDocumentKind,
} from "@/components/shop/LegalDocument";
import { OrderSummary } from "@/components/shop/OrderSummary";
import { useCart } from "@/lib/cart";
import { couponProblemText } from "@/lib/coupon";
import { useT } from "@/lib/i18n-client";
import { notifyZenweld } from "@/lib/notify";
import { orderNotice } from "@/lib/order-text";
import { clearOrderRequestId, orderRequestId } from "@/lib/order-request";
import {
  cardBrand,
  cardProgram,
  digitsOnly,
  isValidCardNumber,
  isValidExpiry,
  isValidTaxNumber,
  isValidTcKimlikNo,
} from "@/lib/payment";

type InvoiceField = "fullName" | "tcKimlikNo" | "companyName" | "taxOffice" | "taxNumber";

/** 3D Secure onayini taklit eden bekleme (demo). */
const DEMO_3DS_MS = 1500;

/**
 * ODEME SAYFASI
 *
 * Yalnizca uyeler siparis verebilir. Adimlar tek sayfadadir: teslimat
 * adresi, fatura bilgileri, odeme yontemi (kart + taksit ya da havale/EFT)
 * ve sozlesme onayi. Siparis kaydedilince musteri siparis detayina gider.
 */
export default function CheckoutPage() {
  const t = useT();
  const router = useRouter();
  const db = useDatabase();
  const cart = useCart();
  const { user, ready, api } = useAuth();
  // Veritabani modu: siparisi sunucu kaydeder (Asama 5.2, KARARLAR K-97).
  const server = api !== null;
  const shop = getShopSettings(db);
  const docTitle = useDocumentTitle();

  const { addresses: saved, ready: addressesReady, save: saveAddress } = useAddresses();
  const [addressId, setAddressId] = useState<string | null>(null);
  const [newAddress, setNewAddress] = useState<OrderAddress & { title: string }>({
    ...EMPTY_ADDRESS,
    title: "",
  });
  const [saveNew, setSaveNew] = useState(true);

  const [invoiceType, setInvoiceType] = useState<OrderInvoice["type"] | null>(null);
  // null: alan henuz degistirilmedi, uyenin profilindeki deger kullanilir.
  // Kullanicinin bosalttigi alan bos kalir (profil degeri geri gelmez).
  const [invoice, setInvoice] = useState<Record<InvoiceField, string | null>>({
    fullName: null,
    tcKimlikNo: null,
    companyName: null,
    taxOffice: null,
    taxNumber: null,
  });
  const [sameAddress, setSameAddress] = useState(true);
  const [invoiceAddress, setInvoiceAddress] = useState<OrderAddress>(EMPTY_ADDRESS);

  // Kart kapaliysa (K-182: canli adreste saglayici temsili) yalnizca havale.
  const cardOpen = useCardPaymentOpen();
  const [method, setMethod] = useState<PaymentMethod>(cardOpen ? "card" : "transfer");
  const [card, setCard] = useState<CardDraft>(EMPTY_CARD);
  const [note, setNote] = useState("");
  const [consent, setConsent] = useState(false);
  const [doc, setDoc] = useState<LegalDocumentKind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [placed, setPlaced] = useState(false);
  const bot = useBotTrap();
  // Musteri 3D Secure beklemesinde sayfadan cikarsa ("Sepete don", Geri)
  // siparis verilmez, sepet bosalmaz (kod incelemesi 8.6).
  const left = useRef(false);
  useEffect(() => {
    left.current = false;
    return () => {
      left.current = true;
    };
  }, []);

  if (!ready || !cart.ready || !addressesReady || placed) {
    return <div className="zw-container py-20 text-center text-zw-grey-500">{t.common.loading}</div>;
  }

  if (!user) {
    return (
      <div className="zw-container py-16">
        <EmptyState
          icon={<UserIcon size={40} />}
          title={t.checkout.loginRequired}
          text={t.checkout.loginRequiredText}
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <ButtonLink href="/giris?next=/odeme" size="lg">{t.nav.login}</ButtonLink>
              <ButtonLink href="/kayit?next=/odeme" size="lg" variant="outline">
                  {t.nav.register}
                </ButtonLink>
            </div>
          }
        />
      </div>
    );
  }

  if (cart.lines.length === 0) {
    return (
      <div className="zw-container py-16">
        <EmptyState
          title={t.cart.empty}
          text={t.cart.emptyText}
          action={
            <ButtonLink href="/" size="lg">{t.cart.continueShopping}</ButtonLink>
          }
        />
      </div>
    );
  }

  // Varsayilanlar uyeden gelir; kullanici degistirene kadar bunlar gecerli.
  const selectedId = addressId ?? saved[0]?.id ?? "new";
  const selectedSaved = saved.find((a) => a.id === selectedId);
  const shipping: OrderAddress = selectedSaved
    ? {
        fullName: selectedSaved.fullName,
        phone: selectedSaved.phone,
        city: selectedSaved.city,
        district: selectedSaved.district,
        line: selectedSaved.line,
      }
    : newAddress;
  const type = invoiceType ?? (user.role === "business" ? "corporate" : "individual");
  const inv = {
    fullName: invoice.fullName ?? `${user.firstName} ${user.lastName}`,
    tcKimlikNo: invoice.tcKimlikNo ?? "",
    companyName: invoice.companyName ?? user.companyName ?? "",
    taxOffice: invoice.taxOffice ?? user.taxOffice ?? "",
    taxNumber: invoice.taxNumber ?? user.taxNumber ?? "",
  };
  const billingAddress = sameAddress ? shipping : invoiceAddress;

  const { totals } = cart;
  // Uygulanan kupon (K-85); indirim satirlara dagitilmis olarak kaydedilir.
  const applied = cart.coupon?.result.ok ? cart.coupon.result : undefined;
  // Kartin bankasi (POS) ve sunulan taksitler; POS yoksa kartla odeme alinamaz.
  const { pos, options } = cardInstallments(totals.total, cardProgram(card.number), shop);
  const option = options.find((o) => o.count === card.installments) ?? options[0] ?? { count: 1, ratePercent: 0, enabled: true };
  const quote = method === "card" ? installmentQuote(totals.total, option) : { fee: 0, grandTotal: totals.total };

  // Siparisin taslagi: sozlesme onizlemesi ve kayit ayni nesneden uretilir.
  const draft: NewOrder = {
    userId: user.id,
    customerName: `${user.firstName} ${user.lastName}`,
    email: user.email,
    phone: shipping.phone || user.phone,
    shippingAddress: shipping,
    invoice:
      type === "corporate"
        ? {
            type,
            companyName: inv.companyName,
            taxOffice: inv.taxOffice,
            taxNumber: inv.taxNumber,
            address: billingAddress,
          }
        : { type, fullName: inv.fullName, tcKimlikNo: inv.tcKimlikNo, address: billingAddress },
    // Sunucudaki siparisle ayni satirlar (packages/data › cart.ts; Not 3.3).
    items: orderItemsFromLines(cart.lines, applied?.lineDiscounts),
    subtotal: totals.subtotal,
    coupon: applied ? { couponId: applied.couponId, code: applied.code, discount: applied.discount } : undefined,
    vat: totals.vat,
    shipping: totals.shipping,
    installmentFee: quote.fee,
    total: quote.grandTotal,
    payment:
      method === "card"
        ? {
            method,
            installments: option.count,
            cardBrand: cardBrand(card.number),
            cardProgram: cardProgram(card.number),
            cardLast4: digitsOnly(card.number).slice(-4),
            posId: pos?.id,
            posName: pos?.name,
            commissionPercent: pos ? posCommission(pos, option.count) : undefined,
          }
        : { method },
    customerNote: note.trim() || undefined,
    termsAcceptedAt: "",
  };

  const legalContext = orderLegalContext(draft, new Date().toISOString(), t);

  const validate = (): string | null => {
    // Sepete eklendikten sonra stogu biten urun siparise giremez (K-82).
    if (cart.hasOutOfStock) return t.cart.outOfStockBlock;
    // Adet stoktan fazla (stok sonradan azaldi; K-181).
    if (cart.hasOverStock) return t.cart.stockLimitBlock;
    // Kupon siparis aninda yeniden denetlenir (sure, sinirlar, uyenin hakki).
    if (cart.coupon && !cart.coupon.result.ok) {
      return fill(t.cart.couponBlock, { reason: couponProblemText(cart.coupon.result, t) });
    }
    // Odemesi beklenen havale siparisi sinirda (K-179); veritabani modunda sunucu denetler.
    if (!server && method === "transfer" && user && transferLimitReached(db.orders.filter((o) => o.userId === user.id), new Date())) {
      return fill(cardOpen ? t.checkout.transferLimit : t.checkout.transferLimitNoCard, { count: MAX_OPEN_TRANSFERS });
    }
    if (!addressComplete(shipping)) return t.checkout.required;
    if (!addressComplete(billingAddress)) return t.checkout.required;
    if (type === "individual") {
      if (!inv.fullName.trim()) return t.checkout.required;
      if (!isValidTcKimlikNo(inv.tcKimlikNo)) return t.checkout.invalidTc;
    } else {
      if (!inv.companyName.trim() || !inv.taxOffice.trim()) return t.checkout.required;
      if (!isValidTaxNumber(inv.taxNumber)) return t.checkout.invalidTax;
    }
    if (method === "card") {
      if (!cardOpen) return t.checkout.cardClosed;
      if (!card.holder.trim()) return t.checkout.required;
      if (!isValidCardNumber(card.number)) return t.checkout.invalidCard;
      if (!isValidExpiry(card.expiry)) return t.checkout.invalidExpiry;
      if (!/^\d{3,4}$/.test(card.cvc)) return t.checkout.invalidCvc;
      if (!pos) return t.checkout.noPos;
    }
    if (!consent) return t.checkout.consentRequired;
    return null;
  };

  const saveNewAddress = () => {
    if (!selectedSaved && saveNew) {
      const { title, ...address } = newAddress;
      void saveAddress({ ...address, title: title.trim() || t.checkout.shippingAddress });
    }
  };

  /** 3D Secure onayi taklidi (gercek POS baglanana kadar; K-97). Sayfadan cikildiysa false. */
  const confirm3ds = () => new Promise<boolean>((resolve) => setTimeout(() => resolve(!left.current), DEMO_3DS_MS));

  /**
   * Veritabani modu: tarayici yalnizca sepet satirlarini, kupon kodunu,
   * adres ve fatura bilgisini, odeme yontemini ve kartin ilk 6 ve son 4
   * hanesini gonderir; tutari sunucu yeniden hesaplar. Musterinin gordugu
   * tutar (expectedTotal) tutmazsa siparis alinmaz ve yeni tutar soylenir.
   * Istek kimligi (requestId): yanit ulasmazsa yeniden basilinca ayni
   * siparis doner, ikincisi acilmaz (lib/order-request.ts).
   * 409: sunucudaki fiyat, stok, kupon, kargo ya da taksit sayfadakinden
   * farkli (sayfa acildiktan sonra panelde degisti). Sayfanin katalogu
   * sunucudan yeniden alinir; sepet yeni tutari (ya da stokta olmayan
   * urunu) gosterir, musteri yeniden basinca siparis yeni tutarla gecer.
   * Formdaki bilgiler korunur.
   */
  const submitToServer = async () => {
    setProcessing(true);
    if (method === "card" && !(await confirm3ds())) return;
    const digits = digitsOnly(card.number);
    const lines = cart.lines.map((l) => ({ productId: l.product.id, variantId: l.variantId, quantity: l.quantity }));
    const answer = await accountRequest<{ code: string }>("/api/siparis", "ver", {
      lines,
      couponCode: cart.coupon?.code,
      shippingAddress: shipping,
      invoice: draft.invoice,
      termsAccepted: consent,
      payment:
        method === "card"
          ? { method, cardBin: digits.slice(0, 6), cardLast4: digits.slice(-4), installments: option.count }
          : { method },
      customerNote: note.trim() || undefined,
      expectedTotal: quote.grandTotal,
      requestId: orderRequestId(lines),
    });
    if (!answer.ok) {
      setProcessing(false);
      setError(answer.error === t.auth.errors.unreachable ? t.checkout.failed : answer.error);
      if (answer.status === 409) router.refresh();
      return;
    }
    clearOrderRequestId();
    saveNewAddress();
    setPlaced(true);
    cart.clear();
    router.push(`/hesabim/siparislerim/${answer.code}?yeni=1`);
  };

  const submit = () => {
    const problem = validate();
    setError(problem);
    if (problem) return;
    if (server) {
      void submitToServer();
      return;
    }

    const now = new Date();
    const order = () =>
      placeOrder({
        ...draft,
        payment:
          draft.payment.method === "card"
            ? { ...draft.payment, paidAt: new Date().toISOString() }
            : { ...draft.payment, dueAt: transferDueAt(now, shop.transferDueDays) },
        termsAcceptedAt: now.toISOString(),
      });

    const finish = () => {
      let record: ReturnType<typeof order>;
      try {
        record = order();
      } catch {
        // Beklenmeyen hata: dugme "Isleniyor"da kalmasin (kod incelemesi 8.6).
        setProcessing(false);
        setError(t.checkout.failed);
        return;
      }
      // Tarayici deposu doluysa siparis yazilmadi: sepet kalir, hata gosterilir (kod incelemesi 1.7).
      if (!record) {
        setProcessing(false);
        setError(t.common.storageFull);
        return;
      }
      // Siparis panelde Siparisler'de; info@zenweld.com'a da haber verilir.
      // T.C. kimlik no ve kart bilgisi e-postaya yazilmaz.
      void notifyZenweld("siparis", orderNotice(record, t), bot.website);
      saveNewAddress();
      setPlaced(true);
      cart.clear();
      router.push(`/hesabim/siparislerim/${record.code}?yeni=1`);
    };

    if (method === "card") {
      setProcessing(true);
      void confirm3ds().then((stay) => stay && finish());
    } else {
      finish();
    }
  };

  const setNew = (k: keyof typeof newAddress, v: string) => setNewAddress((a) => ({ ...a, [k]: v }));
  const setInv = (k: keyof typeof invoice, v: string) => setInvoice((i) => ({ ...i, [k]: v }));

  return (
    <div className="zw-container py-10">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="font-display text-4xl font-bold uppercase">{t.checkout.title}</h1>
        <Link href="/sepet" className="text-sm font-semibold text-zw-grey-600 hover:text-zw-red-600">
          ← {t.checkout.backToCart}
        </Link>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          {/* 1. Teslimat adresi */}
          <Step n={1} title={t.checkout.shippingAddress}>
            {saved.length > 0 && (
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                {saved.map((a) => (
                  <Choice key={a.id} selected={selectedId === a.id} onSelect={() => setAddressId(a.id)}>
                    <div className="font-semibold">{a.title}</div>
                    <div className="mt-1 text-xs text-zw-grey-600">
                      {a.fullName} · {a.phone}
                      <br />
                      {a.line}, {a.district} / {a.city}
                    </div>
                  </Choice>
                ))}
                <Choice selected={selectedId === "new"} onSelect={() => setAddressId("new")}>
                  <div className="font-semibold">+ {t.checkout.newAddress}</div>
                </Choice>
              </div>
            )}
            {selectedId === "new" && (
              <div className="space-y-4">
                <AddressFields value={newAddress} onChange={setNew} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormRow label={t.checkout.addressTitle}>
                    <Input
                      value={newAddress.title}
                      placeholder={t.checkout.addressTitlePlaceholder}
                      onChange={(e) => setNew("title", e.target.value)}
                    />
                  </FormRow>
                </div>
                <label className="flex items-center gap-2 text-sm text-zw-grey-700">
                  <input type="checkbox" checked={saveNew} onChange={(e) => setSaveNew(e.target.checked)} />
                  {t.checkout.saveAddress}
                </label>
              </div>
            )}
          </Step>

          {/* 2. Fatura */}
          <Step n={2} title={t.checkout.invoice}>
            <div className="mb-4 grid grid-cols-2 gap-3 sm:max-w-md">
              <Choice selected={type === "individual"} onSelect={() => setInvoiceType("individual")}>
                <span className="flex items-center gap-2 font-semibold">
                  <UserIcon size={16} /> {t.checkout.invoiceIndividual}
                </span>
              </Choice>
              <Choice selected={type === "corporate"} onSelect={() => setInvoiceType("corporate")}>
                <span className="flex items-center gap-2 font-semibold">
                  <Building2 size={16} /> {t.checkout.invoiceCorporate}
                </span>
              </Choice>
            </div>

            {type === "individual" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <FormRow label={t.checkout.fullName} required>
                  <Input value={inv.fullName} onChange={(e) => setInv("fullName", e.target.value)} />
                </FormRow>
                <FormRow label={t.checkout.tcKimlikNo} required>
                  <Input
                    inputMode="numeric"
                    maxLength={11}
                    value={inv.tcKimlikNo}
                    onChange={(e) => setInv("tcKimlikNo", digitsOnly(e.target.value))}
                  />
                </FormRow>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-3">
                <FormRow label={t.checkout.companyName} required>
                  <Input value={inv.companyName} onChange={(e) => setInv("companyName", e.target.value)} />
                </FormRow>
                <FormRow label={t.checkout.taxOffice} required>
                  <Input value={inv.taxOffice} onChange={(e) => setInv("taxOffice", e.target.value)} />
                </FormRow>
                <FormRow label={t.checkout.taxNumber} required>
                  <Input
                    inputMode="numeric"
                    maxLength={10}
                    value={inv.taxNumber}
                    onChange={(e) => setInv("taxNumber", digitsOnly(e.target.value))}
                  />
                </FormRow>
              </div>
            )}

            <label className="mt-4 flex items-center gap-2 text-sm text-zw-grey-700">
              <input type="checkbox" checked={sameAddress} onChange={(e) => setSameAddress(e.target.checked)} />
              {t.checkout.sameAddress}
            </label>
            {!sameAddress && (
              <div className="mt-4">
                <h3 className="mb-3 text-sm font-semibold">{t.checkout.invoiceAddress}</h3>
                <AddressFields
                  value={invoiceAddress}
                  onChange={(k, v) => setInvoiceAddress((a) => ({ ...a, [k]: v }))}
                />
              </div>
            )}
          </Step>

          {/* 3. Odeme */}
          <Step n={3} title={t.checkout.payment}>
            <div className="mb-5 grid gap-3 sm:grid-cols-2">
              {cardOpen && (
                <Choice selected={method === "card"} onSelect={() => setMethod("card")}>
                  <span className="flex items-center gap-2 font-semibold">
                    <CreditCard size={17} /> {t.checkout.card}
                  </span>
                </Choice>
              )}
              <Choice selected={method === "transfer"} onSelect={() => setMethod("transfer")}>
                <span className="flex items-center gap-2 font-semibold">
                  <Landmark size={17} /> {t.checkout.transfer}
                </span>
              </Choice>
            </div>
            {!cardOpen && <p className="-mt-2 mb-4 text-sm text-zw-grey-700">{t.checkout.cardClosed}</p>}

            {method === "card" ? (
              <CardPayment
                card={card}
                onChange={setCard}
                total={totals.total}
                pos={pos}
                options={options}
                selected={option.count}
                minInstallmentAmount={shop.minInstallmentAmount}
              />
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-zw-grey-700">
                  {fill(t.checkout.transferInfo, { days: shop.transferDueDays })}
                </p>
                <BankAccounts accounts={shop.bankAccounts} />
              </div>
            )}

            <div className="mt-6">
              <FormRow label={t.checkout.note}>
                <Textarea value={note} onChange={(e) => setNote(e.target.value)} className="min-h-20" />
              </FormRow>
            </div>
          </Step>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <OrderSummary totals={totals} couponCode={applied?.code} installmentFee={quote.fee}>
            <ul className="mb-5 space-y-2 border-b border-zw-grey-200 pb-4 text-xs text-zw-grey-700">
              {cart.lines.map((l) => (
                <li key={l.key} className="flex justify-between gap-3">
                  <span>
                    {l.quantity} × {l.product.name}
                    {l.variantLabel && <span className="text-zw-grey-500"> — {l.variantLabel}</span>}
                  </span>
                  <span className="shrink-0 font-semibold">{formatPrice(l.totalIncVat)}</span>
                </li>
              ))}
            </ul>

            <label className="flex items-start gap-2.5 text-xs leading-relaxed text-zw-grey-700">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={consent}
                onChange={(e) => {
                  setConsent(e.target.checked);
                  setError(null);
                }}
              />
              <span>
                {t.checkout.consentBefore}
                <DocLink onClick={() => setDoc("preInfo")}>{t.checkout.preInfo}</DocLink>
                {t.checkout.consentAnd}
                <DocLink onClick={() => setDoc("contract")}>{t.checkout.contract}</DocLink>
                {t.checkout.consentAfter}
              </span>
            </label>
            <KvkkNotice className="mt-2" />
            {bot.field}

            {error && (
              <div className="mt-4">
                <Alert tone="danger">{error}</Alert>
              </div>
            )}

            <Button size="lg" fullWidth className="mt-4" onClick={submit} disabled={processing || cart.couponPending}>
              {processing
                ? t.checkout.processing
                : method === "card"
                  ? fill(t.checkout.pay, { amount: formatPrice(quote.grandTotal) })
                  : t.checkout.placeOrder}
            </Button>
          </OrderSummary>
        </aside>
      </div>

      <Modal open={doc !== null} onClose={() => setDoc(null)} title={doc ? docTitle(doc) : ""}>
        {doc && <LegalDocument kind={doc} context={legalContext} />}
      </Modal>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[4px] border border-zw-grey-200 p-5 sm:p-6">
      <h2 className="mb-5 flex items-center gap-3 font-display text-xl font-bold uppercase">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zw-ink text-sm text-white">
          {n}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Choice({
  selected,
  onSelect,
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`rounded-[4px] border-2 px-4 py-3 text-left text-sm transition-colors ${
        selected ? "border-zw-red-600 bg-zw-red-50" : "border-zw-grey-200 hover:border-zw-grey-400"
      }`}
    >
      {children}
    </button>
  );
}

function DocLink({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="font-semibold text-zw-red-700 underline underline-offset-2">
      {children}
    </button>
  );
}
