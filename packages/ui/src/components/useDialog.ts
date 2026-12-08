"use client";

import { useEffect, useEffectEvent, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Acik pencereler (en ustteki sonda): tuslari yalnizca en ustteki alir. */
const openDialogs: symbol[] = [];

/** Pencerede gorunen ve odaklanabilen ogeler. */
function focusables(node: HTMLElement): HTMLElement[] {
  return [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
}

/**
 * PENCERE DAVRANISI (site ve panel; kalan notlar 6.10 ve 7.6)
 *
 * Pencere acilinca odak icine gelir (icinde kendiliginden odaklanan alan
 * yoksa ilk dugme ya da alan, o da yoksa pencerenin kendisi); Tab ve
 * Shift+Tab pencerenin icinde doner; Esc pencereyi kapatir. Kapaninca odak
 * pencereyi acan ogeye geri doner. Ic ice pencerede tuslari yalnizca en
 * ustteki alir. ref: pencerenin kutusu (role="dialog", tabIndex={-1}).
 */
export function useDialog(ref: RefObject<HTMLElement | null>, open: boolean, onClose: () => void): void {
  const close = useEffectEvent(onClose);

  useEffect(() => {
    if (!open) return;
    const id = Symbol("pencere");
    openDialogs.push(id);
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const node = ref.current;
    if (node && !node.contains(document.activeElement)) (focusables(node)[0] ?? node).focus();

    const onKey = (e: KeyboardEvent) => {
      if (openDialogs[openDialogs.length - 1] !== id) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab" || !node) return;
      const items = focusables(node);
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) {
        e.preventDefault();
        node.focus();
        return;
      }
      const active = document.activeElement;
      if (!node.contains(active)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && (active === first || active === node)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      openDialogs.splice(openDialogs.indexOf(id), 1);
      // Odak acan ogeye doner (sayfadan kalkmadiysa).
      if (opener?.isConnected) opener.focus();
    };
  }, [open, ref]);
}
