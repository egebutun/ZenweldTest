"use client";

import { useMemo } from "react";
import { featuredReviews, findProductById, useDatabase } from "@zenweld/store";
import { ReviewRow } from "@zenweld/ui";
import { useT } from "@/lib/i18n-client";

/**
 * ANASAYFADAKI YORUM SERIDI
 *
 * Yonetim panelinde "anasayfada goster" isaretlenmis en fazla 10 yorum,
 * elle kaydirilan bir sirada (kendiliginden kaymaz). Gorsel kisim
 * @zenweld/ui icindeki paylasilan bilesende; burada yalnizca veri baglanir.
 */
export function HomeReviews() {
  const t = useT();
  const db = useDatabase();
  const items = useMemo(
    () =>
      featuredReviews(db).map((r) => ({
        id: r.id,
        rating: r.rating,
        title: r.title,
        body: r.body,
        authorName: r.authorName,
        productName: findProductById(r.productId, db)?.name,
      })),
    [db],
  );

  return (
    <ReviewRow
      items={items}
      title={t.reviews.homeTitle}
      subtitle={t.reviews.homeSubtitle}
      previousLabel={t.reviews.homePrevious}
      nextLabel={t.reviews.homeNext}
      tone="grey"
    />
  );
}
