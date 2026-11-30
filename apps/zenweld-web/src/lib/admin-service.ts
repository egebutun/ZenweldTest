"use client";

import { demoHash, passwordProblem } from "@zenweld/auth";
import {
  SERIAL_ERRORS,
  SERIAL_FILE_MAX_CHARS,
  SERVICE_ACCOUNT_ERRORS,
  normalizeSerial,
  normalizeUsername,
  parseSerialCsv,
  readSapSerials,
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
  importMachineSerials,
  rematchMachineSerials,
  saveMachineSerial,
  saveServiceAccount,
  saveServiceTechnician,
  uid,
} from "@zenweld/store";
import { localAnswer, recordRef, usePanelCall, type PanelAnswer } from "./admin-panel";

export type { PanelAnswer };

/** Dosya yuklemenin ve "eslesmeleri yenile"nin sonucu. */
export type SerialImportAnswer =
  | { ok: true; added?: number; updated?: number; unchanged?: number }
  | { ok: false; error: string };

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
      // Kodu sitede bir urunle eslesen SAP kaydinda urun koddan gelir.
      const productId = serialProductLock(stored, db.products) ?? form.productId;
      form = { ...form, productId };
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
    /** Seri numarasi dosyasi (CSV metni): butun olarak kabul ya da reddedilir. */
    importSerials: async (text: string, fileName: string): Promise<SerialImportAnswer> => {
      if (text.length > SERIAL_FILE_MAX_CHARS) return { ok: false, error: SERIAL_ERRORS.tooLarge };
      if (server) return (await call("seri-dosya", { text, fileName })) as SerialImportAnswer;
      try {
        const counts = importMachineSerials(readSapSerials(parseSerialCsv(text)));
        return counts ? { ok: true, ...counts } : { ok: false, error: "Kaydedilemedi: tarayıcı deposu dolu." };
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : SERIAL_ERRORS.header };
      }
    },
    /** Eksik urun ve alici eslesmelerini tamamlar. */
    rematchSerials: async (): Promise<SerialImportAnswer> => {
      if (server) return (await call("seri-esle", {})) as SerialImportAnswer;
      const updated = rematchMachineSerials();
      return updated === null ? { ok: false, error: "Kaydedilemedi: tarayıcı deposu dolu." } : { ok: true, updated };
    },
  };
}
