"use client";

import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, X } from "lucide-react";
import { supportQuestionProblem, type Product } from "@zenweld/data";
import { useAuth } from "@zenweld/auth";
import { addSupportMessage } from "@zenweld/store";
import { Button, Input, Textarea } from "@zenweld/ui";
import { useT } from "@/lib/i18n-client";
import { onOpenSupportChat } from "@/lib/support-chat";
import { KvkkNotice } from "@/components/legal/LegalLink";
import { useBotTrap } from "@/components/common/BotTrap";
import Link from "@/components/common/Link";
import { fill } from "@zenweld/utils";

/**
 * URUN DESTEK SOHBETI
 *
 * Yalnizca urun sayfalarinda, sag altta durur. Acildiginda urun adi ve
 * urun kodu ilk mesaj olarak hazir gelir; ziyaretci altina sorusunu
 * yazar. Gonderince soru info@zenweld.com adresine iletilir ve ekranda
 * "en kisa surede donus yapilacak" yaniti gorunur.
 *
 * ILETISIM BILGISI
 * Uye girisi yapilmissa ad/e-posta/telefon hesaptan otomatik doldurulur.
 * Uye degilse en az bir kanal (e-posta ya da telefon) istenir; aksi
 * halde soruyu yanitlamanin yolu olmaz.
 *
 * KVKK
 * Iletisim bilgisi kisisel veridir. Bu yuzden toplandigi yerde acik riza
 * kutusu var ve aydinlatma metnine baglanti veriliyor. Metnin son hali
 * hukuk danismaninizca onaylanmalidir.
 *
 * ILERISI ICIN
 * Simdilik sabit yanit veriyor. Gercek urun fotograflari ve teknik
 * ozellikleri girildikten sonra bir dil modeliyle beslenip sik sorulan
 * sorulari kendisi yanitlayabilir; bilemedigini yine destek ekibine
 * yonlendirir. Mesaj akisi (messages dizisi) bu amacla hazirlandi.
 */

type Message = { from: "bot" | "user"; text: string };

export function ProductSupportChat({ product }: { product: Product }) {
  const t = useT();
  const { api, user } = useAuth();

  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [delivered, setDelivered] = useState<boolean | null>(null);
  // Uye girisliyken soru hesaba baglandiysa Mesajlarim baglantisi (KARARLAR K-130).
  const [inAccount, setInAccount] = useState(false);
  const bot = useBotTrap();

  const endRef = useRef<HTMLDivElement>(null);

  // Sayfa icindeki "Bize yazin" baglantisi sohbeti acabilsin.
  useEffect(() => onOpenSupportChat(() => setOpen(true)), []);

  // Uye girisi varsa iletisim bilgileri hazir gelir.
  useEffect(() => {
    if (!user) return;
    setName(`${user.firstName} ${user.lastName}`.trim());
    setEmail(user.email ?? "");
    setPhone(user.phone ?? "");
  }, [user]);

  // Acilista urun bilgisini tasiyan ilk mesaj.
  useEffect(() => {
    if (!open || messages.length > 0) return;
    setMessages([
      { from: "bot", text: t.support.chatGreeting },
      {
        from: "user",
        text: `${t.support.chatProductLine}\n${product.name} · ${product.sku}`,
      },
    ]);
  }, [open, messages.length, product.name, product.sku, t.support]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  const sent = messages.some((m) => m.from === "bot" && m.text === t.support.chatAnswer);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Sunucu ayni kurali yeniden denetler (packages/data › supportQuestionProblem).
    const problem = supportQuestionProblem({ message: question.trim(), email: email.trim(), phone: phone.trim() });
    if (problem === "mesaj-bos") return setError(t.support.chatErrorEmpty);
    if (problem === "iletisim-yok") return setError(t.support.chatErrorContact);
    if (problem === "gecersiz-eposta") return setError(t.support.chatErrorEmail);

    setSending(true);
    setMessages((m) => [...m, { from: "user", text: question.trim() }]);

    // Site ici yol (sunucu baska siteye giden adresi almaz; kod incelemesi 7.6).
    const productUrl = typeof window !== "undefined" ? `${window.location.pathname}${window.location.search}` : `/urun/${product.slug}`;
    try {
      const res = await fetch("/api/destek", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName: product.name,
          productSku: product.sku,
          productUrl,
          message: question.trim(),
          name,
          email,
          phone,
          isMember: Boolean(user),
          website: bot.website,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; delivered?: boolean; saved?: boolean };
      // Veritabani modunda soru kaydedildiyse e-posta gitmese de ulasti sayilir.
      setDelivered(Boolean(data.delivered || data.saved));
      // Demo modunda soru panelde (Mesajlar) gorunsun diye tarayiciya da kaydedilir (KARARLAR K-109).
      const saved =
        api === null
          ? Boolean(data.ok) &&
            !bot.website &&
            addSupportMessage({
              type: "urun-destek",
              name: name.trim() || undefined,
              email: email.trim() || undefined,
              phone: phone.trim() || undefined,
              message: question.trim(),
              productName: product.name,
              productSku: product.sku,
              pageUrl: productUrl,
              userId: user?.id,
            })
          : data.saved === true;
      setInAccount(Boolean(user) && saved);
    } catch {
      setDelivered(false);
    }

    setQuestion("");
    setMessages((m) => [...m, { from: "bot", text: t.support.chatAnswer }]);
    setSending(false);
  };

  return (
    <>
      {/* Acma dugmesi — sag alt kose */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label={t.support.chatButton}
          className="fixed bottom-5 right-5 z-[200] flex items-center gap-2 rounded-full bg-zw-red-600 px-5 py-3.5 text-sm font-bold uppercase tracking-wide text-white shadow-xl transition-colors hover:bg-zw-red-700 zw-focus"
        >
          <MessageCircle size={20} />
          <span className="hidden sm:inline">{t.support.chatButton}</span>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label={t.support.chatTitle}
          className="fixed bottom-5 right-5 z-[200] flex max-h-[80vh] w-[min(24rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-[6px] border border-zw-grey-200 bg-white shadow-2xl"
        >
          <div className="flex shrink-0 items-center justify-between bg-zw-ink px-4 py-3 text-white">
            <div>
              <div className="font-display text-base font-bold uppercase">
                {t.support.chatTitle}
              </div>
              <div className="text-[11px] text-zw-grey-400">{t.support.chatSubtitle}</div>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label={t.common.close}
              className="zw-tap relative rounded-[4px] p-1 hover:bg-white/10"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-zw-grey-50 px-4 py-4">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] whitespace-pre-line rounded-[6px] px-3 py-2 text-sm ${
                  m.from === "bot"
                    ? "bg-white text-zw-grey-800 shadow-sm"
                    : "ml-auto bg-zw-red-600 text-white"
                }`}
              >
                {m.text}
              </div>
            ))}
            {sent && inAccount && (
              <p className="px-1 text-xs text-zw-grey-600">
                {t.support.inAccount}{" "}
                <Link href="/hesabim/mesajlarim" className="font-semibold text-zw-red-700 hover:underline">
                  {t.account.myMessages}
                </Link>
              </p>
            )}
            {sent && delivered === false && (
              <p className="rounded-[4px] border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {t.support.chatMailFallback}
              </p>
            )}
            <div ref={endRef} />
          </div>

          {!sent && (
            <form onSubmit={submit} className="shrink-0 space-y-2.5 border-t border-zw-grey-200 p-3">
              {error && (
                <p className="rounded-[4px] bg-zw-red-50 px-3 py-2 text-xs font-semibold text-zw-red-700">
                  {error}
                </p>
              )}

              <Textarea
                required
                className="min-h-20 text-sm"
                placeholder={t.support.chatPlaceholder}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />

              {/* Uye girisi varsa bilgiler hazir; degilse en az biri sart. */}
              {user ? (
                <p className="text-[11px] text-zw-grey-500">
                  {fill(t.support.chatMemberNote, { contact: email || phone })}
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    className="text-sm"
                    placeholder={t.support.chatEmail}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <Input
                    className="text-sm"
                    placeholder={t.support.chatPhone}
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              )}

              {bot.field}
              <KvkkNotice className="text-[11px]" />

              <Button type="submit" fullWidth disabled={sending} leftIcon={<Send size={16} />}>
                {sending ? t.support.chatSending : t.support.chatSend}
              </Button>
            </form>
          )}
        </div>
      )}
    </>
  );
}
