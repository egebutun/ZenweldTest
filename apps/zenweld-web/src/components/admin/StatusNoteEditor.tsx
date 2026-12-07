"use client";

import type { ReactNode } from "react";
import { Alert, Button, Select, Textarea } from "@zenweld/ui";

/**
 * Panel kayit ekranlarindaki "durum + ic not + Kaydet" parcasi: Bayilik
 * Basvurulari, Mesajlar ve Iade Talepleri ayni parcayi kullanir (kod
 * incelemesi 0.5). Durum ve not cagiranin durumundadir; her degisiklikte
 * onEdit cagrilir ("Kaydedildi" yazisi kalkar).
 */
export function StatusNoteEditor<S extends string>({
  statuses,
  status,
  onStatus,
  note,
  onNote,
  onEdit,
  onSave,
  pending,
  saved,
  error,
  extra,
}: {
  statuses: Record<S, { label: string }>;
  status: S;
  onStatus: (next: S) => void;
  note: string;
  onNote: (next: string) => void;
  onEdit: () => void;
  onSave: () => void;
  pending: boolean;
  saved: boolean;
  error: string | null;
  /** Kaydet'in yanindaki ek baglanti (or. "E-posta gonder") */
  extra?: ReactNode;
}) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
        <Select
          aria-label="Durum"
          value={status}
          onChange={(e) => {
            onStatus(e.target.value as S);
            onEdit();
          }}
        >
          {(Object.keys(statuses) as S[]).map((s) => (
            <option key={s} value={s}>
              {statuses[s].label}
            </option>
          ))}
        </Select>
      </div>
      <Textarea
        value={note}
        onChange={(e) => {
          onNote(e.target.value);
          onEdit();
        }}
        placeholder="İç not (yalnızca panelde görünür)"
        className="min-h-20 bg-white"
      />
      <div className="flex items-center gap-3">
        <Button size="sm" disabled={pending} onClick={onSave}>
          Kaydet
        </Button>
        {extra}
        {saved && <span className="text-xs text-emerald-700">Kaydedildi</span>}
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
    </>
  );
}
