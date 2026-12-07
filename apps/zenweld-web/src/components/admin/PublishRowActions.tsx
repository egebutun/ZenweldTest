"use client";

import { Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import Link from "@/components/common/Link";

/**
 * Icerik listelerinin satir dugmeleri: Yayina al / Yayindan kaldir,
 * Duzenle, Sil (Blog, Haberler, Etkinlikler; kod incelemesi 0.5). Istek
 * surerken dugmeler kapali: cift tiklama iki istek gondermez (kalan notlar
 * 6.5). Silmeden once sorulur.
 */
export function PublishRowActions({
  title,
  live,
  editHref,
  pending,
  onToggle,
  onDelete,
}: {
  /** Kaydin adi (silme sorusunda) */
  title: string;
  live: boolean;
  editHref: string;
  pending: boolean;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const icon = "rounded-[3px] p-1.5 text-zw-grey-500 disabled:opacity-40";
  return (
    <div className="flex items-center justify-end gap-1">
      <button
        type="button"
        title={live ? "Yayından kaldır" : "Yayına al"}
        disabled={pending}
        onClick={onToggle}
        className={`${icon} hover:bg-zw-grey-100`}
      >
        {live ? <Eye size={16} /> : <EyeOff size={16} />}
      </button>
      <Link href={editHref} title="Düzenle" className={`${icon} hover:bg-zw-grey-100`}>
        <Pencil size={16} />
      </Link>
      <button
        type="button"
        title="Sil"
        disabled={pending}
        onClick={() => {
          if (confirm(`"${title}" silinsin mi? Bu işlem geri alınamaz.`)) onDelete();
        }}
        className={`${icon} hover:bg-zw-red-50 hover:text-zw-red-600`}
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
}
