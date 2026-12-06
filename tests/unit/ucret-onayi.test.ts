import { describe, expect, it } from "vitest";
import {
  SERVICE_APPROVAL_ERRORS,
  SERVICE_FLOW_ERRORS,
  UNREPAIRED_NOTE,
  applyApprovalDecision,
  applyCloseUnrepaired,
  applySendApproval,
  approvalState,
  approvedListUnchanged,
  closeUnrepairedError,
  closedReason,
  completionError,
  customerApproval,
  customerDecision,
  decideApprovalError,
  memberServiceRequest,
  partLineError,
  sendApprovalError,
  serviceActionError,
  serviceDoneMail,
  servicePriceMail,
  workAccessError,
  type ServiceChargeLine,
  type ServicePartLine,
  type ServiceRequest,
} from "@zenweld/data";

/* docs/IS-KURALLARI.md › 32. Ucret onayi (teknik servis 5.2; KARARLAR K-153) */

const at = new Date("2026-12-01T10:00:00.000Z");
const later = new Date("2026-12-01T11:00:00.000Z");
const part: ServicePartLine = { id: "p-line", code: "YP-0001", name: "Dijital panel", unitPrice: 1000, quantity: 2, reason: "asinma", at: at.toISOString(), actor: "S · U" };
const charge: ServiceChargeLine = { id: "c-line", kind: "operation", operationId: "o1", name: "Arıza tespiti", customerUnit: 750, serviceUnit: 600, quantity: 1, at: at.toISOString(), actor: "S · U" };
const by = { point: "d1", actor: "Konya Servis · Usta" };
const request = (patch: Partial<ServiceRequest> = {}) =>
  ({
    id: "r1",
    code: "SRV-2026-0001",
    status: "in-progress",
    serviceCenter: false,
    serviceDealerId: "d1",
    productId: "m1",
    parts: [part],
    charges: [charge],
    work: { coverage: "paid" },
    events: [],
    reasons: ["onarim"],
    createdAt: at.toISOString(),
    updatedAt: at.toISOString(),
    ...patch,
  }) as ServiceRequest;

describe("onaya gönderme", () => {
  it("garanti dışı, üstlenilmiş işte; liste boş olamaz", () => {
    expect(sendApprovalError(request(), "d1")).toBeNull();
    expect(sendApprovalError(request(), "d2")).toBe(SERVICE_APPROVAL_ERRORS.notYours);
    expect(sendApprovalError(request({ status: "done" }), "d1")).toBe(SERVICE_APPROVAL_ERRORS.notWorking);
    expect(sendApprovalError(request({ work: { coverage: "warranty" } }), "d1")).toBe(SERVICE_APPROVAL_ERRORS.notPaid);
    expect(sendApprovalError(request({ work: undefined }), "d1")).toBe(SERVICE_APPROVAL_ERRORS.notPaid);
    expect(sendApprovalError(request({ parts: undefined, charges: undefined }), "d1")).toBe(SERVICE_APPROVAL_ERRORS.empty);
  });

  it("liste müşteri tutarlarıyla kopyalanır (hakediş yok); talep “Ücret onayı bekleniyor”; liste kilitlenir", () => {
    const sent = applySendApproval(request(), by, at, "a1");
    expect(sent.status).toBe("price-pending");
    expect(sent.approvals).toEqual([
      {
        id: "a1",
        sentAt: at.toISOString(),
        sentBy: by.actor,
        lines: [
          { ref: "p-line", kind: "part", name: "Dijital panel", quantity: 2, amount: 2000 },
          { ref: "c-line", kind: "operation", name: "Arıza tespiti", quantity: 1, amount: 750 },
        ],
        total: 2750,
      },
    ]);
    expect(sent.events?.at(-1)).toMatchObject({ action: "price-sent", status: "price-pending", actor: by.actor, point: "d1" });
    // Onay beklerken liste, is kaydi ve durum degismez; iptal edilebilir.
    expect(workAccessError(sent, "d1")).toBe(SERVICE_FLOW_ERRORS.priceLocked);
    expect(partLineError(sent, { id: "x", code: "Y", name: "Y", price: 1, productIds: ["m1"] }, { quantity: 1, reason: "asinma" }, "d1")).toBe(SERVICE_FLOW_ERRORS.priceLocked);
    expect(serviceActionError(sent, { type: "status", status: "in-progress" }, by, [])).toBe(SERVICE_FLOW_ERRORS.priceLocked);
    expect(serviceActionError(sent, { type: "cancel", note: "Müşteriye ulaşılamadı" }, by, [])).toBeNull();
    expect(serviceActionError(sent, { type: "transfer", note: "x" }, by, [])).toBe(SERVICE_FLOW_ERRORS.notOpen);
  });
});

describe("karar", () => {
  const pending = applySendApproval(request(), by, at, "a1");

  it("yalnızca bekleyen son listeye; servis müşteri adına kanalla", () => {
    expect(decideApprovalError(pending, "a1", "approved", { customer: true })).toBeNull();
    expect(decideApprovalError(pending, "eski", "approved", { customer: true })).toBe(SERVICE_APPROVAL_ERRORS.stale);
    expect(decideApprovalError(pending, "a1", "belki", { customer: true })).toBe(SERVICE_APPROVAL_ERRORS.decision);
    expect(decideApprovalError(request(), "a1", "approved", { customer: true })).toBe(SERVICE_APPROVAL_ERRORS.notPending);
    expect(decideApprovalError(pending, "a1", "approved", { point: "d1", channel: "phone" })).toBeNull();
    expect(decideApprovalError(pending, "a1", "approved", { point: "d1", channel: "site" })).toBe(SERVICE_APPROVAL_ERRORS.channel);
    expect(decideApprovalError(pending, "a1", "approved", { point: "d2", channel: "phone" })).toBe(SERVICE_APPROVAL_ERRORS.notYours);
  });

  it("onay: “İşlemde”; ret: “İnceleniyor”; karar kaydedilir, ikinci karar verilmez", () => {
    const approved = customerDecision(pending, "approved", later);
    expect(approved.status).toBe("in-progress");
    expect(approved.approvals?.[0]).toMatchObject({ decision: "approved", decidedAt: later.toISOString(), decidedBy: "Müşteri", channel: "site" });
    expect(approved.events?.at(-1)).toMatchObject({ action: "price-approved", status: "in-progress", actor: "Müşteri" });
    expect(decideApprovalError(approved, "a1", "rejected", { customer: true })).toBe(SERVICE_APPROVAL_ERRORS.notPending);

    const rejected = applyApprovalDecision(pending, "rejected", { actor: by.actor, channel: "phone", point: "d1" }, later);
    expect(rejected.status).toBe("inspecting");
    expect(rejected.approvals?.[0]).toMatchObject({ decision: "rejected", decidedBy: by.actor, channel: "phone" });
    expect(rejected.events?.at(-1)).toMatchObject({ action: "price-rejected", status: "inspecting", note: "Müşteri adına: telefonla" });
  });

  it("ret sonrası onarmadan kapatma: “İptal”, neden kendiliğinden; müşteri görür", () => {
    expect(closeUnrepairedError(pending, "d1")).toBe(SERVICE_APPROVAL_ERRORS.closeNotRejected);
    const rejected = customerDecision(pending, "rejected", later);
    expect(closeUnrepairedError(rejected, "d1")).toBeNull();
    expect(closeUnrepairedError(rejected, "d2")).toBe(SERVICE_APPROVAL_ERRORS.notYours);
    const closed = applyCloseUnrepaired(rejected, by, later);
    expect(closed.status).toBe("cancelled");
    expect(closed.events?.at(-1)).toMatchObject({ action: "closed-unrepaired", note: UNREPAIRED_NOTE });
    expect(closedReason(closed)).toBe(UNREPAIRED_NOTE);
    // Servisin elle iptalinde not musteriye gosterilmez.
    expect(closedReason({ status: "cancelled", events: [{ at: "", actor: "", action: "cancelled", status: "cancelled", note: "İç not" }] })).toBeUndefined();
    // Reddedilen liste kayitta kalir; yeniden gonderilebilir.
    expect(sendApprovalError(rejected, "d1")).toBeNull();
    expect(applySendApproval(rejected, by, later, "a2").approvals?.map((a) => [a.id, a.decision])).toEqual([
      ["a1", "rejected"],
      ["a2", undefined],
    ]);
  });
});

describe("tamamlama (K-153)", () => {
  it("garanti dışı iş: son liste onaylanmış ve onaydan sonra değişmemiş olmalı", () => {
    expect(completionError(request())).toBe(SERVICE_APPROVAL_ERRORS.completeNotApproved);
    const approved = customerDecision(applySendApproval(request(), by, at, "a1"), "approved", later);
    expect(completionError(approved)).toBeNull();
    expect(completionError({ ...approved, charges: [charge, { ...charge, id: "c2" }] })).toBe(SERVICE_APPROVAL_ERRORS.completeChanged);
    expect(completionError({ ...approved, parts: [{ ...part, quantity: 3 }] })).toBe(SERVICE_APPROVAL_ERRORS.completeChanged);
    const rejected = customerDecision(applySendApproval(request(), by, at, "a1"), "rejected", later);
    expect(completionError(rejected)).toBe(SERVICE_APPROVAL_ERRORS.completeNotApproved);
  });

  it("listesi olan işte garanti kararı verilmeli; garantili ya da boş listeli iş onaysız tamamlanır", () => {
    expect(completionError(request({ work: undefined }))).toBe(SERVICE_APPROVAL_ERRORS.completeNoCoverage);
    expect(completionError(request({ work: { coverage: "warranty" } }))).toBeNull();
    expect(completionError(request({ work: undefined, parts: undefined, charges: undefined }))).toBeNull();
  });

  it("liste boşsa iş, garanti dışı seçili de olsa ücretsiz tamamlanır (K-167); onaydan sonra liste boşaltılsa da", () => {
    expect(completionError(request({ parts: [], charges: [] }))).toBeNull();
    expect(completionError(request({ parts: undefined, charges: undefined }))).toBeNull();
    const approved = customerDecision(applySendApproval(request(), by, at, "a1"), "approved", later);
    expect(completionError({ ...approved, parts: [], charges: [] })).toBeNull();
    const rejected = customerDecision(applySendApproval(request(), by, at, "a1"), "rejected", later);
    expect(completionError({ ...rejected, parts: [], charges: [] })).toBeNull();
  });
});

describe("müşterinin gördüğü", () => {
  it("son liste müşteri tutarlarıyla, bekliyorsa karar verebilir; hakediş ve gönderen yok", () => {
    const pending = applySendApproval(request(), by, at, "a1");
    expect(customerApproval(pending)).toEqual({
      id: "a1",
      sentAt: at.toISOString(),
      lines: [
        { kind: "part", name: "Dijital panel", quantity: 2, amount: 2000 },
        { kind: "operation", name: "Arıza tespiti", quantity: 1, amount: 750 },
      ],
      total: 2750,
      pending: true,
      withdrawn: false,
    });
    const view = memberServiceRequest(customerDecision(pending, "approved", later), []);
    expect(view.approval).toMatchObject({ decision: "approved", channel: "site", pending: false });
    expect(JSON.stringify(view)).not.toContain("600");
    expect(memberServiceRequest(request(), []).approval).toBeUndefined();
  });
});

describe("müşteriye e-postalar (5.3)", () => {
  const r = { code: "SRV-2026-0001", contactName: "Ayşe Yılmaz", productName: "Ultimate 250 MTC" };

  it("ücret onayınızı bekliyor: satırlar müşteri tutarlarıyla ve toplam; onay sayfası; hakediş yok", () => {
    const sent = applySendApproval(request({ charges: [charge, { ...charge, id: "t", kind: "travel", name: "Yol ücreti", customerUnit: 15, serviceUnit: 15, quantity: 70 }] }), by, at, "a1");
    const mail = servicePriceMail(r, sent.approvals![0], "https://zenweld.com");
    expect(mail.subject).toBe("Servis ücreti onayınızı bekliyor — SRV-2026-0001");
    expect(mail.body).toContain("Merhaba Ayşe Yılmaz,");
    expect(mail.body).toContain("- Parça: Dijital panel × 2 — ₺2.000");
    expect(mail.body).toContain("- Yol: Yol ücreti × 70 km — ₺1.050");
    expect(mail.body).toContain("Toplam (KDV dahil): ₺3.800");
    expect(mail.body).toContain("https://zenweld.com/servis-talebi/durum");
    expect(mail.body).not.toContain("600");
  });

  it("tamamlandı: garantili işte ücret alınmaz; garanti dışında onaylanan tutar; boş listede tutar yok", () => {
    expect(serviceDoneMail({ ...r, work: { coverage: "warranty" } }, "https://zenweld.com")).toMatchObject({
      subject: "Servis talebiniz tamamlandı — SRV-2026-0001",
      body: expect.stringContaining("İş garanti kapsamında yapıldı; sizden ücret alınmaz."),
    });
    const approved = customerDecision(applySendApproval(request(), by, at, "a1"), "approved", later);
    expect(serviceDoneMail({ ...r, ...approved }, "https://zenweld.com").body).toContain("Onayladığınız tutar: ₺2.750 (KDV dahil).");
    expect(serviceDoneMail({ ...r, work: undefined }, "https://zenweld.com").body).not.toContain("tutar");
    // Onaydan sonra liste bosaltilip ucretsiz tamamlanan is (K-167): eski tutar yazilmaz.
    expect(serviceDoneMail({ ...r, ...approved, parts: [], charges: [] }, "https://zenweld.com").body).not.toContain("tutar");
    // Onaydan sonra liste degisti ve yonetici isi tamamladi (K-154): onaylanmamis yeni tutar da eski tutar da yazilmaz (kod incelemesi 6.4).
    const changed = { ...approved, parts: [{ ...part, quantity: 3 }] };
    expect(approvedListUnchanged(approved)).toBe(true);
    expect(approvedListUnchanged(changed)).toBe(false);
    expect(serviceDoneMail({ ...r, ...changed }, "https://zenweld.com").body).not.toContain("tutar");
    // Onay bekleyen liste varken yonetici tamamladi: tutar yazilmaz.
    expect(serviceDoneMail({ ...r, ...applySendApproval(request(), by, at, "a1") }, "https://zenweld.com").body).not.toContain("tutar");
  });
});

describe("yönetici bekleyen listeli talebi kapatır ya da başka noktaya atar (kod incelemesi 6.4)", () => {
  const pending = applySendApproval(request(), by, at, "a1");

  it("karar verilmemiş liste “geri çekildi”: müşteri karar veremez, panelde de “Geri çekildi”", () => {
    expect(approvalState(pending, pending.approvals![0])).toBe("pending");
    for (const status of ["cancelled", "done", "assigned"] as const) {
      const closed = { ...pending, status };
      expect(customerApproval(closed)).toMatchObject({ pending: false, withdrawn: true });
      expect(approvalState(closed, closed.approvals![0])).toBe("withdrawn");
    }
    // Karar verilmis liste geri cekilmez.
    const approved = customerDecision(pending, "approved", later);
    expect(customerApproval({ ...approved, status: "cancelled" })).toMatchObject({ decision: "approved", withdrawn: false });
    expect(approvalState({ ...approved, status: "cancelled" }, approved.approvals![0])).toBe("approved");
    // Servis yeni liste gonderince eskisi (kararsizsa) geri cekilmis sayilir.
    const second = applySendApproval({ ...pending, status: "inspecting" }, by, later, "a2");
    expect([approvalState(second, second.approvals![0]), approvalState(second, second.approvals![1])]).toEqual(["withdrawn", "pending"]);
  });
});
