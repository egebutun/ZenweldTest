"use client";

import { useMemo } from "react";
import { REVIEW_MEDIA, type Product } from "@zenweld/data";
import { createReview, listProductReviews, reviewSummary, useDatabase } from "@zenweld/store";
import { useAuth } from "@zenweld/auth";
import { ProductReviews } from "@zenweld/ui";
import { useT } from "@/lib/i18n-client";
import { fill } from "@zenweld/utils";
import { optimizeImageFile } from "@zenweld/utils/images";
import { KvkkNotice } from "@/components/legal/LegalLink";
import { useBotTrap } from "@/components/common/BotTrap";
import { accountRequest } from "@/lib/account-api";
import { reviewNotice } from "@/lib/form-text";
import { notifyZenweld } from "@/lib/notify";


/**
 * Urun sayfasindaki degerlendirme bolumu.
 *
 * Gorunum paylasilan @zenweld/ui bilesenindedir; burada yalnizca veri
 * baglantisi ve dosya kucultme yapilir. Yeni yorumlar dogrudan
 * yayinlanmaz, yonetim panelinde onay bekler.
 */
export function ProductReviewsSection({ product }: { product: Product }) {
  const t = useT();
  const db = useDatabase();
  const { user, api } = useAuth();
  const bot = useBotTrap();

  const items = useMemo(() => listProductReviews(product.id, db), [product.id, db]);
  // Video siniri: veritabani modunda dosya depoya gider (10 MB); demo modunda
  // kaydin icinde tarayici deposunda durur (deposu ~5 MB oldugu icin 2 MB).
  const maxVideoBytes = api !== null ? REVIEW_MEDIA.video.maxBytes : REVIEW_MEDIA.demoVideoBytes;
  const maxVideoMb = String(maxVideoBytes / (1024 * 1024));
  const summary = useMemo(() => reviewSummary(product.id, db), [product.id, db]);

  return (
    <ProductReviews
      items={items}
      average={summary.average}
      defaultName={user ? `${user.firstName} ${user.lastName}`.trim() : ""}
      texts={{ ...t.reviews, mediaHint: fill(t.reviews.mediaHint, { max: maxVideoMb }) }}
      notice={
        <>
          {bot.field}
          <KvkkNotice />
        </>
      }
      onSubmit={async (input) => {
        // Veritabani modu: yorumu sunucu kaydeder (Asama 5.3); panel onayi bekler.
        if (api !== null) {
          const answer = await accountRequest<{ videoDropped?: boolean }>("/api/formlar", "yorum", {
            ...input,
            productId: product.id,
            website: bot.website,
          });
          if (!answer.ok) return answer.error;
          // Video sunucuda islenemediyse yorum yine kaydedilir; musteriye soylenir.
          return answer.videoDropped ? { notice: t.reviews.videoDropped } : true;
        }
        const review = createReview({
          productId: product.id,
          userId: user?.id,
          authorName: input.authorName,
          rating: input.rating,
          title: input.title || undefined,
          body: input.body,
          media: input.media,
          // Uye girisi olanlar "dogrulanmis alici" sayilir; gercek
          // sistemde siparis kaydiyla eslestirilmeli.
          verifiedPurchase: Boolean(user),
        });
        if (!review) return false;
        // Yorum panelde onay bekler; info@zenweld.com'a da haber verilir.
        void notifyZenweld("yorum", reviewNotice(review, product.name), bot.website);
        return true;
      }}
      onPickMedia={(files, add, fail) => {
        if (!files) return;
        Array.from(files).forEach(async (file) => {
          if (file.type.startsWith("video/")) {
            // Video tarayicida kucultulemiyor; oldugu gibi okunur.
            if (file.size > maxVideoBytes) {
              fail(fill(t.reviews.mediaTooLarge, { name: file.name, max: maxVideoMb }));
              return;
            }
            const reader = new FileReader();
            reader.onload = () => add({ url: String(reader.result), kind: "video" });
            reader.readAsDataURL(file);
            return;
          }
          // Okunamayan gorsel mesajla bildirilir (yakalanmayan hata kalmaz; kalan notlar 7.17).
          try {
            add({ url: await optimizeImageFile(file), kind: "image" });
          } catch {
            fail(fill(t.reviews.mediaUnreadable, { name: file.name }));
          }
        });
      }}
    />
  );
}
