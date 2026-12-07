import type { ReactNode } from "react";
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
