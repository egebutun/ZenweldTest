import { latestApproval, serviceAssignedMail, serviceDoneMail, servicePriceMail, type ServiceMail, type ServiceRequest } from "@zenweld/data";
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

/** Musteriye giden servis e-postasi: talebin e-postasina, "servis" turunun gondericisiyle; yazismalara kaydedilir. */
async function mailCustomer(request: ServiceRequest, mail: ServiceMail): Promise<void> {
  if (!request.email) return;
  await sendCustomerMail({ to: request.email, subject: mail.subject, text: mail.body, log: { type: "servis", entity: { type: "service_requests", id: request.id } } });
}

/** Garanti disi iste liste onaya gonderilince musteriye "ucret onayinizi bekliyor" (5.3; K-153). */
export async function notifyCustomerPrice(request: ServiceRequest): Promise<void> {
  const approval = latestApproval(request);
  if (approval) await mailCustomer(request, servicePriceMail(request, approval, getSiteUrl()));
}

/** Is tamamlaninca musteriye "servis talebiniz tamamlandi" (5.3). */
export async function notifyCustomerDone(request: ServiceRequest): Promise<void> {
  await mailCustomer(request, serviceDoneMail(request, getSiteUrl()));
}
