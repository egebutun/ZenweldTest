"use client";

import { useState } from "react";
import { useDatabase } from "@zenweld/store";
import { Accordion } from "@zenweld/ui";
import { PageHero } from "@/components/common/PageShell";
import Link from "@/components/common/Link";
import { LinkTiles } from "@/components/common/LinkTiles";
import { useT } from "@/lib/i18n-client";
import { useCompany } from "@/lib/menu";

/**
 * Cevaplarda adı geçen sayfalar bağlantı olur. Cevap metinleri panelden
 * yazılır; bu yüzden metne bağlantı işareti konmaz, bilinen sayfa adları
 * eşleştirilir (uzun ifade kısa olanın önünde).
 */
const ANSWER_LINKS: [string, string][] = [
  ["Destek ve Garanti > Garanti Kaydı", "/garanti/kayit"],
  ["Destek ve Garanti > Servis Talebi", "/servis-talebi"],
  ["Hesabım > Siparişlerim", "/hesabim/siparislerim"],
  ["Keşfet > Bayilik Başvurusu", "/bayilik-basvurusu"],
  ["Garanti Sorgulama", "/garanti/sorgulama"],
  ["Servis Talebi", "/servis-talebi"],
  ["Teklif Al", "/teklif-al"],
];
const ANSWER_PATTERN = new RegExp(`(${ANSWER_LINKS.map(([k]) => k).join("|")})`, "g");

function LinkedAnswer({ text }: { text: string }) {
  return (
    <>
      {text.split(ANSWER_PATTERN).map((part, i) => {
        const link = ANSWER_LINKS.find(([k]) => k === part);
        return link ? (
          <Link key={i} href={link[1]} className="font-semibold text-zw-red-600 underline">
            {part}
          </Link>
        ) : (
          part
        );
      })}
    </>
  );
}

const TOPICS = [
  { id: "", label: "Tümü" },
  { id: "genel", label: "Genel" },
  { id: "siparis", label: "Sipariş & Teklif" },
  { id: "garanti", label: "Garanti" },
  { id: "teknik", label: "Teknik" },
];

export default function FaqPage() {
  const t = useT();
  const db = useDatabase();
  const company = useCompany();
  const [topic, setTopic] = useState("");

  const faqs = topic ? db.faqs.filter((f) => f.topic === topic) : db.faqs;

  return (
    <>
      <PageHero title={t.support.faqTitle} subtitle={t.support.subtitle} />

      <div className="zw-container py-12">
        <div className="mb-6 flex flex-wrap gap-2">
          {TOPICS.map((tp) => (
            <button
              key={tp.id}
              onClick={() => setTopic(tp.id)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                topic === tp.id
                  ? "bg-zw-ink text-white"
                  : "bg-zw-grey-100 text-zw-grey-700 hover:bg-zw-grey-200"
              }`}
            >
              {tp.label}
            </button>
          ))}
        </div>

        <div className="max-w-3xl">
          <Accordion
            defaultOpen={0}
            items={faqs.map((f) => ({
              id: f.id,
              title: f.question,
              content: <LinkedAnswer text={f.answer} />,
            }))}
          />
        </div>

        {/* Cevap bulunamazsa çıkmaz sokak olmasın. */}
        <section className="mt-12 max-w-3xl border-t border-zw-grey-200 pt-8">
          <h2 className="font-display text-2xl font-bold uppercase">{t.nextSteps.faqLead}</h2>
          <p className="mt-2 text-zw-grey-600">{t.nextSteps.faqLeadText}</p>
          <LinkTiles
            className="mt-5"
            links={[
              { href: "/iletisim", label: t.nextSteps.faqContact },
              { href: "/yetkili-bayi-ve-servis-agi", label: t.nextSteps.faqDealers },
              { href: "/servis-talebi", label: t.nextSteps.faqService },
            ]}
          />
          <p className="mt-4 text-sm text-zw-grey-600">
            <a href={`tel:${company.phone.replace(/[^+\d]/g, "")}`} className="inline-block py-2 font-semibold text-zw-ink hover:text-zw-red-600">
              {company.phone}
            </a>
          </p>
        </section>
      </div>
    </>
  );
}
