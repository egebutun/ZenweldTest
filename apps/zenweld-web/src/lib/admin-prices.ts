"use client";

import {
  applySparePartImport,
  importRowsError,
  installationDraftError,
  kmPriceError,
  operationDraftError,
  type InstallationPrice,
  type ServiceOperation,
  type SparePartImportRow,
} from "@zenweld/data";
import { deleteServiceOperation, getSnapshot, replaceSpareParts, saveInstallationPrice, saveKmPrice, saveServiceOperation, uid } from "@zenweld/store";
import { localAnswer, recordRef, usePanelCall, type PanelAnswer } from "./admin-panel";

const problemAnswer = (error: string): Promise<PanelAnswer> => Promise.resolve({ ok: false, error });

/**
 * PANEL › TEKNIK SERVIS › FIYAT LISTELERI ISLEMLERI (KARARLAR K-146, K-150)
 *
 * Veritabani modunda islem sunucuya gider (/api/yonetim/teknik-servis;
 * kurallar sunucuda yeniden denetlenir, islem kaydina yazilir). Demo
 * modunda ayni kurallarla tarayicidaki veriye yazilir.
 */
export function usePriceActions() {
  const { server, pending, call } = usePanelCall("teknik-servis");
  return {
    server,
    pending,
    saveOperation: (next: Pick<ServiceOperation, "name" | "customerPrice" | "servicePay" | "active">, stored?: ServiceOperation): Promise<PanelAnswer> => {
      const fields = { name: next.name.trim(), customerPrice: next.customerPrice, servicePay: next.servicePay, active: next.active };
      if (server) return call("islem", stored ? { ...fields, ...recordRef("service_operations", stored) } : fields, "service_operations");
      const others = getSnapshot().servicePrices.operations.filter((o) => o.id !== stored?.id);
      const problem = operationDraftError(fields, others);
      if (problem) return problemAnswer(problem);
      const record: ServiceOperation = { ...fields, id: stored?.id ?? uid("islem") };
      return localAnswer(saveServiceOperation(record), record.id);
    },
    deleteOperation: (o: ServiceOperation): Promise<PanelAnswer> =>
      server ? call("islem-sil", recordRef("service_operations", o)) : localAnswer(deleteServiceOperation(o.id)),
    saveInstallation: (next: Pick<InstallationPrice, "productId" | "customerPrice" | "servicePay">, stored?: InstallationPrice): Promise<PanelAnswer> => {
      if (server) {
        const ref = stored ? { updatedAt: recordRef("installation_prices", { id: stored.productId, updatedAt: stored.updatedAt }).updatedAt } : {};
        return call("kurulum", { ...next, ...ref, id: next.productId }, "installation_prices");
      }
      const problem = installationDraftError(next);
      return problem ? problemAnswer(problem) : localAnswer(saveInstallationPrice(next));
    },
    /** Yedek parca listesi (Excel'den okunan satirlar; K-147). */
    importParts: (rows: SparePartImportRow[]): Promise<PanelAnswer> => {
      const body = rows.map(({ code, name, price, productIds }) => ({ code, name, price, productIds }));
      if (server) return call("parca-yukle", { rows: body });
      const db = getSnapshot();
      const problem = importRowsError(body, new Set(db.products.map((p) => p.id)));
      if (problem) return problemAnswer(problem);
      return localAnswer(replaceSpareParts(applySparePartImport(db.spareParts, body.map((r, i) => ({ ...r, line: i + 2 })), () => uid("yp"))));
    },
    saveKm: (price: number, updatedAt?: string): Promise<PanelAnswer> => {
      if (server) return call("km", { price, id: "km", ...(updatedAt ? { updatedAt: recordRef("service_rates", { id: "km", updatedAt }).updatedAt } : {}) }, "service_rates");
      const problem = kmPriceError(price);
      return problem ? problemAnswer(problem) : localAnswer(saveKmPrice(price));
    },
  };
}
