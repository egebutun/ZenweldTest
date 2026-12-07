import { newestFirst } from "@zenweld/utils";
import type { EmailMessage, SupportMessage } from "./types";

/**
 * MESAJLAR (iletisim formu ve urun sorusu; KARARLAR K-130)
 *
 * - Panelden mesaja e-posta gonderilince (Mesajlar'daki "E-posta gönder" ya
 *   da Panel › E-posta'daki "Yanıtla") mesaj kendiliginden "Yanıtlandı"
 *   olur. E-posta gonderilemediyse (failed) durum degismez.
 * - Hesabim › Mesajlarim: uyenin giris yapmisken gonderdigi mesajlar ve
 *   Zenweld'in panelden yazdigi yanitlar. Ic not, Zenweld'e giden bildirim,
 *   yaniti yazan yoneticinin adi gosterilmez.
 */

/** E-postanin yanitladigi mesajin kimligi; mesaj yanitlanmis sayilmayacaksa null. */
export function answeredMessageId(
  entity: { type: string; id: string } | undefined,
  status: EmailMessage["status"],
): string | null {
  return entity?.type === "support_messages" && status !== "failed" && status !== "received" ? entity.id : null;
}

/** Mesaja panelden yazilan ve musteriye giden yanit (Zenweld'e giden bildirim ve gelen e-posta degil). */
export function isMessageReply(email: EmailMessage, messageId: string): boolean {
  return (
    email.direction === "out" &&
    email.entityType === "support_messages" &&
    email.entityId === messageId &&
    Boolean(email.actorName) &&
    email.status !== "failed"
  );
}

export interface MemberMessageReply {
  at: string;
  subject: string;
  body: string;
}

/** Musterinin gordugu mesaj: ic not, iletisim bilgileri ve sayfa adresi yok. */
export type MemberSupportMessage = Pick<SupportMessage, "id" | "type" | "status" | "subject" | "message" | "productName" | "createdAt"> & {
  replies: MemberMessageReply[];
};

export function memberSupportMessage(
  m: Pick<SupportMessage, "id" | "type" | "status" | "subject" | "message" | "productName" | "createdAt">,
  emails: EmailMessage[],
): MemberSupportMessage {
  return {
    id: m.id,
    type: m.type,
    status: m.status,
    ...(m.subject && { subject: m.subject }),
    message: m.message,
    ...(m.productName && { productName: m.productName }),
    createdAt: m.createdAt,
    replies: emails
      .filter((e) => isMessageReply(e, m.id))
      // Eskiden yeniye; tarihler zamana cevrilerek (ornek veride "+03:00", yenilerde "Z").
      .sort((a, b) => newestFirst(b.at, a.at))
      .map((e) => ({ at: e.at, subject: e.subject, body: e.body ?? "" })),
  };
}
