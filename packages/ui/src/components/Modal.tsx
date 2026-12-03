"use client";

import { useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useDialogFocus } from "./useDialogFocus";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  /** md | lg | xl | full */
  size?: "md" | "lg" | "xl" | "full";
  /**
   * Katman. "top": cerez bandinin da ustunde (banttan acilan pencereler);
   * varsayilan: sayfanin ve basligin ustunde, bandin altinda.
   */
  layer?: "default" | "top";
}

const sizes = {
  md: "max-w-lg",
  lg: "max-w-3xl",
  xl: "max-w-5xl",
  full: "max-w-[96rem]",
};

const layers = {
  default: "z-zw-dialog",
  top: "z-zw-top",
};

export function Modal({ open, onClose, title, children, size = "lg", layer = "default" }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDialogFocus(panelRef, open, onClose);

  if (!open) return null;

  return (
    <div className={`fixed inset-0 ${layers[layer]} flex items-start justify-center overflow-y-auto bg-black/60 p-4 sm:p-8`}>
      <div
        className="absolute inset-0"
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={`relative z-10 w-full ${sizes[size]} rounded-zw bg-white shadow-2xl focus:outline-none`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zw-grey-200 px-5 py-4">
          <div id={titleId} className="font-display text-xl font-semibold uppercase tracking-tight">
            {title}
          </div>
          <button
            onClick={onClose}
            aria-label="Kapat"
            className="rounded-zw-sm p-1 text-zw-grey-500 transition-colors hover:bg-zw-grey-100 hover:text-zw-ink zw-focus"
          >
            <X size={20} />
          </button>
        </div>
        <div className="px-5 py-5">{children}</div>
      </div>
    </div>
  );
}
