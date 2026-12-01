"use client";

import { demoHash, passwordProblem } from "@zenweld/auth";
import {
  SERIAL_ERRORS,
  SERVICE_ACCOUNT_ERRORS,
  normalizeSerial,
  normalizeUsername,
  serialDealerLock,
  serialFormError,
  serialFromForm,
  serialProductLock,
  serviceAccountDraftError,
  technicianDraftError,
  type MachineSerial,
  type SerialForm,
  type ServiceAccount,
  type ServiceAccountDraft,
  type ServiceTechnician,
} from "@zenweld/data";
import {
  deleteMachineSerial,
  deleteServiceAccount,
  deleteServiceTechnician,
  getSnapshot,
  rematchMachineSerials,
  saveMachineSerial,
  saveServiceAccount,
  saveServiceTechnician,
  uid,
} from "@zenweld/store";
import { localAnswer, recordRef, usePanelCall, type PanelAnswer } from "./admin-panel";

export type { PanelAnswer };

/** "Eşleşmeleri yenile"nin sonucu: eslesmesi tamamlanan kayit sayisi. */
export type SerialRematchAnswer = { ok: true; updated?: number } | { ok: false; error: string };

/** Hesap formu: sifre yeni hesapta zorunlu; duzenlemede bos birakilirsa degismez. */
export type ServiceAccountForm = ServiceAccountDraft & { password: string };

const problemAnswer = (error: string): Promise<PanelAnswer> => Promise.resolve({ ok: false, error });

/**
 * PANEL › TEKNIK SERVIS › SERVIS HESAPLARI ISLEMLERI (KARARLAR K-131)
 *
 * Veritabani modunda islem sunucuya gider (/api/yonetim/teknik-servis;
 * ortak akis lib/admin-panel.ts): kurallar sunucuda yeniden denetlenir,
 * sifre sunucuda ozetlenir. Demo modunda ayni kurallarla tarayicidaki veriye
 * yazilir (packages/store); sifre basit ozetle saklanir, gercek guvenlik
 * degildir.
 */
export function useServiceAdminActions() {
  const { server, pending, call } = usePanelCall("teknik-servis");
  const account = (a: ServiceAccount) => recordRef("service_accounts", a);
  const technician = (t: ServiceTechnician) => recordRef("service_technicians", t);

  return {
    server,
    pending,

    /** Hesap: yeni (stored yok) ya da duzenleme. */
    saveAccount: (form: ServiceAccountForm, stored?: ServiceAccount): Promise<PanelAnswer> => {
      const draft: ServiceAccountDraft = {
        username: normalizeUsername(form.username),
        kind: form.kind,
        dealerId: form.kind === "authorized" ? form.dealerId : undefined,
        contactName: form.contactName.trim(),
        email: form.email.trim().toLowerCase(),
        status: form.status,
      };
      if (server) {
        const fields = { ...draft, ...(form.password ? { password: form.password } : {}) };
        return call("hesap", stored ? { ...fields, ...account(stored) } : fields, "service_accounts");
      }
      const db = getSnapshot();
      const problem =
        serviceAccountDraftError(draft, {
          usernameTaken: db.serviceAccounts.some((a) => a.username === draft.username && a.id !== stored?.id),
          dealer: db.dealers.find((d) => d.id === draft.dealerId),
        }) ??
        (!stored && !form.password ? SERVICE_ACCOUNT_ERRORS.passwordRequired : null) ??
        (form.password ? passwordProblem(form.password) : null);
      if (problem) return problemAnswer(problem);
      const record: ServiceAccount = {
        ...draft,
        id: stored?.id ?? uid("sa"),
        passwordHash: form.password ? demoHash(form.password) : (stored?.passwordHash ?? ""),
        createdAt: stored?.createdAt ?? new Date().toISOString(),
        lastLoginAt: stored?.lastLoginAt,
      };
      return localAnswer(saveServiceAccount(record), record.id);
    },
    deleteAccount: (a: ServiceAccount): Promise<PanelAnswer> =>
      server ? call("hesap-sil", account(a)) : localAnswer(deleteServiceAccount(a.id)),

    /** Teknisyen: yeni (stored yok) ya da duzenleme. dealerId bos ise merkez servisin teknisyenidir. */
    saveTechnician: (next: Pick<ServiceTechnician, "dealerId" | "name" | "active">, stored?: ServiceTechnician): Promise<PanelAnswer> => {
      const fields = { dealerId: next.dealerId, name: next.name.trim(), active: next.active };
      if (server) return call("teknisyen", stored ? { ...fields, ...technician(stored) } : fields, "service_technicians");
      const others = getSnapshot().serviceTechnicians.filter((t) => t.dealerId === fields.dealerId && t.id !== stored?.id);
      const problem = technicianDraftError(fields.name, others);
      if (problem) return problemAnswer(problem);
      const record: ServiceTechnician = { ...fields, id: stored?.id ?? uid("st") };
      return localAnswer(saveServiceTechnician(record), record.id);
    },
    deleteTechnician: (t: ServiceTechnician): Promise<PanelAnswer> =>
      server ? call("teknisyen-sil", technician(t)) : localAnswer(deleteServiceTechnician(t.id)),

    /* ---------------- Seri numaralari (KARARLAR K-132) ---------------- */

    /** Elle ekleme (stored yok) ya da duzeltme. SAP'tan gelen kayitta yalnizca urun ve alici turu degisir. */
    saveSerial: (form: SerialForm, stored?: MachineSerial): Promise<PanelAnswer> => {
      if (server) return call("seri", stored ? { ...form, ...recordRef("machine_serials", stored) } : { ...form }, "machine_serials");
      const db = getSnapshot();
      const serialNumber = normalizeSerial(form.serialNumber);
      // SAP kaydinda alici turu SAP'taki kalir; kodu sitede bir urunle
      // eslesen kayitta urun koddan, VKN'si tek bir bayide olan kayitta bayi
      // VKN'den gelir.
      const buyerKind = stored?.source === "sap" ? stored.buyerKind : form.buyerKind;
      const productId = serialProductLock(stored, db.products) ?? form.productId;
      const dealerId = buyerKind === "dealer" ? (serialDealerLock(stored, db.dealers) ?? form.dealerId) : undefined;
      form = { ...form, buyerKind, productId, dealerId };
      const product = db.products.find((p) => p.id === productId);
      const problem = serialFormError(form, {
        serialTaken: db.machineSerials.some((m) => m.serialNumber === serialNumber && m.id !== stored?.id),
        productExists: Boolean(product),
        dealerExists: db.dealers.some((d) => d.id === form.dealerId),
      });
      if (problem || !product) return problemAnswer(problem ?? SERIAL_ERRORS.productRequired);
      const record = serialFromForm(form, product, stored, new Date().toISOString(), () => uid("ms"));
      return localAnswer(saveMachineSerial(record), record.id);
    },
    deleteSerial: (m: MachineSerial): Promise<PanelAnswer> => {
      if (server) return call("seri-sil", recordRef("machine_serials", m));
      if (m.source === "sap") return problemAnswer(SERIAL_ERRORS.sapNotDeletable);
      return localAnswer(deleteMachineSerial(m.id));
    },
    /** Eksik urun ve alici eslesmelerini tamamlar. */
    rematchSerials: async (): Promise<SerialRematchAnswer> => {
      if (server) return (await call("seri-esle", {})) as SerialRematchAnswer;
      const updated = rematchMachineSerials();
      return updated === null ? { ok: false, error: "Kaydedilemedi: tarayıcı deposu dolu." } : { ok: true, updated };
    },
  };
}
