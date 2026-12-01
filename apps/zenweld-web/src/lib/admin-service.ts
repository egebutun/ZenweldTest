"use client";

import { demoHash, passwordProblem } from "@zenweld/auth";
import {
  SERVICE_ACCOUNT_ERRORS,
  normalizeUsername,
  serviceAccountDraftError,
  technicianDraftError,
  type ServiceAccount,
  type ServiceAccountDraft,
  type ServiceTechnician,
} from "@zenweld/data";
import {
  deleteServiceAccount,
  deleteServiceTechnician,
  getSnapshot,
  saveServiceAccount,
  saveServiceTechnician,
  uid,
} from "@zenweld/store";
import { localAnswer, recordRef, usePanelCall, type PanelAnswer } from "./admin-panel";

export type { PanelAnswer };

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
        // Merkez servis noktasinin adresi ve konumu (en yakin servis siralamasi; K-134, K-143).
        ...(form.kind === "center"
          ? {
              address: form.address?.trim() || undefined,
              city: form.city?.trim() || undefined,
              district: form.district?.trim() || undefined,
              phone: form.phone?.trim() || undefined,
              lat: form.lat,
              lng: form.lng,
            }
          : {}),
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

  };
}
