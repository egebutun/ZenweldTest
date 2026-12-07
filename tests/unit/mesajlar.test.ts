import { describe, expect, it } from "vitest";
import {
  answeredMessageId,
  createSeedDatabase,
  isMessageReply,
  memberSupportMessage,
  sitePath,
  type EmailMessage,
  type SupportMessage,
} from "@zenweld/data";
import { supportMessagesForUser } from "@zenweld/store";

/**
 * MESAJLAR (docs/IS-KURALLARI.md › 18. E-postalar › Mesajlar; KARARLAR K-130)
 */

const message: SupportMessage = {
  id: "msg-1",
  type: "urun-destek",
  status: "new",
  name: "Ahmet Yılmaz",
  email: "ahmet@example.com",
  phone: "+90 532 000 00 01",
  message: "1 mm sac kaynatabilir miyim?",
  productId: "p1",
  productName: "ForceMIG 200",
  productSku: "ZW-FM200",
  pageUrl: "/urun/forcemig-200",
  userId: "u1",
  adminNote: "İç not",
  createdAt: "2026-11-10T10:00:00+03:00",
  updatedAt: "2026-11-10T10:00:00+03:00",
};

const email = (id: string, extra: Partial<EmailMessage>): EmailMessage => ({
  id,
  at: "2026-11-10T12:00:00+03:00",
  direction: "out",
  type: "urun-destek",
  from: "info@zenweld.com",
  to: ["ahmet@example.com"],
  subject: "Zenweld — ForceMIG 200",
  body: "Yanıt",
  status: "sent",
  entityType: "support_messages",
  entityId: "msg-1",
  ...extra,
});

describe("panelden yanıt: mesaj “Yanıtlandı” olur", () => {
  it("mesaja bağlı e-posta gönderildiyse ya da gönderim kapalıyken kaydedildiyse mesaj yanıtlanmış sayılır", () => {
    expect(answeredMessageId({ type: "support_messages", id: "msg-1" }, "sent")).toBe("msg-1");
    expect(answeredMessageId({ type: "support_messages", id: "msg-1" }, "skipped")).toBe("msg-1");
  });

  it("gönderilemeyen e-posta, başka kayda bağlı e-posta ya da kayda bağlanmamış e-posta mesajı değiştirmez", () => {
    expect(answeredMessageId({ type: "support_messages", id: "msg-1" }, "failed")).toBeNull();
    expect(answeredMessageId({ type: "quotes", id: "q-1" }, "sent")).toBeNull();
    expect(answeredMessageId(undefined, "sent")).toBeNull();
  });
});

describe("Hesabım › Mesajlarım", () => {
  const notification = email("e-1", { to: ["info@zenweld.com"], subject: "Ürün destek talebi — ForceMIG 200 (ZW-FM200)" });
  const later = email("e-3", { at: "2026-11-11T09:00:00+03:00", body: "İkinci yanıt", actorName: "Ayşe Demir" });
  const reply = email("e-2", { actorName: "Ayşe Demir" });
  const failed = email("e-4", { actorName: "Ayşe Demir", status: "failed" });
  const incoming = email("e-5", { direction: "in", status: "received", actorName: undefined });
  const other = email("e-6", { actorName: "Ayşe Demir", entityId: "msg-2" });

  it("yalnızca panelden yazılıp müşteriye giden yanıtlar; Zenweld'e giden bildirim, gönderilemeyen ve gelen e-posta yok", () => {
    expect(isMessageReply(reply, "msg-1")).toBe(true);
    for (const e of [notification, failed, incoming, other]) expect(isMessageReply(e, "msg-1")).toBe(false);
  });

  it("müşteriye iç not, iletişim bilgileri, sayfa adresi ve yanıtı yazan yöneticinin adı gitmez; yanıtlar eskiden yeniye", () => {
    const view = memberSupportMessage(message, [later, notification, reply, failed, incoming, other]);
    for (const key of ["adminNote", "email", "phone", "name", "pageUrl", "userId", "productSku"]) expect(view).not.toHaveProperty(key);
    expect(view).toMatchObject({ id: "msg-1", status: "new", productName: "ForceMIG 200", message: message.message });
    expect(view.replies).toEqual([
      { at: reply.at, subject: reply.subject, body: "Yanıt" },
      { at: later.at, subject: later.subject, body: "İkinci yanıt" },
    ]);
    expect(JSON.stringify(view)).not.toContain("Ayşe");
  });

  it("yanıtlar yazılışa göre değil zamana göre sıralanır (+03:00 ve Z)", () => {
    const first = email("e-7", { at: "2026-11-13T00:33:00+03:00", body: "Önce", actorName: "Ayşe Demir" });
    const second = email("e-8", { at: "2026-11-12T21:38:12.000Z", body: "Sonra", actorName: "Ayşe Demir" });
    expect(memberSupportMessage(message, [second, first]).replies.map((r) => r.body)).toEqual(["Önce", "Sonra"]);
  });

  it("örnek veri: demo bireysel üyenin biri yanıtlanmış iki mesajı, demo kurumsal üyenin yanıtlanmış bir mesajı var", () => {
    const db = createSeedDatabase();
    const bireysel = supportMessagesForUser("u-bireysel", db);
    expect(bireysel.map((m) => m.status).sort()).toEqual(["answered", "new"]);
    expect(bireysel.find((m) => m.status === "answered")?.replies).toHaveLength(1);
    expect(bireysel.find((m) => m.status === "new")?.replies).toEqual([]);
    const kurumsal = supportMessagesForUser("u-kurumsal", db);
    expect(kurumsal).toHaveLength(1);
    expect(kurumsal[0].replies[0].body).toContain("Evomig 205 P");
  });

  it("örnek veri: her mesajın Zenweld'e giden bildirimi var; yanıtlanmış her mesajın bir yanıtı var", () => {
    const db = createSeedDatabase();
    const emails = db.emailMessages ?? [];
    for (const m of db.supportMessages ?? []) {
      const linked = emails.filter((e) => e.entityType === "support_messages" && e.entityId === m.id);
      expect(linked.filter((e) => !e.actorName && e.to.includes("info@zenweld.com"))).toHaveLength(1);
      expect(linked.filter((e) => isMessageReply(e, m.id))).toHaveLength(m.status === "answered" ? 1 : 0);
    }
  });
});

describe("Mesajın sayfa adresi yalnızca sitenin kendi sayfası (kod incelemesi 7.6)", () => {
  it("site içi yol alınır; başka site, protokolsüz adres, ters bölü ve javascript alınmaz", () => {
    expect(sitePath("/urun/evomig-205-p?secenek=1#yorum")).toBe("/urun/evomig-205-p?secenek=1#yorum");
    expect(sitePath(" /iletisim ")).toBe("/iletisim");
    for (const bad of ["https://sahte.example/giris", "//sahte.example/giris", "/\\sahte.example", "javascript:alert(1)", "urun/x", "", undefined]) {
      expect(sitePath(bad)).toBeUndefined();
    }
  });

  it("sitenin kendi tam adresi yoluna çevrilir; başka adres çevrilmez", () => {
    expect(sitePath("https://www.zenweld.com/urun/x?a=1", "https://www.zenweld.com")).toBe("/urun/x?a=1");
    expect(sitePath("https://sahte.example/urun/x", "https://www.zenweld.com")).toBeUndefined();
    expect(sitePath("http://www.zenweld.com/urun/x", "https://www.zenweld.com")).toBeUndefined();
  });
});
