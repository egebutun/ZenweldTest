import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Alert } from "@zenweld/ui";

/**
 * Panel listelerinin ortak kucuk parcalari (kod incelemesi 0.5).
 */

/** Listeden yapilan islemin hatasi (listenin ustunde). */
export function ListError({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <div className="mb-4">
      <Alert tone="danger">{error}</Alert>
    </div>
  );
}

/**
 * Acilir satirin ok dugmesi: satir klavyeyle de acilir (Tab ile gelinir,
 * Enter ya da bosluk; ekran okuyucu acik/kapali oldugunu duyar). Satira
 * fareyle tiklamak ayni isi yapar; dugmeye tiklama satira ikinci kez
 * gitmez (kalan notlar 6.10). label: satirin adi (firma, kod, konu...).
 */
export function RowToggle({ open, onToggle, label }: { open: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-label={`Ayrıntılar: ${label}`}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className="rounded-[3px] p-1 text-zw-grey-500 hover:bg-zw-grey-100"
    >
      <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} />
    </button>
  );
}

/** Bos listede tablo satiri; yazi verilmezse "Kayit bulunamadi." */
export function EmptyRow({ colSpan, children = "Kayıt bulunamadı." }: { colSpan: number; children?: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center text-zw-grey-500">
        {children}
      </td>
    </tr>
  );
}
