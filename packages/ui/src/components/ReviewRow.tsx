"use client";

import { Quote } from "lucide-react";
import { SectionHeading } from "./Misc";
import { ScrollRow } from "./ScrollRow";
import { StarRating } from "./StarRating";

export interface RowReview {
  id: string;
  rating: number;
  title?: string;
  body: string;
  authorName: string;
  productName?: string;
}

/**
 * YORUM SERIDI (anasayfa › Musterilerimiz Ne Diyor?)
 *
 * Yorumlar elle kaydirilan bir sirada durur (ScrollRow): kendiliginden
 * kaymaz; ziyaretci parmakla kaydirir ya da Onceki / Sonraki dugmeleriyle
 * ilerler. Her yorum bir kez basilir. Yorumlar ekrana sigiyorsa dugmeler
 * gorunmez, kartlar sabit sirada durur.
 */
export function ReviewRow({
  items,
  title,
  subtitle,
  eyebrow,
  previousLabel,
  nextLabel,
  tone = "light",
}: {
  items: RowReview[];
  title: string;
  subtitle?: string;
  eyebrow?: string;
  previousLabel: string;
  nextLabel: string;
  tone?: "light" | "grey";
}) {
  if (items.length === 0) return null;

  return (
    <section className={tone === "grey" ? "bg-zw-grey-50" : "bg-white"}>
      <div className="zw-container zw-section">
        <SectionHeading eyebrow={eyebrow} title={title} subtitle={subtitle} />

        <ScrollRow preset="review" label={title} previousLabel={previousLabel} nextLabel={nextLabel}>
          {items.map((r) => (
            <figure
              key={r.id}
              className="flex h-full flex-col rounded-zw-lg border border-zw-grey-200 bg-white p-5"
            >
              <Quote size={20} className="text-zw-red-600" />
              <StarRating value={r.rating} size={15} />
              {r.title && <h3 className="mt-2 font-semibold text-zw-ink">{r.title}</h3>}
              <blockquote className="mt-1.5 line-clamp-4 text-sm leading-relaxed text-zw-grey-700">
                {r.body}
              </blockquote>
              <figcaption className="mt-auto pt-3 text-xs font-semibold uppercase tracking-wide text-zw-grey-500">
                {r.authorName}
                {r.productName && (
                  <span className="block normal-case tracking-normal text-zw-grey-500">
                    {r.productName}
                  </span>
                )}
              </figcaption>
            </figure>
          ))}
        </ScrollRow>
      </div>
    </section>
  );
}
