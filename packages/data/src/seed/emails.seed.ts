import { formatPrice } from "@zenweld/utils";
import { notificationText } from "../email";
import { pointOf, serviceAssignedMail, serviceCreatedMail, servicePoints } from "../service";
import { dealers } from "./dealers.seed";
import { serviceAccounts } from "./service-accounts.seed";
import { MESSAGE_REPLIES } from "./messages.seed";
import type { DealerApplication, EmailMessage, Order, ProductReview, Quote, ReturnRequest, ServiceRequest, SupportMessage, User, WarrantyRecord } from "../types";

/**
 * ORNEK YAZISMALAR (Panel › E-posta; KARARLAR K-116)
 *
 * Ornek kayitlara bagli e-postalar, her turden bir ornek (sahibinin
 * karari): sitenin Zenweld'e gonderdigi bildirimler, musteriye ve servise
 * gidenler, panelden musteriye yazilan e-postalar ve posta kutusundan gelen
 * yanitlari. Ornek mesajlarin e-postalari hepsi icin yazilir (yanitlanan
 * mesajin yaniti Hesabim › Mesajlarim'da da gorunur). Demo modunda
 * tarayicida, veritabani modunda db:seed ile email_log'da durur; db:yukle
 * yuklemez (ornek hareket).
 */

const ZENWELD = "info@zenweld.com";
const ADMIN = "Zenweld Yönetici";
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

export function createSampleEmails(
  data: {
    serviceRequests: ServiceRequest[];
    quotes: Quote[];
    orders: Order[];
    users: User[];
    warranties: WarrantyRecord[];
    supportMessages: SupportMessage[];
    returnRequests: ReturnRequest[];
    reviews: ProductReview[];
    products: { id: string; name: string }[];
    dealerApplications: DealerApplication[];
  },
  now: number,
): EmailMessage[] {
  const list: Omit<EmailMessage, "id">[] = [];
  const at = (iso: string, plus = 0) => new Date(Math.min(new Date(iso).getTime() + plus, now - MINUTE)).toISOString();
  const recent = <T extends { createdAt: string }>(rows: T[], count: number) =>
    [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, count);

  // Servis talebi: servis hesabi olan bir noktaya atanmis en yeni iki talep. Ikisinde de
  // Zenweld'e bildirim, musteriye "alindi" ve servise "yeni talebiniz var"; ikincisinde
  // musteriyle yazisma da (soru ve yanit).
  const hasAccount = (r: ServiceRequest) =>
    serviceAccounts.some((a) => a.status === "active" && (r.serviceCenter ? a.kind === "center" : a.dealerId === r.serviceDealerId));
  const services = recent(data.serviceRequests.filter((r) => pointOf(r) && hasAccount(r)), 2);
  services.forEach((r, i) => {
    list.push({
      at: at(r.createdAt, 5_000),
      type: "servis",
      direction: "out",
      from: ZENWELD,
      to: [ZENWELD],
      replyTo: r.email,
      subject: `Yeni servis talebi — ${r.code} — ${r.productName}`,
      body: notificationText({
        title: "Yeni servis talebi",
        rows: [
          ["Talep no", r.code],
          ["Makine", r.productName],
          ["Firma / Ad Soyad", r.companyName],
          ["Yetkili", r.contactName],
          ["E-posta", r.email],
          ["Telefon", r.phone],
          ["İlçe", r.district],
          ["Şehir", r.city],
        ],
        note: ["Şikayet / açıklama", r.complaint],
      }),
      status: "sent",
      entityType: "service_requests",
      entityId: r.id,
      sourcePath: "/servis-talebi",
    });
    // Musteriye "talebiniz alindi" e-postasi (KARARLAR K-117).
    const created = serviceCreatedMail(r);
    list.push({
      at: at(r.createdAt, 6_000),
      type: "servis",
      direction: "out",
      from: ZENWELD,
      to: [r.email],
      subject: created.subject,
      body: created.body,
      status: "sent",
      entityType: "service_requests",
      entityId: r.id,
      sourcePath: "/servis-talebi",
    });
    // Servise "yeni talebiniz var" (KARARLAR K-134): servis talebi panelinden ustlenir.
    const point = servicePoints(dealers, serviceAccounts).find((p) => p.id === pointOf(r));
    const account = serviceAccounts.find((a) => (r.serviceCenter ? a.kind === "center" : a.dealerId === r.serviceDealerId));
    if (point && account) {
      const notice = serviceAssignedMail(r, point, "https://zenweld.com/teknik-servis");
      list.push({
        at: at(r.createdAt, MINUTE),
        type: "servis",
        direction: "out",
        from: ZENWELD,
        to: [account.email],
        subject: notice.subject,
        body: notice.body,
        status: "sent",
        entityType: "service_requests",
        entityId: r.id,
      });
    }
    // Musteriyle yazisma (soru ve yanit) yalnizca ikinci talepte.
    if (i !== 1) return;
    const subject = `Servis talebiniz ${r.code} hakkında`;
    const question = `Merhaba ${r.contactName},\n\n${r.code} numaralı servis talebiniz bize ulaştı. Servisimizin hazırlıklı gelebilmesi için mümkünse arızanın bir fotoğrafını bu e-postaya yanıt olarak gönderebilir misiniz?\n\nZenweld`;
    list.push({
      at: at(r.createdAt, 2 * HOUR),
      type: "servis",
      direction: "out",
      from: ZENWELD,
      to: [r.email],
      subject,
      body: question,
      status: "sent",
      entityType: "service_requests",
      entityId: r.id,
      actorName: ADMIN,
    });
    list.push({
      at: at(r.createdAt, 4 * HOUR),
      type: "servis",
      direction: "in",
      from: r.email,
      to: [ZENWELD],
      subject: `Re: ${subject}`,
      body: `Merhaba,\n\nArızanın fotoğrafı ektedir. Makine açılıyor ama ark oluşmuyor.\n\nİyi çalışmalar,\n${r.contactName}\n\n> ${question.split("\n").join("\n> ")}`,
      status: "received",
      entityType: "service_requests",
      entityId: r.id,
      attachments: ["ariza-foto.jpg"],
    });
  });

  // Teklif: bildirim ve musteriyle yazisma (en yeni teklif).
  recent(data.quotes, 1).forEach((q, i) => {
    list.push({
      at: at(q.createdAt, 5_000),
      type: "teklif",
      direction: "out",
      from: ZENWELD,
      to: [ZENWELD],
      replyTo: q.email,
      subject: `Yeni teklif talebi — ${q.code} — ${q.companyName || q.contactName}`,
      body: notificationText({
        title: "Yeni teklif talebi",
        rows: [
          ["Teklif no", q.code],
          ["Firma", q.companyName],
          ["Yetkili", q.contactName],
          ["E-posta", q.email],
          ["Ürünler", q.items.map((item) => `${item.quantity} × ${item.productName}`).join("\n")],
        ],
      }),
      status: "sent",
      entityType: "quotes",
      entityId: q.id,
      sourcePath: "/teklif-al",
    });
    if (i !== 0) return;
    const subject = `Teklifiniz hazır — ${q.code}`;
    const offer = `Merhaba ${q.contactName},\n\n${q.code} numaralı teklif talebiniz için hazırladığımız teklif ektedir. Teklif 15 gün geçerlidir.\n\nZenweld`;
    list.push({
      at: at(q.createdAt, 26 * HOUR),
      type: "teklif",
      direction: "out",
      from: ZENWELD,
      to: [q.email],
      subject,
      body: offer,
      status: "sent",
      entityType: "quotes",
      entityId: q.id,
      actorName: ADMIN,
    });
    list.push({
      at: at(q.createdAt, 30 * HOUR),
      type: "teklif",
      direction: "in",
      from: q.email,
      to: [ZENWELD],
      subject: `YNT: ${subject}`,
      body: `Teşekkürler. Ödemeyi 60 gün vadeli yapabilir miyiz?\n\n${q.contactName}`,
      status: "received",
      entityType: "quotes",
      entityId: q.id,
    });
  });

  // Siparis: bildirim (en yeni siparis).
  recent(data.orders, 1).forEach((o) =>
    list.push({
      at: at(o.createdAt, 5_000),
      type: "siparis",
      direction: "out",
      from: ZENWELD,
      to: [ZENWELD],
      replyTo: o.email,
      subject: `Yeni sipariş — ${o.code} — ${formatPrice(o.total)}`,
      body: notificationText({
        title: "Yeni sipariş",
        rows: [
          ["Sipariş no", o.code],
          ["Müşteri", o.customerName],
          ["E-posta", o.email],
          ["Telefon", o.phone],
          ["Ürünler", o.items.map((item) => `${item.quantity} × ${item.productName}`).join("\n")],
          ["Toplam", formatPrice(o.total)],
        ],
      }),
      status: "sent",
      entityType: "orders",
      entityId: o.id,
      sourcePath: "/odeme",
    }),
  );

  // Uyelik: bildirim ve sifre sifirlama (en yeni aktif uye).
  const members = recent(
    data.users.filter((u) => u.role !== "admin" && u.status === "active"),
    1,
  );
  members.forEach((u) =>
    list.push({
      at: at(u.createdAt, 5_000),
      type: "uye",
      direction: "out",
      from: ZENWELD,
      to: [ZENWELD],
      replyTo: u.email,
      subject: `Yeni üye — ${u.firstName} ${u.lastName} (${u.role === "business" ? "Kurumsal" : "Bireysel"})`,
      body: notificationText({
        title: "Yeni üye",
        rows: [
          ["Ad Soyad", `${u.firstName} ${u.lastName}`],
          ["E-posta", u.email],
          ["Üyelik", u.role === "business" ? "Kurumsal" : "Bireysel"],
        ],
      }),
      status: "sent",
      entityType: "users",
      entityId: u.id,
      sourcePath: "/kayit",
    }),
  );
  const member = members[0];
  if (member) {
    list.push({
      at: at(member.createdAt, 3 * 24 * HOUR),
      type: "sifre-sifirlama",
      direction: "out",
      from: ZENWELD,
      to: [member.email],
      subject: "Zenweld şifre sıfırlama",
      body: `Merhaba ${member.firstName},\n\nZenweld hesabınız için şifre sıfırlama istendi. Yeni şifre belirlemek için aşağıdaki bağlantıyı açın. Bağlantı 1 saat geçerlidir ve bir kez kullanılabilir.\n\n(sıfırlama bağlantısı; güvenlik için saklanmaz)\n\nBu isteği siz yapmadıysanız bu e-postayı dikkate almayın; şifreniz değişmez.`,
      status: "sent",
      entityType: "users",
      entityId: member.id,
      sourcePath: "/sifremi-unuttum",
    });
  }

  // Garanti kaydi: bildirim (en yeni kayit).
  [...data.warranties]
    .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt))
    .slice(0, 1)
    .forEach((w) =>
      list.push({
        at: at(w.registeredAt, 5_000),
        type: "garanti",
        direction: "out",
        from: ZENWELD,
        to: [ZENWELD],
        replyTo: w.email,
        subject: `Yeni garanti kaydı — ${w.serialNumber}`,
        body: notificationText({
          title: "Yeni garanti kaydı",
          rows: [
            ["Seri no", w.serialNumber],
            ["Ad Soyad", w.ownerName],
            ["E-posta", w.email],
            ["Şehir", w.city],
          ],
        }),
        status: "sent",
        entityType: "warranties",
        entityId: w.id,
        sourcePath: "/garanti",
      }),
    );

  // Iade talebi: bildirim (en yeni talep).
  recent(data.returnRequests, 1).forEach((r) =>
    list.push({
      at: at(r.createdAt, 5_000),
      type: "iade",
      direction: "out",
      from: ZENWELD,
      to: [ZENWELD],
      replyTo: r.email,
      subject: `Yeni iade talebi — ${r.code} — ${r.orderCode}`,
      body: notificationText({
        title: "Yeni iade talebi",
        rows: [
          ["Talep no", r.code],
          ["Sipariş no", r.orderCode],
          ["Müşteri", r.customerName],
          ["E-posta", r.email],
          ["Telefon", r.phone],
          ["Ürünler", r.items.map((item) => `${item.quantity} × ${item.productName} — ${item.sku}`).join("\n")],
        ],
        note: ["Açıklama", r.note ?? ""],
      }),
      status: "sent",
      entityType: "return_requests",
      entityId: r.id,
      sourcePath: "/hesabim/siparislerim",
    }),
  );

  // Bayilik basvurusu: bildirim (en yeni basvuru). Alanlar sitedeki gibi (app/api/bayilik):
  // evet/hayir secimleri paneldeki gibi "Evet" / "Hayır" yazilir.
  const yesNo = (value?: boolean) => (value === undefined ? "" : value ? "Evet" : "Hayır");
  recent(data.dealerApplications, 1).forEach((a) =>
    list.push({
      at: at(a.createdAt, 5_000),
      type: "bayilik",
      direction: "out",
      from: ZENWELD,
      to: [ZENWELD],
      replyTo: a.email,
      subject: `Bayilik başvurusu — ${a.companyName}`,
      body: notificationText({
        title: "Bayilik başvurusu",
        rows: [
          ["Firma unvanı", a.companyName],
          ["Vergi dairesi / no", a.taxInfo ?? ""],
          ["Şehir", a.city ?? ""],
          ["Faaliyet alanı", a.sector ?? ""],
          ["Sektördeki yıl", a.yearsInSector ?? ""],
          ["Çalıştığı markalar", a.brands ?? ""],
          ["Showroom var mı", yesNo(a.hasShowroom)],
          ["Servis kabiliyeti", yesNo(a.hasService)],
          ["Yetkili kişi", a.contactName ?? ""],
          ["E-posta", a.email],
          ["Telefon", a.phone ?? ""],
          ["Not", a.message ?? ""],
        ],
      }),
      status: "sent",
      entityType: "dealer_applications",
      entityId: a.id,
      sourcePath: "/bayilik-basvurusu",
    }),
  );

  // Urun yorumu: onay bekleyen yorumun bildirimi.
  recent(
    data.reviews.filter((r) => !r.approved),
    1,
  ).forEach((r) =>
    list.push({
      at: at(r.createdAt, 5_000),
      type: "yorum",
      direction: "out",
      from: ZENWELD,
      to: [ZENWELD],
      subject: `Yeni ürün yorumu — ${data.products.find((p) => p.id === r.productId)?.name ?? r.productId}`,
      body: notificationText({
        title: "Yeni ürün yorumu (onay bekliyor)",
        rows: [
          ["Ürün", data.products.find((p) => p.id === r.productId)?.name ?? r.productId],
          ["Yazan", r.authorName],
          ["Puan (5 üzerinden)", String(r.rating)],
          ["Başlık", r.title ?? ""],
        ],
        note: ["Yorum", r.body],
      }),
      status: "sent",
      entityType: "reviews",
      entityId: r.id,
    }),
  );

  // Mesajlar: Zenweld'e bildirim; yanitlananlarda panelden yazilan yanit (KARARLAR K-130).
  data.supportMessages.forEach((m) => {
    const product = m.type === "urun-destek";
    list.push({
      at: at(m.createdAt, 5_000),
      type: m.type,
      direction: "out",
      from: ZENWELD,
      to: [ZENWELD],
      replyTo: m.email,
      subject: product ? `Ürün destek talebi — ${m.productName ?? "Ürün"} (${m.productSku ?? "-"})` : `İletişim formu — ${m.subject || m.name}`,
      body: notificationText(
        product
          ? {
              title: "Ürün destek talebi",
              rows: [
                ["Ürün", m.productName ?? ""],
                ["Ürün kodu", m.productSku ?? ""],
                ["Ürün sayfası", m.pageUrl ?? ""],
                ["Ad Soyad", m.name ?? ""],
                ["E-posta", m.email ?? ""],
                ["Telefon", m.phone ?? ""],
                ["Üye mi", m.userId ? "Evet" : "Hayır"],
              ],
              note: ["Soru", m.message],
            }
          : {
              title: "İletişim formu",
              rows: [
                ["Ad Soyad", m.name ?? ""],
                ["E-posta", m.email ?? ""],
                ["Telefon", m.phone ?? ""],
                ["Konu", m.subject ?? ""],
              ],
              note: ["Mesaj", m.message],
            },
      ),
      status: "sent",
      entityType: "support_messages",
      entityId: m.id,
      sourcePath: m.pageUrl,
    });
    const reply = MESSAGE_REPLIES[m.id];
    if (!reply || !m.email) return;
    list.push({
      at: at(m.createdAt, 3 * HOUR),
      type: m.type,
      direction: "out",
      from: ZENWELD,
      to: [m.email],
      subject: `Zenweld — ${product ? (m.productName ?? "ürün sorunuz") : (m.subject ?? "mesajınız")}`,
      body: reply,
      status: "sent",
      entityType: "support_messages",
      entityId: m.id,
      actorName: ADMIN,
    });
  });

  // En eski once numaralanir; yanit, yanitladigi e-postaya baglanir.
  const sorted = list.sort((a, b) => a.at.localeCompare(b.at)).map((m, i) => ({ ...m, id: `eml-ornek-${i + 1}` }));
  return sorted.map((m) => {
    if (m.direction !== "in") return m;
    const parent = [...sorted]
      .reverse()
      .find((p) => p.direction === "out" && p.at < m.at && p.entityId === m.entityId && p.to.includes(m.from ?? ""));
    return parent ? { ...m, parentId: parent.id } : m;
  });
}
