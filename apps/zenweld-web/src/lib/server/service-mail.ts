import { serviceAssignedMail, type ServiceRequest } from "@zenweld/data";
import { getSiteUrl } from "@/lib/seo";
import { sendCustomerMail } from "./mail";

/**
 * Servise "yeni talebiniz var" e-postasi (veritabani modu; KARARLAR K-134):
 * talep bir servis noktasina atandiginda (kendiliginden, ret sonrasi, devir
 * ya da yonetici atamasi) noktanin aktif servis hesaplarinin adreslerine.
 * Musterinin kisisel bilgisi yoktur; servis talebi panelinden ustlenir.
 */
export async function notifyServiceAssigned(request: ServiceRequest, assigned: { name: string; emails: string[] }): Promise<void> {
  const mail = serviceAssignedMail(request, { name: assigned.name }, `${getSiteUrl()}/teknik-servis/talepler/${request.id}`);
  for (const to of assigned.emails) {
    await sendCustomerMail({ to, subject: mail.subject, text: mail.body, log: { type: "servis", entity: { type: "service_requests", id: request.id } } });
  }
}
