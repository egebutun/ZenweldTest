"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * PENCERE (DIALOG) DAVRANISI
 *
 * Acik bir pencere icin:
 * - klavye odagi pencereye gecer (icinde autoFocus'lu bir alan varsa ona
 *   dokunulmaz; yoksa pencerenin kendisine gider),
 * - Tab ve Shift+Tab pencerenin icinde doner,
 * - Esc yalnizca en ustteki pencereyi kapatir (ust uste iki pencerede tek
 *   basis ikisini birden kapatmaz),
 * - arkadaki sayfa kaydirilmaz,
 * - pencere kapaninca odak, pencereyi acan dugmeye geri doner.
 *
 * Modal ve karsilama penceresi kullanir; arama ve menu cekmecesi de ayni
 * davranisa baglanabilir.
 */

const FOCUSABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

/** Acik pencereler; sondaki en ustte. */
const stack: HTMLElement[] = [];

function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.getClientRects().length > 0,
  );
}

export function useDialogFocus(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  onClose?: () => void,
) {
  // onClose her cizimde yeni bir fonksiyon olabilir; etkinin yeniden
  // calisip odagi bastan almamasi icin ref'te tutulur.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const panel = ref.current;
    if (!active || !panel) return;

    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    stack.push(panel);
    if (!panel.contains(document.activeElement)) panel.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== panel) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeRef.current?.();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables(panel);
      if (items.length === 0) {
        e.preventDefault();
        panel.focus({ preventScroll: true });
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;
      if (e.shiftKey && (current === first || current === panel || !panel.contains(current))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (current === last || !panel.contains(current))) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      const i = stack.lastIndexOf(panel);
      if (i !== -1) stack.splice(i, 1);
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [active, ref]);
}
