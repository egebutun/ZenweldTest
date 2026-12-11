"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useDialog } from "./useDialog";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  /** md | lg | xl | full */
  size?: "md" | "lg" | "xl" | "full";
}

const sizes = {
  md: "max-w-lg",
  lg: "max-w-3xl",
  xl: "max-w-5xl",
  full: "max-w-[96rem]",
};

/**
 * Pencere (site ve panel). Acilinca odak icine gelir ve icinde kalir, Esc
 * kapatir, kapaninca odak acan dugmeye doner (useDialog); basligi
 * pencerenin adidir (ekran okuyucu).
 */
export function Modal({ open, onClose, title, children, size = "lg" }: ModalProps) {
  const box = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDialog(box, open, onClose);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-start justify-center overflow-y-auto bg-black/60 p-4 sm:p-8">
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={`relative z-10 w-full ${sizes[size]} rounded-[4px] bg-white shadow-2xl outline-none`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zw-grey-200 px-5 py-4">
          <div id={titleId} className="font-display text-xl font-semibold uppercase tracking-tight">
            {title}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="zw-tap relative rounded-[3px] p-1 text-zw-grey-500 transition-colors hover:bg-zw-grey-100 hover:text-zw-ink zw-focus"
          >
            <X size={20} />
          </button>
        </div>
        <div className="px-5 py-5">{children}</div>
      </div>
    </div>
  );
}
