import type { WarrantyCheckState } from "@zenweld/data";

/** Fatura Kontrol durumunun rozet rengi (panel, servis paneli, Garantilerim). */
export const CHECK_TONE: Record<WarrantyCheckState, "green" | "amber" | "grey" | "red" | "outline"> = {
  approved: "green",
  pending: "amber",
  "invoice-requested": "grey",
  rejected: "red",
  legacy: "outline",
};
