"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * PENCERE (DIALOG) DAVRANISI
 *
 * Acik bir pencere icin:
 * - klavye odagi pencereye gecer (initialFocus verilmisse o alana, yoksa
 *   pencerenin kendisine),
 * - Tab ve Shift+Tab pencerenin icinde doner,
 * - Esc yalnizca en ustteki pencereyi kapatir (ust uste iki pencerede tek
 *   basis ikisini birden kapatmaz),
 * - arkadaki sayfa kaydirilmaz ve etkisizdir (inert: tiklanmaz, odak
 *   almaz, ekran okuyucu okumaz); pencerenin kendi kabugu (karartilan
 *   arka plan ve panel) etkin kalir,
 * - pencere kapaninca odak, pencereyi acan dugmeye geri doner.
 *
 * Modal, karsilama penceresi, arama penceresi ve telefon menusu (cekmece)
 * kullanir: dordunde de ayni davranis.
 *
 * ref: pencerenin paneli (role="dialog"). Panelin ust ogesi pencerenin
 * kabugudur (fixed kaplama); onun disindaki her sey etkisizlesir.
 */

const FOCUSABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

/** Acik pencereler; sondaki en ustte. */
const stack: HTMLElement[] = [];

/** Gorunen ve klavyeyle ulasilabilen ogeler, belge sirasiyla. */
export function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.getClientRects().length > 0 && !el.closest("[inert]"),
  );
}

/**
 * Pencerenin kabugu disindaki ogeleri etkisizlestirir; geri alan fonksiyonu
 * dondurur. Zaten etkisiz olana dokunmaz (ust uste pencerede alttaki
 * pencerenin isaretledigi ogeleri ustteki geri acmaz).
 */
function makeOutsideInert(panel: HTMLElement): () => void {
  const changed: HTMLElement[] = [];
  let node: HTMLElement | null = panel.parentElement;
  while (node && node !== document.body && node.parentElement) {
    for (const sibling of Array.from(node.parentElement.children)) {
      if (sibling === node || !(sibling instanceof HTMLElement)) continue;
      if (sibling.inert || sibling.tagName === "SCRIPT" || sibling.tagName === "STYLE") continue;
      sibling.inert = true;
      changed.push(sibling);
    }
    node = node.parentElement;
  }
  return () => changed.forEach((el) => (el.inert = false));
}

export function useDialogFocus(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  onClose?: () => void,
  options: {
    /** Acilinca odagin gidecegi alan (arama kutusu gibi). */
    initialFocus?: RefObject<HTMLElement | null>;
  } = {},
) {
  // onClose her cizimde yeni bir fonksiyon olabilir; etkinin yeniden
  // calisip odagi bastan almamasi icin ref'te tutulur.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  const initialFocus = options.initialFocus;

  // Pencereyi acan oge, pencere cizilmeden ONCE okunur: icindeki bir alan
  // odak alsa bile donulecek yer degismez.
  const [opener, setOpener] = useState<HTMLElement | null>(() =>
    active && typeof document !== "undefined" ? currentFocus() : null,
  );
  const [wasActive, setWasActive] = useState(active);
  if (active !== wasActive) {
    setWasActive(active);
    if (active) setOpener(currentFocus());
  }

  useEffect(() => {
    const panel = ref.current;
    if (!active || !panel) return;

    stack.push(panel);
    const restoreInert = makeOutsideInert(panel);
    const target = initialFocus?.current;
    if (target) target.focus({ preventScroll: true });
    else if (!panel.contains(document.activeElement)) panel.focus({ preventScroll: true });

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
      restoreInert();
      const i = stack.lastIndexOf(panel);
      if (i !== -1) stack.splice(i, 1);
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [active, ref, initialFocus, opener]);
}

function currentFocus(): HTMLElement | null {
  const el = document.activeElement;
  return el instanceof HTMLElement && el !== document.body ? el : null;
}
