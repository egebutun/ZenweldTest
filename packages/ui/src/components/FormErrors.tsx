"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Alert } from "./Misc";

/**
 * FORM HATALARI (sitenin bütün formlarında tek düzen)
 *
 * Form her çizimde alanların sorunlarını hesaplar ve useFormErrors'a verir
 * (sorun yoksa değer boş kalır). Gönderimde check() bütün sorunları bir
 * kerede gösterir: mesaj alanın altında (FormRow error), formun başında
 * kısa bir özet (FormErrorSummary, ekran okuyucuya duyurulur) ve odak ilk
 * hatalı alana gider. Ziyaretçi alanı düzeltince o alanın mesajı hemen
 * kalkar; hepsi düzelince özet de kalkar. Bir alana ait olmayan sorun
 * (sunucunun cevabı gibi) fail() ile özete yazılır ve odak özete gider.
 *
 * Sorunlar kancanın çağrıldığı yerde hesaplanamıyorsa (sayfa önce başka
 * bir şey gösterip erken dönüyorsa) kanca boş çağrılır; sorunlar sonra
 * errorsOf() ve check(problems) ile verilir.
 */
export type FieldProblems<K extends string> = Partial<Record<K, string | false | null | undefined>>;

export function useFormErrors<K extends string>(problems: FieldProblems<K> = {}) {
  const [shown, setShown] = useState<ReadonlySet<K>>(() => new Set());
  const [message, setMessage] = useState<ReactNode>(null);
  const [attempt, setAttempt] = useState(0);

  /** Gösterilen alanların bugünkü sorunu (düzeltilen alan düşer). */
  const errorsOf = (current: FieldProblems<K>) => {
    const errors: Partial<Record<K, string>> = {};
    for (const key of shown) {
      const problem = current[key];
      if (typeof problem === "string" && problem) errors[key] = problem;
    }
    return errors;
  };
  const errors = errorsOf(problems);

  return {
    errors,
    count: Object.keys(errors).length,
    message,
    attempt,
    errorsOf,
    /** Gönderimde çağrılır: sorun yoksa true; varsa hepsini gösterir. */
    check(current: FieldProblems<K> = problems): boolean {
      const keys = (Object.keys(current) as K[]).filter((k) => current[k]);
      setShown(new Set(keys));
      setMessage(null);
      if (keys.length === 0) return true;
      setAttempt((a) => a + 1);
      return false;
    },
    /** Bir alana ait olmayan sorun: özette yazar, odak özete gider. */
    fail(text: ReactNode) {
      setMessage(text);
      setAttempt((a) => a + 1);
    },
    /** Özeti ve gösterilen hataları kaldırır (form yeniden açılınca). */
    reset() {
      setShown(new Set());
      setMessage(null);
    },
  };
}

export type FormErrors = Pick<ReturnType<typeof useFormErrors>, "count" | "message" | "attempt">;

/**
 * Formun başındaki özet; formun (ya da adımların kabının) ilk çocuğu olarak
 * her zaman yerleştirilir. Alan hatası varken text, alana ait olmayan
 * sorunda o sorunun metni yazar ve her gönderimde yeniden duyurulur
 * (role="alert"). Gönderimde odağı kabın içindeki ilk hatalı alana, alan
 * hatası yoksa özete taşır.
 */
export function FormErrorSummary({ form, text }: { form: FormErrors; text: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const visible = form.attempt > 0 && (form.message !== null || form.count > 0);

  useEffect(() => {
    if (form.attempt > 0) focusFirstError(box.current?.parentElement ?? null);
    // Yalnizca gonderimde: duzeltme sirasinda odak yerinden oynamaz.
  }, [form.attempt]);

  return (
    <div ref={box} hidden={!visible}>
      {visible && (
        <div key={form.attempt} role="alert" tabIndex={-1} data-form-summary="" className="outline-none">
          <Alert tone="danger">{form.message ?? text}</Alert>
        </div>
      )}
    </div>
  );
}

const FOCUSABLE =
  "input:not([type=hidden]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex='-1'])";

/** İlk hatalı alana (yoksa özete) gider: alanı ortalar, odağı ona verir. */
function focusFirstError(scope: HTMLElement | null) {
  if (!scope) return;
  const row = scope.querySelector<HTMLElement>("[data-field-error]");
  const summary = scope.querySelector<HTMLElement>("[data-form-summary]");
  const target = row ? (row.matches(FOCUSABLE) ? row : row.querySelector<HTMLElement>(FOCUSABLE)) : summary;
  target?.focus({ preventScroll: true });
  (row ?? summary)?.scrollIntoView({ block: "center" });
}
