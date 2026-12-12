"use client";

import { discountStatusOf, FLASH_DISCOUNT_THRESHOLD, type ProductDiscount } from "@zenweld/data";
import { formatDateTime } from "@zenweld/utils";
import { Badge } from "./Badge";

/**
 * Bir kampanyanin durumunu tek satirda gosterir: gecerli / planlandi /
 * bitti. Yonetim panelindeki (ana site /yonetim) urun listesi ve urun formu ile
 * ana sitedeki bayi Stok Bildirimi sayfasi ortak kullanir.
 */
export function CampaignBadge({ discount: d, now }: { discount?: ProductDiscount; now: Date }) {
  const status = discountStatusOf(d, now);
  if (status === "none" || !d) return null;

  // "Planlandi" yalnizca baslangici olan kampanyada (discountStatusOf); tip bunu bilmez.
  if (status === "scheduled" && d.startsAt) {
    return (
      <Badge tone="amber">
        Planlandı %{d.percent} · {formatDateTime(d.startsAt)} başlar
      </Badge>
    );
  }
  if (status === "ended") {
    return <Badge tone="grey">Kampanya bitti (%{d.percent})</Badge>;
  }
  return (
    <Badge tone="red">
      {d.percent >= FLASH_DISCOUNT_THRESHOLD ? "Flaş " : ""}Kampanya %{d.percent}
      {/* "Bitis: <tarih>": tarihe ek getirilmez ("00:30'e kadar" gibi yanlis duser). */}
      {d.endsAt ? ` · Bitiş: ${formatDateTime(d.endsAt)}` : " · süresiz"}
    </Badge>
  );
}
