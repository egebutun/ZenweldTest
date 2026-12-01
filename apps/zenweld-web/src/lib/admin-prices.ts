"use client";

import {
  applySchematicImport,
  applySparePartImport,
  cleanSchematicParts,
  importRowsError,
  installationDraftError,
  kmPriceError,
  operationDraftError,
  schematicDraftError,
  schematicRowsError,
  type InstallationPrice,
  type Schematic,
  type SchematicDraft,
  type SchematicImportRow,
  type ServiceOperation,
  type SparePartImportRow,
} from "@zenweld/data";
import {
  deleteSchematic,
  deleteServiceOperation,
  getSnapshot,
  replaceSchematics,
  replaceSpareParts,
  saveInstallationPrice,
  saveKmPrice,
  saveSchematic,
  saveServiceOperation,
  uid,
} from "@zenweld/store";
import { localAnswer, recordRef, usePanelCall, type PanelAnswer } from "./admin-panel";

const problemAnswer = (error: string): Promise<PanelAnswer> => Promise.resolve({ ok: false, error });

/**
 * PANEL › TEKNIK SERVIS › FIYAT LISTELERI, YEDEK PARCA VE PATLAK SEMA
 * ISLEMLERI (KARARLAR K-146, K-147, K-150, K-151)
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
    /**
     * Patlak sema (K-151): yeni ya da degisen sema, numaralarinin tamamiyla.
     * Gorsel once yuklenir (lib/admin-files.ts); burada adresi gelir.
     */
    saveSchematic: (draft: SchematicDraft, stored?: Schematic): Promise<PanelAnswer> => {
      const fields = { productId: draft.productId, title: draft.title.trim().replace(/\s+/g, " "), imageUrl: draft.imageUrl, parts: cleanSchematicParts(draft.parts) };
      if (server) return call("sema", stored ? { ...fields, ...recordRef("schematics", stored) } : fields, "schematics");
      const db = getSnapshot();
      const problem = schematicDraftError(fields, {
        productExists: db.products.some((p) => p.id === fields.productId),
        spareParts: db.spareParts,
        others: db.schematics.filter((s) => s.id !== stored?.id),
        allowDataUrl: true,
      });
      if (problem) return problemAnswer(problem);
      const record: Schematic = { id: stored?.id ?? uid("sema"), productId: fields.productId, title: fields.title, ...(fields.imageUrl ? { imageUrl: fields.imageUrl } : {}), parts: fields.parts };
      return localAnswer(saveSchematic(record), record.id);
    },
    deleteSchematic: (schematic: Schematic): Promise<PanelAnswer> =>
      server ? call("sema-sil", recordRef("schematics", schematic)) : localAnswer(deleteSchematic(schematic.id)),
    /** Sema numaralari (Excel'den okunan satirlar; K-151). */
    importSchematics: (rows: SchematicImportRow[]): Promise<PanelAnswer> => {
      const body = rows.map(({ productId, title, number, partId }) => ({ productId, title, number, partId }));
      if (server) return call("sema-yukle", { rows: body });
      const db = getSnapshot();
      const problem = schematicRowsError(body, new Set(db.products.map((p) => p.id)), db.spareParts);
      if (problem) return problemAnswer(problem);
      return localAnswer(replaceSchematics(applySchematicImport(db.schematics, body, () => uid("sema"))));
    },
    saveKm: (price: number, updatedAt?: string): Promise<PanelAnswer> => {
      if (server) return call("km", { price, id: "km", ...(updatedAt ? { updatedAt: recordRef("service_rates", { id: "km", updatedAt }).updatedAt } : {}) }, "service_rates");
      const problem = kmPriceError(price);
      return problem ? problemAnswer(problem) : localAnswer(saveKmPrice(price));
    },
  };
}
